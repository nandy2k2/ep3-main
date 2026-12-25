import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Autocomplete, Box, Button, Checkbox, Chip, IconButton, MenuItem, Skeleton, Stack, TextField, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { Add, AssignmentTurnedInOutlined, BlockOutlined, CheckCircleOutline, DeleteOutline, DescriptionOutlined, DownloadOutlined, FactCheckOutlined, FolderOpenOutlined, HighlightOff, HistoryOutlined, HourglassEmptyOutlined, MarkEmailReadOutlined, MenuBookOutlined, PersonAddAlt1Outlined, SendOutlined, UploadFile } from '@mui/icons-material';
import { Cancel, card, colors, Empty, errorText, fmtDate, ghostSx, Hero, heroButtonSx, inputSx, Modal, Pill, solidSx, theme, Tiles } from './AyurvedaExamUi';
import { CancelInviteDialog, MessageLogDialog, WhatsappDialog } from './PreExamAyurvedaMessages';
import { InviteList, Person, statusColor } from './PreExamAyurvedaInvites';
import { CourseChooser, downloadFile, ExamChooser, papi, readDataUrl, typeColor, useExamChoice, useExamData } from './PreExamAyurvedaUi';

const EYE = 'Pre Exam Ayurveda', red = { bgcolor: colors.red, '&:hover': { bgcolor: '#b91c1c' } };
export { statusColor };
const Errors = ({ list }) => list.filter(Boolean).map(e => <Alert key={e} severity="error" sx={{ mb: 2, borderRadius: '12px' }}>{e}</Alert>);
const Notice = ({ notice, onClose }) => (notice ? <Alert severity={notice.severity || 'success'} onClose={onClose} sx={{ mb: 2, borderRadius: '12px' }}>{notice.text}</Alert> : null);
const validDay = d => /^\d{4}-\d{2}-\d{2}$/.test(String(d || '')) && !Number.isNaN(Date.parse(`${d}T00:00:00Z`));
export function ReasonDialog({ title, subtitle, text, label, button, onClose, onConfirm }) {
  const [reason, setReason] = useState(''), [touched, setTouched] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState(''), bad = reason.trim().length < 5;
  const go = async () => { setTouched(true); if (bad) return; setBusy(true); setError(''); try { await onConfirm(reason.trim()); } catch (err) { setError(errorText(err)); setBusy(false); } };
  return <Modal title={title} subtitle={subtitle} onClose={onClose} actions={<><Cancel onClick={onClose} /><Button variant="contained" sx={{ ...solidSx, ...red }} disabled={busy} onClick={go}>{busy ? 'Saving…' : button}</Button></>}>
    <Errors list={[error]} />{text && <Typography sx={{ mb: 2 }}>{text}</Typography>}
    <TextField fullWidth multiline minRows={3} label={label} value={reason} onChange={e => setReason(e.target.value)} onBlur={() => setTouched(true)} error={touched && bad} helperText={touched && bad ? 'At least 5 characters' : ' '} sx={inputSx} />
  </Modal>;
}
function Confirm({ title, text, button, onClose, onConfirm }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  return <Modal title={title} onClose={onClose} actions={<><Cancel onClick={onClose} /><Button variant="contained" sx={{ ...solidSx, ...red }} disabled={busy} onClick={async () => { setBusy(true); try { await onConfirm(); } catch (err) { setError(errorText(err)); setBusy(false); } }}>{button}</Button></>}><Errors list={[error]} /><Typography>{text}</Typography></Modal>;
}

