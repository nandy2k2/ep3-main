// Fees dashboard admin > Fee collection > Counter fee > Fees from ledger.
// Like Counter Fee 4a, but before collecting it makes sure the semester ledger exists (created from the fee rows that
// match the student's category, quota and gender) and adds the late fine from Fees date setup.
// Payment and cheque handling use the existing Counter Fee 2 API, as Counter Fee 4a does. A payment gateway QR code can
// (withCredit = the Counter fee with credit screen: the student's credit ledger balance pays first.)
// be created instead; its ledger entry and receipt are made by the server once the gateway confirms the payment.
import React, { memo, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert, Autocomplete, Avatar, Box, Button, Checkbox, Chip, Divider, IconButton, InputAdornment,
  LinearProgress, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, ToggleButton, ToggleButtonGroup, Typography
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import {
  Add, AutoAwesome, DeleteOutline, FilterAlt, Gavel, PersonSearch, Payments, QrCode2, Receipt, Search
} from '@mui/icons-material';
import ep1 from '../api/ep1';
import LedgerMatchPanel from './LedgerMatchPanel';
import AdvancedMatchPanel from './AdvancedMatchPanel';
import global1 from './global1';
import { FieldTheme, inputScope } from './crm2FieldTheme';
import CashDenominationEditor from './CashDenominationEditor';
import CounterFeePartialPayment, { allocatePartialPayment } from './CounterFeePartialPayment';
import FeeReceiptPopup from './FeeReceiptPopup';
import CreditBar from './CreditBar';
import FeeAccountsNote from './FeeAccountsNote';
import { QrList, QrPopup, QrSetup } from './CounterQrPay';
import { get, post, msg, inr, sortSem, todayIndia, niceDate } from './feesDashboardApi';
import { tableFix } from './feesDashboardUi';

const ALL_MATCH = { admissionyear: true, academicyear: true, program: true, semester: true, category: true, quota: true };

const COLOR = '#0f766e';
const MODES = ['Cash', 'UPI', 'Card', 'NEFT', 'RTGS', 'Cheque', 'QR code'];
export const modeFields = {
  Cheque: [['bankName', 'Bank name'], ['chequeNumber', 'Cheque number'], ['chequeDate', 'Cheque date']],
  NEFT: [['utrReference', 'UTR / reference number'], ['senderBankName', 'Sender bank'], ['receiverBankName', 'Receiver bank']],
  RTGS: [['utrReference', 'UTR / reference number'], ['senderBankName', 'Sender bank'], ['receiverBankName', 'Receiver bank']],
  Card: [['cardType', 'Card type'], ['utrReference', 'Reference number'], ['senderBankName', 'Sender bank'], ['receiverBankName', 'Receiver bank']],
  UPI: [['upiReference', 'UPI transaction reference'], ['sourceBankName', 'Source bank'], ['receiverBankName', 'Receiver bank']]
};
const labels = Object.fromEntries(Object.values(modeFields).flat().concat([['denominations', 'Denomination details']]));
const num = v => (Number.isFinite(Number(v)) ? Number(v) : 0);
const r2 = v => Math.round(v * 100) / 100;
// Same payment details text and reference Counter Fee 4a sends.
export const paymentDetailsText = (mode, d) => Object.keys(d).filter(k => !['chequeNumber', 'utrReference', 'upiReference'].includes(k) && d[k] && ((modeFields[mode] || []).some(([f]) => f === k) || k === 'denominations')).map(k => `${labels[k]}: ${d[k]}`).join('; ');
export const referenceFor = (mode, d) => (['NEFT', 'RTGS', 'Card'].includes(mode) ? d.utrReference || '' : mode === 'UPI' ? d.upiReference || '' : '');
// What must be filled before a cheque or UPI payment is saved. A cheque may have a later date: Cheque reconciliation reminds staff to deposit it.
export const counterErrors = (mode, d) => (mode === 'Cheque' ? { ...(String(d.bankName || '').trim().length < 2 ? { bankName: 'Enter the bank' } : {}), ...(/^\d{6,10}$/.test(String(d.chequeNumber || '').trim()) ? {} : { chequeNumber: 'Enter 6 to 10 digits' }), ...(d.chequeDate ? {} : { chequeDate: 'Choose the cheque date' }) } : mode === 'UPI' && !String(d.upiReference || '').trim() ? { upiReference: 'Enter the UPI reference' } : {});
const initials = n => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const box = { p: 2.25, borderRadius: '18px', bgcolor: '#fff', border: '1px solid #e6eaf2', boxShadow: '0 10px 30px rgba(15,23,42,.04)' };

/* ---------- student finder: dynamic filters (same fields as Counter Fee 4a) ---------- */
export const StudentFinder = memo(function StudentFinder({ onPick, picked }) {
  const [fields, setFields] = useState([]), [values, setValues] = useState({}), [filters, setFilters] = useState([{ field: '', value: '' }]);
  const [students, setStudents] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState(''), [q, setQ] = useState('');
  const dq = useDeferredValue(q);
  useEffect(() => { ep1.get('/api/v2/user-data/meta', { params: { colid: global1.colid } }).then(r => setFields(r.data?.filterFields || [])).catch(() => setError('Unable to load student filter fields')); }, []);
  const loadValues = field => { if (!field || values[field]) return; ep1.get('/api/v2/user-data/options', { params: { colid: global1.colid, field } }).then(r => setValues(v => ({ ...v, [field]: r.data || [] }))).catch(() => setValues(v => ({ ...v, [field]: [] }))); };
  const setFilter = (i, patch) => setFilters(f => f.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  const search = async () => {
    setBusy(true); setError('');
    try {
      const active = filters.filter(f => f.field && String(f.value || '').trim());
      const r = await ep1.post('/api/v2/user-data/search', { colid: global1.colid, filters: [{ field: 'role', value: 'Student' }, ...active], limit: 1000 });
      setStudents(r.data || []);
    } catch (e) { setError(msg(e, 'Unable to load students')); } finally { setBusy(false); }
  };
  const shown = useMemo(() => { const t = dq.trim().toLowerCase(); return (students || []).filter(s => !t || [s.name, s.regno, s.email, s.phone].some(v => String(v || '').toLowerCase().includes(t))).slice(0, 200); }, [students, dq]);
  return (
    <Box sx={box}>
      <Stack direction="row" alignItems="center" gap={1} sx={{ mb: 1.5 }}>
        <Avatar variant="rounded" sx={{ bgcolor: alpha(COLOR, 0.12), color: COLOR, borderRadius: '12px' }}><PersonSearch /></Avatar>
        <Box sx={{ flex: 1 }}><Typography component="div" fontWeight={800}>Find student</Typography><Typography component="div" variant="caption" color="text.secondary">Filter by any student field, then pick a student</Typography></Box>
      </Stack>
      <Stack spacing={1.25}>
        {filters.map((f, i) => (
          <Stack key={i} direction="row" gap={1} alignItems="center">
            <Autocomplete size="small" sx={{ width: '42%' }} options={fields} getOptionLabel={o => o?.label || o?.field || ''} value={fields.find(x => x.field === f.field) || null}
              onChange={(_, v) => { setFilter(i, { field: v?.field || '', value: '' }); loadValues(v?.field); }} renderInput={p => <TextField {...p} label="Filter by" inputProps={{ ...p.inputProps, 'aria-label': `Filter field ${i + 1}` }} />} />
            <Autocomplete size="small" freeSolo sx={{ flex: 1 }} disabled={!f.field} options={values[f.field] || []} inputValue={f.value} onInputChange={(_, v) => setFilter(i, { value: v })}
              onFocus={() => loadValues(f.field)} renderInput={p => <TextField {...p} label="Value" inputProps={{ ...p.inputProps, 'aria-label': `Filter value ${i + 1}` }} onKeyDown={e => { if (e.key === 'Enter') search(); }} />} />
            <IconButton size="small" onClick={() => setFilters(x => (x.length > 1 ? x.filter((_, k) => k !== i) : [{ field: '', value: '' }]))} aria-label={`Remove filter ${i + 1}`}><DeleteOutline fontSize="small" /></IconButton>
          </Stack>
        ))}
        <Stack direction="row" gap={1}>
          <Button size="small" startIcon={<Add />} onClick={() => setFilters(x => [...x, { field: '', value: '' }])}>Add filter</Button>
          <Box sx={{ flex: 1 }} />
          <Button variant="contained" startIcon={<FilterAlt />} onClick={search} disabled={busy} sx={{ borderRadius: '10px', bgcolor: COLOR, '&:hover': { bgcolor: '#115e59' } }}>{busy ? 'Searching…' : 'Search students'}</Button>
        </Stack>
      </Stack>
      {error && <Alert severity="error" sx={{ mt: 1.5 }}>{error}</Alert>}
      {students && <>
        <Divider sx={{ my: 1.75 }} />
        <TextField size="small" fullWidth value={q} onChange={e => setQ(e.target.value)} placeholder={`Search ${students.length} students by name, reg no, email or phone`}
          InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment> }} inputProps={{ 'aria-label': 'Search found students' }} />
        <Box sx={{ mt: 1, maxHeight: 420, overflowY: 'auto', mx: -0.5, px: 0.5 }}>
          {!shown.length && <Typography component="div" variant="body2" color="text.secondary" sx={{ py: 2, textAlign: 'center' }}>No student found for these filters.</Typography>}
          {shown.map(s => {
            const on = picked === s._id;
            return (
              <Box key={s._id} role="button" tabIndex={0} aria-label={`Pick ${s.name}`} onClick={() => onPick(s)} onKeyDown={e => { if (e.key === 'Enter') onPick(s); }}
                sx={{ display: 'flex', gap: 1.25, alignItems: 'center', p: 1.1, borderRadius: '12px', cursor: 'pointer', border: '1px solid', borderColor: on ? COLOR : 'transparent', bgcolor: on ? alpha(COLOR, 0.07) : 'transparent', '&:hover': { bgcolor: alpha(COLOR, 0.05) } }}>
                <Avatar sx={{ width: 36, height: 36, fontSize: 14, bgcolor: on ? COLOR : '#cbd5e1' }}>{initials(s.name)}</Avatar>
                <Box sx={{ minWidth: 0, flex: 1 }}><Typography component="div" fontWeight={700} noWrap>{s.name}</Typography>
                  <Typography component="div" variant="caption" color="text.secondary" noWrap>{[s.regno, s.programcode || s.program, s.semester && `Sem ${s.semester}`].filter(Boolean).join(' · ')}</Typography></Box>
              </Box>
            );
          })}
        </Box>
      </>}
    </Box>
  );
});

