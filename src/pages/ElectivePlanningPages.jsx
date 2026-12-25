import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Autocomplete, Box, Button, Checkbox, Chip, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, LinearProgress, Snackbar, Stack, TextField, Tooltip, Typography } from '@mui/material';
import { Delete, Edit, FileDownload, FileUpload, Print, Refresh, Save, Visibility } from '@mui/icons-material';
import { DataGrid } from '@mui/x-data-grid';
import * as XLSX from 'xlsx';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip as ChartTooltip, XAxis, YAxis } from 'recharts';
import ep1 from '../api/ep1';
import global1 from './global1';
import MenuPageShell from './MenuPageShell';
import { printColours } from '../utils/colourSkin';

const BASE = '/api/v2/electives';
const EMPTY = [];
const rowId = row => row._id;
const EMPTY_VALUES = {};
const autoRowHeight = () => 'auto';
const estimateRowHeight = () => 90;
const STATUSES = ['OK', 'Deficient', 'Not configured'];
const TITLES = { requirements: 'Elective Requirements', offerings: 'Elective Master', availability: 'Elective Availability Check', capacity: 'Elective Seat Capacity Check' };
const LABELS = { academicyear: 'Academic year', regulation: 'Regulation', programs: 'Programs', programcode: 'Program code', semester: 'Semester', semesters: 'Semesters', elective: 'Elective', electivecode: 'Elective code', offeredby: 'Offered by', noofelectives: 'Number of electives', capacity: 'Capacity', status: 'Status', requiredCount: 'Required electives', availableCount: 'Available electives', shortfall: 'Elective shortfall', studentCount: 'Students', requiredSeats: 'Required seats', availableSeats: 'Available seats', allocatedSeats: 'Allocated seats', allocationShortfall: 'Seat shortfall' };
export const ELECTIVE_TEMPLATES = {
  requirements: { academicyear: '2026-27', regulation: 'R2026', programcode: 'P1', semester: '1', noofelectives: 2 },
  offerings: { academicyear: '2026-27', regulation: 'R2026', elective: 'Data Science', electivecode: 'EL101', offeredby: 'Computer Science', programcodes: 'P1;P2', semesters: '1;2', capacity: 60 }
};
export const isWholeCount = value => String(value).trim() !== '' && Number.isSafeInteger(Number(value)) && Number(value) >= 0;
export const safeExportValue = value => typeof value === 'string' && /^[\s]*[=+\-@]/.test(value) ? `'${value}` : value;
export const savedOutcome = result => result.savedCountKnown === false ? `At least ${result.saved ?? 0} saved; some outcomes unknown` : `${result.saved ?? 0} saved`;
export const flattenRows = rows => rows.map(row => Object.fromEntries(Object.entries(row).filter(([field]) => !['_id', '__v', 'offerings'].includes(field)).map(([field, value]) => [field, Array.isArray(value) ? value.map(item => typeof item === 'object' ? `${item.program || ''} (${item.programcode || ''})` : item).join('; ') : value && typeof value === 'object' ? JSON.stringify(value) : value])));
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
export function printElectives({ rows, institution, title, year }) {
  const frame = document.createElement('iframe');
  frame.title = 'Official electives print'; frame.style.cssText = 'position:fixed;width:0;height:0;border:0'; document.body.appendChild(frame);
  const flat = flattenRows(rows), fields = [...new Set(flat.flatMap(row => Object.keys(row)))];
  const logo = institution.logolink || institution.insdetails?.logolink;
  const logoMarkup = /^https?:\/\//i.test(logo || '') ? `<img alt="Institution logo" src="${escapeHtml(logo)}" style="max-width:90px;max-height:90px">` : '';
  const doc = frame.contentDocument;
  doc.open(); doc.write(printColours(`<!doctype html><html><head><title>${escapeHtml(title)}</title><style>@page{size:landscape;margin:12mm}body{font:11px Arial;color:#111}header{text-align:center;margin-bottom:16px}h1{font-size:22px}h2{font-size:16px}table{border-collapse:collapse;width:100%;table-layout:auto}th,td{border:1px solid #777;padding:5px;overflow-wrap:anywhere}thead{display:table-header-group}tr{break-inside:avoid}</style></head><body><header>${logoMarkup}<h1>${escapeHtml(institution.institutionname || global1.insname || 'Institution')}</h1>${['address', 'institutionaddress', 'city', 'state', 'pincode', 'phone', 'email', 'website'].filter(field => institution[field]).map(field => `<div>${escapeHtml(institution[field])}</div>`).join('')}<h2>${escapeHtml(title)}</h2><div>Academic year: ${escapeHtml(year)}</div></header><table><thead><tr>${fields.map(field => `<th>${escapeHtml(LABELS[field] || field)}</th>`).join('')}</tr></thead><tbody>${flat.map(row => `<tr>${fields.map(field => `<td>${escapeHtml(row[field] ?? '-')}</td>`).join('')}</tr>`).join('')}</tbody></table></body></html>`)); doc.close();
  const ready = async () => {
    await Promise.all(Array.from(doc.images).map(img => img.complete ? Promise.resolve() : new Promise(resolve => { img.onload = resolve; img.onerror = resolve; setTimeout(resolve, 4000); })));
    frame.contentWindow.onafterprint = () => frame.remove(); frame.contentWindow.focus(); frame.contentWindow.print();
  };
  void ready();
}
const auth = () => ({ headers: { Authorization: `Bearer ${global1.token || ''}` } });
const context = () => ({ colid: global1.colid, user: global1.user || global1.email });
const post = async (path, body, signal) => (await ep1.post(`${BASE}/${path}`, { ...context(), ...body }, { ...auth(), signal })).data;
const message = error => error.response?.data?.message || error.message || 'Request failed';
const writeWorkbook = (rows, name, institution) => {
  const book = XLSX.utils.book_new();
  const safeRows = items => items.map(row => Object.fromEntries(Object.entries(row).map(([field, value]) => [field, safeExportValue(Array.isArray(value) ? value.map(item => typeof item === 'object' ? `${item.program} (${item.programcode})` : item).join('; ') : value)])));
  if (institution) XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(safeRows([institution])), 'Institution');
  XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(safeRows(rows)), 'Electives');
  XLSX.writeFile(book, `${name}.xlsx`);
};
const Choice = memo(function Choice({ field, options = EMPTY, value, onChange, multiple = false, disabled = false }) {
  const program = field === 'programs';
  return <Autocomplete multiple={multiple} disableCloseOnSelect={multiple} disabled={disabled} options={options} value={value} getOptionLabel={item => program ? `${item.program} (${item.programcode})` : String(item)} isOptionEqualToValue={(a, b) => program ? a.programcode === b.programcode : a === b} onChange={(_, next) => onChange(field, next || (multiple ? [] : ''))} renderOption={(props, item, { selected }) => <li {...props} key={program ? item.programcode : item}>{multiple && <Checkbox checked={selected} size="small" />}{program ? `${item.program} (${item.programcode})` : String(item)}</li>} renderInput={params => <TextField {...params} label={LABELS[field] || field} />} />;
});
const Input = memo(function Input({ field, value, onChange, numeric, disabled }) {
  return <TextField label={LABELS[field]} value={value} disabled={disabled} type={numeric ? 'number' : 'text'} inputProps={numeric ? { min: 0, step: 1 } : undefined} onChange={event => onChange(field, event.target.value)} />;
});
const layout = { display: 'grid', gridTemplateColumns: { xs: 'minmax(0,1fr)', md: 'repeat(3,minmax(0,1fr))' }, gap: 2 };
const STATUS_COLORS = ['#21854a', '#ca3946', '#77818b'];
const Charts = memo(function Charts({ rows, mode, onStatus, onDetail }) {
  const availability = mode === 'availability';
  const statuses = useMemo(() => STATUSES.map(name => ({ name, value: rows.filter(row => row.status === name).length })), [rows]);
  const cohorts = useMemo(() => rows.map(row => ({ ...row, label: `${row.programcode} / ${row.semester} / ${row.regulation}`, demand: (availability ? row.requiredCount : row.requiredSeats) ?? 0, compatible: (availability ? row.availableCount : row.availableSeats) ?? 0, allocated: row.allocatedSeats ?? 0 })), [rows, availability]);
  const openCohort = data => onDetail(rows.find(row => row._id === (data.payload?._id || data._id)) || data.payload || data);
  return <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0,1fr)', lg: 'minmax(0,1fr) minmax(0,2fr)' }, gap: 2, fontFamily: 'Arial, sans-serif', fontSize: 12 }}>
    <Box sx={{ height: 300, minWidth: 0 }}><Typography variant="subtitle1">Cohort status</Typography><ResponsiveContainer width="100%" height={260}><PieChart><Pie isAnimationActive={false} data={statuses} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} onClick={data => onStatus(data.name)} style={{ cursor: 'pointer' }}>{statuses.map((item, index) => <Cell key={item.name} fill={STATUS_COLORS[index]} />)}</Pie><ChartTooltip /><Legend onClick={data => onStatus(data.value)} /></PieChart></ResponsiveContainer></Box>
    <Box sx={{ height: 340, minWidth: 0, overflowX: 'auto' }}><Typography variant="subtitle1">{availability ? 'Elective requirements and availability' : 'Seat demand and capacity'}</Typography><Box sx={{ height: 305, minWidth: Math.max(320, cohorts.length * 130) }}><ResponsiveContainer width="100%" height="100%"><BarChart data={cohorts} margin={{ top: 10, bottom: 10 }}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="label" angle={-25} textAnchor="end" height={80} interval={0} /><YAxis allowDecimals={false} /><ChartTooltip /><Legend verticalAlign="top" height={40} /><Bar isAnimationActive={false} name={availability ? 'Required electives' : 'Required seats'} dataKey="demand" fill="#ca3946" onClick={openCohort} cursor="pointer" /><Bar isAnimationActive={false} name={availability ? 'Available electives' : 'Compatible seats'} dataKey="compatible" fill="#207ba4" onClick={openCohort} cursor="pointer" />{!availability && <Bar isAnimationActive={false} name="Allocated seats" dataKey="allocated" fill="#21854a" onClick={openCohort} cursor="pointer" />}</BarChart></ResponsiveContainer></Box></Box>
  </Box>;
});
const OfferingTable = memo(function OfferingTable({ offerings = EMPTY }) {
  const rows = flattenRows(offerings), fields = ['elective', 'electivecode', 'offeredby', 'programs', 'semesters', 'capacity'];
  return <Box sx={{ overflowX: 'auto' }}><table style={{ borderCollapse: 'collapse', width: '100%' }}><thead><tr>{fields.map(field => <th style={{ textAlign: 'left', padding: 8, borderBottom: '1px solid #ccc' }} key={field}>{LABELS[field] || field}</th>)}</tr></thead><tbody>{rows.map((row, index) => <tr key={index}>{fields.map(field => <td style={{ padding: 8, borderBottom: '1px solid #ddd' }} key={field}>{String(row[field] ?? '-')}</td>)}</tr>)}</tbody></table>{!rows.length && <Typography>No compatible offerings</Typography>}</Box>;
});