// ---------- Invite practical examiner / paper setter ----------
export function inviteErrors(f, invites = [], id) {
  const out = {};
  if (!f.course) out.course = 'Choose a course';
  if (!f.person) out.person = 'Choose the examiner';
  if (!validDay(f.fromdate)) out.fromdate = 'From date is required';
  if (!validDay(f.todate)) out.todate = 'To date is required';
  if (!out.fromdate && !out.todate && f.todate < f.fromdate) out.todate = 'Cannot be before the from date';
  if (f.course && f.person && invites.some(i => i._id !== id && i.coursecode.toLowerCase() === f.course.coursecode.toLowerCase() && i.email === f.person.email.trim().toLowerCase())) out.person = 'Already invited for this course. A cancelled invite can be sent with Invite again';
  return out;
}
function InviteDialog({ page, data, initial, onClose, onSaved }) {
  const { exam, courses, staff, invites } = data, locked = initial?.status === 'Approved';
  const [f, setF] = useState(() => (initial ? { course: courses.find(c => c.coursecode === initial.coursecode) || { course: initial.course, coursecode: initial.coursecode }, person: staff.find(s => s.email.trim().toLowerCase() === initial.email) || { name: initial.name, email: initial.email }, type: initial.type, fromdate: initial.fromdate, todate: initial.todate, status: initial.status === 'Draft' ? 'Draft' : 'Sent for approval', notify: initial.notify ? 'Yes' : 'No' } : { course: null, person: null, type: 'External', fromdate: '', todate: '', status: 'Sent for approval', notify: 'Yes' }));
  const [touched, setTouched] = useState({}), [sent, setSent] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const errors = inviteErrors(f, invites, initial?._id), show = k => ((touched[k] || sent) && errors[k]) || '', blur = k => () => setTouched(t => ({ ...t, [k]: true })), set = (k, v) => setF(x => ({ ...x, [k]: v }));
  const save = async () => {
    setSent(true); if (Object.keys(errors).length) return;
    setBusy(true); setError('');
    try { const r = await papi(page, `/exam/${exam._id}/invites/save`, { id: initial?._id, revision: initial?.revision, data: { coursecode: f.course.coursecode, email: f.person.email, type: f.type, fromdate: f.fromdate, todate: f.todate, status: f.status, notify: f.notify === 'Yes' } }); onSaved(`${locked ? 'To date changed' : f.status === 'Draft' ? 'Invite saved as draft' : 'Invite sent for approval'}.${r.warning ? ` ${r.warning}` : ''}`, r.warning ? 'warning' : 'success'); }
    catch (err) { setError(errorText(err)); setBusy(false); }
  };
  const date = (k, label) => <TextField size="small" type="date" label={label} value={f[k]} disabled={locked && k === 'fromdate'} InputLabelProps={{ shrink: true }} inputProps={k === 'todate' ? { min: f.fromdate || undefined } : {}} onChange={e => set(k, e.target.value)} onBlur={blur(k)} error={!!show(k)} helperText={show(k) || ' '} sx={inputSx} />;
  return <Modal title={initial?.status === 'Cancelled' ? 'Invite again' : initial ? 'Edit invite' : 'Invite examiner'} subtitle={exam.examname} maxWidth="md" onClose={onClose} actions={<><Cancel onClick={onClose} /><Button variant="contained" sx={solidSx} disabled={busy} onClick={save}>{busy ? 'Saving…' : locked ? 'Save to date' : f.status === 'Draft' ? 'Save draft' : 'Send for approval'}</Button></>}>
    <Errors list={[error]} />{locked && <Alert severity="info" sx={{ mb: 2, borderRadius: '12px' }}>This invite is approved. Only the to date can be changed, to give the examiner more time.</Alert>}
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '2fr 1fr' }, columnGap: 2 }}>
      <CourseChooser courses={courses} value={f.course} disabled={locked} onChange={v => set('course', v)} onBlur={blur('course')} error={show('course')} tag={c => <Pill label={c.coursetype} color={c.coursetype === 'Practical' ? colors.pink : colors.slate} />} />
      <Autocomplete size="small" options={staff} value={f.person} disabled={locked} onChange={(_, v) => set('person', v)} getOptionLabel={s => `${s.name} (${s.email})`} isOptionEqualToValue={(a, b) => a.email === b.email} renderOption={(p, s) => <li {...p} key={s._id}><Box><Typography sx={{ fontSize: 14, fontWeight: 600 }}>{s.name}</Typography><Typography variant="caption" color="text.secondary">{[s.email, s.role, s.department].filter(Boolean).join(' · ')}</Typography></Box></li>} renderInput={p => <TextField {...p} size="small" label={`${invitePages[page].person} *`} placeholder="Search name or email" sx={inputSx} onBlur={blur('person')} error={!!show('person')} helperText={show('person') || ' '} />} />
      <TextField select size="small" label="Type *" value={f.type} disabled={locked} onChange={e => set('type', e.target.value)} sx={inputSx}>{['External', 'Internal'].map(t => <MenuItem key={t} value={t}>{t}</MenuItem>)}</TextField>
    </Box>
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, columnGap: 2, mt: 0.5 }}>{date('fromdate', 'From date *')}{date('todate', 'To date *')}
      <TextField select size="small" label="Status *" value={f.status} disabled={locked} onChange={e => set('status', e.target.value)} sx={inputSx} helperText=" "><MenuItem value="Sent for approval">Send for approval</MenuItem><MenuItem value="Draft">Draft</MenuItem></TextField>
      <TextField select size="small" label="Send notification *" value={f.notify} disabled={locked} onChange={e => set('notify', e.target.value)} sx={inputSx} helperText={f.notify === 'Yes' ? 'The email goes out when the invite is approved' : 'No email is sent'}>{['Yes', 'No'].map(t => <MenuItem key={t} value={t}>{t}</MenuItem>)}</TextField></Box>
  </Modal>;
}
// One page for two menu items: practical courses only, and theory courses only. The server applies the same limits.
const invitePages = {
  'invite-examiner': { title: 'Invite practical examiner', list: 'Practical examiners', person: 'Practical examiner', icon: PersonAddAlt1Outlined, subtitle: 'Appoint examiners for practical courses and send them for approval.', none: 'Choose a practical course and an examiner to create the first invite.' },
  'invite-theory-examiner': { title: 'Invite theory examiner', list: 'Theory examiners', person: 'Paper setter', icon: MenuBookOutlined, subtitle: 'Appoint paper setters for theory courses and send them for approval.', none: 'Choose a theory course and a paper setter to create the first invite.' }
};
export function PreExamInvitePage({ page = 'invite-examiner' }) {
  const P = invitePages[page], choice = useExamChoice(page), { exam } = choice, { data, error, reload } = useExamData(page, exam, 'invites');
  const [dialog, setDialog] = useState(null), [notice, setNotice] = useState(null), [busy, setBusy] = useState(''), list = useMemo(() => data?.invites || [], [data]), n = s => list.filter(i => i.status === s).length;
  const cancelled = (r, whatsapp) => { setNotice(r.emailError ? { severity: 'warning', text: `Invite cancelled, but the email was not sent: ${r.emailError}` } : { text: `Invite of ${r.invite.name} cancelled${r.emailed ? `. Email sent to ${r.invite.email}` : ''}` }); setDialog(whatsapp ? { kind: 'whatsapp', initial: r.invite } : null); reload(); };
  const done = useCallback((text, severity) => { setDialog(null); setNotice({ text, severity }); reload(); }, [reload]), failed = useCallback(text => setNotice({ text, severity: 'error' }), []);
  const email = useCallback(async i => { setBusy(i._id); try { const r = await papi(page, `/exam/${exam._id}/invites/${i._id}/notify`, {}); done(`Email sent to ${r.to}`); } catch (err) { setNotice({ text: errorText(err), severity: 'error' }); reload(); } finally { setBusy(''); } }, [page, exam, done, reload]);
  return <Box>
    <Hero eyebrow={EYE} icon={P.icon} title={P.title} subtitle={P.subtitle} action={data && <Button sx={heroButtonSx} startIcon={<Add />} onClick={() => setDialog({ kind: 'edit' })}>New invite</Button>} />
    <Errors list={[choice.error, error]} /><ExamChooser choice={choice} /><Notice notice={notice} onClose={() => setNotice(null)} />
    {!exam ? <Empty icon={P.icon} title="Choose an exam" text="Pick the academic year, then search for the exam." /> : !data ? !error && <Skeleton variant="rounded" height={280} sx={{ borderRadius: '16px' }} /> : <>
      <Tiles tiles={[{ label: 'Invites', value: list.length, icon: PersonAddAlt1Outlined, color: colors.blue }, { label: 'Waiting for approval', value: n('Sent for approval'), icon: HourglassEmptyOutlined, color: colors.amber }, { label: 'Approved', value: n('Approved'), icon: CheckCircleOutline, color: colors.green }, { label: 'Rejected', value: n('Rejected'), icon: HighlightOff, color: colors.red }, { label: 'Cancelled', value: n('Cancelled'), icon: BlockOutlined, color: colors.slate }]} />
      {!list.length ? <Empty icon={P.icon} title="No examiners invited" text={data.courses.length ? P.none : 'This exam has no courses for this page. Add them in the regulation course map or the exam schedule.'} action={<Stack direction="row" gap={1.25} justifyContent="center"><Button variant="contained" sx={solidSx} startIcon={<Add />} disabled={!data.courses.length} onClick={() => setDialog({ kind: 'edit' })}>New invite</Button><Button sx={ghostSx} startIcon={<HistoryOutlined />} onClick={() => setDialog({ kind: 'log' })}>Message log</Button></Stack>} />
        : <InviteList list={list} exam={exam} title={P.list} busy={busy} onAct={setDialog} onEmail={email} onError={failed} />}
    </>}
    {dialog?.kind === 'edit' && <InviteDialog page={page} data={data} initial={dialog.initial} onClose={() => setDialog(null)} onSaved={done} />}
    {dialog?.kind === 'log' && <MessageLogDialog page={page} exam={exam} invite={dialog.initial} onClose={() => setDialog(null)} />}
    {dialog?.kind === 'whatsapp' && <WhatsappDialog page={page} exam={exam} invite={dialog.initial} onClose={() => { setDialog(null); reload(); }} onSent={done} />}
    {dialog?.kind === 'cancel' && <CancelInviteDialog page={page} exam={exam} invite={dialog.initial} onClose={() => setDialog(null)} onCancelled={cancelled} />}
    {dialog?.kind === 'delete' && <Confirm title="Delete invite" button="Delete" text={`Delete the invite of ${dialog.initial.name} for ${dialog.initial.coursecode}? This cannot be undone.`} onClose={() => setDialog(null)} onConfirm={async () => { await papi(page, `/invites/${dialog.initial._id}/delete`, {}); done('Invite deleted'); }} />}
  </Box>;
}

