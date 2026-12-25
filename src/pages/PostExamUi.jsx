import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Alert, Box, Button, IconButton, InputAdornment, Skeleton, Stack, TextField, Tooltip, Typography } from '@mui/material';
import { ChevronLeft, ChevronRight, Close, DescriptionOutlined, DownloadOutlined, MenuBookOutlined, OpenInNew, PictureAsPdfOutlined, PrintOutlined, Search } from '@mui/icons-material';
import ep1 from '../api/ep1';
import global1 from './global1';
import { card, colors, Empty, errorText, ghostSx, Hero, inputSx, Modal, Pill, solidSx, theme } from './AyurvedaExamUi';
import { downloadPdf, printHtml, wrap } from './AyurvedaExamPrint';
import { CourseChooser, ExamChooser, useExamChoice, useExamData } from './PreExamAyurvedaUi';
import { formCss } from './PreExamAyurvedaStudents';
import { TabChip } from './PreExamAyurvedaExaminers';
import { printColours } from '../utils/colourSkin';

// Shared pieces for "Ayurveda Post Exam" (/post-exam-ayurveda/*) and "Ayurveda Marks" (/ayurveda-marks/*). colid comes from the login token on the server.
const root = '/api/v2/post-exam-ayurveda', auth = () => ({ Authorization: 'Bearer ' + global1.token });
export const xapi = async (page, path, data) => (await ep1({ url: `${root}/${page}${path}`, method: data === undefined ? 'get' : 'post', data, headers: auth() })).data;
export const coursePath = (exam, course) => `/exam/${exam._id}/course/${encodeURIComponent(course.coursecode)}`;
export const getBlob = async (page, id) => (await ep1({ url: `${root}/${page}/file/${id}`, method: 'get', responseType: 'blob', headers: auth() })).data;
export async function sendFile(page, exam, course, file, studentid) {
  const form = new FormData(); if (studentid) form.append('studentid', studentid); form.append('file', file);
  return (await ep1({ url: `${root}/${page}${coursePath(exam, course)}/upload`, method: 'post', data: form, headers: auth() })).data;
}
export const alertSx = { mb: 2, borderRadius: '12px' };
export const Errors = ({ list }) => [...new Set(list.filter(Boolean))].map(e => <Alert key={e} severity="error" sx={alertSx}>{e}</Alert>);
export const Notice = ({ notice, onClose }) => (notice ? <Alert severity={notice.severity || 'success'} onClose={onClose} sx={alertSx}>{notice.text}</Alert> : null);
export const Finder = ({ value, onChange, placeholder = 'Search seat no, reg no or name' }) => <TextField size="small" placeholder={placeholder} value={value} onChange={e => onChange(e.target.value)} sx={{ ...inputSx, flex: '1 1 200px', maxWidth: 340 }} InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment> }} />;
export const Chips = ({ list, value, onChange }) => <Stack direction="row" gap={1} flexWrap="wrap">{list.map(([k, label]) => <TabChip key={k} on={value === k} label={label} onClick={() => onChange(k)} />)}</Stack>;
export const Bar = ({ children }) => <Stack direction="row" gap={1.25} alignItems="center" flexWrap="wrap" sx={{ mb: 2 }}>{children}</Stack>;
export const matches = (s, q) => { const t = q.trim().toLowerCase(); return !t || `${s.seatno} ${s.regno} ${s.rollno || ''} ${s.name}`.toLowerCase().includes(t); };
export const sizeText = n => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
export const attColor = { P: colors.green, A: colors.red, N: colors.slate, '': colors.amber }, attText = { P: 'Present', A: 'Absent', N: 'Not opted', '': 'Not marked' };
export const Att = ({ v }) => <Pill label={attText[v || '']} color={attColor[v || '']} />;
export const resultColor = r => ({ Pass: colors.green, Fail: colors.red, Absent: colors.slate }[r] || colors.amber);

