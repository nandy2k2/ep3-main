// Fees dashboard admin > Fee collection > Counter fee > Miscellaneous fees: from students, from non students, and the report.
import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Autocomplete, Box, Button, Card, IconButton, InputAdornment, Stack, TextField } from '@mui/material';
import { Add, Assessment, Cancel, CloudUpload, DeleteOutline, Groups, Payments, PersonAddAlt1, Receipt, School } from '@mui/icons-material';
import { get, post, msg, fmt, inr, todayIndia } from './feesDashboardApi';
import { BigBox, Grid } from './feesDashboardUi';
import { T, moneyKpi, panel } from './FeesReportParts';
import { StudentFinder, paymentDetailsText, referenceFor } from './FeesFromLedger';
import { BulkUpload, readUpload, saveTemplate } from './OnboardingKit';
import { excelDate } from './academicCoordinatorModel';
import { newRequest } from './CreditLedger';
import FeeReceiptPopup from './FeeReceiptPopup';
import { Big, DeskReport, Finder, ModeDetails, Modes, Notes, PickStudent, Shell, StudentBand, amountError, missingRef, notesError, notesList, three } from './FeesDeskKit';

const COLOR = '#0369a1', MODES = ['Cash', 'UPI', 'Card', 'NEFT', 'RTGS', 'Cheque'];
export const MISC = ['misc', 'misc-students', 'misc-nonstudents', 'misc-report'];
export const miscCrumbs = v => [MISC.includes(v) && ['Miscellaneous fees', { view: 'misc' }], v === 'misc-students' && ['From students', { view: v }], v === 'misc-nonstudents' && ['From non students', { view: v }], v === 'misc-report' && ['Miscellaneous fees report', { view: v }]];

/* ---------- Excel ---------- */
const PAY = { 'Fee Item': 'ID card', 'Fee Category': 'Miscellaneous', Amount: 150, 'Date Paid': '2026-12-01', 'Payment Mode': 'Cash', Reference: '', 'Cheque Date': '', Remarks: 'Lost card' }, PAY2 = { ...PAY, 'Fee Item': 'Hall rent', Amount: 2000, 'Payment Mode': 'UPI', Reference: '634512345678', Remarks: '' };
const SAMPLES = { 'misc-students': [{ 'Reg No': 'SAMPLE001', 'Academic Year': '2026-27', ...PAY }, { 'Reg No': 'SAMPLE002', 'Academic Year': '', ...PAY2 }], 'misc-nonstudents': [{ Name: 'Sample Person', Phone: '9000000000', Email: '', 'Reg No': '', Address: '12 Lake Road', 'Academic Year': '2026-27', 'Program Code': '', ...PAY }, { Name: 'Second Person', Phone: '9000000001', Email: 'second@example.com', 'Reg No': '', Address: '', 'Academic Year': '2026-27', 'Program Code': '', ...PAY2 }] };
const guide = outsider => [...(outsider ? [['Name, Phone, Academic Year', 'Required. Each person is added to the user master as a student.'], ['Email, Reg No, Address, Program Code', 'Optional. A blank reg no is made by the system.']] : [['Reg No', 'Required. It must belong to a student.'], ['Academic Year', 'Optional. Blank takes it from the student.']]), ['Fee Item, Amount', 'Required.'], ['Fee Category', 'Optional. Blank means Miscellaneous.'], ['Date Paid', 'Required. YYYY-MM-DD or DD/MM/YYYY, not in the future.'], ['Payment Mode', 'Required. Cash, UPI, Card, NEFT, RTGS or Cheque.'], ['Reference', 'Required for every mode except Cash. For a cheque, enter the cheque number.'], ['Cheque Date', 'Required for a cheque. Not in the future.']].map(([Column, How]) => ({ Column, 'How to fill': How }));
export function DeskUpload({ kind, path, title, note, color, samples, guide: how, columns, dates, resultColumns, onClose, onDone, size = 200, warning, same }) {
  const raw = useRef(new Map());
  const check = async file => { const rows = (await readUpload(kind, file)).map(r => ({ ...r, ...Object.fromEntries(dates.map(d => [d, r[d] ? String(excelDate(r[d])) : ''])) })); if (rows.length > 500) throw Error('Upload at most 500 rows at a time'); raw.current = new Map(rows.map(r => [r.rowNumber, r])); return { rows: (await post(`${path}/upload-check`, { rows })).data.rows, warnings: warning ? [warning] : [] }; };
  // Rows that belong together (one cheque, one request) must travel in one call.
  const send = async (rows, progress) => { const out = [], step = same ? rows.length : size; for (let i = 0; i < rows.length; i += step) { out.push(...(await post(`${path}/upload`, { rows: rows.slice(i, i + step).map(r => raw.current.get(r.rowNumber)) })).data.results); progress(Math.round((Math.min(i + step, rows.length) / rows.length) * 100)); } return out; };
  return <BulkUpload title={title} note={note} color={color} icon={CloudUpload} columns={columns} resultColumns={resultColumns} onTemplate={() => saveTemplate(kind, `${kind.replace(/-/g, '_')}_template`, samples, { 'How to fill': how })} check={check} send={send} onClose={onClose} onDone={onDone} />;
}