// ---------- Approve examiners ----------
export function PreExamApprovePage() {
  const [invites, setInvites] = useState(null), [error, setError] = useState(''), [notice, setNotice] = useState(null), [tab, setTab] = useState('Sent for approval'), [q, setQ] = useState(''), [reject, setReject] = useState(null), [busy, setBusy] = useState('');
  const load = useCallback(() => papi('approve-examiner', '/approvals').then(d => { setInvites(d.invites); setError(''); }).catch(err => setError(errorText(err))), []);
  useEffect(() => { load(); }, [load]);
  const list = invites || [], n = s => list.filter(i => i.status === s).length, t = q.trim().toLowerCase(), shown = list.filter(i => i.status === tab && (!t || `${i.name} ${i.course} ${i.coursecode} ${i.examname} ${i.examcode}`.toLowerCase().includes(t)));
  const decide = async (i, decision, reason) => {
    const r = await papi('approve-examiner', `/approvals/${i._id}/decide`, { decision, reason, revision: i.revision });
    setReject(null); setNotice(r.emailError ? { severity: 'warning', text: `${i.name} is approved, but the email was not sent: ${r.emailError}` } : { text: `${i.name} ${r.status.toLowerCase()}${r.emailed ? `. Email sent to ${i.email}` : ''}` }); await load();
  };
  const approve = async i => { setBusy(i._id); try { await decide(i, 'Approve'); } catch (err) { setNotice({ severity: 'error', text: errorText(err) }); } finally { setBusy(''); } };
  return <Box>
    <Hero eyebrow={EYE} icon={FactCheckOutlined} title="Approve examiners" subtitle="Check each invited paper setter or practical examiner and approve or reject the appointment." />
    <Errors list={[error]} /><Notice notice={notice} onClose={() => setNotice(null)} />
    {!invites ? !error && <Skeleton variant="rounded" height={280} sx={{ borderRadius: '16px' }} /> : <>
      <Tiles tiles={[{ label: 'Waiting for approval', value: n('Sent for approval'), icon: HourglassEmptyOutlined, color: colors.amber }, { label: 'Approved', value: n('Approved'), icon: CheckCircleOutline, color: colors.green }, { label: 'Rejected', value: n('Rejected'), icon: HighlightOff, color: colors.red }]} />
      <Stack direction={{ xs: 'column', md: 'row' }} gap={1.25} alignItems={{ md: 'center' }} sx={{ mb: 2 }}><Stack direction="row" gap={1} flexWrap="wrap" sx={{ flex: 1 }}>{[['Sent for approval', 'Waiting'], ['Approved', 'Approved'], ['Rejected', 'Rejected']].map(([s, l]) => <TabChip key={s} on={tab === s} label={`${l} · ${n(s)}`} onClick={() => setTab(s)} />)}</Stack><TextField size="small" placeholder="Search name, course or exam" value={q} onChange={e => setQ(e.target.value)} sx={{ ...inputSx, width: { md: 300 } }} /></Stack>
      {!shown.length ? <Empty icon={FactCheckOutlined} title="Nothing here" text={tab === 'Sent for approval' ? 'No invites are waiting for approval.' : 'No invites match.'} /> : <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr', xl: 'repeat(3, 1fr)' }, gap: 2 }}>{shown.map(i => <Box key={i._id} sx={{ ...card(statusColor(i.status)), p: 2.25, display: 'flex', flexDirection: 'column' }}>
        <Stack direction="row" gap={1} flexWrap="wrap" sx={{ mb: 1.25 }}><Pill label={i.type} color={colors.violet} /><Pill label={i.coursetype || 'Theory'} color={i.coursetype === 'Practical' ? colors.pink : colors.blue} /><Pill label={i.notify ? 'Email on approval' : 'No email'} /></Stack>
        <Person i={i} /><Typography sx={{ mt: 1.25, fontWeight: 600 }}>{i.course} ({i.coursecode})</Typography><Typography variant="body2" color="text.secondary">{i.examname} · {i.academicyear} · {i.programcode} Sem {i.semester}</Typography><Typography variant="body2" color="text.secondary">{fmtDate(i.fromdate)} – {fmtDate(i.todate)}</Typography>
        <Typography variant="caption" color="text.secondary" sx={{ mt: 1 }}>{i.status === 'Sent for approval' ? `Sent by ${i.updatedBy || i.createdBy || '—'}` : `${i.status} by ${i.decidedBy || '—'}`}</Typography>{i.reason && <Alert severity="error" sx={{ mt: 1, borderRadius: '10px' }}>{i.reason}</Alert>}
        {i.status === 'Sent for approval' && <Stack direction="row" gap={1} justifyContent="flex-end" sx={{ mt: 'auto', pt: 1.75 }}><Button sx={{ ...ghostSx, color: colors.red, borderColor: alpha(colors.red, 0.35) }} onClick={() => setReject(i)}>Reject</Button><Button variant="contained" sx={solidSx} startIcon={<CheckCircleOutline />} disabled={!!busy} onClick={() => approve(i)}>{busy === i._id ? 'Approving…' : 'Approve'}</Button></Stack>}
      </Box>)}</Box>}
    </>}
    {reject && <ReasonDialog title="Reject invite" subtitle={reject.examname} text={`Reject ${reject.name} for ${reject.course}?`} label="Reason *" button="Reject" onClose={() => setReject(null)} onConfirm={reason => decide(reject, 'Reject', reason)} />}
  </Box>;
}
export const TabChip = ({ on, label, onClick }) => <Chip label={label} onClick={onClick} sx={{ fontWeight: 700, borderRadius: '10px', ...(on ? { bgcolor: theme.main, color: '#fff', '&:hover': { bgcolor: theme.dark } } : { bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider' }) }} />;

// ---------- Syllabus and paper format ----------
export const fileProblem = f => (!/\.(pdf|docx?)$/i.test(f.name) ? 'Choose a PDF or Word file' : f.size > 8 * 1024 * 1024 ? 'The file must be 8 MB or smaller' : '');
const kindLabel = { syllabus: 'Syllabus', format: 'Paper format' };
export function PreExamCourseFilesPage() {
  const choice = useExamChoice('course-files'), { exam } = choice, { data, error, reload } = useExamData('course-files', exam, 'course-files');
  const [course, setCourse] = useState(null), [notice, setNotice] = useState(null), [busy, setBusy] = useState(''), [remove, setRemove] = useState(null), input = useRef(null), target = useRef(null);
  useEffect(() => { setCourse(null); setNotice(null); }, [exam?._id]);
  const courses = useMemo(() => data?.courses || [], [data]), files = data?.files || [], of = (c, kind) => files.find(f => f.kind === kind && f.coursecode.toLowerCase() === c.coursecode.toLowerCase());
  const choose = (c, kind) => { target.current = { c, kind }; input.current.click(); };
  const upload = async file => {
    const { c, kind } = target.current, bad = fileProblem(file); if (bad) { setNotice({ severity: 'error', text: bad }); return; }
    setBusy(`${c.coursecode}${kind}`);
    try { await papi('course-files', `/exam/${exam._id}/course-files/save`, { coursecode: c.coursecode, kind, file: { name: file.name, data: await readDataUrl(file) } }); setNotice({ text: `${kindLabel[kind]} of ${c.coursecode} uploaded` }); reload(); } catch (err) { setNotice({ severity: 'error', text: errorText(err) }); } finally { setBusy(''); }
  };
  const get = f => downloadFile('course-files', f.fileid, f.name).catch(err => setNotice({ severity: 'error', text: errorText(err) }));
  const shown = course ? [course] : courses;
  return <Box>
    <Hero eyebrow={EYE} icon={FolderOpenOutlined} title="Syllabus and paper format" subtitle="Upload the syllabus and the question paper format of each course for the paper setters." />
    <Errors list={[choice.error, error]} /><ExamChooser choice={choice} /><Notice notice={notice} onClose={() => setNotice(null)} />
    <input ref={input} hidden type="file" accept=".pdf,.doc,.docx" data-testid="course-file" onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) upload(f); }} />
    {!exam ? <Empty icon={FolderOpenOutlined} title="Choose an exam" text="The program and semester come from the exam." /> : !data ? !error && <Skeleton variant="rounded" height={280} sx={{ borderRadius: '16px' }} /> : <>
      <Tiles tiles={[{ label: 'Courses', value: courses.length, icon: MenuBookOutlined, color: colors.blue }, { label: 'Syllabus uploaded', value: courses.filter(c => of(c, 'syllabus')).length, icon: DescriptionOutlined, color: colors.green }, { label: 'Paper format uploaded', value: courses.filter(c => of(c, 'format')).length, icon: AssignmentTurnedInOutlined, color: colors.violet }]} />
      <Box sx={{ ...card(theme.main, false), p: 2.5, mb: 2.5, display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1.3fr .7fr .5fr 1.4fr .8fr' }, gap: 2 }}><TextField size="small" label="Program" value={exam.program} sx={inputSx} InputProps={{ readOnly: true }} /><TextField size="small" label="Program code" value={exam.programcode} sx={inputSx} InputProps={{ readOnly: true }} /><TextField size="small" label="Semester" value={exam.semester} sx={inputSx} InputProps={{ readOnly: true }} /><CourseChooser courses={courses} value={course} onChange={setCourse} helperText="Leave empty to see every course" /></Box>
      {!courses.length ? <Empty icon={MenuBookOutlined} title="No courses" text="Add the courses of this program and semester in the regulation course map." /> : <Stack gap={1.5}>{shown.map(c => <Box key={c.coursecode} sx={{ ...card(theme.main, false), p: 2, display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1.1fr 1fr 1fr' }, gap: 2, alignItems: 'center' }}>
        <Box><Typography sx={{ fontWeight: 800 }}>{c.course}</Typography><Stack direction="row" gap={0.75} sx={{ mt: 0.5 }}><Pill label={c.coursecode} color={colors.blue} /><Pill label={c.coursetype} color={c.coursetype === 'Practical' ? colors.pink : colors.slate} /></Stack></Box>
        {['syllabus', 'format'].map(kind => { const f = of(c, kind), working = busy === c.coursecode + kind; return <Stack key={kind} direction="row" alignItems="center" gap={1} sx={{ p: 1.25, borderRadius: '12px', border: '1px dashed', borderColor: f ? alpha(colors.green, 0.5) : 'divider', bgcolor: f ? alpha(colors.green, 0.04) : undefined }}>
          <Box sx={{ flex: 1, minWidth: 0 }}><Typography sx={{ fontWeight: 700, fontSize: 13 }}>{kindLabel[kind]}</Typography><Typography variant="caption" color="text.secondary" noWrap component="div">{f ? f.name : 'PDF or Word, up to 8 MB'}</Typography></Box>
          {f && <><IconButton size="small" aria-label={`Download ${kindLabel[kind]} ${c.coursecode}`} onClick={() => get(f)}><DownloadOutlined fontSize="small" /></IconButton><IconButton size="small" aria-label={`Remove ${kindLabel[kind]} ${c.coursecode}`} onClick={() => setRemove(f)}><DeleteOutline fontSize="small" /></IconButton></>}
          <Button size="small" sx={ghostSx} startIcon={<UploadFile />} aria-label={`Upload ${kindLabel[kind]} ${c.coursecode}`} disabled={!!busy} onClick={() => choose(c, kind)}>{working ? 'Uploading…' : f ? 'Replace' : 'Upload'}</Button></Stack>; })}
      </Box>)}</Stack>}
    </>}
    {remove && <Confirm title="Remove file" button="Remove" text={`Remove ${remove.name}? This cannot be undone.`} onClose={() => setRemove(null)} onConfirm={async () => { await papi('course-files', `/exam/${exam._id}/course-files/delete`, { id: remove._id }); setRemove(null); setNotice({ text: 'File removed' }); reload(); }} />}
  </Box>;
}

// ---------- Paper setter order ----------
export function PreExamOrderPage() {
  const choice = useExamChoice('setter-order'), { exam } = choice, { data, error, reload } = useExamData('setter-order', exam, 'orders');
  const [sel, setSel] = useState(() => new Set()), [notice, setNotice] = useState(null), [busy, setBusy] = useState(false), list = data?.orders || [];
  useEffect(() => { setSel(new Set()); setNotice(null); }, [exam?._id]);
  const send = async ids => { setBusy(true); try { const r = await papi('setter-order', `/exam/${exam._id}/orders/notify`, { ids }); setNotice(r.errors.length ? { severity: 'warning', text: `${r.sent} sent. ${r.errors.join(' ')}` } : { text: `Notification sent to ${r.sent} paper setter(s)` }); setSel(new Set()); reload(); } catch (err) { setNotice({ severity: 'error', text: errorText(err) }); } finally { setBusy(false); } };
  const get = f => downloadFile('setter-order', f.fileid, f.name).catch(err => setNotice({ severity: 'error', text: errorText(err) }));
  const missing = list.filter(i => i.files.length < 2).length;
  return <Box>
    <Hero eyebrow={EYE} icon={AssignmentTurnedInOutlined} title="Paper setter order" subtitle="See every approved paper setter with the syllabus, paper format and exam date, and email them the order." action={sel.size > 0 && <Button sx={heroButtonSx} startIcon={<SendOutlined />} disabled={busy} onClick={() => send([...sel])}>{busy ? 'Sending…' : `Notify ${sel.size} selected`}</Button>} />
    <Errors list={[choice.error, error]} /><ExamChooser choice={choice} /><Notice notice={notice} onClose={() => setNotice(null)} />
    {!exam ? <Empty icon={AssignmentTurnedInOutlined} title="Choose an exam" text="Pick the academic year, then search for the exam." /> : !data ? !error && <Skeleton variant="rounded" height={280} sx={{ borderRadius: '16px' }} /> : !list.length ? <Empty icon={AssignmentTurnedInOutlined} title="No approved paper setters" text="Invite them on Invite theory examiner or Invite practical examiner, then approve them on Approve examiners." /> : <>
      <Tiles tiles={[{ label: 'Paper setters', value: list.length, icon: PersonAddAlt1Outlined, color: colors.blue }, { label: 'Notified', value: list.filter(i => i.orderSentAt).length, icon: MarkEmailReadOutlined, color: colors.green }, { label: 'Files missing', value: missing, icon: FolderOpenOutlined, color: colors.amber }]} />
      <Stack direction="row" sx={{ mb: 1.5 }}><Button sx={ghostSx} onClick={() => setSel(sel.size === list.length ? new Set() : new Set(list.map(i => i._id)))}>{sel.size === list.length ? 'Clear selection' : 'Select all'}</Button></Stack>
      <Stack gap={1.5}>{list.map(i => <Box key={i._id} sx={{ ...card(theme.main, false), p: 2, display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'auto 1.1fr 1.1fr 1.2fr auto' }, gap: 2, alignItems: 'center' }}>
        <Checkbox checked={sel.has(i._id)} inputProps={{ 'aria-label': `Select ${i.name} ${i.coursecode}` }} onChange={() => setSel(o => { const n = new Set(o); if (n.has(i._id)) n.delete(i._id); else n.add(i._id); return n; })} sx={{ '&.Mui-checked': { color: theme.main } }} />
        <Box sx={{ minWidth: 0 }}><Person i={i} /><Stack direction="row" gap={0.75} sx={{ mt: 0.5 }}><Pill label={i.type} color={colors.violet} />{i.papers.map(p => <Pill key={p.type} label={`${p.type}: ${p.status}`} color={statusColor(p.status)} />)}</Stack></Box>
        <Box><Typography sx={{ fontWeight: 700 }}>{i.course}</Typography><Typography variant="caption" color="text.secondary" component="div">{i.coursecode} · {fmtDate(i.fromdate)} – {fmtDate(i.todate)}</Typography><Stack direction="row" gap={0.5} flexWrap="wrap" sx={{ mt: 0.5 }}>{i.dates.length ? i.dates.map(d => <Pill key={d.type} label={`${d.type}: ${fmtDate(d.examdate)}`} color={typeColor(d.type)} />) : <Pill label="Exam date not scheduled" color={colors.amber} />}</Stack></Box>
        <Stack gap={0.5} alignItems="flex-start">{['syllabus', 'format'].map(kind => { const f = i.files.find(x => x.kind === kind); return f ? <Button key={kind} size="small" sx={{ textTransform: 'none', fontWeight: 700, color: theme.main, maxWidth: '100%' }} startIcon={<DownloadOutlined />} onClick={() => get(f)}>{kindLabel[kind]}</Button> : <Pill key={kind} label={`${kindLabel[kind]} missing`} color={colors.amber} />; })}</Stack>
        <Box sx={{ textAlign: 'right' }}><Button sx={ghostSx} startIcon={<SendOutlined />} aria-label={`Send notification to ${i.name} ${i.coursecode}`} disabled={busy} onClick={() => send([i._id])}>Send notification</Button>{i.orderSentAt && <Typography variant="caption" color="text.secondary" component="div" sx={{ mt: 0.5 }}>Sent on {fmtDate(String(i.orderSentAt).slice(0, 10))}</Typography>}</Box>
      </Box>)}</Stack>
    </>}
  </Box>;
}
