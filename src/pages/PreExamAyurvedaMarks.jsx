import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Box, Button, InputAdornment, Skeleton, Stack, TextField, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { CheckCircleOutline, DownloadOutlined, EditNoteOutlined, GroupsOutlined, HourglassEmptyOutlined, LockOpenOutlined, PersonOffOutlined, SaveOutlined, ScienceOutlined, SendOutlined, StyleOutlined, UploadFile } from '@mui/icons-material';
import { Cancel, card, colors, Empty, errorText, ghostSx, Hero, inputSx, Modal, Pill, readWorkbook, safeName, saveWorkbook, solidSx, theme, Tiles } from './AyurvedaExamUi';
import { CourseChooser, ExamChooser, gridSx, papi, useExamChoice, useExamData } from './PreExamAyurvedaUi';
import { ReasonDialog, statusColor } from './PreExamAyurvedaExaminers';

const kinds = {
  'internal-marks': { title: 'Internal marks entry', icon: EditNoteOutlined, subtitle: 'Enter internal marks for compulsory theory courses.', none: 'This program and semester has no compulsory theory courses in the regulation course map.', states: ['Present', 'Absent'] },
  'elective-marks': { title: 'Elective marks entry', icon: StyleOutlined, subtitle: 'Enter internal marks for elective theory courses. Mark students who did not take the course as Not opted.', none: 'This program and semester has no elective theory courses in the regulation course map.', states: ['Present', 'Absent', 'Not opted'] },
  'practical-marks': { title: 'Practical marks entry', icon: ScienceOutlined, subtitle: 'Enter marks for practical courses.', none: 'This program and semester has no practical courses in the regulation course map.', states: ['Present', 'Absent'] }
};
export function markError(e, max) {
  if (e.status !== 'Present' || String(e.marks ?? '').trim() === '') return '';
  const n = Number(e.marks);
  if (!Number.isFinite(n) || n < 0) return 'Enter a number from 0';
  if (Number(max) > 0 && n > Number(max)) return `Maximum is ${max}`;
  return Number.isInteger(n * 2) ? '' : 'Use whole or half marks';
}
const complete = (e, max) => (e.status === 'Absent' || e.status === 'Not opted' || (e.status === 'Present' && String(e.marks ?? '').trim() !== '' && !markError(e, max)));
export function parseMarksSheet(rows, students, states, max) {
  const head = (rows[0] || []).map(h => String(h).trim().toLowerCase()), col = re => head.findIndex(h => re.test(h)), reg = col(/^reg/), att = col(/^attend|^status/), mk = col(/^marks/);
  if (reg < 0 || att < 0 || mk < 0) return { entries: {}, errors: ['The sheet needs the columns Reg no, Attendance and Marks. Download the template and fill that.'] };
  const byReg = new Map(students.map(s => [String(s.regno).trim().toLowerCase(), s])), entries = {}, errors = [];
  rows.slice(1).forEach((r, i) => {
    const no = String(r[reg] ?? '').trim(), given = String(r[att] ?? '').trim(), marks = String(r[mk] ?? '').trim();
    if (!no || (!given && !marks)) return;
    const s = byReg.get(no.toLowerCase()), status = given ? states.find(x => x.toLowerCase() === given.toLowerCase()) : 'Present', e = { status, marks: status === 'Present' ? marks : '' };
    const bad = !s ? `Reg no ${no} is not in this course` : !status ? `Attendance must be ${states.join(' or ')}` : markError(e, max);
    if (bad) errors.push(`Row ${i + 2}: ${bad}`); else entries[s.studentid] = e;
  });
  return { entries, errors };
}
// Each row keeps its own state, so typing redraws only that row. The latest values are in the page's store for saving.
const Row = memo(function Row({ s, index, store, states, max, readOnly, onEdit }) {
  const [e, setE] = useState(() => store.current[s.studentid] || { status: '', marks: '' }), input = useRef(null);
  const change = next => { store.current[s.studentid] = next; setE(next); onEdit(); };
  const error = markError(e, max), stateColor = { Present: colors.green, Absent: colors.red, 'Not opted': colors.slate };
  const jump = ev => { if (!['Enter', 'ArrowDown', 'ArrowUp'].includes(ev.key)) return; ev.preventDefault(); const all = [...ev.currentTarget.closest('table').querySelectorAll('input.mk:not(:disabled)')]; all[all.indexOf(ev.currentTarget) + (ev.key === 'ArrowUp' ? -1 : 1)]?.focus(); };
  return <tr>
    <td>{index + 1}</td><td className="l b">{s.seatno || '—'}</td><td className="l">{s.name}</td><td className="l">{s.regno}</td><td className="l">{s.rollno || '—'}</td>
    <td><Stack direction="row" justifyContent="center" gap={0.5}>{states.map(x => <Button key={x} size="small" aria-pressed={e.status === x} aria-label={`${s.regno} ${x}`} disabled={readOnly} onClick={() => { change({ status: x, marks: x === 'Present' ? e.marks : '' }); if (x === 'Present') setTimeout(() => input.current?.focus(), 0); }} sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px', px: 1.25, py: 0.25, minWidth: 0, color: e.status === x ? '#fff' : 'text.secondary', bgcolor: e.status === x ? stateColor[x] : 'transparent', border: '1px solid', borderColor: e.status === x ? stateColor[x] : 'divider', '&:hover': { bgcolor: e.status === x ? stateColor[x] : alpha(stateColor[x], 0.1) }, '&.Mui-disabled': { color: e.status === x ? '#fff' : '#cbd5e1' } }}>{x}</Button>)}</Stack></td>
    <td><input ref={input} className="mk" inputMode="decimal" aria-label={`Marks ${s.regno}`} aria-invalid={!!error} value={e.marks ?? ''} disabled={readOnly || e.status !== 'Present'} onKeyDown={jump} onChange={ev => change({ ...e, marks: ev.target.value })} />{error && <div role="alert" style={{ color: colors.red, fontSize: 11, marginTop: 2 }}>{error}</div>}</td>
  </tr>;
});
// Shared with Ayurveda Practical > Practical marks entry. onSave sends the marks, onReopen is left out where the user may not reopen, locked is the reason entry is closed.
export function MarksSheet({ course, data, states, onSave, onReopen, fixedMax = false, locked = '', seatNote = true, submittedText = 'These marks are submitted and used on the marksheets. Reopen them to make a correction.', savedText = 'Marks submitted. They are now used on the student marksheets.' }) {
  const { students, sheet } = data;
  const start = useMemo(() => Object.fromEntries(Object.entries(sheet.entries || {}).map(([id, e]) => [id, { status: e.status, marks: e.marks === null || e.marks === undefined ? '' : String(e.marks) }])), [sheet]);
  const store = useRef(start), revision = useRef(sheet.revision), edits = useRef(0), file = useRef(null);
  const [max, setMax] = useState(sheet.maxmarks === '' || sheet.maxmarks === undefined ? '' : String(sheet.maxmarks)), [version, setVersion] = useState(0), [submitted, setSubmitted] = useState(sheet.submitted), [dirty, setDirty] = useState(false), [touched, setTouched] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState(''), [popup, setPopup] = useState(null), [q, setQ] = useState('');
  const count = useCallback(() => { const c = { done: 0, present: 0, absent: 0 }; students.forEach(s => { const e = store.current[s.studentid]; if (!e) return; if (complete(e, max)) c.done++; if (e.status === 'Present') c.present++; if (e.status === 'Absent') c.absent++; }); return c; }, [students, max]);
  const [counts, setCounts] = useState(count);
  useEffect(() => { setCounts(count()); }, [count, version]);
  const onEdit = useCallback(() => { edits.current++; setDirty(true); setCounts(old => { const c = count(); return c.done === old.done && c.present === old.present && c.absent === old.absent ? old : c; }); }, [count]);
  useEffect(() => { if (!dirty) return undefined; const warn = e => { e.preventDefault(); e.returnValue = ''; }; window.addEventListener('beforeunload', warn); return () => window.removeEventListener('beforeunload', warn); }, [dirty]);
  const maxBad = !(Number(max) > 0 && Number(max) <= 1000);
  const problems = () => students.filter(s => markError(store.current[s.studentid] || {}, max)).map(s => s.regno);
  const check = () => { setTouched(true); setNotice(''); if (maxBad) { setError('Enter the maximum marks first'); return false; } const bad = problems(); if (bad.length) { setError(`Correct the marks of ${bad.slice(0, 5).join(', ')}${bad.length > 5 ? ' and others' : ''}`); return false; } setError(''); return true; };
  const save = async submit => {
    if (!check()) { setPopup(null); return; }
    const at = edits.current; setBusy(true);
    try { const r = await onSave({ revision: revision.current, submit, maxmarks: Number(max), entries: Object.fromEntries(students.filter(s => store.current[s.studentid]?.status).map(s => { const e = store.current[s.studentid]; return [s.studentid, { status: e.status, marks: String(e.marks ?? '').trim() === '' ? null : Number(e.marks) }]; })) }); revision.current = r.revision; setSubmitted(r.submitted); if (edits.current === at) setDirty(false); setNotice(submit ? savedText : 'Draft saved'); }
    catch (err) { setError(errorText(err)); } finally { setBusy(false); setPopup(null); }
  };
  const markBlank = () => { students.forEach(s => { if (!store.current[s.studentid]?.status) store.current[s.studentid] = { status: 'Present', marks: '' }; }); edits.current++; setDirty(true); setVersion(v => v + 1); };
  const template = () => saveWorkbook([{ name: 'Marks', rows: [['Seat no', 'Student', 'Reg no', 'Roll no', 'Attendance', 'Marks'], ...students.map(s => { const e = store.current[s.studentid] || {}; return [s.seatno, s.name, s.regno, s.rollno, e.status || 'Present', e.marks ?? '']; })], widths: [18, 30, 18, 14, 14, 10] }, { name: 'Instructions', rows: [[`Attendance: ${states.join(' or ')}`], [`Marks: 0 to ${max || 'the maximum marks'}, whole or half marks, only for Present students`], ['Students are matched by Reg no']], widths: [70] }], `${safeName(course.coursecode)}_marks_template.xlsx`);
  const upload = async f => { if (maxBad) { setTouched(true); setError('Enter the maximum marks first'); return; } try { const r = parseMarksSheet(await readWorkbook(f), students, states, max), n = Object.keys(r.entries).length; Object.assign(store.current, r.entries); if (n) { edits.current++; setDirty(true); setVersion(v => v + 1); } setPopup({ kind: 'upload', n, errors: r.errors }); } catch (err) { setError(errorText(err)); } };
  const t = q.trim().toLowerCase(), left = students.length - counts.done;
  return <>
    <Errors list={[error]} />{notice && <Alert severity="success" onClose={() => setNotice('')} sx={{ mb: 2, borderRadius: '12px' }}>{notice}</Alert>}
    {submitted && <Alert severity="info" sx={{ mb: 2, borderRadius: '12px' }} action={onReopen && !locked ? <Button size="small" startIcon={<LockOpenOutlined />} onClick={() => setPopup({ kind: 'reopen' })}>Reopen</Button> : null}>{submittedText}</Alert>}
    {locked && <Alert severity="info" sx={{ mb: 2, borderRadius: '12px' }}>{locked}</Alert>}
    {seatNote && students.some(s => !s.seatno) && <Alert severity="warning" sx={{ mb: 2, borderRadius: '12px' }}>{students.filter(s => !s.seatno).length} student(s) have no seat number yet. Generate them on Seat numbers.</Alert>}
    <Tiles tiles={[{ label: 'Students', value: students.length, icon: GroupsOutlined, color: colors.blue }, { label: 'Completed', value: counts.done, icon: CheckCircleOutline, color: colors.green }, { label: 'Absent', value: counts.absent, icon: PersonOffOutlined, color: colors.red }, { label: 'Left to enter', value: left, icon: HourglassEmptyOutlined, color: colors.amber }]} />
    <Stack direction="row" gap={1.25} alignItems="center" flexWrap="wrap" sx={{ mb: 2, p: 1.5, borderRadius: '14px', bgcolor: alpha(theme.main, 0.05), border: '1px solid', borderColor: alpha(theme.main, 0.15) }}>
      <TextField size="small" label="Maximum marks *" value={max} disabled={submitted || fixedMax || !!locked} onChange={e => { setMax(e.target.value); edits.current++; setDirty(true); }} error={touched && maxBad} sx={{ ...inputSx, width: 140 }} InputProps={{ endAdornment: touched && maxBad ? <InputAdornment position="end"><span style={{ color: colors.red }}>!</span></InputAdornment> : null }} />
      <TextField size="small" placeholder="Search seat no, reg no or name" value={q} onChange={e => setQ(e.target.value)} sx={{ ...inputSx, flex: '1 1 140px' }} />
      {!submitted && !locked && <><Button sx={ghostSx} onClick={markBlank}>Mark blanks Present</Button><Button sx={ghostSx} startIcon={<DownloadOutlined />} onClick={template}>Excel template</Button><Button sx={ghostSx} startIcon={<UploadFile />} onClick={() => file.current.click()}>Upload Excel</Button><Button sx={ghostSx} startIcon={<SaveOutlined />} disabled={busy} onClick={() => save(false)}>{busy ? 'Saving…' : dirty ? 'Save draft •' : 'Save draft'}</Button><Button variant="contained" sx={solidSx} startIcon={<SendOutlined />} disabled={busy} onClick={() => check() && setPopup({ kind: 'submit' })}>Submit marks</Button></>}
      <input ref={file} hidden type="file" accept=".xlsx,.xls,.csv" data-testid="marks-upload" onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) upload(f); }} />
    </Stack>
    <Box sx={{ ...gridSx, '& input.mk': { width: 84, height: 34, textAlign: 'center', fontSize: 15, fontWeight: 700, borderRadius: '8px', border: '1px solid #cbd5e1', outline: 'none', color: '#0f172a', background: '#fff' }, '& input.mk:focus': { borderColor: theme.main, boxShadow: `0 0 0 3px ${alpha(theme.main, 0.15)}` }, '& input.mk[aria-invalid="true"]': { borderColor: colors.red, background: '#fef2f2' }, '& input.mk:disabled': { background: '#f1f5f9' } }}>
      <table><thead><tr><th>Sr</th><th className="l">Seat no</th><th className="l">Student</th><th className="l">Reg no</th><th className="l">Roll no</th><th>Attendance</th><th>Marks{Number(max) > 0 ? ` (${max})` : ''}</th></tr></thead><tbody key={version}>{students.map((s, i) => (!t || `${s.seatno} ${s.regno} ${s.rollno} ${s.name}`.toLowerCase().includes(t) ? <Row key={s.studentid} s={s} index={i} store={store} states={states} max={max} readOnly={submitted || !!locked} onEdit={onEdit} /> : null))}</tbody></table>
    </Box>
    {popup?.kind === 'submit' && <Modal title="Submit marks" subtitle={`${course.course} (${course.coursecode})`} onClose={() => setPopup(null)} actions={<><Cancel onClick={() => setPopup(null)} /><Button variant="contained" sx={solidSx} disabled={busy || left > 0} onClick={() => save(true)}>{busy ? 'Submitting…' : 'Submit'}</Button></>}>{left > 0 ? <Alert severity="warning" sx={{ borderRadius: '12px' }}>{left} student(s) still have no attendance or marks.</Alert> : <Typography>Submit marks of {students.length} student(s)? They will be locked.</Typography>}</Modal>}
    {popup?.kind === 'upload' && <Modal title="Excel upload" onClose={() => setPopup(null)} actions={<Button variant="contained" sx={solidSx} onClick={() => setPopup(null)}>Done</Button>}><Alert severity={popup.n ? 'success' : 'warning'} sx={{ mb: 2, borderRadius: '12px' }}>{popup.n} student(s) filled. Check them, then save.</Alert>{popup.errors.map(e => <Typography key={e} sx={{ fontSize: 13, color: colors.red }}>{e}</Typography>)}</Modal>}
    {popup?.kind === 'reopen' && <ReasonDialog title="Reopen marks" subtitle={course.coursecode} text="The course shows Pending on the marksheets until the marks are submitted again." label="Reason *" button="Reopen" onClose={() => setPopup(null)} onConfirm={async reason => { await onReopen(reason); setPopup(null); }} />}
  </>;
}
const Errors = ({ list }) => list.filter(Boolean).map(e => <Alert key={e} severity="error" sx={{ mb: 2, borderRadius: '12px' }}>{e}</Alert>);
export function PreExamMarksPage({ page }) {
  const k = kinds[page], choice = useExamChoice(page), { exam } = choice, list = useExamData(page, exam, 'courses');
  const [course, setCourse] = useState(null), { data, error, reload } = useExamData(page, exam, course ? `marks/${encodeURIComponent(course.coursecode)}` : '');
  useEffect(() => { setCourse(null); }, [exam?._id]);
  const courses = list.data?.courses || [];
  return <Box>
    <Hero eyebrow="Pre Exam Ayurveda" icon={k.icon} title={k.title} subtitle={k.subtitle} />
    <Errors list={[choice.error, list.error, error]} /><ExamChooser choice={choice} />
    {!exam ? <Empty icon={k.icon} title="Choose an exam" text="Pick the academic year, then search for the exam." /> : !list.data ? !list.error && <Skeleton variant="rounded" height={120} sx={{ borderRadius: '16px' }} /> : !courses.length ? <Empty icon={k.icon} title="No courses for this page" text={k.none} /> : <>
      <Box sx={{ ...card(colors.violet, false), p: 2.5, mb: 2.5, display: 'grid', gridTemplateColumns: { xs: '1fr', md: '2fr 1fr' }, gap: 2 }}><CourseChooser courses={courses} value={course} onChange={setCourse} tag={c => (c.sheet ? <Pill label={c.sheet} color={statusColor(c.sheet)} /> : null)} /></Box>
      {!course ? <Empty icon={k.icon} title="Choose a course" text={`${courses.length} course(s) available, ${courses.filter(c => c.sheet === 'Submitted').length} submitted.`} /> : !data ? !error && <Skeleton variant="rounded" height={320} sx={{ borderRadius: '16px' }} /> : !data.students.length ? <Empty icon={GroupsOutlined} title="No students" text="No approved students take this course. Approve them on Confirm students for exam." />
        : <MarksSheet key={`${course.coursecode}|${data.sheet.revision}|${data.sheet.submitted}`} course={course} data={data} states={k.states} locked={data.allocated ? 'This course is allocated to examiners on Ayurveda Practical > Practical allocation. Marks are entered and unlocked there, and are shown here only to view.' : ''} onSave={body => papi(page, `/exam/${exam._id}/marks/${encodeURIComponent(course.coursecode)}/save`, body)} onReopen={async reason => { await papi(page, `/exam/${exam._id}/marks/${encodeURIComponent(course.coursecode)}/reopen`, { reason }); reload(); list.reload(); }} />}
    </>}
  </Box>;
}
