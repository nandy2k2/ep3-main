import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Autocomplete, Box, Button, Dialog, DialogContent, DialogTitle, FormControlLabel, Grid, IconButton, LinearProgress, Paper, Snackbar, Stack, Switch, TextField, Tooltip, Typography } from '@mui/material';
import { Close, Delete, Download, Edit, Refresh, Save, UploadFile } from '@mui/icons-material';
import { DataGrid, GridToolbar } from '@mui/x-data-grid';
import * as XLSX from 'xlsx';
import ep1 from '../api/ep1';
import global1 from './global1';
import MenuPageShell from './MenuPageShell';

const api = '/api/v2/roll-list-generator';
const components = ['theory', 'practical', 'iap', 'iat'];
const blank = { academicyear: '', examcode: '', branch: '', semester: '', course: '', coursecode: '', theory: 'Yes', practical: 'No', iap: 'No', iat: 'No' };
const labels = { theory: 'Theory', practical: 'Practical', iap: 'IAP', iat: 'IAT' };
const distinct = values => [...new Set(values.filter(Boolean))];
const CourseEditor = memo(function CourseEditor({ exams, branches, edit, onSave, onLoad, onUpload, onMaster, busy, onNotice }) {
  const [draft, setDraft] = useState(blank);
  useEffect(() => { if (edit) setDraft({ ...blank, ...edit, id: edit._id }); }, [edit]);
  const change = (field, value) => setDraft(previous => ({ ...previous, [field]: value }));
  const examOptions = useMemo(() => exams.filter(row => row.academicyear === draft.academicyear), [exams, draft.academicyear]);
  const valid = !!draft.academicyear && !!draft.examcode;
  const clearCourse = () => setDraft(previous => ({ ...previous, id: undefined, _id: undefined, course: '', coursecode: '' }));
  const save = async () => { if (await onSave(draft)) clearCourse(); };
  const upload = async file => {
    if (!file) return;
    try {
      const book = XLSX.read(await file.arrayBuffer(), { type: 'array' });
      const rows = book.SheetNames.flatMap(name => XLSX.utils.sheet_to_json(book.Sheets[name], { defval: '', raw: false })).map(row => Object.fromEntries(Object.entries(row).map(([key, value]) => [key.toLowerCase().replace(/[^a-z0-9]/g, ''), value])));
      await onUpload(draft, rows);
    } catch (error) { onNotice(error.message); }
  };
  const template = () => { const book = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet([{ branch: draft.branch || 'ME', semester: draft.semester || '7', course: 'Course title', coursecode: 'COURSE-101', theory: 'Yes', practical: 'Yes', iap: 'No', iat: 'No' }]), 'Exam courses'); XLSX.writeFile(book, 'Exam-courselist-template.xlsx'); };
  return <Paper variant="outlined" sx={{ p: 2 }}><Stack spacing={2}>
    <Grid container spacing={2} sx={{ ml: '-16px !important' }}>
      <Grid item xs={12} md={4}><Autocomplete options={['+ Add new', ...distinct(exams.map(row => row.academicyear)).sort().reverse()]} value={draft.academicyear || null} onChange={(_, value) => { if (value === '+ Add new') onMaster(); else setDraft(previous => ({ ...previous, academicyear: value || '', examcode: '' })); }} renderInput={params => <TextField {...params} label="Academic year" size="small" />} /></Grid>
      <Grid item xs={12} md={4}><Autocomplete options={[{ _id: 'add', examname: '+ Add new' }, ...examOptions]} value={examOptions.find(row => row.examcode === draft.examcode) || null} getOptionLabel={row => row._id === 'add' ? row.examname : `${row.examname || row.exam} (${row.examcode})`} isOptionEqualToValue={(a, b) => a._id === b._id} onChange={(_, row) => { if (row?._id === 'add') onMaster(); else change('examcode', row?.examcode || ''); }} renderInput={params => <TextField {...params} label="Exam" size="small" />} /></Grid>
      <Grid item xs={12} md={4}><TextField label="Exam code" size="small" fullWidth value={draft.examcode} InputProps={{ readOnly: true }} /></Grid>
      <Grid item xs={12} md={4}><Autocomplete freeSolo options={branches} inputValue={draft.branch} onInputChange={(_, value) => change('branch', value)} renderInput={params => <TextField {...params} label="Branch" size="small" />} /></Grid>
      <Grid item xs={12} md={4}><Autocomplete freeSolo options={Array.from({ length: 12 }, (_, i) => String(i + 1))} inputValue={draft.semester} onInputChange={(_, value) => change('semester', value)} renderInput={params => <TextField {...params} label="Semester" size="small" />} /></Grid>
      <Grid item xs={12} md={4}><TextField label="Course code" size="small" fullWidth value={draft.coursecode} onChange={event => change('coursecode', event.target.value)} /></Grid>
      <Grid item xs={12}><TextField label="Course" size="small" fullWidth value={draft.course} onChange={event => change('course', event.target.value)} /></Grid>
    </Grid>
    <Stack direction="row" useFlexGap flexWrap="wrap" spacing={2}>{components.map(field => <FormControlLabel key={field} label={`${labels[field]}: ${draft[field]}`} control={<Switch checked={draft[field] === 'Yes'} onChange={(_, checked) => change(field, checked ? 'Yes' : 'No')} />} />)}</Stack>
    <Stack direction="row" useFlexGap flexWrap="wrap" spacing={1}>
      <Button startIcon={<Save />} variant="contained" disabled={busy || !valid || !draft.branch || !draft.semester || !draft.course || !draft.coursecode} onClick={save}>{draft.id ? 'Update course' : 'Save course'}</Button>
      <Button startIcon={<Refresh />} disabled={busy || !valid} onClick={() => onLoad(draft)}>Load courses</Button>
      <Button disabled={busy} onClick={clearCourse}>New course</Button>
      <Button startIcon={<Download />} onClick={template}>Download template</Button>
      <Button component="label" startIcon={<UploadFile />} disabled={busy || !valid}>Bulk upload<input hidden type="file" accept=".xlsx,.xls" onChange={event => { upload(event.target.files?.[0]); event.target.value = ''; }} /></Button>
    </Stack>
  </Stack></Paper>;
});

