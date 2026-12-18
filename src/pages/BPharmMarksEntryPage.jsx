import React, { forwardRef, memo, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Alert, Autocomplete, Box, Button, Chip, Grid, LinearProgress, Snackbar, Stack, TextField, Typography } from '@mui/material';
import { Refresh, RestartAlt, Save } from '@mui/icons-material';
import { DataGrid, GridToolbar } from '@mui/x-data-grid';
import MenuPageShell from './MenuPageShell';
import api from '../api/ep1';
import global1 from './global1';
const root = '/api/v2/b-pharm-assessment/marks';
const config = () => ({ headers: { Authorization: `Bearer ${global1.token}` } });
const unique = values => [...new Set(values.filter(Boolean))].sort((a, b) => String(a).localeCompare(String(b), undefined, { numeric: true }));
const empty = { academicyear: '', regulation: '', programcode: '', semester: '', coursemapid: '', component: '', setupid: '' };
export const BPharmMarksFilters = memo(function BPharmMarksFilters({ setups, onLoad, onScopeChange, busy }) {
  const [draft, setDraft] = useState(empty);
  const [resetVersion, setResetVersion] = useState(0);
  const yearRows = useMemo(() => setups.filter(row => row.academicyear === draft.academicyear), [setups, draft.academicyear]);
  const regulationRows = useMemo(() => yearRows.filter(row => row.regulation === draft.regulation), [yearRows, draft.regulation]);
  const programRows = useMemo(() => regulationRows.filter(row => row.programcode === draft.programcode), [regulationRows, draft.programcode]);
  const semesterRows = useMemo(() => programRows.filter(row => row.semester === draft.semester), [programRows, draft.semester]);
  const courseRows = useMemo(() => semesterRows.filter(row => row.coursemapid === draft.coursemapid), [semesterRows, draft.coursemapid]);
  const componentRows = useMemo(() => courseRows.filter(row => row.component === draft.component), [courseRows, draft.component]);
  const programs = useMemo(() => [...new Map(regulationRows.map(row => [row.programcode, row])).values()], [regulationRows]);
  const courses = useMemo(() => [...new Map(semesterRows.map(row => [row.coursemapid, row])).values()], [semesterRows]);
  const selected = setups.find(row => row._id === draft.setupid);
  const change = (key, value) => {
    if (!onScopeChange()) { setResetVersion(previous => previous + 1); return; }
    const keys = Object.keys(empty), index = keys.indexOf(key);
    setDraft(previous => ({ ...Object.fromEntries(keys.slice(0, index).map(field => [field, previous[field]])), ...Object.fromEntries(keys.slice(index).map(field => [field, ''])), [key]: value }));
  };
  const simple = (key, label, options, disabled) => <Autocomplete options={options} disabled={busy || disabled} value={draft[key] || null} onChange={(_, value) => change(key, value || '')} renderInput={params => <TextField {...params} label={label} required />} />;
  return <Box component="form" onSubmit={event => { event.preventDefault(); if (selected) onLoad(selected._id); }}><Grid container spacing={2} key={resetVersion}>
    <Grid item xs={12} sm={6} md={3}>{simple('academicyear', 'Academic year', unique(setups.map(row => row.academicyear)), false)}</Grid>
    <Grid item xs={12} sm={6} md={3}>{simple('regulation', 'Regulation', unique(yearRows.map(row => row.regulation)), !draft.academicyear)}</Grid>
    <Grid item xs={12} sm={6} md={4}><Autocomplete options={programs} disabled={busy || !draft.regulation} value={programs.find(row => row.programcode === draft.programcode) || null} isOptionEqualToValue={(a, b) => a.programcode === b.programcode} getOptionLabel={row => `${row.program} (${row.programcode})`} onChange={(_, value) => change('programcode', value?.programcode || '')} renderInput={params => <TextField {...params} label="Program" required />} /></Grid>
    <Grid item xs={12} sm={6} md={2}><TextField fullWidth label="Program code" value={draft.programcode} InputProps={{ readOnly: true }} /></Grid>
    <Grid item xs={12} sm={6} md={2}>{simple('semester', 'Semester', unique(programRows.map(row => row.semester)), !draft.programcode)}</Grid>
    <Grid item xs={12} sm={6} md={7}><Autocomplete options={courses} disabled={busy || !draft.semester} value={courses.find(row => row.coursemapid === draft.coursemapid) || null} isOptionEqualToValue={(a, b) => a.coursemapid === b.coursemapid} getOptionLabel={row => `${row.course} (${row.coursecode})${row.coursetype ? ` · ${row.coursetype}` : ''}`} onChange={(_, value) => change('coursemapid', value?.coursemapid || '')} renderInput={params => <TextField {...params} label="Course" required />} /></Grid>
    <Grid item xs={12} sm={6} md={3}><TextField fullWidth label="Course code" value={courses.find(row => row.coursemapid === draft.coursemapid)?.coursecode || ''} InputProps={{ readOnly: true }} /></Grid>
    <Grid item xs={12} sm={6} md={4}>{simple('component', 'Component', unique(courseRows.map(row => row.component)), !draft.coursemapid)}</Grid>
    <Grid item xs={12} sm={6} md={5}><Autocomplete options={componentRows} disabled={busy || !draft.component} value={selected || null} isOptionEqualToValue={(a, b) => a._id === b._id} getOptionLabel={row => row.subcomponent} onChange={(_, value) => change('setupid', value?._id || '')} renderInput={params => <TextField {...params} label="Subcomponent" required />} /></Grid>
  </Grid><Stack direction="row" spacing={1} sx={{ mt: 2 }}><Button type="submit" variant="contained" startIcon={<Refresh />} disabled={busy || !selected}>Load marks</Button><Button startIcon={<RestartAlt />} disabled={busy} onClick={() => { if (onScopeChange()) setDraft(empty); }}>Clear</Button></Stack></Box>;
});
function rowTotal(marks) { return marks.reduce((sum, value) => sum + (value === '' || value == null || !Number.isFinite(Number(value)) ? 0 : Number(value)), 0); }
function invalid(marks, max) { return marks.some(value => value !== '' && value != null && (!Number.isFinite(Number(value)) || Number(value) < 0)) || rowTotal(marks) > max + 1e-7; }
function sameMarks(a, b) { return a.every((value, index) => (value === '' || value == null ? null : Number(value)) === (b[index] === '' || b[index] == null ? null : Number(b[index]))); }
const MarkCell = memo(function MarkCell({ studentid, student, question, value, onChange, max, disabled, error }) {
  return <TextField size="small" type="number" value={value ?? ''} disabled={disabled} error={error} onChange={event => onChange(studentid, question, event.target.value)} inputProps={{ min: 0, max, step: 'any', 'aria-label': `${student} Q${question + 1}` }} sx={{ width: 105 }} />;
});
export const BPharmMarksGrid = memo(forwardRef(function BPharmMarksGrid({ entry, onNotice, loading = false }, ref) {
  const [rows, setRows] = useState(() => entry.rows.map(row => ({ ...row, baseline: [...row.marks] })));
  const [busy, setBusy] = useState(false), [progress, setProgress] = useState(null), [errors, setErrors] = useState([]);
  const dirty = useMemo(() => rows.filter(row => !sameMarks(row.marks, row.baseline)), [rows]);
  const locked = busy || loading;
  useImperativeHandle(ref, () => ({ hasUnsavedChanges: () => dirty.length > 0, isSaving: () => locked }), [dirty.length, locked]);
  const change = useCallback((studentid, question, value) => setRows(previous => previous.map(row => row.studentid === studentid ? { ...row, marks: row.marks.map((old, index) => index === question ? value : old) } : row)), []);
  const max = entry.setup.subcomponenttotal;
  const columns = useMemo(() => [
    { field: 'student', headerName: 'Student', minWidth: 210, flex: 1 }, { field: 'regno', headerName: 'Regno', minWidth: 160 }, { field: 'rollno', headerName: 'Roll no', minWidth: 110 },
    ...Array.from({ length: entry.setup.noofquestions }, (_, question) => ({ field: `q${question + 1}`, headerName: `Q${question + 1}`, width: 130, sortable: false, filterable: false, valueGetter: ({ row }) => row.marks[question] ?? '', renderCell: ({ row }) => <MarkCell studentid={row.studentid} student={row.student || row.regno || row.studentid} question={question} value={row.marks[question]} max={max} disabled={locked} error={invalid(row.marks, max)} onChange={change} /> })),
    { field: 'total', headerName: `Total / ${max}`, width: 140, type: 'number', valueGetter: ({ row }) => Number(rowTotal(row.marks).toFixed(8)), renderCell: ({ row }) => <Typography color={invalid(row.marks, max) ? 'error' : 'text.primary'} fontWeight={700}>{Number(rowTotal(row.marks).toFixed(8))}</Typography> }
  ], [entry.setup.noofquestions, max, locked, change]);
  const save = async () => {
    const bad = dirty.filter(row => invalid(row.marks, max));
    if (bad.length) return onNotice(`Enter non-negative marks with a total no greater than ${max}: ${bad.slice(0, 3).map(row => row.student || row.regno).join(', ')}`, 'error');
    setBusy(true); setErrors([]); let saved = 0; const failures = [];
    try {
      for (let offset = 0; offset < dirty.length; offset += 100) {
        const batch = dirty.slice(offset, offset + 100).map(row => ({ studentid: row.studentid, marks: row.marks, revision: row.revision }));
        const result = await api.post(`${root}/save`, { setupid: entry.setup._id, setupToken: entry.setupToken, rows: batch }, config());
        saved += result.data.saved || 0;
        failures.push(...(result.data.errors || []));
        const stored = new Map((result.data.data || []).map(row => [row.studentid, row]));
        setRows(previous => previous.map(row => stored.has(row.studentid) ? { ...row, ...stored.get(row.studentid), baseline: [...stored.get(row.studentid).marks] } : row));
        setErrors([...failures]); setProgress({ processed: Math.min(offset + batch.length, dirty.length), total: dirty.length, saved, failed: failures.length });
      }
      onNotice(`${saved} student mark record(s) saved${failures.length ? `; ${failures.length} could not be saved` : ''}`, failures.length ? 'warning' : 'success');
    } catch (error) { onNotice(error.response?.data?.message || 'Unable to save marks. Unsaved entries are retained.', 'error'); }
    finally { setBusy(false); }
  };
  return <Stack spacing={2}><Stack direction="row" flexWrap="wrap" gap={1}>{[entry.setup.program, `Year/Sem ${entry.setup.semester}`, entry.setup.coursecode, entry.setup.component, entry.setup.subcomponent, `${entry.setup.noofquestions} questions`, `Maximum ${max}`, `${rows.length} students`].map((label, index) => <Chip key={index} size="small" label={label} />)}</Stack>
    <Stack direction="row" alignItems="center" spacing={2}><Button variant="contained" startIcon={<Save />} onClick={save} disabled={locked || !dirty.length}>Save marks{dirty.length ? ` (${dirty.length})` : ''}</Button><Typography variant="body2" color="text.secondary">{dirty.length} unsaved student(s)</Typography></Stack>
    {busy && <LinearProgress />}{progress && <Typography variant="body2">{progress.processed}/{progress.total} processed · {progress.saved} saved · {progress.failed} failed</Typography>}
    {!!errors.length && <Alert severity="warning"><Box sx={{ maxHeight: 150, overflowY: 'auto' }}>{errors.map((error, index) => <Typography variant="body2" key={index}>{rows.find(row => row.studentid === error.studentid)?.student || error.studentid}: {error.message}</Typography>)}</Box></Alert>}
    <Box sx={{ height: 570 }}><DataGrid rows={rows} columns={columns} getRowId={row => row.studentid} disableRowSelectionOnClick getRowHeight={() => 'auto'} slots={{ toolbar: GridToolbar }} slotProps={{ toolbar: { showQuickFilter: true, csvOptions: { fileName: 'b_pharm_question_marks' } } }} pageSizeOptions={[10, 25, 50, 100]} initialState={{ pagination: { paginationModel: { pageSize: 25 } } }} sx={{ '& .MuiDataGrid-cell': { whiteSpace: 'normal', overflowWrap: 'anywhere', minHeight: 64, py: 1 } }} /></Box>
  </Stack>;
}));
export default function BPharmMarksEntryPage() {
  const [setups, setSetups] = useState([]), [entry, setEntry] = useState(null), [version, setVersion] = useState(0), [busy, setBusy] = useState(false), [notice, setNotice] = useState(null);
  const grid = useRef(null), request = useRef(null);
  const notify = useCallback((message, severity = 'error') => setNotice({ message, severity }), []);
  useEffect(() => {
    const controller = new AbortController(); setBusy(true);
    api.get(`${root}/options`, { ...config(), signal: controller.signal }).then(result => { if (!controller.signal.aborted) setSetups(result.data.setups || []); }).catch(error => { if (!controller.signal.aborted) notify(error.response?.data?.message || 'Unable to load assessment setups'); }).finally(() => { if (!controller.signal.aborted) setBusy(false); });
    return () => { controller.abort(); request.current?.abort(); };
  }, [notify]);
  const scopeChange = useCallback(() => {
    if (grid.current?.isSaving()) { notify('Wait for marks to finish saving before changing the selection'); return false; }
    if (grid.current?.hasUnsavedChanges() && !window.confirm('Discard unsaved marks and change the assessment selection?')) return false;
    request.current?.abort(); setEntry(null); setNotice(null); return true;
  }, [notify]);
  const load = useCallback(async setupid => {
    if (grid.current?.isSaving()) return notify('Wait for marks to finish saving before reloading');
    if (grid.current?.hasUnsavedChanges() && !window.confirm('Discard unsaved changes and reload saved marks?')) return;
    request.current?.abort(); const controller = new AbortController(); request.current = controller;
    setBusy(true); setNotice(null);
    try {
      const result = await api.post(`${root}/load`, { setupid }, { ...config(), signal: controller.signal });
      if (!controller.signal.aborted) { setEntry(result.data); setVersion(previous => previous + 1); }
    } catch (error) { if (!controller.signal.aborted) notify(error.response?.data?.message || 'Unable to load student marks'); }
    finally { if (!controller.signal.aborted) setBusy(false); }
  }, [notify]);
  return <MenuPageShell title="B Pharm marks entry"><Stack spacing={3} sx={{ p: { xs: 2, md: 3 } }}>{busy && <LinearProgress />}<BPharmMarksFilters setups={setups} onLoad={load} onScopeChange={scopeChange} busy={busy} />
    {!busy && !setups.length && <Alert severity="info">No assessment setups available.</Alert>}
    {entry && !entry.rows.length && <Alert severity="info">No students match the selected academic year, regulation, program and semester.</Alert>}
    {entry && entry.rows.length > 0 && <BPharmMarksGrid key={version} ref={grid} entry={entry} onNotice={notify} loading={busy} />}
  </Stack><Snackbar key={notice?.message || ''} open={Boolean(notice)} autoHideDuration={6000} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }} onClose={(_, reason) => { if (reason !== 'clickaway') setNotice(null); }}><Alert severity={notice?.severity || 'success'} onClose={() => setNotice(null)}>{notice?.message}</Alert></Snackbar></MenuPageShell>;
}
