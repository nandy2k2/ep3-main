// Fees reports > Receipt search: find a student's counter receipt by anything, then open, print or download it.
import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Autocomplete, Box, Button, Card, CardActionArea, Chip, IconButton, InputAdornment, LinearProgress, MenuItem, Stack, TextField, ToggleButton, ToggleButtonGroup, Tooltip } from '@mui/material';
import { Add, Cancel, DeleteOutline, Groups, Payments, ReceiptLong, Search } from '@mui/icons-material';
import { get, post, msg, fmt, inr, todayIndia, niceDate } from './feesDashboardApi';
import { Empty, cardSx } from './feesDashboardUi';
import { FieldTheme, inputScope } from './crm2FieldTheme';
import { PERIODS, period, showDay } from './feesReportsConfig';
import { Bars, Kpis, List, Output, T, cols, moneyKpi, panel } from './FeesReportParts';
import FeeReceiptPopup from './FeeReceiptPopup';
import global1 from './global1';

const FIELDS = [['student', 'Student'], ['regno', 'Reg no'], ['transactionid', 'Receipt no'], ['referenceNumber', 'Reference no'], ['chequenumber', 'Cheque no'], ['phone', 'Phone'], ['email', 'Email'], ['academicyear', 'Academic year'], ['program', 'Program'], ['programcode', 'Program code'], ['semester', 'Semester'], ['section', 'Section'], ['admissionyear', 'Admission year'], ['regulation', 'Regulation'], ['feegroup', 'Fee group'], ['feeitem', 'Fee item'], ['paymode', 'Payment mode'], ['collectedbyname', 'Collected by'], ['remarks', 'Remarks']];
const NAME = Object.fromEntries(FIELDS), START = { search: '', filters: [], min: '', max: '', status: 'All', from: '', to: '' };
const COLS = [['number', 'Receipt no'], ['paiddate', 'Date'], ['student', 'Student'], ['regno', 'Reg no'], ['program', 'Program'], ['academicyear', 'Academic year'], ['semester', 'Semester'], ['feeitem', 'Fee items'], ['paymode', 'Payment mode'], ['referenceNumber', 'Reference no'], ['chequenumber', 'Cheque no'], ['totalpaid', 'Amount'], ['collectedbyname', 'Collected by'], ['receiptstatus', 'Status'], ['cancelreason', 'Cancel reason'], ['phone', 'Phone'], ['email', 'Email']];
const grid = cols(COLS);
export const problems = d => ({ dates: d.from && d.to && d.from > d.to ? 'The from date is after the to date' : '', amount: d.min !== '' && d.max !== '' && Number(d.min) > Number(d.max) ? 'Amount from is more than amount to' : [d.min, d.max].some(v => v !== '' && !(Number(v) >= 0)) ? 'Enter 0 or more' : '' });
export const bodyOf = d => ({ ...d, search: d.search.trim(), filters: d.filters.filter(f => f.field && f.value.trim()).map(({ field, match, value }) => ({ field, match, value: value.trim() })) });

