// Fees date setup > Apply to existing students: gives the last date to pay to the unpaid student ledger entries of one program-semester.
import React, { memo, useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Alert, Box, Button, ButtonBase, Checkbox, Chip, Collapse, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, InputAdornment, LinearProgress, Stack, Table, TableBody, TableCell, TableHead, TablePagination, TableRow, TextField, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { ArrowForward, Close, EventRepeat, FileDownloadOutlined, KeyboardArrowDown, KeyboardArrowUp, Search } from '@mui/icons-material';
import { FieldTheme, inputScope } from './crm2FieldTheme';
import { get, post, msg, fmt, inr, niceDate } from './feesDashboardApi';
import { saveExcel } from './feesReportsConfig';
import { Badge, Empty, paper } from './feesDashboardUi';

const COLOR = '#b45309', PAGE = 25;
const SHOW = [['all', 'Unpaid entries', '#4f46e5'], ['change', 'Will change', COLOR], ['same', 'Already on this date', '#15803d'], ['overdue', 'Overdue now', '#dc2626']];
const count = (n, one, many) => `${fmt(n)} ${n === 1 ? one : many}`;
const moneyOf = list => Math.round(list.reduce((t, r) => t + r.balance, 0) * 100) / 100;
export const is = (r, show, d) => show === 'all' || (show === 'change' ? r.duedate !== d.duedate : show === 'same' ? r.duedate === d.duedate : !!r.duedate && r.duedate < d.today);
// One row per student, with the entries that are shown.
export const byStudent = rows => [...rows.reduce((m, r) => { const s = m.get(r.key) || { key: r.key, student: r.student, regno: r.regno, rows: [] }; s.rows.push(r); return m.set(r.key, s); }, new Map()).values()];
const datesOf = rows => { const d = [...new Set(rows.map(r => r.duedate))].sort(); return d.length > 2 ? `${d.length} different dates` : d.map(x => (x ? niceDate(x) : 'No date')).join(', '); };

const Find = memo(function Find({ onChange }) {
  const [q, setQ] = useState(''), d = useDeferredValue(q);
  useEffect(() => { onChange(d.trim().toLowerCase()); }, [d, onChange]);
  return <TextField size="small" value={q} onChange={e => setQ(e.target.value)} placeholder="Search name or reg no" sx={{ width: { xs: '100%', sm: 260 } }} inputProps={{ 'aria-label': 'Search students' }} InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment> }} />;
});
const StudentRow = memo(function StudentRow({ s, off, duedate, onToggle }) {
  const [open, setOpen] = useState(false), name = s.student || s.regno;
  return <>
    <TableRow hover sx={{ opacity: off ? 0.55 : 1 }}>
      <TableCell padding="checkbox"><Checkbox checked={!off} onChange={() => onToggle(s.key)} inputProps={{ 'aria-label': `Select ${name}` }} /></TableCell>
      <TableCell><Typography component="div" sx={{ fontWeight: 700, fontSize: 14 }}>{s.student}</Typography><Typography component="div" variant="caption" color="text.secondary">{s.regno}</Typography></TableCell>
      <TableCell>{datesOf(s.rows)}</TableCell><TableCell>{inr(moneyOf(s.rows))}</TableCell>
      <TableCell><Button size="small" onClick={() => setOpen(v => !v)} endIcon={open ? <KeyboardArrowUp /> : <KeyboardArrowDown />} aria-expanded={open} aria-label={`Entries of ${name}`}>{count(s.rows.length, 'entry', 'entries')}</Button></TableCell>
    </TableRow>
    {open && <TableRow><TableCell colSpan={5} sx={{ py: 0, bgcolor: '#f8fafc' }}><Collapse in appear={false}><Stack gap={0.75} sx={{ py: 1.25, pl: { sm: 6 } }}>{s.rows.map(r => (
      <Stack key={r._id} direction="row" gap={1.5} alignItems="center" flexWrap="wrap"><Box sx={{ flex: '1 1 180px' }}><Typography component="div" variant="body2" fontWeight={700}>{r.feeitem}</Typography><Typography component="div" variant="caption" color="text.secondary">{r.feegroup}</Typography></Box>
        <Typography component="div" variant="body2">{inr(r.balance)}</Typography><Typography component="div" variant="body2">{r.duedate ? niceDate(r.duedate) : 'No date'}{r.duedate === duedate ? '' : ` → ${niceDate(duedate)}`}</Typography></Stack>))}</Stack></Collapse></TableCell></TableRow>}
  </>;
});

