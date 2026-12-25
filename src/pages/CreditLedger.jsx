// Fees dashboard admin > Credit ledger: cards, collecting an ad hoc amount, Excel upload and the report.
// The money is kept in the credit ledger, never in the student's fees ledger, until it is used for a fee.
import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Autocomplete, Avatar, Box, Button, Card, CircularProgress, InputAdornment, Skeleton, Stack, TextField, ToggleButton, ToggleButtonGroup } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { AccountBalanceWallet, Assessment, CloudUpload, HourglassTop, Payments, PersonSearch, PointOfSale, QrCode2, Receipt, Savings, TaskAlt } from '@mui/icons-material';
import { get, post, msg, fmt, inr, sortSem, todayIndia } from './feesDashboardApi';
import { BigBox, Grid, tableFix } from './feesDashboardUi';
import { FieldTheme, inputScope } from './crm2FieldTheme';
import { showDay } from './feesReportsConfig';
import { Kpis, T, moneyKpi, panel } from './FeesReportParts';
import { StudentFinder, modeFields, paymentDetailsText, referenceFor } from './FeesFromLedger';
import { QrList, QrPopup, QrSetup } from './CounterQrPay';
import { BulkUpload, readUpload, saveTemplate } from './OnboardingKit';
import { excelDate } from './academicCoordinatorModel';
import FeeReceiptPopup from './FeeReceiptPopup';
import CreditReport, { CreditDetail, StatusChip } from './CreditReport';

const COLOR = '#7c3aed', MODES = ['Cash', 'UPI', 'Card', 'NEFT', 'RTGS', 'Cheque', 'QR code'];
export const CREDIT = ['credit', 'credit-collect', 'credit-report'];
export const creditCrumbs = view => [CREDIT.includes(view) && ['Credit ledger', { view: 'credit' }], view === 'credit-collect' && ['Collect ad hoc fee', { view: 'credit-collect' }], view === 'credit-report' && ['Credit report', { view: 'credit-report' }]];
export const newRequest = () => { const a = new Uint8Array(16); (window.crypto || {}).getRandomValues?.(a); return `${Date.now().toString(16)}-${[...a].map(x => x.toString(16).padStart(2, '0')).join('')}`; };

/* ---------- Excel upload ---------- */
const FILE = 'credit-ledger', UPCOLS = [['regno', 'Reg no'], ['student', 'Student'], ['feecategory', 'Fee category'], ['feeitem', 'Fee item'], ['amount', 'Amount'], ['datepaid', 'Date paid'], ['paymode', 'Mode'], ['reference', 'Reference']];
const SAMPLES = [{ 'Reg No': 'SAMPLE001', Student: '', 'Academic Year': '2026-27', 'Program Code': '', Semester: '', 'Fee Category': 'General', 'Fee Item': 'Advance fee', 'Fee Group': 'Ad hoc fee', Amount: 5000, 'Date Paid': '2026-12-01', 'Payment Mode': 'Cash', Reference: '', Remarks: 'Paid in advance' }, { 'Reg No': 'SAMPLE002', Student: '', 'Academic Year': '2026-27', 'Program Code': '', Semester: '', 'Fee Category': 'General', 'Fee Item': 'Provisional admission fee', 'Fee Group': 'Admission', Amount: 10000, 'Date Paid': '2026-12-05', 'Payment Mode': 'UPI', Reference: '634512345678', Remarks: '' }];
const GUIDE = [['Reg No', 'Required. It must belong to a student.'], ['Student', 'Optional. If filled, it must match the reg no.'], ['Academic Year, Program Code, Semester', 'Optional. Blank takes them from the student.'], ['Fee Category', 'Required.'], ['Fee Item', 'Required.'], ['Fee Group', 'Optional. Blank means Ad hoc fee.'], ['Amount', 'Required. From 1 to 1,00,00,000.'], ['Date Paid', 'Required. YYYY-MM-DD or DD/MM/YYYY, not in the future.'], ['Payment Mode', 'Required. Cash, UPI, Card, NEFT, RTGS or Cheque (cleared cheques only).'], ['Reference', 'Required for every mode except Cash. For a cheque, enter the cheque number.'], ['Remarks', 'Optional.']].map(([Column, How]) => ({ Column, 'How to fill': How }));
export const uploadRows = rows => rows.map(r => ({ ...r, datepaid: String(excelDate(r.datepaid)) }));
const Upload = memo(function Upload({ onClose, onDone }) {
  const raw = useRef(new Map());
  const check = async file => { const rows = uploadRows(await readUpload(FILE, file)); raw.current = new Map(rows.map(r => [r.rowNumber, r])); return { rows: (await post('/credit/upload-check', { rows })).data.rows, warnings: ['These rows only add credit. No receipt is made for them.'] }; };
  const send = async (rows, progress) => { const out = []; for (let i = 0; i < rows.length; i += 200) { out.push(...(await post('/credit/upload', { rows: rows.slice(i, i + 200).map(r => raw.current.get(r.rowNumber)) })).data.results); progress(Math.round((Math.min(i + 200, rows.length) / rows.length) * 100)); } return out; };
  return <BulkUpload title="Upload credits" note="Money students already paid. One row for each payment." color={COLOR} icon={CloudUpload} columns={UPCOLS} resultColumns={[['regno', 'Reg no'], ['student', 'Student'], ['amount', 'Amount']]} onTemplate={() => saveTemplate(FILE, 'credit_ledger_template', SAMPLES, { 'How to fill': GUIDE })} check={check} send={send} onClose={onClose} onDone={onDone} />;
});

