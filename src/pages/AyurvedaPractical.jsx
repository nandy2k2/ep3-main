import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Alert, Box, Button, IconButton, MenuItem, Skeleton, Stack, TextField, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { Add, AssignmentIndOutlined, BiotechOutlined, CheckCircleOutline, DeleteOutline, EditNoteOutlined, EditOutlined, GroupsOutlined, HourglassEmptyOutlined, LockOpenOutlined, LockOutlined, MailOutline, MarkEmailReadOutlined, PictureAsPdfOutlined, PrintOutlined, SendOutlined } from '@mui/icons-material';
import MenuPageShell from './MenuPageShell';
import { Cancel, card, colors, Crumbs, Empty, errorText, fmtDate, ghostSx, Hero, inputSx, Modal, Pill, safeName, solidSx, theme, Tiles, today } from './AyurvedaExamUi';
import { downloadPdf, printHtml, wrap } from './AyurvedaExamPrint';
import { ExamChooser, useExamChoice, useExamData } from './PreExamAyurvedaUi';
import { ReasonDialog, TabChip } from './PreExamAyurvedaExaminers';
import { MarksSheet } from './PreExamAyurvedaMarks';
import { ConfirmDialog } from './PostExamStudents';
import { StaffPicker } from './PostExamOrders';
import { alertSx, Bar, checkSx, coursePath, Errors, Finder, matches, Notice, xapi } from './PostExamUi';

