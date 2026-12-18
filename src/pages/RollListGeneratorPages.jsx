import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { Autocomplete, Alert, Box, Button, Dialog, DialogContent, DialogTitle, Grid, IconButton, LinearProgress, Paper, Snackbar, Stack, TextField, Typography } from '@mui/material';
import { Close, Delete, Download, Save, UploadFile } from '@mui/icons-material';
import { DataGrid, GridToolbar } from '@mui/x-data-grid';
import * as XLSX from 'xlsx';
import MenuPageShell from './MenuPageShell';
import ep1 from '../api/ep1';
import global1 from './global1';

export const rollFields = [['tabname', 'Tab Name'], ['course', 'Course'], ['semesteryear', 'Semester/Year'], ['status', 'Status'], ['submissiondate', 'Submission Date'], ['branch', 'Branch'], ['sno', 'S No'], ['regno', 'Enrollment No.'], ['student', 'Name of Student'], ['fathername', "Father's Name"], ['subjectcode', 'Subject Code'], ['receiptno', 'Receipt No.'], ['receiptdate', 'Receipt Date'], ['feeasgiven', 'Fee (as given)'], ['totalfee', 'Total Fee (Rs.)'], ['remark', 'Remark'], ['batch', 'Batch']];
const api = '/api/v2/roll-list-generator';
const normalize = value => String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const unique = values => [...new Set(values.filter(Boolean))];
const columns = rollFields.map(([field, headerName]) => ({ field, headerName, width: field === 'student' || field === 'remark' ? 230 : 160, editable: true, renderCell: params => <Typography fontSize={13} sx={{ whiteSpace: 'normal', overflowWrap: 'anywhere' }}>{params.value}</Typography> }));
const Results = memo(function Results({ rows, onRows, onSave, onDelete, busy }) {
  const [selected, setSelected] = useState([]);
  return <Stack spacing={1}><Stack direction="row" spacing={1}><Button startIcon={<Save />} disabled={busy || !rows.length} onClick={() => onSave(rows)}>Save rows</Button><Button color="error" startIcon={<Delete />} disabled={busy || !selected.length} onClick={() => { if (window.confirm('Delete selected uploaded rows?')) onDelete(selected); }}>Delete selected</Button></Stack><Box sx={{ height: 480 }}><DataGrid rows={rows} columns={columns} checkboxSelection disableRowSelectionOnClick rowSelectionModel={selected} onRowSelectionModelChange={setSelected} processRowUpdate={row => { onRows(previous => previous.map(item => item.id === row.id ? row : item)); return row; }} getRowHeight={() => 'auto'} sx={{ '& .MuiDataGrid-cell': { py: 1 } }} slots={{ toolbar: GridToolbar }} pageSizeOptions={[25, 50, 100]} initialState={{ pagination: { paginationModel: { pageSize: 25 } } }} /></Box></Stack>;
});

export const SubjectEditor = memo(function SubjectEditor({ initial, onDownload, busy }) {
  const [institute, setInstitute] = useState(''), [centre, setCentre] = useState('');
  return <Stack spacing={2}><Grid container spacing={2}><Grid item xs={12} md={6}><TextField fullWidth label="Institute" value={institute} onChange={event => setInstitute(event.target.value)} /></Grid><Grid item xs={12} md={6}><TextField fullWidth label="Exam centre" value={centre} onChange={event => setCentre(event.target.value)} /></Grid></Grid>
    {initial.map((subject, i) => <Typography key={`${subject.coursecode}-${subject.type}-${i}`}>{subject.coursecode} — {subject.course} ({subject.type})</Typography>)}
    {!initial.length && <Alert severity="warning">No matching subjects in Exam courselist.</Alert>}
    <Button variant="contained" startIcon={<Download />} disabled={busy || !initial.length} onClick={() => onDownload({ institute, centre })}>Download roll list</Button></Stack>;
});

