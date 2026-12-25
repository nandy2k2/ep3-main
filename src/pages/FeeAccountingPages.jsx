import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Autocomplete, Box, Button, Checkbox, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, IconButton, LinearProgress, Snackbar, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Tooltip, Typography } from '@mui/material';
import { DataGrid, GridToolbar } from '@mui/x-data-grid';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import SaveIcon from '@mui/icons-material/Save';
import RefreshIcon from '@mui/icons-material/Refresh';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import DownloadIcon from '@mui/icons-material/Download';
import PrintIcon from '@mui/icons-material/Print';
import VisibilityIcon from '@mui/icons-material/Visibility';
import * as XLSX from 'xlsx';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip as ChartTooltip, XAxis, YAxis } from 'recharts';
import ep1 from '../api/ep1';
import global1 from './global1';
import MenuPageShell from './MenuPageShell';
import { formatTime12Hour } from '../utils/formatTime12Hour';
import { printColours } from '../utils/colourSkin';

const base = '/api/v2/fee-accounting';
const titles = { mapping: 'Fee accounting mapping', posting: 'Fee accounting posting', reconciliation: 'Fee accounting reconciliation', log: 'Fee accounting log' };
const labels = { academicyear: 'Academic year', regno: 'Registration number', feeitem: 'Fee item', feecategory: 'Fee category', receivableAccount: 'Receivable account', incomeAccount: 'Income account', collectionAccount: 'Collection account', concessionAccount: 'Concession account', refundAccount: 'Refund account', costcenter: 'Cost center', programcode: 'Program code', semester: 'Semester', institution: 'Institution', student: 'Student', ledgerid: 'Ledger ID', pendingLines: 'Pending journal lines', mappingEnabled: 'Mapping enabled', count: 'Ledger count', errors: 'Errors', debitTotal: 'Total debit', creditTotal: 'Total credit', updatedAt: 'Updated at' };
const friendly = field => labels[field] || field.replace(/([A-Z])/g, ' $1').replace(/^./, value => value.toUpperCase());
const dialogTitleStyle = { fontSize: '20px !important', lineHeight: 1.4, whiteSpace: 'normal', overflowWrap: 'anywhere' };
const apiFilters = filters => {
  if (!filters || Array.isArray(filters) || typeof filters !== 'object') throw new Error('Invalid filter scope. Load a fresh preview.');
  return Object.entries(filters).map(([field, value]) => ({ field, value }));
};
const accountFields = ['receivableAccount', 'incomeAccount', 'collectionAccount', 'concessionAccount'];
const emptyMapping = { feecategory: '', feeitem: '', receivableAccount: '', incomeAccount: '', collectionAccount: '', concessionAccount: '', refundAccount: '', costcenter: '', enabled: false };
const numberFields = ['amount', 'paid', 'concession', 'balance', 'postedReceivable', 'expectedReceivable', 'difference', 'debitTotal', 'creditTotal'];
const money = value => Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const errorMessage = error => error.response?.data?.message || error.message || 'Request failed';
const display = value => value == null ? '' : typeof value === 'object' ? JSON.stringify(value) : String(value);
const formatted = (field, value) => /^(updatedAt|createdAt|activitydate|resolvedAt)$/.test(field) ? formatTime12Hour(value) : display(value);
const rowHeight = () => 'auto';
const optionsFor = (options, field) => {
  const values = Array.isArray(options.values?.[field]) ? options.values[field] : Array.isArray(options[field]) ? options[field] : [];
  return [...new Set(values.map(value => typeof value === 'string' ? value : value?.[field] || value?.name || '').filter(Boolean))];
};

