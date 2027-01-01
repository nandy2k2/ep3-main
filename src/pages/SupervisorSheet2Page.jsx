import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Autocomplete, Box, Button, Dialog, DialogContent, DialogTitle, Grid, IconButton, LinearProgress, MenuItem, Paper, Snackbar, Stack, TextField, Typography } from '@mui/material';
import { Close, Print, Refresh } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import MenuPageShell from './MenuPageShell';
import { addOption, handleAddOption } from './addableAutocompleteHelpers';
import { supervisorMarkup, supervisorStyles } from './SupervisorSheet2Print';
import { LISTS, groupNotes, roomsWithoutBlock, withBlocks } from './sheetFlow';
import SupervisorBlocks from './SupervisorBlocks';
import { supervisor3Markup, supervisor3Styles } from './SupervisorSheet3Print';
import ep1 from '../api/ep1';
import global1 from './global1';
const unique = (rows, fields) => [...new Map(rows.map(row => [JSON.stringify(fields.map(key => row[key])), row])).values()];
function Content({ variant }) {
  const is3 = variant === '3';
  const practical = variant === 'practical';
  const paymentFilter = variant === '2b';
  const rollSource = variant === '2a' || paymentFilter || practical;
  const rollEndpoint = `/api/v2/conductexam/supervisor-sheet-${practical ? 'practical' : paymentFilter ? '2b' : '2a'}`;
  const title = practical ? 'Supervisor sheet practical' : paymentFilter ? 'Supervisor sheet 2b' : rollSource ? 'Supervisor exam sheet 2a' : is3 ? 'Supervisor report 3' : 'Supervisor sheet 2';
  const styles = is3 ? supervisor3Styles : supervisorStyles;
  const navigate = useNavigate();
  const [exams, setExams] = useState([]), [courses, setCourses] = useState([]), [year, setYear] = useState(''), [exam, setExam] = useState(null), [program, setProgram] = useState(null), [course, setCourse] = useState(null);
  const [data, setData] = useState(null), [busy, setBusy] = useState(false), [notice, setNotice] = useState(null), [identifier, setIdentifier] = useState('seatno');
  const [master, setMaster] = useState(''), [refresh, setRefresh] = useState(0), [lists, setLists] = useState('one');
  const [payment,setPayment]=useState('All');
  const [batches,setBatches]=useState([]),[batch,setBatch]=useState(null);
  useEffect(() => {
    const controller = new AbortController();
    if (!Number(global1.colid)) { setNotice('Institution is unavailable. Please sign in again.'); return undefined; }
    setBusy(true);
    ep1.get(rollSource ? `${rollEndpoint}/options` : '/api/v2/conductexam/exams', { params: { colid: global1.colid }, signal: controller.signal }).then(res => {
      const rows = rollSource ? res.data.exams : res.data.data;
      if (!Array.isArray(rows)) throw new Error(rollSource ? 'Unable to load examroll filter options.' : 'Unable to load Create exam master data.');
      setExams(rows);
    }).catch(error => { if (!controller.signal.aborted) setNotice(error.response?.data?.message || error.message); }).finally(() => { if (!controller.signal.aborted) setBusy(false); });
    return () => controller.abort();
  }, [rollSource, rollEndpoint, refresh]);
  useEffect(() => {
    setCourses([]);
    if (!year || !exam?.examcode) return undefined;
    const controller = new AbortController();
    setBusy(true);
    ep1.get(rollSource ? `${rollEndpoint}/options` : '/api/v2/conductexam/examcourses', { params: { colid: global1.colid, academicyear: year, examcode: exam.examcode }, signal: controller.signal }).then(res => {
      const rows = rollSource ? res.data.courses : res.data.data;
      if (!Array.isArray(rows)) throw new Error(rollSource ? 'Unable to load examroll programs and courses.' : 'Unable to load Populate exam courses master data.');
      setCourses(rows);
      if (!rows.length) setNotice(rollSource ? 'No examroll entries found for this academic year and exam.' : 'No courses have been populated for this academic year and exam. Add them in Populate exam courses.');
    }).catch(error => { if (!controller.signal.aborted) setNotice(error.response?.data?.message || error.message); }).finally(() => { if (!controller.signal.aborted) setBusy(false); });
    return () => controller.abort();
  }, [year, exam?.examcode, rollSource, rollEndpoint, refresh]);
  useEffect(() => {
    if (!practical) return undefined;
    setBatches([]);setBatch(null);setData(null);
    if (!year || !exam?.examcode || !program || !course) return undefined;
    const controller = new AbortController();setBusy(true);
    ep1.get(`${rollEndpoint}/batches`, { params: { colid: global1.colid, academicyear: year, examcode: exam.examcode, program: program.program, programcode: program.programcode, course: course.course, coursecode: course.coursecode }, signal: controller.signal }).then(({data: response}) => {
      if (!Array.isArray(response.batches)) throw Error('Unable to load examroll batches.');
      setBatches(response.batches);
      if (!response.batches.length) setNotice('No batches are recorded in examroll for this course. Assign batches in examroll first.');
    }).catch(error => { if (!controller.signal.aborted) setNotice(error.response?.data?.message || error.message); }).finally(() => { if (!controller.signal.aborted) setBusy(false); });
    return () => controller.abort();
  }, [practical, year, exam?.examcode, program?.program, program?.programcode, course?.course, course?.coursecode, rollEndpoint, refresh]);
  const markup = useMemo(() => data ? (is3 ? supervisor3Markup : supervisorMarkup)(data, identifier, lists) : '', [data, identifier, is3, lists]);
  const notes = useMemo(() => (data?.rows?.length ? groupNotes(data.rows, lists) : []), [data, lists]);
  const noBlock = useMemo(() => roomsWithoutBlock(data?.rows || []), [data]);
  const load = async () => {
    setBusy(true); setData(null);
    try {
      // The room list only helps with blank block numbers, so the sheet still opens without it.
      const rooms = await ep1.get('/api/v2/conductexam/rooms', { params: { colid: global1.colid } }).then(res => (Array.isArray(res.data?.data) ? res.data.data : [])).catch(() => []);
      if (rollSource) {
        const response = await ep1.get(`${rollEndpoint}/sheet`, { params: { colid: global1.colid, academicyear: year, examcode: exam.examcode, program: program.program, programcode: program.programcode, course: course.course, coursecode: course.coursecode, ...(paymentFilter?{payment}:{}), ...(practical?{batch}:{}) } });
        const rows = response.data.rows;
        if (!Array.isArray(rows)) throw new Error('Unable to load examroll entries.');
        setData({ ...response.data, rows: withBlocks(rows, rooms).map(row => ({ ...row, examseatno: row.examseatno === String(row._id) ? row.seatno || '' : row.examseatno })) });
        if (!rows.length) setNotice('No examroll entries found for the selected details.');
        return;
      }
      const rolls = await ep1.get('/api/v2/conductexam/examrolls', { params: { colid: global1.colid, academicyear: year, examcode: exam.examcode, program: program.program, programcode: program.programcode, course: course.course, coursecode: course.coursecode } });
      if (!Array.isArray(rolls.data.data)) throw new Error('Unable to load examroll entries.');
      const institution = await ep1.get('/api/institution', { params: { colid: global1.colid } });
      const institutions = Array.isArray(institution.data) ? institution.data : [];
      const rows = withBlocks(rolls.data.data, rooms).map(row => ({ ...row, examseatno: row.examseatno === String(row._id) ? row.seatno || '' : row.examseatno }));
      setData({ rows, institution: institutions[institutions.length - 1] || {}, exam, course });
      if (!rows.length) setNotice('No examroll entries found for the selected details.');
    } catch (error) { setNotice(error.response?.data?.message || error.message); } finally { setBusy(false); }
  };
  const print = () => {
    const popup = window.open('', '_blank');
    if (!popup) { setNotice('Allow popups to print the supervisor sheet.'); return; }
    popup.document.write(`<!doctype html><html><head><title>${title}</title><style>${styles}</style></head><body>${markup}</body></html>`);
    popup.document.close();
    const ready = [...popup.document.images].map(img => img.complete ? Promise.resolve() : new Promise(resolve => { img.onload = resolve; img.onerror = resolve; }));
    Promise.all(ready).then(() => { if (!popup.closed) { popup.focus(); popup.print(); } });
  };
  const choose = (label, options, value, path, onChange) => <Autocomplete disabled={busy} options={[addOption(`+ Add ${label}`, rollSource ? '/examroll' : path), ...options]} value={value} isOptionEqualToValue={(a, b) => typeof a === 'string' ? a === b : a._id === b._id} getOptionLabel={option => typeof option === 'string' ? option : option.__addOption ? option.label : label === 'Program' ? `${option.program} (${option.programcode})` : label === 'Course' ? `${option.course} (${option.coursecode})` : `${option.examname || option.exam} (${option.examcode})`} onChange={(_, next) => { if (rollSource && next?.__addOption) { setMaster(next.path); return; } if (!handleAddOption(next, navigate)) { onChange(next); setData(null); } }} renderInput={params => <TextField {...params} label={label} size="small" />} />;
  const missing = data?.rows?.filter(row => !(identifier === 'seatno' ? row.examseatno || row.seatno : row[identifier])).length || 0;
  return <Stack spacing={2} sx={{ p: 2 }}>
    <Typography variant="h5">{title}</Typography>
    <Paper variant="outlined" sx={{ p: 2 }}><Grid container spacing={2}>
      <Grid item xs={12} md={4}>{choose('Academic year', [...new Set(exams.map(row => row.academicyear))].filter(Boolean).sort().reverse(), year || null, '/conduct-exam-master', value => { setYear(value || ''); setExam(null); setProgram(null); setCourse(null); })}</Grid>
      <Grid item xs={12} md={4}>{choose('Exam', exams.filter(row => row.academicyear === year), exam, '/conduct-exam-master', value => { setExam(value); setProgram(null); setCourse(null); })}</Grid>
      <Grid item xs={12} md={4}><TextField size="small" fullWidth label="Exam code" value={exam?.examcode || ''} InputProps={{ readOnly: true }} /></Grid>
      <Grid item xs={12} md={4}>{choose('Program', unique(courses, paymentFilter?['programcode']:['program', 'programcode']), program, '/conduct-exam-populate-courses', value => { setProgram(value); setCourse(null); })}</Grid>
      <Grid item xs={12} md={4}><TextField size="small" fullWidth label="Program code" value={program?.programcode || ''} InputProps={{ readOnly: true }} /></Grid>
      <Grid item xs={12} md={4}>{choose('Course', unique(courses.filter(row => (paymentFilter || row.program === program?.program) && row.programcode === program?.programcode), paymentFilter?['coursecode']:['course', 'coursecode']), course, '/conduct-exam-populate-courses', setCourse)}</Grid>
      <Grid item xs={12} md={4}><TextField size="small" fullWidth label="Course code" value={course?.coursecode || ''} InputProps={{ readOnly: true }} /></Grid>
      {practical && <Grid item xs={12} md={4}>{choose('Batch', batches, batch, '/examroll', setBatch)}</Grid>}
      <Grid item xs={12} md={4}><TextField select size="small" fullWidth label="Student identifier" value={identifier} onChange={event => setIdentifier(event.target.value)}><MenuItem value="seatno">Seat number</MenuItem><MenuItem value="_id">MongoDB code</MenuItem><MenuItem value="shortbarcode">Shortcode</MenuItem><MenuItem value="regno">Regno</MenuItem></TextField></Grid>
      <Grid item xs={12} md={4}><TextField select size="small" fullWidth label="Students of one room" value={lists} onChange={event => setLists(event.target.value)} helperText={LISTS.find(l => l[0] === lists)[2]}>{LISTS.map(([v, l]) => <MenuItem key={v} value={v}>{l}</MenuItem>)}</TextField></Grid>
      {paymentFilter && <Grid item xs={12} md={4}><TextField select size="small" fullWidth label="Payment status" value={payment} onChange={event=>{setPayment(event.target.value);setData(null);}}><MenuItem value="All">All</MenuItem><MenuItem value="Paid">Paid</MenuItem><MenuItem value="Unpaid">Unpaid</MenuItem></TextField></Grid>}
      <Grid item xs={12} md={4}><Stack direction="row" spacing={1}><Button startIcon={<Refresh />} variant="contained" disabled={busy || !year || !exam || !program || !course || practical && !batch} onClick={load}>Load sheet</Button><Button startIcon={<Print />} disabled={busy || !data?.rows?.length} onClick={print}>Print</Button></Stack></Grid>
    </Grid></Paper>
    {paymentFilter && <Alert severity="info">Payment filter uses the recorded examroll payment status, not the Fees eligibility flag. Paid includes Paid and Waived; Unpaid includes partial, unpaid and unlinked entries. Reconcile payments in Examroll rules check if older entries are unlinked. No attendance or admit-card eligibility checks are applied.</Alert>}
    {busy && <LinearProgress />}
    {data?.rows?.length > 0 && <Typography>{data.rows.length} examroll entries | {(markup.match(/<article /g) || []).length} print pages</Typography>}
    {missing > 0 && <Alert severity="warning">{missing} entries have no selected identifier. Those cells will remain blank.</Alert>}
    {notes.length > 0 && <Alert severity="info">{notes.map(n => <Typography key={n} variant="body2">{n}</Typography>)}</Alert>}
    {noBlock.length > 0 && <SupervisorBlocks rooms={noBlock} colid={global1.colid} academicyear={year} examcode={exam?.examcode} onSaved={done => { setData(d => d && { ...d, rows: d.rows.map(r => (done.has(r._id) ? { ...r, blockno: done.get(r._id) } : r)) }); setNotice('Block numbers saved'); }} />}
    {markup && <Box sx={{ overflowX: 'auto', bgcolor: '#e5e7eb', p: 2 }}><iframe title="Supervisor sheet print preview" style={{ border: 0, width: '210mm', height: '1100px', background: '#fff' }} srcDoc={`<!doctype html><html><head><style>${styles}</style></head><body>${markup}</body></html>`} /></Box>}
    <Snackbar open={Boolean(notice)} autoHideDuration={8000} onClose={() => setNotice(null)} anchorOrigin={{ vertical: 'top', horizontal: 'center' }}><Alert variant="filled" severity="info" onClose={() => setNotice(null)}>{notice}</Alert></Snackbar>
    {rollSource && <Dialog open={!!master} fullWidth maxWidth="xl" onClose={() => { setMaster(''); setRefresh(value => value + 1); }}><DialogTitle>Examroll<IconButton title="Close" sx={{ float: 'right' }} onClick={() => { setMaster(''); setRefresh(value => value + 1); }}><Close/></IconButton></DialogTitle><DialogContent sx={{ p: 0, height: '80vh' }}>{master && <iframe title="Examroll source" src={`${master}?embedded=1`} style={{ width: '100%', height: '100%', border: 0 }}/>}</DialogContent></Dialog>}
  </Stack>;
}
export default function SupervisorSheet2Page({ variant = '2' }) { return <MenuPageShell title={variant === 'practical' ? 'Supervisor sheet practical' : variant === '2b' ? 'Supervisor sheet 2b' : variant === '2a' ? 'Supervisor exam sheet 2a' : variant === '3' ? 'Supervisor report 3' : 'Supervisor sheet 2'}><Content key={variant} variant={variant} /></MenuPageShell>; }
