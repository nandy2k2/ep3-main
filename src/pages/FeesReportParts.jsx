// Building blocks of the fees reports: filters, stat cards, charts, entry list, print preview.
import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Autocomplete, Box, Button, Card, Checkbox, Chip, Collapse, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, IconButton, MenuItem, Skeleton, Stack, Switch, Table, TableBody, TableCell, TableHead, TableRow, TextField, ToggleButton, ToggleButtonGroup, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { BarChart, Close, ExpandMore, FileDownload, Print, TableRows, Tune } from '@mui/icons-material';
import { DataGrid, GridToolbarColumnsButton, GridToolbarContainer, GridToolbarQuickFilter } from '@mui/x-data-grid';
import { get, fmt, inr, todayIndia } from './feesDashboardApi';
import { FieldTheme, inputScope } from './crm2FieldTheme';
import { Badge, paper } from './feesDashboardUi';
import { DATES, MONEY, NONE, PERIODS, PRINT_ROWS, SERIES, compact, labelOf, period, printHtml, saveExcel, showDay } from './feesReportsConfig';
import { printColours } from '../utils/colourSkin';

export const T = ({ size = 14, bold, muted, children, sx, ...p }) => <Typography component="div" sx={{ fontSize: `${size}px !important`, fontWeight: bold ? 800 : 500, color: muted ? 'text.secondary' : 'inherit', lineHeight: 1.35, ...sx }} {...p}>{children}</Typography>;
export const panel = { borderRadius: '20px', border: '1px solid #e2e8f0', boxShadow: '0 10px 28px rgba(15,23,42,.05)', p: { xs: 2, md: 2.5 }, bgcolor: '#fff' };

export function Kpis({ items, busy }) {
  return <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr 1fr', md: `repeat(${Math.min(items.length, 6)}, 1fr)` } }}>
    {items.map(({ label, value, note, color, icon }) => <Card key={label} elevation={0} sx={{ borderRadius: '18px', border: '1px solid', borderColor: alpha(color, 0.18), p: 2, minWidth: 0, position: 'relative', overflow: 'hidden' }}><Box sx={{ position: 'absolute', top: 0, left: 0, right: 0, height: 4, bgcolor: color }} />
      <Stack direction="row" gap={1.25} alignItems="center">{icon && <Box sx={{ display: { xs: 'none', lg: 'block' } }}><Badge icon={icon} color={color} size={38} /></Box>}<Box sx={{ minWidth: 0 }}><T muted size={12.5}>{label}</T>{busy ? <Skeleton width={90} height={30} /> : <T bold size={21} sx={{ overflowWrap: 'anywhere' }}>{value}</T>}{note && <T muted size={12}>{note}</T>}</Box></Stack>
    </Card>)}
  </Box>;
}
export const moneyKpi = (label, n, color, icon) => ({ label, value: compact(n), note: Math.abs(n || 0) >= 1e5 ? inr(n) : '', color, icon });

/* ---------- filters ---------- */
// options: list, or load(search) for long lists.
const Pick = memo(function Pick({ field, value, onChange, options, load, minimum = 0, labels, needed, error }) {
  const [found, setFound] = useState([]), [text, setText] = useState(''), [open, setOpen] = useState(false), [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!load || !open) return undefined;
    if (text.trim().length < minimum) { setFound([]); return undefined; }
    let live = true; setBusy(true);
    const t = setTimeout(() => load(field, text.trim()).then(v => { if (live) setFound(v); }).catch(() => { if (live) setFound([]); }).finally(() => { if (live) setBusy(false); }), 250);
    return () => { live = false; clearTimeout(t); };
  }, [text, open, field, load, minimum]);
  const name = labelOf(field) === 'Program code' && labels ? 'Program' : labelOf(field), shown = v => (labels?.[v] && labels[v] !== v ? `${labels[v]} (${v})` : v);
  return <Autocomplete multiple disableCloseOnSelect limitTags={1} size="small" value={value} onChange={(_, v) => onChange(field, v)} open={open} onOpen={() => setOpen(true)} onClose={() => setOpen(false)}
    options={load ? [...new Set([...value, ...found])] : options || []} getOptionLabel={shown} isOptionEqualToValue={(a, b) => a === b} filterOptions={load ? x => x : undefined} onInputChange={(_, v, why) => { if (why !== 'reset') setText(v); }} loading={busy}
    noOptionsText={load && text.trim().length < minimum ? `Type ${minimum} or more letters` : 'Nothing found'}
    renderOption={(p, o, { selected }) => <li {...p} key={o}><Checkbox size="small" checked={selected} sx={{ p: 0.5, mr: 0.5 }} />{shown(o)}</li>}
    renderInput={p => <TextField {...p} label={`${name}${needed ? ' *' : ''}`} placeholder={value.length ? '' : needed ? 'Choose' : 'All'} error={!!error} helperText={error || undefined} InputLabelProps={{ ...p.InputLabelProps, shrink: true }} />} />;
});

