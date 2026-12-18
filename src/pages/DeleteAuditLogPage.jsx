import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Autocomplete, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Grid, IconButton, MenuItem, Snackbar, Stack, TextField, Tooltip, Typography } from '@mui/material';
import { Add, Delete, Edit, Refresh, Visibility } from '@mui/icons-material';
import { DataGrid, GridToolbarContainer, GridToolbarExport, GridToolbarColumnsButton } from '@mui/x-data-grid';
import { BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip as ChartTooltip, ResponsiveContainer } from 'recharts';
import MenuPageShell from './MenuPageShell';
import ep1 from '../api/ep1';

const base = '/api/v2/delete-audit-log';
export const auditFields = ['deletedat', 'actorname', 'actoremail', 'module', 'deletedcount', 'model', 'operation', 'outcome', 'source', 'description', 'colid', 'actorrole', 'collection', 'route', 'method', 'ipaddress', 'recordids', 'notes', 'requestid', 'identitysource', 'capturedcount', 'snapshotstatus'];
const manualFields = ['module', 'model', 'collection', 'operation', 'deletedcount', 'deletedat', 'recordids', 'description', 'notes', 'outcome'];
const requiredFields = ['module', 'operation', 'description', 'deletedcount', 'deletedat'];
const labels = { colid: 'College ID', actorname: 'Actor name', actoremail: 'Actor email', actorrole: 'Actor role', deletedcount: 'Deleted count', deletedat: 'Deleted at', ipaddress: 'IP address', recordids: 'Record IDs', requestid: 'Request ID', identitysource: 'Identity source', capturedcount: 'Captured count', snapshotstatus: 'Snapshot status' };
const label = field => labels[field] || field[0].toUpperCase() + field.slice(1);
const display = value => value == null ? '' : typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value);
const dateDisplay = value => value && Number.isFinite(Date.parse(value)) ? new Date(value).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) : display(value);
const operatorsFor = field => (field?.operators || ['eq']).filter(operator => !['in', 'nin'].includes(operator.value || operator));
const firstOperator = field => { const operator = operatorsFor(field)[0]; return operator?.value || operator || 'eq'; };
const getId = row => row._id || row.id;
const layout = { display: 'grid', gridTemplateColumns: { xs: 'minmax(0,1fr)', md: 'repeat(3,minmax(0,1fr))' }, gap: 2 };
const errorText = error => error.response?.data?.msg || error.response?.data?.message || error.message || 'Request failed';
const empty = () => Object.fromEntries(manualFields.map(field => [field, field === 'deletedcount' ? 0 : field === 'recordids' ? '[]' : '']));
const editorDraft = initial => {
  const draft = { ...empty(), ...Object.fromEntries(auditFields.filter(field => initial?.[field] != null).map(field => [field, field === 'recordids' ? display(initial[field]) : initial[field]])) };
  if (initial?.deletedat && Number.isFinite(Date.parse(initial.deletedat))) {
    const date = new Date(initial.deletedat);
    draft.deletedat = new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, -1);
  }
  return draft;
};

