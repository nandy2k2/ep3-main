import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Autocomplete, Avatar, Box, Button, Dialog, DialogContent, DialogTitle, Grid, IconButton, LinearProgress, MenuItem, Snackbar, Stack, TextField, Typography } from '@mui/material';
import { Add, Close, Delete, Download, Edit, UploadFile } from '@mui/icons-material';
import { DataGrid, GridToolbar } from '@mui/x-data-grid';
import * as XLSX from 'xlsx';
import ep1 from '../api/ep1';
import global1 from './global1';
import MenuPageShell from './MenuPageShell';

const API = '/api/v2/student-data-upload-format-1';
export const format1Fields = {
  name: 'Name of the Student as per Qualifying Marksheet', regno: 'Regno', feecategory: 'Fees Category', gender: 'Gender',
  category: 'Category', dob: 'Birth Date', permanentaddress: 'Permanent Address', presentaddress: 'Present Address',
  contact: 'Contact Number', photo: 'Photo', abcid: 'ABC ID', aadhar: 'Aadhar'
};
const contextLabels = { academicyear: 'Academic year', program: 'Program', programcode: 'Program code', regulation: 'Regulation', semester: 'Semester', section: 'Section' };
const filterLabels = { ...format1Fields, ...contextLabels };
const errorText = error => error.response?.data?.message || error.response?.data?.msg || error.message || 'Unable to complete the request';
export const format1ImportPayload = (row, context, password) => {
  const { id, _id, rowNumber, sheet, error, ...values } = row;
  return { ...values, colid: global1.colid, context, defaultPassword: password };
};
const exportRows = rows => {
  const data = rows.map(row => Object.fromEntries(Object.entries(format1Fields).map(([field, label]) => [label, row[field] || ''])));
  const book = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(data), 'Students');
  XLSX.writeFile(book, 'student_data_format_1.xlsx');
};

const FilterValue = memo(function FilterValue({ field, value, filters, onChange }) {
  const [options, setOptions] = useState([]), [loading, setLoading] = useState(false), [error, setError] = useState('');
  const criteria = JSON.stringify(filters.filter(filter => filter.field !== field && filter.value));
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true); setError('');
      try {
        const response = await ep1.get(`${API}/filter-options`, { params: { colid: global1.colid, field, search: value, filters: criteria }, signal: controller.signal });
        if (!controller.signal.aborted) setOptions(response.data.options || []);
      } catch (err) { if (!controller.signal.aborted) { setOptions([]); setError(errorText(err)); } }
      finally { if (!controller.signal.aborted) setLoading(false); }
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [field, value, criteria]);
  return <Autocomplete freeSolo options={options} inputValue={value} loading={loading} sx={{ minWidth: 240 }} onInputChange={(_, next) => onChange(next)} renderInput={params => <TextField {...params} label="Contains" size="small" error={!!error} helperText={error || undefined}/>}/>;
});
export const Format1Filters = memo(function Format1Filters({ onLoad }) {
  const [filters, setFilters] = useState([{ field: 'regno', value: '' }]);
  return <Stack spacing={1}>{filters.map((filter, index) => <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} key={index}>
    <TextField select label="Filter field" size="small" sx={{ minWidth: 220 }} value={filter.field} onChange={event => setFilters(items => items.map((item, n) => n === index ? { field: event.target.value, value: '' } : item))}>{Object.entries(filterLabels).map(([field, label]) => <MenuItem key={field} value={field}>{label}</MenuItem>)}</TextField>
    <FilterValue field={filter.field} value={filter.value} filters={filters} onChange={value => setFilters(items => items.map((item, n) => n === index ? { ...item, value } : item))}/>
    <IconButton title="Remove filter" onClick={() => setFilters(items => items.filter((_, n) => n !== index))}><Delete/></IconButton>
  </Stack>)}<Stack direction="row" spacing={1}><Button startIcon={<Add/>} onClick={() => setFilters(items => [...items, { field: 'name', value: '' }])}>Add filter</Button><Button variant="contained" onClick={() => onLoad(filters)}>Load</Button></Stack></Stack>;
});

