import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Box, Button, IconButton, Radio, Stack, TextField, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { AssessmentOutlined, CheckCircleOutline, DeleteOutline, EditOutlined, GavelOutlined, GroupsOutlined, HourglassEmptyOutlined, HowToRegOutlined, PauseCircleOutline, PersonOffOutlined, PrintOutlined, ReportGmailerrorredOutlined, SaveOutlined } from '@mui/icons-material';
import { Cancel, colors, Empty, errorText, fmtDate, ghostSx, inputSx, Modal, Pill, safeName, saveWorkbook, solidSx, Tiles } from './AyurvedaExamUi';
import { esc } from './AyurvedaExamPrint';
import { gridSx, StudentAvatar } from './PreExamAyurvedaUi';
import { insHead } from './PreExamAyurvedaStudents';
import { alertSx, Att, attColor, attText, Bar, checkSx, Chips, CourseFrame, coursePath, Errors, Finder, matches, Notice, PreviewDialog, reportHtml, useCoursePage, xapi } from './PostExamUi';

const noStudents = <Empty icon={GroupsOutlined} title="No approved students" text="Approve students on Pre Exam Ayurveda > Confirm students for exam. Remedial students appear only in the courses they failed." />;
const tally = list => ({ P: list.filter(v => v === 'P').length, A: list.filter(v => v === 'A').length, N: list.filter(v => v === 'N').length, none: list.filter(v => !v).length });
const countTiles = (n, t) => [{ label: 'Approved students', value: n, icon: GroupsOutlined, color: colors.blue }, { label: 'Present', value: t.P, icon: CheckCircleOutline, color: colors.green }, { label: 'Absent', value: t.A, icon: PersonOffOutlined, color: colors.red }, { label: 'Not marked', value: t.none, icon: HourglassEmptyOutlined, color: colors.amber }];