export const AuditEditor = memo(function AuditEditor({ initial, busy, onSave, onClose }) {
  const [draft, setDraft] = useState(() => editorDraft(initial));
  const [error, setError] = useState('');
  const manual = !initial || String(initial.source).toLowerCase() === 'manual';
  const save = () => {
    try {
      if (!manual) { setError(''); onSave({ id: getId(initial), description: draft.description, notes: draft.notes }); return; }
      if (requiredFields.some(field => String(draft[field] ?? '').trim() === '')) throw new Error('Module, operation, description, deleted count and deleted at are required');
      const recordids = JSON.parse(draft.recordids || '[]');
      if (!Array.isArray(recordids)) throw new Error('Record IDs must be a JSON array');
      if (draft.deletedcount === '' || !Number.isInteger(Number(draft.deletedcount)) || Number(draft.deletedcount) < 0) throw new Error('Deleted count must be a non-negative integer');
      if (draft.deletedat && !Number.isFinite(Date.parse(draft.deletedat))) throw new Error('Enter a valid deleted at timestamp');
      setError('');
      onSave({ ...Object.fromEntries(manualFields.map(field => [field, draft[field]])), ...(initial ? { id: getId(initial) } : {}), deletedcount: Number(draft.deletedcount), deletedat: new Date(draft.deletedat).toISOString(), recordids });
    } catch (err) { setError(err.message); }
  };
  return <><DialogTitle>{initial ? 'Edit audit event' : 'Add audit event'}</DialogTitle><DialogContent>
    <Snackbar open={!!error} anchorOrigin={{ vertical: 'top', horizontal: 'center' }}><Alert severity="error" onClose={() => setError('')}>{error}</Alert></Snackbar>
    <Typography variant="subtitle2">Source: {initial ? initial.source || 'Automatic' : 'Manual'}</Typography>
    {initial && <Box sx={{ ...layout, my: 2 }}>{auditFields.filter(field => !(manual ? manualFields : ['description', 'notes']).includes(field)).map(field => <Box key={field} sx={{ overflowWrap: 'anywhere' }}><Typography variant="caption">{label(field)}</Typography><Typography sx={{ whiteSpace: 'pre-wrap' }}>{(field === 'deletedat' ? dateDisplay(initial[field]) : display(initial[field])) || '-'}</Typography></Box>)}</Box>}
    <Box sx={{ ...layout, mt: 1 }}>{(manual ? manualFields : ['description', 'notes']).map(field => <TextField key={field} label={label(field)} value={draft[field]} required={manual && requiredFields.includes(field)} disabled={busy} type={field === 'deletedcount' ? 'number' : field === 'deletedat' ? 'datetime-local' : 'text'} InputLabelProps={field === 'deletedat' ? { shrink: true } : undefined} multiline={['recordids', 'description', 'notes'].includes(field)} inputProps={field === 'deletedcount' ? { min: 0, step: 1 } : field === 'deletedat' ? { step: 'any' } : undefined} onChange={event => setDraft(previous => ({ ...previous, [field]: event.target.value }))} />)}</Box>
  </DialogContent><DialogActions><Button disabled={busy} onClick={() => { setDraft(editorDraft(initial)); setError(''); }}>Reset</Button><Button disabled={busy} onClick={onClose}>Cancel</Button><Button disabled={busy} variant="contained" onClick={save}>Save</Button></DialogActions></>;
});

export const AuditFilters = memo(function AuditFilters({ fields, options, onApply, disabled }) {
  const [filters, setFilters] = useState([]), [fromdate, setFromdate] = useState(''), [todate, setTodate] = useState(''), [error, setError] = useState('');
  const change = (index, patch) => setFilters(previous => previous.map((row, i) => i === index ? { ...row, ...patch } : row));
  return <Stack spacing={2} sx={{ py: 2 }}>
    <Stack direction={{ xs: 'column', sm: 'row' }} gap={1} flexWrap="wrap">
      <TextField label="From date" type="date" value={fromdate} InputLabelProps={{ shrink: true }} onChange={event => setFromdate(event.target.value)} />
      <TextField label="To date" type="date" value={todate} InputLabelProps={{ shrink: true }} onChange={event => setTodate(event.target.value)} />
      <Button startIcon={<Add />} onClick={() => setFilters(previous => [...previous, { field: fields[0].field, operator: firstOperator(fields[0]), value: '' }])}>Add filter</Button>
      <Button disabled={disabled} variant="contained" onClick={() => { if (fromdate && todate && fromdate > todate) return setError('From date must not be after to date'); setError(''); onApply({ filters: filters.filter(row => row.value !== ''), fromdate, todate }); }}>Load</Button>
      <Button disabled={disabled} onClick={() => { setFilters([]); setFromdate(''); setTodate(''); setError(''); onApply({ filters: [], fromdate: '', todate: '' }); }}>Clear</Button>
    </Stack>
    <Snackbar open={!!error} anchorOrigin={{ vertical: 'top', horizontal: 'center' }}><Alert severity="error" onClose={() => setError('')}>{error}</Alert></Snackbar>
    {filters.map((filter, index) => <Box key={index} sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr 2fr 40px' }, gap: 1 }}>
      <TextField select label="Field" value={filter.field} onChange={event => { const field = fields.find(item => item.field === event.target.value); change(index, { field: field.field, operator: firstOperator(field), value: '' }); }}>{fields.map(item => <MenuItem key={item.field} value={item.field}>{item.label}</MenuItem>)}</TextField>
      <TextField select label="Operator" value={filter.operator} onChange={event => change(index, { operator: event.target.value })}>{operatorsFor(fields.find(item => item.field === filter.field)).map(operator => <MenuItem key={operator.value || operator} value={operator.value || operator}>{operator.label || operator}</MenuItem>)}</TextField>
      <Autocomplete freeSolo options={(options[filter.field] || []).map(display)} inputValue={filter.value} onInputChange={(_, value) => change(index, { value })} renderInput={params => <TextField {...params} label="Value" type={fields.find(item => item.field === filter.field)?.type === 'number' ? 'number' : fields.find(item => item.field === filter.field)?.type === 'date' ? 'date' : 'text'} InputLabelProps={{ shrink: true }} />} />
      <Tooltip title="Remove filter"><IconButton aria-label={`Remove filter ${index + 1}`} onClick={() => setFilters(previous => previous.filter((_, i) => i !== index))}><Delete /></IconButton></Tooltip>
    </Box>)}
  </Stack>;
});

