import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Autocomplete, Box, Button, Dialog, DialogContent, DialogTitle, Grid, IconButton, LinearProgress, MenuItem, Paper, Snackbar, Stack, Tooltip, Typography, TextField } from '@mui/material';
import { Close, Print, Refresh } from '@mui/icons-material';
import ep1 from '../api/ep1';
import global1 from './global1';
import MenuPageShell from './MenuPageShell';
import { dabaGroups, dabaMarkup, dabaStyles } from './DabaReportPrint';
import {dabaNew1Markup,dabaNew1Styles} from './DabaReportNew1Print';
import {dabaNew2Groups,dabaNew2Markup,dabaNew2Styles} from './DabaReportNew2Print';
import {dabaNew2cMarkup,dabaNew2cStyles} from './DabaReportNew2cPrint';
import ExaminationCenterSelect from './ExaminationCenterSelect';
const unique = (rows, fields) => [...new Map(rows.map(row => [JSON.stringify(fields.map(field => row[field])), row])).values()];
const optionLabel = (label,row) => typeof row === 'string' ? row : label === 'Exam' ? `${row.examname || row.exam} (${row.examcode})` : label === 'Program' ? `${row.program} (${row.programcode})` : `${row.course} (${row.coursecode})`;

function Content({new1=false,new2=false,new2a=false,new2b=false,new2c=false,new2c1=false}) {
  const api=new2c1?'/api/v2/conductexam/daba-report-2c1':new2b?'/api/v2/conductexam/daba-report-2b':new2a?'/api/v2/conductexam/daba-report-2a':'/api/v2/conductexam/daba-report';
  const title=new2c1?'Daba new 2c1':new2c?'Daba new 2c':new2b?'Daba new 2b':new2a?'Daba new report 2a':new2?'DABA report new 2':new1?'DABA report new 1':'DABA report new';
  const styles=new2c?dabaNew2cStyles:new2?dabaNew2Styles:new1?dabaNew1Styles:dabaStyles;
  const [center,setCenter]=useState(null);
  const [status,setStatus]=useState('Main');
  const [consider,setConsider]=useState('All');
  const [exams, setExams] = useState([]), [courses, setCourses] = useState([]), [year, setYear] = useState(''), [exam, setExam] = useState(null), [program, setProgram] = useState(null), [course, setCourse] = useState(null);
  const [data, setData] = useState(null), [busy, setBusy] = useState(false), [notice, setNotice] = useState(''), [master, setMaster] = useState(''), [refresh, setRefresh] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setBusy(true);
    ep1.get(`${api}/options`, { params: { colid: global1.colid, academicyear: year, examcode: exam?.examcode }, signal: controller.signal }).then(response => {
      if (!controller.signal.aborted) { setExams(response.data.exams || []); setCourses(response.data.courses || []); }
    }).catch(error => { if (!controller.signal.aborted) setNotice(error.response?.data?.message || 'Unable to load filters'); }).finally(() => { if (!controller.signal.aborted) setBusy(false); });
    return () => controller.abort();
  }, [year, exam?.examcode, refresh, api]);
  const markup = useMemo(() => data ? new2c ? dabaNew2cMarkup({...data,examinationCenter:center},status) : new2 ? dabaNew2Markup({...data,examinationCenter:center},status) : new1 ? dabaNew1Markup(data,status) : dabaMarkup(data) : '', [data,new1,new2,new2c,status,center]);
  const choose = (label, options, value, onChange, source) => <Autocomplete disabled={busy} options={['+ Add new', ...options]} value={value || null} getOptionLabel={row => optionLabel(label,row)} filterOptions={new2b?(items,{inputValue})=>items.filter(row=>row==='+ Add new'||optionLabel(label,row).toLowerCase().includes(inputValue.toLowerCase())):undefined} isOptionEqualToValue={(a, b) => typeof a === 'string' ? a === b : a._id === b._id} onChange={(_, next) => { if (next === '+ Add new') setMaster(new2a?'/examroll':source); else { onChange(next); setData(null); } }} renderInput={params => <TextField {...params} size="small" label={label} />} />;
  const load = async () => {
    setBusy(true); setData(null);
    try {
      const response = await ep1.get(`${api}/sheet`, { params: { colid: global1.colid, academicyear: year, examcode: exam.examcode, program: program.program, programcode: program.programcode, course: course.course, coursecode: course.coursecode, ...(new2b?{consider}:{}) } });
      setData(response.data); if (!response.data.rows?.length) setNotice('No matching examroll entries');
    } catch (error) { setNotice(error.response?.data?.message || 'Unable to load DABA report'); } finally { setBusy(false); }
  };
  const print = () => {
    const popup = window.open('', '_blank');
    if (!popup) { setNotice('Allow popups to print the report'); return; }
    popup.document.write(`<!doctype html><html><head><title>${title}</title><style>${styles}</style></head><body>${markup}</body></html>`); popup.document.close();
    const ready = [...popup.document.images].map(img => img.complete ? Promise.resolve() : new Promise(resolve => { img.onload = resolve; img.onerror = resolve; }));
    Promise.all(ready).then(() => { if (!popup.closed) { popup.focus(); popup.print(); } });
  };
  const closeMaster = () => { setMaster(''); setRefresh(previous => previous + 1); setData(null); };
  const missing = data?.rows?.filter(row => !/^https?:\/\//i.test(row.photo || '')).length || 0;
  return <Stack spacing={2} sx={{ p: 2 }}><Typography variant="h5">{title}</Typography>
    <Paper variant="outlined" sx={{ p: 2 }}><Grid container spacing={2}>
      <Grid item xs={12} md={4}>{choose('Academic year', [...new Set(exams.map(row => row.academicyear))].filter(Boolean).sort().reverse(), year, value => { setYear(value || ''); setExam(null); setProgram(null); setCourse(null); }, '/conduct-exam-master')}</Grid>
      <Grid item xs={12} md={4}>{choose('Exam', exams.filter(row => row.academicyear === year), exam, value => { setExam(value); setProgram(null); setCourse(null); }, '/conduct-exam-master')}</Grid>
      <Grid item xs={12} md={4}><TextField fullWidth size="small" label="Exam code" value={exam?.examcode || ''} InputProps={{ readOnly: true }} /></Grid>
      <Grid item xs={12} md={4}>{choose('Program', unique(courses, ['program', 'programcode']), program, value => { setProgram(value); setCourse(null); }, '/conduct-exam-populate-courses')}</Grid>
      <Grid item xs={12} md={4}><TextField fullWidth size="small" label="Program code" value={program?.programcode || ''} InputProps={{ readOnly: true }} /></Grid>
      <Grid item xs={12} md={4}>{choose('Course', unique(courses.filter(row => row.program === program?.program && row.programcode === program?.programcode), ['course', 'coursecode']), course, setCourse, '/conduct-exam-populate-courses')}</Grid>
      <Grid item xs={12} md={4}><TextField fullWidth size="small" label="Course code" value={course?.coursecode || ''} InputProps={{ readOnly: true }} /></Grid>
      {(new1||new2) && <Grid item xs={12} md={4}><TextField select fullWidth size="small" label="Status" value={status} onChange={event=>setStatus(event.target.value)}><MenuItem value="Main">Main</MenuItem><MenuItem value="ATKT">ATKT</MenuItem></TextField></Grid>}
      {new2&&<Grid item xs={12} md={4}><ExaminationCenterSelect value={center} onChange={setCenter} disabled={busy} pagePath={new2c1?'/conduct-exam-daba-report-new-2c1':new2c?'/conduct-exam-daba-report-new-2c':new2b?'/conduct-exam-daba-report-new-2b':new2a?'/conduct-exam-daba-report-new-2a':'/conduct-exam-daba-report-new-2'}/></Grid>}
      {new2b&&<Grid item xs={12} md={4}><TextField select fullWidth size="small" label="Consider" disabled={busy} value={consider} onChange={event=>{setConsider(event.target.value);setData(null);}}><MenuItem value="All">All</MenuItem><MenuItem value="Admit Eligible">Admit Eligible</MenuItem></TextField></Grid>}
      <Grid item xs={12} md={8}><Stack direction="row" spacing={1}><Button variant="contained" startIcon={<Refresh />} disabled={busy || !year || !exam || !program || !course || (new2&&!center)} onClick={load}>Load sheet</Button><Button startIcon={<Print />} disabled={busy || !data?.rows?.length || (new2&&!center)} onClick={print}>Print</Button></Stack></Grid>
    </Grid></Paper>{busy && <LinearProgress />}
    {!!data?.rows?.length && <Typography>{data.rows.length} students | {(new2?dabaNew2Groups:dabaGroups)(data.rows).length} print pages</Typography>}
    {!!missing && <Alert severity="warning">{missing} students have no photo link in User. Their photo cells will remain blank.</Alert>}
    {markup && <Box sx={{ overflowX: 'auto', bgcolor: '#e5e7eb', p: 2 }}><iframe title={new2c1?'Daba new 2c1 print preview':new2c?'Daba new 2c print preview':new2b?'Daba new 2b print preview':new2?'DABA report new 2 print preview':new1?'DABA report new 1 print preview':'DABA report print preview'} style={{ width: new2?'297mm':'210mm', height: 1100, border: 0, background: '#fff' }} srcDoc={`<!doctype html><html><head><style>${styles}</style></head><body>${markup}</body></html>`} /></Box>}
    <Dialog open={!!master} fullWidth maxWidth="xl" onClose={closeMaster}><DialogTitle>Add source record<Tooltip title="Close"><IconButton onClick={closeMaster} sx={{ float: 'right' }}><Close /></IconButton></Tooltip></DialogTitle><DialogContent sx={{ height: '80vh', p: 0 }}>{master && <iframe title="Add source record" src={`${master}?embedded=1`} style={{ width: '100%', height: '100%', border: 0 }} />}</DialogContent></Dialog>
    <Snackbar open={!!notice} autoHideDuration={7000} onClose={() => setNotice('')} anchorOrigin={{ vertical: new2b?'top':'bottom', horizontal: 'center' }}><Alert variant="filled" severity="info" onClose={() => setNotice('')}>{notice}</Alert></Snackbar>
  </Stack>;
}
export default function DabaReportPage({new1=false,new2=false,new2a=false,new2b=false,new2c=false,new2c1=false}={}) { return <MenuPageShell title={new2c1?'Daba new 2c1':new2c?'Daba new 2c':new2b?'Daba new 2b':new2a?'Daba new report 2a':new2?'DABA report new 2':new1?'DABA report new 1':'DABA report new'}><Content key={`${new1}-${new2}-${new2a}-${new2b}-${new2c}-${new2c1}`} new1={new1} new2={new2||new2a||new2b||new2c||new2c1} new2a={new2a} new2b={new2b||new2c1} new2c={new2c||new2c1} new2c1={new2c1}/></MenuPageShell>; }