const Value = memo(function Value({ row, onChange }) {
  const [list, setList] = useState([]), { field, value, id } = row;
  useEffect(() => {
    if (!field) { setList([]); return undefined; } const c = new AbortController();
    const t = setTimeout(() => get('/reports/receipts/values', { field, search: value }, c.signal).then(r => setList(r.data.values)).catch(() => { if (!c.signal.aborted) setList([]); }), 250);
    return () => { clearTimeout(t); c.abort(); };
  }, [field, value]);
  return <Autocomplete freeSolo size="small" options={list} filterOptions={x => x} inputValue={value} disabled={!field} onInputChange={(_, v, why) => { if (why !== 'reset' || v) onChange(id, { value: v }); }} renderInput={p => <TextField {...p} label="Value" placeholder={field ? 'Type or choose' : 'Choose a field first'} inputProps={{ ...p.inputProps, 'aria-label': `Value for ${NAME[field] || 'filter'}` }} />} />;
});
// Keeps its own draft: typing here never redraws the results. A search runs by itself shortly after the last change.
const SearchBar = memo(function SearchBar({ onRun, busy }) {
  const [d, setD] = useState(START), first = useRef(true), next = useRef(1), wrong = problems(d), today = todayIndia(), key = JSON.stringify(bodyOf(d));
  useEffect(() => { if (wrong.dates || wrong.amount) return undefined; const t = setTimeout(() => onRun(JSON.parse(key)), first.current ? 0 : 400); first.current = false; return () => clearTimeout(t); }, [key, wrong.dates, wrong.amount, onRun]);
  const set = (f, v) => setD(x => ({ ...x, [f]: v }));
  const change = useCallback((id, patch) => setD(x => ({ ...x, filters: x.filters.map(f => (f.id === id ? { ...f, ...patch } : f)) })), []);
  const add = field => setD(x => (x.filters.length >= 15 ? x : { ...x, filters: [...x.filters, { id: next.current++, field, match: 'contains', value: '' }] }));
  return <Card elevation={0} sx={{ ...panel, ...inputScope }}><FieldTheme><Stack gap={2}>
    <TextField autoFocus fullWidth placeholder="Student name, reg no, receipt no, reference no, cheque no, phone or email" value={d.search} onChange={e => set('search', e.target.value)} inputProps={{ 'aria-label': 'Search receipts', maxLength: 100 }} InputProps={{ startAdornment: <InputAdornment position="start"><Search color="primary" /></InputAdornment>, sx: { fontSize: 17, borderRadius: '14px' } }} />
    <Stack direction="row" gap={1} flexWrap="wrap" alignItems="flex-start">
      <TextField size="small" type="date" label="Receipts from" InputLabelProps={{ shrink: true }} value={d.from} onChange={e => set('from', e.target.value)} error={!!wrong.dates} helperText={wrong.dates || undefined} /><TextField size="small" type="date" label="To" InputLabelProps={{ shrink: true }} value={d.to} onChange={e => set('to', e.target.value)} error={!!wrong.dates} />
      {['All dates', ...PERIODS].map(p => { const [a, b] = period(p, today), on = d.from === a && d.to === b; return <Chip key={p} label={p} color={on ? 'primary' : 'default'} variant={on ? 'filled' : 'outlined'} onClick={() => setD(x => ({ ...x, from: a, to: b }))} sx={{ my: 0.5 }} />; })}
    </Stack>
    {d.filters.map(f => <Box key={f.id} sx={{ display: 'grid', gap: 1.25, gridTemplateColumns: { xs: '1fr', md: '220px 160px 1fr 44px' }, alignItems: 'center' }}>
      <Autocomplete size="small" options={FIELDS.map(x => x[0])} getOptionLabel={x => NAME[x]} value={f.field || null} onChange={(_, v) => change(f.id, { field: v || '', value: '' })} renderInput={p => <TextField {...p} label="Search in" />} />
      <TextField select size="small" label="Match" value={f.match} onChange={e => change(f.id, { match: e.target.value })}><MenuItem value="contains">contains</MenuItem><MenuItem value="is">is exactly</MenuItem></TextField>
      <Value row={f} onChange={change} /><Tooltip title="Remove"><IconButton aria-label="Remove filter" onClick={() => setD(x => ({ ...x, filters: x.filters.filter(y => y.id !== f.id) }))}><DeleteOutline /></IconButton></Tooltip>
    </Box>)}
    <Stack direction="row" gap={1.25} flexWrap="wrap" alignItems="flex-start">
      <Button startIcon={<Add />} onClick={() => add('')} sx={{ fontWeight: 700 }}>Add search field</Button>
      {['program', 'feeitem', 'paymode', 'collectedbyname'].filter(x => !d.filters.some(f => f.field === x)).map(x => <Chip key={x} label={NAME[x]} variant="outlined" icon={<Add />} onClick={() => add(x)} sx={{ my: 0.5 }} />)}
      <Box sx={{ flex: 1 }} />
      <TextField size="small" type="number" label="Amount from" value={d.min} onChange={e => set('min', e.target.value)} error={!!wrong.amount} helperText={wrong.amount || undefined} inputProps={{ min: 0 }} sx={{ width: 140 }} /><TextField size="small" type="number" label="Amount to" value={d.max} onChange={e => set('max', e.target.value)} error={!!wrong.amount} inputProps={{ min: 0 }} sx={{ width: 140 }} />
      <TextField select size="small" label="Receipts" value={d.status} onChange={e => set('status', e.target.value)} sx={{ width: 150 }}>{[['All', 'All'], ['Active', 'Active'], ['Cancelled', 'Cancelled']].map(([v, l]) => <MenuItem key={v} value={v}>{l}</MenuItem>)}</TextField>
      <Button color="inherit" onClick={() => setD(START)}>Clear</Button>
    </Stack>
    <Box sx={{ height: 4 }}>{busy && <LinearProgress sx={{ borderRadius: 2 }} />}</Box>
  </Stack></FieldTheme></Card>;
});
const Cards = memo(function Cards({ rows, onOpen }) {
  const [limit, setLimit] = useState(24); useEffect(() => setLimit(24), [rows]);
  return <Stack gap={2}><Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: 'repeat(auto-fill, minmax(275px, 1fr))' }}>{rows.slice(0, limit).map(r => <Card key={r._id} elevation={0} sx={cardSx(r.cancelled ? '#b91c1c' : '#0f766e')}><CardActionArea onClick={() => onOpen(r.transactionid)} aria-label={`Open receipt ${r.number || r.transactionid}`} sx={{ p: 2.25, height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch', justifyContent: 'flex-start' }}>
    <Stack direction="row" gap={1} alignItems="flex-start"><T bold size={16} sx={{ flex: 1, minWidth: 0 }}>{r.student || 'No name'}</T><Chip size="small" label={r.cancelled ? 'Cancelled' : r.paymode || 'Paid'} sx={{ fontWeight: 700, color: r.cancelled ? '#b91c1c' : '#0f766e', bgcolor: r.cancelled ? '#fef2f2' : '#f0fdfa' }} /></Stack>
    <T muted size={13}>{[r.regno, r.programcode, r.semester && `Semester ${r.semester}`].filter(Boolean).join(' · ')}</T><T size={13} sx={{ mt: 1, color: '#475569' }}>{r.feeitem}</T>
    <Stack direction="row" alignItems="flex-end" justifyContent="space-between" sx={{ mt: 'auto', pt: 1.5 }}><T bold size={22} sx={{ textDecoration: r.cancelled ? 'line-through' : 'none' }}>{inr(r.totalpaid)}</T><T muted size={13}>{showDay(r.paiddate)}</T></Stack>
    <T muted size={11.5} sx={{ mt: 0.5, overflowWrap: 'anywhere' }}>{r.number || r.transactionid}</T>
  </CardActionArea></Card>)}</Box>{rows.length > limit && <Chip label={`Show more (${fmt(rows.length - limit)} left)`} onClick={() => setLimit(n => n + 48)} sx={{ alignSelf: 'center' }} />}</Stack>;
});
const describe = q => [q.search && `Search: ${q.search}`, ...q.filters.map(f => `${NAME[f.field]} ${f.match === 'is' ? 'is' : 'contains'} ${f.value}`), (q.from || q.to) && `${q.from ? niceDate(q.from) : 'Start'} to ${q.to ? niceDate(q.to) : 'today'}`, q.min && `From ${inr(q.min)}`, q.max && `Up to ${inr(q.max)}`, q.status !== 'All' && q.status].filter(Boolean).join(' · ');
export default function ReceiptSearchReport({ institution }) {
  const [data, setData] = useState(null), [query, setQuery] = useState(START), [busy, setBusy] = useState(false), [error, setError] = useState(''), [view, setView] = useState('cards'), [open, setOpen] = useState(null), seq = useRef(0);
  useEffect(() => () => { seq.current = -1; }, []);
  const run = useCallback(q => { const n = ++seq.current; setBusy(true); setError(''); post('/reports/receipts', q).then(r => { if (n === seq.current) { setData(r.data); setQuery(q); } }).catch(e => { if (n === seq.current) setError(msg(e, 'Unable to search the receipts')); }).finally(() => { if (n === seq.current) setBusy(false); }); }, []);
  const show = useCallback(p => setOpen(p.row.transactionid), []), t = data?.totals;
  const make = useMemo(() => () => ({ institution, title: 'Receipt search', by: global1.name, subtitle: describe(query), totals: [['Receipts', fmt(t.count)], ['Received', inr(t.amount)], ['Cancelled', fmt(t.cancelled)]], sections: [{ title: 'Receipts', columns: COLS, rows: data.rows }] }), [institution, query, data, t]);
  return <Stack gap={2.5}>
    <SearchBar onRun={run} busy={busy} />
    {error && <Alert severity="error" sx={{ borderRadius: '14px' }}>{error}</Alert>}
    {data && <Box sx={{ display: 'grid', gap: 2.5, opacity: busy ? 0.6 : 1, transition: 'opacity .15s', '& > *': { minWidth: 0 } }}>
      {!data.rows.length ? <Empty title="No receipt found" text="Check the spelling, remove a filter or choose All dates. Payments made only on the online fee pages have no counter receipt." /> : <>
        <Kpis items={[{ label: 'Receipts', value: fmt(t.count), color: '#4f46e5', icon: ReceiptLong }, moneyKpi('Received', t.amount, '#0f766e', Payments), { label: 'Students', value: fmt(t.students), color: '#0369a1', icon: Groups }, { label: 'Cancelled', value: fmt(t.cancelled), note: t.cancelled ? inr(t.cancelledamount) : '', color: '#b91c1c', icon: Cancel }]} />
        {data.modes.length > 1 && <Card elevation={0} sx={panel}><T bold size={17} sx={{ mb: 1.5 }}>Received by payment mode</T><Bars rows={data.modes} metrics={['amount']} /></Card>}
        {data.truncated && <Alert severity="warning" sx={{ borderRadius: '14px' }}>The totals cover everything. The list and exports hold the latest {fmt(data.limit)} receipts. Narrow the search to see older ones.</Alert>}
        <Card elevation={0} sx={panel}><Stack direction="row" gap={1} flexWrap="wrap" alignItems="center" sx={{ mb: 2 }}><T bold size={17} sx={{ mr: 'auto' }}>{fmt(data.rows.length)} receipt{data.rows.length === 1 ? '' : 's'}</T>
          <ToggleButtonGroup size="small" exclusive value={view} onChange={(_, v) => v && setView(v)} aria-label="View">{[['cards', 'Cards'], ['list', 'List']].map(([v, l]) => <ToggleButton key={v} value={v} sx={{ textTransform: 'none', px: 2 }}>{l}</ToggleButton>)}</ToggleButtonGroup><Output name="Receipt-search" make={make} disabled={busy} /></Stack>
          {view === 'cards' ? <Cards rows={data.rows} onOpen={setOpen} /> : <List rows={data.rows} columns={grid} onRowClick={show} />}</Card>
      </>}
    </Box>}
    <FeeReceiptPopup id={open} onClose={() => setOpen(null)} />
  </Stack>;
}