/* ---------- payment details (own state: typing here does not re-render the fee table) ---------- */
const PaymentPanel = memo(function PaymentPanel({ rows, total, balance, busy, onAllocate, onPay, onQr, onQrList, qrBusy, programcode, resetKey, credit = 0 }) {
  const [mode, setMode] = useState('Cash'), [details, setDetails] = useState({}), [remarks, setRemarks] = useState(''), [cash, setCash] = useState(null), [cashError, setCashError] = useState(''), [tried, setTried] = useState(false), wrong = counterErrors(mode, details), errors = tried ? wrong : {};
  useEffect(() => { setCash(null); }, [resetKey]);
  // Editing an amount after confirming cash un-confirms it (same as Counter Fee 4a).
  useEffect(() => { setCash(c => (c !== null && Math.abs(c - total) > 0.001 ? null : c)); }, [total]);
  useEffect(() => { setDetails({}); setRemarks(''); setTried(false); }, [resetKey]);
  const whole = credit > 0 && total <= 0;
  const cashOk = mode !== 'Cash' || (cash !== null && Math.abs(cash - total) < 0.001);
  return (
    <Box sx={box}>
      <Stack direction="row" alignItems="center" gap={1} sx={{ mb: 1.5 }}>
        <Avatar variant="rounded" sx={{ bgcolor: alpha('#4f46e5', 0.12), color: '#4f46e5', borderRadius: '12px' }}><Payments /></Avatar>
        <Typography component="div" fontWeight={800} sx={{ flex: 1 }}>Payment</Typography>
        <Button size="small" startIcon={<QrCode2 />} onClick={onQrList}>QR payments</Button>
      </Stack>
      {whole && <Alert severity="success">The credit covers the whole amount, so there is nothing more to collect.</Alert>}
      {!whole && <><CounterFeePartialPayment key={`${resetKey}-${balance}`} balance={balance} amount={total} disabled={busy || !rows.length} onApply={onAllocate} />
      <Typography component="div" variant="caption" fontWeight={700} color="text.secondary" sx={{ mt: 2, mb: 0.75 }}>PAYMENT MODE</Typography>
      <ToggleButtonGroup exclusive value={mode} onChange={(_, v) => { if (v) { setMode(v); setDetails({}); setCash(null); setTried(false); } }} sx={{ flexWrap: 'wrap', gap: 0.75, '& .MuiToggleButton-root': { border: '1px solid #e2e8f0 !important', borderRadius: '10px !important', px: 2, textTransform: 'none', fontWeight: 700 }, '& .Mui-selected': { bgcolor: `${alpha(COLOR, 0.12)} !important`, color: `${COLOR} !important`, borderColor: `${COLOR} !important` } }}>
        {MODES.map(m => <ToggleButton key={m} value={m}>{m === 'QR code' && <QrCode2 sx={{ fontSize: 18, mr: 0.5 }} />}{m}</ToggleButton>)}
      </ToggleButtonGroup>
      {mode === 'Cash' ? <>
        <CashDenominationEditor key={resetKey} disabled={busy || !rows.length} onInvalidate={() => setCash(null)} onConfirm={(sum, den) => {
          if (sum > balance + 0.001) { setCashError(`Cash total ${inr(sum)} is more than the selected balance ${inr(balance)}`); setCash(null); return; }
          setCashError(''); onAllocate(sum); setCash(sum); setDetails(p => ({ ...p, denominations: den.map(d => `${d.denomination} x ${d.notes} = ${Number(d.denomination) * Number(d.notes)}`).join('; ') }));
        }} />
        {cashError && <Alert severity="error" sx={{ mt: 1.5 }}>{cashError}</Alert>}
      </> : mode !== 'QR code' && (
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.5, mt: 2 }}>
          {(modeFields[mode] || []).map(([f, l]) => (f === 'cardType'
            ? <Autocomplete key={f} size="small" options={['Debit', 'Credit']} value={details[f] || null} onChange={(_, v) => setDetails(p => ({ ...p, [f]: v || '' }))} renderInput={p => <TextField {...p} label={l} />} />
            : <TextField key={f} size="small" label={l} type={f === 'chequeDate' ? 'date' : 'text'} InputLabelProps={f === 'chequeDate' ? { shrink: true } : undefined} value={details[f] || ''} onChange={e => setDetails(p => ({ ...p, [f]: e.target.value }))} error={!!errors[f]} helperText={errors[f]} inputProps={{ 'aria-label': l, maxLength: 100 }} />))}
        </Box>)}
      {mode === 'Cash' && cash !== null && <Alert severity="success" sx={{ mt: 1.5 }}>Cash of {inr(cash)} confirmed</Alert>}
      {mode === 'Cheque' && <Alert severity="info" sx={{ mt: 1.5 }}>You get a receipt marked “Subject to realisation”. The cheque waits in Cheque reconciliation, and the student ledger changes only after it is accepted there or found in the bank statement.</Alert>}</>}
      <TextField fullWidth multiline minRows={2} size="small" label="Remarks" value={remarks} onChange={e => setRemarks(e.target.value)} sx={{ mt: 2 }} inputProps={{ 'aria-label': 'Remarks', maxLength: 300 }} />
      {whole ? <Button fullWidth size="large" variant="contained" startIcon={<Receipt />} disabled={busy} onClick={() => onPay({ mode: 'Credit ledger', details: {}, remarks })} sx={{ mt: 2, py: 1.4, borderRadius: '14px', fontWeight: 800, fontSize: 16, background: 'linear-gradient(120deg, #7c3aed, #4f46e5)' }}>{busy ? 'Posting…' : `Use ${inr(credit)} credit & generate receipt`}</Button>
        : mode === 'QR code' ? <QrSetup programcode={programcode} busy={qrBusy} disabled={busy || !rows.length} total={total} onCreate={o => onQr({ ...o, remarks })} /> : <Button fullWidth size="large" variant="contained" startIcon={<Receipt />} disabled={busy || total <= 0 || !cashOk} onClick={() => { setTried(true); if (!Object.keys(wrong).length) onPay({ mode, details, remarks }); }}
        sx={{ mt: 2, py: 1.4, borderRadius: '14px', fontWeight: 800, fontSize: 16, background: `linear-gradient(120deg, ${COLOR}, #4f46e5)` }}>
        {busy ? 'Posting…' : `Collect ${inr(total)} & generate receipt`}
      </Button>}
      {!whole && mode === 'Cash' && !cashOk && total > 0 && <Typography component="div" variant="caption" color="text.secondary" sx={{ mt: 0.75, textAlign: 'center' }}>Confirm the cash denominations first</Typography>}
    </Box>
  );
});