export const AuditChart = memo(function AuditChart({ title, data, color }) {
  return <Box sx={{ minWidth: 0 }}><Typography variant="subtitle1">{title}</Typography>{data.length ? <ResponsiveContainer width="100%" height={220}><BarChart data={data}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis allowDecimals={false} /><ChartTooltip /><Bar dataKey="count" fill={color} isAnimationActive={false} /></BarChart></ResponsiveContainer> : <Typography color="text.secondary" sx={{ py: 4 }}>No chart data</Typography>}</Box>;
});
const AuditToolbar = memo(function AuditToolbar() { return <GridToolbarContainer><GridToolbarColumnsButton /><GridToolbarExport csvOptions={{ fileName: 'delete-audit-log-page', allColumns: true }} printOptions={{ disableToolbarButton: true }} /></GridToolbarContainer>; });
const gridSlots = { toolbar: AuditToolbar };
const gridLocale = { toolbarExport: 'Export page' };
export const AuditGrid = memo(function AuditGrid(props) { return <DataGrid {...props} initialState={{ columns: { columnVisibilityModel: Object.fromEntries(auditFields.slice(10).map(field => [field, false])) } }} getRowId={getId} autoHeight checkboxSelection disableRowSelectionOnClick paginationMode="server" disableColumnFilter pageSizeOptions={[10, 25, 50, 100]} slots={gridSlots} localeText={gridLocale} />; });
const SnapshotRecord = memo(function SnapshotRecord({ record }) {
  return <Box sx={{ my: 2 }}>
    <Stack direction="row" spacing={2} flexWrap="wrap"><Typography variant="subtitle2" sx={{ overflowWrap: 'anywhere' }}>{display(record.recordid)}</Typography><Typography variant="subtitle2" color="text.secondary">State: {record.state || 'Unconfirmed'}</Typography></Stack>
    <Box component="pre" sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', m: 0 }}>{display(record.snapshot)}</Box>
  </Box>;
});

const AuditDeleteConfirmation = memo(function AuditDeleteConfirmation({ count, busy, onClose, onDelete }) {
  const [password, setPassword] = useState('');
  return <><DialogTitle>Delete {count} audit event(s)?</DialogTitle><DialogContent>
    <Typography>This permanently removes the selected audit events and their snapshots.</Typography>
    <TextField autoFocus fullWidth margin="normal" label="Delete password" type="password" autoComplete="off" value={password} disabled={busy} onChange={event => setPassword(event.target.value)} />
  </DialogContent><DialogActions><Button disabled={busy} onClick={onClose}>Cancel</Button><Button color="error" disabled={busy || !password} onClick={() => onDelete(password)}>Confirm delete</Button></DialogActions></>;
});