const CourseGrid = memo(function CourseGrid({ rows, busy, onEdit, onDelete }) {
  const [selected, setSelected] = useState([]);
  const columns = useMemo(() => [
    { field: 'actions', headerName: 'Actions', width: 110, sortable: false, renderCell: params => <Tooltip title="Edit course"><IconButton aria-label={`Edit ${params.row.coursecode}`} onClick={() => onEdit(params.row)}><Edit /></IconButton></Tooltip> },
    ...['academicyear', 'exam', 'examcode', 'branch', 'semester', 'course', 'coursecode', ...components].map(field => ({ field, headerName: ({ academicyear: 'Academic year', examcode: 'Exam code', coursecode: 'Course code', ...labels })[field] || field.charAt(0).toUpperCase() + field.slice(1), width: field === 'course' || field === 'exam' ? 240 : 140, renderCell: params => <Typography fontSize={13} sx={{ whiteSpace: 'normal', overflowWrap: 'anywhere' }}>{params.value}</Typography> }))
  ], [onEdit]);
  return <Stack spacing={1}><Button sx={{ alignSelf: 'flex-start' }} color="error" startIcon={<Delete />} disabled={busy || !selected.length} onClick={() => { if (window.confirm('Delete selected exam courses?')) onDelete(selected); }}>Delete selected</Button><Box sx={{ height: 480 }}><DataGrid rows={rows} getRowId={row => row._id} columns={columns} checkboxSelection disableRowSelectionOnClick onRowSelectionModelChange={setSelected} getRowHeight={() => 'auto'} sx={{ '& .MuiDataGrid-cell': { py: 1 } }} slots={{ toolbar: GridToolbar }} pageSizeOptions={[25, 50, 100]} initialState={{ pagination: { paginationModel: { pageSize: 25 } } }} /></Box></Stack>;
});