// Keeps its own draft, so typing here never redraws the charts or the list. onRun gets { filters, from, to, departments, receiptstatus }.
export const FilterBar = memo(function FilterBar({ report, value, choices, onRun, busy, children }) {
  const [d, setD] = useState(value), [more, setMore] = useState(false), [tried, setTried] = useState(false);
  useEffect(() => { setD(value); }, [value]);
  const set = useRef((field, v) => setD(x => ({ ...x, filters: { ...x.filters, [field]: v } }))).current;
  const load = useRef(async (field, search) => (await get(report.daily ? `/reports/daily/${report.key}/values` : report.valuesPath || '/reports/values', { field, search })).data.values).current;
  const today = todayIndia(), wrong = d.from && d.to && d.from > d.to ? 'The from date is after the to date' : report.dates === 'needed' && (!d.from || !d.to) ? 'Choose both dates' : '';
  const missing = (report.required || []).filter(f => !d.filters[f]?.length), extra = report.more.filter(f => d.filters[f]?.length).length;
  const run = () => { setTried(true); if (!wrong && !missing.length) onRun({ ...d }); };
  const pick = f => {
    const lookup = report.daily || choices?.searched?.includes(f), list = choices?.options?.[f] || [];
    return <Pick key={f} field={f} value={d.filters[f] || []} onChange={set} needed={report.required?.includes(f)} error={tried && missing.includes(f) ? 'Choose at least one' : ''} labels={f === 'programcode' ? choices?.programs : null}
      {...(lookup ? { load, minimum: report.daily ? 0 : 2 } : { options: report.required?.includes(f) ? list : [...list, NONE] })} />;
  };
  const grid = { display: 'grid', gap: 1.75, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(auto-fit, minmax(190px, 1fr))' } };
  return <Card elevation={0} sx={{ ...panel, ...inputScope, '& .MuiAutocomplete-root .MuiAutocomplete-input': { minWidth: '10px !important' } }}><FieldTheme>
    {report.dates && <Stack direction="row" gap={1} flexWrap="wrap" alignItems="flex-start" sx={{ mb: 2 }}>
      <TextField size="small" type="date" label={report.daily ? 'Collected from' : 'Paid from'} InputLabelProps={{ shrink: true }} value={d.from} onChange={e => setD(x => ({ ...x, from: e.target.value }))} error={!!wrong} helperText={wrong || undefined} />
      <TextField size="small" type="date" label="To" InputLabelProps={{ shrink: true }} value={d.to} onChange={e => setD(x => ({ ...x, to: e.target.value }))} error={!!wrong} />
      {[...PERIODS, ...(report.dates === 'needed' ? [] : ['All dates'])].map(p => { const [a, b] = period(p, today), on = d.from === a && d.to === b; return <Chip key={p} label={p} color={on ? 'primary' : 'default'} variant={on ? 'filled' : 'outlined'} onClick={() => setD(x => ({ ...x, from: a, to: b }))} sx={{ my: 0.5, fontWeight: 600 }} />; })}
    </Stack>}
    <Box sx={grid}>{report.primary.map(pick)}
      {report.access && <Autocomplete multiple size="small" limitTags={1} options={choices?.departments || []} value={d.departments || []} onChange={(_, v) => setD(x => ({ ...x, departments: v }))} renderInput={p => <TextField {...p} label="Department" placeholder={d.departments?.length ? '' : 'All'} InputLabelProps={{ ...p.InputLabelProps, shrink: true }} />} />}
      {report.daily && <TextField select size="small" label="Receipts" value={d.receiptstatus || 'Active'} onChange={e => setD(x => ({ ...x, receiptstatus: e.target.value }))}>{['Active', 'Cancelled', 'All'].map(s => <MenuItem key={s} value={s}>{s === 'All' ? 'Active and cancelled' : s}</MenuItem>)}</TextField>}
    </Box>
    <Collapse in={more} unmountOnExit><Box sx={{ ...grid, mt: 2, pt: 2, borderTop: '1px dashed #e2e8f0' }}>{report.more.map(pick)}</Box></Collapse>
    {children}
    <Stack direction="row" gap={1} flexWrap="wrap" sx={{ mt: 2 }}>
      <Button variant="contained" onClick={run} disabled={busy || !!wrong} sx={{ borderRadius: '10px', px: 3, fontWeight: 700 }}>{busy ? 'Loading…' : 'Show report'}</Button>
      <Button startIcon={<Tune />} endIcon={<ExpandMore sx={{ transform: more ? 'rotate(180deg)' : 'none', transition: 'transform .15s' }} />} onClick={() => setMore(v => !v)}>More filters{extra ? ` (${extra})` : ''}</Button>
      <Button color="inherit" onClick={() => setD(x => ({ ...x, filters: {}, departments: [] }))}>Clear</Button>
      {tried && missing.length > 0 && <T sx={{ color: '#b91c1c', alignSelf: 'center' }}>Choose {missing.map(f => (f === 'programcode' ? 'program' : labelOf(f).toLowerCase())).join(', ')}</T>}
    </Stack>
  </FieldTheme></Card>;
});
export function Applied({ report, value, programs, onChange }) {
  const chips = Object.entries(value.filters).flatMap(([f, list]) => list.map(v => [f, v]));
  if (!chips.length && !value.departments?.length) return null;
  return <Stack direction="row" gap={0.75} flexWrap="wrap" alignItems="center"><T muted size={13}>Showing</T>
    {chips.slice(0, 20).map(([f, v]) => <Chip key={`${f}|${v}`} size="small" label={`${f === 'programcode' ? 'Program' : labelOf(f)}: ${(f === 'programcode' && programs?.[v]) || v}`} onDelete={report.required?.includes(f) ? undefined : () => onChange({ ...value, filters: { ...value.filters, [f]: value.filters[f].filter(x => x !== v) } })} />)}
    {chips.length > 20 && <T muted size={13}>and {chips.length - 20} more</T>}
    {(value.departments || []).map(v => <Chip key={v} size="small" label={`Department: ${v}`} onDelete={() => onChange({ ...value, departments: value.departments.filter(x => x !== v) })} />)}
  </Stack>;
}

/* ---------- charts ---------- */
const Legend = ({ metrics }) => (metrics.length < 2 ? null : <Stack direction="row" gap={2} flexWrap="wrap">{metrics.map(m => <Stack key={m} direction="row" gap={0.75} alignItems="center"><Box sx={{ width: 11, height: 11, borderRadius: '3px', bgcolor: SERIES[m][1] }} /><T size={13} muted>{SERIES[m][0]}</T></Stack>)}</Stack>);
export const Bars = memo(function Bars({ rows, metrics, onPick, limit = 10 }) {
  const [all, setAll] = useState(false), sum = r => metrics.reduce((t, m) => t + Math.max(0, r[m] || 0), 0), shown = all ? rows.slice(0, 200) : rows.slice(0, limit), max = Math.max(1, ...rows.map(sum));
  if (!rows.length) return <T muted>Nothing to show.</T>;
  return <Stack gap={1.25}>
    {shown.map(r => <Tooltip key={r.key} arrow placement="top" title={<Box>{r.label}{metrics.map(m => <div key={m}>{SERIES[m][0]}: {inr(r[m])}</div>)}{r.count !== undefined && <div>{fmt(r.count)} entries</div>}</Box>}>
      <Box component={onPick ? 'button' : 'div'} type={onPick ? 'button' : undefined} aria-label={onPick ? `Show only ${r.label}` : undefined} onClick={onPick ? () => onPick(r) : undefined}
        sx={{ all: 'unset', boxSizing: 'border-box', width: '100%', display: 'grid', gridTemplateColumns: { xs: '1fr auto', md: 'minmax(120px, 28%) 1fr 92px' }, gap: { xs: 0.5, md: 1.5 }, alignItems: 'center', px: 1, py: 0.6, borderRadius: '10px', cursor: onPick ? 'pointer' : 'default', '&:hover': { bgcolor: '#f8fafc' }, '&:focus-visible': { outline: '2px solid #4f46e5' } }}>
        <T size={13.5} sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: '#334155', fontWeight: 600 }}>{r.label}</T>
        <Box sx={{ display: 'flex', gap: '2px', height: 16, gridColumn: { xs: '1 / -1', md: 'auto' }, gridRow: { xs: 2, md: 'auto' } }}>{metrics.filter(m => r[m] > 0).map((m, i, a) => <Box key={m} sx={{ width: `${(r[m] / max) * 100}%`, minWidth: 2, bgcolor: SERIES[m][1], borderRadius: i === a.length - 1 ? '0 4px 4px 0' : 0 }} />)}</Box>
        <T size={13.5} bold sx={{ textAlign: 'right', color: '#0f172a' }}>{compact(sum(r))}</T>
      </Box></Tooltip>)}
    {rows.length > limit && <Button size="small" onClick={() => setAll(v => !v)} sx={{ alignSelf: 'flex-start' }}>{all ? 'Show fewer' : `Show all ${fmt(rows.length)}`}</Button>}
  </Stack>;
});
const dayKey = d => d.toISOString().slice(0, 10);
// Days, or months when the period is long.
export const Trend = memo(function Trend({ daily, metric = 'paid' }) {
  const points = useMemo(() => {
    if (!daily.length) return [];
    const first = daily[0].day, last = daily[daily.length - 1].day, monthly = daily.length > 62 || (new Date(last) - new Date(first)) / 86400000 > 62, map = new Map();
    // Days and months without a collection stay visible as gaps.
    for (let d = new Date(first), n = 0; dayKey(d) <= last && n < 4000; d.setUTCDate(d.getUTCDate() + 1), n++) { const k = monthly ? dayKey(d).slice(0, 7) : dayKey(d); if (!map.has(k)) map.set(k, { key: k, value: 0, count: 0 }); }
    for (const d of daily) { const k = monthly ? d.day.slice(0, 7) : d.day, p = map.get(k) || { key: k, value: 0, count: 0 }; p.value += d[metric] || 0; p.count += d.count || 0; map.set(k, p); }
    return [...map.values()].slice(-62).map(p => ({ ...p, label: monthly ? new Date(`${p.key}-01T00:00:00`).toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }) : `${p.key.slice(8)}/${p.key.slice(5, 7)}` }));
  }, [daily, metric]);
  if (!points.length) return <T muted>No collection in this period.</T>;
  const max = Math.max(1, ...points.map(p => p.value)), every = Math.ceil(points.length / 12);
  return <Box role="img" aria-label="Collection over time">
    <T size={12} muted sx={{ mb: 0.5 }}>Highest: {compact(max)}</T>
    <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: '2px', height: 170, borderBottom: '1px solid #cbd5e1', backgroundImage: 'linear-gradient(#eef2f7 1px, transparent 1px)', backgroundSize: '100% 25%' }}>
      {points.map(p => <Tooltip key={p.key} arrow title={<Box>{p.label}<div>{SERIES[metric][0]}: {inr(p.value)}</div><div>{fmt(p.count)} {metric === 'netamount' ? 'receipts' : 'entries'}</div></Box>}><Box sx={{ flex: 1, maxWidth: 46, height: '100%', display: 'flex', alignItems: 'flex-end', '&:hover > div': { opacity: 0.75 } }}><Box sx={{ width: '100%', height: `${Math.max(p.value > 0 ? 1.5 : 0, (p.value / max) * 100)}%`, bgcolor: SERIES[metric][1], borderRadius: '4px 4px 0 0' }} /></Box></Tooltip>)}
    </Box>
    <Box sx={{ display: 'flex', gap: '2px', mt: 0.5 }}>{points.map((p, i) => <Box key={p.key} sx={{ flex: 1, maxWidth: 46, minWidth: 0, textAlign: 'center' }}>{i % every === 0 && <T size={11} muted sx={{ whiteSpace: 'nowrap', overflow: 'visible' }}>{p.label}</T>}</Box>)}</Box>
  </Box>;
});
export function GroupPanel({ groups, metrics, onPick: pick, noPick = [], title = 'Breakdown' }) {
  const fields = Object.keys(groups), [field, setField] = useState(fields[0]), [view, setView] = useState('chart'), now = groups[field] ? field : fields[0], rows = groups[now] || [], onPick = noPick.includes(now) ? undefined : pick;
  const cols = metrics.includes('notinledger') ? ['students', 'count', ...metrics, 'pending'] : metrics.length === 1 && metrics[0] !== 'paid' && metrics[0] !== 'balance' ? ['count', metrics[0]] : ['count', 'amount', 'paid', 'concession', 'balance'];
  return <Card elevation={0} sx={panel}>
    <Stack direction="row" alignItems="center" gap={1.5} flexWrap="wrap" sx={{ mb: 2 }}><T bold size={17} sx={{ mr: 'auto' }}>{title}</T><Legend metrics={metrics} />
      <ToggleButtonGroup size="small" exclusive value={view} onChange={(_, v) => v && setView(v)}><ToggleButton value="chart" aria-label="Show as chart"><BarChart fontSize="small" /></ToggleButton><ToggleButton value="table" aria-label="Show as table"><TableRows fontSize="small" /></ToggleButton></ToggleButtonGroup></Stack>
    <Stack direction="row" gap={0.75} flexWrap="wrap" sx={{ mb: 2 }}>{fields.map(f => <Chip key={f} label={f === 'programcode' ? 'Program' : labelOf(f)} onClick={() => setField(f)} color={f === now ? 'primary' : 'default'} variant={f === now ? 'filled' : 'outlined'} sx={{ fontWeight: 600 }} />)}</Stack>
    {view === 'chart' ? <Bars key={now} rows={rows} metrics={metrics} onPick={onPick ? r => onPick(now, r) : undefined} />
      : <Box sx={{ overflow: 'auto', maxHeight: 440 }}><Table size="small" stickyHeader><TableHead><TableRow><TableCell>{now === 'programcode' ? 'Program' : labelOf(now)}</TableCell>{cols.map(c => <TableCell key={c} align="right">{labelOf(c)}</TableCell>)}</TableRow></TableHead>
        <TableBody>{rows.map(r => <TableRow key={r.key} hover><TableCell>{r.label}</TableCell>{cols.map(c => <TableCell key={c} align="right">{['count', 'students'].includes(c) ? fmt(r[c]) : inr(r[c])}</TableCell>)}</TableRow>)}</TableBody></Table></Box>}
    {onPick && view === 'chart' && rows.length > 0 && <T muted size={12.5} sx={{ mt: 1.5 }}>Click a bar to see only that one.</T>}
  </Card>;
}