const Editor = memo(function Editor({ mode, onSave, busy, editRow, editVersion }) {
  const blank = useCallback(() => ({ academicyear: '', regulation: '', programs: [], semesters: [], noofelectives: '', elective: '', electivecode: '', offeredby: '', capacity: '' }), []);
  const [draft, setDraft] = useState(blank), [options, setOptions] = useState({}), [error, setError] = useState('');
  const requirement = mode === 'requirements';
  useEffect(() => {
    if (!editRow) return;
    setDraft({ ...blank(), ...editRow, programs: editRow.programs || [{ program: editRow.program, programcode: editRow.programcode }], semesters: editRow.semesters || [editRow.semester] });
    setError('');
  }, [editRow, editVersion, blank]);
  useEffect(() => {
    const controller = new AbortController();
    ep1.get(`${BASE}/options`, { ...auth(), params: { ...context(), academicyear: draft.academicyear || undefined }, signal: controller.signal }).then(result => { if (!controller.signal.aborted) setOptions(result.data); }).catch(e => { if (!controller.signal.aborted) setError(message(e)); });
    return () => controller.abort();
  }, [draft.academicyear]);
  const change = useCallback((field, value) => setDraft(previous => ({ ...previous, [field]: requirement && previous._id && ['programs', 'semesters'].includes(field) ? value.slice(-1) : value, ...(field === 'academicyear' ? { regulation: '', programs: [], semesters: [] } : {}) })), [requirement]);
  const reset = () => { setDraft(blank()); setError(''); };
  const save = async () => {
    const countField = requirement ? 'noofelectives' : 'capacity';
    if (!draft.academicyear || !draft.regulation || !draft.programs.length || !draft.semesters.length || (!requirement && ['elective', 'electivecode', 'offeredby'].some(field => !draft[field].trim()))) return setError('Complete all required fields');
    if (!isWholeCount(draft[countField]) || Number(draft[countField]) > (requirement ? 1000 : 10000000)) return setError(`${LABELS[countField]} must be a whole number from 0 to ${requirement ? 1000 : 10000000}`);
    if (requirement && draft._id && (draft.programs.length !== 1 || draft.semesters.length !== 1)) return setError('Edit one requirement at a time');
    const body = { academicyear: draft.academicyear, regulation: draft.regulation, programs: draft.programs, semesters: draft.semesters, [countField]: Number(draft[countField]), ...(draft._id ? { _id: draft._id } : {}) };
    if (!requirement) ['elective', 'electivecode', 'offeredby'].forEach(field => { body[field] = draft[field].trim(); });
    if (await onSave(body)) reset();
  };
  return <Stack component="section" aria-label="Record editor" spacing={2}>
    <Typography variant="h6" sx={{ fontSize: '20px !important', whiteSpace: 'normal' }}>{draft._id ? 'Edit record' : 'New record'}</Typography>
    {error && <Alert severity="error">{error}</Alert>}
    <Box sx={layout}>
      <Choice field="academicyear" options={options.academicyears} value={draft.academicyear || null} onChange={change} disabled={busy} />
      <Choice field="regulation" options={options.regulations} value={draft.regulation || null} onChange={change} disabled={busy} />
      <Choice field="programs" options={options.programs} value={draft.programs} onChange={change} multiple disabled={busy} />
      <TextField label="Program codes" value={draft.programs.map(row => row.programcode).join(', ')} InputProps={{ readOnly: true }} />
      <Choice field="semesters" options={options.semesters} value={draft.semesters} onChange={change} multiple disabled={busy} />
      {!requirement && ['elective', 'electivecode', 'offeredby'].map(field => <Input key={field} field={field} value={draft[field]} onChange={change} disabled={busy} />)}
      <Input field={requirement ? 'noofelectives' : 'capacity'} value={draft[requirement ? 'noofelectives' : 'capacity']} onChange={change} numeric disabled={busy} />
    </Box>
    <Stack direction="row" gap={1}><Button startIcon={<Save />} variant="contained" onClick={save} disabled={busy}>{draft._id ? 'Update' : 'Save'}</Button><Button startIcon={<Refresh />} onClick={reset} disabled={busy}>Reset</Button>{requirement && <Chip label={`${draft.programs.length * draft.semesters.length} combinations`} />}</Stack>
  </Stack>;
});