// `row` is the saved date setup.
export default function FeesDueDateApply({ row, onClose, onDone }) {
  const [data, setData] = useState(null), [error, setError] = useState(''), [busy, setBusy] = useState(false), [ask, setAsk] = useState(false), [again, setAgain] = useState(0);
  const [skip, setSkip] = useState(() => new Set()), [noItems, setNoItems] = useState(() => new Set()), [show, setShow] = useState('all'), [q, setQ] = useState(''), [page, setPage] = useState(0);
  useEffect(() => {
    if (!row) return undefined;
    const c = new AbortController(); setData(null); setError(''); setAsk(false); setSkip(new Set()); setNoItems(new Set()); setShow('all'); setQ(''); setPage(0);
    get('/dates/apply', { id: row._id }, c.signal).then(r => setData(r.data)).catch(e => { if (!c.signal.aborted) setError(msg(e, 'Unable to load the student ledger')); });
    return () => c.abort();
  }, [row, again]);
  const find = useCallback(v => { setQ(v); setPage(0); }, []);
  const toggle = useCallback(k => { setAsk(false); setSkip(old => { const n = new Set(old); if (!n.delete(k)) n.add(k); return n; }); }, []);
  const items = useMemo(() => { const m = new Map(); for (const r of data?.rows || []) { const x = m.get(r.item) || { key: r.item, label: r.feeitem, n: 0 }; x.n++; m.set(r.item, x); } return [...m.values()]; }, [data]);
  const inItems = useMemo(() => (data?.rows || []).filter(r => !noItems.has(r.item)), [data, noItems]);
  const students = useMemo(() => byStudent(inItems.filter(r => is(r, show, data))).filter(s => !q || `${s.student} ${s.regno}`.toLowerCase().includes(q)), [inItems, show, q, data]);
  const change = useMemo(() => inItems.filter(r => !skip.has(r.key) && r.duedate !== data.duedate), [inItems, skip, data]);
  if (!row) return null;
  const people = new Set(change.map(r => r.key)).size, picked = students.filter(s => !skip.has(s.key)).length, d = data;
  const all = () => { setAsk(false); setSkip(old => { const n = new Set(old); students.forEach(s => (picked === students.length ? n.add(s.key) : n.delete(s.key))); return n; }); };
  const item = k => { setAsk(false); setPage(0); setNoItems(old => { const n = new Set(old); if (!n.delete(k)) n.add(k); return n; }); };
  const apply = async () => {
    setBusy(true); setError('');
    try { const r = await post('/dates/apply', { id: row._id, duedate: d.duedate, skipstudents: [...skip], skipitems: [...noItems] }); onDone(r.data); }
    catch (e) { setAsk(false); setError(msg(e, 'Unable to change the due dates')); } finally { setBusy(false); }
  };
  const excel = () => saveExcel(`Due dates ${row.programcode} semester ${row.semester}`, [{ title: 'Unpaid entries', money: ['balance'], columns: [['student', 'Student'], ['regno', 'Reg no'], ['feegroup', 'Fee category'], ['feeitem', 'Fee item'], ['balance', 'Balance'], ['old', 'Due date now'], ['next', 'New due date'], ['change', 'Selected to change']],
    rows: d.rows.map(r => ({ ...r, old: r.duedate, next: d.duedate, change: change.includes(r) ? 'Yes' : 'No' })) }]);
  return (
    <Dialog open onClose={busy ? undefined : onClose} sx={{ '& .MuiDialog-container': { pt: '64px' } }} fullWidth maxWidth="lg" PaperProps={paper}><FieldTheme><Box sx={{ ...inputScope, display: 'flex', flexDirection: 'column', minHeight: 0, maxHeight: 'calc(100vh - 128px)' }}>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1.5, pb: 1 }}><Badge icon={EventRepeat} color={COLOR} size={42} />
        <Box sx={{ flex: 1 }}><Typography component="div" sx={{ fontWeight: 800, fontSize: '20px !important' }}>Apply due date to existing students</Typography><Typography component="div" variant="body2" color="text.secondary">{row.program || row.programcode} ({row.programcode}) · Semester {row.semester} · {row.academicyear}</Typography></Box>
        <IconButton onClick={onClose} disabled={busy} aria-label="Close"><Close /></IconButton></DialogTitle>
      <DialogContent dividers sx={{ bgcolor: '#f8fafc' }}><Stack spacing={2}>
        {!d && !error && <LinearProgress sx={{ borderRadius: 2 }} aria-label="Loading" />}
        {error && <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => setAgain(n => n + 1)}>Load again</Button>}>{error}</Alert>}
        {d && <>
          <Stack direction={{ xs: 'column', md: 'row' }} alignItems={{ md: 'center' }} gap={2} sx={{ p: 2.25, borderRadius: '18px', color: '#fff', background: `linear-gradient(120deg, ${COLOR}, #ea580c)` }}>
            <Box sx={{ flex: 1 }}><Typography component="div" variant="body2" sx={{ opacity: 0.9 }}>New due date</Typography><Typography component="div" sx={{ fontWeight: 800, fontSize: '26px !important' }}>{niceDate(d.duedate)}</Typography></Box>
            <Typography component="div" variant="body2" sx={{ maxWidth: 520 }}>Only the due date changes, and only where the balance is above 0. Fee amounts and payments stay the same.{d.applied ? ` Last applied on ${niceDate(d.applied.at)} by ${d.applied.name}: ${count(d.applied.entries, 'entry', 'entries')} set to ${niceDate(d.applied.duedate)}.` : ''}</Typography>
          </Stack>
          {d.duedate < d.today && <Alert severity="warning">This date has already passed, so the changed entries will be overdue.</Alert>}
          {!d.rows.length ? <Empty title="No unpaid ledger entries" text={`No student ledger entry of ${row.programcode}, semester ${row.semester}, ${row.academicyear} has a balance. If you expected some, check the academic year, program code and semester in the student ledger.`} /> : <>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4,1fr)' }, gap: 1.5 }}>{SHOW.map(([k, label, color]) => { const list = inItems.filter(r => is(r, k, d)), on = show === k; return (
              <ButtonBase key={k} aria-pressed={on} aria-label={`Show ${label}`} onClick={() => { setShow(k); setPage(0); }} sx={{ p: 1.75, borderRadius: '16px', display: 'block', textAlign: 'left', bgcolor: on ? alpha(color, 0.1) : '#fff', border: '1px solid', borderColor: on ? color : '#e6eaf2' }}>
                <Typography component="div" sx={{ fontWeight: 800, fontSize: '22px !important', color }}>{fmt(list.length)}</Typography><Typography component="div" variant="body2" fontWeight={700}>{label}</Typography><Typography component="div" variant="caption" color="text.secondary">{count(new Set(list.map(r => r.key)).size, 'student', 'students')} · {inr(moneyOf(list))}</Typography></ButtonBase>); })}</Box>
            <Box sx={{ p: 2, borderRadius: '16px', bgcolor: '#fff', border: '1px solid #e6eaf2' }}><Typography component="div" fontWeight={800}>Fee items to change</Typography><Typography component="div" variant="caption" color="text.secondary">All are included. Click one to leave it out.</Typography>
              <Stack direction="row" gap={1} flexWrap="wrap" sx={{ mt: 1 }}>{items.map(x => { const on = !noItems.has(x.key); return <Chip key={x.key} label={`${x.label} · ${fmt(x.n)}`} clickable aria-pressed={on} color={on ? 'primary' : 'default'} variant={on ? 'filled' : 'outlined'} onClick={() => item(x.key)} />; })}</Stack></Box>
            <Box sx={{ borderRadius: '16px', bgcolor: '#fff', border: '1px solid #e6eaf2', overflow: 'hidden' }}>
              <Stack direction="row" gap={1} alignItems="center" flexWrap="wrap" sx={{ p: 1.5 }}><Typography component="div" fontWeight={800} sx={{ flex: 1, minWidth: 160 }}>Students <Chip size="small" label={`${fmt(picked)} of ${fmt(students.length)} selected`} sx={{ ml: 0.5 }} /></Typography><Find onChange={find} /><Button startIcon={<FileDownloadOutlined />} onClick={excel}>Excel</Button></Stack>
              <Box sx={{ overflowX: 'auto' }}><Table size="small"><TableHead><TableRow><TableCell padding="checkbox"><Checkbox checked={students.length > 0 && picked === students.length} indeterminate={picked > 0 && picked < students.length} disabled={!students.length} onChange={all} inputProps={{ 'aria-label': 'Select all students' }} /></TableCell>{['Student', 'Due date now', 'Balance', 'Ledger entries'].map(h => <TableCell key={h} sx={{ fontWeight: 700 }}>{h}</TableCell>)}</TableRow></TableHead>
                <TableBody>{students.slice(page * PAGE, page * PAGE + PAGE).map(s => <StudentRow key={s.key} s={s} off={skip.has(s.key)} duedate={d.duedate} onToggle={toggle} />)}{!students.length && <TableRow><TableCell colSpan={5}>No student matches this view.</TableCell></TableRow>}</TableBody></Table></Box>
              {students.length > PAGE && <TablePagination component="div" count={students.length} page={page} onPageChange={(_, n) => setPage(n)} rowsPerPage={PAGE} rowsPerPageOptions={[PAGE]} />}
            </Box></>}
          {ask && <Alert severity="warning">The old due dates are not kept. Download the Excel first if you may need them. Change {count(change.length, 'entry', 'entries')} of {count(people, 'student', 'students')} to {niceDate(d.duedate)}?</Alert>}
        </>}
      </Stack></DialogContent>
      <DialogActions sx={{ px: 3, py: 2, gap: 1 }}><Typography component="div" variant="body2" color="text.secondary" sx={{ flex: 1 }} role="status">{d?.rows.length ? (change.length ? `${count(change.length, 'entry', 'entries')} of ${count(people, 'student', 'students')} will change` : 'Nothing to change in this selection') : ''}</Typography>
        <Button onClick={ask ? () => setAsk(false) : onClose} disabled={busy}>{ask ? 'Go back' : 'Cancel'}</Button>
        {ask ? <Button variant="contained" color="warning" onClick={apply} disabled={busy}>{busy ? 'Applying…' : 'Yes, change due dates'}</Button> : <Button variant="contained" endIcon={<ArrowForward />} onClick={() => setAsk(true)} disabled={!d || !change.length}>Apply due date</Button>}</DialogActions>
    </Box></FieldTheme></Dialog>
  );
}