/* ---------- collect ---------- */
const PHONE = /^\+?[\d\s-]{10,16}$/;
export function miscErrors(f, person) {
  const e = {}, seen = new Set();
  if (!f.academicyear) e.academicyear = 'Choose the academic year';
  if (person) { if (f.name.trim().length < 2) e.name = 'Enter the name'; if (!PHONE.test(f.phone.trim()) || f.phone.replace(/\D/g, '').length < 10) e.phone = 'Enter a valid mobile number'; if (f.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim())) e.email = 'Enter a valid email'; if (f.regno.trim() && !/^[\w./-]{2,40}$/.test(f.regno.trim())) e.regno = 'Use letters, numbers, / . or -'; }
  f.items.forEach((i, n) => { const k = `${i.feegroup || ''}|${i.feeitem.trim()}`.toLowerCase(); if (!i.feeitem.trim()) e[`item${n}`] = 'Enter the fee item'; else if (seen.has(k)) e[`item${n}`] = 'Already added. Change its quantity.'; seen.add(k); const a = amountError(i.amount); if (a) e[`amount${n}`] = a; if (!/^[1-9]\d{0,2}$|^1000$/.test(String(i.quantity))) e[`quantity${n}`] = '1 to 1000'; });
  if (!f.datepaid) e.datepaid = 'Choose the date'; else if (f.datepaid > todayIndia()) e.datepaid = 'Not in the future';
  return e;
}
const blank = () => ({ feeitem: '', feecategory: '', quantity: '1', amount: '' });
const MiscForm = memo(function MiscForm({ student, person, options, misc, onDone }) {
  const start = () => ({ academicyear: student?.academicyear || misc.years?.[0] || options.years?.[0] || '', name: '', phone: '', email: '', regno: '', address: '', programcode: '', semester: '', items: [blank()], datepaid: todayIndia(), remarks: '' });
  const [f, setF] = useState(start), [mode, setMode] = useState('Cash'), [details, setDetails] = useState({}), [notes, setNotes] = useState({}), [tried, setTried] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState(''), [server, setServer] = useState({}), request = useRef(newRequest());
  const set = (k, v) => { setF(x => ({ ...x, [k]: v })); setServer(x => ({ ...x, [k]: undefined })); }, setItem = (n, patch) => setF(x => ({ ...x, items: x.items.map((i, k) => (k === n ? { ...i, ...patch } : i)) }));
  const total = Math.round(f.items.reduce((t, i) => t + (Number(i.amount) || 0) * (Number(i.quantity) || 0), 0) * 100) / 100, wrong = miscErrors(f, person), refs = missingRef(mode, details), cash = mode === 'Cash' ? notesError(notes, total, false) : '', e = { ...(tried ? wrong : {}), ...Object.fromEntries(Object.entries(server).filter(x => x[1])) };
  const saved = useMemo(() => new Map([...(misc.saved || [])].map(x => [x.feeitem, x])), [misc.saved]), items = useMemo(() => [...new Set([...saved.keys(), ...(misc.used || [])])].filter(Boolean).sort(), [saved, misc.used]);
  const programs = useMemo(() => (options.programs || []).filter(p => p.year === f.academicyear), [options.programs, f.academicyear]);
  const chooseItem = (n, v) => { const s = saved.get(v); setItem(n, { feeitem: v, ...(s ? { feecategory: s.feecategory || '', feegroup: s.feegroup || '', feetype: s.feetype || '', feebook: s.feebook || '', cashbook: s.cashbook || '', amount: f.items[n].amount || String(s.amount || '') } : { feegroup: '', feetype: '', feebook: '', cashbook: '' }) }); };
  const save = async () => {
    setTried(true); setError(''); if (Object.keys(wrong).length || Object.keys(refs).length || cash) { setError('Correct the fields marked in red.'); return; } setBusy(true);
    try {
      const pay = mode === 'Cash' ? (notesList(notes).length ? { denominations: notesList(notes).map(d => `${d.note} x ${d.count}`).join(', ') } : {}) : details, who = { name: f.name, phone: f.phone, email: f.email, regno: f.regno, address: f.address, academicyear: f.academicyear, programcode: f.programcode, semester: f.semester };
      const { data } = (await post('/desk/misc/collect', { ...(person ? { person: who } : { studentid: student._id }), academicyear: f.academicyear, items: f.items.map(i => ({ ...i, quantity: Number(i.quantity) })), datepaid: f.datepaid, remarks: f.remarks, requestid: request.current, paymode: mode, reference: referenceFor(mode, details), chequenumber: details.chequeNumber || '', chequedate: details.chequeDate || '', paydetails: paymentDetailsText(mode, pay) })).data;
      request.current = newRequest(); setF(start()); setDetails({}); setNotes({}); setTried(false); setServer({}); onDone(data);
    } catch (x) { setError(msg(x, 'Unable to save. Please try again.')); setServer(x?.response?.data?.errors || {}); } finally { setBusy(false); }
  };
  const text = (k, label, more = {}) => <TextField size="small" label={label} value={f[k]} onChange={x => set(k, x.target.value)} error={!!e[k]} helperText={e[k]} {...more} />;
  return <Stack gap={2.5}>
    {person && <Card elevation={0} sx={panel}><T bold size={17}>Student details</T><T muted size={13} sx={{ mb: 2 }}>This person is added to the user master as a student when the fee is saved.</T><Box sx={three}>{text('name', 'Name *')}{text('phone', 'Mobile *')}{text('email', 'Email')}{text('regno', 'Reg no', { helperText: e.regno || 'Leave blank to make one' })}
      <Autocomplete size="small" options={programs} value={programs.find(p => p.programcode === f.programcode) || null} getOptionLabel={p => `${p.program} (${p.programcode})`} isOptionEqualToValue={(a, b) => a.programcode === b.programcode} noOptionsText="No programs for this year" onChange={(_, v) => set('programcode', v?.programcode || '')} renderInput={p => <TextField {...p} label="Program (optional)" error={!!e.programcode} helperText={e.programcode} />} />
      <Autocomplete size="small" options={options.semesterOptions || []} value={f.semester || null} onChange={(_, v) => set('semester', v || '')} renderInput={p => <TextField {...p} label="Semester (optional)" />} /></Box><Box sx={{ mt: 2 }}>{text('address', 'Address', { fullWidth: true, inputProps: { maxLength: 300 } })}</Box></Card>}
    <Card elevation={0} sx={panel}><Stack direction="row" alignItems="center" sx={{ mb: 2 }}><T bold size={17} sx={{ flex: 1 }}>Fees</T><T bold size={24} sx={{ color: COLOR }}>{inr(total)}</T></Stack>
      <Stack gap={1.5}>{f.items.map((i, n) => <Box key={n} sx={{ display: 'grid', gap: 1.25, gridTemplateColumns: { xs: '1fr 1fr', md: '2fr 1.4fr 90px 150px 44px' }, alignItems: 'start' }}>
        <Autocomplete freeSolo size="small" options={items} inputValue={i.feeitem} onInputChange={(_, v, why) => { if (why === 'input' || why === 'clear') setItem(n, { feeitem: v }); }} onChange={(_, v) => chooseItem(n, v || '')} renderInput={p => <TextField {...p} label="Fee item" error={!!e[`item${n}`]} helperText={e[`item${n}`]} inputProps={{ ...p.inputProps, 'aria-label': `Fee item ${n + 1}`, maxLength: 200 }} />} />
        <Autocomplete freeSolo size="small" options={options.feecategories || []} inputValue={i.feecategory} onInputChange={(_, v, why) => { if (why !== 'reset' || v) setItem(n, { feecategory: v }); }} renderInput={p => <TextField {...p} label="Fee category" placeholder="Miscellaneous" />} />
        <TextField size="small" label="Quantity" value={i.quantity} onChange={x => setItem(n, { quantity: x.target.value.replace(/\D/g, '') })} error={!!e[`quantity${n}`]} helperText={e[`quantity${n}`]} inputProps={{ inputMode: 'numeric' }} />
        <TextField size="small" type="number" label="Amount each" value={i.amount} onChange={x => setItem(n, { amount: x.target.value })} error={!!e[`amount${n}`]} helperText={e[`amount${n}`]} InputProps={{ startAdornment: <InputAdornment position="start">₹</InputAdornment> }} inputProps={{ min: 0, step: '0.01', 'aria-label': `Amount ${n + 1}` }} />
        <IconButton aria-label={`Remove fee ${n + 1}`} disabled={f.items.length === 1} onClick={() => setF(x => ({ ...x, items: x.items.filter((_, k) => k !== n) }))}><DeleteOutline /></IconButton></Box>)}</Stack>
      <Button startIcon={<Add />} disabled={f.items.length >= 30} onClick={() => setF(x => ({ ...x, items: [...x.items, blank()] }))} sx={{ mt: 1 }}>Add another fee</Button>
      <Box sx={{ ...three, mt: 2 }}><Autocomplete size="small" disableClearable options={[...new Set([...(options.years || []), ...(misc.years || [])])]} value={f.academicyear || null} onChange={(_, v) => setF(x => ({ ...x, academicyear: v, programcode: '' }))} renderInput={p => <TextField {...p} label="Academic year *" error={!!e.academicyear} helperText={e.academicyear} />} />{text('datepaid', 'Date paid', { type: 'date', InputLabelProps: { shrink: true }, inputProps: { max: todayIndia() } })}{text('remarks', 'Remarks (optional)', { inputProps: { maxLength: 300 } })}</Box></Card>
    <Card elevation={0} sx={panel}><Stack gap={2}><Modes list={MODES} value={mode} onChange={m => { setMode(m); setDetails({}); setError(''); }} color={COLOR} /><ModeDetails mode={mode} details={details} onChange={setDetails} errors={tried ? refs : {}} />{mode === 'Cash' && <Notes value={notes} onChange={setNotes} total={total} tried={tried} />}
      {error && <Alert severity="error">{error}</Alert>}<Big color={COLOR} busy={busy} icon={<Receipt />} onClick={save}>{`Collect ${total ? inr(total) : ''} & generate receipt`}</Big></Stack></Card>
  </Stack>;
});