function Content() {
  const [exams, setExams] = useState([]), [branches, setBranches] = useState([]), [rows, setRows] = useState([]), [edit, setEdit] = useState(null), [busy, setBusy] = useState(false), [notice, setNotice] = useState(''), [master, setMaster] = useState(false), [errors, setErrors] = useState([]);
  const [filter, setFilter] = useState(null);
  const options = useCallback(async () => { try { const response = await ep1.get(`${api}/options`, { params: { colid: global1.colid } }); setExams(response.data.exams || []); } catch (error) { setNotice(error.response?.data?.message || error.message); } }, []);
  useEffect(() => { options(); }, [options]);
  const loadRows = useCallback(async selection => {
    const params = { colid: global1.colid, academicyear: selection.academicyear, examcode: selection.examcode, branch: selection.branch, semester: selection.semester };
    const response = await ep1.get(`${api}/courses`, { params }); setRows(response.data.rows || []); setFilter(params);
    const opts = await ep1.get(`${api}/options`, { params }); setBranches(opts.data.branches || []);
  }, []);
  const load = useCallback(async selection => { setBusy(true); try { await loadRows(selection); } catch (error) { setNotice(error.response?.data?.message || error.message); } finally { setBusy(false); } }, [loadRows]);
  const save = useCallback(async draft => {
    setBusy(true); setErrors([]);
    try {
      const response = await ep1.post(`${api}/courses/save`, { ...draft, colid: global1.colid }); setErrors(response.data.errors || []);
      setNotice(`${response.data.saved} course saved`); if (response.data.saved) { await loadRows(draft); setEdit(null); return true; } return false;
    } catch (error) { setNotice(error.response?.data?.message || error.message); return false; } finally { setBusy(false); }
  }, [loadRows]);
  const upload = useCallback(async (draft, items) => {
    setBusy(true); setErrors([]); let saved = 0; const problems = [];
    try {
      if (!items.length) throw new Error('No courses found in workbook');
      for (let index = 0; index < items.length; index += 500) {
        const response = await ep1.post(`${api}/courses/save`, { colid: global1.colid, academicyear: draft.academicyear, examcode: draft.examcode, rows: items.slice(index, index + 500) }); saved += response.data.saved;
        problems.push(...(response.data.errors || []).map(error => ({ ...error, row: error.row + index })));
      }
      setErrors(problems); setNotice(`${saved} courses saved; ${problems.length} skipped`); await loadRows({ ...draft, branch: '', semester: '' });
    } catch (error) { setNotice(error.response?.data?.message || error.message); } finally { setBusy(false); }
  }, [loadRows]);
  const remove = useCallback(async ids => { setBusy(true); try { await ep1.post(`${api}/courses/delete`, { colid: global1.colid, ids }); if (filter) await loadRows(filter); setEdit(null); setNotice('Selected courses deleted'); } catch (error) { setNotice(error.response?.data?.message || error.message); } finally { setBusy(false); } }, [filter, loadRows]);
  const openMaster = useCallback(() => setMaster(true), []);
  return <Stack spacing={2} sx={{ p: 2 }}><Typography variant="h5">Exam courselist</Typography>{busy && <LinearProgress />}<CourseEditor exams={exams} branches={branches} edit={edit} onSave={save} onLoad={load} onUpload={upload} onMaster={openMaster} busy={busy} onNotice={setNotice} />
    {!!errors.length && <Alert severity="warning">{errors.map(error => <div key={error.row}>Row {error.row}: {error.message}</div>)}</Alert>}
    <CourseGrid rows={rows} busy={busy} onEdit={setEdit} onDelete={remove} />
    <Dialog open={master} fullWidth maxWidth="xl" onClose={() => { setMaster(false); options(); }}><DialogTitle>Create exam<Tooltip title="Close"><IconButton sx={{ float: 'right' }} onClick={() => { setMaster(false); options(); }}><Close /></IconButton></Tooltip></DialogTitle><DialogContent><Box component="iframe" title="Create exam" src="/conduct-exam-master?embedded=1" sx={{ width: '100%', height: '75vh', border: 0 }} /></DialogContent></Dialog>
    <Snackbar open={!!notice} onClose={() => setNotice('')} autoHideDuration={7000} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}><Alert onClose={() => setNotice('')} sx={{ bgcolor: '#163c35', color: '#fff' }}>{notice}</Alert></Snackbar>
  </Stack>;
}
export default function RollListExamCoursesPage() { return <MenuPageShell title="Exam courselist"><Content /></MenuPageShell>; }
