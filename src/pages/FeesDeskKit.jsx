// Shared by miscellaneous fees, refunds, receipt cancellation and PDC: the report with dynamic filters, payment mode fields, notes and coins, printed document popup.
import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Autocomplete, Avatar, Box, Button, Card, CardActionArea, Checkbox, Chip, CircularProgress, IconButton, InputAdornment, LinearProgress, MenuItem, Stack, TextField, ToggleButton, ToggleButtonGroup, Tooltip } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { Add, DeleteOutline, FileDownload, PersonSearch, Print, QrCode2, ReceiptLong, Search } from '@mui/icons-material';
import { get, post, msg, fmt, inr, todayIndia, niceDate } from './feesDashboardApi';
import { Empty, cardSx } from './feesDashboardUi';
import { FieldTheme, inputScope } from './crm2FieldTheme';
import { MONEY, PERIODS, period, showDay } from './feesReportsConfig';
import { GroupPanel, Kpis, List, Output, Popup, T, Trend, cols, panel } from './FeesReportParts';
import { bodyOf, problems } from './ReceiptSearchReport';
import { downloadPdf, printHtml } from './AyurvedaExamPrint';
import { printColours } from '../utils/colourSkin';
import { modeFields } from './FeesFromLedger';
import global1 from './global1';

const TONE = { Refunded: '#15803d', 'No refund': '#b45309', 'No record': '#64748b', 'Carried forward': '#15803d', 'Nothing carried': '#b45309', Active: '#15803d', Paid: '#15803d', Realised: '#15803d', Approved: '#0369a1', 'To deposit': '#b45309', Deposited: '#0369a1', Pending: '#b45309', Waiting: '#b45309', Submitted: '#b45309', 'In Review': '#b45309', Cancelled: '#b91c1c', Rejected: '#b91c1c', Bounced: '#b91c1c', Returned: '#64748b', Withdrawn: '#64748b' };
export const toneOf = s => TONE[s] || '#475569';
export const Tag = ({ s, color = toneOf(s) }) => <Chip size="small" label={s} sx={{ fontWeight: 700, color, bgcolor: alpha(color, 0.1) }} />;
export const stamp = v => (v ? new Date(v).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' }) : '');
export const paise = v => Math.round(Number(v || 0) * 100);
export const amountError = v => { const n = Number(v); return !(n > 0) ? 'Enter an amount above 0' : Math.abs(n * 100 - Math.round(n * 100)) > 1e-6 ? 'Use at most 2 decimals' : ''; };
export const two = { display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } };
export const three = { display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(3, 1fr)' } };
export const Fact = ({ l, v }) => (v ? <Box><T muted size={12.5}>{l}</T><T bold sx={{ overflowWrap: 'anywhere' }}>{v}</T></Box> : null);
export const Facts = ({ list }) => <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' } }}>{list.map(([l, v]) => <Fact key={l} l={l} v={v} />)}</Box>;
export const PickStudent = ({ color, text }) => <Card elevation={0} sx={{ ...panel, textAlign: 'center', py: 8 }}><Avatar sx={{ width: 64, height: 64, mx: 'auto', bgcolor: alpha(color, 0.1), color }}><PersonSearch fontSize="large" /></Avatar><T bold size={18} sx={{ mt: 1.5 }}>Pick a student</T><T muted>{text}</T></Card>;
export const StudentBand = ({ student, hero, side }) => <Box sx={{ p: 2.5, borderRadius: '20px', color: '#fff', background: hero }}><Stack direction="row" gap={2} alignItems="center" flexWrap="wrap"><Avatar src={student.photo || undefined} sx={{ width: 56, height: 56, bgcolor: 'rgba(255,255,255,.2)', fontWeight: 800 }}>{String(student.name || '?')[0]}</Avatar><Box sx={{ flex: 1, minWidth: 180 }}><T bold size={21}>{student.name}</T><T size={13} sx={{ opacity: 0.9 }}>{[student.regno, student.programcode, student.semester && `Semester ${student.semester}`, student.phone].filter(Boolean).join(' · ')}</T></Box>{side && <Box sx={{ textAlign: 'right' }}><T size={12.5} sx={{ opacity: 0.85 }}>{side[0]}</T><T bold size={26}>{side[1]}</T></Box>}</Stack></Box>;
export const Finder = ({ children, left }) => <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '380px minmax(0, 1fr)' }, gap: 2.5, alignItems: 'start' }}><Box sx={{ position: { lg: 'sticky' }, top: 16 }}>{left}</Box><Stack gap={2.5} sx={{ minWidth: 0 }}>{children}</Stack></Box>;
export const Big = ({ color, busy, icon, children, ...p }) => <Button fullWidth size="large" variant="contained" disabled={busy || p.disabled} startIcon={busy ? <CircularProgress size={18} color="inherit" /> : icon} {...p} sx={{ py: 1.4, borderRadius: '14px', fontWeight: 800, fontSize: 16, bgcolor: color, '&:hover': { bgcolor: color, filter: 'brightness(.92)' } }}>{busy ? 'Saving…' : children}</Button>;

