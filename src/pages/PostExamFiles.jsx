import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Autocomplete, Box, Button, IconButton, LinearProgress, MenuItem, Stack, TextField, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { AutoAwesomeOutlined, CheckCircleOutline, CloudUploadOutlined, DeleteOutline, DescriptionOutlined, FactCheckOutlined, FindInPageOutlined, GroupsOutlined, HourglassEmptyOutlined, KeyOutlined, LibraryBooksOutlined, MenuBookOutlined, UploadFile, VisibilityOutlined, WarningAmberOutlined } from '@mui/icons-material';
import { Cancel, card, colors, Empty, errorText, ghostSx, inputSx, Modal, Pill, solidSx, theme, Tiles } from './AyurvedaExamUi';
import { gridSx, StudentAvatar } from './PreExamAyurvedaUi';
import { ConfirmDialog } from './PostExamStudents';
import { alertSx, Bar, BookDialog, Chips, CourseFrame, coursePath, Errors, FileView, Finder, fileProblem, matches, matchFile, Notice, Problems, sendFile, sizeText, useCoursePage, useQueue, xapi } from './PostExamUi';

const accept = '.pdf,.png,.jpg,.jpeg';
const needPresent = <Empty icon={GroupsOutlined} title="No students marked Present" text="Mark attendance for this course on Ayurveda Post Exam > Attendance. Only Present students are listed here." />;
export const Progress = ({ state }) => (state ? <Box sx={{ ...card(theme.main, false), p: 2, mb: 2 }} role="status"><Stack direction="row" justifyContent="space-between" sx={{ mb: 1 }}><Typography sx={{ fontWeight: 700 }}>{state.label}</Typography><Typography color="text.secondary">{state.done} of {state.total}</Typography></Stack><LinearProgress variant="determinate" value={(state.done / state.total) * 100} sx={{ height: 7, borderRadius: 9, bgcolor: alpha(theme.main, 0.12), '& .MuiLinearProgress-bar': { bgcolor: theme.main } }} /></Box> : null);
// One hidden input for a student and one for many files matched by their names.
function usePicker(onFiles) {
  const input = useRef(null), target = useRef(null);
  return { pick: (t, multiple = true) => { target.current = t; input.current.multiple = multiple; input.current.click(); }, el: <input ref={input} type="file" hidden accept={accept} data-testid="file-input" onChange={e => { const files = [...e.target.files]; e.target.value = ''; if (files.length) onFiles(files, target.current); }} /> };
}
// Decides which student each file belongs to and lists the files that cannot be used.
export function planUploads(files, student, students, single) {
  const jobs = [], problems = [], used = new Set();
  files.forEach(f => {
    const bad = fileProblem(f), s = student || matchFile(f.name, students);
    if (bad) problems.push(`${f.name} ${bad}`); else if (!s) problems.push(`${f.name}: no present student has this seat, reg or roll number`);
    else if (single && used.has(s.studentid)) problems.push(`${f.name}: ${s.regno} already has a file in this selection`); else { used.add(s.studentid); jobs.push({ file: f, student: s }); }
  });
  return { jobs, problems };
}