const Filters = memo(function Filters({ onLoad, busy, values: providedValues, loadedYear }) {
  const [year, setYear] = useState(''), [filters, setFilters] = useState({}), [options, setOptions] = useState({}), [error, setError] = useState('');
  const values = year === loadedYear ? providedValues : EMPTY_VALUES;
  useEffect(() => {
    const controller = new AbortController();
    ep1.get(`${BASE}/options`, { ...auth(), params: { ...context(), academicyear: year || undefined }, signal: controller.signal }).then(result => { if (!controller.signal.aborted) setOptions(result.data); }).catch(e => { if (!controller.signal.aborted) setError(message(e)); });
    return () => controller.abort();
  }, [year]);
  const change = useCallback((field, value) => { if (field === 'academicyear') { setYear(value); setFilters({}); setOptions(previous => ({ academicyears: previous.academicyears })); setError(''); } else setFilters(previous => ({ ...previous, [field]: value })); }, []);
  const fields = useMemo(() => [...new Set(['regulation', 'semester', 'status', ...Object.keys(values || {})])].filter(field => !['academicyear', 'program', 'programcode', 'programs'].includes(field) && Array.isArray(values?.[field] || ({ regulation: options.regulations, semester: options.semesters, status: STATUSES })[field])), [values, options]);
  return <Stack spacing={2}>{error && <Alert severity="error">{error}</Alert>}<Box sx={layout}>
    <Choice field="academicyear" options={options.academicyears} value={year || null} onChange={change} disabled={busy} />
    <Choice field="programs" options={options.programs} value={filters.programs || EMPTY} multiple onChange={change} disabled={busy} />
    <TextField label="Program codes" value={(filters.programs || EMPTY).map(row => row.programcode).join(', ')} InputProps={{ readOnly: true }} />
    {fields.map(field => <Choice key={field} field={field} options={values?.[field] || ({ programcode: (options.programs || []).map(p => p.programcode), regulation: options.regulations, semester: options.semesters, status: STATUSES })[field]} value={filters[field] || EMPTY} multiple onChange={change} disabled={busy} />)}
  </Box><Box><Button variant="contained" disabled={busy || !year} onClick={() => onLoad({ academicyear: year, filters: Object.entries(filters).filter(([, value]) => value.length).map(([field, value]) => field === 'programs' ? { field: 'programcode', value: value.map(row => row.programcode) } : { field, value }) })}>Load</Button></Box></Stack>;
});

