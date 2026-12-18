import React, { forwardRef, memo, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Alert, Autocomplete, Box, Button, Checkbox, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Grid, IconButton, LinearProgress, MenuItem, Snackbar, Stack, Tab, Tabs, Table, TableBody, TableCell, TableHead, TableRow, TextField, Tooltip, Typography } from '@mui/material';
import { Add, Calculate, Close, Delete, Download, InfoOutlined, Refresh, RestartAlt, Visibility } from '@mui/icons-material';
import { DataGrid, GridToolbar } from '@mui/x-data-grid';
import * as XLSX from 'xlsx';
import MenuPageShell from './MenuPageShell';
import api from '../api/ep1';
import global1 from './global1';
const root = '/api/v2/b-pharm-assessment/processing';
const config = () => ({ headers: { Authorization: `Bearer ${global1.token}` } });
const viewLabels = { subcomponents: 'Subcomponents', components: 'Components', courses: 'Course results' };
const opLabels = { eq: 'Equals', ne: 'Not equal', in: 'One of', contains: 'Contains', gt: 'Greater than', gte: 'At least', lt: 'Less than', lte: 'At most', before: 'Before', after: 'After', empty: 'Blank', notempty: 'Not blank' };
const colorFor = value => value === 'Complete' ? 'success' : value === 'Processed' ? 'info' : ['Pending', 'Outdated'].includes(value) ? 'warning' : ['Configuration error', 'Invalid marks'].includes(value) ? 'error' : 'default';
const scopeKey = scope => JSON.stringify([scope?.view, scope?.academicyear, (scope?.filters || []).map(({ field, operator, value }) => [field, operator, value ?? null])]);
const number = value => value == null ? '—' : Number(value).toLocaleString('en-IN', { maximumFractionDigits: 4 });
const date = value => value ? new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', year: 'numeric', month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: true }).format(new Date(value)) : '';
export const BPharmProcessingFilters = memo(forwardRef(function BPharmProcessingFilters({ metadata, onLoad, onClear, busy }, ref) {
  const [year, setYear] = useState(''), [view, setView] = useState('courses'), [filters, setFilters] = useState([]);
  const serial = useRef(0), fields = metadata.fieldsByView[view];
  const snapshot = useCallback((nextView = view, nextFilters = filters) => ({ academicyear: year, view: nextView, filters: nextFilters.filter(row => row.field).map(({ field, operator, value }) => ({ field, operator, value })) }), [year, view, filters]);
  useImperativeHandle(ref, () => ({ getScope: () => snapshot() }), [snapshot]);
  const change = (id, values) => setFilters(previous => previous.map(row => row.id === id ? { ...row, ...values } : row));
  return <Box component="form" onSubmit={event => { event.preventDefault(); onLoad(snapshot()); }}><Tabs value={view} onChange={(_, next) => {
    const allowed = new Set(metadata.fieldsByView[next].map(row => row.name)), retained = filters.filter(row => allowed.has(row.field));
    setView(next); setFilters(retained); if (year) onLoad(snapshot(next, retained));
  }} variant="scrollable" scrollButtons="auto" sx={{ mb: 2 }}>{Object.entries(viewLabels).map(([value, label]) => <Tab key={value} value={value} label={label} disabled={busy} />)}</Tabs>
    <Autocomplete sx={{ maxWidth: 380, mb: 2 }} options={['__all__', ...metadata.years]} getOptionLabel={value => value === '__all__' ? 'All academic years' : value} value={year || null} disabled={busy} onChange={(_, value) => setYear(value || '')} renderInput={params => <TextField {...params} label="Academic year" required />} />
    <Stack spacing={1.5}>{filters.map(row => {
      const field = fields.find(item => item.name === row.field), values = field?.options || metadata.options[row.field] || [];
      const operators = ['eq', 'ne', 'empty', 'notempty', ...(field?.type === 'number' ? ['gt', 'gte', 'lt', 'lte'] : field?.type === 'date' ? ['before', 'after'] : ['in', 'contains'])];
      return <Grid container spacing={1} alignItems="center" key={row.id}>
        <Grid item xs={12} sm={4}><Autocomplete options={fields} value={field || null} disabled={busy} isOptionEqualToValue={(a, b) => a.name === b.name} getOptionLabel={item => item.label} onChange={(_, value) => change(row.id, { field: value?.name || '', operator: value?.type === 'text' ? 'contains' : 'eq', value: '' })} renderInput={params => <TextField {...params} size="small" label="Filter field" />} /></Grid>
        <Grid item xs={5} sm={3}><TextField select fullWidth size="small" label="Condition" value={row.operator} disabled={!field || busy} onChange={event => change(row.id, { operator: event.target.value, value: event.target.value === 'in' ? [] : '' })}>{operators.map(op => <MenuItem key={op} value={op}>{opLabels[op]}</MenuItem>)}</TextField></Grid>
        <Grid item xs={6} sm={4}>{['empty', 'notempty'].includes(row.operator) ? <TextField fullWidth size="small" label="Value" disabled value="" /> : field?.type === 'select' ? <Autocomplete multiple={row.operator === 'in'} options={values} disabled={busy} value={row.operator === 'in' ? Array.isArray(row.value) ? row.value : [] : row.value || null} onChange={(_, value) => change(row.id, { value: value || (row.operator === 'in' ? [] : '') })} renderOption={(props, value, state) => { const { key, ...rest } = props; return <li key={key} {...rest}>{row.operator === 'in' && <Checkbox checked={state.selected} size="small" />}{value}</li>; }} renderInput={params => <TextField {...params} size="small" label="Value" required />} /> : <TextField fullWidth size="small" disabled={!field || busy} type={field?.type === 'number' ? 'number' : field?.type === 'date' ? 'date' : 'text'} InputLabelProps={field?.type === 'date' ? { shrink: true } : undefined} label={row.operator === 'in' ? 'Values (comma separated)' : 'Value'} value={Array.isArray(row.value) ? row.value.join(',') : row.value} onChange={event => change(row.id, { value: row.operator === 'in' ? event.target.value.split(',') : event.target.value })} required />}</Grid>
        <Grid item xs={1}><Tooltip title="Remove filter"><IconButton aria-label="Remove filter" disabled={busy} onClick={() => setFilters(previous => previous.filter(item => item.id !== row.id))}><Delete fontSize="small" /></IconButton></Tooltip></Grid>
      </Grid>;
    })}</Stack><Stack direction="row" flexWrap="wrap" gap={1} sx={{ mt: 2 }}><Button startIcon={<Add />} disabled={busy || filters.length >= 30} onClick={() => setFilters(previous => [...previous, { id: ++serial.current, field: '', operator: 'eq', value: '' }])}>Add filter</Button><Button type="submit" startIcon={<Refresh />} variant="contained" disabled={busy || !year}>Load results</Button><Button startIcon={<RestartAlt />} disabled={busy} onClick={() => { setYear(''); setFilters([]); onClear(); }}>Clear</Button></Stack>
  </Box>;
}));
const Results = memo(function Results({ data, busy, selected, onSelect, onDetail }) {
  const columns = useMemo(() => {
    const identity = ['student', 'regno', 'coursecode'];
    const amounts = data.fields.filter(field => field.type === 'number').map(field => field.name);
    const primary = data.view === 'courses' ? ['weightedtotal', 'availableweightedtotal'] : data.view === 'components' ? ['weightedmarks', 'availableweightedmarks', 'componenttotal', 'componentweightage', 'contribution'] : ['rawtotal', 'rawmaximum', 'weightage', 'weightedmarks'];
    const preferred = [...identity, 'component', 'subcomponent', ...primary, 'status', 'processingstatus', ...amounts, 'coursestatus', 'academicyear', 'regulation', 'program', 'programcode', 'semester', 'course', 'coursetype', 'email', 'rollno', 'processedat', 'processedby'];
    return [{ field: 'actions', headerName: 'Details', width: 80, sortable: false, filterable: false, disableExport: true, renderCell: ({ row }) => <Tooltip title="Question-wise details"><IconButton aria-label="View result details" onClick={() => onDetail(row.groupkey)}><Visibility fontSize="small" /></IconButton></Tooltip> }, ...preferred.filter((field, index, list) => list.indexOf(field) === index && data.fields.some(item => item.name === field)).map(name => {
      const field = data.fields.find(item => item.name === name);
      return { field: name, headerName: field.label, minWidth: ['student', 'status', 'coursestatus', 'processingstatus', 'processedat', 'course', 'program'].includes(name) ? 200 : 155, type: field.type === 'number' ? 'number' : 'string', valueFormatter: ({ value }) => field.type === 'number' ? number(value) : name === 'processedat' ? date(value) : value || '', renderCell: ['status', 'coursestatus', 'processingstatus'].includes(name) ? ({ value }) => <Chip size="small" label={value} color={colorFor(value)} variant="outlined" sx={{ height: 'auto', '& .MuiChip-label': { whiteSpace: 'normal', py: .5 } }} /> : undefined };
    }), { field: 'issues', headerName: 'Issues', minWidth: 320, valueGetter: ({ row }) => (row.issues || []).join(' | ') }];
  }, [data.fields, data.view, onDetail]);
  return <Box sx={{ height: 570 }}><DataGrid rows={data.rows} getRowId={row => row._id} columns={columns} loading={busy} checkboxSelection disableRowSelectionOnClick rowSelectionModel={selected} onRowSelectionModelChange={onSelect} getRowHeight={() => 'auto'} columnHeaderHeight={70} sx={{ '& .MuiDataGrid-cell': { whiteSpace: 'normal', overflowWrap: 'anywhere', py: 1 }, '& .MuiDataGrid-columnHeaderTitle': { whiteSpace: 'normal', lineHeight: 1.25 } }} slots={{ toolbar: GridToolbar }} pageSizeOptions={[10, 25, 50, 100]} initialState={{ pagination: { paginationModel: { pageSize: 25 } } }} /></Box>;
});
function Detail({ group, busy, onClose }) {
  return <Dialog open fullWidth maxWidth="lg" onClose={onClose}><DialogTitle component="div" sx={{ fontSize: 20, fontWeight: 700, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>Result details<IconButton aria-label="Close details" onClick={onClose}><Close /></IconButton></DialogTitle><DialogContent>{busy && <LinearProgress />}{group && <Stack spacing={2}>
    <Typography fontWeight={700}>{group.student} · {group.regno} · {group.course} ({group.coursecode})</Typography><Stack direction="row" flexWrap="wrap" gap={1}>{[group.academicyear, group.regulation, group.programcode, `Year/Sem ${group.semester}`].map((label, index) => <Chip size="small" label={label} key={index} />)}<Chip size="small" color={colorFor(group.status)} label={group.status} /><Chip size="small" color={colorFor(group.processingstatus)} label={group.processingstatus} /></Stack>
    <Typography variant="h6">Weighted total: {number(group.weightedtotal)} / 100</Typography>{group.weightedtotal == null && group.availableweightedtotal != null && <Typography>Provisional weighted total: {number(group.availableweightedtotal)} / 100</Typography>}{!!group.issues.length && <Alert severity={group.status === 'Pending' ? 'warning' : 'error'}><Box sx={{ maxHeight: 180, overflowY: 'auto' }}>{group.issues.map((issue, index) => <Typography variant="body2" key={index}>{issue}</Typography>)}</Box></Alert>}
    <Box sx={{ overflowX: 'auto' }}><Table size="small"><TableHead><TableRow>{['Component', 'Marks', 'Maximum', 'Weightage (%)', 'Course contribution (%)', 'Status'].map(label => <TableCell key={label}>{label}</TableCell>)}</TableRow></TableHead><TableBody>{group.components.map(row => <TableRow key={row.component}><TableCell>{row.component}</TableCell><TableCell>{number(row.weightedmarks)}</TableCell><TableCell>{row.componenttotal}</TableCell><TableCell>{row.componentweightage}</TableCell><TableCell>{number(row.contribution)}</TableCell><TableCell>{row.status}</TableCell></TableRow>)}</TableBody></Table></Box>
    <Divider />{group.subcomponents.map(row => <Box key={row.setupid} sx={{ borderBottom: '1px solid #e2e6e9', pb: 2 }}><Typography fontWeight={700}>{row.component} / {row.subcomponent}</Typography><Typography variant="body2" color="text.secondary">Question total: {number(row.rawtotal)} / {row.rawmaximum} · Weightage: {row.weightage}% · Weighted marks: {number(row.weightedmarks)} / {row.componenttotal} · {row.status}</Typography><Stack direction="row" gap={1} flexWrap="wrap" sx={{ mt: 1 }}>{row.marks.map((mark, index) => <Chip key={index} size="small" variant="outlined" label={`Q${index + 1}: ${number(mark)}`} />)}{row.answeredquestions < row.noofquestions && <Chip size="small" color="warning" label={`${row.noofquestions - row.answeredquestions} missing answers`} />}</Stack></Box>)}
  </Stack>}</DialogContent><DialogActions><Button onClick={onClose}>Close</Button></DialogActions></Dialog>;
}
export default function BPharmProcessingPage() {
  const [metadata, setMetadata] = useState(null), [data, setData] = useState(null), [selected, setSelected] = useState([]), [busy, setBusy] = useState(false), [notice, setNotice] = useState(null), [progress, setProgress] = useState(null), [errors, setErrors] = useState([]), [detail, setDetail] = useState(null);
  const [metadataError, setMetadataError] = useState(''), [retry, setRetry] = useState(0);
  const appliedScope = data?.scope;
  const request = useRef(null), detailRequest = useRef(null), filtersRef = useRef(null);
  const notify = useCallback((message, severity = 'error') => setNotice({ message, severity }), []);
  useEffect(() => {
    const controller = new AbortController();
    setMetadataError('');
    api.get(`${root}/options`, { ...config(), signal: controller.signal }).then(result => { if (!controller.signal.aborted) setMetadata(result.data); }).catch(error => { if (!controller.signal.aborted) { const message = error.response?.data?.message || 'Unable to load processing options'; setMetadataError(message); notify(message); } });
    return () => { controller.abort(); request.current?.abort(); detailRequest.current?.abort(); };
  }, [notify, retry]);
  const load = useCallback(async (scope, preserveProgress = false) => {
    request.current?.abort(); const controller = new AbortController(); request.current = controller;
    setBusy(true); setNotice(null); if (!preserveProgress) { setProgress(null); setErrors([]); }
    try { const result = await api.post(`${root}/load`, scope, { ...config(), signal: controller.signal }); if (!controller.signal.aborted) { setData(result.data); setSelected([]); } }
    catch (error) { if (!controller.signal.aborted) notify(error.response?.data?.message || 'Unable to load results'); }
    finally { if (!controller.signal.aborted) setBusy(false); }
  }, [notify]);
  const clear = useCallback(() => { request.current?.abort(); setData(null); setSelected([]); setProgress(null); setErrors([]); setNotice(null); }, []);
  const openDetail = useCallback(async key => {
    detailRequest.current?.abort(); const controller = new AbortController(); detailRequest.current = controller; setDetail({ busy: true });
    try { const result = await api.post(`${root}/detail`, { ...appliedScope, key }, { ...config(), signal: controller.signal }); if (!controller.signal.aborted) setDetail({ group: result.data.data, busy: false }); }
    catch (error) { if (!controller.signal.aborted) { setDetail(null); notify(error.response?.data?.message || 'Unable to load details'); } }
  }, [appliedScope, notify]);
  const closeDetail = () => { detailRequest.current?.abort(); setDetail(null); };
  const process = async onlySelected => {
    if (scopeKey(filtersRef.current?.getScope()) !== scopeKey(data.scope)) return notify('Load results to apply changed filters before processing');
    const chosen = onlySelected ? data.rows.filter(row => selected.includes(row._id)) : data.rows;
    const targets = [...new Map(chosen.map(row => [row.groupkey, { key: row.groupkey, fingerprint: row.fingerprint, coursemapid: row.coursemapid, studentid: row.studentid }])).values()];
    if (!targets.length) return;
    setBusy(true); setErrors([]); let processed = 0; const failures = [];
    try {
      for (let offset = 0; offset < targets.length; offset += 100) {
        const batch = targets.slice(offset, offset + 100), result = await api.post(`${root}/process`, { ...data.scope, targets: batch }, config());
        processed += result.data.processed || 0; failures.push(...(result.data.errors || [])); setErrors([...failures]); setProgress({ reviewed: Math.min(offset + batch.length, targets.length), total: targets.length, processed, failed: failures.length });
      }
      await load(data.scope, true); notify(`${processed} course result(s) processed${failures.length ? `; ${failures.length} failed` : ''}`, failures.length ? 'warning' : 'success');
    } catch (error) { notify(error.response?.data?.message || 'Processing failed. Reload results before retrying.'); }
    finally { setBusy(false); }
  };
  const exportExcel = () => {
    if (scopeKey(filtersRef.current?.getScope()) !== scopeKey(data.scope)) return notify('Load results to apply changed filters before exporting');
    const headers = data.fields, maxQuestions = data.view === 'subcomponents' ? data.rows.reduce((max, row) => Math.max(max, row.marks?.length || 0), 0) : 0;
    const rows = data.rows.map(row => ({ 'Student ID': row.studentid, 'Course mapping ID': row.coursemapid, ...(data.view === 'subcomponents' ? { 'Setup ID': row.setupid } : {}), ...Object.fromEntries(headers.map(field => [field.label, field.name === 'processedat' ? date(row[field.name]) : row[field.name] ?? ''])), ...Object.fromEntries(Array.from({ length: maxQuestions }, (_, index) => [`Q${index + 1}`, row.marks?.[index] ?? ''])), Issues: (row.issues || []).join(' | ') }));
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), viewLabels[data.view]); XLSX.writeFile(wb, `b_pharm_${data.view}_results.xlsx`);
  };
  const selectedCount = data ? new Set(data.rows.filter(row => selected.includes(row._id)).map(row => row.groupkey)).size : 0;
  return <MenuPageShell title="B Pharm processing and view"><Stack spacing={3} sx={{ p: { xs: 2, md: 3 } }}>{metadata ? <BPharmProcessingFilters ref={filtersRef} metadata={metadata} onLoad={load} onClear={clear} busy={busy} /> : metadataError ? <Alert severity="error" action={<Button startIcon={<Refresh />} onClick={() => setRetry(previous => previous + 1)}>Retry</Button>}>{metadataError}</Alert> : <LinearProgress />}{busy && <LinearProgress />}
    {data && <>
      <Stack direction="row" flexWrap="wrap" gap={1} alignItems="center"><Chip label={`${viewLabels[data.view]} · ${data.scope.academicyear === '__all__' ? 'All academic years' : data.scope.academicyear}`} variant="outlined" />{data.scope.filters.map((filter, index) => <Chip size="small" key={index} label={`${data.fields.find(field => field.name === filter.field)?.label}: ${opLabels[filter.operator]} ${Array.isArray(filter.value) ? filter.value.join(', ') : filter.value ?? ''}`} />)}<Tooltip title="Weighted subcomponent = question total ÷ subcomponent maximum × component maximum × subcomponent weightage%. Component contribution = component marks ÷ component maximum × component weightage%."><IconButton aria-label="Calculation formula"><InfoOutlined /></IconButton></Tooltip></Stack>
      <Grid container spacing={2}>{[['Loaded rows', data.summary.rows, '#167d96'], ['Students', data.summary.students, '#6c54ac'], ['Complete rows', data.summary.complete, '#23834a'], ['Pending / invalid', data.summary.pending + data.summary.invalid, '#b97114']].map(([label, value, color]) => <Grid item xs={6} md={3} key={label}><Box sx={{ border: '1px solid #dce3e8', borderLeft: `4px solid ${color}`, borderRadius: 1, p: 2 }}><Typography variant="body2" color="text.secondary">{label}</Typography><Typography variant="h6" fontWeight={800}>{value}</Typography></Box></Grid>)}</Grid>
      <Stack direction="row" flexWrap="wrap" gap={1}><Button variant="contained" startIcon={<Calculate />} disabled={busy || !selectedCount} onClick={() => process(true)}>Process selected ({selectedCount})</Button><Button variant="outlined" startIcon={<Calculate />} disabled={busy || !data.rows.length} onClick={() => process(false)}>Process matching</Button><Button startIcon={<Download />} disabled={busy || !data.rows.length} onClick={exportExcel}>Export Excel</Button>{data.summary.outdated > 0 && <Chip color="warning" label={`${data.summary.outdated} outdated rows`} />}</Stack>
      {progress && <Box><LinearProgress variant="determinate" value={progress.reviewed / progress.total * 100} /><Typography variant="body2">{Math.round(progress.reviewed / progress.total * 100)}% · {progress.processed} processed · {progress.failed} failed</Typography></Box>}
      {!!errors.length && <Alert severity="warning"><Box sx={{ maxHeight: 150, overflowY: 'auto' }}>{errors.slice(0, 100).map((error, index) => <Typography variant="body2" key={index}>{data.rows.find(row => row.groupkey === error.key)?.student}: {error.message}</Typography>)}</Box></Alert>}
      {!data.rows.length && <Alert severity="info">No results match the selected filters.</Alert>}<Results data={data} busy={busy} selected={selected} onSelect={setSelected} onDetail={openDetail} />
    </>}
  </Stack>{detail && <Detail group={detail.group} busy={detail.busy} onClose={closeDetail} />}<Snackbar key={notice?.message || ''} open={Boolean(notice)} autoHideDuration={6000} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }} onClose={(_, reason) => { if (reason !== 'clickaway') setNotice(null); }}><Alert severity={notice?.severity || 'success'} onClose={() => setNotice(null)}>{notice?.message}</Alert></Snackbar></MenuPageShell>;
}