// ---------- Attendance ----------
const AttRow = memo(function AttRow({ s, index, value, states, onSet }) {
  return <tr><td>{index + 1}</td><td><StudentAvatar student={s} size={34} /></td><td className="l b">{s.seatno || '—'}</td><td className="l">{s.name}</td><td className="l">{s.regno}</td><td>{s.category === 'Remedial' ? <Pill label="Remedial" color={colors.amber} /> : 'Regular'}</td>
    <td><Stack direction="row" gap={0.75} justifyContent="center">{states.map(k => <Button key={k} size="small" aria-pressed={value === k} aria-label={`${s.regno} ${attText[k]}`} onClick={() => onSet(s.studentid, k)} sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px', px: 1.75, py: 0.4, minWidth: 0, border: '1px solid', borderColor: value === k ? attColor[k] : 'divider', color: value === k ? '#fff' : 'text.secondary', bgcolor: value === k ? attColor[k] : 'transparent', '&:hover': { bgcolor: value === k ? attColor[k] : alpha(attColor[k], 0.1) } }}>{attText[k]}</Button>)}</Stack></td></tr>;
});
function AttendanceSheet({ ctx }) {
  const { page, exam, course, data, reload, reloadCourses } = ctx, { students } = data;
  const saved = useMemo(() => Object.fromEntries(students.map(s => [s.studentid, s.attendance])), [students]);
  const [entries, setEntries] = useState(saved), [q, setQ] = useState(''), [view, setView] = useState('all'), [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState(null);
  const dirty = students.some(s => entries[s.studentid] !== saved[s.studentid]), t = tally(students.map(s => entries[s.studentid])), states = course.deliverytype === 'Elective' ? ['P', 'A', 'N'] : ['P', 'A'];
  const set = useCallback((id, v) => setEntries(e => ({ ...e, [id]: e[id] === v ? '' : v })), []);
  useEffect(() => { setEntries(saved); }, [saved]);
  useEffect(() => { if (!dirty) return undefined; const warn = e => { e.preventDefault(); e.returnValue = ''; }; window.addEventListener('beforeunload', warn); return () => window.removeEventListener('beforeunload', warn); }, [dirty]);
  const save = async () => { setBusy(true); setError(''); try { await xapi(page, `${coursePath(exam, course)}/attendance`, { revision: data.revision, entries }); setNotice({ text: t.none ? `Attendance saved. ${t.none} student(s) are not marked yet.` : 'Attendance saved for all students.', severity: t.none ? 'info' : 'success' }); reload(); reloadCourses(); } catch (err) { setError(errorText(err)); } setBusy(false); };
  const shown = students.filter(s => matches(s, q) && (view === 'all' || (view === 'none' ? !entries[s.studentid] : entries[s.studentid] === view)));
  return <>
    <Errors list={[error]} /><Notice notice={notice} onClose={() => setNotice(null)} />
    <Tiles tiles={countTiles(students.length, t)} />
    <Bar><Chips value={view} onChange={setView} list={[['all', 'All'], ['none', `Not marked (${t.none})`], ['P', 'Present'], ['A', 'Absent'], ...(states.length > 2 ? [['N', 'Not opted']] : [])]} /><Finder value={q} onChange={setQ} /><Box sx={{ flex: 1 }} />
      <Button sx={ghostSx} disabled={!t.none} onClick={() => setEntries(e => Object.fromEntries(students.map(s => [s.studentid, e[s.studentid] || 'P'])))}>Mark the rest Present</Button>
      <Button variant="contained" sx={solidSx} startIcon={<SaveOutlined />} disabled={busy || !dirty} onClick={save}>{busy ? 'Saving…' : 'Save attendance'}</Button></Bar>
    {dirty && <Alert severity="warning" sx={alertSx}>You have unsaved changes.</Alert>}
    <Box sx={gridSx}><table><thead><tr><th>Sr</th><th>Photo</th><th className="l">Seat no</th><th className="l">Student</th><th className="l">Reg no</th><th>Category</th><th>Attendance</th></tr></thead><tbody>{shown.map((s, i) => <AttRow key={s.studentid} s={s} index={i} value={entries[s.studentid]} states={states} onSet={set} />)}</tbody></table>{!shown.length && <Typography color="text.secondary" sx={{ p: 3, textAlign: 'center' }}>No students in this view.</Typography>}</Box>
  </>;
}
const attTag = c => (c.unmarked ? <Pill label={`${c.unmarked} not marked`} color={colors.amber} /> : c.students ? <Pill label="Marked" color={colors.green} /> : null);
export function PostExamAttendancePage() {
  const ctx = useCoursePage('attendance');
  return <CourseFrame ctx={ctx} icon={HowToRegOutlined} title="Attendance" subtitle="Mark approved students Present or Absent for each course." tag={attTag}>{ctx.data && (ctx.data.students.length ? <AttendanceSheet key={ctx.course.coursecode} ctx={ctx} /> : noStudents)}</CourseFrame>;
}

// ---------- Attendance report ----------
export function attendanceHtml({ exam, course, institution, students, label }) {
  const t = tally(students.map(s => s.attendance)), papers = (course.papers || []).map(p => `${p.type}: ${fmtDate(p.examdate)}`).join(', ');
  return reportHtml('Attendance report', `<div class="page">${insHead(institution)}<div class="ttl"><span>EXAMINATION ATTENDANCE REPORT</span></div>
<table class="meta"><tr><td>Exam: <b>${esc(exam.examname)} (${esc(exam.examcode)})</b></td><td>Academic year: <b>${esc(exam.academicyear)}</b></td></tr><tr><td>Program: <b>${esc(exam.program)} (${esc(exam.programcode)})</b></td><td>Semester: <b>${esc(exam.semester)}</b></td></tr><tr><td>Course: <b>${esc(course.course)} (${esc(course.coursecode)})</b></td><td>Exam date: <b>${esc(papers || 'Not scheduled')}</b></td></tr></table>
<table class="c"><thead><tr><th>Sr</th><th>Seat no</th><th>Reg no</th><th>Name of student</th><th>Category</th><th>Attendance</th></tr></thead><tbody>${students.map((s, i) => `<tr><td style="text-align:center">${i + 1}</td><td>${esc(s.seatno || '—')}</td><td>${esc(s.regno)}</td><td>${esc(s.name)}</td><td>${esc(s.category)}</td><td style="text-align:center${s.attendance === 'A' ? ';font-weight:700' : ''}">${esc(attText[s.attendance || ''])}</td></tr>`).join('')}</tbody></table>
<div class="sum">${label ? `<span>Showing: <b>${esc(label)}</b></span>` : ''}<span>Students: <b>${students.length}</b></span><span>Present: <b>${t.P}</b></span><span>Absent: <b>${t.A}</b></span>${t.N ? `<span>Not opted: <b>${t.N}</b></span>` : ''}${t.none ? `<span>Not marked: <b>${t.none}</b></span>` : ''}</div>
<div class="sg"><div>Invigilator</div><div>Centre in charge</div><div>Controller of Examinations</div></div></div>`);
}
export function PostExamAttendanceReportPage() {
  const ctx = useCoursePage('attendance-report'), { data, course } = ctx, [view, setView] = useState('all'), [q, setQ] = useState(''), [preview, setPreview] = useState(false);
  const students = data?.students || [], t = tally(students.map(s => s.attendance)), list = students.filter(s => view === 'all' || (view === 'none' ? !s.attendance : s.attendance === view)), shown = list.filter(s => matches(s, q));
  const excel = () => saveWorkbook([{ name: 'Attendance', rows: [[data.exam.examname], [`${course.course} (${course.coursecode})`], [], ['Sr', 'Seat no', 'Reg no', 'Student', 'Category', 'Attendance'], ...list.map((s, i) => [i + 1, s.seatno, s.regno, s.name, s.category, attText[s.attendance || '']])], widths: [6, 18, 18, 30, 12, 14] }], `${safeName(course.coursecode)}_attendance.xlsx`);
  return <CourseFrame ctx={ctx} icon={AssessmentOutlined} title="Attendance report" subtitle="See, print or export the attendance of a course." tag={attTag}>{data && (!students.length ? noStudents : <>
    {!data.attendanceSaved && <Alert severity="info" sx={alertSx}>Attendance has not been marked for this course yet.</Alert>}
    <Tiles tiles={countTiles(students.length, t)} />
    <Bar><Chips value={view} onChange={setView} list={[['all', 'All'], ['P', 'Present'], ['A', 'Absent'], ['none', 'Not marked'], ...(t.N ? [['N', 'Not opted']] : [])]} /><Finder value={q} onChange={setQ} /><Box sx={{ flex: 1 }} /><Button variant="contained" sx={solidSx} startIcon={<PrintOutlined />} disabled={!list.length} onClick={() => setPreview(true)}>Print preview</Button></Bar>
    <Box sx={gridSx}><table><thead><tr><th>Sr</th><th className="l">Seat no</th><th className="l">Student</th><th className="l">Reg no</th><th>Category</th><th>Attendance</th></tr></thead><tbody>{shown.map((s, i) => <tr key={s.studentid}><td>{i + 1}</td><td className="l b">{s.seatno || '—'}</td><td className="l">{s.name}</td><td className="l">{s.regno}</td><td>{s.category}</td><td><Att v={s.attendance} /></td></tr>)}</tbody></table>{!shown.length && <Typography color="text.secondary" sx={{ p: 3, textAlign: 'center' }}>No students in this view.</Typography>}</Box>
    {data.updatedAt && <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>Last saved {new Date(data.updatedAt).toLocaleString('en-IN')} by {data.updatedBy}</Typography>}
    {preview && <PreviewDialog title="Attendance report" filename={`${safeName(course.coursecode)}_attendance.pdf`} html={attendanceHtml({ exam: data.exam, course, institution: data.institution, students: list, label: view === 'all' ? '' : attText[view === 'none' ? '' : view] })} onExcel={excel} onClose={() => setPreview(false)} />}
  </>)}</CourseFrame>;
}

// ---------- UFM cases ----------
function UfmDialog({ list, onClose, onSave }) {
  const first = list.length === 1 ? list[0].ufm : null, [remarks, setRemarks] = useState(first?.remarks || ''), [hold, setHold] = useState(first ? first.hold : null), [touched, setTouched] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const bad = remarks.trim().length < 5;
  const go = async () => { setTouched(true); if (bad || hold === null) return; setBusy(true); setError(''); try { await onSave({ remarks: remarks.trim(), hold }); } catch (err) { setError(errorText(err)); setBusy(false); } };
  const option = (v, title, text, color) => <Stack direction="row" gap={1} component="label" sx={{ flex: 1, p: 1.5, cursor: 'pointer', borderRadius: '12px', border: '1.5px solid', borderColor: hold === v ? color : 'divider', bgcolor: hold === v ? alpha(color, 0.06) : 'transparent' }}><Radio size="small" name="hold" checked={hold === v} onChange={() => setHold(v)} sx={{ p: 0, alignSelf: 'flex-start', '&.Mui-checked': { color } }} /><Box><Typography sx={{ fontWeight: 700, fontSize: 14 }}>{title}</Typography><Typography variant="caption" color="text.secondary">{text}</Typography></Box></Stack>;
  return <Modal title="Mark as UFM" subtitle={list.length === 1 ? `${list[0].name} · ${list[0].regno}` : `${list.length} students`} onClose={onClose} actions={<><Cancel onClick={onClose} /><Button variant="contained" sx={solidSx} disabled={busy} onClick={go}>{busy ? 'Saving…' : 'Save'}</Button></>}>
    <Errors list={[error]} />
    <TextField fullWidth multiline minRows={3} label="Remarks *" value={remarks} onChange={e => setRemarks(e.target.value)} onBlur={() => setTouched(true)} inputProps={{ maxLength: 300 }} error={touched && bad} helperText={touched && bad ? 'At least 5 characters' : `${remarks.length}/300`} sx={{ ...inputSx, mb: 2 }} />
    <Typography sx={{ fontWeight: 700, mb: 1 }}>Keep the student on hold? *</Typography>
    <Stack direction={{ xs: 'column', sm: 'row' }} gap={1.5}>{option(true, 'Yes, keep on hold', 'The marksheet of this exam is not released. A marksheet already released is withdrawn.', colors.red)}{option(false, 'No, only record it', 'The marksheet can still be released.', colors.amber)}</Stack>
    {touched && hold === null && <Typography color="error" variant="caption">Choose Yes or No</Typography>}
  </Modal>;
}
export function PostExamUfmPage() {
  const ctx = useCoursePage('ufm'), { page, exam, course, data, reload } = ctx, [view, setView] = useState('all'), [q, setQ] = useState(''), [picked, setPicked] = useState(new Set()), [popup, setPopup] = useState(null), [notice, setNotice] = useState(null);
  useEffect(() => { setPicked(new Set()); }, [data]);
  const students = data?.students || [], cases = students.filter(s => s.ufm), shown = students.filter(s => matches(s, q) && (view === 'all' || (view === 'ufm' ? s.ufm : s.ufm?.hold)));
  const toggle = id => setPicked(p => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const post = async (body, text) => { const r = await xapi(page, `${coursePath(exam, course)}/ufm`, body); setPopup(null); setNotice({ text: `${text}${r.withdrawn ? ` ${r.withdrawn} released marksheet(s) were withdrawn.` : ''}` }); reload(); };
  const all = shown.length > 0 && shown.every(s => picked.has(s.studentid));
  return <CourseFrame ctx={ctx} icon={GavelOutlined} title="Suspicious list (UFM cases)" subtitle="Record unfair means cases and decide whether the marksheet stays on hold.">{data && (!students.length ? noStudents : <>
    <Notice notice={notice} onClose={() => setNotice(null)} />
    <Tiles tiles={[{ label: 'Students', value: students.length, icon: GroupsOutlined, color: colors.blue }, { label: 'UFM cases', value: cases.length, icon: ReportGmailerrorredOutlined, color: colors.amber }, { label: 'On hold', value: cases.filter(s => s.ufm.hold).length, icon: PauseCircleOutline, color: colors.red }]} />
    <Bar><Chips value={view} onChange={setView} list={[['all', 'All students'], ['ufm', 'UFM cases'], ['hold', 'On hold']]} /><Finder value={q} onChange={setQ} /><Box sx={{ flex: 1 }} /><Button variant="contained" sx={solidSx} startIcon={<GavelOutlined />} disabled={!picked.size} onClick={() => setPopup({ list: students.filter(s => picked.has(s.studentid)) })}>Mark {picked.size || ''} as UFM</Button></Bar>
    <Box sx={{ ...gridSx, ...checkSx }}><table><thead><tr><th><input type="checkbox" aria-label="Select all students" checked={all} onChange={e => setPicked(p => { const n = new Set(p); shown.forEach(s => (e.target.checked ? n.add(s.studentid) : n.delete(s.studentid))); return n; })} /></th><th>Photo</th><th className="l">Seat no</th><th className="l">Student</th><th className="l">Reg no</th><th>Attendance</th><th>Status</th><th className="l">Remarks</th><th /></tr></thead>
      <tbody>{shown.map(s => <tr key={s.studentid}><td><input type="checkbox" aria-label={`Select ${s.regno}`} checked={picked.has(s.studentid)} onChange={() => toggle(s.studentid)} /></td><td><StudentAvatar student={s} size={34} /></td><td className="l b">{s.seatno || '—'}</td><td className="l">{s.name}</td><td className="l">{s.regno}</td><td><Att v={s.attendance} /></td><td>{s.ufm ? <Pill label={s.ufm.hold ? 'UFM · On hold' : 'UFM'} color={s.ufm.hold ? colors.red : colors.amber} /> : <Pill label="Clear" color={colors.green} />}</td><td className="l m" style={{ maxWidth: 260 }}>{s.ufm?.remarks}</td>
        <td>{s.ufm && <Stack direction="row"><Tooltip title="Edit"><IconButton size="small" aria-label={`Edit UFM of ${s.regno}`} onClick={() => setPopup({ list: [s] })}><EditOutlined fontSize="small" /></IconButton></Tooltip><Tooltip title="Remove case"><IconButton size="small" aria-label={`Remove UFM of ${s.regno}`} onClick={() => setPopup({ remove: s })}><DeleteOutline fontSize="small" /></IconButton></Tooltip></Stack>}</td></tr>)}</tbody></table>{!shown.length && <Typography color="text.secondary" sx={{ p: 3, textAlign: 'center' }}>No students in this view.</Typography>}</Box>
    {popup?.list && <UfmDialog list={popup.list} onClose={() => setPopup(null)} onSave={b => post({ ...b, ids: popup.list.map(s => s.studentid) }, 'UFM record saved.')} />}
    {popup?.remove && <ConfirmDialog title="Remove UFM case" text={`Remove the UFM case of ${popup.remove.name} (${popup.remove.regno})? The remarks are deleted and the marksheet can be released again.`} label="Remove" onClose={() => setPopup(null)} onConfirm={() => post({ ids: [popup.remove.studentid], remove: true }, 'UFM case removed.')} />}
  </>)}</CourseFrame>;
}
export function ConfirmDialog({ title, text, label, danger = true, onClose, onConfirm }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  return <Modal title={title} subtitle="Please confirm" onClose={onClose} actions={<><Cancel onClick={onClose} /><Button variant="contained" disabled={busy} sx={{ ...solidSx, ...(danger ? { bgcolor: colors.red, '&:hover': { bgcolor: '#b91c1c' } } : {}) }} onClick={async () => { setBusy(true); setError(''); try { await onConfirm(); } catch (err) { setError(errorText(err)); setBusy(false); } }}>{busy ? 'Working…' : label}</Button></>}><Errors list={[error]} /><Typography>{text}</Typography></Modal>;
}