export const Format1Editor = memo(function Format1Editor({ row, onSave, onClose, busy, creating = false, context }) {
  const [draft, setDraft] = useState(row);
  const [photo, setPhoto] = useState(null);
  const [error, setError] = useState('');
  const [readingPhoto, setReadingPhoto] = useState(false);
  useEffect(() => { setDraft(row); setPhoto(null); setError(''); }, [row]);
  const choosePhoto = event => {
    const file = event.target.files?.[0]; event.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png'].includes(file.type) || file.size > 8 * 1024 * 1024) { setError('Choose a JPG or PNG up to 8 MB'); return; }
    const reader = new FileReader(); setReadingPhoto(true);
    reader.onload = () => { setPhoto({ base64: String(reader.result).split(',')[1] }); setError(''); setReadingPhoto(false); };
    reader.onerror = () => { setError('Unable to read the photo'); setReadingPhoto(false); }; reader.readAsDataURL(file);
  };
  const saveDraft = async () => {
    setError('');
    if (creating && (!draft.name?.trim() || !draft.regno?.trim() || !draft.contact?.trim())) { setError('Name, Regno and Contact Number are required'); return; }
    try { await onSave({ ...draft, embeddedPhoto: photo }); } catch (err) { setError(errorText(err)); }
  };
  return <Dialog open fullWidth maxWidth="md" onClose={busy ? undefined : onClose}><DialogTitle>{creating ? 'Add student' : 'Edit student'}<IconButton title="Close" onClick={onClose} disabled={busy} sx={{ float: 'right' }}><Close/></IconButton></DialogTitle><DialogContent>
    {creating && <Alert severity="info" sx={{ mb: 2 }}>{context?.academicyear} | {context?.program} ({context?.programcode}) | Regulation: {context?.regulation || '-'} | Semester: {context?.semester} | Section: {context?.section}</Alert>}
    <Grid container spacing={2} sx={{ pt: 1 }}>{Object.entries(format1Fields).map(([field, label]) => <Grid item xs={12} sm={6} key={field}><TextField fullWidth label={label} type={field === 'dob' ? 'date' : 'text'} InputLabelProps={field === 'dob' ? { shrink: true } : undefined} multiline={field.endsWith('address')} minRows={field.endsWith('address') ? 2 : undefined} value={draft[field] || ''} onChange={event => setDraft(value => ({ ...value, [field]: event.target.value }))}/></Grid>)}</Grid>
    {error && <Alert severity="error">{error}</Alert>}<Stack direction="row" spacing={1} sx={{ mt: 2 }}><Button component="label" disabled={busy || readingPhoto} startIcon={<UploadFile/>}>Upload photo<input hidden type="file" accept="image/jpeg,image/png" onChange={choosePhoto}/></Button>{photo && <Typography>Photo selected</Typography>}<Button disabled={busy || readingPhoto} variant="contained" onClick={saveDraft}>Save</Button><Button disabled={busy} onClick={onClose}>Cancel</Button></Stack>
  </DialogContent></Dialog>;
});