// Menu group "Ayurveda Practical"
// /ayurveda-practical/allocation  Practical allocation
// /ayurveda-practical/marks-entry  Practical marks entry
const PAGE = 'practical-allocation', ENTRY = 'practical-marks', group = 'Ayurveda Practical', roles = { 1: 'External', 2: 'Internal' };
const lower = v => String(v || '').trim().toLowerCase(), validDay = d => /^\d{4}-\d{2}-\d{2}$/.test(String(d || '')) && !Number.isNaN(Date.parse(`${d}T00:00:00Z`));
const maxError = v => (String(v ?? '').trim() === '' || !(Number(v) > 0 && Number(v) <= 1000) ? 'More than 0, up to 1000' : Number.isInteger(Number(v) * 2) ? '' : 'Use whole or half marks');
// A student has one external and one internal examiner, and they must be different people.
export function practicalTaken(rows, row) {
  const out = {};
  rows.filter(r => r.key !== row.key).forEach(r => r.students.forEach(id => { if (r.slot === row.slot) out[id] = `Allocated to ${r.name || 'another examiner'}`; else if (row.email && lower(r.email) === lower(row.email)) out[id] = `${r.name} is already the ${roles[r.slot].toLowerCase()} examiner`; }));
  return out;
}
export function practicalErrors(form) {
  const out = {}, two = form.rows.some(r => r.slot === 2);
  if (!validDay(form.startdate)) out.startdate = 'Start date is required'; if (!validDay(form.enddate)) out.enddate = 'End date is required';
  if (!out.startdate && !out.enddate && form.enddate < form.startdate) out.enddate = 'Cannot be before the start date';
  if (String(form.passpercent).trim() === '' || !(Number(form.passpercent) >= 0 && Number(form.passpercent) <= 100)) out.passpercent = '0 to 100';
  if (maxError(form.max1)) out.max1 = maxError(form.max1); if (two && form.method === 'add' && maxError(form.max2)) out.max2 = maxError(form.max2);
  form.rows.forEach(r => {
    if (!r.email) out[`email${r.key}`] = 'Choose the examiner'; else if (form.rows.some(x => x.key !== r.key && x.slot === r.slot && lower(x.email) === lower(r.email))) out[`email${r.key}`] = `Already listed as ${roles[r.slot].toLowerCase()} examiner`;
    if (!r.students.length) out[`students${r.key}`] = 'Select at least one student'; else { const t = practicalTaken(form.rows, r); if (r.students.some(id => t[id])) out[`students${r.key}`] = 'A selected student is allocated twice'; }
  });
  if (!form.rows.some(r => r.slot === 1)) out.rows = 'Add the external examiner';
  return out;
}
const StudentTile = memo(function StudentTile({ s, on, why, done, disabled, onToggle }) {
  const off = !!why || disabled || (done && on);
  return <Tooltip title={why || (done ? 'Marks already entered' : '')}><Stack component="label" direction="row" gap={1} alignItems="center" sx={{ p: 1, borderRadius: '10px', border: '1px solid', borderColor: on ? theme.main : 'divider', bgcolor: why ? '#f1f5f9' : on ? alpha(theme.main, 0.07) : '#fff', opacity: why ? 0.6 : 1, cursor: off ? 'not-allowed' : 'pointer', minWidth: 0 }}>
    <input type="checkbox" checked={on} disabled={off} aria-label={`Student ${s.regno}`} onChange={() => onToggle(s.studentid)} />
    <Box sx={{ minWidth: 0, flex: 1 }}><Typography noWrap sx={{ fontSize: 13, fontWeight: 700 }}>{s.name}</Typography><Typography noWrap sx={{ fontSize: 11.5, color: 'text.secondary' }}>{why || `${s.seatno || 'No seat no'} · ${s.regno}`}</Typography></Box>
  </Stack></Tooltip>;
});
let nextKey = 0;
const blank = slot => ({ key: `n${++nextKey}`, slot, email: '', name: '', students: [] });
export function PracticalDialog({ exam, course, onClose, onSaved }) {
  const [data, setData] = useState(null), [form, setForm] = useState(null), [active, setActive] = useState(''), [q, setQ] = useState(''), [touched, setTouched] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    xapi(PAGE, `${coursePath(exam, course)}/practical`).then(d => {
      if (!live) return;
      const o = d.order, rows = o ? o.examiners.map(e => ({ key: e.id, id: e.id, slot: e.slot, email: e.email, name: e.name, students: e.students })) : [blank(1)];
      setData(d); setForm({ startdate: o?.startdate || today(), enddate: o?.enddate || '', passpercent: String(o?.passpercent ?? 50), max1: String(o?.max1 ?? ''), max2: String((o?.method === 'add' && o?.max2) || ''), method: o?.method || 'average', rows }); setActive(rows[0]?.key || '');
    }).catch(err => live && setError(errorText(err)));
    return () => { live = false; };
  }, [exam, course]);
  const errors = useMemo(() => (form ? practicalErrors(form) : {}), [form]), show = k => touched && errors[k], row = form?.rows.find(r => r.key === active), taken = useMemo(() => (row ? practicalTaken(form.rows, row) : {}), [form, row]);
  const patch = (key, v) => setForm(f => ({ ...f, rows: f.rows.map(r => (r.key === key ? { ...r, ...(typeof v === 'function' ? v(r) : v) } : r)) }));
  const toggle = useCallback(id => setForm(f => ({ ...f, rows: f.rows.map(r => (r.key === active ? { ...r, students: r.students.includes(id) ? r.students.filter(x => x !== id) : [...r.students, id] } : r)) })), [active]);
  const add = slot => { const r = blank(slot); setForm(f => ({ ...f, rows: [...f.rows, r] })); setActive(r.key); };
  const save = async () => {
    setTouched(true);
    if (Object.keys(errors).length) { const bad = form.rows.find(r => errors[`email${r.key}`] || errors[`students${r.key}`]); if (bad) setActive(bad.key); return; }
    setBusy(true); setError('');
    try { await xapi(PAGE, `${coursePath(exam, course)}/practical`, { revision: data.order?.revision || 0, data: { startdate: form.startdate, enddate: form.enddate, passpercent: Number(form.passpercent), max1: Number(form.max1), max2: two && form.method === 'add' ? Number(form.max2) : null, method: form.method, examiners: form.rows.map(r => ({ id: r.id, slot: r.slot, email: r.email, students: r.students })) } }); onSaved(); }
    catch (err) { setError(errorText(err)); setBusy(false); }
  };
  const students = data?.students || [], marks = data?.marked || {}, mark = row?.id ? marks[row.id] : null, locked = Object.values(marks).some(m => m.ids.length), free = row ? students.filter(s => !taken[s.studentid] && !row.students.includes(s.studentid)) : [], count = Object.keys(errors).length, two = !!form?.rows.some(r => r.slot === 2);
  const field = (k, label, props = {}) => <TextField size="small" label={label} value={form[k]} onChange={e => setForm(f => ({ ...f, [k]: e.target.value }))} error={!!show(k)} helperText={show(k) || ' '} sx={inputSx} {...props} />;
  return <Modal title={course.course} subtitle={`Practical allocation · ${course.coursecode}`} maxWidth="lg" onClose={onClose} actions={<>{touched && count > 0 && <Pill label={errors.rows || `Fix ${count} field${count > 1 ? 's' : ''} to save`} color={colors.red} sx={{ mr: 'auto' }} />}<Cancel onClick={onClose} /><Button variant="contained" sx={solidSx} disabled={!form || busy || !students.length} onClick={save}>{busy ? 'Saving…' : 'Save allocation'}</Button></>}>
    <Errors list={[error]} />
    {!form ? !error && <Skeleton variant="rounded" height={360} /> : !students.length ? <Empty icon={GroupsOutlined} title="No students to allocate" text="Approve students on Pre Exam Ayurveda > Confirm students for exam first." /> : <>
      {locked && <Alert severity="info" sx={alertSx}>Marks are entered, so the maximum marks and the method are locked.</Alert>}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' }, columnGap: 2 }}>
        {field('startdate', 'Marks entry from *', { type: 'date', InputLabelProps: { shrink: true } })}{field('enddate', 'Marks entry until *', { type: 'date', InputLabelProps: { shrink: true } })}{field('passpercent', 'Pass percentage *')}
        {field('max1', two && form.method === 'add' ? 'Maximum marks, external *' : 'Maximum marks *', { disabled: locked })}
        {two && field('method', 'Final practical marks', { select: true, disabled: locked, children: [<MenuItem key="average" value="average">Average of external and internal</MenuItem>, <MenuItem key="add" value="add">External + internal</MenuItem>] })}
        {two && form.method === 'add' && field('max2', 'Maximum marks, internal *', { disabled: locked })}
      </Box>
      <Typography sx={{ fontWeight: 800, mt: 1, mb: 1.25 }}>Examiners and students</Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '280px 1fr' }, gap: 2 }}>
        <Stack gap={1.5}>{[1, 2].map(slot => { const rows = form.rows.filter(r => r.slot === slot), used = rows.reduce((n, r) => n + r.students.length, 0), name = `${roles[slot].toLowerCase()} examiner`; return <Box key={slot} sx={{ p: 1.25, borderRadius: '12px', border: '1px solid', borderColor: 'divider' }}>
          <Stack direction="row" alignItems="center" sx={{ mb: rows.length ? 0.75 : 0 }}><Typography sx={{ flex: 1, fontWeight: 800, fontSize: 13.5 }}>{roles[slot]}{slot === 2 ? ' (optional)' : ''}</Typography><Typography variant="caption" color={used === students.length ? colors.green : 'text.secondary'}>{used}/{students.length} students</Typography><Tooltip title={`Add ${name}`}><IconButton size="small" aria-label={`Add ${name}`} disabled={locked && !rows.length} onClick={() => add(slot)}><Add fontSize="small" /></IconButton></Tooltip></Stack>
          {rows.map(r => { const bad = touched && (errors[`email${r.key}`] || errors[`students${r.key}`]), m = marks[r.id]; return <Stack key={r.key} direction="row" alignItems="center" sx={{ borderRadius: '8px', bgcolor: active === r.key ? alpha(theme.main, 0.1) : 'transparent', border: '1px solid', borderColor: bad ? colors.red : active === r.key ? theme.main : 'transparent' }}><Box role="button" tabIndex={0} onKeyDown={e => e.key === 'Enter' && setActive(r.key)} onClick={() => setActive(r.key)} sx={{ flex: 1, minWidth: 0, p: 0.9, cursor: 'pointer' }}><Typography noWrap sx={{ fontSize: 13, fontWeight: 700 }}>{r.name || 'Choose examiner'}</Typography><Typography variant="caption" color="text.secondary">{r.students.length} student(s){m?.submitted ? ' · submitted' : m?.ids.length ? ` · ${m.ids.length} marked` : ''}</Typography></Box><IconButton size="small" aria-label={`Remove ${r.name || 'examiner'}`} disabled={!!m?.ids.length} onClick={() => { setForm(f => ({ ...f, rows: f.rows.filter(x => x.key !== r.key) })); if (active === r.key) setActive(''); }}><DeleteOutline fontSize="small" /></IconButton></Stack>; })}
        </Box>; })}</Stack>
        {!row ? <Empty icon={AssignmentIndOutlined} title="Choose or add an examiner" text="Then tick the students for that examiner." /> : <Box sx={checkSx}>
          <StaffPicker staff={data.staff} value={row.email} label={`${roles[row.slot]} examiner *`} disabled={!!mark?.ids.length} error={show(`email${row.key}`)} onChange={v => patch(row.key, { email: v?.email || '', name: v?.name || '' })} />
          {mark?.submitted && <Alert severity="info" sx={alertSx}>{row.name} has submitted. Unlock the marks on the course card to add students.</Alert>}
          <Bar><Finder value={q} onChange={setQ} placeholder="Search student" /><Button size="small" sx={ghostSx} disabled={!free.length || mark?.submitted} onClick={() => patch(row.key, r => ({ students: [...r.students, ...free.map(b => b.studentid)] }))}>Select all free ({free.length})</Button><Button size="small" sx={ghostSx} disabled={!free.length || mark?.submitted} onClick={() => patch(row.key, r => ({ students: [...r.students, ...free.slice(0, 25).map(b => b.studentid)] }))}>Next 25</Button><Button size="small" sx={ghostSx} disabled={!row.students.length || mark?.submitted} onClick={() => patch(row.key, r => ({ students: r.students.filter(id => mark?.ids.includes(id)) }))}>Clear</Button><Box sx={{ flex: 1 }} /><Pill label={`${row.students.length} selected`} color={row.students.length ? theme.main : colors.slate} /></Bar>
          {show(`students${row.key}`) && <Typography role="alert" color="error" variant="caption">{errors[`students${row.key}`]}</Typography>}
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(215px, 1fr))', gap: 1, maxHeight: 320, overflow: 'auto', p: 0.5 }}>{students.filter(s => matches(s, q)).map(s => <StudentTile key={s.studentid} s={s} on={row.students.includes(s.studentid)} why={taken[s.studentid]} done={mark?.ids.includes(s.studentid)} disabled={mark?.submitted} onToggle={toggle} />)}</Box>
        </Box>}
      </Box>
    </>}
  </Modal>;
}
function PracticalLetters({ exam, course, onClose, onSent }) {
  const list = course.order.examiners, [id, setId] = useState(list[0].id), [letter, setLetter] = useState(null), [error, setError] = useState(''), [busy, setBusy] = useState(false), path = `${coursePath(exam, course)}/practical/letter/${id}`;
  useEffect(() => { let live = true; setLetter(null); setError(''); xapi(PAGE, path).then(l => live && setLetter(l)).catch(err => live && setError(errorText(err))); return () => { live = false; }; }, [path]);
  const doc = letter ? wrap(letter.subject, letter.html) : '', send = async () => { setBusy(true); setError(''); try { const r = await xapi(PAGE, `${path}/send`, {}); setLetter(l => ({ ...l, sentAt: r.sentAt })); onSent(); } catch (err) { setError(errorText(err)); } setBusy(false); };
  return <Modal title="Allotment letters" subtitle={`${course.course} (${course.coursecode})`} maxWidth="md" onClose={onClose} actions={<><Button sx={ghostSx} startIcon={<PrintOutlined />} disabled={!letter} onClick={() => printHtml(doc)}>Print</Button><Button sx={ghostSx} startIcon={<PictureAsPdfOutlined />} disabled={!letter} onClick={() => downloadPdf(doc, `${safeName(course.coursecode)}_letter.pdf`).catch(err => setError(errorText(err)))}>Download PDF</Button><Box sx={{ flex: 1 }} /><Button variant="contained" sx={solidSx} startIcon={<SendOutlined />} disabled={!letter || busy} onClick={send}>{busy ? 'Sending…' : letter?.sentAt ? 'Send again' : 'Send by email'}</Button></>}>
    <Stack direction="row" gap={1} flexWrap="wrap" sx={{ mb: 2 }}>{list.map(e => <TabChip key={e.id} on={e.id === id} label={`${e.role}: ${e.name}`} onClick={() => setId(e.id)} />)}</Stack><Errors list={[error]} />
    {letter?.sentAt && <Alert icon={<MarkEmailReadOutlined />} severity="success" sx={alertSx}>Emailed to {letter.to} on {new Date(letter.sentAt).toLocaleString('en-IN')}.</Alert>}
    <Box sx={{ p: 3, borderRadius: '14px', border: '1px solid', borderColor: 'divider', bgcolor: '#fff', maxHeight: '54vh', overflow: 'auto' }}>{letter ? <div dangerouslySetInnerHTML={{ __html: letter.html }} /> : !error && <Skeleton variant="rounded" height={340} />}</Box>
  </Modal>;
}
export function PracticalAllocationPage() {
  const choice = useExamChoice(PAGE, xapi), { exam } = choice, { data, error, reload } = useExamData(PAGE, exam, 'practicals', xapi), [popup, setPopup] = useState(null), [notice, setNotice] = useState(null);
  const courses = data?.courses || [], orders = courses.filter(c => c.order), people = orders.flatMap(c => c.order.examiners), done = text => { setPopup(null); setNotice({ text }); reload(); };
  return <Box>
    <Hero eyebrow={group} icon={BiotechOutlined} title="Practical allocation" subtitle="Assign external and internal examiners and their students for every practical course." />
    <Errors list={[choice.error, error]} /><Notice notice={notice} onClose={() => setNotice(null)} /><ExamChooser choice={choice} />
    {!exam ? <Empty icon={BiotechOutlined} title="Choose an exam" text="Exams come from Pre Exam Ayurveda > Create exam." /> : !data ? !error && <Skeleton variant="rounded" height={260} sx={{ borderRadius: '16px' }} /> : !courses.length ? <Empty icon={BiotechOutlined} title="No practical courses" text="Set the course type to Practical on the regulation course map, or add a Practical on the Exam schedule." /> : <>
      <Tiles tiles={[{ label: 'Practical courses', value: courses.length, icon: BiotechOutlined, color: colors.blue }, { label: 'Allocated', value: orders.length, icon: AssignmentIndOutlined, color: theme.main }, { label: 'Examiners submitted', value: `${people.filter(e => e.submitted).length}/${people.length}`, icon: CheckCircleOutline, color: colors.green }, { label: 'Marks complete', value: orders.filter(c => c.order.complete).length, icon: LockOutlined, color: colors.violet }]} />
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' }, gap: 2 }}>{courses.map(c => { const o = c.order, slots = o ? [1, 2].filter(s => o.examiners.some(e => e.slot === s)) : []; return <Box key={c.coursecode} sx={{ ...card(o?.complete ? colors.green : o ? theme.main : colors.amber, false), p: 2.5, display: 'flex', flexDirection: 'column' }}>
        <Stack direction="row" gap={1} flexWrap="wrap" sx={{ mb: 1 }}><Pill label={c.coursecode} color={theme.main} />{o?.complete ? <Pill label="Marks complete" color={colors.green} /> : o?.unallocated ? <Pill label={`${o.unallocated} student(s) left to allocate`} color={colors.amber} /> : o ? <Pill label="Allocated" color={colors.blue} /> : <Pill label={c.elsewhere ? 'Marks entered in Pre Exam' : 'Not allocated'} color={c.elsewhere ? colors.slate : colors.amber} />}</Stack>
        <Typography sx={{ fontWeight: 800, fontSize: 17 }}>{c.course}</Typography><Typography color="text.secondary" sx={{ fontSize: 13, mb: 1.5 }}>{c.students} approved student(s){o ? ` · out of ${o.maxmarks}${slots.length === 2 ? o.method === 'add' ? ' (external + internal)' : ' (average)' : ''} · Entry ${fmtDate(o.startdate)} – ${fmtDate(o.enddate)}` : ''}</Typography>
        {c.elsewhere && !o && <Alert severity="info" sx={alertSx}>Marks of this course are already on Pre Exam Ayurveda &gt; Practical marks entry, so it is not allocated here.</Alert>}
        {o?.conflicts.length > 0 && <Alert severity="warning" sx={alertSx}>One examiner marked these students present and the other absent: {o.conflicts.join(', ')}. Unlock one examiner to correct it.</Alert>}
        {o && <Stack gap={0.75} sx={{ mb: 1.5 }}>{o.examiners.map(e => <Stack key={e.id} direction="row" gap={1} alignItems="center" sx={{ p: 1, borderRadius: '10px', bgcolor: alpha(theme.main, 0.05) }}><Pill label={e.role} color={e.slot === 1 ? colors.blue : colors.violet} /><Typography noWrap sx={{ flex: 1, fontSize: 13.5, fontWeight: 700 }}>{e.name}</Typography>{e.letterSentAt && <Tooltip title="Letter emailed"><MarkEmailReadOutlined sx={{ fontSize: 16, color: colors.blue }} /></Tooltip>}<Typography variant="caption" color="text.secondary">{e.entered}/{e.students.length} marked</Typography>{e.submitted ? <><Pill label="Submitted" color={colors.green} /><Tooltip title="Unlock for correction"><IconButton size="small" aria-label={`Unlock ${e.name}`} onClick={() => setPopup({ unlock: e, course: c })}><LockOpenOutlined fontSize="small" /></IconButton></Tooltip></> : null}</Stack>)}</Stack>}
        <Stack direction="row" gap={1} sx={{ mt: 'auto' }}><Button size="small" variant={o ? 'outlined' : 'contained'} sx={o ? ghostSx : solidSx} startIcon={o ? <EditOutlined /> : <Add />} disabled={!o && c.elsewhere} aria-label={`Allocate ${c.coursecode}`} onClick={() => setPopup({ edit: c })}>{o ? 'Edit allocation' : 'Allocate examiners'}</Button>{o && <Button size="small" sx={ghostSx} startIcon={<MailOutline />} onClick={() => setPopup({ letters: c })}>Allotment letters</Button>}<Box sx={{ flex: 1 }} />{o && <IconButton size="small" aria-label={`Delete allocation of ${c.coursecode}`} onClick={() => setPopup({ del: c })}><DeleteOutline fontSize="small" /></IconButton>}</Stack>
      </Box>; })}</Box></>}
    {popup?.edit && <PracticalDialog exam={exam} course={popup.edit} onClose={() => setPopup(null)} onSaved={() => done(`Students of ${popup.edit.course} allocated. Examiners see them on Ayurveda Practical > Practical marks entry.`)} />}
    {popup?.letters && <PracticalLetters exam={exam} course={popup.letters} onClose={() => setPopup(null)} onSent={reload} />}
    {popup?.unlock && <ReasonDialog title="Unlock marks" subtitle={popup.unlock.name} text="The examiner can correct and submit again. The course shows Pending on the marksheets until then." label="Reason *" button="Unlock" onClose={() => setPopup(null)} onConfirm={async reason => { await xapi(PAGE, `${coursePath(exam, popup.course)}/practical/unlock/${popup.unlock.id}`, { reason }); done(`Marks of ${popup.unlock.name} unlocked`); }} />}
    {popup?.del && <ConfirmDialog title="Delete allocation" text={`Remove all examiners of ${popup.del.course} (${popup.del.coursecode})? This is refused once marks are entered.`} label="Delete" onClose={() => setPopup(null)} onConfirm={async () => { await xapi(PAGE, `${coursePath(exam, popup.del)}/practical/delete`, {}); done('Allocation deleted'); }} />}
  </Box>;
}

