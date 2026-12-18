import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Autocomplete, Box, Button, Divider, Grid, IconButton, LinearProgress, Snackbar, Stack, TextField, Tooltip, Typography } from '@mui/material';
import { Delete, Download, Edit, Refresh, RestartAlt, Save, UploadFile } from '@mui/icons-material';
import { DataGrid, GridToolbar } from '@mui/x-data-grid';
import * as XLSX from 'xlsx';
import MenuPageShell from './MenuPageShell';
import api from '../api/ep1';
import global1 from './global1';
const root = '/api/v2/b-pharm-assessment';
const config = () => ({ headers: { Authorization: `Bearer ${global1.token}` } });
const unique = values => [...new Set(values.filter(Boolean))].sort((a, b) => String(a).localeCompare(String(b), undefined, { numeric: true }));
const blank = fields => ({ academicyear: '', regulation: '', programcode: '', semester: '', coursemapid: '', component: '', subcomponent: '', ...Object.fromEntries(fields.map(field => [field.name, field.name === 'noofquestions' ? 1 : 0])) });
export function BPharmAssessmentEditor({ options, initial, onSave, onReset, busy }) {
  const [draft, setDraft] = useState(() => initial || blank(options.numericFields));
  useEffect(() => { setDraft(initial || blank(options.numericFields)); }, [initial, options.numericFields]);
  const maps = useMemo(() => options.courses.filter(row => row.academicyear === draft.academicyear && row.regulation === draft.regulation), [options.courses, draft.academicyear, draft.regulation]);
  const programs = useMemo(() => {
    const codes = new Set(maps.map(row => row.programcode)), result = new Map();
    options.programs.filter(row => (!row.year || row.year === draft.academicyear) && codes.has(row.programcode)).forEach(row => { if (!result.has(row.programcode)) result.set(row.programcode, row); });
    return [...result.values()];
  }, [maps, options.programs, draft.academicyear]);
  const program = programs.find(row => row.programcode === draft.programcode) || null;
  const programMaps = useMemo(() => maps.filter(row => row.programcode === draft.programcode), [maps, draft.programcode]);
  const semesters = useMemo(() => unique(programMaps.map(row => row.semester)), [programMaps]);
  const courses = useMemo(() => programMaps.filter(row => row.semester === draft.semester), [programMaps, draft.semester]);
  const course = courses.find(row => row._id === draft.coursemapid) || null;
  const change = (key, value) => setDraft(previous => {
    const next = { ...previous, [key]: value };
    if (key === 'academicyear') Object.assign(next, { regulation: '', programcode: '', semester: '', coursemapid: '' });
    if (key === 'regulation') Object.assign(next, { programcode: '', semester: '', coursemapid: '' });
    if (key === 'programcode') Object.assign(next, { semester: '', coursemapid: '' });
    if (key === 'semester') next.coursemapid = '';
    return next;
  });
  const submit = async event => {
    event.preventDefault();
    const saved = await onSave({ ...draft, id: initial?._id, coursecode: course?.coursecode || '' });
    if (saved) setDraft(blank(options.numericFields));
  };
  return <Box component="form" onSubmit={submit}><Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>{initial ? 'Edit assessment setup' : 'Assessment setup'}</Typography><Grid container spacing={2}>
    <Grid item xs={12} sm={6} md={3}><Autocomplete options={options.years} value={draft.academicyear || null} onChange={(_, value) => change('academicyear', value || '')} renderInput={params => <TextField {...params} label="Academic year" required />} /></Grid>
    <Grid item xs={12} sm={6} md={3}><Autocomplete options={options.regulations} disabled={!draft.academicyear} value={draft.regulation || null} onChange={(_, value) => change('regulation', value || '')} renderInput={params => <TextField {...params} label="Regulation" required />} /></Grid>
    <Grid item xs={12} sm={6} md={4}><Autocomplete options={programs} disabled={!draft.regulation} value={program} isOptionEqualToValue={(a, b) => a.programcode === b.programcode} getOptionLabel={row => `${row.program} (${row.programcode})`} onChange={(_, value) => change('programcode', value?.programcode || '')} renderInput={params => <TextField {...params} label="Program" required />} /></Grid>
    <Grid item xs={12} sm={6} md={2}><TextField fullWidth label="Program code" value={draft.programcode} InputProps={{ readOnly: true }} /></Grid>
    <Grid item xs={12} sm={6} md={2}><Autocomplete options={semesters} disabled={!draft.programcode} value={draft.semester || null} onChange={(_, value) => change('semester', value || '')} renderInput={params => <TextField {...params} label="Semester" required />} /></Grid>
    <Grid item xs={12} sm={6} md={7}><Autocomplete options={courses} disabled={!draft.semester} value={course} isOptionEqualToValue={(a, b) => a._id === b._id} getOptionLabel={row => `${row.course} (${row.coursecode})${row.coursetype ? ` · ${row.coursetype}` : ''}${row.subject ? ` · ${row.subject}` : ''}`} onChange={(_, value) => change('coursemapid', value?._id || '')} renderInput={params => <TextField {...params} label="Course" required />} /></Grid>
    <Grid item xs={12} sm={6} md={3}><TextField fullWidth label="Course code" value={course?.coursecode || ''} InputProps={{ readOnly: true }} /></Grid>
    <Grid item xs={12} sm={6} md={4}><TextField fullWidth required label="Component" value={draft.component} onChange={event => change('component', event.target.value)} /></Grid>
    <Grid item xs={12} sm={6} md={4}><TextField fullWidth required label="Subcomponent" value={draft.subcomponent} onChange={event => change('subcomponent', event.target.value)} /></Grid>
    {options.numericFields.map(field => <Grid item xs={12} sm={6} md={4} key={field.name}><TextField fullWidth required type="number" label={field.label} value={draft[field.name]} inputProps={{ min: field.min, max: field.max, step: field.integer ? 1 : 'any' }} onChange={event => change(field.name, event.target.value)} /></Grid>)}
  </Grid><Stack direction="row" spacing={1} sx={{ mt: 2 }}><Button type="submit" variant="contained" startIcon={<Save />} disabled={busy || !course}>{initial ? 'Update' : 'Save'}</Button><Button startIcon={<RestartAlt />} disabled={busy} onClick={() => { setDraft(blank(options.numericFields)); onReset(); }}>Clear</Button></Stack></Box>;
}
const Results = memo(function Results({ rows, fields, onEdit, onDelete, selected, onSelect, busy }) {
  const columns = useMemo(() => [
    { field: 'actions', headerName: 'Actions', width: 100, sortable: false, filterable: false, disableExport: true, renderCell: ({ row }) => <Stack direction="row"><Tooltip title="Edit"><IconButton aria-label="Edit assessment" disabled={busy} size="small" onClick={() => onEdit(row)}><Edit fontSize="small" /></IconButton></Tooltip><Tooltip title="Delete"><IconButton aria-label="Delete assessment" disabled={busy} size="small" onClick={() => onDelete([row._id])}><Delete fontSize="small" /></IconButton></Tooltip></Stack> },
    ...Object.entries({ academicyear: 'Academic year', regulation: 'Regulation', program: 'Program', programcode: 'Program code', semester: 'Semester', course: 'Course', coursecode: 'Course code', component: 'Component', subcomponent: 'Subcomponent' }).map(([field, headerName]) => ({ field, headerName, minWidth: ['course', 'program', 'subcomponent'].includes(field) ? 200 : 140 })),
    ...fields.map(field => ({ field: field.name, headerName: field.label, minWidth: 170, type: 'number' }))
  ], [fields, onEdit, onDelete, busy]);
  return <Box sx={{ height: 560 }}><DataGrid rows={rows} columns={columns} getRowId={row => row._id} loading={busy} checkboxSelection disableRowSelectionOnClick rowSelectionModel={selected} onRowSelectionModelChange={onSelect} getRowHeight={() => 'auto'} sx={{ '& .MuiDataGrid-cell': { py: 1, whiteSpace: 'normal', overflowWrap: 'anywhere' } }} slots={{ toolbar: GridToolbar }} slotProps={{ toolbar: { showQuickFilter: true } }} initialState={{ pagination: { paginationModel: { pageSize: 25 } } }} pageSizeOptions={[10, 25, 50, 100]} /></Box>;
});
export default function BPharmAssessmentPage() {
  const [options, setOptions] = useState(null), [rows, setRows] = useState([]), [initial, setInitial] = useState(null), [selected, setSelected] = useState([]), [busy, setBusy] = useState(false), [notice, setNotice] = useState(null), [progress, setProgress] = useState(null), [errors, setErrors] = useState([]);
  const notify = useCallback((message, severity = 'error') => setNotice({ message, severity }), []);
  const edit = useCallback(row => { setInitial(row); window.scrollTo({ top: 0, behavior: 'smooth' }); }, []);
  const reset = useCallback(() => setInitial(null), []);
  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      setBusy(true);
      try {
        const [masters, data] = await Promise.all([api.get(`${root}/options`, { ...config(), signal: controller.signal }), api.get(root, { ...config(), signal: controller.signal })]);
        if (!controller.signal.aborted) { setOptions(masters.data); setRows(data.data.data || []); }
      } catch (error) { if (!controller.signal.aborted) notify(error.response?.data?.message || 'Unable to load assessment setup'); }
      finally { if (!controller.signal.aborted) setBusy(false); }
    };
    load(); return () => controller.abort();
  }, [notify]);
  const loadRows = async () => {
    setBusy(true);
    try { const result = await api.get(root, config()); setRows(result.data.data || []); setSelected([]); }
    catch (error) { notify(error.response?.data?.message || 'Unable to load records'); }
    finally { setBusy(false); }
  };
  const save = async values => {
    setBusy(true); setProgress(null);
    try {
      const result = await api.post(`${root}/save`, values, config()), row = result.data.data;
      setRows(previous => previous.some(item => item._id === row._id) ? previous.map(item => item._id === row._id ? row : item) : [row, ...previous]);
      setInitial(null); notify('Assessment setup saved', 'success'); return true;
    } catch (error) { notify(error.response?.data?.message || 'Unable to save assessment setup'); return false; }
    finally { setBusy(false); }
  };
  const remove = useCallback(async ids => {
    if (ids.length > 200) return notify('Select at most 200 records per deletion');
    if (!window.confirm(`Delete ${ids.length} assessment setup record(s)?`)) return;
    setBusy(true); setProgress(null);
    try { await api.post(`${root}/delete`, { ids }, config()); setRows(previous => previous.filter(row => !ids.includes(row._id))); setInitial(previous => previous && ids.includes(previous._id) ? null : previous); setSelected([]); notify('Assessment setup deleted', 'success'); }
    catch (error) { notify(error.response?.data?.message || error.message || 'Unable to delete records'); }
    finally { setBusy(false); }
  }, [notify]);
  const download = (data, filename) => { const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data), 'Assessment setup'); XLSX.writeFile(wb, filename); };
  const upload = async event => {
    const file = event.target.files?.[0]; event.target.value = ''; if (!file) return;
    setBusy(true); setProgress(null); setErrors([]);
    try {
      const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' }), input = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
      if (!input.length) throw Error('The uploaded sheet has no records');
      let saved = 0, failed = 0; const rowErrors = [];
      for (let offset = 0; offset < input.length; offset += 50) {
        const batch = input.slice(offset, offset + 50), result = await api.post(`${root}/bulk`, { rows: batch }, config());
        saved += result.data.saved || 0; failed += result.data.failed || 0;
        rowErrors.push(...(result.data.errors || []).map(error => ({ row: offset + error.row, message: error.message })));
        setErrors([...rowErrors]); setProgress({ processed: Math.min(offset + batch.length, input.length), total: input.length, saved, failed });
      }
      const result = await api.get(root, config()); setRows(result.data.data || []); setSelected([]); notify(`${saved} saved, ${failed} failed`, failed ? 'warning' : 'success');
    } catch (error) { notify(error.response?.data?.message || error.message || 'Unable to upload records'); }
    finally { setBusy(false); }
  };
  return <MenuPageShell title="B Pharm Assessment setup"><Stack spacing={3} sx={{ p: { xs: 2, md: 3 } }}>{busy && <LinearProgress />}
    {options && <BPharmAssessmentEditor options={options} initial={initial} onSave={save} onReset={reset} busy={busy} />}
    <Divider />
    <Stack direction="row" gap={1} flexWrap="wrap"><Button startIcon={<Refresh />} disabled={busy} onClick={loadRows}>Load</Button><Button startIcon={<Download />} disabled={!options || busy} onClick={() => download([options.template], 'b_pharm_assessment_template.xlsx')}>Template</Button><Button component="label" startIcon={<UploadFile />} disabled={!options || busy}>Bulk upload<input aria-label="Bulk upload file" type="file" hidden accept=".xlsx,.xls,.csv" onChange={upload} /></Button><Button startIcon={<Download />} disabled={!rows.length || busy} onClick={() => download(rows.map(row => Object.fromEntries(Object.keys(options.template).map(key => [key, key === 'id' ? row._id : row[key] ?? '']))), 'b_pharm_assessment.xlsx')}>Export Excel</Button><Button startIcon={<Delete />} color="error" disabled={!selected.length || busy} onClick={() => remove(selected)}>Delete selected</Button></Stack>
    {progress && <Box><LinearProgress variant="determinate" value={progress.processed / progress.total * 100} /><Typography variant="body2">{Math.round(progress.processed / progress.total * 100)}% · {progress.processed}/{progress.total} processed · {progress.saved} saved · {progress.failed} failed</Typography></Box>}
    {!!errors.length && <Alert severity="warning"><Box sx={{ maxHeight: 150, overflowY: 'auto' }}>{errors.slice(0, 100).map(error => <Typography key={error.row} variant="body2">Row {error.row}: {error.message}</Typography>)}</Box>{errors.length > 100 && <Button onClick={() => download(errors, 'b_pharm_upload_errors.xlsx')}>Download all errors</Button>}</Alert>}
    {options && <Results rows={rows} fields={options.numericFields} onEdit={edit} onDelete={remove} selected={selected} onSelect={setSelected} busy={busy} />}
  </Stack><Snackbar key={notice?.message || ''} open={Boolean(notice)} autoHideDuration={6000} onClose={(_, reason) => { if (reason !== 'clickaway') setNotice(null); }} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}><Alert severity={notice?.severity || 'success'} onClose={() => setNotice(null)}>{notice?.message}</Alert></Snackbar></MenuPageShell>;
}
