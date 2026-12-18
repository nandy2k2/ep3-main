import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Box, Breadcrumbs, Button, ButtonBase, Chip, CircularProgress, Grid, IconButton, Link, Snackbar, Stack, Tooltip, Typography } from '@mui/material';
import { Add, ArrowBack, ArrowForward, AutoStories, Assignment, CheckCircle, FolderOpen, Layers, ListAlt, People, Refresh, School } from '@mui/icons-material';
import InstitutionCoordinatorCourseEditor from './InstitutionCoordinatorCourseEditor';
import InstitutionCoordinatorSectionManager from './InstitutionCoordinatorSectionManager';
import { coordinatorSections, coordinatorProgress } from './institutionCoordinatorSectionsUi';
import MenuPageShell from './MenuPageShell';
import api from '../api/ep1';
import global1 from './global1';
import './InstitutionCoordinatorDashboard.css';
const root = '/api/v2/institution-coordinator-dashboard';
const colors = ['#087e8b', '#b84483', '#4966c4', '#b36c16', '#397d49', '#a54c49'];
const config = () => ({ headers: { Authorization: `Bearer ${global1.token}` } });
const status = (count, total) => !total ? '#a44848' : count >= total ? '#21804a' : count / total >= 0.5 ? '#b76d09' : '#ce6433';
export function CompletionRing({ label, value, total, credit = false, detail, description, exact = false }) {
  const percentage = total > 0 ? Math.round(value / total * 10000) / 100 : null;
  const color = (credit || exact) && total && Math.abs(value - total) >= 0.000001 ? value > total ? '#bf3636' : '#b76d09' : status(value, total);
  return <Box className="icd-ring-item"><Tooltip title={description || (credit ? `${value} mapped credits / ${total || 'not configured'} Program Master credits` : `${value} of ${total} mapped courses have ${label.toLowerCase()} entries`)}>
    <Box role="img" aria-label={`${label}: ${percentage === null ? 'not configured' : `${percentage}%`}`} className="icd-ring" style={{ background: `conic-gradient(${color} ${Math.min(100, Math.max(0, percentage || 0))}%, #e8edf0 0)` }}><Box className="icd-ring-center"><Typography fontWeight={800} fontSize={18}>{percentage === null ? '—' : `${percentage}%`}</Typography></Box></Box>
  </Tooltip><Typography fontSize={12} fontWeight={700}>{label}</Typography><Typography variant="caption" color="text.secondary">{detail || `${value} / ${total || '—'}`}</Typography></Box>;
}
const sectionIcons = { assessment: Layers, workload: People, syllabus: AutoStories, material: FolderOpen, lessonplan: ListAlt, sequence: Layers, assignments: Assignment };
function CourseProgress({ course }) {
  const progress = coordinatorProgress(course);
  return <Box className="icd-course-rings">{coordinatorSections.map(section => <CompletionRing key={section.key} exact label={section.title} value={progress[section.key].value} total={1} detail={progress[section.key].detail} description={section.description} />)}</Box>;
}
export default function InstitutionCoordinatorDashboard() {
  const [addingCourse, setAddingCourse] = useState(false), [success, setSuccess] = useState('');
  const [section, setSection] = useState(null);
  const [programs, setPrograms] = useState([]), [program, setProgram] = useState(null), [semester, setSemester] = useState(null), [course, setCourse] = useState(null), [loading, setLoading] = useState(true), [notice, setNotice] = useState(''), [leaving, setLeaving] = useState(false);
  const cache = useRef(new Map()), timer = useRef(null), request = useRef(null);
  const transition = action => {
    clearTimeout(timer.current); setLeaving(true);
    timer.current = setTimeout(() => { action(); setLeaving(false); window.scrollTo({ top: 0, behavior: 'smooth' }); }, window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0 : 190);
  };
  const load = async () => {
    request.current?.abort(); const controller = new AbortController(); request.current = controller;
    setLoading(true);
    try {
      const result = await api.get(root, { ...config(), signal: controller.signal });
      if (controller.signal.aborted) return;
      setPrograms(result.data.data || []); cache.current.clear(); setProgram(null); setSemester(null); setCourse(null); setSection(null);
    } catch (error) { if (!controller.signal.aborted) setNotice(error.response?.data?.message || 'Unable to load assigned programs'); }
    finally { if (!controller.signal.aborted) setLoading(false); }
  };
  useEffect(() => { load(); return () => { request.current?.abort(); clearTimeout(timer.current); }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const openProgram = async row => {
    if (loading) return;
    if (cache.current.has(row._id)) return transition(() => { setProgram(cache.current.get(row._id)); });
    setLoading(true);
    const controller = new AbortController(); request.current = controller;
    try {
      const result = await api.get(root, { ...config(), params: { assignmentid: row._id }, signal: controller.signal });
      if (controller.signal.aborted) return;
      const detail = result.data.data?.[0]; if (!detail) throw Error('This coordinator assignment is no longer available');
      cache.current.set(row._id, detail); transition(() => { setProgram(detail); setSemester(null); setCourse(null); });
    } catch (error) { if (!controller.signal.aborted) setNotice(error.response?.data?.message || error.message); }
    finally { if (!controller.signal.aborted) setLoading(false); }
  };
  const home = () => transition(() => { setProgram(null); setSemester(null); setCourse(null); setSection(null); });
  const programHome = () => transition(() => { setSemester(null); setCourse(null); setSection(null); });
  const semesterHome = () => transition(() => { setCourse(null); setSection(null); });
  const back = !program ? null : course ? semesterHome : semester !== null ? programHome : home;
  const rows = program?.courses.filter(row => semester === null || row.semester === semester) || [];
  const openCourse = row => transition(() => { setSemester(row.semester); setCourse(row); });
  const refreshProgram = useCallback(async () => {
    if (!program) return;
    cache.current.delete(program._id);
    try {
      const result = await api.get(root, { ...config(), params: { assignmentid: program._id } });
      const fresh = result.data.data?.[0];
      if (!fresh) throw Error('Program assignment is no longer available');
      cache.current.set(fresh._id, fresh); setProgram(fresh);
      if (course) setCourse(fresh.courses.find(row => row.key === course.key) || null);
      setPrograms(previous => previous.map(row => row._id === fresh._id ? fresh : row));
    } catch (error) { setNotice(error.response?.data?.message || 'Saved, but refresh failed. Please refresh the dashboard.'); }
  }, [program, course]);
  const courseSaved = async () => {
    setAddingCourse(false); setSuccess('Course saved to Regulation Course Map'); await refreshProgram();
  };
  return <MenuPageShell title="Institution coordinator dashboard"><Box className="icd-page">
    <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1} sx={{ mb: 2 }}><Stack direction="row" alignItems="center" spacing={1}>{back && <Tooltip title="Back"><IconButton aria-label="Back" onClick={back}><ArrowBack /></IconButton></Tooltip>}<Breadcrumbs aria-label="Dashboard breadcrumb"><Link component="button" onClick={home}>Assigned programs</Link>{program && <Link component="button" onClick={programHome}>{program.program}</Link>}{semester !== null && <Link component="button" onClick={semesterHome}>Year/Sem {semester}</Link>}{course && <Typography color="text.primary">{course.coursecode}</Typography>}</Breadcrumbs></Stack><Tooltip title="Refresh dashboard"><IconButton aria-label="Refresh dashboard" disabled={loading} onClick={load}><Refresh /></IconButton></Tooltip></Stack>
    <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" gap={2} sx={{ mb: 3 }}><Box><Typography variant="h5" fontWeight={800}>{course?.course || (semester !== null ? `Year/Sem ${semester}` : program?.program) || 'Your assigned programs'}</Typography><Typography color="text.secondary" variant="body2">{program ? `${program.programcode} · ${program.academicyear} · ${program.regulation}${program.institution ? ` · ${program.institution}` : ''}` : `${programs.length} program assignments`}</Typography></Box>{program && <Chip icon={program.complete ? <CheckCircle /> : <Layers />} color={program.complete ? 'success' : 'warning'} label={program.complete ? 'Complete' : 'In progress'} variant="outlined" />}</Stack>
    {loading && <Stack direction="row" spacing={1} alignItems="center" role="status" sx={{ mb: 2 }}><CircularProgress size={20} /><Typography>Loading program data…</Typography></Stack>}
    <Box key={`${program?._id || 'home'}-${semester}-${course?.key || ''}`} className={`icd-stage ${leaving ? 'icd-leaving' : ''}`}>
      {!program && <><Grid container spacing={2}>{programs.map((row, index) => <Grid item xs={12} md={6} xl={4} key={row._id}><ButtonBase className="icd-program-card" onClick={() => openProgram(row)} disabled={loading} sx={{ borderTop: `5px solid ${row.complete ? '#21804a' : colors[index % colors.length]}`, backgroundColor: row.complete ? '#f3fbf6' : '#fff' }}><Box className="icd-card-body"><Stack direction="row" alignItems="center" justifyContent="space-between"><School sx={{ color: colors[index % colors.length] }} /><Chip size="small" color={row.complete ? 'success' : 'warning'} variant="outlined" label={row.complete ? 'Complete' : 'In progress'} /></Stack><Typography variant="h6" fontWeight={800} sx={{ mt: 1 }}>{row.program}</Typography><Typography color="text.secondary" variant="body2">{row.programcode} · {row.academicyear} · {row.regulation}</Typography>{row.institution && <Typography variant="caption" color="text.secondary">{row.institution}</Typography>}<Stack direction="row" justifyContent="space-around" gap={1} sx={{ my: 3 }}><CompletionRing label="Credits" value={row.credits} total={row.expectedCredits} credit /><CompletionRing label="Syllabus" value={row.syllabusCount} total={row.courseCount} /><CompletionRing label="Assessment" value={row.assessmentCount} total={row.courseCount} /></Stack><Stack direction="row" justifyContent="space-between"><Typography variant="body2">{row.courseCount} courses · {row.semesters.length} semesters</Typography><ArrowForward fontSize="small" /></Stack></Box></ButtonBase></Grid>)}</Grid>{!loading && !programs.length && <Alert severity="info">No active Exam Coordinator program assignments are linked to your login.</Alert>}</>}
      {program && <>
        {!course && semester === null && <Grid container spacing={2} sx={{ mb: 3 }}>{program.semesters.map((value) => {
          const items = program.courses.filter(row => row.semester === value), ready = items.length && items.every(row => Object.values(coordinatorProgress(row)).every(item => item.complete));
          return <Grid item xs={12} md={6} xl={4} key={value}><ButtonBase className="icd-semester-card" sx={{ borderLeft: `4px solid ${ready ? '#21804a' : '#ce8a17'}`, bgcolor: ready ? '#f3fbf6' : '#fffdf7' }} onClick={() => transition(() => { setSemester(value); })}><Stack spacing={2} sx={{ width: '100%' }}><Stack direction="row" justifyContent="space-between"><Typography fontWeight={800}>Year/Sem {value}</Typography><ArrowForward fontSize="small" /></Stack><Typography variant="body2" color="text.secondary">{items.length} courses · {items.reduce((sum, row) => sum + Number(row.credit || 0), 0)} credits</Typography><Stack direction="row" justifyContent="space-around" gap={1}><CompletionRing label="Courses" value={items.length} total={items.length} detail={`${items.length} mapped`} description={`${items.length} mapped courses in this semester; no target course count is configured`} /><CompletionRing label="Assessment" value={items.filter(row => coordinatorProgress(row).assessment.complete).length} total={items.length} /><CompletionRing label="Syllabus" value={items.filter(row => row.syllabus.length).length} total={items.length} /></Stack></Stack></ButtonBase></Grid>;
        })}</Grid>}
        {course && <Stack direction="row" spacing={1} sx={{ mb: 2 }}><Chip label={course.coursetype} /><Chip label={`${course.credit} credits`} /><Chip label={course.deliverytype || 'Compulsory'} /></Stack>}
        {!course && semester !== null && <>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}><Typography variant="h6" fontWeight={700}>Courses ({rows.length})</Typography><Button variant="contained" startIcon={<Add />} onClick={() => setAddingCourse(true)}>Add course</Button></Stack>
          <Grid container spacing={2}>{rows.map((row, index) => {
            const ready = Object.values(coordinatorProgress(row)).every(item => item.complete);
            return <Grid item xs={12} md={6} xl={4} key={row.key}><ButtonBase aria-label={`Open course ${row.course} (${row.coursecode})`} className="icd-program-card" sx={{ borderTop: `4px solid ${ready ? '#21804a' : '#ce8a17'}` }} onClick={() => openCourse(row)}><Box className="icd-card-body"><Stack direction="row" justifyContent="space-between"><School sx={{ color: colors[index % colors.length] }} /><Chip size="small" label={ready ? 'Complete' : 'In progress'} color={ready ? 'success' : 'warning'} /></Stack><Typography variant="h6" fontWeight={800} sx={{ mt: 1 }}>{row.course}</Typography><Typography variant="body2" color="text.secondary">{row.coursecode} · {row.coursetype} · {row.credit} credits</Typography><CourseProgress course={row} /><ArrowForward fontSize="small" sx={{ float: 'right' }} /></Box></ButtonBase></Grid>;
          })}</Grid>
          {!rows.length && <Alert severity="info" sx={{ mt: 2 }}>No courses are mapped for this semester.</Alert>}
        </>}
        {course && <Grid container spacing={2}>{coordinatorSections.map((item, index) => {
          const progress = coordinatorProgress(course)[item.key], Icon = sectionIcons[item.key];
          const color = progress.complete ? '#21804a' : progress.percentage > 100 ? '#bf3636' : progress.percentage > 0 ? '#b76d09' : '#ce6433';
          return <Grid item xs={12} sm={6} lg={4} key={item.key}><ButtonBase aria-label={`Open ${item.title}`} className="icd-section-card" sx={{ borderTop: `4px solid ${color}`, bgcolor: progress.complete ? '#f3fbf6' : '#fff' }} onClick={() => setSection(item.key)}><Stack spacing={2} sx={{ width: '100%' }}><Stack direction="row" alignItems="center" justifyContent="space-between"><Icon sx={{ color: colors[index % colors.length] }} /><Typography fontWeight={800}>{item.title}</Typography><ArrowForward fontSize="small" /></Stack><CompletionRing label={item.title} exact value={progress.value} total={1} detail={progress.detail} description={item.description} /><Chip size="small" color={progress.complete ? 'success' : progress.percentage > 100 ? 'error' : 'warning'} variant="outlined" label={progress.complete ? 'Complete' : progress.percentage > 100 ? 'Over 100%' : 'Pending'} /></Stack></ButtonBase></Grid>;
        })}</Grid>}
        <Button startIcon={<ArrowBack />} onClick={back} sx={{ mt: 3 }}>Back</Button>
      </>}
    </Box>
    <Snackbar open={Boolean(notice)} autoHideDuration={6000} onClose={() => setNotice('')} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}><Alert severity="error" onClose={() => setNotice('')}>{notice}</Alert></Snackbar>
    <Snackbar open={Boolean(success)} autoHideDuration={5000} onClose={() => setSuccess('')} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}><Alert severity="success" onClose={() => setSuccess('')}>{success}</Alert></Snackbar>
    {addingCourse && <InstitutionCoordinatorCourseEditor program={program} semester={semester} onClose={() => setAddingCourse(false)} onSaved={courseSaved} />}
    {section && course && <InstitutionCoordinatorSectionManager key={section} kind={section} program={program} course={course} onClose={() => setSection(null)} onChanged={refreshProgram} onSection={setSection} />}
  </Box></MenuPageShell>;
}