// ---------- Practical marks entry ----------
const jobState = j => (j.submitted ? ['Submitted', colors.green] : j.open ? ['Open', colors.blue] : j.startdate > today() ? ['Not open yet', colors.amber] : ['Closed', colors.slate]);
export function PracticalMarksPage() {
  const [params, setParams] = useSearchParams(), id = params.get('job') || '', [list, setList] = useState(null), [data, setData] = useState(null), [error, setError] = useState(''), [q, setQ] = useState('');
  useEffect(() => { let live = true; setError(''); if (id) { setData(null); xapi(ENTRY, `/practical/${id}`).then(d => live && setData(d)).catch(err => live && setError(errorText(err))); } else xapi(ENTRY, '/practical/mine').then(d => live && setList(d.jobs)).catch(err => live && setError(errorText(err))); return () => { live = false; }; }, [id]);
  const back = () => { setList(null); setData(null); setParams({}); };
  if (id) {
    const j = data?.job, closed = j && !j.open && !j.submitted;
    return <Box><Crumbs items={[{ label: 'My practicals', onClick: back }, { label: j ? `${j.course} (${j.coursecode})` : 'Loading' }]} /><Errors list={[error]} />
      {!data ? !error && <Skeleton variant="rounded" height={360} sx={{ borderRadius: '16px' }} /> : <>
        <Box sx={{ ...card(theme.main, false), p: 2.5, mb: 2.5 }}><Stack direction="row" gap={1} flexWrap="wrap" sx={{ mb: 1 }}><Pill label={`${j.role} examiner`} color={j.role === 'External' ? colors.blue : colors.violet} /><Pill label={j.coursecode} color={theme.main} /><Pill label={`${j.programcode} · Sem ${j.semester}`} color={colors.blue} /><Pill label={`${j.maxmarks} marks`} /></Stack><Typography sx={{ fontWeight: 800, fontSize: 19 }}>{j.course}</Typography><Typography color="text.secondary" sx={{ fontSize: 13 }}>{j.examname} ({j.examcode}) · Entry {fmtDate(j.startdate)} – {fmtDate(j.enddate)}</Typography></Box>
        {!data.students.length ? <Empty icon={GroupsOutlined} title="No students" text="The students allocated to you are no longer approved for this exam. Contact the exam office." />
          : <MarksSheet course={j} data={data} states={['Present', 'Absent']} fixedMax seatNote={false} submittedText="You have submitted these marks. The exam office can unlock them on Practical allocation." locked={closed ? `Marks entry is open from ${fmtDate(j.startdate)} to ${fmtDate(j.enddate)}.` : ''} savedText="Marks submitted to the exam office." onSave={body => xapi(ENTRY, `/practical/${id}/save`, body)} />}
      </>}</Box>;
  }
  const jobs = list || [], t = q.trim().toLowerCase(), shown = jobs.filter(j => !t || `${j.course} ${j.coursecode} ${j.examname} ${j.examcode}`.toLowerCase().includes(t));
  return <Box>
    <Hero eyebrow={group} icon={EditNoteOutlined} title="Practical marks entry" subtitle="Only the students allocated to you are shown." /><Errors list={[error]} />
    {!list ? !error && <Skeleton variant="rounded" height={240} sx={{ borderRadius: '16px' }} /> : !jobs.length ? <Empty icon={EditNoteOutlined} title="No practicals allocated to you" text="When the exam office allocates students to you on Practical allocation, the course appears here." /> : <>
      <Tiles tiles={[{ label: 'My practicals', value: jobs.length, icon: BiotechOutlined, color: colors.blue }, { label: 'To enter', value: jobs.filter(j => !j.submitted).length, icon: HourglassEmptyOutlined, color: colors.amber }, { label: 'Submitted', value: jobs.filter(j => j.submitted).length, icon: CheckCircleOutline, color: colors.green }, { label: 'Students', value: jobs.reduce((n, j) => n + j.students, 0), icon: GroupsOutlined, color: colors.violet }]} />
      {jobs.length > 4 && <Bar><Finder value={q} onChange={setQ} placeholder="Search course or exam" /></Bar>}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(3, 1fr)' }, gap: 2 }}>{shown.map(j => { const [label, color] = jobState(j), pct = j.students ? Math.round((j.entered / j.students) * 100) : 0; return <Box key={j._id} component="button" type="button" onClick={() => setParams({ job: j._id })} sx={{ ...card(color), p: 2.5, textAlign: 'left', cursor: 'pointer', font: 'inherit', color: 'inherit' }}>
        <Stack direction="row" gap={1} flexWrap="wrap" sx={{ mb: 1 }}><Pill label={label} color={color} /><Pill label={j.role} color={j.role === 'External' ? colors.blue : colors.violet} /></Stack>
        <Typography sx={{ fontWeight: 800, fontSize: 16 }}>{j.course}</Typography><Typography color="text.secondary" sx={{ fontSize: 13 }}>{j.coursecode} · {j.examname}</Typography><Typography color="text.secondary" sx={{ fontSize: 12.5, mb: 1.5 }}>{fmtDate(j.startdate)} – {fmtDate(j.enddate)} · out of {j.maxmarks}</Typography>
        <Box sx={{ height: 6, borderRadius: 3, bgcolor: '#e2e8f0', overflow: 'hidden' }}><Box sx={{ width: `${pct}%`, height: '100%', bgcolor: color }} /></Box><Typography variant="caption" color="text.secondary">{j.entered} of {j.students} students entered</Typography>
      </Box>; })}</Box>{!shown.length && <Typography color="text.secondary" sx={{ p: 3, textAlign: 'center' }}>Nothing matches the search.</Typography>}</>}
  </Box>;
}
const Shell = ({ children }) => <MenuPageShell title={group}><Box sx={{ p: { xs: 1.5, md: 3 }, maxWidth: 1480, mx: 'auto' }}>{children}</Box></MenuPageShell>;
export const AyurvedaPracticalAllocationPage = () => <Shell><PracticalAllocationPage /></Shell>;
export const AyurvedaPracticalMarksPage = () => <Shell><PracticalMarksPage /></Shell>;