const Filters = memo(function Filters({ options, busy, onLoad, mode }) {
  const [draft, setDraft] = useState({ academicyear: '', regno: '', feeitem: '', feecategory: '', student: '', programcode: '', semester: '', institution: '' });
  return <Box component="form" onSubmit={event => { event.preventDefault(); onLoad(Object.fromEntries(Object.entries(draft).filter(([, value]) => value.trim()))); }}>
    <Stack direction="row" useFlexGap flexWrap="wrap" spacing={2} sx={{ my: 2 }}>
      {Object.keys(draft).map(field => <Autocomplete key={field} freeSolo options={optionsFor(options, field)} inputValue={draft[field]} onInputChange={(_, value, reason) => { if (reason !== 'reset') setDraft(previous => ({ ...previous, [field]: value })); }} onChange={(_, value) => setDraft(previous => ({ ...previous, [field]: value || '' }))} sx={{ width: 220 }} renderInput={params => <TextField {...params} size="small" label={labels[field]} />} />)}
      <Button type="submit" disabled={busy} startIcon={<RefreshIcon />}>{mode === 'posting' ? 'Preview' : 'Load'}</Button>
    </Stack>
  </Box>;
});

const MappingEditor = memo(function MappingEditor({ record, options, busy, onSave, onReset }) {
  const [draft, setDraft] = useState(record);
  const [activation, setActivation] = useState(null);
  useEffect(() => setDraft(record), [record]);
  const accounts = useMemo(() => [...new Set((options.accounts || []).map(row => typeof row === 'string' ? row : row.account).filter(Boolean))], [options]);
  return <Box component="form" onSubmit={event => { event.preventDefault(); if (draft.enabled) setActivation({ ...draft }); else onSave(draft); }} sx={{ py: 2 }}>
    <Typography variant="h6">{record._id || record.id ? 'Edit mapping' : 'New mapping'}</Typography>
    <Stack direction="row" useFlexGap flexWrap="wrap" spacing={2} sx={{ my: 2 }}>
      {['feecategory', 'feeitem', ...accountFields, 'refundAccount', 'costcenter'].map(field => <Autocomplete key={field} freeSolo={!accountFields.includes(field) && field !== 'refundAccount'} options={field === 'costcenter' ? (options.costcenters || []).map(row => typeof row === 'string' ? row : row.costcenter || row.name || '').filter(Boolean) : accountFields.includes(field) || field === 'refundAccount' ? accounts : optionsFor(options, field)} value={draft[field] || null} inputValue={draft[field] || ''} onChange={(_, value) => setDraft(previous => ({ ...previous, [field]: value || '' }))} onInputChange={(_, value, reason) => { if (reason !== 'reset') setDraft(previous => ({ ...previous, [field]: value })); }} sx={{ width: 240 }} renderInput={params => <TextField {...params} label={field === 'feeitem' || field === 'feecategory' ? `${labels[field]} (all)` : field === 'refundAccount' ? 'Refund account (required for refunds)' : field === 'costcenter' ? 'Cost center (optional)' : labels[field]} size="small" required={accountFields.includes(field)} />} />)}
    </Stack>
    <Stack direction="row" spacing={2} alignItems="center"><FormControlLabel control={<Checkbox checked={draft.enabled} onChange={event => setDraft(previous => ({ ...previous, enabled: event.target.checked }))} />} label="Enabled" /><Button type="submit" startIcon={<SaveIcon />} disabled={busy}>Save</Button><Button disabled={busy} onClick={() => { setDraft({ ...emptyMapping }); onReset(); }}>Reset</Button></Stack>
    <Dialog open={Boolean(activation)} onClose={() => setActivation(null)}><DialogTitle sx={dialogTitleStyle}>Enable automatic posting (includes existing matching ledger balances)</DialogTitle><DialogContent><Alert severity="warning">Review mappings and existing manual journals before enabling. Manual journals are not automatically matched; historical balances may be double accounted.</Alert></DialogContent><DialogActions><Button onClick={() => setActivation(null)}>Cancel</Button><Button onClick={() => { onSave(activation); setActivation(null); }}>Enable and save</Button></DialogActions></Dialog>
  </Box>;
});