// ---------- Answer sheet upload ----------
export function PostExamAnswerSheetsPage() {
  const ctx = useCoursePage('answer-sheets'), { page, exam, course, data, reload } = ctx, queue = useQueue(), [view, setView] = useState('all'), [q, setQ] = useState(''), [popup, setPopup] = useState(null), [notice, setNotice] = useState(null);
  const students = useMemo(() => (data?.students || []).filter(s => s.attendance === 'P'), [data]), done = students.filter(s => s.files.length), waiting = (data?.students || []).filter(s => !s.attendance).length;
  const upload = async (files, student) => {
    const { jobs, problems } = planUploads(files, student, students); setNotice(null);
    const r = jobs.length ? await queue.run(jobs.map(j => ({ name: j.file.name, run: () => sendFile(page, exam, course, j.file, j.student.studentid) })), 'Uploading answer sheets') : { errors: [], done: 0 };
    if (r.done) { setNotice({ text: `${r.done} answer sheet(s) uploaded and saved.` }); reload(); }
    const all = [...problems, ...r.errors]; if (all.length) setPopup({ problems: all });
  };
  const picker = usePicker(upload), shown = students.filter(s => matches(s, q) && (view === 'all' || (view === 'done') === !!s.files.length)), withFiles = shown.filter(s => s.files.length);
  return <CourseFrame ctx={ctx} icon={CloudUploadOutlined} title="Answer sheet upload" subtitle="Upload the scanned answer books of students who were present." tag={c => <Pill label={`${c.answers} file(s)`} color={c.answers ? colors.green : colors.slate} />}>{data && (!students.length ? needPresent : <>
    <Notice notice={notice} onClose={() => setNotice(null)} />{waiting > 0 && <Alert severity="info" sx={alertSx}>{waiting} student(s) have no attendance yet and are not listed.</Alert>}
    <Tiles tiles={[{ label: 'Present students', value: students.length, icon: GroupsOutlined, color: colors.blue }, { label: 'With answer sheet', value: done.length, icon: CheckCircleOutline, color: colors.green }, { label: 'Still to upload', value: students.length - done.length, icon: HourglassEmptyOutlined, color: colors.amber }, { label: 'Files', value: students.reduce((n, s) => n + s.files.length, 0), icon: LibraryBooksOutlined, color: colors.violet }]} />
    <Progress state={queue.state} />
    <Bar><Chips value={view} onChange={setView} list={[['all', 'All'], ['todo', 'To upload'], ['done', 'Uploaded']]} /><Finder value={q} onChange={setQ} /><Box sx={{ flex: 1 }} /><Button variant="contained" sx={solidSx} startIcon={<CloudUploadOutlined />} disabled={queue.busy} onClick={() => picker.pick(null)}>Upload many</Button></Bar>
    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>For Upload many, start each file name with the seat, reg or roll number, for example {students[0].seatno || students[0].regno}.pdf or {students[0].regno}_2.pdf. PDF, JPG or PNG, up to 40 MB each.</Typography>
    <Box sx={gridSx}><table><thead><tr><th>Sr</th><th className="l">Seat no</th><th className="l">Student</th><th className="l">Reg no</th><th className="l">Answer sheets</th><th /></tr></thead><tbody>{shown.map((s, i) => <tr key={s.studentid}><td>{i + 1}</td><td className="l b">{s.seatno || '—'}</td><td className="l">{s.name}</td><td className="l">{s.regno}</td>
      <td className="l">{s.files.length ? <Stack direction="row" gap={0.75} flexWrap="wrap">{s.files.map((f, n) => <Stack key={f._id} direction="row" alignItems="center" sx={{ borderRadius: '8px', bgcolor: alpha(colors.green, 0.1), pl: 1.25 }}><Tooltip title={`${f.name} · ${sizeText(f.size)}`}><Typography sx={{ fontSize: 12.5, fontWeight: 700, color: colors.green }}>File {n + 1}</Typography></Tooltip><IconButton size="small" aria-label={`Delete file ${n + 1} of ${s.regno}`} onClick={() => setPopup({ del: f, student: s })}><DeleteOutline sx={{ fontSize: 16 }} /></IconButton></Stack>)}</Stack> : <Pill label="Not uploaded" color={colors.amber} />}</td>
      <td><Stack direction="row" gap={1} justifyContent="flex-end">{s.files.length > 0 && <Button size="small" sx={ghostSx} startIcon={<VisibilityOutlined />} onClick={() => setPopup({ view: withFiles.indexOf(s) })}>View</Button>}<Button size="small" sx={ghostSx} startIcon={<UploadFile />} disabled={queue.busy} aria-label={`Upload answer sheet of ${s.regno}`} onClick={() => picker.pick(s)}>{s.files.length ? 'Add' : 'Upload'}</Button></Stack></td></tr>)}</tbody></table>{!shown.length && <Typography color="text.secondary" sx={{ p: 3, textAlign: 'center' }}>No students in this view.</Typography>}</Box>
    {picker.el}
    {popup?.problems && <Problems title={`${popup.problems.length} file(s) not uploaded`} list={popup.problems} onClose={() => setPopup(null)} />}
    {popup?.view !== undefined && <BookDialog page={page} students={withFiles} start={popup.view} onClose={() => setPopup(null)} />}
    {popup?.del && <ConfirmDialog title="Delete answer sheet" text={`Delete ${popup.del.name} of ${popup.student.name} (${popup.student.regno})? This cannot be undone.`} label="Delete" onClose={() => setPopup(null)} onConfirm={async () => { await xapi(page, `/file/${popup.del._id}/delete`, {}); setPopup(null); reload(); }} />}
  </>)}</CourseFrame>;
}