// advanced = the Advanced fee collection screen: the ledger is created from Assign structure advanced.
export default function FeesFromLedger({ options, onPosted, withCredit = false, advanced = false }) {
  const [student, setStudent] = useState(null), [scope, setScope] = useState({ academicyear: '', programcode: '', semester: '' }), [payday, setPayday] = useState(todayIndia());
  const [data, setData] = useState(null), [busy, setBusy] = useState(false), [paying, setPaying] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState('');
  const [selection, setSelection] = useState([]), [amounts, setAmounts] = useState({}), [receipt, setReceipt] = useState(null), [qr, setQr] = useState(null), [qrBusy, setQrBusy] = useState(false), [qrList, setQrList] = useState(false), [round, setRound] = useState(0);
  const [wallet, setWallet] = useState(null), [creditWish, setCreditWish] = useState(null), [receipts, setReceipts] = useState([]);

  const [books, setBooks] = useState(null); // accounting entries of the last payment (advanced only)
  const paidFor = useRef(null); // the payment whose entries are awaited
  const [plan, setPlan] = useState(null), [match, setMatch] = useState(advanced ? ALL_MATCH : { gender: true, quota: true }), [structure, setStructure] = useState('');

  const asked = useRef(0);
  const pick = useCallback(s => {
    asked.current += 1; setBusy(false); setStudent(s); setData(null); setPlan(null); setError(''); setNotice(''); setWallet(null); setCreditWish(null); setReceipts([]); setBooks(null); paidFor.current = null; setStructure(''); if (advanced) setMatch(ALL_MATCH);
    setScope({ academicyear: s.academicyear || '', programcode: s.programcode || '', semester: String(s.semester || '') });
  }, [advanced]);
  const programs = useMemo(() => (options.programs || []).filter(p => p.year === scope.academicyear), [options.programs, scope.academicyear]);
  const program = programs.find(p => String(p.programcode).toLowerCase() === scope.programcode.toLowerCase()) || null;
  const semesters = useMemo(() => {
    const configured = (options.semesters || []).filter(s => s.academicyear === scope.academicyear && program && String(s.programid) === String(program._id)).map(s => s.semester);
    return sortSem([...(configured.length ? configured : options.semesterOptions || []), scope.semester].filter(Boolean));
  }, [options, scope, program]);

  // match: which extra student details a fee must have when the ledger is created. create: the user confirmed the fees shown.
  const load = async (keep = false, create = false, rules = match, chosen = structure) => {
    if (!student) return; const turn = ++asked.current;
    setBusy(true); setError(''); if (!keep) { setReceipt(null); setNotice(''); setReceipts([]); }
    try {
      const [r, w] = await Promise.all([post('/collect/prepare', { studentid: student._id, ...scope, payday, match: rules, create, ...(advanced ? { advanced: true, structureid: chosen } : {}) }), withCredit ? get(`/credit/student/${student._id}`) : null]);
      // Another student was picked meanwhile: this answer is not theirs.
      if (turn !== asked.current) return;
      setWallet(w?.data?.data || null); setCreditWish(null);
      if (r.data.choose) { setPlan(r.data); setData(null); setSelection([]); return; }
      setPlan(null);
      setData(r.data);
      const due = r.data.rows || [];
      setSelection(due.map(x => x._id)); setAmounts(Object.fromEntries(due.map(x => [x._id, num(x.balance)]))); setRound(v => v + 1);
    } catch (e) { if (turn === asked.current) { setData(null); setError(msg(e, 'Unable to load the ledger')); } } finally { if (turn === asked.current) setBusy(false); }
  };

  const now = useRef(null); now.current = load;
  const rematch = useCallback(m => { setMatch(m); setStructure(''); now.current(true, false, m, ''); }, []), choose = useCallback(id => { setStructure(id); now.current(true, false, undefined, id); }, []), createLedger = useCallback(() => now.current(true, true), []);
  // A changed year, program, semester or date makes the fees on offer out of date.
  useEffect(() => { setPlan(null); setStructure(''); }, [scope, payday]);

  const rows = useMemo(() => data?.rows || [], [data]);
  const picked = useMemo(() => rows.filter(r => selection.includes(r._id)), [rows, selection]);
  const balance = r2(picked.reduce((t, r) => t + num(r.balance), 0));
  const total = r2(picked.reduce((t, r) => t + num(amounts[r._id]), 0));
  // null = use as much credit as possible.
  const usable = Math.min(wallet?.available || 0, total), credit = creditWish === null ? usable : Math.min(creditWish, usable), collect = r2(total - credit);
  const setAmount = (id, v) => { const row = rows.find(r => r._id === id); setAmounts(a => ({ ...a, [id]: v === '' ? '' : Math.min(Math.max(0, num(v)), num(row?.balance)) })); };
  const toggle = id => setSelection(s => (s.includes(id) ? s.filter(x => x !== id) : [...s, id]));
  const allocate = useCallback(amount => { try { setAmounts(allocatePartialPayment(picked, amount)); setError(''); } catch (e) { setError(e.message); } }, [picked]);

  const allocateRest = useCallback(amount => allocate(r2(amount + credit)), [allocate, credit]);

  // The payment is already saved, so a problem with the accounts is only shown, never treated as a failed payment.
  const account = useCallback(async transactionid => {
    const mine = {}; paidFor.current = mine; setBooks({ busy: true }); let out;
    try { out = (await post('/accounts/post', { transactionid })).data; } catch (e) { out = { problem: msg(e, 'The entries could not be saved.') }; }
    if (paidFor.current === mine) setBooks(out);
  }, []);

  const pay = useCallback(async ({ mode, details, remarks }) => {
    const items = picked.map(r => ({ id: r._id, amountreceived: num(amounts[r._id]) })).filter(i => i.amountreceived > 0);
    if (!items.length) { setError('Select fee items and enter the amount received'); return; }
    setPaying(true); setError(''); setReceipts([]); setBooks(null);
    try {
      if (credit > 0) {
        const { data: { data: d } } = await post('/credit/pay', { studentid: student._id, items: items.map(i => ({ id: i.id, amount: i.amountreceived })), credit, paiddate: payday, paymode: mode, reference: referenceFor(mode, details), chequenumber: details.chequeNumber || '', paydetails: paymentDetailsText(mode, details), ...(mode === 'Cheque' ? { bankname: details.bankName, chequedate: details.chequeDate } : {}), ...(advanced ? { accounts: true } : {}), remarks });
        const made = [d.money && ['Payment receipt', d.money], d.credit && ['Credit receipt', d.credit]].filter(Boolean);
        if (d.cheque) made.unshift(['Cheque receipt', { transactionid: d.transactionid, amount: r2(items.reduce((t, i) => t + i.amountreceived, 0) - d.creditused) }]);
        setReceipts(made); setReceipt(made[0]?.[1].transactionid || null);
        setNotice(`${inr(d.creditused)} paid from credit${d.money ? ` and ${inr(d.money.amount)} received` : ''}.${d.cheque ? ' The cheque waits in Cheque reconciliation; the ledger updates after it is realised.' : ''}`);
        if (advanced && (d.money || d.credit)) account((d.money || d.credit).transactionid); // the credit part is posted with it
        onPosted?.(); await load(true); return;
      }
      const r = await ep1.post('/api/v2/counterfee2/pay', {
        colid: global1.colid, user: global1.user, name: global1.name, paiddate: payday, paymode: mode,
        referenceNumber: referenceFor(mode, details), chequenumber: details.chequeNumber || '', paydetails: paymentDetailsText(mode, details),
        remarks, transactionremarks: remarks, feecounter: global1.user, items, ...(advanced ? { accounts: true } : {}), ...(mode === 'Cheque' ? { checkcheque: true, bankname: details.bankName, chequedate: details.chequeDate } : {})
      });
      if (r.data.cheque) setReceipt(r.data.transactionid);
      if (r.data.cheque) setNotice(`Cheque of ${inr(total)} received. It waits in Cheque reconciliation; the ledger updates after it is realised.`);
      else {
        setReceipt(r.data.transactionid);
        setNotice(`Payment posted. Receipt no ${r.data.data?.receiptno || r.data.transactionid}`);
        if (advanced) account(r.data.transactionid);
      }
      onPosted?.();
      await load(true);
    } catch (e) { setError(msg(e, 'Unable to post the payment')); } finally { setPaying(false); }
  }, [picked, amounts, payday, scope, student, credit]); // eslint-disable-line react-hooks/exhaustive-deps

  const createQr = useCallback(async ({ gateway, minutes, remarks }) => {
    const items = picked.map(r => ({ id: r._id, amount: num(amounts[r._id]) })).filter(i => i.amount > 0);
    if (!items.length) { setError('Select fee items and enter the amount to receive'); return; }
    setQrBusy(true); setError('');
    try { setQr((await post('/qr/create', { studentid: student._id, items, ...(credit > 0 ? { credit } : {}), ...(advanced ? { accounts: true } : {}), gateway, minutes, remarks, origin: window.location.origin })).data.data); }
    catch (e) { const old = e?.response?.data?.existing; if (old) { setNotice(''); setQr(old); } setError(msg(e, 'Unable to create the QR code')); } finally { setQrBusy(false); }
  }, [picked, amounts, student, credit, advanced]);
  const openList = useCallback(() => setQrList(true), []);
  // The student on screen may have changed since the QR code was made, so always reload through the latest load().
  const latest = useRef(null); latest.current = load;
  const qrPaid = useCallback(id => { setQr(null); setError(''); setReceipt(id); setNotice(`QR payment received. Receipt ${id}`); if (advanced) account(id); onPosted?.(); if (data) latest.current(true); }, [data, onPosted, advanced, account]);

  const fine = data?.fine;
  return (
    <FieldTheme><Box sx={{ ...inputScope, ...tableFix }}>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '380px 1fr' }, gap: 2.5, alignItems: 'start' }}>
        <Box sx={{ position: { lg: 'sticky' }, top: 16 }}><StudentFinder onPick={pick} picked={student?._id} /></Box>
        <Stack spacing={2.5} sx={{ minWidth: 0 }}>
          {!student && <Box sx={{ ...box, textAlign: 'center', py: 7 }}>
            <Avatar sx={{ width: 64, height: 64, mx: 'auto', bgcolor: alpha(COLOR, 0.1), color: COLOR }}><PersonSearch fontSize="large" /></Avatar>
            <Typography component="div" sx={{ fontWeight: 800, fontSize: '18px !important', mt: 1.5 }}>Pick a student to collect fees</Typography>
            <Typography component="div" variant="body2" color="text.secondary" sx={{ maxWidth: 460, mx: 'auto', mt: 0.5 }}>If the student has no ledger for the chosen semester yet, you check the matching fees and create it first. Late fines from Fees date setup are added automatically.</Typography>
          </Box>}
          {student && <Box sx={{ ...box, p: 0, overflow: 'hidden' }}>
            <Box sx={{ p: 2.25, color: '#fff', background: `linear-gradient(120deg, #064e3b, ${COLOR} 55%, #4f46e5)` }}>
              <Stack direction="row" gap={1.75} alignItems="center">
                <Avatar src={student.photo || undefined} sx={{ width: 56, height: 56, bgcolor: 'rgba(255,255,255,.2)', fontWeight: 800 }}>{initials(student.name)}</Avatar>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography component="div" sx={{ fontSize: '21px !important', fontWeight: 800 }} noWrap>{student.name}</Typography>
                  <Typography component="div" sx={{ opacity: 0.9, fontSize: '13px !important' }} noWrap>{[student.regno, student.email, student.phone].filter(Boolean).join(' · ')}</Typography>
                </Box>
                <Stack direction="row" gap={0.75} flexWrap="wrap" justifyContent="flex-end">
                  {[data?.student?.category || student.feecategory || student.category, student.quota, student.gender].filter(Boolean).map(v => <Chip key={v} size="small" label={v} sx={{ bgcolor: 'rgba(255,255,255,.18)', color: '#fff', fontWeight: 700 }} />)}
                </Stack>
              </Stack>
            </Box>
            <Box sx={{ p: 2.25, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 1.5, alignItems: 'center' }}>
              <Autocomplete size="small" disableClearable options={options.years || []} value={scope.academicyear || null} onChange={(_, v) => setScope(s => ({ ...s, academicyear: v }))} renderInput={p => <TextField {...p} label="Academic year" inputProps={{ ...p.inputProps, 'aria-label': 'Collection academic year' }} />} />
              <Autocomplete size="small" options={programs} value={program} getOptionLabel={p => `${p.program} (${p.programcode})`} isOptionEqualToValue={(a, b) => a.programcode === b.programcode}
                onChange={(_, v) => setScope(s => ({ ...s, programcode: v?.programcode || '' }))} noOptionsText="No programs for this year" renderInput={p => <TextField {...p} label="Program" inputProps={{ ...p.inputProps, 'aria-label': 'Collection program' }} />} />
              <Autocomplete size="small" disableClearable options={semesters} value={scope.semester || null} getOptionLabel={s => `Semester ${s}`} onChange={(_, v) => setScope(s => ({ ...s, semester: v }))} renderInput={p => <TextField {...p} label="Semester" inputProps={{ ...p.inputProps, 'aria-label': 'Collection semester' }} />} />
              <TextField size="small" type="date" label="Receipt date" InputLabelProps={{ shrink: true }} value={payday} onChange={e => setPayday(e.target.value)} inputProps={{ max: todayIndia(), 'aria-label': 'Receipt date' }} />
              <Button variant="contained" onClick={() => load()} disabled={busy || !scope.academicyear || !scope.programcode || !scope.semester || !payday} startIcon={<AutoAwesome />} sx={{ borderRadius: '10px', bgcolor: COLOR, '&:hover': { bgcolor: '#115e59' }, whiteSpace: 'nowrap' }}>{busy ? 'Loading…' : 'Load fees'}</Button>
            </Box>
            {busy && <LinearProgress />}
          </Box>}
          {error && <Alert severity="error" onClose={() => setError('')}>{error}</Alert>}
          {notice && <Alert severity="success" onClose={() => setNotice('')}>{notice}</Alert>}
          {advanced && <FeeAccountsNote books={books} onClose={() => setBooks(null)} />}
          {receipts.length > 1 && <Stack direction="row" gap={1} flexWrap="wrap">{receipts.map(([l, r]) => <Button key={l} variant="outlined" startIcon={<Receipt />} onClick={() => setReceipt(r.transactionid)} sx={{ borderRadius: '12px' }}>{l} · {inr(r.amount)}</Button>)}</Stack>}
          {plan && advanced && <AdvancedMatchPanel plan={plan} match={match} busy={busy} onMatch={rematch} onChoose={choose} onCreate={createLedger} />}
          {data?.cheques?.length > 0 && <Alert severity="info" sx={{ borderRadius: '14px' }}><b>Cheques waiting for realisation</b><Stack direction="row" gap={1} flexWrap="wrap" sx={{ mt: 1 }}>{data.cheques.map(c => <Button key={c.transactionid} size="small" variant="outlined" startIcon={<Receipt />} onClick={() => setReceipt(c.transactionid)} sx={{ borderRadius: '10px' }}>Receipt · {c.chequenumber ? `Cheque ${c.chequenumber}` : 'Cheque'} · {inr(c.amount)}</Button>)}</Stack></Alert>}
          {plan && !advanced && <LedgerMatchPanel plan={plan} match={match} busy={busy} onMatch={rematch} onCreate={createLedger} />}
          {data && <>
            {wallet && <CreditBar wallet={wallet} usable={usable} value={credit} total={total} onChange={setCreditWish} />}
            <Stack spacing={1}>
              {data.created > 0 && <Alert severity="success" icon={<AutoAwesome />}>Ledger created: {data.created} fee item{data.created === 1 ? '' : 's'} added for {data.scope.program || data.scope.programcode} semester {data.scope.semester} ({data.scope.academicyear}).</Alert>}
              {data.created === 0 && data.existing > 0 && <Alert severity="info">Existing ledger found for this semester; showing its balance.</Alert>}
              {data.nofees && <Alert severity="warning">No ledger and no matching fees for {data.scope.programcode} semester {data.scope.semester} ({data.scope.academicyear}). Check the fee structure is assigned for the student's category ({data.student.category || 'not set'}) and quota ({data.student.quota || 'not set'}).</Alert>}
              {fine && fine.status !== 'none' && <Alert severity={fine.amount > 0 ? 'warning' : fine.status === 'early' ? 'info' : 'success'} icon={fine.amount > 0 ? <Gavel /> : undefined}>
                {fine.amount > 0 ? <><b>Late fine {inr(fine.amount)}</b> added. </> : null}{fine.message}</Alert>}
              {fine && fine.status === 'none' && rows.length > 0 && <Alert severity="info" variant="outlined">{fine.message}</Alert>}
            </Stack>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' }, gap: 1.5 }}>
              {[['Semester fees', data.totals.amount, '#0f172a'], ['Paid', data.totals.paid, '#16a34a'], ['Balance', data.totals.balance, '#dc2626'], [credit > 0 ? 'To collect after credit' : 'Receiving now', collect, COLOR]].map(([l, v, c]) => (
                <Box key={l} sx={{ ...box, p: 1.75 }}><Typography component="div" variant="caption" color="text.secondary" fontWeight={700}>{l}</Typography><Typography component="div" sx={{ fontSize: '22px !important', fontWeight: 800, color: c }}>{inr(v)}</Typography></Box>))}
            </Box>
            {rows.length ? <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', xl: '1fr 400px' }, gap: 2.5, alignItems: 'start' }}>
              <Box sx={{ ...box, p: 0, overflowX: 'auto' }}>
                <Table size="small" sx={{ minWidth: 720, '& th': { fontWeight: 800, color: '#475569', bgcolor: '#f8fafc' } }}>
                  <TableHead><TableRow>
                    <TableCell padding="checkbox"><Checkbox size="small" checked={selection.length === rows.length} indeterminate={selection.length > 0 && selection.length < rows.length} onChange={e => setSelection(e.target.checked ? rows.map(r => r._id) : [])} inputProps={{ 'aria-label': 'Select all fee items' }} /></TableCell>
                    <TableCell>Fee item</TableCell><TableCell>Due</TableCell><TableCell align="right">Amount</TableCell><TableCell align="right">Paid</TableCell><TableCell align="right">Balance</TableCell><TableCell align="right" sx={{ width: 150 }}>Receiving</TableCell>
                  </TableRow></TableHead>
                  <TableBody>{rows.map(r => {
                    const on = selection.includes(r._id);
                    return (
                      <TableRow key={r._id} hover sx={r.isfine ? { bgcolor: alpha('#f59e0b', 0.08) } : undefined}>
                        <TableCell padding="checkbox"><Checkbox size="small" checked={on} onChange={() => toggle(r._id)} inputProps={{ 'aria-label': `Select ${r.feeitem}` }} /></TableCell>
                        <TableCell><Stack direction="row" gap={1} alignItems="center">{r.isfine && <Gavel sx={{ fontSize: 16, color: '#d97706' }} />}<Box><Typography component="div" fontWeight={700} sx={{ fontSize: '14px !important' }}>{r.feeitem}</Typography><Typography component="div" variant="caption" color="text.secondary">{r.feegroup}</Typography></Box></Stack></TableCell>
                        <TableCell>{r.duedate ? niceDate(new Date(r.duedate).toISOString().slice(0, 10)) : ''}</TableCell>
                        <TableCell align="right">{inr(r.amount)}</TableCell><TableCell align="right">{inr(r.paid)}</TableCell><TableCell align="right"><b>{inr(r.balance)}</b></TableCell>
                        <TableCell align="right"><TextField size="small" type="number" disabled={!on} value={amounts[r._id] ?? ''} onChange={e => setAmount(r._id, e.target.value)}
                          inputProps={{ min: 0, max: r.balance, step: '0.01', 'aria-label': `Receiving for ${r.feeitem}` }} InputProps={{ startAdornment: <InputAdornment position="start">₹</InputAdornment> }} sx={{ width: 140 }} /></TableCell>
                      </TableRow>);
                  })}</TableBody>
                </Table>
                <Stack direction="row" justifyContent="flex-end" gap={3} sx={{ p: 1.75, borderTop: '1px solid #eef2f7' }}>
                  <Typography component="div" variant="body2" color="text.secondary">Selected balance <b>{inr(balance)}</b></Typography>
                  <Typography component="div" variant="body2" color="text.secondary">Remaining after this <b>{inr(Math.max(0, r2(balance - total)))}</b></Typography>
                </Stack>
              </Box>
              <PaymentPanel rows={picked} total={collect} balance={r2(balance - credit)} credit={credit} busy={paying} onAllocate={allocateRest} onPay={pay} onQr={createQr} onQrList={openList} qrBusy={qrBusy} programcode={data.scope.programcode} resetKey={`${student?._id}-${round}`} />
            </Box> : !data.nofees && <Box sx={{ ...box, textAlign: 'center', py: 5 }}><Typography component="div" sx={{ fontWeight: 800, fontSize: '18px !important', color: '#16a34a' }}>Nothing due</Typography>
              <Typography component="div" variant="body2" color="text.secondary">All fees for this semester are paid.</Typography></Box>}
          </>}
        </Stack>
      </Box>
      <QrList open={qrList} onClose={() => setQrList(false)} onOpen={setQr} refreshKey={qr ? 1 : 0} />
      {qr && <QrPopup row={qr} onClose={() => setQr(null)} onPaid={qrPaid} />}
      <FeeReceiptPopup id={receipt} onClose={() => setReceipt(null)} />
    </Box></FieldTheme>
  );
}