const Results = memo(function Results({ rows, columns, busy, mapping, selection, onSelection }) {
  return <Box sx={{ height: 520, width: '100%', minWidth: 0 }}><DataGrid rows={rows} columns={columns} getRowHeight={rowHeight} sx={{ '& .MuiDataGrid-cell': { whiteSpace: 'normal', overflowWrap: 'anywhere', py: 1, lineHeight: 1.4 } }} loading={busy} checkboxSelection={mapping} disableRowSelectionOnClick rowSelectionModel={selection} onRowSelectionModelChange={onSelection} pageSizeOptions={[25, 50, 100]} initialState={{ pagination: { paginationModel: { pageSize: 25 } } }} slots={{ toolbar: GridToolbar }} slotProps={{ toolbar: { showQuickFilter: true } }} /></Box>;
});

export default function FeeAccountingPage({ mode }) {
  const colid = global1.colid;
  const [options, setOptions] = useState({});
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [record, setRecord] = useState({ ...emptyMapping });
  const [selection, setSelection] = useState([]);
  const [confirmation, setConfirmation] = useState('');
  const [previewFilters, setPreviewFilters] = useState(null);
  const [runErrors, setRunErrors] = useState([]);
  const [detail, setDetail] = useState(null);
  const lock = useRef(false);
  const sequence = useRef(0);
  useEffect(() => {
    let active = true;
    ep1.get(`${base}/options`, { params: { colid } }).then(response => { if (active) setOptions(response.data); }).catch(err => { if (active) setError(errorMessage(err)); });
    return () => { active = false; };
  }, [colid]);
  const fetchRows = useCallback(async filters => {
    const endpoint = mode === 'mapping' ? 'mappings/list' : mode === 'posting' ? 'posting/preview' : mode === 'log' ? 'log/list' : 'reconciliation';
    const response = await ep1.post(`${base}/${endpoint}`, mode === 'mapping' ? { colid } : { colid, filters: apiFilters(filters) });
    return response.data;
  }, [colid, mode]);
  const acceptRows = useCallback(data => {
    setRows((data.rows || []).map((row, index) => ({ ...row, id: row._id || row.id || `snapshot-${index}` })));
    setSummary(data.summary || null); setSelection([]);
  }, []);
  const load = useCallback(async filters => {
    if (lock.current) return;
    lock.current = true;
    const request = ++sequence.current;
    setBusy(true); setError(''); setNotice(''); setPreviewFilters(null); setRunErrors([]);
    try {
      const data = await fetchRows(filters);
      if (request !== sequence.current) return;
      acceptRows(data);
      if (mode === 'posting') setPreviewFilters(filters);
    } catch (err) { if (request === sequence.current) { setError(errorMessage(err)); setRows([]); setSummary(null); } }
    finally { lock.current = false; if (request === sequence.current) setBusy(false); }
  }, [acceptRows, fetchRows, mode]);
  useEffect(() => { if (mode === 'mapping') load({}); }, [load, mode]);
  const reset = useCallback(() => setRecord({ ...emptyMapping }), []);
  const mutate = useCallback(async (endpoint, body, success) => {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError(''); setNotice(''); setConfirmation('');
    try {
      const payload = endpoint === 'posting/run' ? { ...body, filters: apiFilters(body.filters) } : body;
      const response = await ep1.post(`${base}/${endpoint}`, { colid, ...payload });
      if (mode === 'mapping') { acceptRows(await fetchRows({})); reset(); setNotice(success); }
      else {
        setNotice(`Processed: ${response.data.processed || 0}. Failed: ${response.data.failed || 0}.`);
        setRunErrors(response.data.errors || []); setPreviewFilters(null); setRows([]); setSummary(null);
      }
    } catch (err) { setError(errorMessage(err)); if (mode === 'posting') setPreviewFilters(null); }
    finally { lock.current = false; setBusy(false); }
  }, [acceptRows, colid, fetchRows, mode, reset]);
  const save = useCallback(draft => {
    if (accountFields.some(field => !draft[field]?.trim())) { setError('Complete all required account fields.'); return; }
    const body = Object.fromEntries(Object.keys(emptyMapping).map(field => [field, field === 'enabled' ? Boolean(draft[field]) : draft[field].trim()]));
    if (draft._id || draft.id) body.id = draft._id || draft.id;
    mutate('mappings/save', body, 'Mapping saved.');
  }, [mutate]);
  const columns = useMemo(() => {
    const fields = mode === 'mapping' ? ['feecategory', 'feeitem', ...accountFields, 'refundAccount', 'costcenter', 'enabled'] : mode === 'log' ? ['ledgerid', 'regno', 'student', 'feeitem', 'state', 'error', 'revision', 'debitTotal', 'creditTotal', 'updatedAt'] : mode === 'reconciliation' ? ['regno', 'student', 'feeitem', 'feecategory', ...numberFields.slice(0, 7), 'pendingLines', 'error', 'state', 'mappingEnabled'] : ['ledgerid', 'academicyear', 'regno', 'student', 'feeitem', 'feecategory', 'amount', 'paid', 'concession', 'balance', 'state', 'error'];
    const result = fields.map(field => ({ field, headerName: friendly(field), width: numberFields.includes(field) ? 160 : 180, type: numberFields.includes(field) ? 'number' : ['enabled', 'mappingEnabled'].includes(field) ? 'boolean' : 'string', valueFormatter: params => numberFields.includes(field) ? money(params.value) : formatted(field, params.value), ...(field === 'state' ? { renderCell: params => <Chip size="small" label={params.value || 'Pending'} color={params.value === 'Posted' ? 'success' : params.value === 'Error' ? 'error' : 'default'} /> } : {}) }));
    if (mode === 'log') result.push({ field: 'entries', headerName: 'Entries', width: 80, sortable: false, renderCell: params => <Tooltip title="View audit entries"><IconButton aria-label="View audit entries" onClick={() => setDetail(params.row)}><VisibilityIcon /></IconButton></Tooltip> });
    if (mode === 'mapping') result.unshift({ field: 'actions', headerName: '', width: 65, sortable: false, filterable: false, renderCell: params => <Tooltip title="Edit mapping"><IconButton aria-label={`Edit ${params.row.feeitem}`} disabled={busy} onClick={() => setRecord({ ...emptyMapping, ...params.row, enabled: params.row.enabled === true })}><EditIcon /></IconButton></Tooltip> });
    return result;
  }, [busy, mode]);
  const totals = useMemo(() => numberFields.slice(0, 7).map(field => ({ field, value: rows.reduce((sum, row) => sum + Number(row[field] || 0), 0) })), [rows]);
  const chart = useMemo(() => totals.filter(item => ['postedReceivable', 'expectedReceivable'].includes(item.field)).map(item => ({ name: item.field === 'postedReceivable' ? 'Posted' : 'Expected', receivable: item.value })), [totals]);
  const exportRows = () => {
    const fields = columns.filter(column => !['actions', 'entries'].includes(column.field)).map(column => column.field);
    const sheet = XLSX.utils.json_to_sheet(rows.map(row => Object.fromEntries(fields.map(field => { if (typeof row[field] === 'number') return [field, row[field]]; const value = display(row[field]); return [field, /^[=+@\-\t\r]/.test(value) ? `'${value}` : value]; }))));
    const book = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(book, sheet, 'Fee accounting'); XLSX.writeFile(book, `fee-accounting-${mode}.csv`, { bookType: 'csv' });
  };
  const printReport = () => {
    const target = document.createElement('iframe'); target.style.display = 'none'; document.body.appendChild(target);
    const doc = target.contentDocument;
    const style = doc.createElement('style'); style.textContent = '@page{size:A4 landscape;margin:10mm}body{font-family:Arial,sans-serif}h1{font-size:20px}table{width:100%;table-layout:fixed}td,th{overflow-wrap:anywhere}thead{display:table-header-group}tr{break-inside:avoid}'; doc.head.appendChild(style); doc.head.insertAdjacentHTML('beforeend', printColours('<i></i>').replace('<i></i>', ''));
    const institution = options.institution || {};
    if (/^https?:\/\//i.test(institution.logolink || '')) { const logo = doc.createElement('img'); logo.src = institution.logolink; logo.alt = ''; logo.style.height = '60px'; doc.body.appendChild(logo); }
    for (const field of ['institutionname', 'address']) if (institution[field]) { const line = doc.createElement(field === 'institutionname' ? 'h2' : 'p'); line.textContent = institution[field]; doc.body.appendChild(line); }
    const heading = doc.createElement('h1'); heading.textContent = titles[mode]; doc.body.appendChild(heading);
    if (summary) { const totals = doc.createElement('p'); totals.textContent = Object.entries(summary).map(([key, value]) => `${key}: ${display(value)}`).join(' | '); doc.body.appendChild(totals); }
    const table = doc.createElement('table'); table.style.borderCollapse = 'collapse'; table.style.fontSize = '10px';
    const fields = columns.filter(column => !['actions', 'entries'].includes(column.field));
    [fields.map(column => column.headerName), ...rows.map(row => fields.map(column => formatted(column.field, row[column.field])))].forEach((values, index) => { const tr = doc.createElement('tr'); values.forEach(value => { const cell = doc.createElement(index ? 'td' : 'th'); cell.textContent = value; cell.style.border = '1px solid #aaa'; cell.style.padding = '4px'; tr.appendChild(cell); }); if (!index) { const head = doc.createElement('thead'); head.appendChild(tr); table.appendChild(head); } else table.appendChild(tr); });
    doc.body.appendChild(table);
    Promise.all([...doc.images].map(img => img.complete ? Promise.resolve() : new Promise(resolve => { img.onload = resolve; img.onerror = resolve; setTimeout(resolve, 3000); }))).then(() => { target.contentWindow.focus(); target.contentWindow.print(); });
    setTimeout(() => target.remove(), 60000);
  };
  return <MenuPageShell title={titles[mode]}><Box sx={{ p: { xs: 1, md: 3 }, minWidth: 0, maxWidth: '100%', overflowX: 'clip' }}>
    <Typography variant="h5" sx={{ whiteSpace: 'normal !important', overflowWrap: 'anywhere', maxWidth: '100%' }}>{titles[mode]}</Typography>
    {error && <Alert severity="error" sx={{ my: 2 }}>{error}</Alert>}
    <Snackbar open={Boolean(notice)} autoHideDuration={7000} anchorOrigin={{ vertical: 'top', horizontal: 'center' }} onClose={() => setNotice('')}><Alert variant="filled" severity="success" onClose={() => setNotice('')}>{notice}</Alert></Snackbar>
    {runErrors.map((item, index) => <Alert key={index} severity="error">{display(item)}</Alert>)}
    {busy && <LinearProgress />}
    {mode === 'mapping' ? <MappingEditor record={record} options={options} busy={busy} onSave={save} onReset={reset} /> : <Filters options={options} busy={busy} onLoad={load} mode={mode} />}
    {mode === 'mapping' && <Stack direction="row" spacing={2} sx={{ my: 2 }}><Button disabled={busy} startIcon={<RefreshIcon />} onClick={() => load({})}>Load</Button><Button color="error" startIcon={<DeleteIcon />} disabled={busy || !selection.length} onClick={() => setConfirmation('delete')}>Delete selected ({selection.length})</Button></Stack>}
    {mode === 'posting' && <Button sx={{ mb: 2 }} variant="contained" startIcon={<PlayArrowIcon />} disabled={busy || previewFilters === null || !rows.length} onClick={() => setConfirmation('post')}>Post previewed scope</Button>}
    {summary && <Stack direction="row" useFlexGap flexWrap="wrap" spacing={2} sx={{ py: 2 }}>{Object.entries(summary).map(([key, value]) => <Box key={key} sx={{ px: 2, py: 1.5, minWidth: 140, borderRadius: 1, boxShadow: 1, bgcolor: 'background.paper', borderTop: '3px solid', borderColor: key === 'errors' || key === 'difference' ? 'warning.main' : 'primary.main' }}><Typography variant="caption" color="text.secondary">{friendly(key)}</Typography><Typography variant="h6">{typeof value === 'number' ? money(value) : display(value)}</Typography></Box>)}</Stack>}
    {mode === 'reconciliation' && rows.length > 0 && <Box sx={{ height: 240 }}><ResponsiveContainer width="100%" height="100%"><BarChart data={chart}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><ChartTooltip formatter={money} /><Legend /><Bar name="Receivable" dataKey="receivable" fill="#168779" /></BarChart></ResponsiveContainer></Box>}
    <Stack direction="row" spacing={2} sx={{ my: 2 }}><Button startIcon={<DownloadIcon />} disabled={!rows.length || busy} onClick={exportRows}>CSV</Button><Button startIcon={<PrintIcon />} disabled={!rows.length || busy} onClick={printReport}>Print</Button></Stack>
    <Results rows={rows} columns={columns} busy={busy} mapping={mode === 'mapping'} selection={selection} onSelection={setSelection} />
    <Dialog open={Boolean(detail)} onClose={() => setDetail(null)} maxWidth="md" fullWidth><DialogTitle sx={dialogTitleStyle}>Audit entries</DialogTitle><DialogContent><AuditEntries entries={detail?.entries} /></DialogContent><DialogActions><Button onClick={() => setDetail(null)}>Close</Button></DialogActions></Dialog>
    <Dialog open={Boolean(confirmation)} onClose={() => setConfirmation('')}><DialogTitle sx={dialogTitleStyle}>{confirmation === 'delete' ? 'Delete selected mappings?' : 'Post fee accounting?'}</DialogTitle><DialogContent>{confirmation === 'delete' ? `${selection.length} mappings will be deleted.` : <><Typography>{rows.length} ledger snapshots</Typography><Alert severity={Object.keys(previewFilters || {}).length ? 'info' : 'warning'}>{Object.entries(previewFilters || {}).map(([field, value]) => `${friendly(field)}: ${value}`).join(' | ') || 'All ledger balances in this institution (no filters)'}</Alert></>}</DialogContent><DialogActions><Button onClick={() => setConfirmation('')}>Cancel</Button><Button color={confirmation === 'delete' ? 'error' : 'primary'} onClick={() => confirmation === 'delete' ? mutate('mappings/delete', { ids: selection }, 'Mappings deleted.') : mutate('posting/run', { filters: previewFilters })}>Confirm</Button></DialogActions></Dialog>
  </Box></MenuPageShell>;
}

function AuditEntries({ entries }) {
  if (!Array.isArray(entries) || !entries.length) return <Typography color="text.secondary">No journal entries</Typography>;
  const fields = ['activitydate', 'account', 'type', 'debit', 'credit', 'transactionref', 'regno', 'institution', 'costcenter'].filter(field => entries.some(entry => entry[field] !== undefined));
  return <TableContainer><Table size="small"><TableHead><TableRow>{fields.map(field => <TableCell key={field}>{friendly(field)}</TableCell>)}</TableRow></TableHead><TableBody>{entries.map((entry, index) => <TableRow key={index}>{fields.map(field => <TableCell key={field} sx={{ overflowWrap: 'anywhere' }}>{formatted(field, entry[field])}</TableCell>)}</TableRow>)}</TableBody></Table></TableContainer>;
}