// Exam and course choosers used by every page that works on one course. The choice stays in the URL (?ay=&exam=&course=).
export function useCoursePage(page, suffix = '') {
  const choice = useExamChoice(page, xapi), { exam } = choice, [params, setParams] = useSearchParams(), code = params.get('course') || '';
  const list = useExamData(page, exam, 'courses', xapi), courses = useMemo(() => list.data?.courses || [], [list.data]);
  const course = useMemo(() => courses.find(c => c.coursecode === code) || null, [courses, code]);
  const { data, error, reload } = useExamData(page, exam, course ? `course/${encodeURIComponent(course.coursecode)}${suffix}` : '', xapi);
  const setCourse = c => setParams(p => { const n = new URLSearchParams(p); if (c) n.set('course', c.coursecode); else n.delete('course'); return n; });
  return { page, choice, exam, courses, course, setCourse, data, reload, reloadCourses: list.reload, listReady: !!list.data, errors: [choice.error, list.error, error] };
}
export function CourseFrame({ ctx, eyebrow = 'Ayurveda Post Exam', icon: Icon, title, subtitle, tag, none = 'Add courses on the regulation course map or the Exam schedule.', children }) {
  const { choice, exam, courses, course, setCourse, data, errors, listReady } = ctx, wait = <Skeleton variant="rounded" height={240} sx={{ borderRadius: '16px' }} />;
  return <Box>
    <Hero eyebrow={eyebrow} icon={Icon} title={title} subtitle={subtitle} />
    <Errors list={errors} /><ExamChooser choice={choice} />
    {!exam ? <Empty icon={Icon} title="Choose an exam" text="Pick the academic year, then search for the exam." /> : !listReady ? !errors.some(Boolean) && wait : !courses.length ? <Empty icon={Icon} title="No courses for this exam" text={none} /> : <>
      <Box sx={{ ...card(colors.violet, false), p: 2.5, pb: 1.5, mb: 2.5, display: 'grid', gridTemplateColumns: { xs: '1fr', md: '2fr 1fr' }, columnGap: 2 }}><CourseChooser courses={courses} value={course} onChange={setCourse} tag={tag} /></Box>
      {!course ? <Empty icon={Icon} title="Choose a course" text={`${courses.length} course(s) in this exam.`} /> : !data ? !errors.some(Boolean) && wait : children}
    </>}
  </Box>;
}

// ---------- Print preview ----------
export const reportHtml = (title, body, extra = '') => wrap(title, `<style>${formCss}${extra}</style>${body}`);
export function PreviewDialog({ title, subtitle, html, filename, onExcel, onClose }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const pdf = async () => { setBusy(true); setError(''); try { await downloadPdf(html, filename); } catch (err) { setError(errorText(err)); } setBusy(false); };
  return <Modal title={title} subtitle={subtitle || 'Print preview'} maxWidth="md" onClose={onClose} actions={<>
    {onExcel && <Button sx={ghostSx} startIcon={<DownloadOutlined />} onClick={onExcel}>Excel</Button>}
    <Button sx={ghostSx} startIcon={<PictureAsPdfOutlined />} disabled={busy} onClick={pdf}>{busy ? 'Preparing…' : 'Download PDF'}</Button>
    <Button variant="contained" sx={solidSx} startIcon={<PrintOutlined />} onClick={() => printHtml(html)}>Print</Button></>}>
    <Errors list={[error]} />
    <Box component="iframe" title={title} srcDoc={printColours(html).replace('</head>', '<style>body{padding:28px!important;background:#fff}</style></head>')} sandbox="allow-same-origin" sx={{ width: '100%', height: '62vh', border: '1px solid', borderColor: 'divider', borderRadius: '12px', bgcolor: '#fff' }} />
  </Modal>;
}