const ImportPanel = memo(function ImportPanel({ onDone, notify }) {
  const [programs, setPrograms] = useState([]), [master, setMaster] = useState('');
  const [choices, setChoices] = useState({ regulations: [], semesters: [], sections: [], institutionname: '' });
  const [context, setContext] = useState({ academicyear: '', program: '', programcode: '', regulation: '', semester: '', section: 'A' });
  const [password, setPassword] = useState(''), [file, setFile] = useState(null), [rows, setRows] = useState([]), [selected, setSelected] = useState([]);
  const [busy, setBusy] = useState(false), [progress, setProgress] = useState(null), [results, setResults] = useState([]);
  const [newStudent, setNewStudent] = useState(null);
  const failures = useMemo(() => results.filter(row => row.result === 'Failed'), [results]);
  const loadPrograms = useCallback(async () => {
    try {
      const response = await ep1.get('/api/v2/mprograms-management', { params: { colid: global1.colid } }); setPrograms(response.data.data || []);
      const options = await ep1.get(`${API}/options`, { params: { colid: global1.colid } });
      setChoices({ regulations: [], semesters: [], sections: [], institutionname: '', ...options.data });
    }
    catch (error) { notify(errorText(error), 'error'); }
  }, [notify]);
  useEffect(() => { loadPrograms(); }, [loadPrograms]);
  const years = useMemo(() => [...new Set(programs.map(program => program.year).filter(Boolean))], [programs]);
  const options = useMemo(() => [{ _id: 'add', program: '+ Add program' }, ...programs.filter(program => !context.academicyear || program.year === context.academicyear)], [programs, context.academicyear]);
  const addStudent = () => {
    if (!context.academicyear || !context.programcode || !context.semester || !context.section) { notify('Select academic year, program, semester and section first', 'warning'); return; }
    if (password.trim().length < 8) { notify('Enter an initial password of at least 8 characters', 'warning'); return; }
    setNewStudent(Object.fromEntries(Object.keys(format1Fields).map(field => [field, ''])));
  };
  const saveStudent = async draft => {
    setBusy(true);
    try {
      const response = await ep1.post(`${API}/save`, { ...format1ImportPayload(draft, context, password), createOnly: true });
      if (response.data.action !== 'Created') throw new Error(response.data.message || 'Server did not confirm student creation');
      setNewStudent(null); notify(`Student added: ${draft.regno}`, 'success'); onDone();
    } catch (error) { notify(errorText(error), 'error'); throw error; }
    finally { setBusy(false); }
  };
  const preview = async () => {
    if (!file) { notify('Select an enrollment workbook', 'warning'); return; }
    setBusy(true); setRows([]); setResults([]); setProgress(null);
    try {
      const form = new FormData(); form.append('file', file); form.append('colid', global1.colid);
      const response = await ep1.post(`${API}/preview`, form);
      setRows(response.data.rows); setSelected(response.data.rows.filter(row => !row.error).map(row => row.id));
      notify(response.data.warnings?.length ? response.data.warnings.join('; ') : `${response.data.rows.length} student rows mapped`, response.data.warnings?.length ? 'warning' : 'success');
    } catch (error) { notify(errorText(error), 'error'); } finally { setBusy(false); }
  };
  const upload = async () => {
    const chosen = rows.filter(row => selected.includes(row.id) && !row.error);
    if (!chosen.length) return;
    if (!context.academicyear || !context.programcode || !context.semester || !context.section) { notify('Select academic year, program, semester and section', 'warning'); return; }
    if (!window.confirm(`Import ${chosen.length} students? Existing students with the same colid and Regno will be updated.`)) return;
    setBusy(true); setProgress(0); const output = [];
    // Each row includes its own image; a failed row never shifts photos onto the next student.
    for (const row of chosen) {
      try {
        const response = await ep1.post(`${API}/save`, format1ImportPayload(row, context, password));
        if (!['Created', 'Updated'].includes(response.data.action)) throw new Error(response.data.message || 'Server did not confirm that this student was saved');
        output.push({ ...row, embeddedPhoto: undefined, result: response.data.action, saveError: '', photo: response.data.photo || row.photo });
      }
      catch (error) { output.push({ ...row, embeddedPhoto: undefined, result: 'Failed', saveError: errorText(error) }); }
      setProgress(Math.round(output.length / chosen.length * 100));
    }
    setResults(output); setSelected(output.filter(row => row.result === 'Failed').map(row => row.id)); setBusy(false);
    const failed = output.filter(row => !['Created', 'Updated'].includes(row.result)).length;
    notify(`Processed ${output.length}: ${output.length - failed} saved, ${failed} failed${failed ? `. ${output.find(row => row.saveError)?.saveError || ''}` : ''}`, failed ? 'error' : 'success'); onDone();
  };
  const columns = useMemo(() => [{ field: 'rowNumber', headerName: 'Excel row', width: 90 }, { field: 'result', headerName: 'Upload result', width: 120 }, { field: 'saveError', headerName: 'Error', minWidth: 320, renderCell: params => <Typography variant="body2" color="error">{params.value || params.row.error || ''}</Typography> }, ...Object.entries(format1Fields).map(([field, label]) => ({ field, headerName: label, minWidth: field.endsWith('address') ? 250 : 150, flex: 1, ...(field === 'photo' ? { renderCell: params => params.row.embeddedPhoto ? <Avatar variant="square" src={`data:image/jpeg;base64,${params.row.embeddedPhoto.base64}`}/> : params.value ? <Avatar src={params.value}/> : null } : {}) }))], []);
  return <Stack spacing={2}>
    <Typography variant="h6">Enrollment workbook</Typography><Box><Grid container spacing={2}>
      <Grid item xs={12} md={3}><Autocomplete freeSolo options={years} inputValue={context.academicyear} onInputChange={(_, value) => setContext(old => ({ ...old, academicyear: value, program: '', programcode: '' }))} renderInput={params => <TextField {...params} label="Academic year"/>}/></Grid>
      <Grid item xs={12} md={4}><Autocomplete options={options} value={options.find(option => option.programcode === context.programcode) || null} getOptionLabel={option => `${option.program || option.name || ''}${option.programcode ? ` (${option.programcode})` : ''}`} isOptionEqualToValue={(a,b) => a._id === b._id} onChange={(_, value) => value?._id === 'add' ? setMaster('/programmanagement') : setContext(old => ({ ...old, program: value?.program || value?.name || '', programcode: value?.programcode || '', department: value?.department || '' }))} renderInput={params => <TextField {...params} label="Program"/>}/></Grid>
      <Grid item xs={12} md={2}><TextField label="Program code" fullWidth value={context.programcode} InputProps={{ readOnly: true }}/></Grid>
      {['regulation', 'semester', 'section'].map(field => {
        const source = field === 'regulation' ? '/regulationmaster' : field === 'semester' ? '/semester-master' : '';
        return <Grid item xs={12} md={2} key={field}><Autocomplete freeSolo={field === 'section'} options={[...(source ? ['+ Add new'] : []), ...(choices[`${field}s`] || [])]} value={context[field] || null} onInputChange={(_, value, reason) => { if (field === 'section' && reason === 'input') setContext(old => ({ ...old, section: value })); }} onChange={(_, value) => value === '+ Add new' ? setMaster(source) : setContext(old => ({ ...old, [field]: value || '' }))} renderInput={params => <TextField {...params} label={contextLabels[field]}/>}/></Grid>;
      })}
      <Grid item xs={12} md={4}><TextField fullWidth label="Initial password for new students" type="password" value={password} onChange={event => setPassword(event.target.value)} autoComplete="new-password"/></Grid>
    </Grid></Box>
    <Alert severity="info">Imported student email: regno@{choices.institutionname ? choices.institutionname.toLowerCase().replace(/[^a-z0-9.-]/g, '').replace(/^[.-]+|[.-]+$/g, '') : 'institutionname'}. The institution name comes from Institution details, with spaces removed. Existing passwords are preserved.</Alert>
    <Box><Button variant="outlined" startIcon={<Add/>} disabled={busy} onClick={addStudent}>Add student</Button></Box>
    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} alignItems={{ sm: 'center' }}><Button component="label" startIcon={<UploadFile/>} disabled={busy}>Choose Excel<input aria-label="Enrollment workbook" hidden type="file" accept=".xlsx" onChange={event => { setFile(event.target.files?.[0] || null); setRows([]); setResults([]); }}/></Button><Typography>{file?.name || ''}</Typography><Button disabled={busy || !file} onClick={preview}>Preview</Button><Button variant="contained" disabled={busy || !selected.length} onClick={upload}>Upload selected ({selected.length})</Button></Stack>
    {busy && <Box><LinearProgress variant={progress === null ? 'indeterminate' : 'determinate'} value={progress || 0}/>{progress !== null && <Typography>{progress}%</Typography>}</Box>}
    {!!results.length && <Alert severity={failures.length ? 'error' : 'success'}>{results.length - failures.length} saved, {failures.length} failed.{failures.slice(0, 5).map(row => <Box key={row.id}>Row {row.rowNumber} ({row.regno}): {row.saveError}</Box>)}{failures.length > 5 && <Box>All remaining errors are shown in the Error column.</Box>}</Alert>}
    {!!rows.length && <Box sx={{ height: 430 }}><DataGrid rows={results.length ? results : rows} columns={columns} checkboxSelection disableRowSelectionOnClick isRowSelectable={params => !params.row.error && !busy} rowSelectionModel={selected} onRowSelectionModelChange={setSelected} getRowHeight={() => 'auto'} sx={{ '& .MuiDataGrid-cell': { whiteSpace: 'normal', py: 1, overflowWrap: 'anywhere' } }} slots={{ toolbar: GridToolbar }}/></Box>}
    <Dialog open={!!master} fullWidth maxWidth="xl" onClose={() => { setMaster(''); loadPrograms(); }}><DialogTitle>Add master entry<IconButton title="Close" sx={{ float: 'right' }} onClick={() => { setMaster(''); loadPrograms(); }}><Close/></IconButton></DialogTitle><DialogContent sx={{ p: 0, height: '75vh' }}>{master && <iframe title="Master entry" src={`${master}?embedded=1`} style={{ width: '100%', height: '100%', border: 0 }}/>}</DialogContent></Dialog>
    {newStudent && <Format1Editor row={newStudent} creating context={context} onSave={saveStudent} onClose={() => setNewStudent(null)} busy={busy}/>}
  </Stack>;
});