const CONF = { title: 'Miscellaneous fees report', name: 'Miscellaneous-fees', one: 'receipt', many: 'receipts', trend: 'Collection over time', amount: 'totalpaid', statuses: ['Active', 'Cancelled'], dates: [['paiddate', 'Date paid']], placeholder: 'Student name, reg no, receipt no, phone, email or reference',
  fields: [['misctype', 'Collected from'], ['feeitem', 'Fee item'], ['feecategory', 'Fee category'], ['feegroup', 'Fee group'], ['paymode', 'Payment mode'], ['receipt', 'Receipt no'], ['reference', 'Reference or cheque no'], ['collectedbyname', 'Collected by'], ['remarks', 'Remarks']], quick: ['feeitem', 'paymode', 'misctype', 'program'],
  columns: [['number', 'Receipt no'], ['paiddate_d', 'Date paid'], ['misctype', 'Collected from'], ['student', 'Student'], ['regno', 'Reg no'], ['phone', 'Phone'], ['academicyear', 'Academic year'], ['program', 'Program'], ['programcode', 'Program code'], ['feeitems', 'Fee items'], ['totalpaid', 'Amount'], ['paymode', 'Payment mode'], ['ref', 'Reference'], ['collectedbyname', 'Collected by'], ['remarks', 'Remarks'], ['status', 'Status']],
  line: r => `${r.feeitems} · ${r.paymode}`, empty: ['No miscellaneous fees found', 'Remove a filter, or collect a fee first.'],
  kpis: d => { const g = k => (d.groups.misctype || []).find(x => x.key === k)?.amount || 0; return [moneyKpi('Collected', d.states.Active?.amount, '#0369a1', Payments), { label: 'Receipts', value: fmt(d.totals.count), note: `${fmt(d.totals.students)} ${d.totals.students === 1 ? 'person' : 'people'}`, color: '#4f46e5', icon: Receipt }, moneyKpi('From students', g('Student') + g('Not specified'), '#0f766e', School), moneyKpi('From non students', g('Non student'), '#c2410c', Groups), moneyKpi('Cancelled', d.states.Cancelled?.amount, '#b91c1c', Cancel)]; } };