/* ---------- collect ---------- */
const Free = ({ label, options, value, onChange, error }) => <Autocomplete freeSolo size="small" options={options || []} inputValue={value} onInputChange={(_, v, why) => { if (why !== 'reset' || v) onChange(v); }} renderInput={p => <TextField {...p} label={label} error={!!error} helperText={error || undefined} />} />;
export function feeErrors(f) {
  const e = {}, n = Number(f.amount);
  if (!f.academicyear) e.academicyear = 'Choose the academic year';
  if (!f.programcode) e.programcode = 'Choose the program';
  if (!f.feecategory.trim()) e.feecategory = 'Choose or type the fee category';
  if (!f.feeitem.trim()) e.feeitem = 'Choose or type the fee item';
  if (!(n >= 1) || n > 1e7) e.amount = 'Enter from ₹1 to ₹1,00,00,000'; else if (Math.abs(n * 100 - Math.round(n * 100)) > 1e-6) e.amount = 'Use at most 2 decimals';
  if (!f.datepaid) e.datepaid = 'Choose the date'; else if (f.datepaid > todayIndia()) e.datepaid = 'Not in the future';
  return e;
}
// All typing stays in this form; the student finder and the credit list are not redrawn.
const CollectForm = memo(function CollectForm({ student, options, onDone, onQr, onQrList }) {
  const start = useMemo(() => ({ academicyear: student.academicyear || '', programcode: student.programcode || '', program: student.program || '', regulation: student.regulation || '', semester: String(student.semester || ''), feecategory: student.feecategory || student.category || '', feeitem: '', feegroup: '', amount: '', datepaid: todayIndia(), remarks: '' }), [student]);
  const [f, setF] = useState(start), [mode, setMode] = useState('Cash'), [details, setDetails] = useState({}), [tried, setTried] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState(''), request = useRef(newRequest());
  const set = (k, v) => setF(x => ({ ...x, [k]: v })), wrong = feeErrors(f), e = tried ? wrong : {};
  const programs = useMemo(() => (options.programs || []).filter(p => p.year === f.academicyear), [options.programs, f.academicyear]), program = programs.find(p => p.programcode === f.programcode) || null;
  const semesters = useMemo(() => sortSem([...new Set([...(options.semesterOptions || []), f.semester].filter(Boolean))]), [options.semesterOptions, f.semester]);
  const needs = mode === 'Cheque' ? ['chequeNumber', 'Enter the cheque number'] : ['NEFT', 'RTGS', 'Card'].includes(mode) ? ['utrReference', 'Enter the reference number'] : mode === 'UPI' ? ['upiReference', 'Enter the UPI reference'] : null, refWrong = needs && !String(details[needs[0]] || '').trim() ? needs[1] : '';
  const act = async fn => { setTried(true); setError(''); if (Object.keys(wrong).length) return; setBusy(true); try { await fn(); } catch (x) { setError(msg(x, 'Unable to save. Please try again.')); } finally { setBusy(false); } };
  const body = { ...f, studentid: student._id, amount: Number(f.amount) };
  const collect = () => (refWrong ? setTried(true) : act(async () => {
    const { data } = (await post('/credit/collect', { ...body, requestid: request.current, paymode: mode, reference: referenceFor(mode, details), chequenumber: details.chequeNumber || '', paydetails: paymentDetailsText(mode, details) })).data;
    request.current = newRequest(); setF(x => ({ ...x, feeitem: '', amount: '', remarks: '' })); setDetails({}); setTried(false); onDone(data);
  }));
  const qr = ({ gateway, minutes }) => act(async () => { try { onQr((await post('/credit/qr', { ...body, gateway, minutes, origin: window.location.origin })).data.data); } catch (x) { const old = x?.response?.data?.existing; if (old) onQr(old); throw x; } });
  const two = { display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 };
  return <Card elevation={0} sx={panel}>
    <Stack direction="row" gap={1.5} alignItems="center" sx={{ mb: 2 }}><Avatar variant="rounded" sx={{ bgcolor: alpha(COLOR, 0.12), color: COLOR, borderRadius: '12px' }}><Payments /></Avatar><Box sx={{ flex: 1 }}><T bold size={17}>Ad hoc fee</T><T muted size={13}>Goes to the credit ledger only. The fees ledger is not changed.</T></Box><Button size="small" startIcon={<QrCode2 />} onClick={onQrList}>QR payments</Button></Stack>
    <Box sx={two}>
      <Autocomplete size="small" disableClearable options={options.years || []} value={f.academicyear || null} onChange={(_, v) => set('academicyear', v)} renderInput={p => <TextField {...p} label="Academic year" error={!!e.academicyear} helperText={e.academicyear} />} />
      <Autocomplete size="small" options={programs} value={program} getOptionLabel={p => `${p.program} (${p.programcode})`} isOptionEqualToValue={(a, b) => a.programcode === b.programcode} noOptionsText="No programs for this year" onChange={(_, v) => setF(x => ({ ...x, programcode: v?.programcode || '', program: v?.program || '' }))} renderInput={p => <TextField {...p} label="Program" error={!!e.programcode} helperText={e.programcode} />} />
      <Autocomplete size="small" options={semesters} value={f.semester || null} onChange={(_, v) => set('semester', v || '')} renderInput={p => <TextField {...p} label="Semester" />} />
      <TextField size="small" label="Regulation" value={f.regulation} onChange={x => set('regulation', x.target.value)} inputProps={{ maxLength: 100 }} />
      <Free label="Fee category" options={options.feecategories} value={f.feecategory} onChange={v => set('feecategory', v)} error={e.feecategory} />
      <Free label="Fee item" options={options.feeitems} value={f.feeitem} onChange={v => set('feeitem', v)} error={e.feeitem} />
      <TextField size="small" type="number" label="Amount" value={f.amount} onChange={x => set('amount', x.target.value)} error={!!e.amount} helperText={e.amount} InputProps={{ startAdornment: <InputAdornment position="start">₹</InputAdornment> }} inputProps={{ min: 1, step: '0.01' }} />
      <TextField size="small" type="date" label="Date paid" InputLabelProps={{ shrink: true }} value={f.datepaid} onChange={x => set('datepaid', x.target.value)} disabled={mode === 'QR code'} error={!!e.datepaid} helperText={e.datepaid} inputProps={{ max: todayIndia() }} />
      <TextField size="small" label="Fee group (optional)" value={f.feegroup} onChange={x => set('feegroup', x.target.value)} inputProps={{ maxLength: 100 }} />
      <TextField size="small" label="Remarks (optional)" value={f.remarks} onChange={x => set('remarks', x.target.value)} inputProps={{ maxLength: 300 }} />
    </Box>
    <T muted bold size={12.5} sx={{ mt: 2.5, mb: 1 }}>PAYMENT MODE</T>
    <ToggleButtonGroup exclusive value={mode} onChange={(_, v) => { if (v) { setMode(v); setDetails({}); setError(''); } }} sx={{ flexWrap: 'wrap', gap: 0.75, '& .MuiToggleButton-root': { border: '1px solid #e2e8f0 !important', borderRadius: '10px !important', px: 2, textTransform: 'none', fontWeight: 700 }, '& .Mui-selected': { bgcolor: `${alpha(COLOR, 0.12)} !important`, color: `${COLOR} !important`, borderColor: `${COLOR} !important` } }}>{MODES.map(m => <ToggleButton key={m} value={m}>{m === 'QR code' && <QrCode2 sx={{ fontSize: 18, mr: 0.5 }} />}{m}</ToggleButton>)}</ToggleButtonGroup>
    {modeFields[mode] && <Box sx={{ ...two, mt: 2 }}>{modeFields[mode].map(([k, l]) => <TextField key={`${mode}-${k}`} size="small" label={l} type={k === 'chequeDate' ? 'date' : 'text'} InputLabelProps={k === 'chequeDate' ? { shrink: true } : undefined} value={details[k] || ''} onChange={x => setDetails(p => ({ ...p, [k]: x.target.value }))} error={tried && needs?.[0] === k && !!refWrong} helperText={tried && needs?.[0] === k ? refWrong || undefined : undefined} />)}</Box>}
    {mode === 'Cheque' && <Alert severity="info" sx={{ mt: 2 }}>The credit stays on hold, without a receipt, until you confirm that the cheque has cleared.</Alert>}
    {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
    {mode === 'QR code' ? <QrSetup programcode={f.programcode} busy={busy} disabled={busy} total={Number(f.amount) || 0} onCreate={qr} />
      : <Button fullWidth size="large" variant="contained" disabled={busy} onClick={collect} startIcon={busy ? <CircularProgress size={18} color="inherit" /> : <Receipt />} sx={{ mt: 2.5, py: 1.4, borderRadius: '14px', fontWeight: 800, fontSize: 16, background: `linear-gradient(120deg, ${COLOR}, #4f46e5)` }}>{busy ? 'Saving…' : mode === 'Cheque' ? 'Record cheque' : `Collect ${Number(f.amount) > 0 ? inr(f.amount) : ''} & generate receipt`}</Button>}
  </Card>;
});
function Collect({ options, onChanged }) {
  const [student, setStudent] = useState(null), [wallet, setWallet] = useState(null), [error, setError] = useState(''), [notice, setNotice] = useState(''), [receipt, setReceipt] = useState(null), [qr, setQr] = useState(null), [list, setList] = useState(false), [open, setOpen] = useState(null), [turn, setTurn] = useState(0), id = student?._id;
  useEffect(() => {
    if (!id) return undefined; const c = new AbortController(); setError('');
    get(`/credit/student/${id}`, {}, c.signal).then(r => setWallet(r.data.data)).catch(e => { if (!c.signal.aborted) setError(msg(e, 'Unable to load this student’s credit')); });
    return () => c.abort();
  }, [id, turn]);
  const pick = useCallback(s => { setStudent(s); setWallet(null); setNotice(''); }, []), openList = useCallback(() => setList(true), []);
  const reload = useCallback(() => { setTurn(t => t + 1); onChanged(); }, [onChanged]);
  const done = useCallback(d => { setNotice(d.status === 'On hold' ? `Cheque recorded. ${inr(d.amount)} is on hold until it clears.` : `${inr(d.amount)} added to the credit ledger.`); if (d.transactionid) setReceipt(d.transactionid); reload(); }, [reload]);
  const paid = useCallback(tid => { setQr(null); setNotice('QR payment received.'); setReceipt(tid); reload(); }, [reload]);
  return <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '380px 1fr' }, gap: 2.5, alignItems: 'start' }}>
    <Box sx={{ position: { lg: 'sticky' }, top: 16 }}><StudentFinder onPick={pick} picked={id} /></Box>
    <Stack gap={2.5} sx={{ minWidth: 0 }}>
      {!student ? <Card elevation={0} sx={{ ...panel, textAlign: 'center', py: 8 }}><Avatar sx={{ width: 64, height: 64, mx: 'auto', bgcolor: alpha(COLOR, 0.1), color: COLOR }}><PersonSearch fontSize="large" /></Avatar><T bold size={18} sx={{ mt: 1.5 }}>Pick a student</T><T muted>Then enter the fee details and collect the amount at the counter or with a QR code.</T></Card> : <>
        <Box sx={{ p: 2.5, borderRadius: '20px', color: '#fff', background: 'linear-gradient(120deg, #4c1d95, #7c3aed 55%, #4f46e5)' }}><Stack direction="row" gap={2} alignItems="center"><Avatar src={student.photo || undefined} sx={{ width: 56, height: 56, bgcolor: 'rgba(255,255,255,.2)', fontWeight: 800 }}>{String(student.name || '?')[0]}</Avatar><Box sx={{ flex: 1, minWidth: 0 }}><T bold size={21}>{student.name}</T><T size={13} sx={{ opacity: 0.9 }}>{[student.regno, student.programcode, student.semester && `Semester ${student.semester}`, student.phone].filter(Boolean).join(' · ')}</T></Box><Box sx={{ textAlign: 'right' }}><T size={12.5} sx={{ opacity: 0.85 }}>Credit available</T><T bold size={26}>{wallet ? inr(wallet.available) : '…'}</T></Box></Stack></Box>
        {error && <Alert severity="error">{error}</Alert>}{notice && <Alert severity="success" onClose={() => setNotice('')}>{notice}</Alert>}
        <CollectForm key={id} student={student} options={options} onDone={done} onQr={setQr} onQrList={openList} />
        <Card elevation={0} sx={panel}><T bold size={17} sx={{ mb: 1.5 }}>Credits of this student</T>
          {!wallet && !error && <Skeleton variant="rounded" height={70} />}{wallet && !wallet.rows.length && <T muted>No credit yet.</T>}
          <Stack gap={1}>{wallet?.rows.map(r => <Box key={r._id} component="button" type="button" onClick={() => setOpen(r._id)} aria-label={`Open credit ${r.creditno}`} sx={{ all: 'unset', boxSizing: 'border-box', cursor: 'pointer', display: 'flex', gap: 2, alignItems: 'center', p: 1.5, borderRadius: '14px', border: '1px solid #e2e8f0', '&:hover': { bgcolor: '#faf5ff' }, '&:focus-visible': { outline: `2px solid ${COLOR}` } }}><Box sx={{ flex: 1, minWidth: 0 }}><T bold>{r.feeitem}</T><T muted size={12.5}>{[showDay(r.datepaid), r.paymode, r.source].filter(Boolean).join(' · ')}</T></Box><Box sx={{ textAlign: 'right' }}><T bold>{inr(r.balance)}</T><T muted size={12}>of {inr(r.amount)}</T></Box><StatusChip s={r.status} /></Box>)}</Stack></Card>
      </>}
    </Stack>
    <QrList open={list} onClose={() => setList(false)} onOpen={setQr} refreshKey={qr ? 1 : 0} />
    {qr && <QrPopup row={qr} onClose={() => setQr(null)} onPaid={paid} />}
    {open && <CreditDetail id={open} onClose={() => setOpen(null)} onChanged={reload} onReceipt={setReceipt} />}
    <FeeReceiptPopup id={receipt} onClose={() => setReceipt(null)} />
  </Box>;
}

