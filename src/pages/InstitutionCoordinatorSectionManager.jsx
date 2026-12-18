import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Autocomplete, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Grid, IconButton, LinearProgress, MenuItem, Snackbar, Stack, TextField, Tooltip, Typography } from '@mui/material';
import { Add, Close, Delete, Download, Edit, Refresh, Save, UploadFile } from '@mui/icons-material';
import { DataGrid, GridToolbar } from '@mui/x-data-grid';
import * as XLSX from 'xlsx';
import api from '../api/ep1';
import global1 from './global1';
const root = '/api/v2/institution-coordinator-dashboard/sections';
const config = () => ({ headers: { Authorization: `Bearer ${global1.token}` } });

function FacultyPicker({ value, onChange, scope, required }) {
  const [search, setSearch] = useState(''), [options, setOptions] = useState([]), [busy, setBusy] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setBusy(true);
      try { const result = await api.get(`${root}/faculty`, { ...config(), params: { ...scope, search }, signal: controller.signal }); if (!controller.signal.aborted) setOptions(result.data.data || []); }
      catch { if (!controller.signal.aborted) setOptions([]); }
      finally { if (!controller.signal.aborted) setBusy(false); }
    }, 300);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [search, scope]);
  const selected = options.find(row => row.email === value) || (value ? { email: value, name: '' } : null);
  return <Autocomplete options={selected && !options.some(row => row.email === value) ? [selected, ...options] : options} value={selected} loading={busy} filterOptions={items => items} isOptionEqualToValue={(a, b) => a.email === b.email} getOptionLabel={row => row.name ? `${row.name} (${row.email})` : row.email} onChange={(_, item) => onChange(item?.email || '')} onInputChange={(_, text, reason) => { if (reason === 'input' || reason === 'clear') setSearch(text); }} renderInput={params => <TextField {...params} label="Faculty" required={required} />} />;
}
export function CoordinatorSectionEditor({ fields, initial, options, scope, kind, onSave, onCancel, onError, busy }) {
  const [draft, setDraft] = useState(() => Object.fromEntries(fields.map(field => {
    const value = initial?.[field.name] ?? field.default ?? '';
    return [field.name, field.type === 'date' && value ? String(value).slice(0, 10) : value];
  })));
  const [uploading, setUploading] = useState('');
  const change = (field, value) => setDraft(previous => ({ ...previous, [field]: value }));
  const upload = async (field, file) => {
    if (!file) return; setUploading(field.name);
    try {
      const body = new FormData(); body.append('assignmentid', scope.assignmentid); body.append('courseid', scope.courseid); body.append('file', file);
      const result = await api.post(`${root}/${kind}/upload`, body, config());
      change(field.name, result.data.url);
      if (field.name === 'sourcefilelink') change('sourcefilename', file.name);
    } catch (error) { onError(error.response?.data?.message || 'Unable to upload document'); }
    finally { setUploading(''); }
  };
  return <Box component="form" onSubmit={event => { event.preventDefault(); onSave({ ...draft, id: initial?._id }); }} sx={{ borderBottom: '1px solid #dfe5e9', pb: 2, mb: 2 }}><Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2 }}>{initial ? 'Edit entry' : 'New entry'}</Typography><Grid container spacing={2}>{fields.map(field => <Grid item xs={12} sm={['multiline', 'json'].includes(field.type) ? 12 : 6} md={['multiline', 'json'].includes(field.type) ? 12 : 4} key={field.name}>
    {field.reference === 'faculty' ? <FacultyPicker value={draft[field.name]} onChange={value => change(field.name, value)} required={field.required} scope={scope} /> : field.type === 'reference' ? <Autocomplete options={options[field.reference] || []} value={(options[field.reference] || []).find(row => row._id === draft[field.name]) || null} isOptionEqualToValue={(a, b) => a._id === b._id} getOptionLabel={row => row.title || row._id} onChange={(_, row) => change(field.name, row?._id || '')} renderInput={params => <TextField {...params} label={field.label} required={field.required} />} /> : <TextField fullWidth label={field.label} required={field.required} value={draft[field.name]} onChange={event => change(field.name, event.target.value)} select={field.type === 'select'} type={['number', 'date', 'url'].includes(field.type) ? field.type : 'text'} multiline={['multiline', 'json'].includes(field.type)} minRows={field.type === 'json' ? 4 : field.type === 'multiline' ? 3 : undefined} InputLabelProps={field.type === 'date' ? { shrink: true } : undefined} inputProps={field.type === 'number' ? { min: field.min, max: field.max, step: field.integer ? 1 : 'any' } : undefined}>{field.type === 'select' ? field.options.map(value => <MenuItem key={value} value={value}>{value || 'None'}</MenuItem>) : undefined}</TextField>}
    {field.upload && <Button size="small" component="label" startIcon={<UploadFile />} disabled={Boolean(uploading) || busy} sx={{ mt: .5 }}>{uploading === field.name ? 'Uploading…' : 'Upload to AWS'}<input hidden type="file" onChange={event => { const file = event.target.files?.[0]; event.target.value = ''; upload(field, file); }} /></Button>}
  </Grid>)}</Grid><Stack direction="row" spacing={1} sx={{ mt: 2 }}><Button type="submit" variant="contained" startIcon={<Save />} disabled={busy || Boolean(uploading)}>Save</Button><Button onClick={onCancel} disabled={busy || Boolean(uploading)}>Cancel</Button></Stack></Box>;
}
const Results = memo(function Results({ rows, fields, options, selected, onSelect, onEdit, onDelete, busy }) {
  const columns = useMemo(() => [
    { field: 'actions', headerName: 'Actions', width: 102, sortable: false, filterable: false, renderCell: ({ row }) => <Stack direction="row"><Tooltip title="Edit"><IconButton aria-label="Edit entry" size="small" disabled={busy} onClick={() => onEdit(row)}><Edit fontSize="small" /></IconButton></Tooltip><Tooltip title="Delete"><IconButton aria-label="Delete entry" size="small" disabled={busy} onClick={() => onDelete([row._id])}><Delete fontSize="small" /></IconButton></Tooltip></Stack> },
    ...fields.map(field => ({ field: field.name, headerName: field.label, minWidth: field.type === 'multiline' ? 260 : 150, flex: field.type === 'multiline' ? 1 : undefined, valueFormatter: ({ value }) => field.type === 'reference' && value ? field.reference === 'faculty' ? value : (options[field.reference] || []).find(row => row._id === value)?.title || value : value, renderCell: field.type === 'url' ? ({ value }) => /^https?:\/\//i.test(value || '') ? <a href={value} target="_blank" rel="noreferrer">Open document</a> : null : undefined }))
  ], [fields, options, onEdit, onDelete, busy]);
  return <Box sx={{ height: 430 }}><DataGrid rows={rows} columns={columns} getRowId={row => row._id} loading={busy} checkboxSelection disableRowSelectionOnClick rowSelectionModel={selected} onRowSelectionModelChange={onSelect} getRowHeight={() => 'auto'} sx={{ '& .MuiDataGrid-cell': { whiteSpace: 'normal', overflowWrap: 'anywhere', py: 1 } }} slots={{ toolbar: GridToolbar }} slotProps={{ toolbar: { showQuickFilter: true } }} pageSizeOptions={[10, 25, 50, 100]} initialState={{ pagination: { paginationModel: { pageSize: 25 } } }} /></Box>;
});
export default function InstitutionCoordinatorSectionManager({ kind, program, course, onClose, onChanged, onSection }) {
  const scope = useMemo(() => ({ assignmentid: program._id, courseid: course._id }), [program._id, course._id]);
  const [data, setData] = useState(null), [editor, setEditor] = useState(null), [selected, setSelected] = useState([]), [busy, setBusy] = useState(false), [notice, setNotice] = useState(null), [progress, setProgress] = useState(null), [errors, setErrors] = useState([]);
  const mounted = useRef(true), cancel = useRef(false), controller = useRef(null), editorVersion = useRef(0);
  const notify = useCallback((text, severity = 'error') => setNotice({ text, severity }), []);
  const load = useCallback(async () => {
    controller.current?.abort(); const request = new AbortController(); controller.current = request;
    const result = await api.get(`${root}/${kind}`, { ...config(), params: scope, signal: request.signal });
    if (mounted.current && !request.signal.aborted) { setData(result.data); setSelected([]); }
  }, [kind, scope]);
  useEffect(() => { mounted.current = true; setData(null); setEditor(null); setProgress(null); setErrors([]); load().catch(error => { if (mounted.current) notify(error.response?.data?.message || 'Unable to load course section'); }); return () => { mounted.current = false; cancel.current = true; controller.current?.abort(); }; }, [load, notify]);
  const afterChange = async () => { await load(); await onChanged(); };
  const save = async values => {
    setBusy(true); setProgress(null);
    try { await api.post(`${root}/${kind}/save`, { ...values, ...scope }, config()); setEditor(null); notify('Entry saved', 'success'); await afterChange(); }
    catch (error) { notify(error.response?.data?.message || 'Unable to save or refresh entry'); }
    finally { if (mounted.current) setBusy(false); }
  };
  const remove = useCallback(async ids => {
    if (ids.length > 200) return notify('Select at most 200 entries per deletion');
    if (!window.confirm(`Delete ${ids.length} selected entr${ids.length === 1 ? 'y' : 'ies'}?`)) return;
    setBusy(true); setProgress(null);
    try { await api.post(`${root}/${kind}/delete`, { ...scope, ids }, config()); await load(); await onChanged(); notify('Entries deleted', 'success'); }
    catch (error) { notify(error.response?.data?.message || error.message || 'Unable to delete entries'); }
    finally { if (mounted.current) setBusy(false); }
  }, [kind, scope, load, onChanged, notify]);
  const edit = useCallback(row => setEditor({ initial: row, key: ++editorVersion.current }), []);
  const template = () => {
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([data.template]), 'Template'); XLSX.writeFile(wb, `${kind}_course_template.xlsx`);
  };
  const exportRows = () => {
    const rows = data.data.map(row => ({ id: row._id, ...Object.fromEntries(data.fields.map(field => [field.name, row[field.name] ?? ''])) }));
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'Data'); XLSX.writeFile(wb, `${kind}_course_data.xlsx`);
  };
  const bulk = async event => {
    const file = event.target.files?.[0]; event.target.value = ''; if (!file) return;
    setBusy(true); setProgress(null); cancel.current = false; setErrors([]);
    try {
      const wb = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: true });
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' }).map(row => Object.fromEntries(Object.entries(row).map(([key, value]) => [key, value instanceof Date ? value.toISOString().slice(0, 10) : value])));
      if (!rows.length || rows.length > 10000) throw Error('Upload between 1 and 10,000 rows');
      let processed = 0, saved = 0, failed = 0; const rowErrors = [];
      setProgress({ total: rows.length, processed, saved, failed });
      for (let offset = 0; offset < rows.length && !cancel.current; offset += 50) {
        const batch = rows.slice(offset, offset + 50);
        const result = await api.post(`${root}/${kind}/bulk`, { ...scope, rows: batch }, config());
        saved += result.data.saved || 0; failed += result.data.failed || 0; processed += batch.length;
        rowErrors.push(...(result.data.errors || []).map(error => ({ row: offset + error.row, message: error.message })));
        if (mounted.current) { setProgress({ total: rows.length, processed, saved, failed }); setErrors([...rowErrors]); }
      }
      if (mounted.current) { setErrors(rowErrors); notify(`${cancel.current ? 'Stopped' : 'Upload complete'}: ${saved} saved, ${failed} failed`, failed ? 'warning' : 'success'); await afterChange(); }
    } catch (error) { if (mounted.current) notify(error.response?.data?.message || error.message || 'Unable to upload'); }
    finally { if (mounted.current) setBusy(false); }
  };
  const close = () => { if (!busy) onClose(); };
  return <Dialog open onClose={close} maxWidth="lg" fullWidth PaperProps={{ sx: { borderRadius: 2 } }}><DialogTitle component="div" sx={{ fontSize: 20, fontWeight: 700, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>{data?.title || 'Course section'}<IconButton aria-label="Close section" disabled={busy} onClick={close}><Close /></IconButton></DialogTitle><DialogContent>
    <Stack direction="row" gap={1} flexWrap="wrap" sx={{ mb: 2 }}>{[program.academicyear, program.regulation, `${program.program} (${program.programcode})`, `Year/Sem ${course.semester}`, `${course.course} (${course.coursecode})`, course.coursetype].map((value, index) => <Chip size="small" key={index} label={value} />)}</Stack>
    {(busy || !data) && <LinearProgress sx={{ mb: 2 }} />}
    {data && <>
      <Stack direction="row" gap={1} flexWrap="wrap" sx={{ mb: 2 }}><Button startIcon={<Add />} variant="contained" disabled={busy} onClick={() => edit(null)}>Add entry</Button><Button startIcon={<Download />} onClick={template} disabled={busy}>Template</Button><Button component="label" startIcon={<UploadFile />} disabled={busy}>Bulk upload<input aria-label="Bulk upload file" hidden type="file" accept=".xlsx,.xls,.csv" onChange={bulk} /></Button><Button startIcon={<Download />} onClick={exportRows} disabled={busy || !data.data.length}>Export</Button><Button color="error" startIcon={<Delete />} disabled={busy || !selected.length} onClick={() => remove(selected)}>Delete selected</Button><Tooltip title="Refresh section"><IconButton aria-label="Refresh section" disabled={busy} onClick={() => load().catch(error => notify(error.message))}><Refresh /></IconButton></Tooltip></Stack>
      {kind === 'sequence' && !data.options.lessons?.length && <Alert severity="info" sx={{ mb: 2 }} action={<Button onClick={() => onSection('lessonplan')}>Lesson plan</Button>}>Add a lesson plan before adding sequence items.</Alert>}
      {editor && <CoordinatorSectionEditor key={`${kind}-${editor.key}`} kind={kind} fields={data.fields} initial={editor.initial} options={data.options} scope={scope} busy={busy} onSave={save} onCancel={() => setEditor(null)} onError={notify} />}
      {progress && <Box sx={{ mb: 2 }}><LinearProgress variant="determinate" value={progress.processed / progress.total * 100} /><Stack direction="row" justifyContent="space-between" alignItems="center"><Typography variant="body2">{Math.round(progress.processed / progress.total * 100)}% · {progress.processed}/{progress.total} processed · {progress.saved} saved · {progress.failed} failed</Typography>{busy && <Button onClick={() => { cancel.current = true; }}>Stop after batch</Button>}</Stack></Box>}
      {!!errors.length && <Alert severity="warning" sx={{ mb: 2 }}><Box sx={{ maxHeight: 150, overflowY: 'auto' }}>{errors.slice(0, 100).map(error => <Typography variant="body2" key={error.row}>Row {error.row}: {error.message}</Typography>)}</Box>{errors.length > 100 && <Button size="small" startIcon={<Download />} onClick={() => { const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(errors), 'Errors'); XLSX.writeFile(wb, `${kind}_upload_errors.xlsx`); }}>Download all {errors.length} errors</Button>}</Alert>}
      <Results rows={data.data} fields={data.fields} options={data.options} selected={selected} onSelect={setSelected} onEdit={edit} onDelete={remove} busy={busy} />
    </>}
  </DialogContent><DialogActions><Button onClick={close} disabled={busy}>Close</Button></DialogActions><Snackbar open={Boolean(notice)} autoHideDuration={6000} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }} onClose={() => setNotice(null)}><Alert severity={notice?.severity || 'success'} onClose={() => setNotice(null)}>{notice?.text}</Alert></Snackbar></Dialog>;
}