const Results = memo(function Results({ rows, mode, selected, onSelect, onEdit, onDelete, onDetail }) {
  const master = ['requirements', 'offerings'].includes(mode);
  const fields = master ? (mode === 'requirements' ? ['academicyear', 'regulation', 'program', 'programcode', 'semester', 'noofelectives'] : ['academicyear', 'regulation', 'elective', 'electivecode', 'offeredby', 'programs', 'semesters', 'capacity']) : ['academicyear', 'program', 'programcode', 'regulation', 'semester', 'requiredCount', 'availableCount', 'shortfall', 'studentCount', 'requiredSeats', 'availableSeats', 'allocatedSeats', 'allocationShortfall', 'status'];
  const columns = useMemo(() => [
    { field: 'actions', headerName: 'Actions', width: master ? 110 : 80, sortable: false, renderCell: ({ row }) => master ? <><Tooltip title="Edit"><IconButton aria-label={`Edit ${row._id}`} onClick={() => onEdit(row)}><Edit /></IconButton></Tooltip><Tooltip title="Delete"><IconButton aria-label={`Delete ${row._id}`} onClick={() => onDelete([row._id])}><Delete /></IconButton></Tooltip></> : <Tooltip title="Details"><IconButton aria-label="Details" onClick={() => onDetail(row)}><Visibility /></IconButton></Tooltip> },
    ...fields.map(field => ({ field, headerName: LABELS[field] || field, width: 155, valueGetter: ({ row }) => Array.isArray(row[field]) ? row[field].map(value => typeof value === 'object' ? `${value.program} (${value.programcode})` : value).join('; ') : row[field] ?? '-' }))
  // Mode fixes the column set; draft edits never reach this component.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [mode, master, onEdit, onDelete, onDetail]);
  return <Box sx={{ height: 520, width: '100%', minWidth: 0 }}><DataGrid rows={rows} columns={columns} getRowId={rowId} getRowHeight={autoRowHeight} getEstimatedRowHeight={estimateRowHeight} sx={{ '& .MuiDataGrid-cell': { whiteSpace: 'normal', overflowWrap: 'anywhere', py: 1.5, alignItems: 'center' }, '& .MuiDataGrid-cellContent': { whiteSpace: 'normal', overflowWrap: 'anywhere', textOverflow: 'clip', lineHeight: 1.5 } }} checkboxSelection={master} disableRowSelectionOnClick rowSelectionModel={selected} onRowSelectionModelChange={onSelect} pageSizeOptions={[25, 50, 100]} initialState={{ pagination: { paginationModel: { pageSize: 25 } } }} /></Box>;
});

const Upload = memo(function Upload({ mode, onSubmit, busy }) {
  const [rows, setRows] = useState([]), [result, setResult] = useState(null), [error, setError] = useState('');
  const read = async event => {
    const file = event.target.files?.[0]; event.target.value = ''; if (!file) return;
    try {
      const book = XLSX.read(await file.arrayBuffer(), { type: 'array' });
      const sheet = book.Sheets[book.SheetNames[0]];
      const headers = XLSX.utils.sheet_to_json(sheet, { header: 1 })[0] || [];
      if (Object.keys(ELECTIVE_TEMPLATES[mode]).some(field => !headers.includes(field))) throw new Error('Upload columns must match the template');
      setRows(XLSX.utils.sheet_to_json(sheet, { defval: '' })); setResult(null); setError('');
    } catch (e) { setError(message(e)); }
  };
  const submit = async () => {
    const response = await onSubmit(rows); if (!response) return;
    setResult(response);
    const failed = new Set((response.errors || []).map(item => Number(item.row)));
    setRows(rows.filter((_, index) => failed.has(index + 2)));
  };
  return <Stack spacing={1}>
    <Stack direction="row" gap={1} flexWrap="wrap"><Button startIcon={<FileDownload />} onClick={() => writeWorkbook([ELECTIVE_TEMPLATES[mode]], `${mode}-template`)}>Template</Button><Button component="label" startIcon={<FileUpload />} disabled={busy}>Excel upload<input aria-label="Excel upload" type="file" accept=".xlsx,.xls,.csv" hidden onChange={read} /></Button><Button onClick={submit} disabled={busy || !rows.length}>Import {rows.length || ''}</Button>{!!rows.length && <Button startIcon={<FileDownload />} onClick={() => writeWorkbook(rows, `${mode}-pending`)}>Export pending rows</Button>}</Stack>
    {error && <Alert severity="error">{error}</Alert>}{result && <Alert severity={result.errors?.length ? 'warning' : 'success'}>{savedOutcome(result)}{(result.errors || []).map((item, index) => <div key={index}>Row {item.row}: {item.message}{item.partial ? ` (partial write: ${item.saved == null ? 'saved count unknown' : `${item.saved} saved`})` : ''}</div>)}</Alert>}
    {!!rows.length && <Box sx={{ maxHeight: 240, overflow: 'auto' }}><table><thead><tr>{Object.keys(ELECTIVE_TEMPLATES[mode]).map(field => <th key={field}>{field}</th>)}</tr></thead><tbody>{rows.map((row, index) => <tr key={index}>{Object.keys(ELECTIVE_TEMPLATES[mode]).map(field => <td key={field}><TextField size="small" inputProps={{ 'aria-label': `Upload row ${index + 2} ${field}` }} value={row[field] ?? ''} onChange={event => { const value = event.target.value; setRows(previous => previous.map((item, i) => i === index ? { ...item, [field]: value } : item)); }} /></td>)}</tr>)}</tbody></table></Box>}
  </Stack>;
});

export default function ElectivePlanningPage({ mode = 'requirements' }) {
  const master = ['requirements', 'offerings'].includes(mode);
  const [rows, setRows] = useState([]), [values, setValues] = useState({}), [summary, setSummary] = useState({}), [institution, setInstitution] = useState({}), [busy, setBusy] = useState(false), [notice, setNotice] = useState(''), [severity, setSeverity] = useState('success'), [selected, setSelected] = useState([]), [deleting, setDeleting] = useState([]), [editRow, setEditRow] = useState(null), [editVersion, setEditVersion] = useState(0), [detail, setDetail] = useState(null), [status, setStatus] = useState('');
  const request = useRef(null), controller = useRef(null);
  const [loadedYear, setLoadedYear] = useState('');
  useEffect(() => () => controller.current?.abort(), []);
  const load = useCallback(async body => {
    controller.current?.abort(); const next = new AbortController(); controller.current = next;
    request.current = body; setBusy(true); setNotice('');
    try { const data = await post(master ? `${mode}/list` : `reports/${mode}`, body, next.signal); if (!next.signal.aborted) { setLoadedYear(body.academicyear); setRows(data.rows || []); setValues(data.values || {}); setSummary(data.summary || {}); setInstitution(data.institution || {}); setSelected([]); setStatus(''); } }
    catch (e) { if (!next.signal.aborted) { setSeverity('error'); setNotice(message(e)); } }
    finally { if (!next.signal.aborted) setBusy(false); }
  }, [master, mode]);
  const mutate = useCallback(async (action, body) => {
    setBusy(true); setNotice('');
    try { const data = await post(`${mode}/${action}`, body); if (request.current) await load(request.current); setSeverity(data.errors?.length || data.savedCountKnown === false ? 'warning' : 'success'); setNotice(action === 'bulk' ? `${savedOutcome(data)}; ${data.errors?.length || 0} row errors` : action === 'delete' ? 'Records deleted' : 'Changes saved'); return data; }
    catch (e) { setSeverity('error'); setNotice(message(e)); return null; } finally { setBusy(false); }
  }, [mode, load]);
  const save = useCallback(async body => !!(await mutate('save', body)), [mutate]);
  const upload = useCallback(body => mutate('bulk', { rows: body }), [mutate]);
  const edit = useCallback(row => { setEditRow(row); setEditVersion(value => value + 1); }, []);
  const visible = useMemo(() => status ? rows.filter(row => row.status === status) : rows, [rows, status]);
  const counts = useMemo(() => Object.fromEntries(STATUSES.map(item => [item, rows.filter(row => row.status === item).length])), [rows]);
  const print = () => printElectives({ rows: visible, institution, title: TITLES[mode], year: request.current?.academicyear });
  return <MenuPageShell title={TITLES[mode]}><Box sx={{ p: { xs: 1, md: 3 }, minWidth: 0 }}>
    <Stack spacing={3}>
      <Typography component="h1" sx={{ fontSize: '24px !important', whiteSpace: 'normal', overflowWrap: 'anywhere' }}>{TITLES[mode]}</Typography>
      <Box className="elective-no-print"><Filters onLoad={load} busy={busy} values={values} loadedYear={loadedYear} /></Box>
      {busy && <LinearProgress />}
      {master && <Box className="elective-no-print"><Editor mode={mode} onSave={save} busy={busy} editRow={editRow} editVersion={editVersion} /></Box>}
      {master && <Box className="elective-no-print"><Upload mode={mode} onSubmit={upload} busy={busy} /></Box>}
      {!master && <Stack className="elective-no-print" direction="row" gap={2} flexWrap="wrap">{STATUSES.map(item => <Button key={item} variant={status === item ? 'contained' : 'outlined'} color={item === 'OK' ? 'success' : item === 'Deficient' ? 'error' : 'inherit'} onClick={() => setStatus(previous => previous === item ? '' : item)} sx={{ display: 'block', minWidth: 150, textAlign: 'left' }}><Typography variant="subtitle2">{item}</Typography><Typography variant="h5">{counts[item]}</Typography><Box sx={{ height: 5, bgcolor: 'action.hover', mt: 1 }}><Box sx={{ height: '100%', bgcolor: 'currentColor', width: `${rows.length ? counts[item] / rows.length * 100 : 0}%` }} /></Box></Button>)}</Stack>}
      {!master && <Stack direction="row" gap={2} flexWrap="wrap">{(mode === 'availability' ? ['requiredCount', 'availableCount', 'shortfall'] : ['studentCount', 'requiredSeats', 'availableSeats', 'allocatedSeats', 'allocationShortfall', 'fullYearAllocationShortfall']).map(field => <Button key={field} onClick={() => setDetail({ metric: LABELS[field] || 'Full-year seat shortfall', value: summary[field] ?? '-', cohorts: rows })} sx={{ display: 'block', textAlign: 'left' }}><Typography variant="caption">{LABELS[field] || 'Full-year seat shortfall'}</Typography><Typography variant="h6">{summary[field] ?? '-'}</Typography></Button>)}</Stack>}
      {!master && !!rows.length && <Charts rows={visible} mode={mode} onStatus={setStatus} onDetail={setDetail} />}
      {!master && mode === 'capacity' && <Alert severity="info">Shared-seat capacity is advisory. Compatible capacity may be shared across programs and semesters; allocated seats reflect the full-year allocation.</Alert>}
      <Stack className="elective-no-print" direction="row" gap={1}><Button startIcon={<FileDownload />} disabled={!visible.length} onClick={() => writeWorkbook(flattenRows(visible), mode, institution)}>Export</Button><Button startIcon={<Print />} disabled={!visible.length} onClick={print}>Print</Button>{master && <Button startIcon={<Delete />} color="error" disabled={!selected.length || busy} onClick={() => setDeleting(selected)}>Delete selected ({selected.length})</Button>}{status && <Button onClick={() => setStatus('')}>All statuses</Button>}</Stack>
      <Box className="elective-no-print"><Results rows={visible} mode={mode} selected={selected} onSelect={setSelected} onEdit={edit} onDelete={setDeleting} onDetail={setDetail} /></Box>
    </Stack>
    <Dialog open={!!deleting.length} onClose={() => setDeleting([])}><DialogTitle sx={{ fontSize: '20px !important', whiteSpace: 'normal' }}>Delete {deleting.length} record(s)?</DialogTitle><DialogActions><Button disabled={busy} onClick={() => setDeleting([])}>Cancel</Button><Button color="error" disabled={busy} onClick={async () => { if (await mutate('delete', { ids: deleting })) { setDeleting([]); setSelected([]); } }}>Delete</Button></DialogActions></Dialog>
    <Dialog open={!!detail} onClose={() => setDetail(null)} fullWidth maxWidth="lg"><DialogTitle sx={{ fontSize: '20px !important', whiteSpace: 'normal' }}>Cohort details</DialogTitle><DialogContent><Stack spacing={1}>{detail && Object.entries(detail).filter(([field, value]) => field !== '_id' && typeof value !== 'object').map(([field, value]) => <Typography key={field} sx={{ overflowWrap: 'anywhere' }}><strong>{LABELS[field] || field}: </strong>{String(value ?? 'Not configured')}</Typography>)}{detail?.cohorts ? <Results rows={detail.cohorts} mode={mode} selected={EMPTY} onSelect={setSelected} onEdit={edit} onDelete={setDeleting} onDetail={setDetail} /> : <OfferingTable offerings={detail?.offerings || EMPTY} />}</Stack></DialogContent><DialogActions><Button onClick={() => setDetail(null)}>Close</Button></DialogActions></Dialog>
    <Snackbar open={!!notice} autoHideDuration={6500} onClose={() => setNotice('')} anchorOrigin={{ vertical: 'top', horizontal: 'center' }} sx={{ top: '50% !important', transform: 'translate(-50%, -50%) !important', left: '50% !important', right: 'auto !important', maxWidth: 'calc(100vw - 32px)' }}><Alert variant="filled" severity={severity} onClose={() => setNotice('')}>{notice}</Alert></Snackbar>
  </Box></MenuPageShell>;
}

export const ElectiveRequirementsPage = () => <ElectivePlanningPage mode="requirements" />;
export const ElectiveMasterPage = () => <ElectivePlanningPage mode="offerings" />;
export const ElectiveAvailabilityCheckPage = () => <ElectivePlanningPage mode="availability" />;
export const ElectiveSeatCapacityCheckPage = () => <ElectivePlanningPage mode="capacity" />;