// ---------- Viewing scans ----------
// Loads one private file with the login token and shows it. A slow file that is no longer selected is ignored.
export function FileView({ page, file, height = '66vh' }) {
  const [state, setState] = useState({ url: '', error: '' });
  useEffect(() => {
    setState({ url: '', error: '' }); if (!file) return undefined;
    let live = true, url = '';
    getBlob(page, file._id).then(b => { if (!live) return; url = URL.createObjectURL(b); setState({ url, error: '' }); }).catch(async err => { let text = errorText(err); try { text = JSON.parse(await err.response.data.text()).message || text; } catch { /* keep the general message */ } if (live) setState({ url: '', error: text }); });
    return () => { live = false; if (url) setTimeout(() => URL.revokeObjectURL(url), 1000); };
  }, [page, file]);
  if (!file) return null;
  if (state.error) return <Alert severity="error" sx={alertSx}>{state.error}</Alert>;
  if (!state.url) return <Skeleton variant="rounded" height={height} sx={{ borderRadius: '12px' }} />;
  const pdf = file.mime === 'application/pdf', image = /^image\//.test(file.mime);
  return <Box>
    <Stack direction="row" gap={1} alignItems="center" sx={{ mb: 1 }}><Typography noWrap sx={{ flex: 1, fontSize: 13, color: 'text.secondary' }}>{file.name} · {sizeText(file.size)}</Typography>
      {(pdf || image) && <Tooltip title="Open in a new tab"><IconButton size="small" aria-label="Open in a new tab" component="a" href={state.url} target="_blank" rel="noopener"><OpenInNew fontSize="small" /></IconButton></Tooltip>}
      <Tooltip title="Download"><IconButton size="small" aria-label="Download file" component="a" href={state.url} download={file.name}><DownloadOutlined fontSize="small" /></IconButton></Tooltip></Stack>
    {pdf ? <Box component="iframe" title={file.name} src={state.url} sx={{ width: '100%', height, border: '1px solid', borderColor: 'divider', borderRadius: '12px' }} />
      : image ? <Box sx={{ height, overflow: 'auto', borderRadius: '12px', border: '1px solid', borderColor: 'divider', bgcolor: '#f1f5f9' }}><img src={state.url} alt={file.name} style={{ width: '100%', display: 'block' }} /></Box>
        : <Empty icon={DescriptionOutlined} title="No preview for this file type" text="Use Download to open it." />}
  </Box>;
}
export const FileTabs = ({ files, value, onChange }) => (files.length > 1 ? <Chips list={files.map((f, i) => [f._id, `File ${i + 1}`])} value={value} onChange={onChange} /> : null);
export function BookDialog({ page, students, start, onClose }) {
  const [i, setI] = useState(start), s = students[i], [fileId, setFileId] = useState(''), file = s.files.find(f => f._id === fileId) || s.files[0];
  return <Modal title={`${s.name}`} subtitle={`${s.seatno || 'No seat number'} · ${s.regno}`} maxWidth="lg" onClose={onClose} actions={<><Button sx={ghostSx} startIcon={<ChevronLeft />} disabled={i === 0} onClick={() => setI(i - 1)}>Previous</Button><Typography sx={{ flex: 1, textAlign: 'center', fontSize: 13, color: 'text.secondary' }}>{i + 1} of {students.length}</Typography><Button sx={ghostSx} endIcon={<ChevronRight />} disabled={i === students.length - 1} onClick={() => setI(i + 1)}>Next</Button></>}>
    <Box sx={{ mb: 1 }}><FileTabs files={s.files} value={file?._id} onChange={setFileId} /></Box><FileView page={page} file={file} height="58vh" />
  </Modal>;
}
// Docked beside the marks grid, so the examiner reads the answer book while typing marks.
export function MarkingViewer({ page, students, books, solutions, current, onChange, onClose }) {
  const [fileId, setFileId] = useState(''), solution = current === 'solution', last = useRef('');
  if (!solution) last.current = current;
  const list = students.filter(s => books[s._id]?.length), s = list.find(x => x._id === last.current), at = list.indexOf(s), files = solution ? solutions : books[current] || [], file = files.find(f => f._id === fileId) || files[0];
  return <Box sx={{ ...card(solution ? colors.amber : colors.violet, false), p: 2, position: { lg: 'sticky' }, top: 12 }} data-testid="marking-viewer">
    <Stack direction="row" gap={1} alignItems="center" sx={{ mb: 1.25 }}>
      <Box sx={{ flex: 1, minWidth: 0 }}><Typography noWrap sx={{ fontWeight: 800 }}>{solution ? 'Solution' : s?.name}</Typography><Typography noWrap variant="caption" color="text.secondary">{solution ? 'Uploaded by the exam office' : `${s?.seatno || ''} · ${s?.regno || ''}`}</Typography></Box>
      {solutions.length > 0 && (solution ? s && <Button size="small" sx={ghostSx} onClick={() => onChange(s._id)}>Answer sheet</Button> : <Button size="small" sx={ghostSx} startIcon={<MenuBookOutlined />} onClick={() => onChange('solution')}>Solution</Button>)}
      {!solution && <><IconButton size="small" aria-label="Previous answer sheet" disabled={at <= 0} onClick={() => onChange(list[at - 1]._id)}><ChevronLeft /></IconButton><IconButton size="small" aria-label="Next answer sheet" disabled={at < 0 || at >= list.length - 1} onClick={() => onChange(list[at + 1]._id)}><ChevronRight /></IconButton></>}
      <IconButton size="small" aria-label="Close viewer" onClick={onClose}><Close /></IconButton>
    </Stack>
    <Box sx={{ mb: 1 }}><FileTabs files={files} value={file?._id} onChange={setFileId} /></Box><FileView page={page} file={file} height="54vh" />
  </Box>;
}