/* ---------- payment ---------- */
export function Modes({ list, value, onChange, color, label = 'PAYMENT MODE' }) {
  return <Box><T muted bold size={12.5} sx={{ mb: 1 }}>{label}</T><ToggleButtonGroup exclusive value={value} onChange={(_, v) => v && onChange(v)} aria-label="Payment mode" sx={{ flexWrap: 'wrap', gap: 0.75, '& .MuiToggleButton-root': { border: '1px solid #e2e8f0 !important', borderRadius: '10px !important', px: 2, textTransform: 'none', fontWeight: 700 }, '& .Mui-selected': { bgcolor: `${alpha(color, 0.12)} !important`, color: `${color} !important`, borderColor: `${color} !important` } }}>{list.map(m => <ToggleButton key={m} value={m}>{m === 'QR code' && <QrCode2 sx={{ fontSize: 18, mr: 0.5 }} />}{m}</ToggleButton>)}</ToggleButtonGroup></Box>;
}
export const missingRef = (mode, d) => (mode === 'Cheque' ? { ...(String(d.bankName || '').trim().length < 2 ? { bankName: 'Enter the bank' } : {}), ...(/^\d{6,10}$/.test(String(d.chequeNumber || '').trim()) ? {} : { chequeNumber: 'Enter the cheque number (6 to 10 digits)' }), ...(!d.chequeDate ? { chequeDate: 'Choose the cheque date' } : d.chequeDate > todayIndia() ? { chequeDate: 'Future date: add it under PDC instead' } : {}) } : mode === 'UPI' ? (String(d.upiReference || '').trim() ? {} : { upiReference: 'Enter the UPI reference' }) : ['NEFT', 'RTGS', 'Card'].includes(mode) ? (String(d.utrReference || '').trim() ? {} : { utrReference: 'Enter the reference number' }) : {});
export const ModeDetails = ({ mode, details, onChange, errors }) => (modeFields[mode] ? <Box sx={two}>{modeFields[mode].map(([k, l]) => <TextField key={`${mode}-${k}`} size="small" label={l} type={k === 'chequeDate' ? 'date' : 'text'} InputLabelProps={k === 'chequeDate' ? { shrink: true } : undefined} value={details[k] || ''} onChange={e => onChange({ ...details, [k]: e.target.value })} error={!!errors[k]} helperText={errors[k]} inputProps={{ maxLength: 100 }} />)}</Box> : null);
const NOTES = [2000, 500, 200, 100, 50, 20, 10, 5, 2, 1];
export const notesTotal = n => NOTES.reduce((t, d) => t + d * (Number(n[d]) || 0), 0);
export const notesList = n => NOTES.filter(d => Number(n[d]) > 0).map(d => ({ note: d, count: Number(n[d]) }));
export const notesError = (n, total, needed) => (Object.values(n).some(v => v !== '' && !/^\d{1,6}$/.test(String(v))) ? 'Enter whole numbers of notes' : (needed || notesTotal(n)) && paise(notesTotal(n)) !== paise(total) ? `The notes add up to ${inr(notesTotal(n))}, not ${inr(total)}` : '');
export function Notes({ value, onChange, total, needed, tried }) {
  const sum = notesTotal(value), e = notesError(value, total, needed);
  return <Box sx={{ p: 2, borderRadius: '16px', bgcolor: '#f8fafc', border: '1px solid #e2e8f0' }}><Stack direction="row" alignItems="center" sx={{ mb: 1.5 }}><T bold sx={{ flex: 1 }}>Notes and coins{needed ? '' : ' (optional)'}</T><T bold sx={{ color: sum && !e ? '#15803d' : '#475569' }}>{inr(sum)}</T></Stack>
    <Box sx={{ display: 'grid', gap: 1.25, gridTemplateColumns: 'repeat(auto-fill, minmax(104px, 1fr))' }}>{NOTES.map(d => <TextField key={d} size="small" label={`₹${d} ×`} value={value[d] || ''} onChange={x => onChange({ ...value, [d]: x.target.value.replace(/\D/g, '') })} inputProps={{ inputMode: 'numeric', 'aria-label': `Number of ₹${d}` }} />)}</Box>
    {e && (tried || sum > 0) && <T size={13} sx={{ mt: 1, color: '#b91c1c' }}>{e}</T>}</Box>;
}