/* ---------- list ---------- */
const Bar = () => <GridToolbarContainer sx={{ p: 1.25, gap: 1, ...inputScope }}><GridToolbarQuickFilter debounceMs={250} placeholder="Search this list" sx={{ mr: 'auto', width: { xs: '100%', sm: 280 } }} /><GridToolbarColumnsButton /></GridToolbarContainer>;
const slots = { toolbar: Bar }, sizes = [25, 50, 100], startPage = { pagination: { paginationModel: { pageSize: 25 } } };
const COLOR = v => (v === 'In ledger' ? '#1d4ed8' : v === 'Not in ledger' ? '#c2410c' : /^(active|paid|success|approved)/i.test(v) ? '#15803d' : /cancel|reject|fail|inactive/i.test(v) ? '#b91c1c' : /added|pending/i.test(v) ? '#b45309' : '#475569');
export const cols = (columns, money = MONEY) => columns.map(([field, headerName]) => {
  const num = money.includes(field), n = ['count', 'days', 'receipts', 'students'].includes(field), date = DATES.includes(field), wide = ['student', 'program', 'programname', 'feeitem', 'feeeitem', 'transactiondescription', 'institution', 'label'].includes(field);
  return { field, headerName, minWidth: num ? 120 : wide ? 185 : 115, flex: wide ? 1.4 : 1, ...(num || n ? { type: 'number', align: 'right', headerAlign: 'right' } : {}), ...(num ? { valueFormatter: ({ value }) => inr(value) } : {}), ...(date ? { valueFormatter: ({ value }) => showDay(value) || value || '' } : {}),
    ...(['status', 'receiptstatus', 'source'].includes(field) ? { renderCell: ({ value }) => (value ? <Chip size="small" label={value} sx={{ bgcolor: alpha(COLOR(value), 0.1), color: COLOR(value), fontWeight: 700 }} /> : '') } : {}) };
});
export const List = memo(function List({ rows, columns, height = 560, idOf, ...p }) {
  return <Box sx={{ height, width: '100%', '& .MuiDataGrid-root': { border: 0, borderRadius: '14px' }, '& .MuiDataGrid-columnHeaders': { bgcolor: '#f8fafc', fontWeight: 700 }, '& .MuiDataGrid-row:hover': { bgcolor: '#f0fdfa' } }}>
    <DataGrid rows={rows} columns={columns} getRowId={idOf || (r => r._id)} density="compact" slots={slots} pageSizeOptions={sizes} initialState={startPage} disableRowSelectionOnClick {...p} /></Box>;
});
export const Cut = ({ data }) => (data?.truncated ? <Alert severity="warning" sx={{ borderRadius: '14px' }}>The totals and charts cover everything. The list, Excel and print show only the first {fmt(data.limit)} rows. Add a filter to see the rest.</Alert> : null);