function Content({ downloadMode }) {
  const [exams, setExams] = useState([]), [year, setYear] = useState(''), [exam, setExam] = useState(null), [branch, setBranch] = useState(''), [branches, setBranches] = useState([]);
  const [raw, setRaw] = useState([]), [headers, setHeaders] = useState([]), [mapping, setMapping] = useState({}), [rows, setRows] = useState([]), [subjects, setSubjects] = useState([]), [semester, setSemester] = useState(''), [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false), [subjectBusy, setSubjectBusy] = useState(false), [notice, setNotice] = useState(null), [errors, setErrors] = useState([]), [master, setMaster] = useState(''), [refresh, setRefresh] = useState(0), [editorKey, setEditorKey] = useState(0);
  const params = useMemo(() => ({ colid: global1.colid, academicyear: year, examcode: exam?.examcode }), [year, exam]);
  useEffect(() => {
    const controller = new AbortController();
    ep1.get(`${api}/options`, { params, signal: controller.signal }).then(response => { if (!controller.signal.aborted) { setExams(response.data.exams); setBranches(response.data.branches); } }).catch(error => { if (!controller.signal.aborted) setNotice(error.response?.data?.message || 'Unable to load options'); });
    return () => controller.abort();
  }, [params, refresh]);
  useEffect(() => {
    setSubjects([]);
    setSubjectBusy(false);
    if (!downloadMode || !params.examcode || !branch || !semester) return undefined;
    const controller = new AbortController(); setSubjectBusy(true);
    ep1.get(`${api}/courses`, { params: { ...params, branch, semester }, signal: controller.signal }).then(response => { if (!controller.signal.aborted) setSubjects(response.data.subjects || []); }).catch(error => { if (!controller.signal.aborted) setNotice(error.response?.data?.message || 'Unable to load Exam courselist'); }).finally(() => { if (!controller.signal.aborted) setSubjectBusy(false); });
    return () => controller.abort();
  }, [params, branch, semester, refresh, downloadMode]);
  const select = (label, options, value, onChange, path) => <Autocomplete options={[...(path ? ['+ Add new'] : []), ...options]} value={value || null} getOptionLabel={option => typeof option === 'string' ? option : `${option.examname || option.program} (${option.examcode || option.programcode})`} isOptionEqualToValue={(a, b) => typeof a === 'string' ? a === b : a._id === b._id} onChange={(_, next) => { if (next === '+ Add new') setMaster(path); else onChange(next); }} renderInput={props => <TextField {...props} label={label} size="small" />} />;
  const read = async file => {
    if (!file) return;
    try {
      setBusy(true); setErrors([]); setSemester(''); setStatus(''); setSubjects([]);
      const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array' });
      const all = []; let firstHeaders = [];
      workbook.SheetNames.forEach(name => {
        const values = XLSX.utils.sheet_to_json(workbook.Sheets[name], { header: 1, defval: '', raw: false });
        if (!values.length) return;
        const h = values[0].map(String); if (!firstHeaders.length) firstHeaders = h;
        values.slice(1).filter(row => row.some(value => String(value).trim())).forEach(row => all.push(Object.fromEntries(h.map((header, i) => [header, row[i] ?? '']))));
      });
      const available = unique(all.flatMap(Object.keys));
      setHeaders(available); setRaw(all); setRows([]);
      setMapping(Object.fromEntries(rollFields.map(([field, label]) => [field, available.find(header => normalize(header) === normalize(label)) || ''])));
      setNotice(`Read ${all.length} rows. Review field mapping and preview.`);
    } catch (error) { setNotice(error.message); } finally { setBusy(false); }
  };
  const preview = () => { setRows(raw.map((row, index) => ({ id: `preview-${index}`, ...Object.fromEntries(rollFields.map(([field]) => [field, String(row[mapping[field]] ?? '')])) }))); };
  const template = () => {
    const sample = { tabname: 'Student list', course: 'B.Tech.', semesteryear: 'VII / IV', status: 'Main', submissiondate: new Date().toLocaleDateString('en-GB'), branch: branch || 'ME', sno: 1, regno: 'SAMPLE-001', student: 'Sample Student', fathername: 'Sample Parent', subjectcode: 'ALL', receiptno: '', receiptdate: '', feeasgiven: '1000', totalfee: 1000, remark: '', batch: '2023' };
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet([Object.fromEntries(rollFields.map(([field, label]) => [label, sample[field] ?? '']))]), 'Students');
    XLSX.writeFile(book, 'Roll-list-student-upload-template.xlsx');
  };
  const save = useCallback(async items => {
    if (!params.academicyear || !params.examcode) { setNotice('Select academic year and exam'); return; }
    setBusy(true); setErrors([]);
    try {
      let saved = 0; const problems = [];
      for (let start = 0; start < items.length; start += 500) {
        const response = await ep1.post(`${api}/upload`, { ...params, rows: items.slice(start, start + 500) }); saved += response.data.saved;
        problems.push(...response.data.errors.map(error => ({ ...error, row: error.row + start })));
      }
      setErrors(problems); setNotice(`${saved} rows saved; ${problems.length} skipped.`); setRefresh(previous => previous + 1);
    } catch (error) { setNotice(error.response?.data?.message || error.message); } finally { setBusy(false); }
  }, [params]);
  const remove = useCallback(async ids => {
    const stored = ids.filter(id => !String(id).startsWith('preview-'));
    try { if (stored.length) await ep1.post(`${api}/delete`, { ...params, ids: stored }); setRows(previous => previous.filter(row => !ids.includes(row.id))); setNotice('Selected rows deleted'); }
    catch (error) { setNotice(error.response?.data?.message || error.message); }
  }, [params]);
  const load = async () => {
    setBusy(true);
    try { const response = await ep1.get(`${api}/rows`, { params: { ...params, branch } }); setRows(response.data.rows.map(row => ({ ...row, id: row._id }))); setSubjects([]); setSemester(''); setStatus(''); setEditorKey(previous => previous + 1); if (!response.data.rows.length) setNotice('No uploaded rows match the selection'); }
    catch (error) { setNotice(error.response?.data?.message || error.message); } finally { setBusy(false); }
  };
  const download = async details => {
    setBusy(true);
    try {
      const response = await ep1.post(`${api}/download`, { ...params, branch, semesteryear: semester, status, ...details }, { responseType: 'blob' });
      const url = URL.createObjectURL(response.data); const link = document.createElement('a'); link.href = url; link.download = `Roll-List-${branch}-${semester.replace(/[^a-z0-9]/gi, '-')}.xlsx`; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); setNotice('Roll list downloaded');
    } catch (error) { let message = error.message; if (error.response?.data instanceof Blob) { try { message = JSON.parse(await error.response.data.text()).message; } catch (_) {} } setNotice(message); } finally { setBusy(false); }
  };
  const filtered = rows.filter(row => (!semester || row.semesteryear === semester) && (!status || row.status === status));
  return <Stack spacing={2} sx={{ p: 2 }}><Typography variant="h5">{downloadMode ? 'Generate roll list' : 'Upload consolidated students'}</Typography>{busy && <LinearProgress />}
    <Paper variant="outlined" sx={{ p: 2 }}><Grid container spacing={2}><Grid item xs={12} md={4}>{select('Academic year', unique(exams.map(row => row.academicyear)).sort().reverse(), year, next => { setYear(next || ''); setExam(null); setRows([]); }, '/conduct-exam-master')}</Grid><Grid item xs={12} md={4}>{select('Exam', exams.filter(row => row.academicyear === year), exam, next => { setExam(next); setRows([]); setBranch(''); }, '/conduct-exam-master')}</Grid><Grid item xs={12} md={4}><TextField fullWidth size="small" label="Exam code" value={exam?.examcode || ''} InputProps={{ readOnly: true }} /></Grid>
    {downloadMode && <Grid item xs={12} md={6}>{select('Branch', branches, branch, next => { setBranch(next || ''); setRows([]); }, '/roll-list-upload')}</Grid>}<Grid item xs={12}><Stack direction="row" spacing={2} useFlexGap flexWrap="wrap"><Button startIcon={<Download />} onClick={template}>Download template</Button><Button component="label" startIcon={<UploadFile />} disabled={busy || !exam}>Upload Excel<input hidden type="file" accept=".xlsx,.xls" onChange={event => { read(event.target.files?.[0]); event.target.value = ''; }} /></Button><Button disabled={busy || !exam || (downloadMode && !branch)} onClick={load}>Load saved rows</Button></Stack></Grid></Grid></Paper>
    {!!raw.length && <Paper variant="outlined" sx={{ p: 2 }}><Grid container spacing={2}>{rollFields.map(([field, label]) => <Grid item xs={12} md={4} key={field}>{select(label, headers, mapping[field], next => setMapping(previous => ({ ...previous, [field]: next || '' })))}</Grid>)}</Grid><Button onClick={preview} disabled={!mapping.regno || !mapping.student || !mapping.branch}>Preview mapped rows</Button></Paper>}
    {!!errors.length && <Alert severity="warning">{errors.map(error => <div key={error.row}>Row {error.row}: {error.message}</div>)}</Alert>}
    {downloadMode && !!rows.length && <Paper variant="outlined" sx={{ p: 2 }}><Grid container spacing={2}><Grid item xs={12} md={4}>{select('Semester/Year', unique(rows.map(row => row.semesteryear)), semester, next => { setSubjects([]); setSemester(next || ''); })}</Grid><Grid item xs={12} md={4}>{select('Status', unique(rows.map(row => row.status)), status, next => setStatus(next || ''))}</Grid><Grid item xs={12} md={4}><Button onClick={() => setMaster('/roll-list-exam-courselist')}>Manage Exam courselist</Button></Grid></Grid>{subjectBusy && <LinearProgress />}{!!semester && !!status && <Box sx={{ mt: 2 }}><SubjectEditor key={editorKey} initial={subjects} onDownload={download} busy={busy || subjectBusy} /></Box>}</Paper>}
    <Results rows={downloadMode ? filtered : rows} onRows={setRows} onSave={save} onDelete={remove} busy={busy} />
    <Dialog open={!!master} fullWidth maxWidth="xl" onClose={() => { setMaster(''); setRefresh(previous => previous + 1); }}><DialogTitle>Add source record<IconButton sx={{ float: 'right' }} onClick={() => { setMaster(''); setRefresh(previous => previous + 1); }}><Close /></IconButton></DialogTitle><DialogContent><Box component="iframe" title="Add source record" src={`${master}?embedded=1`} sx={{ width: '100%', height: '75vh', border: 0 }} /></DialogContent></Dialog>
    <Snackbar open={!!notice} autoHideDuration={7000} onClose={() => setNotice(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}><Alert severity="info" onClose={() => setNotice(null)} sx={{ bgcolor: '#163c35', color: '#fff' }}>{notice}</Alert></Snackbar>
  </Stack>;
}
export default function RollListGeneratorPage({ downloadMode = false }) {
  return <MenuPageShell title="Roll list generator"><Content downloadMode={downloadMode} /></MenuPageShell>;
}
