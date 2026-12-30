// Edit lead > Payments: application fee, entrance test fee (when the program has one) and provisional admission fee of each program the candidate chose.
// Amount and paid status come from the server (/api/v2/crm2-lead-admin/lead/:id/program-fees), which shares them with the application form and lead login.
import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Avatar, Box, Button, Chip, CircularProgress, IconButton, MenuItem, Skeleton, Stack, TextField, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { AccountBalanceWallet, CheckCircle, HourglassTop, HowToReg, Quiz, InfoOutlined, Payments, QrCode2, ReceiptLong, Refresh, School, Undo } from '@mui/icons-material';
import ep1 from '../api/ep1';
import global1 from './global1';
import { Popup } from './FeesReportParts';
import { ReceiptActions } from './FeeReceiptPopup';

const admin = '/api/v2/crm2-lead-admin', scope = () => ({ colid: global1.colid, user: global1.user || global1.email, token: global1.token });
const inr = v => `₹${Number(v || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`, day = v => (v ? new Date(v).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '');
const today = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10), wrong = e => e?.response?.data?.message || e?.message || 'Something went wrong';
const LOOK = { Paid: ['#059669', CheckCircle, 'Paid'], Checking: ['#b45309', HourglassTop, 'Being checked'], Pending: ['#4f46e5', Payments, 'To pay'], 'Not set': ['#64748b', InfoOutlined, 'No fee set'] };
const METHODS = ['Cash', 'UPI', 'Card', 'Cheque', 'Demand draft', 'Bank transfer', 'Other'], NUMBER = { UPI: 'UPI transaction number', Card: 'Card slip number', Cheque: 'Cheque number', 'Demand draft': 'Draft number', 'Bank transfer': 'UTR number' };
const T = ({ size = 14, bold, muted, sx, ...p }) => <Typography component="div" sx={{ fontSize: `${size}px !important`, fontWeight: bold ? 800 : 500, color: muted ? '#64748b' : 'inherit', lineHeight: 1.4, ...sx }} {...p} />;
const small = { borderRadius: '10px', fontWeight: 700, textTransform: 'none' };