// ---------- Answer sheet view ----------
export function PostExamAnswerViewPage() {
  const ctx = useCoursePage('answer-sheet-view'), { page, data } = ctx, [view, setView] = useState('all'), [q, setQ] = useState(''), [open, setOpen] = useState(null);
  const students = data?.students || [], shown = students.filter(s => matches(s, q) && (view === 'all' || (view === 'done') === !!s.files.length)), withFiles = shown.filter(s => s.files.length);
  return <CourseFrame ctx={ctx} icon={FindInPageOutlined} title="Answer sheet view" subtitle="Open the uploaded answer sheets of any student." tag={c => <Pill label={`${c.answers} file(s)`} color={c.answers ? colors.green : colors.slate} />}>{data && (!students.length ? <Empty icon={GroupsOutlined} title="No approved students" text="Approve students on Confirm students for exam." /> : <>
    <Tiles tiles={[{ label: 'Students', value: students.length, icon: GroupsOutlined, color: colors.blue }, { label: 'With answer sheet', value: students.filter(s => s.files.length).length, icon: CheckCircleOutline, color: colors.green }, { label: 'Files', value: students.reduce((n, s) => n + s.files.length, 0), icon: LibraryBooksOutlined, color: colors.violet }]} />
    <Bar><Chips value={view} onChange={setView} list={[['all', 'All'], ['done', 'Uploaded'], ['todo', 'Not uploaded']]} /><Finder value={q} onChange={setQ} /></Bar>
    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: 2 }}>{shown.map(s => { const has = s.files.length > 0, color = has ? theme.main : s.attendance === 'A' ? colors.red : colors.amber; return <Box key={s.studentid} sx={{ ...card(color, false), p: 2, display: 'flex', gap: 1.5, alignItems: 'center' }}><StudentAvatar student={s} size={46} /><Box sx={{ flex: 1, minWidth: 0 }}><Typography noWrap sx={{ fontWeight: 800, color: 'text.primary' }}>{s.name}</Typography><Typography noWrap variant="caption" color="text.secondary" component="div">{s.seatno || 'No seat no'} · {s.regno}</Typography><Typography sx={{ fontSize: 12.5, fontWeight: 700, color }}>{has ? `${s.files.length} file(s)` : s.attendance === 'A' ? 'Absent' : 'Not uploaded'}</Typography></Box>{has && <Button size="small" sx={ghostSx} startIcon={<VisibilityOutlined />} aria-label={`View answer sheets of ${s.regno}`} onClick={() => setOpen(withFiles.indexOf(s))}>View</Button>}</Box>; })}</Box>
    {!shown.length && <Empty icon={GroupsOutlined} title="No students in this view" />}
    {open !== null && <BookDialog page={page} students={withFiles} start={open} onClose={() => setOpen(null)} />}
  </>)}</CourseFrame>;
}