/* ---------- output ---------- */
export function PrintPreview({ html, onClose }) {
  const [rows, setRows] = useState(true), frame = useRef(null);
  const doc = html && printHtml({ ...html, sections: rows ? html.sections : html.sections.filter(s => !s.detail) }), many = html?.sections.some(s => s.detail && s.rows.length > PRINT_ROWS);
  return <Dialog open={!!html} onClose={onClose} maxWidth="lg" fullWidth PaperProps={paper}>
      <DialogTitle component="div" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}><T bold size={19} sx={{ flex: 1 }}>Print preview</T>{html?.sections.some(s => !s.detail) && <FormControlLabel control={<Switch checked={rows} onChange={e => setRows(e.target.checked)} />} label="Include the full list" />}<IconButton aria-label="Close" onClick={onClose}><Close /></IconButton></DialogTitle>
      <DialogContent sx={{ bgcolor: '#e2e8f0', p: 2 }}>{doc && <Box component="iframe" ref={frame} title="Print preview" srcDoc={printColours(doc)} sx={{ width: '100%', height: '65vh', border: 0, borderRadius: '8px', bgcolor: '#fff', mt: 2 }} />}</DialogContent>
      <DialogActions sx={{ p: 2 }}><T muted size={13} sx={{ mr: 'auto' }}>{many && rows ? `The list prints its first ${fmt(PRINT_ROWS)} rows. ` : ''}To save a PDF, choose Save as PDF in the print window.</T><Button onClick={onClose}>Close</Button><Button variant="contained" startIcon={<Print />} onClick={() => { frame.current?.contentWindow?.focus(); frame.current?.contentWindow?.print(); }}>Print</Button></DialogActions>
    </Dialog>;
}
export function Output({ name, make, disabled }) {
  const [html, setHtml] = useState(null);
  return <>
    <Button variant="outlined" startIcon={<FileDownload />} disabled={disabled} onClick={() => saveExcel(name, make().sections)} sx={{ borderRadius: '10px' }}>Excel</Button>
    <Button variant="outlined" startIcon={<Print />} disabled={disabled} onClick={() => setHtml(make())} sx={{ borderRadius: '10px' }}>Print preview</Button>
    <PrintPreview html={html} onClose={() => setHtml(null)} />
  </>;
}
export function Popup({ open, onClose, title, subtitle, icon, color = '#4f46e5', actions, children, width = 'md' }) {
  return <Dialog open={open} onClose={onClose} maxWidth={width} fullWidth PaperProps={paper} sx={{ '& .MuiDialog-container': { pt: '65px', boxSizing: 'border-box' }, '& .MuiDialog-paper': { my: 2, maxHeight: 'calc(100% - 32px)' } }}>
    <DialogTitle component="div" sx={{ display: 'flex', alignItems: 'center', gap: 1.5, bgcolor: alpha(color, 0.06), borderBottom: '1px solid', borderColor: alpha(color, 0.15) }}>{icon && <Badge icon={icon} color={color} size={42} />}<Box sx={{ flex: 1, minWidth: 0 }}><T bold size={19}>{title}</T>{subtitle && <T muted size={13.5}>{subtitle}</T>}</Box><IconButton aria-label="Close" onClick={onClose}><Close /></IconButton></DialogTitle>
    <DialogContent sx={{ ...inputScope, pt: '20px !important' }}><FieldTheme>{children}</FieldTheme></DialogContent>
    {actions && <DialogActions sx={{ p: 2, borderTop: '1px solid #eef2f7' }}>{actions}</DialogActions>}
  </Dialog>;
}