export function RecordForm({ leadId, program, fee, methods, onClose, onDone }) {
  const [f, setF] = useState({ method: 'Cash', reference: '', bankname: '', chequedate: today(), paiddate: today(), notes: '' }), [tried, setTried] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const bank = ['Cheque', 'Demand draft'].includes(f.method), set = k => e => setF(s => ({ ...s, [k]: e.target.value }));
  const bad = {
    reference: f.method === 'Cash' ? '' : !f.reference.trim() ? 'Enter the number' : f.method === 'Cheque' && !/^\d{6,9}$/.test(f.reference.trim()) ? 'A cheque number has 6 to 9 digits' : '',
    bankname: bank && !f.bankname.trim() ? 'Enter the bank name' : '', chequedate: bank && !f.chequedate ? 'Enter the date' : '', paiddate: !f.paiddate ? 'Enter the date' : f.paiddate > today() ? 'This date is in the future' : ''
  };
  const help = k => (tried && bad[k] ? { error: true, helperText: bad[k] } : {});
  const save = async () => {
    setTried(true); if (Object.values(bad).some(Boolean)) return; setBusy(true); setError('');
    try { const r = await ep1.post(`${admin}/lead/${leadId}/program-fees/record`, { ...scope(), key: program.key, kind: fee.kind, amount: fee.amount, ...f }); onDone(r.data); } catch (e) { setError(wrong(e)); setBusy(false); }
  };
  return <Popup open onClose={busy ? undefined : onClose} width="sm" color="#059669" icon={ReceiptLong} title={`Record ${fee.name.toLowerCase()}`} subtitle={`${program.program} · ${program.academicyear}`}
    actions={<><Button onClick={onClose} disabled={busy}>Cancel</Button><Button variant="contained" color="success" disabled={busy} onClick={save} startIcon={busy ? <CircularProgress size={16} color="inherit" /> : <CheckCircle />} sx={small}>{busy ? 'Saving…' : `Save ${inr(fee.amount)}`}</Button></>}>
    <Stack gap={2}>
      {error && <Alert severity="error">{error}</Alert>}
      <Box sx={{ p: 2, borderRadius: '16px', color: '#fff', background: 'linear-gradient(135deg, #059669, #0f766e)' }}><T size={13} sx={{ opacity: 0.85 }}>Amount received (from Fees setup)</T><T bold size={30}>{inr(fee.amount)}</T></Box>
      <Box role="radiogroup" aria-label="Received by" sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>{(methods?.length ? methods : METHODS).map(m => <Chip key={m} role="radio" aria-checked={f.method === m} label={m} onClick={() => setF(s => ({ ...s, method: m, reference: '' }))} color={f.method === m ? 'success' : 'default'} variant={f.method === m ? 'filled' : 'outlined'} sx={{ fontWeight: 700 }} />)}</Box>
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
        {f.method !== 'Cash' && <TextField size="small" label={NUMBER[f.method] || 'Reference number'} value={f.reference} onChange={set('reference')} inputProps={{ maxLength: 60 }} {...help('reference')} />}
        {bank && <TextField size="small" label="Bank name" value={f.bankname} onChange={set('bankname')} inputProps={{ maxLength: 100 }} {...help('bankname')} />}
        {bank && <TextField size="small" type="date" label={f.method === 'Cheque' ? 'Cheque date' : 'Draft date'} value={f.chequedate} onChange={set('chequedate')} InputLabelProps={{ shrink: true }} {...help('chequedate')} />}
        <TextField size="small" type="date" label="Received on" value={f.paiddate} onChange={set('paiddate')} InputLabelProps={{ shrink: true }} inputProps={{ max: today() }} {...help('paiddate')} />
      </Box>
      <TextField size="small" label="Note (optional)" value={f.notes} onChange={set('notes')} inputProps={{ maxLength: 300 }} />
      {f.method === 'Cheque' && <Alert severity="info">You get a receipt now, marked subject to realisation. The fee becomes Paid when you click Cheque cleared.</Alert>}
    </Stack>
  </Popup>;
}
function LinkForm({ leadId, program, fee, gateways, onClose, onDone }) {
  const [days, setDays] = useState(7), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const save = async () => { setBusy(true); setError(''); try { const r = await ep1.post(`${admin}/lead/${leadId}/program-fees/link`, { ...scope(), key: program.key, kind: fee.kind, amount: fee.amount, validdays: days }); onDone(r.data.data); } catch (e) { setError(wrong(e)); setBusy(false); } };
  return <Popup open onClose={busy ? undefined : onClose} width="xs" icon={QrCode2} title={`QR for ${fee.name.toLowerCase()}`} subtitle={`${program.program} · ${inr(fee.amount)}`}
    actions={<><Button onClick={onClose} disabled={busy}>Cancel</Button><Button variant="contained" disabled={busy || !gateways.length} onClick={save} startIcon={busy ? <CircularProgress size={16} color="inherit" /> : <QrCode2 />} sx={small}>Create QR and link</Button></>}>
    <Stack gap={2}>{error && <Alert severity="error">{error}</Alert>}
      {gateways.length ? <Alert severity="info">The candidate can pay with {gateways.map(g => g.name).join(', ')}.</Alert> : <Alert severity="warning">No payment gateway is active. Set up Cashfree, Easebuzz or ICICI first.</Alert>}
      <TextField select size="small" label="Valid for" value={days} onChange={e => setDays(Number(e.target.value))}>{[1, 3, 7, 15, 30].map(d => <MenuItem key={d} value={d}>{d} day{d > 1 ? 's' : ''}</MenuItem>)}</TextField></Stack>
  </Popup>;
}
function ChequeForm({ cheque, cleared, onClose, onDone }) {
  const [date, setDate] = useState(today()), [note, setNote] = useState(''), [tried, setTried] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const bad = cleared ? !date || date > today() : note.trim().length < 3;
  const save = async () => { setTried(true); if (bad) return; setBusy(true); setError(''); try { const r = await ep1.post(`${admin}/payments/${cheque._id}/cheque`, { ...scope(), cleared, ...(cleared ? { date } : { note: note.trim() }) }); onDone(r.data); } catch (e) { setError(wrong(e)); setBusy(false); } };
  return <Popup open onClose={busy ? undefined : onClose} width="xs" color={cleared ? '#059669' : '#b45309'} icon={cleared ? CheckCircle : Undo} title={cleared ? 'Cheque cleared' : 'Cheque returned'} subtitle={`${cheque.reference} · ${cheque.bankname} · ${inr(cheque.amount)}`}
    actions={<><Button onClick={onClose} disabled={busy}>Cancel</Button><Button variant="contained" color={cleared ? 'success' : 'warning'} disabled={busy} onClick={save} sx={small}>{cleared ? 'Mark as paid' : 'Mark as returned'}</Button></>}>
    <Stack gap={2}>{error && <Alert severity="error">{error}</Alert>}
      {cleared ? <TextField size="small" type="date" label="Cleared on" value={date} onChange={e => setDate(e.target.value)} InputLabelProps={{ shrink: true }} error={tried && bad} helperText={tried && bad ? 'Enter a date up to today' : 'The day the money reached your bank'} />
        : <TextField size="small" multiline minRows={2} label="Reason" value={note} onChange={e => setNote(e.target.value)} inputProps={{ maxLength: 300 }} error={tried && bad} helperText={tried && bad ? 'Write the reason (at least 3 letters)' : 'The fee opens again, so it can be paid in another way'} />}</Stack>
  </Popup>;
}
// Receipt right after a payment, or any time later: `load` gets it from the server, or `data` is already here.
export function LeadReceipt({ data: given, load, title, onClose }) {
  const [data, setData] = useState(given || null), [error, setError] = useState(''), run = useRef(load); const r = data?.receipt;
  useEffect(() => { let on = true; if (!given) run.current().then(x => on && setData(x)).catch(e => on && setError(wrong(e))); return () => { on = false; }; }, [given]);
  return <Popup open onClose={onClose} width="sm" color="#0f766e" icon={ReceiptLong} title={title || 'Receipt'} subtitle={r?.receiptno} actions={r && <ReceiptActions data={data} options={{ group: false, semester: false, address: false }} />}>
    {error ? <Alert severity="error">{error}</Alert> : !r ? <Skeleton variant="rounded" height={170} /> : <Stack gap={1.5}>
      <Box sx={{ p: 2.5, borderRadius: '18px', textAlign: 'center', bgcolor: alpha(r.pendingcheque ? '#d97706' : '#059669', 0.08) }}>{r.pendingcheque ? <HourglassTop sx={{ color: '#b45309', fontSize: 38 }} /> : <CheckCircle sx={{ color: '#059669', fontSize: 38 }} />}<T bold size={28}>{inr(r.totalpaid)}</T><T muted>{r.pendingcheque ? 'Cheque received, subject to realisation' : 'Payment received'}</T></Box>
      {[['Candidate', r.student], ['For', r.items.map(i => i.feeitem).join(', ')], ['Program', r.program], ['Academic year', r.academicyear], ['Paid by', r.paymode], ['Reference', r.referenceNumber], ['Date', day(r.paiddate)]].filter(x => x[1]).map(([l, v]) => <Stack key={l} direction="row" justifyContent="space-between" gap={2}><T muted size={13.5}>{l}</T><T bold size={13.5} sx={{ textAlign: 'right', overflowWrap: 'anywhere' }}>{v}</T></Stack>)}</Stack>}
  </Popup>;
}