// ---------- Solutions ----------
export function PostExamSolutionsPage() {
  const ctx = useCoursePage('solutions'), { page, exam, course, data, reload } = ctx, queue = useQueue(), input = useRef(null), [popup, setPopup] = useState(null), [notice, setNotice] = useState(null), files = data?.files || [];
  const upload = async list => {
    const bad = list.filter(f => fileProblem(f, true)), good = list.filter(f => !fileProblem(f, true)), r = good.length ? await queue.run(good.map(f => ({ name: f.name, run: () => sendFile(page, exam, course, f) })), 'Uploading solution') : { errors: [], done: 0 };
    if (r.done) { setNotice({ text: `${r.done} file(s) uploaded. Examiners of this course can open them while marking.` }); reload(); }
    const all = [...bad.map(f => `${f.name} ${fileProblem(f, true)}`), ...r.errors]; if (all.length) setPopup({ problems: all });
  };
  return <CourseFrame ctx={ctx} icon={MenuBookOutlined} title="Upload solution" subtitle="Model answers that examiners can open while marking and rechecking." tag={c => (c.solutions ? <Pill label="Uploaded" color={colors.green} /> : null)}>{data && <>
    <Notice notice={notice} onClose={() => setNotice(null)} /><Progress state={queue.state} />
    <input ref={input} type="file" hidden multiple accept={`${accept},.docx`} data-testid="file-input" onChange={e => { const l = [...e.target.files]; e.target.value = ''; if (l.length) upload(l); }} />
    {!files.length ? <Empty icon={MenuBookOutlined} title="No solution uploaded" text="Upload the solution as PDF, Word, JPG or PNG, up to 40 MB each. PDF opens beside the marks grid." action={<Button variant="contained" sx={solidSx} startIcon={<UploadFile />} disabled={queue.busy} onClick={() => input.current.click()}>Upload solution</Button>} /> : <>
      <Bar><Typography sx={{ fontWeight: 800, flex: 1 }}>{files.length} file(s) for {course.course}</Typography><Button variant="contained" sx={solidSx} startIcon={<UploadFile />} disabled={queue.busy} onClick={() => input.current.click()}>Add file</Button></Bar>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 2 }}>{files.map(f => <Box key={f._id} sx={{ ...card(colors.violet, false), p: 2, display: 'flex', gap: 1.5, alignItems: 'center' }}><DescriptionOutlined sx={{ color: colors.violet, fontSize: 34 }} /><Box sx={{ flex: 1, minWidth: 0 }}><Typography noWrap sx={{ fontWeight: 700 }} title={f.name}>{f.name}</Typography><Typography variant="caption" color="text.secondary">{sizeText(f.size)} · {new Date(f.createdAt).toLocaleDateString('en-IN')}</Typography></Box><IconButton aria-label={`View ${f.name}`} onClick={() => setPopup({ view: f })}><VisibilityOutlined /></IconButton><IconButton aria-label={`Delete ${f.name}`} onClick={() => setPopup({ del: f })}><DeleteOutline /></IconButton></Box>)}</Box></>}
    {popup?.problems && <Problems title={`${popup.problems.length} file(s) not uploaded`} list={popup.problems} onClose={() => setPopup(null)} />}
    {popup?.view && <Modal title={popup.view.name} subtitle="Solution" maxWidth="lg" onClose={() => setPopup(null)}><FileView page={page} file={popup.view} /></Modal>}
    {popup?.del && <ConfirmDialog title="Delete solution" text={`Delete ${popup.del.name}? Examiners will no longer see it.`} label="Delete" onClose={() => setPopup(null)} onConfirm={async () => { await xapi(page, `/file/${popup.del._id}/delete`, {}); setPopup(null); reload(); }} />}
  </>}</CourseFrame>;
}

