// Credit ledger report: search on any field, totals, charts, cards or list, Excel and print. Click a credit for its history.
import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Autocomplete, Box, Button, Card, CardActionArea, Chip, IconButton, InputAdornment, LinearProgress, MenuItem, Skeleton, Stack, TextField, ToggleButton, ToggleButtonGroup, Tooltip } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { Add, DeleteOutline, Groups, HourglassTop, Payments, Receipt, Savings, Search, TaskAlt } from '@mui/icons-material';
import { get, post, msg, fmt, inr, todayIndia, niceDate } from './feesDashboardApi';
import { Empty, cardSx } from './feesDashboardUi';
import { FieldTheme, inputScope } from './crm2FieldTheme';
import { MONEY, PERIODS, period, showDay } from './feesReportsConfig';
import { Bars, Kpis, List, Output, Popup, T, cols, moneyKpi, panel } from './FeesReportParts';
import { bodyOf, problems } from './ReceiptSearchReport';
import FeeReceiptPopup from './FeeReceiptPopup';
import global1 from './global1';

const TONE = { Available: '#15803d', 'Partly used': '#0369a1', Utilized: '#64748b', 'On hold': '#b45309', Cancelled: '#b91c1c' };
export const StatusChip = ({ s }) => <Chip size="small" label={s} sx={{ fontWeight: 700, color: TONE[s], bgcolor: alpha(TONE[s] || '#64748b', 0.1) }} />;
const FIELDS = [['student', 'Student'], ['regno', 'Reg no'], ['feeitem', 'Fee item'], ['feecategory', 'Fee category'], ['feegroup', 'Fee group'], ['paymode', 'Payment mode'], ['source', 'Added by'], ['program', 'Program'], ['programcode', 'Program code'], ['academicyear', 'Academic year'], ['regulation', 'Regulation'], ['semester', 'Semester'], ['section', 'Section'], ['creditno', 'Credit no'], ['receipt', 'Receipt no'], ['reference', 'Reference no'], ['chequenumber', 'Cheque no'], ['applicationno', 'Application no'], ['phone', 'Phone'], ['email', 'Email'], ['collectedbyname', 'Collected by'], ['remarks', 'Remarks']];
const NAME = Object.fromEntries(FIELDS), QUICK = ['feeitem', 'program', 'paymode', 'source'], money = [...MONEY, 'used'];
const STATUS = [['All', 'All'], ['Usable', 'Can be used'], ['Available', 'Available'], ['Partly used', 'Partly used'], ['Utilized', 'Utilized'], ['On hold', 'On hold'], ['Cancelled', 'Cancelled']];
const START = { search: '', filters: [], min: '', max: '', status: 'All', from: '', to: '' };
export const COLS = [['creditno', 'Credit no'], ['paidon', 'Date paid'], ['student', 'Student'], ['regno', 'Reg no'], ['academicyear', 'Academic year'], ['regulation', 'Regulation'], ['program', 'Program'], ['programcode', 'Program code'], ['semester', 'Semester'], ['feecategory', 'Fee category'], ['feeitem', 'Fee item'], ['amount', 'Amount'], ['used', 'Used'], ['balance', 'Balance'], ['status', 'Status'], ['paymode', 'Payment mode'], ['reference', 'Reference no'], ['chequenumber', 'Cheque no'], ['paydetails', 'Payment details'], ['source', 'Added by'], ['number', 'Receipt no'], ['collectedbyname', 'Collected by'], ['phone', 'Phone'], ['email', 'Email'], ['remarks', 'Remarks'], ['addedon', 'Added on']];
const stamp = v => (v ? new Date(v).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' }) : '');
const grid = cols(COLS, money).map(c => (c.field === 'status' ? { ...c, renderCell: ({ value }) => <StatusChip s={value} /> } : c.field === 'paidon' ? { ...c, valueGetter: ({ row }) => String(row.datepaid || ''), valueFormatter: ({ value }) => showDay(value) } : c.field === 'source' ? { ...c, renderCell: undefined } : c));

const Value = memo(function Value({ row, onChange }) {
  const [list, setList] = useState([]), { field, value, id } = row;
  useEffect(() => {
    if (!field) { setList([]); return undefined; } const c = new AbortController();
    const t = setTimeout(() => get('/credit/values', { field, search: value }, c.signal).then(r => setList(r.data.values)).catch(() => { if (!c.signal.aborted) setList([]); }), 250);
    return () => { clearTimeout(t); c.abort(); };
  }, [field, value]);
  return <Autocomplete freeSolo size="small" options={list} filterOptions={x => x} inputValue={value} disabled={!field} onInputChange={(_, v, why) => { if (why !== 'reset' || v) onChange(id, { value: v }); }} renderInput={p => <TextField {...p} label="Value" placeholder={field ? 'Type or choose' : 'Choose a field first'} inputProps={{ ...p.inputProps, 'aria-label': `Value for ${NAME[field] || 'filter'}` }} />} />;
});
// Own draft: typing never redraws the results. The search runs shortly after the last change.
const SearchBar = memo(function SearchBar({ onRun, busy, status }) {
  const [d, setD] = useState({ ...START, status: status || 'All' }), first = useRef(true), next = useRef(1), wrong = problems(d), today = todayIndia(), key = JSON.stringify(bodyOf(d));
  useEffect(() => { if (wrong.dates || wrong.amount) return undefined; const t = setTimeout(() => onRun(JSON.parse(key)), first.current ? 0 : 400); first.current = false; return () => clearTimeout(t); }, [key, wrong.dates, wrong.amount, onRun]);
  const set = (f, v) => setD(x => ({ ...x, [f]: v }));
  const change = useCallback((id, patch) => setD(x => ({ ...x, filters: x.filters.map(f => (f.id === id ? { ...f, ...patch } : f)) })), []);
  const add = field => setD(x => (x.filters.length >= 15 ? x : { ...x, filters: [...x.filters, { id: next.current++, field, match: 'contains', value: '' }] }));
  return <Card elevation={0} sx={{ ...panel, ...inputScope }}><FieldTheme><Stack gap={2}>
    <TextField fullWidth placeholder="Student name, reg no, credit no, receipt no, reference, phone or email" value={d.search} onChange={e => set('search', e.target.value)} inputProps={{ 'aria-label': 'Search credits', maxLength: 100 }} InputProps={{ startAdornment: <InputAdornment position="start"><Search color="primary" /></InputAdornment>, sx: { fontSize: 17, borderRadius: '14px' } }} />
    <Stack direction="row" gap={0.75} flexWrap="wrap">{STATUS.map(([v, l]) => <Chip key={v} label={l} onClick={() => set('status', v)} color={d.status === v ? 'primary' : 'default'} variant={d.status === v ? 'filled' : 'outlined'} sx={{ fontWeight: 600 }} />)}</Stack>
    <Stack direction="row" gap={1} flexWrap="wrap" alignItems="flex-start">
      <TextField size="small" type="date" label="Paid from" InputLabelProps={{ shrink: true }} value={d.from} onChange={e => set('from', e.target.value)} error={!!wrong.dates} helperText={wrong.dates || undefined} /><TextField size="small" type="date" label="To" InputLabelProps={{ shrink: true }} value={d.to} onChange={e => set('to', e.target.value)} error={!!wrong.dates} />
      {['All dates', ...PERIODS].map(p => { const [a, b] = period(p, today), on = d.from === a && d.to === b; return <Chip key={p} label={p} color={on ? 'primary' : 'default'} variant={on ? 'filled' : 'outlined'} onClick={() => setD(x => ({ ...x, from: a, to: b }))} sx={{ my: 0.5 }} />; })}
    </Stack>
    {d.filters.map(f => <Box key={f.id} sx={{ display: 'grid', gap: 1.25, gridTemplateColumns: { xs: '1fr', md: '220px 160px 1fr 44px' }, alignItems: 'center' }}>
      <Autocomplete size="small" options={FIELDS.map(x => x[0])} getOptionLabel={x => NAME[x]} value={f.field || null} onChange={(_, v) => change(f.id, { field: v || '', value: '' })} renderInput={p => <TextField {...p} label="Search in" />} />
      <TextField select size="small" label="Match" value={f.match} onChange={e => change(f.id, { match: e.target.value })}><MenuItem value="contains">contains</MenuItem><MenuItem value="is">is exactly</MenuItem></TextField>
      <Value row={f} onChange={change} /><Tooltip title="Remove"><IconButton aria-label="Remove filter" onClick={() => setD(x => ({ ...x, filters: x.filters.filter(y => y.id !== f.id) }))}><DeleteOutline /></IconButton></Tooltip>
    </Box>)}
    <Stack direction="row" gap={1.25} flexWrap="wrap" alignItems="flex-start">
      <Button startIcon={<Add />} onClick={() => add('')} sx={{ fontWeight: 700 }}>Add filter</Button>
      {QUICK.filter(x => !d.filters.some(f => f.field === x)).map(x => <Chip key={x} label={NAME[x]} variant="outlined" icon={<Add />} onClick={() => add(x)} sx={{ my: 0.5 }} />)}
      <Box sx={{ flex: 1 }} />
      <TextField size="small" type="number" label="Amount from" value={d.min} onChange={e => set('min', e.target.value)} error={!!wrong.amount} helperText={wrong.amount || undefined} sx={{ width: 140 }} /><TextField size="small" type="number" label="Amount to" value={d.max} onChange={e => set('max', e.target.value)} error={!!wrong.amount} sx={{ width: 140 }} />
      <Button color="inherit" onClick={() => setD(START)}>Clear</Button>
    </Stack>
    <Box sx={{ height: 4 }}>{busy && <LinearProgress sx={{ borderRadius: 2 }} />}</Box>
  </Stack></FieldTheme></Card>;
});
const Cards = memo(function Cards({ rows, onOpen }) {
  const [limit, setLimit] = useState(24); useEffect(() => setLimit(24), [rows]);
  return <Stack gap={2}><Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: 'repeat(auto-fill, minmax(285px, 1fr))' }}>{rows.slice(0, limit).map(r => { const c = TONE[r.status], part = r.amount ? (r.used / r.amount) * 100 : 0; return <Card key={r._id} elevation={0} sx={cardSx(c)}><CardActionArea onClick={() => onOpen(r._id)} aria-label={`Open credit ${r.creditno}`} sx={{ p: 2.25, height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch', justifyContent: 'flex-start' }}>
    <Stack direction="row" gap={1} alignItems="flex-start"><T bold size={16} sx={{ flex: 1, minWidth: 0 }}>{r.student || 'No name'}</T><StatusChip s={r.status} /></Stack>
    <T muted size={13}>{[r.regno || r.email, r.programcode, r.academicyear].filter(Boolean).join(' · ')}</T><T size={13} sx={{ mt: 1, color: '#475569' }}>{r.feeitem} · {r.paymode}</T>
    <Stack direction="row" alignItems="flex-end" justifyContent="space-between" sx={{ mt: 'auto', pt: 1.5 }}><Box><T bold size={22} sx={{ color: c }}>{inr(r.balance)}</T><T muted size={12}>left of {inr(r.amount)}</T></Box><T muted size={13}>{showDay(r.datepaid)}</T></Stack>
    <LinearProgress variant="determinate" value={Math.min(100, part)} aria-label={`${Math.round(part)}% used`} sx={{ mt: 1.25, height: 6, borderRadius: 3, bgcolor: alpha(c, 0.12), '& .MuiLinearProgress-bar': { bgcolor: c } }} />
  </CardActionArea></Card>; })}</Box>{rows.length > limit && <Chip label={`Show more (${fmt(rows.length - limit)} left)`} onClick={() => setLimit(n => n + 48)} sx={{ alignSelf: 'center' }} />}</Stack>;
});

/* One credit: details, where it was used, history, confirm and cancel. */
export function CreditDetail({ id, onClose, onChanged, onReceipt }) {
  const [r, setR] = useState(null), [error, setError] = useState(''), [busy, setBusy] = useState(false), [asking, setAsking] = useState(''), [reason, setReason] = useState('');
  useEffect(() => { const c = new AbortController(); get(`/credit/${id}`, {}, c.signal).then(x => setR(x.data.data)).catch(e => { if (!c.signal.aborted) setError(msg(e, 'Unable to open this credit')); }); return () => c.abort(); }, [id]);
  const act = async (what, body) => { setBusy(true); setError(''); try { const x = await post(`/credit/${id}/${what}`, body); setR(x.data.data); setAsking(''); onChanged(); } catch (e) { setError(msg(e, 'That did not work. Please try again.')); } finally { setBusy(false); } };
  const color = TONE[r?.status] || '#7c3aed', line = (l, v) => (v ? <Box key={l}><T muted size={12.5}>{l}</T><T bold sx={{ overflowWrap: 'anywhere' }}>{v}</T></Box> : null), canCancel = r && !['Cancelled', 'Utilized'].includes(r.status) && !r.used;
  return <Popup open onClose={onClose} title={r?.student || 'Credit'} subtitle={r?.creditno} icon={Savings} color={color}
    actions={r && <>{canCancel && !asking && <Button color="error" onClick={() => setAsking('cancel')}>Cancel credit</Button>}{r.transactionid && <Button startIcon={<Receipt />} onClick={() => onReceipt(r.transactionid)}>Receipt</Button>}{r.status === 'On hold' && !asking && <Button variant="contained" color="success" onClick={() => setAsking('confirm')}>{r.chequenumber ? 'Cheque cleared' : 'Payment received'}</Button>}<Button variant="contained" onClick={onClose} sx={{ ml: 'auto !important' }}>Close</Button></>}>
    {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}{!r && !error && <Skeleton variant="rounded" height={240} />}
    {r && <Stack gap={2.5}>
      <Stack direction="row" gap={1.5} alignItems="center" flexWrap="wrap" sx={{ p: 2, borderRadius: '16px', bgcolor: alpha(color, 0.07) }}>{[['Paid', r.amount], ['Used', r.used], ['Balance', r.balance]].map(([l, v]) => <Box key={l} sx={{ minWidth: 120 }}><T muted size={12.5}>{l}</T><T bold size={22} sx={{ color: l === 'Balance' ? color : undefined }}>{inr(v)}</T></Box>)}<Box sx={{ flex: 1 }} /><StatusChip s={r.status} /></Stack>
      {r.holdreason && r.status === 'On hold' && <Alert severity="warning">{r.holdreason}. It cannot be used until it is confirmed.</Alert>}
      {r.held > 0 && <Alert severity="info">{inr(r.held)} is set aside for an online payment that is still open.</Alert>}
      {r.cancelreason && <Alert severity="error">Cancelled by {r.cancelledby}: {r.cancelreason}</Alert>}
      {asking === 'confirm' && <Alert severity="warning" action={<Stack direction="row"><Button color="inherit" disabled={busy} onClick={() => setAsking('')}>No</Button><Button color="inherit" disabled={busy} onClick={() => act('confirm')}>Yes, received</Button></Stack>}>Has the money reached the bank account? The credit can be used after this.</Alert>}
      {asking === 'cancel' && <Box sx={{ p: 2, borderRadius: '16px', border: '1px solid #fecaca', bgcolor: '#fef2f2' }}><T bold sx={{ mb: 1.5 }}>Cancel this credit{r.transactionid ? ' and its receipt' : ''}?</T><TextField fullWidth size="small" label="Reason" value={reason} onChange={e => setReason(e.target.value)} helperText="For example: refunded in cash. This does not send any money back by itself." inputProps={{ maxLength: 300 }} /><Stack direction="row" gap={1} sx={{ mt: 1.5 }}><Button disabled={busy} onClick={() => setAsking('')}>Keep it</Button><Button variant="contained" color="error" disabled={busy || reason.trim().length < 5} onClick={() => act('cancel', { reason })}>Cancel credit</Button></Stack></Box>}
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' } }}>{[['Reg no', r.regno], ['Application no', r.applicationno], ['Academic year', r.academicyear], ['Regulation', r.regulation], ['Program', [r.program, r.programcode && `(${r.programcode})`].filter(Boolean).join(' ')], ['Semester', r.semester], ['Fee category', r.feecategory], ['Fee item', r.feeitem], ['Date paid', showDay(r.datepaid)], ['Payment mode', r.paymode], ['Reference', r.reference || r.chequenumber], ['Payment details', r.paydetails], ['Added by', r.source], ['Collected by', r.collectedbyname], ['Added on', stamp(r.createdAt)], ['Receipt no', r.number], ['Phone', r.phone], ['Email', r.email], ['Remarks', r.remarks]].map(([l, v]) => line(l, v))}</Box>
      <Box><T bold size={16} sx={{ mb: 1 }}>Where it was used</T>{!r.uses.length ? <T muted>Not used yet.</T> : <Stack gap={1}>{r.uses.map((u, i) => <Stack key={i} direction="row" gap={2} alignItems="center" sx={{ p: 1.5, borderRadius: '12px', border: '1px solid #e2e8f0', opacity: u.reversed ? 0.6 : 1 }}><Box sx={{ flex: 1, minWidth: 0 }}><T bold>{u.purpose}{u.reversed ? ' (returned)' : ''}</T><T muted size={12.5}>{[(u.items || []).map(x => x.feeitem).join(', '), stamp(u.at), u.byname || u.by].filter(Boolean).join(' · ')}</T></Box><T bold sx={{ textDecoration: u.reversed ? 'line-through' : 'none' }}>{inr(u.amount)}</T></Stack>)}</Stack>}</Box>
    </Stack>}
  </Popup>;
}
const describe = q => [q.search && `Search: ${q.search}`, ...q.filters.map(f => `${NAME[f.field]} ${f.match === 'is' ? 'is' : 'contains'} ${f.value}`), (q.from || q.to) && `${q.from ? niceDate(q.from) : 'Start'} to ${q.to ? niceDate(q.to) : 'today'}`, q.min && `From ${inr(q.min)}`, q.max && `Up to ${inr(q.max)}`, q.status !== 'All' && (STATUS.find(s => s[0] === q.status) || [])[1]].filter(Boolean).join(' · ');
export default function CreditReport({ status, institution, onChanged }) {
  const [data, setData] = useState(null), [query, setQuery] = useState(START), [busy, setBusy] = useState(false), [error, setError] = useState(''), [view, setView] = useState('cards'), [open, setOpen] = useState(null), [receipt, setReceipt] = useState(null), seq = useRef(0), last = useRef(null);
  useEffect(() => () => { seq.current = -1; }, []);
  const run = useCallback(q => { const n = ++seq.current; last.current = q; setBusy(true); setError(''); post('/credit/report', q).then(r => { if (n === seq.current) { setData({ ...r.data, rows: r.data.rows.map(x => ({ ...x, paidon: showDay(x.datepaid), addedon: stamp(x.createdAt) })) }); setQuery(q); } }).catch(e => { if (n === seq.current) setError(msg(e, 'Unable to load the credits')); }).finally(() => { if (n === seq.current) setBusy(false); }); }, []);
  const show = useCallback(p => setOpen(p.row._id), []), t = data?.totals, changed = useCallback(() => { if (last.current) run(last.current); onChanged(); }, [run, onChanged]);
  const make = useMemo(() => () => ({ institution: institution || {}, title: 'Credit ledger report', by: global1.name, subtitle: describe(query), totals: [['Credits', fmt(t.count)], ['Received', inr(t.amount)], ['Used', inr(t.used)], ['Available', inr(t.available)]], sections: [{ title: 'Credits', columns: COLS, rows: data.rows, money }] }), [institution, query, data, t]);
  return <Stack gap={2.5}>
    <SearchBar onRun={run} busy={busy} status={status} />
    {error && <Alert severity="error" sx={{ borderRadius: '14px' }}>{error}</Alert>}
    {data && <Box sx={{ display: 'grid', gap: 2.5, opacity: busy ? 0.6 : 1, transition: 'opacity .15s', '& > *': { minWidth: 0 } }}>
      {!data.rows.length ? <Empty title="No credit found" text="Remove a filter, or collect an ad hoc fee to add the first credit." /> : <>
        <Kpis items={[{ label: 'Students', value: fmt(t.students), note: `${fmt(t.count)} credits`, color: '#4f46e5', icon: Groups }, moneyKpi('Received', t.amount, '#7c3aed', Payments), moneyKpi('Used', t.used, '#0369a1', TaskAlt), moneyKpi('Available', t.available, '#15803d', Savings), moneyKpi('On hold', t.onhold, '#b45309', HourglassTop)]} />
        <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' } }}>{[['Received by fee item', data.items], ['Received by source', data.sources]].map(([l, rows]) => rows.length > 0 && <Card key={l} elevation={0} sx={panel}><T bold size={17} sx={{ mb: 1.5 }}>{l}</T><Bars rows={rows} metrics={['amount']} limit={6} /></Card>)}</Box>
        {data.truncated && <Alert severity="warning" sx={{ borderRadius: '14px' }}>The totals cover everything. The list and exports hold the latest {fmt(data.limit)} credits. Add a filter to see older ones.</Alert>}
        <Card elevation={0} sx={panel}><Stack direction="row" gap={1} flexWrap="wrap" alignItems="center" sx={{ mb: 2 }}><T bold size={17} sx={{ mr: 'auto' }}>{fmt(data.rows.length)} credit{data.rows.length === 1 ? '' : 's'}</T>
          <ToggleButtonGroup size="small" exclusive value={view} onChange={(_, v) => v && setView(v)} aria-label="View">{[['cards', 'Cards'], ['list', 'List']].map(([v, l]) => <ToggleButton key={v} value={v} sx={{ textTransform: 'none', px: 2 }}>{l}</ToggleButton>)}</ToggleButtonGroup><Output name="Credit-ledger" make={make} disabled={busy} /></Stack>
          {view === 'cards' ? <Cards rows={data.rows} onOpen={setOpen} /> : <List rows={data.rows} columns={grid} onRowClick={show} />}</Card>
      </>}
    </Box>}
    {open && <CreditDetail id={open} onClose={() => setOpen(null)} onChanged={changed} onReceipt={setReceipt} />}
    <FeeReceiptPopup id={receipt} onClose={() => setReceipt(null)} />
  </Stack>;
}