// ---------- Uploading ----------
const plain = v => String(v || '').toLowerCase();
// "W26-0001.pdf", "R10_2.pdf" and "R10 (2).pdf" go to the student whose seat, reg or roll number starts the file name.
export function matchFile(name, students) {
  const base = plain(name).replace(/\.[a-z0-9]+$/, '').trim(); let best = null, len = 0;
  for (const s of students) for (const id of [s.seatno, s.regno, s.rollno]) { const k = plain(id).trim().replace(/[/\\:]/g, '_'); if (k && k.length > len && base.startsWith(k) && !/[a-z0-9]/.test(base[k.length] || '')) { best = s; len = k.length; } }
  return best;
}
export const fileProblem = (f, words) => ((words ? /\.(pdf|png|jpe?g|docx)$/i : /\.(pdf|png|jpe?g)$/i).test(f.name) ? (f.size > 40 * 1024 * 1024 ? 'must be 40 MB or smaller' : !f.size ? 'is empty' : '') : `must be PDF, JPG${words ? ', PNG or Word' : ' or PNG'}`);
// Runs jobs three at a time and reports progress, so hundreds of scans do not flood the server.
export function useQueue() {
  const [state, setState] = useState(null), live = useRef(true);
  useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);
  const run = useCallback(async (jobs, label) => {
    let done = 0; const errors = []; setState({ label, done, total: jobs.length });
    const work = [...jobs], next = async () => { while (work.length && live.current) { const j = work.shift(); try { await j.run(); } catch (err) { errors.push(`${j.name}: ${errorText(err)}`); } done++; if (live.current) setState({ label, done, total: jobs.length }); } };
    await Promise.all([next(), next(), next()]);
    if (live.current) setState(null);
    return { errors, done: done - errors.length };
  }, []);
  return { state, run, busy: !!state };
}
export const Problems = ({ title, list, onClose }) => <Modal title={title} subtitle="Please check" onClose={onClose} actions={<Button variant="contained" sx={solidSx} onClick={onClose}>Done</Button>}><Box sx={{ maxHeight: 320, overflow: 'auto', p: 1.5, borderRadius: '12px', bgcolor: '#fef2f2' }}>{list.map((e, i) => <Typography key={i} sx={{ fontSize: 13, color: colors.red }}>• {e}</Typography>)}</Box></Modal>;
export const checkSx = { '& input[type=checkbox]': { width: 17, height: 17, accentColor: theme.main, cursor: 'pointer', margin: 0, verticalAlign: 'middle' }, '& input[type=checkbox]:disabled': { cursor: 'not-allowed', opacity: 0.45 } };