// ---------- OMR ----------
const letters = ['A', 'B', 'C', 'D'];
const Bubble = ({ on, color = theme.main, children, ...p }) => <Box component="button" type="button" aria-pressed={on} {...p} sx={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, m: '0 !important', py: '0 !important', px: children.length > 1 ? '10px !important' : '0 !important', lineHeight: 1, width: children.length > 1 ? 'auto' : 30, minWidth: 0, height: 30, borderRadius: '15px', border: '1.5px solid', borderColor: on ? color : '#cbd5e1', bgcolor: on ? `${color} !important` : '#fff !important', color: on ? '#fff !important' : '#475569 !important', fontWeight: 700, fontSize: 12.5, cursor: 'pointer' }}>{children}</Box>;
export function KeyDialog({ data, onClose, onSave }) {
  const old = data.key, sections = data.pattern.filter(s => s.count <= 100), guess = old ? sections.find(s => s.no === old.section) : sections.find(s => /multiple choice|mcq|objective/i.test(s.title)) || sections[0];
  const [section, setSection] = useState((guess || sections[0]).no), part = sections.find(s => s.no === section), [answers, setAnswers] = useState(() => Array.from({ length: part.count }, (_, i) => old?.answers[i] || '')), [target, setTarget] = useState(old ? old.targetpaperid || '' : data.suggested), [quick, setQuick] = useState(''), [touched, setTouched] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const missing = answers.map((a, i) => (a ? 0 : i + 1)).filter(Boolean);
  const pickSection = n => { const p = sections.find(s => s.no === n); setSection(n); setAnswers(a => Array.from({ length: p.count }, (_, i) => a[i] || '')); };
  const fromPaper = (data.paperKeys || []).map(p => ({ type: p.type, found: p.answers.filter(a => a.section === section) })).filter(p => p.found.length);
  const fillFrom = found => setAnswers(a => a.map((x, i) => found.find(f => f.no === `${section}.${i + 1}`)?.answer || x));
  const typeQuick = v => { setQuick(v); const found = v.toUpperCase().replace(/[^A-D]/g, ''); if (found) setAnswers(a => a.map((x, i) => found[i] || x)); };
  const go = async () => { setTouched(true); if (missing.length) return; setBusy(true); setError(''); try { await onSave({ section, answers, targetpaperid: target, revision: old?.revision || 0 }); } catch (err) { setError(errorText(err)); setBusy(false); } };
  return <Modal title="Answer key" subtitle="OMR questions" maxWidth="md" onClose={onClose} actions={<><Typography sx={{ mr: 'auto', fontSize: 13, color: 'text.secondary' }}>{part.count} questions × {part.marks} = {part.count * part.marks} marks</Typography><Cancel onClick={onClose} /><Button variant="contained" sx={solidSx} disabled={busy} onClick={go}>{busy ? 'Saving…' : 'Save key'}</Button></>}>
    <Errors list={[error]} />{old && <Alert severity="info" sx={alertSx}>Saving a changed key marks every OMR sheet again. The AI is not used for this.</Alert>}
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1.3fr' }, gap: 2, mb: 1 }}>
      <TextField select size="small" label="Section on the OMR sheet" value={section} onChange={e => pickSection(Number(e.target.value))} sx={inputSx} helperText=" ">{sections.map(s => <MenuItem key={s.no} value={s.no}>{`Q${s.no} · ${s.title} (${s.count} × ${s.marks})`}</MenuItem>)}</TextField>
      <TextField select size="small" label="Also update external marks in Exam Ayurveda" value={target} onChange={e => setTarget(e.target.value)} sx={inputSx} InputLabelProps={{ shrink: true }} SelectProps={{ displayEmpty: true }} helperText={data.targets.length ? 'Fills the same questions on every examiner sheet there' : 'This course is not open in Exam Ayurveda'}><MenuItem value="">Do not update</MenuItem>{data.targets.map(t => <MenuItem key={t._id} value={t._id}>{t.label}</MenuItem>)}</TextField>
      <TextField size="small" label="Quick entry" InputLabelProps={{ shrink: true }} placeholder="Type or paste, for example ABCDA BDCA" value={quick} onChange={e => typeQuick(e.target.value)} sx={{ ...inputSx, gridColumn: '1 / -1' }} />
    </Box>
    {fromPaper.map((p, i) => <Button key={i} size="small" sx={{ ...ghostSx, mr: 1 }} onClick={() => fillFrom(p.found)}>Use right answers of accepted {p.type} ({p.found.length})</Button>)}
    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 1, mt: 1.5 }}>{answers.map((a, i) => <Stack key={i} direction="row" gap={0.75} alignItems="center" sx={{ p: 0.75, borderRadius: '10px', bgcolor: touched && !a ? alpha(colors.red, 0.08) : '#f8fafc' }}><Typography sx={{ width: 26, fontWeight: 800, fontSize: 13, textAlign: 'right', mr: 0.5 }}>{i + 1}</Typography>{letters.map(l => <Bubble key={l} on={a === l} aria-label={`Question ${i + 1} answer ${l}`} onClick={() => setAnswers(x => x.map((y, j) => (j === i ? l : y)))}>{l}</Bubble>)}</Stack>)}</Box>
    {touched && missing.length > 0 && <Typography color="error" variant="caption" role="alert">Choose the answer of question {missing.slice(0, 10).join(', ')}{missing.length > 10 ? ' and others' : ''}</Typography>}
  </Modal>;
}
function ReviewDialog({ page, student, omrKey, onClose, onSave }) {
  const o = student.omr, [answers, setAnswers] = useState(() => o.answers.map(a => a.a)), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const total = answers.reduce((t, a, i) => t + (a === omrKey.answers[i] ? omrKey.marks : 0), 0), file = student.files.find(f => f._id === o.fileid) || student.files[0];
  return <Modal title={`${student.name} · ${total} of ${omrKey.count * omrKey.marks}`} subtitle={`${student.seatno || ''} · ${student.regno}`} maxWidth="lg" onClose={onClose} actions={<><Typography sx={{ mr: 'auto', fontSize: 13, color: 'text.secondary' }}>Read by {o.provider} ({o.model})</Typography><Cancel onClick={onClose} /><Button variant="contained" sx={solidSx} disabled={busy} onClick={async () => { setBusy(true); setError(''); try { await onSave(answers); } catch (err) { setError(errorText(err)); setBusy(false); } }}>{busy ? 'Saving…' : 'Confirm and update marks'}</Button></>}>
    <Errors list={[error]} />{o.reasons.length > 0 && o.status === 'Needs review' && <Alert severity="warning" sx={alertSx}>{o.reasons.map(r => <div key={r}>{r}</div>)}</Alert>}
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2.5 }}><FileView page={page} file={file} height="56vh" />
      <Box sx={{ maxHeight: '60vh', overflow: 'auto' }}>{answers.map((a, i) => { const right = a === omrKey.answers[i], unsure = !o.answers[i]?.sure; return <Stack key={i} direction="row" gap={0.75} alignItems="center" sx={{ p: 0.75, mb: 0.5, borderRadius: '10px', bgcolor: unsure ? alpha(colors.amber, 0.12) : '#f8fafc' }}><Typography sx={{ width: 28, fontWeight: 800, fontSize: 13, textAlign: 'right', mr: 0.5 }}>{i + 1}</Typography>{[...letters, ''].map(l => <Bubble key={l || 'blank'} on={a === l} color={l ? (right ? colors.green : colors.red) : colors.slate} aria-label={`Question ${i + 1} marked ${l || 'blank'}`} onClick={() => setAnswers(x => x.map((y, j) => (j === i ? l : y)))}>{l || 'Blank'}</Bubble>)}{a === 'MULTI' && <Pill label="Multiple" color={colors.red} />}<Typography sx={{ ml: 'auto', pr: 1, fontSize: 12.5, color: 'text.secondary' }}>Key {omrKey.answers[i]}</Typography></Stack>; })}</Box></Box>
  </Modal>;
}
const omrColor = s => (s === 'Updated' ? colors.green : colors.amber);
export function PostExamOmrPage() {
  const ctx = useCoursePage('omr'), { page, exam, course, data, reload } = ctx, queue = useQueue(), [q, setQ] = useState(''), [view, setView] = useState('all'), [popup, setPopup] = useState(null), [notice, setNotice] = useState(null), [ai, setAi] = useState({ provider: '', model: '', ollamaConfigId: '' });
  const students = useMemo(() => (data?.students || []).filter(s => s.attendance === 'P'), [data]), omrKey = data?.key, info = data?.ai;
  useEffect(() => { if (!info || ai.provider) return; const provider = Object.keys(info.models).find(p => info.ready[p]) || 'Gemini'; setAi({ provider, model: provider === 'Ollama' ? info.ollama[0]?.model || '' : info.models[provider][0] || '', ollamaConfigId: info.ollama[0]?._id || '' }); }, [info, ai.provider]);
  const setProvider = provider => setAi({ provider, model: provider === 'Ollama' ? info.ollama[0]?.model || '' : info.models[provider][0], ollamaConfigId: info.ollama[0]?._id || '' });
  const canRead = !!omrKey && !!info?.ready[ai.provider] && !!ai.model.trim() && (ai.provider !== 'Ollama' || !!ai.ollamaConfigId), why = !omrKey ? 'Save the answer key first' : !info?.ready[ai.provider] ? `Add an active ${ai.provider} ${ai.provider === 'Ollama' ? 'configuration' : 'API key in AI configuration'}` : !ai.model.trim() ? 'Choose a model' : '';
  const readJob = (s, fileid, notes) => ({ name: s.regno, run: async () => { const r = await xapi(page, `${coursePath(exam, course)}/omr/read`, { ...ai, model: ai.model.trim(), fileid }); (r.notes || []).forEach(n => notes.add(n)); } });
  const finish = (r, notes, extra = []) => { reload(); if (r.done) setNotice({ severity: notes.size ? 'warning' : 'success', text: `${r.done} OMR sheet(s) read.${notes.size ? ` ${[...notes].join('. ')}.` : ' Clear sheets are updated; doubtful ones are listed under Needs review.'}` }); const all = [...extra, ...r.errors]; if (all.length) setPopup({ problems: all }); };
  const upload = async (files, student) => {
    const { jobs, problems } = planUploads(files, student, students, true), uploaded = [], notes = new Set(); setNotice(null);
    const up = jobs.length ? await queue.run(jobs.map(j => ({ name: j.file.name, run: async () => { const r = await sendFile(page, exam, course, j.file, j.student.studentid); uploaded.push([j.student, r.file._id]); } })), 'Uploading OMR sheets') : { errors: [], done: 0 };
    if (uploaded.length && canRead) { finish(await queue.run(uploaded.map(([s, id]) => readJob(s, id, notes)), `Reading with ${ai.provider}`), notes, [...problems, ...up.errors]); return; }
    if (uploaded.length) { reload(); setNotice({ severity: 'info', text: `${uploaded.length} OMR sheet(s) uploaded but not read: ${why}.` }); }
    const all = [...problems, ...up.errors]; if (all.length) setPopup({ problems: all });
  };
  const readAll = async list => { const notes = new Set(); setNotice(null); finish(await queue.run(list.map(s => readJob(s, s.files[0]._id, notes)), `Reading with ${ai.provider}`), notes); };
  const picker = usePicker(upload), review = students.filter(s => s.omr?.status === 'Needs review' && s.files.length), unread = students.filter(s => s.files.length && !s.omr), updated = students.filter(s => s.omr?.status === 'Updated');
  const shown = students.filter(s => matches(s, q) && (view === 'all' || (view === 'review' ? review : view === 'unread' ? unread : view === 'updated' ? updated : students.filter(x => !x.files.length)).includes(s)));
  const max = omrKey ? omrKey.count * omrKey.marks : 0;
  return <CourseFrame ctx={ctx} icon={AutoAwesomeOutlined} title="OMR upload" subtitle="Upload OMR sheets, let AI read the bubbles and send the marks to external marks." tag={c => <Pill label={`${c.omrs} sheet(s)`} color={c.omrs ? colors.green : colors.slate} />}>{data && (!students.length ? needPresent : <>
    <Notice notice={notice} onClose={() => setNotice(null)} />
    <Box sx={{ ...card(colors.blue, false), p: 2.5, mb: 2.5 }}><Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1.4fr 1.6fr' }, gap: 2, alignItems: 'start' }}>
      <TextField select size="small" label="AI provider" value={ai.provider} onChange={e => setProvider(e.target.value)} sx={inputSx} helperText={info.ready[ai.provider] ? 'Configured' : why || ' '} error={!!ai.provider && !info.ready[ai.provider]}>{Object.keys(info.models).map(p => <MenuItem key={p} value={p}>{p}{info.ready[p] ? '' : ' (not configured)'}</MenuItem>)}</TextField>
      {ai.provider === 'Ollama' && info.ollama.length > 0 ? <Stack direction="row" gap={1}><TextField select size="small" fullWidth label="Ollama server" value={ai.ollamaConfigId} onChange={e => setAi(a => ({ ...a, ollamaConfigId: e.target.value, model: info.ollama.find(o => o._id === e.target.value)?.model || a.model }))} sx={inputSx}>{info.ollama.map(o => <MenuItem key={o._id} value={o._id}>{o.name}</MenuItem>)}</TextField><TextField size="small" fullWidth label="Model" value={ai.model} onChange={e => setAi(a => ({ ...a, model: e.target.value }))} sx={inputSx} helperText="Use a model that reads images" /></Stack>
        : <Autocomplete key={ai.provider} freeSolo size="small" options={info.models[ai.provider] || []} inputValue={ai.model} value={ai.model || null} filterOptions={x => x} onInputChange={(_, v) => setAi(a => ({ ...a, model: v }))} renderInput={p => <TextField {...p} size="small" label="Model" sx={inputSx} helperText="Pick one or type another model name" />} />}
      <Stack direction="row" gap={1.5} alignItems="center" sx={{ p: 1.25, borderRadius: '12px', bgcolor: alpha(omrKey ? colors.green : colors.amber, 0.08) }}><KeyOutlined sx={{ color: omrKey ? colors.green : colors.amber }} /><Box sx={{ flex: 1, minWidth: 0 }}><Typography sx={{ fontWeight: 700, fontSize: 14 }}>{omrKey ? `Answer key saved: ${omrKey.count} questions, ${max} marks` : 'No answer key yet'}</Typography><Typography variant="caption" color="text.secondary">{omrKey ? (omrKey.targetpaperid ? 'Also updates Exam Ayurveda' : 'Updates Ayurveda Marks only') : 'Needed to turn answers into marks'}</Typography></Box><Button size="small" sx={ghostSx} onClick={() => setPopup({ key: true })}>{omrKey ? 'Edit key' : 'Add key'}</Button></Stack>
    </Box></Box>
    <Tiles tiles={[{ label: 'Present students', value: students.length, icon: GroupsOutlined, color: colors.blue }, { label: 'Marks updated', value: updated.length, icon: CheckCircleOutline, color: colors.green }, { label: 'Needs review', value: review.length, icon: WarningAmberOutlined, color: colors.amber }, { label: 'Not read yet', value: unread.length, icon: HourglassEmptyOutlined, color: colors.violet }]} />
    <Progress state={queue.state} />
    <Bar><Chips value={view} onChange={setView} list={[['all', 'All'], ['review', 'Needs review'], ['unread', 'Not read'], ['updated', 'Updated'], ['none', 'No sheet']]} /><Finder value={q} onChange={setQ} /><Box sx={{ flex: 1 }} /><Tooltip title={why}><span><Button sx={ghostSx} startIcon={<AutoAwesomeOutlined />} disabled={!canRead || !unread.length || queue.busy} onClick={() => readAll(unread)}>Read {unread.length || ''} unread</Button></span></Tooltip><Button variant="contained" sx={solidSx} startIcon={<CloudUploadOutlined />} disabled={queue.busy} onClick={() => picker.pick(null)}>Upload many</Button></Bar>
    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>Sheets are read as soon as they are uploaded. For Upload many, start each file name with the seat, reg or roll number. The scan is sent to the chosen AI provider{ai.provider === 'Ollama' ? ' on your own server' : ''}.</Typography>
    <Box sx={gridSx}><table><thead><tr><th>Sr</th><th className="l">Seat no</th><th className="l">Student</th><th className="l">Reg no</th><th>Marks{max ? ` (${max})` : ''}</th><th>Status</th><th className="l">To check</th><th /></tr></thead><tbody>{shown.map((s, i) => <tr key={s.studentid}><td>{i + 1}</td><td className="l b">{s.seatno || '—'}</td><td className="l">{s.name}</td><td className="l">{s.regno}</td><td className="t">{s.omr ? s.omr.total : '—'}</td><td>{s.omr ? <Pill label={s.omr.status} color={omrColor(s.omr.status)} /> : <Pill label={s.files.length ? 'Not read' : 'No sheet'} color={s.files.length ? colors.violet : colors.slate} />}</td><td className="l m" style={{ maxWidth: 260 }}>{s.omr?.status === 'Needs review' ? s.omr.reasons.join('. ') : ''}</td>
      <td><Stack direction="row" gap={1} justifyContent="flex-end">{s.omr && omrKey && s.files[0]?._id === s.omr.fileid && <Button size="small" sx={ghostSx} startIcon={<FactCheckOutlined />} aria-label={`Check OMR of ${s.regno}`} onClick={() => setPopup({ review: s })}>{s.omr.status === 'Updated' ? 'View' : 'Check'}</Button>}{s.files.length > 0 && s.omr?.status !== 'Updated' && <Button size="small" sx={ghostSx} disabled={!canRead || queue.busy} aria-label={`Read OMR of ${s.regno}`} onClick={() => readAll([s])}>Read</Button>}<Button size="small" sx={ghostSx} startIcon={<UploadFile />} disabled={queue.busy} aria-label={`Upload OMR of ${s.regno}`} onClick={() => picker.pick(s, false)}>{s.files.length ? 'Replace' : 'Upload'}</Button></Stack></td></tr>)}</tbody></table>{!shown.length && <Typography color="text.secondary" sx={{ p: 3, textAlign: 'center' }}>No students in this view.</Typography>}</Box>
    {picker.el}
    {popup?.key && <KeyDialog data={data} onClose={() => setPopup(null)} onSave={async b => { const r = await xapi(page, `${coursePath(exam, course)}/omr/key`, b); setPopup(null); setNotice({ severity: r.notes.length ? 'warning' : 'success', text: `Answer key saved.${r.rescored ? ` ${r.rescored} sheet(s) marked again.` : ''}${r.notes.length ? ` ${r.notes.join('. ')}.` : ''}` }); reload(); }} />}
    {popup?.review && <ReviewDialog page={page} student={popup.review} omrKey={omrKey} onClose={() => setPopup(null)} onSave={async answers => { const r = await xapi(page, `${coursePath(exam, course)}/omr/review`, { studentid: popup.review.studentid, answers }); setPopup(null); setNotice({ severity: r.notes.length ? 'warning' : 'success', text: `Marks of ${popup.review.regno} updated.${r.notes.length ? ` ${r.notes.join('. ')}.` : ''}` }); reload(); }} />}
    {popup?.problems && <Problems title={`${popup.problems.length} sheet(s) need attention`} list={popup.problems} onClose={() => setPopup(null)} />}
  </>)}</CourseFrame>;
}