export default function DeleteAuditLogPage() {
  const [result, setResult] = useState({ rows: [], total: 0, summary: {}, charts: {} });
  const [metadata, setMetadata] = useState({ fields: [], options: {} });
  const [query, setQuery] = useState({ filters: [], fromdate: '', todate: '' });
  const [pagination, setPagination] = useState({ page: 0, pageSize: 25 });
  const [selection, setSelection] = useState([]), [loading, setLoading] = useState(false), [busy, setBusy] = useState(false);
  const [error, setError] = useState(''), [message, setMessage] = useState(''), [editor, setEditor] = useState(null), [details, setDetails] = useState(null), [deleting, setDeleting] = useState(null), [revision, setRevision] = useState(0);
  const detailRequest = useRef(0);
  useEffect(() => {
    const controller = new AbortController();
    ep1.get(`${base}/options`, { signal: controller.signal }).then(({ data }) => { if (!controller.signal.aborted) setMetadata(data); }).catch(err => { if (!controller.signal.aborted) setError(errorText(err)); });
    return () => controller.abort();
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError(''); setSelection([]);
    ep1.post(`${base}/search`, { ...query, page: pagination.page + 1, pageSize: pagination.pageSize }, { signal: controller.signal }).then(({ data }) => {
      if (controller.signal.aborted) return;
      if (pagination.page > 0 && !data.rows.length) { setPagination(previous => ({ ...previous, page: Math.max(0, Math.ceil(data.total / previous.pageSize) - 1) })); return; }
      setResult(data);
    }).catch(err => { if (!controller.signal.aborted) setError(errorText(err)); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [query, pagination, revision]);
  useEffect(() => () => { detailRequest.current += 1; }, []);
  const fields = useMemo(() => (metadata.fields?.length ? metadata.fields : auditFields.map(field => ({ field, label: label(field) }))).filter(field => operatorsFor(field).length), [metadata.fields]);
  const apply = useCallback(value => { setQuery(value); setPagination(previous => ({ ...previous, page: 0 })); }, []);
  const closeEditor = useCallback(() => setEditor(null), []);
  const openRecord = useCallback(async (row, edit, page = 1) => {
    const request = ++detailRequest.current;
    setBusy(true); setError('');
    try { const { data } = await ep1.get(`${base}/${encodeURIComponent(getId(row))}`, { params: { page, pageSize: 25 } }); if (request === detailRequest.current) { if (edit) setEditor({ ...data.row, id: getId(row) }); else setDetails(data); } }
    catch (err) { if (request === detailRequest.current) setError(errorText(err)); }
    finally { if (request === detailRequest.current) setBusy(false); }
  }, []);
  const save = useCallback(async payload => {
    setBusy(true); setError('');
    try { await ep1.post(`${base}/save`, payload); setEditor(null); setMessage('Audit event saved'); setRevision(value => value + 1); }
    catch (err) { setError(errorText(err)); }
    finally { setBusy(false); }
  }, []);
  const remove = async password => {
    setBusy(true); setError('');
    try { const { data } = await ep1.post(`${base}/delete`, { ids: deleting, password }); setDeleting(null); setSelection([]); setMessage(`${data.deletedCount} audit event(s) deleted`); setRevision(value => value + 1); }
    catch (err) { setError(errorText(err)); }
    finally { setBusy(false); }
  };
  const columns = useMemo(() => [{ field: 'actions', headerName: 'Actions', width: 145, sortable: false, renderCell: ({ row }) => <>
    <Tooltip title="Details"><span><IconButton aria-label={`Details ${getId(row)}`} disabled={busy} onClick={() => openRecord(row, false)}><Visibility /></IconButton></span></Tooltip>
    <Tooltip title="Edit"><span><IconButton aria-label={`Edit ${getId(row)}`} disabled={busy} onClick={() => openRecord(row, true)}><Edit /></IconButton></span></Tooltip>
    <Tooltip title="Delete"><span><IconButton aria-label={`Delete ${getId(row)}`} disabled={busy || loading} onClick={() => setDeleting([getId(row)])}><Delete /></IconButton></span></Tooltip>
  </> }, ...auditFields.map(field => ({ field, headerName: label(field), sortable: false, width: field === 'description' || field === 'route' ? 260 : 180, valueGetter: params => field === 'deletedat' ? dateDisplay(params.row[field]) : display(params.row[field]) }))], [busy, loading, openRecord]);
  return <MenuPageShell title="Delete audit log"><Box sx={{ p: { xs: 1, md: 3 }, minWidth: 0 }}>
    <Stack direction="row" gap={1} flexWrap="wrap" alignItems="center"><Typography variant="h5" sx={{ flexGrow: 1 }}>Delete audit log</Typography><Button startIcon={<Add />} disabled={busy} onClick={() => setEditor({})}>Add event</Button><Button startIcon={<Refresh />} disabled={loading || busy} onClick={() => setRevision(value => value + 1)}>Refresh</Button><Button color="error" startIcon={<Delete />} disabled={!selection.length || loading || busy} onClick={() => setDeleting(selection)}>Delete selected ({selection.length})</Button></Stack>
    <Snackbar open={!!error || !!message} anchorOrigin={{ vertical: 'top', horizontal: 'center' }} autoHideDuration={error ? null : 5000} onClose={(_, reason) => { if (reason !== 'clickaway') { setError(''); setMessage(''); } }}><Alert variant="filled" severity={error ? 'error' : 'success'} onClose={() => { setError(''); setMessage(''); }}>{error || message}</Alert></Snackbar>
    <Grid container spacing={2} sx={{ my: 1 }}>{['events', 'records', 'users', 'modules'].map((key, index) => <Grid item xs={6} md={3} key={key}><Box sx={{ border: '1px solid', borderColor: 'divider', borderTop: `3px solid ${['#16836b', '#2672b8', '#b44060', '#79631b'][index]}`, borderRadius: 1, p: 2 }}><Typography color="text.secondary">{label(key)}</Typography><Typography variant="h5">{result.summary?.[key] ?? 0}</Typography></Box></Grid>)}</Grid>
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0,1fr)', md: 'repeat(2,minmax(0,1fr))' }, gap: 2 }}><AuditChart title="By module" data={result.charts?.modules || []} color="#16836b" /><AuditChart title="Daily events" data={result.charts?.daily || []} color="#2672b8" /></Box>
    <AuditFilters fields={fields} options={metadata.options || {}} onApply={apply} disabled={loading || busy} />
    <AuditGrid rows={result.rows} rowCount={result.total} columns={columns} loading={loading} paginationModel={pagination} onPaginationModelChange={setPagination} rowSelectionModel={selection} onRowSelectionModelChange={setSelection} />
    <Dialog open={editor !== null} fullWidth maxWidth="lg" onClose={busy ? undefined : closeEditor}>{editor !== null && <AuditEditor initial={getId(editor) ? editor : null} busy={busy} onSave={save} onClose={closeEditor} />}</Dialog>
    <Dialog open={details !== null} fullWidth maxWidth="lg" onClose={() => { detailRequest.current += 1; setBusy(false); setDetails(null); }}>
      <DialogTitle>Deleted record snapshots</DialogTitle>
      <DialogContent>
        <Box sx={{ ...layout, mb: 2 }}>{auditFields.map(field => <Box key={field} sx={{ minWidth: 0, overflowWrap: 'anywhere' }}><Typography variant="caption" color="text.secondary">{label(field)}</Typography><Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{(field === 'deletedat' ? dateDisplay(details?.row?.[field]) : display(details?.row?.[field])) || '-'}</Typography></Box>)}</Box>
        <Typography variant="h6">Records ({details?.totalRecords ?? 0})</Typography>
        {details?.records?.length ? details.records.map((record, index) => <SnapshotRecord key={`${record.recordid}-${index}`} record={record} />) : <Typography>No captured snapshots</Typography>}
      </DialogContent>
      <DialogActions>
        <Button disabled={busy || !(details?.page > 1)} onClick={() => openRecord(details.row, false, details.page - 1)}>Previous</Button><Typography>Page {details?.page ?? 1}</Typography>
        <Button disabled={busy || !details || details.page * details.pageSize >= details.totalRecords} onClick={() => openRecord(details.row, false, details.page + 1)}>Next</Button>
        <Button onClick={() => { detailRequest.current += 1; setBusy(false); setDetails(null); }}>Close</Button>
      </DialogActions>
    </Dialog>
    <Dialog open={deleting !== null} onClose={busy ? undefined : () => setDeleting(null)}>{deleting !== null && <AuditDeleteConfirmation count={deleting.length} busy={busy} onClose={() => setDeleting(null)} onDelete={remove} />}</Dialog>
  </Box></MenuPageShell>;
}