// One bar for each row, split into two named parts. The figures are written out, so colour is never the only clue.
export function SplitBars({ title, rows = [], parts, note }) {
  const list = rows.filter(r => r.amount || r.kept || r.count).slice(0, 15), max = Math.max(1, ...list.map(r => parts.reduce((t, [k]) => t + (r[k] || 0), 0))); if (!list.length) return null;
  return <Card elevation={0} sx={panel}><Stack direction="row" gap={2} alignItems="center" flexWrap="wrap" sx={{ mb: 2 }}><Box sx={{ mr: 'auto' }}><T bold size={17}>{title}</T>{note && <T muted size={12.5}>{note}</T>}</Box>{parts.map(([k, l, c]) => <Stack key={k} direction="row" gap={0.75} alignItems="center"><Box sx={{ width: 12, height: 12, borderRadius: '4px', bgcolor: c }} /><T size={13}>{l}</T></Stack>)}</Stack>
    <Stack gap={1.5}>{list.map(r => <Box key={r.key} sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr', md: '220px 1fr 230px' }, alignItems: 'center' }}><Box sx={{ minWidth: 0 }}><T bold size={14} sx={{ overflowWrap: 'anywhere' }}>{r.label}</T>{r.count > 1 && <T muted size={12}>{fmt(r.count)} students</T>}</Box><Box sx={{ display: 'flex', gap: '2px', height: 16 }}>{parts.map(([k, l, c]) => (r[k] > 0 ? <Tooltip key={k} title={`${l}: ${inr(r[k])}`}><Box sx={{ width: `${(r[k] / max) * 100}%`, minWidth: 4, bgcolor: c, borderRadius: '4px' }} /></Tooltip> : null))}</Box><T size={13} sx={{ textAlign: { md: 'right' } }}>{parts.map(([k]) => inr(r[k] || 0)).join(' / ')}</T></Box>)}</Stack></Card>;
}

/* ---------- printed document ---------- */
export function DocPopup({ html, file, title, subtitle, onClose, color = '#0f766e', label = 'Download receipt' }) {
  const [busy, setBusy] = useState(false), [note, setNote] = useState('');
  const save = async () => { setBusy(true); setNote(''); try { const r = await downloadPdf(html, file); if (r.missing) setNote('Saved without the logo, because its storage does not allow copying. Print and choose Save as PDF to keep it.'); } catch { setNote('The PDF could not be made. Use Print and choose Save as PDF.'); } setBusy(false); };
  return <Popup open onClose={onClose} title={title} subtitle={subtitle} icon={ReceiptLong} color={color} actions={<><Button variant="outlined" startIcon={<Print />} onClick={() => printHtml(html)}>Print</Button><Button variant="contained" disabled={busy} startIcon={busy ? <CircularProgress size={16} color="inherit" /> : <FileDownload />} onClick={save}>{busy ? 'Preparing…' : label}</Button></>}>
    {note && <Alert severity="info" sx={{ mb: 1.5 }}>{note}</Alert>}<Box sx={{ bgcolor: '#e2e8f0', borderRadius: '14px', p: { xs: 1, sm: 2 } }}><Box component="iframe" title={title} srcDoc={printColours(html, 'receipt').replace('body{margin:0;padding:0', 'body{margin:0;padding:22px')} sx={{ display: 'block', width: '100%', height: '60vh', border: 0, bgcolor: '#fff', borderRadius: '8px' }} /></Box>
  </Popup>;
}

/* ---------- report ---------- */
const PEOPLE = [['student', 'Student'], ['regno', 'Reg no'], ['phone', 'Phone'], ['email', 'Email'], ['academicyear', 'Academic year'], ['program', 'Program'], ['programcode', 'Program code'], ['semester', 'Semester'], ['regulation', 'Regulation']];
const Value = memo(function Value({ kind, row, name, onChange }) {
  const [list, setList] = useState([]), { field, value, id } = row;
  useEffect(() => {
    if (!field) { setList([]); return undefined; } const c = new AbortController();
    const t = setTimeout(() => get(`/desk/values/${kind}`, { field, search: value }, c.signal).then(r => setList(r.data.values || [])).catch(() => { if (!c.signal.aborted) setList([]); }), 250);
    return () => { clearTimeout(t); c.abort(); };
  }, [kind, field, value]);
  return <Autocomplete freeSolo size="small" options={list} filterOptions={x => x} inputValue={value} disabled={!field} onInputChange={(_, v, why) => { if (why !== 'reset' || v) onChange(id, { value: v }); }} renderInput={p => <TextField {...p} label="Value" placeholder={field ? 'Type or choose' : 'Choose a field first'} inputProps={{ ...p.inputProps, 'aria-label': `Value for ${name || 'filter'}` }} />} />;
});
// Own draft: typing never redraws the results. The search runs shortly after the last change.
const SearchBar = memo(function SearchBar({ kind, conf, status, counts, busy, onRun }) {
  const start = { search: '', filters: [], min: '', max: '', status: status || conf.status || 'All', from: '', to: '', datefield: conf.dates[0][0] };
  const [d, setD] = useState(start), first = useRef(true), next = useRef(1), wrong = problems(d), today = todayIndia(), key = JSON.stringify(bodyOf(d)), fields = useMemo(() => [...PEOPLE, ...conf.fields], [conf]), names = Object.fromEntries(fields);
  useEffect(() => { if (wrong.dates || wrong.amount) return undefined; const t = setTimeout(() => onRun(JSON.parse(key)), first.current ? 0 : 400); first.current = false; return () => clearTimeout(t); }, [key, wrong.dates, wrong.amount, onRun]);
  const set = (f, v) => setD(x => ({ ...x, [f]: v })), change = useCallback((id, patch) => setD(x => ({ ...x, filters: x.filters.map(f => (f.id === id ? { ...f, ...patch } : f)) })), []);
  const add = field => setD(x => (x.filters.length >= 15 ? x : { ...x, filters: [...x.filters, { id: next.current++, field, match: 'contains', value: '' }] }));
  return <Card elevation={0} sx={{ ...panel, ...inputScope }}><Stack gap={2}>
    <TextField fullWidth placeholder={conf.placeholder} value={d.search} onChange={e => set('search', e.target.value)} inputProps={{ 'aria-label': 'Search', maxLength: 100 }} InputProps={{ startAdornment: <InputAdornment position="start"><Search color="primary" /></InputAdornment>, sx: { fontSize: 17, borderRadius: '14px' } }} />
    <Stack direction="row" gap={0.75} flexWrap="wrap">{['All', ...conf.statuses].map(v => <Chip key={v} label={counts?.[v] && d.status === 'All' ? `${v} (${fmt(counts[v].count)})` : v} onClick={() => set('status', v)} color={d.status === v ? 'primary' : 'default'} variant={d.status === v ? 'filled' : 'outlined'} sx={{ fontWeight: 600 }} />)}</Stack>
    <Stack direction="row" gap={1} flexWrap="wrap" alignItems="flex-start">
      {conf.dates.length > 1 && <TextField select size="small" label="Date" value={d.datefield} onChange={e => set('datefield', e.target.value)} sx={{ minWidth: 150 }}>{conf.dates.map(([k, l]) => <MenuItem key={k} value={k}>{l}</MenuItem>)}</TextField>}
      <TextField size="small" type="date" label="From" InputLabelProps={{ shrink: true }} value={d.from} onChange={e => set('from', e.target.value)} error={!!wrong.dates} helperText={wrong.dates || undefined} /><TextField size="small" type="date" label="To" InputLabelProps={{ shrink: true }} value={d.to} onChange={e => set('to', e.target.value)} error={!!wrong.dates} />
      {['All dates', ...PERIODS].map(p => { const [a, b] = period(p, today), on = d.from === a && d.to === b; return <Chip key={p} label={p} color={on ? 'primary' : 'default'} variant={on ? 'filled' : 'outlined'} onClick={() => setD(x => ({ ...x, from: a, to: b }))} sx={{ my: 0.5 }} />; })}
    </Stack>
    {d.filters.map(f => <Box key={f.id} sx={{ display: 'grid', gap: 1.25, gridTemplateColumns: { xs: '1fr', md: '220px 160px 1fr 44px' }, alignItems: 'center' }}>
      <Autocomplete size="small" options={fields.map(x => x[0])} getOptionLabel={x => names[x]} value={f.field || null} onChange={(_, v) => change(f.id, { field: v || '', value: '' })} renderInput={p => <TextField {...p} label="Search in" />} />
      <TextField select size="small" label="Match" value={f.match} onChange={e => change(f.id, { match: e.target.value })}><MenuItem value="contains">contains</MenuItem><MenuItem value="is">is exactly</MenuItem></TextField>
      <Value kind={kind} row={f} name={names[f.field]} onChange={change} /><Tooltip title="Remove"><IconButton aria-label="Remove filter" onClick={() => setD(x => ({ ...x, filters: x.filters.filter(y => y.id !== f.id) }))}><DeleteOutline /></IconButton></Tooltip>
    </Box>)}
    <Stack direction="row" gap={1.25} flexWrap="wrap" alignItems="flex-start">
      <Button startIcon={<Add />} onClick={() => add('')} sx={{ fontWeight: 700 }}>Add filter</Button>{conf.quick.filter(x => !d.filters.some(f => f.field === x)).map(x => <Chip key={x} label={names[x]} variant="outlined" icon={<Add />} onClick={() => add(x)} sx={{ my: 0.5 }} />)}<Box sx={{ flex: 1 }} />
      <TextField size="small" type="number" label="Amount from" value={d.min} onChange={e => set('min', e.target.value)} error={!!wrong.amount} helperText={wrong.amount || undefined} sx={{ width: 140 }} /><TextField size="small" type="number" label="Amount to" value={d.max} onChange={e => set('max', e.target.value)} error={!!wrong.amount} sx={{ width: 140 }} /><Button color="inherit" onClick={() => setD({ ...start, status: 'All' })}>Clear</Button>
    </Stack>
    <Box sx={{ height: 4 }}>{busy && <LinearProgress sx={{ borderRadius: 2 }} />}</Box>
  </Stack></Card>;
});
const RowCards = memo(function RowCards({ rows, conf, onOpen, picked, onPick, canPick }) {
  const [limit, setLimit] = useState(24); useEffect(() => setLimit(24), [rows]);
  return <Stack gap={2}><Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: 'repeat(auto-fill, minmax(285px, 1fr))' }}>{rows.slice(0, limit).map(r => { const c = toneOf(r.status), on = picked?.has(r._id), able = canPick?.(r); return <Card key={r._id} elevation={0} sx={{ ...cardSx(c), position: 'relative', ...(on ? { borderColor: '#4f46e5', boxShadow: '0 0 0 2px #4f46e5' } : {}) }}><CardActionArea onClick={() => onOpen(r)} aria-label={`Open ${r.number || r.student}`} sx={{ p: 2.25, height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch', justifyContent: 'flex-start' }}>
    <Stack direction="row" gap={1} alignItems="flex-start"><T bold size={16} sx={{ flex: 1, minWidth: 0 }}>{r.student || 'No name'}</T><Tag s={r.status} /></Stack>
    <T muted size={13}>{[r.regno, r.programcode !== 'NA' && r.programcode, r.academicyear].filter(Boolean).join(' · ')}</T><T size={13} sx={{ mt: 1, color: '#475569' }}>{conf.line(r)}</T>
    <Stack direction="row" alignItems="flex-end" justifyContent="space-between" gap={1.25} sx={{ mt: 'auto', pt: 1.5 }}><Box sx={{ minWidth: 0 }}><T bold size={22} sx={{ color: c }}>{inr(r[conf.amount])}</T><T muted size={12} sx={{ overflowWrap: 'anywhere' }}>{r.number}</T></Box><T muted size={13} sx={{ pr: picked ? 5 : 0, whiteSpace: 'nowrap', flexShrink: 0 }}>{r[`${conf.dates[0][0]}_d`]}</T></Stack>
  </CardActionArea>{picked && <Tooltip title={able ? '' : r.blocked || 'Cannot be selected'}><Box sx={{ position: 'absolute', right: 8, bottom: 8 }}><Checkbox checked={!!on} disabled={!able} onChange={() => onPick(r._id)} inputProps={{ 'aria-label': `Select ${r.number}` }} /></Box></Tooltip>}</Card>; })}</Box>{rows.length > limit && <Chip label={`Show more (${fmt(rows.length - limit)} left)`} onClick={() => setLimit(n => n + 48)} sx={{ alignSelf: 'center' }} />}</Stack>;
});
const STATE = { Submitted: 'Waiting', 'In Review': 'Waiting' };
const DAYS = ['paiddate', 'cancelledat', 'requestdate', 'refunddate', 'chequedate', 'submitteddate', 'realiseddate', 'closeddate', 'transferdate', 'awarddate', 'originaldate', 'depositdate'];
export const deskRow = r => ({ ...r, status: r.status || STATE[r.state] || r.state || (r.cancelled ? 'Cancelled' : 'Active'), ref: r.referenceNumber || r.reference || r.chequenumber || '', ...Object.fromEntries(DAYS.map(k => [`${k}_d`, showDay(r[k])])) });
// conf: { title, name, fields, quick, statuses, status, dates, amount, columns, money, placeholder, line(r), kpis(data), empty }
export function DeskReport({ kind, conf, status, onOpen, turn = 0, picked, onPick, onPickMany, canPick, actions }) {
  const [data, setData] = useState(null), [query, setQuery] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState(''), [view, setView] = useState('cards'), seq = useRef(0), last = useRef(null);
  useEffect(() => () => { seq.current = -1; }, []);
  const run = useCallback(q => { const n = ++seq.current; last.current = q; setBusy(true); setError(''); post(`/desk/report/${kind}`, q).then(r => { if (n === seq.current) { setData({ ...r.data, rows: r.data.rows.map(x => deskRow(conf.tag ? { ...x, status: conf.tag(x) } : x)) }); setQuery(q); } }).catch(e => { if (n === seq.current) setError(msg(e, 'Unable to load the report')); }).finally(() => { if (n === seq.current) setBusy(false); }); }, [kind, conf]);
  useEffect(() => { if (turn && last.current) run(last.current); }, [turn, run]);
  const money = useMemo(() => [...MONEY, 'requested', ...(conf.money || [])], [conf]), grid = useMemo(() => cols(conf.columns, money).map(c => (c.field.endsWith('_d') ? { ...c, valueGetter: ({ row }) => String(row[c.field.slice(0, -2)] || ''), valueFormatter: ({ value }) => showDay(value) } : c.field === 'status' ? { ...c, renderCell: ({ value }) => <Tag s={value} /> } : c)), [conf, money]);
  const show = useCallback(r => onOpen(r, last.current && data), [onOpen, data]), open = useCallback(p => show(p.row), [show]), names = Object.fromEntries([...PEOPLE, ...conf.fields]);
  const make = () => ({ institution: data.institution, title: conf.title, by: global1.name, subtitle: [query.search && `Search: ${query.search}`, ...query.filters.map(f => `${names[f.field]} ${f.match === 'is' ? 'is' : 'contains'} ${f.value}`), (query.from || query.to) && `${query.from ? niceDate(query.from) : 'Start'} to ${query.to ? niceDate(query.to) : 'today'}`, query.min && `From ${inr(query.min)}`, query.max && `Up to ${inr(query.max)}`, query.status !== 'All' && query.status].filter(Boolean).join(' · '),
    totals: conf.kpis(data).map(k => [k.label, k.value]), sections: [{ title: 'Summary by fee or mode', columns: [['label', 'Name'], ['count', 'Entries'], ['amount', 'Amount']], rows: Object.values(data.groups)[0] || [], money: ['amount'] }, { title: conf.title, columns: conf.columns, rows: data.rows, money, detail: true }, ...(conf.sections?.(data) || [])] });
  const able = data && canPick ? data.rows.filter(canPick).slice(0, 100) : [];
  return <Stack gap={2.5}>
    <SearchBar kind={kind} conf={conf} status={status} counts={data?.states} busy={busy} onRun={run} />
    {error && <Alert severity="error" action={<Button color="inherit" onClick={() => last.current && run(last.current)}>Retry</Button>} sx={{ borderRadius: '14px' }}>{error}</Alert>}
    {data && <Box sx={{ display: 'grid', gap: 2.5, opacity: busy ? 0.6 : 1, transition: 'opacity .15s', '& > *': { minWidth: 0 } }}>{!data.rows.length ? <Empty title={conf.empty[0]} text={conf.empty[1]} /> : <>
      <Kpis items={conf.kpis(data)} />
      {!picked && <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' }, '& > *': { minWidth: 0 } }}><GroupPanel groups={data.groups} metrics={['amount']} title="Amount by" /><Card elevation={0} sx={panel}><T bold size={17} sx={{ mb: 1.5 }}>{conf.trend}</T><Trend daily={data.daily} metric="amount" /></Card></Box>}{conf.extra?.(data)}
      {data.truncated && <Alert severity="warning" sx={{ borderRadius: '14px' }}>The totals cover everything. The list and exports hold {fmt(data.limit)} rows. Add a filter to see the rest.</Alert>}
      <Card elevation={0} sx={panel}><Stack direction="row" gap={1} flexWrap="wrap" alignItems="center" sx={{ mb: 2 }}><T bold size={17} sx={{ mr: 'auto' }}>{fmt(data.rows.length)} {data.rows.length === 1 ? conf.one : conf.many}</T>{picked && able.length > 0 && <Button onClick={() => onPickMany(able.every(r => picked.has(r._id)) ? [] : able.map(r => r._id))}>{able.every(r => picked.has(r._id)) ? 'Clear selection' : `Select ${able.length === 100 ? 'the first 100' : `all ${able.length}`}`}</Button>}
        <ToggleButtonGroup size="small" exclusive value={view} onChange={(_, v) => v && setView(v)} aria-label="View">{[['cards', 'Cards'], ['list', 'List']].map(([v, l]) => <ToggleButton key={v} value={v} sx={{ textTransform: 'none', px: 2 }}>{l}</ToggleButton>)}</ToggleButtonGroup>{actions}<Output name={conf.name} make={make} disabled={busy} /></Stack>
        {view === 'cards' ? <RowCards rows={data.rows} conf={conf} onOpen={show} picked={picked} onPick={onPick} canPick={canPick} /> : <List rows={data.rows} columns={grid} onRowClick={open} {...(picked ? { checkboxSelection: true, isRowSelectable: p => canPick(p.row), rowSelectionModel: [...picked], onRowSelectionModelChange: m => onPickMany(m.slice(0, 100)) } : {})} />}</Card>
    </>}</Box>}
  </Stack>;
}
export const Shell = ({ children }) => <FieldTheme><Stack gap={2.5} sx={inputScope}>{children}</Stack></FieldTheme>;