export default function MiscFees({ view, go, options, stats, onChanged }) {
  const [misc, setMisc] = useState({}), [student, setStudent] = useState(null), [receipt, setReceipt] = useState(null), [notice, setNotice] = useState(''), [upload, setUpload] = useState(''), [turn, setTurn] = useState(0), [error, setError] = useState(''), forms = ['misc-students', 'misc-nonstudents'].includes(view);
  useEffect(() => { if (!forms) return undefined; const c = new AbortController(); get('/desk/misc/options', {}, c.signal).then(r => setMisc(r.data)).catch(e => { if (!c.signal.aborted) setError(msg(e, 'Unable to load the fee items')); }); return () => c.abort(); }, [forms]);
  useEffect(() => { setNotice(''); setStudent(null); }, [view]);
  const done = useCallback(r => { setNotice(r.misctype === 'Non student' ? `${inr(r.totalpaid)} collected. ${r.student} is now in the user master with reg no ${r.regno}.` : `${inr(r.totalpaid)} collected from ${r.student}.`); setReceipt(r.transactionid); onChanged(); }, [onChanged]), open = useCallback(r => setReceipt(r.transactionid), []), close = useCallback(() => setReceipt(null), []), s = stats || {}, outsider = upload === 'misc-nonstudents';
  return <Shell>
    {error && <Alert severity="error">{error}</Alert>}{notice && <Alert severity="success" onClose={() => setNotice('')}>{notice}</Alert>}
    {view === 'misc' && <Grid min={320}>
      <BigBox icon={School} color={COLOR} title="From students" text="ID cards, certificates, fines, events and any other fee. Find the student, add one or more fees and collect." stats={[[inr(s.today), 'collected today', '#15803d'], [fmt((s.count || 0) - (s.outsiders || 0)), 'receipts']]} action="Collect from a student" onClick={() => go({ view: 'misc-students' })} />
      <BigBox icon={PersonAddAlt1} color="#c2410c" title="From non students" text="Type the details of a person who is not in the system. They are added to the user master with the payment." stats={[[fmt(s.outsiders), 'receipts']]} action="Collect from a new person" onClick={() => go({ view: 'misc-nonstudents' })} />
      <BigBox icon={Assessment} color="#4338ca" title="Miscellaneous fees report" text="Search on any field, with totals, charts, cards or list, Excel and print." stats={[[fmt(s.count), 'receipts'], [inr(s.amount), 'collected', '#15803d']]} action="Open report" onClick={() => go({ view: 'misc-report' })} />
    </Grid>}
    {forms && <Stack direction="row" justifyContent="flex-end"><Button variant="outlined" startIcon={<CloudUpload />} onClick={() => setUpload(view)} sx={{ borderRadius: '10px' }}>Upload from Excel</Button></Stack>}
    {view === 'misc-students' && <Finder left={<StudentFinder onPick={setStudent} picked={student?._id} />}>{!student ? <PickStudent color={COLOR} text="Then add the miscellaneous fees and collect the amount." /> : <><StudentBand student={student} hero="linear-gradient(120deg, #0c4a6e, #0369a1 55%, #4f46e5)" /><MiscForm key={student._id} student={student} options={options} misc={misc} onDone={done} /></>}</Finder>}
    {view === 'misc-nonstudents' && options.years && <Box sx={{ maxWidth: 1050, width: '100%', mx: 'auto' }}><MiscForm person options={options} misc={misc} onDone={done} /></Box>}
    {view === 'misc-report' && <DeskReport kind="misc" conf={CONF} onOpen={open} turn={turn} />}
    {upload && <DeskUpload kind={upload} path={`/desk/misc/${outsider ? 'nonstudents' : 'students'}`} title={outsider ? 'Upload fees from non students' : 'Upload miscellaneous fees'} note="One row for each payment, up to 500 rows. A receipt is made for every row." color={COLOR} samples={SAMPLES[upload]} guide={guide(outsider)} dates={['datepaid', 'chequedate']} size={50} warning={outsider ? 'Every person in the file is added to the user master.' : ''} columns={[...(outsider ? [['name', 'Name'], ['phone', 'Phone']] : [['regno', 'Reg no'], ['name', 'Student']]), ['feeitem', 'Fee item'], ['amount', 'Amount'], ['datepaid', 'Date paid'], ['paymode', 'Mode'], ['reference', 'Reference']]} resultColumns={[['regno', 'Reg no'], ['name', 'Name'], ['feeitem', 'Fee item'], ['amount', 'Amount']]} onClose={() => setUpload('')} onDone={() => { setTurn(t => t + 1); onChanged(); }} />}
    <FeeReceiptPopup id={receipt} onClose={close} />
  </Shell>;
}