export default function CreditLedger({ view, go, options, status, onChanged, onToast }) {
  const [data, setData] = useState(null), [error, setError] = useState(''), [upload, setUpload] = useState(false), [turn, setTurn] = useState(0);
  useEffect(() => { const c = new AbortController(); setError(''); get('/credit/summary', {}, c.signal).then(r => setData(r.data)).catch(e => { if (!c.signal.aborted) setError(msg(e, 'Unable to load the credit ledger')); }); return () => c.abort(); }, [turn, view]);
  const s = data?.data, changed = useCallback(() => { setTurn(t => t + 1); onChanged(); }, [onChanged]);
  const report = (id = '') => go({ view: 'credit-report', id });
  return <FieldTheme><Stack gap={2.5} sx={{ ...inputScope, ...tableFix }}>
    {error && <Alert severity="error" action={<Button onClick={() => setTurn(t => t + 1)}>Retry</Button>}>{error}</Alert>}
    {view === 'credit' && !s && !error && <Skeleton variant="rounded" height={220} />}
    {view === 'credit' && s && <>
      <Kpis items={[moneyKpi('Credit available', s.available, '#15803d', Savings), moneyKpi('Received in total', s.amount, COLOR, Payments), moneyKpi('Used for fees', s.used, '#0369a1', TaskAlt), moneyKpi('On hold', s.onhold, '#b45309', HourglassTop)]} />
      <Grid min={320}>
        <BigBox icon={PointOfSale} color={COLOR} title="Collect ad hoc fee" text="Take any amount from a student in cash, UPI, card, NEFT, RTGS, cheque or by QR code, with a receipt." stats={[[fmt(s.today.count), 'collected today'], [inr(s.today.amount), 'today', '#15803d']]} action="Collect a fee" onClick={() => go({ view: 'credit-collect' })} />
        <BigBox icon={Assessment} color="#4338ca" title="Credit report" text="Every credit with the student, fee, payment and where it was used. Search on any field, export to Excel or print." stats={[[fmt(s.count), 'credits'], [fmt(s.utilized), 'utilized', '#64748b'], [fmt(s.partly), 'partly used', '#0369a1']]} action="Open report" onClick={() => report()} />
        <BigBox icon={HourglassTop} color="#b45309" title="Waiting for confirmation" text="Cheques that have not cleared and online payments the gateway has not confirmed. They cannot be used yet." stats={[[fmt(s.onholdcount), 'on hold'], [inr(s.onhold), 'amount']]} action="Check them" onClick={() => report('On hold')} />
        <BigBox icon={AccountBalanceWallet} color="#0369a1" title="Counter fee with credit" text="Collect fees from ledger with the student’s credit taken off the amount to pay." stats={[[fmt(s.availablecount), 'credits ready to use', '#15803d'], [inr(s.used), 'used so far']]} action="Open counter fee" onClick={() => go({ view: 'ledger-credit' })} />
        <BigBox icon={CloudUpload} color="#0f766e" title="Upload from Excel" text="Add credits for money that was received earlier. The template has sample rows." stats={[[2000, 'rows at a time']]} action="Upload" onClick={() => setUpload(true)} />
      </Grid>
    </>}
    {view === 'credit-collect' && <Collect options={options} onChanged={onChanged} />}
    {view === 'credit-report' && <CreditReport key={status} status={status} institution={data?.institution} onChanged={onChanged} onToast={onToast} />}
    {upload && <Upload onClose={() => setUpload(false)} onDone={changed} />}
  </Stack></FieldTheme>;
}