const FeeCard = memo(function FeeCard({ program, fee, onAct }) {
  const [color, Icon, label] = LOOK[fee.status] || LOOK.Pending, act = what => () => onAct(what, program, fee), Kind = { Provisional: HowToReg, Entrance: Quiz }[fee.kind] || ReceiptLong;
  return <Box aria-label={fee.name} role="group" sx={{ p: 2, borderRadius: '18px', border: '1px solid', borderColor: alpha(color, 0.28), background: `linear-gradient(160deg, ${alpha(color, 0.08)}, #fff 62%)`, display: 'flex', flexDirection: 'column', gap: 1 }}>
    <Stack direction="row" alignItems="center" gap={1}><Avatar variant="rounded" sx={{ width: 34, height: 34, borderRadius: '10px', bgcolor: alpha(color, 0.14), color }}><Kind fontSize="small" /></Avatar><T bold size={14.5} sx={{ flex: 1 }}>{fee.name}</T><Chip size="small" icon={<Icon style={{ color }} />} label={label} sx={{ fontWeight: 700, color, bgcolor: alpha(color, 0.1) }} /></Stack>
    <T bold size={26}>{fee.status === 'Not set' ? '–' : inr(fee.amount)}</T>
    {fee.status === 'Not set' && <T muted size={12.5}>Add it in Fees dashboard admin &gt; Fees setup for {program.programcode}, {program.academicyear}.</T>}
    {fee.status === 'Paid' && <T size={12.5} sx={{ color, overflowWrap: 'anywhere' }}>{[fee.bystaff ? 'Recorded here' : 'Paid online', day(fee.paidon), fee.method, fee.ref && `ref ${fee.ref}`].filter(Boolean).join(' · ')}</T>}
    {fee.status === 'Checking' && <T size={12.5} sx={{ color }}>{fee.cheque ? `Cheque ${fee.cheque.reference} · ${fee.cheque.bankname} · dated ${day(fee.cheque.chequedate)}` : 'Money came in but needs a check in Fees dashboard admin. Do not collect it again.'}</T>}
    {fee.link && <T muted size={12.5}>QR ready, valid till {day(fee.link.expiresAt)}</T>}
    <Stack direction="row" gap={1} flexWrap="wrap" sx={{ mt: 'auto', pt: 0.5 }}>
      {fee.status === 'Pending' && <><Button size="small" variant="contained" startIcon={<Payments />} aria-label={`Accept ${fee.name}`} onClick={act('record')} sx={{ ...small, bgcolor: '#059669', '&:hover': { bgcolor: '#047857' } }}>Accept payment</Button>
        <Button size="small" variant="outlined" startIcon={<QrCode2 />} aria-label={`QR for ${fee.name}`} onClick={act(fee.link ? 'qr' : 'link')} sx={small}>{fee.link ? 'Show QR' : 'Create QR'}</Button></>}
      {fee.status === 'Paid' && <Button size="small" variant="outlined" color="success" startIcon={<ReceiptLong />} aria-label={`${fee.name} receipt`} onClick={act('receipt')} sx={small}>Receipt</Button>}
      {fee.cheque && <><Button size="small" variant="contained" color="success" onClick={act('cleared')} sx={small}>Cheque cleared</Button><Button size="small" color="warning" onClick={act('returned')} sx={small}>Returned</Button><Button size="small" startIcon={<ReceiptLong />} onClick={act('chequereceipt')} sx={small}>Receipt</Button></>}
    </Stack>
  </Box>;
});
// onLoaded gives the fees the candidate paid without staff, onChanged runs after something is saved, onQr opens the QR popup of the page.
const LeadFeeDesk = memo(function LeadFeeDesk({ lead, version = 0, onLoaded, onChanged, onQr }) {
  const [data, setData] = useState(null), [error, setError] = useState(''), [note, setNote] = useState(''), [busy, setBusy] = useState(false), [chosen, setChosen] = useState(''), [open, setOpen] = useState(null), last = useRef(0), leadId = lead._id;
  const load = useCallback(async check => {
    const run = ++last.current; setBusy(true);
    try { const r = (await ep1.get(`${admin}/lead/${leadId}/program-fees`, { params: { ...scope(), ...(check ? { check: '1' } : {}) } })).data; if (run !== last.current) return; setData({ programs: r.programs || [], gateways: r.gateways || [], methods: r.methods || [] }); onLoaded?.(r.candidate || []); setError(''); }
    catch (e) { if (run === last.current) setError(e?.response?.status === 404 && !e.response.data?.message ? 'Restart the server to use these fees.' : wrong(e)); }
    if (run === last.current) setBusy(false);
  }, [leadId, onLoaded]);
  useEffect(() => { load(); return () => { last.current += 1; }; }, [load, version]);
  const receiptOf = useCallback((key, kind) => async () => (await ep1.post(`${admin}/lead/${leadId}/program-fees/receipt`, { ...scope(), key, kind })).data.data, [leadId]);
  const act = useCallback((what, program, fee) => (what === 'qr' ? onQr(fee.link) : setOpen({ what, program, fee })), [onQr]);
  const saved = message => { setNote(message || ''); load(); onChanged?.(); };
  const program = data?.programs.find(p => p.key === chosen) || data?.programs[0], what = open?.what, close = () => setOpen(null);
  return <Box role="region" aria-label="Application and admission fees" sx={{ mb: 2, p: 2, borderRadius: '18px', border: '1px solid #e0e7ff', background: 'linear-gradient(160deg, #eef2ff, #fff 55%)' }}>
    <Stack direction="row" alignItems="center" gap={1.25} sx={{ mb: 1.5 }}><Avatar variant="rounded" sx={{ borderRadius: '12px', bgcolor: alpha('#4f46e5', 0.12), color: '#4f46e5' }}><School /></Avatar><Box sx={{ flex: 1, minWidth: 0 }}><T bold size={16}>Application and admission fees</T><T muted size={12.5}>Shared with the candidate's application and lead login</T></Box>
      <Tooltip title="Check online payments now"><span><IconButton aria-label="Check online payments now" disabled={busy} onClick={() => load(true)}>{busy ? <CircularProgress size={20} /> : <Refresh />}</IconButton></span></Tooltip></Stack>
    {error && <Alert severity="error" sx={{ mb: 1.5 }} action={<Button color="inherit" size="small" onClick={() => load()}>Try again</Button>}>{error}</Alert>}{note && <Alert severity="success" sx={{ mb: 1.5 }} onClose={() => setNote('')}>{note}</Alert>}
    {!data ? !error && <Skeleton variant="rounded" height={150} /> : !program ? <Alert severity="info" icon={<AccountBalanceWallet />}>No program is chosen yet. Add one in Programs interested, then refresh here.</Alert> : <>
      {data.programs.length > 1 ? <TextField select fullWidth size="small" label="Program" value={program.key} onChange={e => setChosen(e.target.value)} sx={{ mb: 1.5, bgcolor: '#fff' }}>{data.programs.map(p => <MenuItem key={p.key} value={p.key}>{p.program} · {p.academicyear}{p.application ? ' · applied' : ''}</MenuItem>)}</TextField> : <T bold size={14}>{program.program} · {program.academicyear}</T>}
      <T muted size={12.5} sx={{ mb: 1.5 }}>{program.application ? `Application ${program.application.number}` : 'Application not submitted yet. A fee paid now moves to the application when it is submitted.'}</T>
      <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 230px), 1fr))' }}>{program.fees.map(f => <FeeCard key={f.kind} program={program} fee={f} onAct={act} />)}</Box></>}
    {what === 'record' && <RecordForm leadId={leadId} program={open.program} fee={open.fee} methods={data.methods} onClose={close} onDone={r => { setOpen({ what: 'done', receipt: r.receipt }); saved(r.message); }} />}
    {what === 'link' && <LinkForm leadId={leadId} program={open.program} fee={open.fee} gateways={data.gateways} onClose={close} onDone={p => { close(); saved(''); onQr(p); }} />}
    {['cleared', 'returned'].includes(what) && <ChequeForm cheque={open.fee.cheque} cleared={what === 'cleared'} onClose={close} onDone={r => { close(); saved(r.message); }} />}
    {what === 'done' && <LeadReceipt data={open.receipt} title="Payment recorded" onClose={close} />}
    {what === 'receipt' && <LeadReceipt load={receiptOf(open.program.key, open.fee.kind)} onClose={close} />}
    {what === 'chequereceipt' && <LeadReceipt load={paymentReceipt(open.fee.cheque._id)} onClose={close} />}
  </Box>;
});
export const paymentReceipt = id => async () => (await ep1.post(`${admin}/payments/${id}/receipt`, scope())).data.data;
export const candidateReceipt = (leadId, row) => async () => (await ep1.post(`${admin}/lead/${leadId}/program-fees/receipt`, { ...scope(), key: row.key, kind: row.kind })).data.data;
export default LeadFeeDesk;