const StudentResults = memo(function StudentResults({ refresh, notify }) {
  const [rows, setRows] = useState([]), [total, setTotal] = useState(0), [filters, setFilters] = useState(null);
  const [pagination, setPagination] = useState({ page: 0, pageSize: 50 }), [selected, setSelected] = useState([]), [editing, setEditing] = useState(null), [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    if (filters === null) return;
    setBusy(true);
    try { const response = await ep1.get(API, { params: { colid: global1.colid, filters: JSON.stringify(filters), page: pagination.page, limit: pagination.pageSize } }); setRows(response.data.rows); setTotal(response.data.total); setSelected([]); }
    catch (error) { notify(errorText(error), 'error'); } finally { setBusy(false); }
  }, [filters, pagination, notify]);
  useEffect(() => { if (refresh && filters === null) { setFilters([]); return; } load(); }, [load, refresh, filters]);
  const applyFilters = useCallback(value => { setFilters(value); setPagination(old => ({ ...old, page: 0 })); }, []);
  const save = useCallback(async draft => {
    setBusy(true);
    try { await ep1.post(`${API}/save`, { ...draft, id: draft._id, colid: global1.colid }); setEditing(null); notify('Student updated', 'success'); await load(); }
    catch (error) { notify(errorText(error), 'error'); } finally { setBusy(false); }
  }, [load, notify]);
  const remove = useCallback(async ids => {
    if (!window.confirm(`Delete ${ids.length} selected student account(s)?`)) return;
    setBusy(true);
    try { await ep1.post(`${API}/delete`, { colid: global1.colid, ids }); notify('Students deleted', 'success'); await load(); }
    catch (error) { notify(errorText(error), 'error'); } finally { setBusy(false); }
  }, [load, notify]);
  const exportAll = async () => {
    setBusy(true);
    try {
      const result = []; let count = 0;
      do { const response = await ep1.get(API, { params: { colid: global1.colid, filters: JSON.stringify(filters || []), page: count++, limit: 500 } }); result.push(...response.data.rows); if (!response.data.rows.length || result.length >= response.data.total) break; } while (true);
      exportRows(result);
    } catch (error) { notify(errorText(error), 'error'); } finally { setBusy(false); }
  };
  const columns = useMemo(() => [{ field: 'actions', headerName: 'Actions', width: 100, sortable: false, renderCell: params => <><IconButton title={`Edit ${params.row.name}`} onClick={() => setEditing(params.row)}><Edit/></IconButton><IconButton title={`Delete ${params.row.name}`} onClick={() => remove([params.row._id])}><Delete/></IconButton></> }, ...Object.entries(format1Fields).map(([field, label]) => ({ field, headerName: label, minWidth: field.endsWith('address') ? 250 : 155, flex: 1, ...(field === 'photo' ? { renderCell: params => params.value ? <a href={params.value} target="_blank" rel="noreferrer"><Avatar variant="square" alt={params.row.name} src={params.value}/></a> : null } : {}) }))], [remove]);
  return <Stack spacing={2}><Typography variant="h6">Students</Typography><Format1Filters onLoad={applyFilters}/><Stack direction="row" spacing={1}><Button startIcon={<Download/>} disabled={busy || filters === null} onClick={exportAll}>Export filtered students</Button><Button startIcon={<Delete/>} color="error" disabled={busy || !selected.length} onClick={() => remove(selected)}>Delete selected ({selected.length})</Button></Stack>
    <Box sx={{ height: 600 }}><DataGrid getRowId={row => row._id} rows={rows} columns={columns} loading={busy} rowCount={total} paginationMode="server" paginationModel={pagination} onPaginationModelChange={setPagination} pageSizeOptions={[25,50,100]} checkboxSelection rowSelectionModel={selected} onRowSelectionModelChange={setSelected} disableRowSelectionOnClick getRowHeight={() => 'auto'} sx={{ '& .MuiDataGrid-cell': { whiteSpace: 'normal', py: 1, overflowWrap: 'anywhere' } }} slots={{ toolbar: GridToolbar }}/></Box>
    {editing && <Format1Editor row={editing} onSave={save} onClose={() => setEditing(null)} busy={busy}/>}</Stack>;
});

export default function StudentDataUploadFormat1Page() {
  const [refresh, setRefresh] = useState(0), [toast, setToast] = useState(null);
  const notify = useCallback((message, severity = 'success') => setToast({ message, severity }), []);
  const done = useCallback(() => setRefresh(value => value + 1), []);
  return <MenuPageShell title="Student data upload format 1"><Stack spacing={3} sx={{ p: { xs: 2, md: 3 } }}><Typography variant="h5" fontWeight={700}>Student data upload format 1</Typography><ImportPanel onDone={done} notify={notify}/><StudentResults refresh={refresh} notify={notify}/></Stack><Snackbar open={!!toast} autoHideDuration={7000} anchorOrigin={{ vertical: 'top', horizontal: 'center' }} onClose={() => setToast(null)}><Alert variant="filled" severity={toast?.severity || 'success'} onClose={() => setToast(null)} sx={{ maxWidth: 750 }}>{toast?.message}</Alert></Snackbar></MenuPageShell>;
}
