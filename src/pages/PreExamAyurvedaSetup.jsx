import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Autocomplete, Box, Button, Chip, IconButton, InputAdornment, MenuItem, Skeleton, Stack, TextField, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { Add, CalendarMonthOutlined, DeleteOutline, Download, EditOutlined, EventNoteOutlined, EventOutlined, GroupsOutlined, MenuBookOutlined, ScheduleOutlined, ScienceOutlined, UploadFile } from '@mui/icons-material';
import { Cancel, card, colors, Empty, errorText, fmtDate, ghostSx, Hero, heroButtonSx, inputSx, Modal, Pill, ProgramPicker, readWorkbook, saveWorkbook, safeName, solidSx, theme, Tiles } from './AyurvedaExamUi';
import { ExamChooser, papi, time12, typeColor, types, useExamChoice, validYear } from './PreExamAyurvedaUi';

const validDay = d => /^\d{4}-\d{2}-\d{2}$/.test(String(d || '')) && !Number.isNaN(Date.parse(`${d}T00:00:00Z`));
const grid3 = { display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' }, columnGap: 2 };
function useForm(initial, validate) {
  const [form, setForm] = useState(initial), [touched, setTouched] = useState({}), [submitted, setSubmitted] = useState(false);
  const errors = useMemo(() => validate(form), [form, validate]);
  const show = k => ((touched[k] || submitted) && errors[k]) || '';
  return { form, setForm, errors, show, touch: k => () => setTouched(t => ({ ...t, [k]: true })), submit: () => { setSubmitted(true); return !Object.keys(errors).length; }, submitted };
}
const FixChip = ({ f }) => (f.submitted && Object.keys(f.errors).length ? <Pill label={`Fix ${Object.keys(f.errors).length} field(s) to save`} color={colors.red} sx={{ mr: 'auto' }} /> : null);

// ---------- Create exam ----------
export function examErrors(e) {
  const out = {};
  if (String(e.examname || '').trim().length < 3) out.examname = 'At least 3 characters';
  if (String(e.examcode || '').trim() && !/^[A-Za-z0-9-]{2,20}$/.test(e.examcode.trim())) out.examcode = '2 to 20 letters, numbers or hyphens';
  if (!validYear(e.academicyear)) out.academicyear = 'Use the form 2025-26';
  if (!String(e.program || '').trim()) out.program = 'Choose a program';
  if (!String(e.programcode || '').trim()) out.programcode = 'Program code is required';
  if (!String(e.semester || '').trim()) out.semester = 'Semester is required';
  if (!validDay(e.startdate)) out.startdate = 'Start date is required';
  if (!validDay(e.enddate)) out.enddate = 'End date is required';
  if (!out.startdate && !out.enddate && e.enddate < e.startdate) out.enddate = 'Cannot be before the start date';
  if (String(e.minattendance).trim() !== '' && !(Number(e.minattendance) >= 0 && Number(e.minattendance) <= 100)) out.minattendance = '0 to 100';
  return out;
}
function ExamDialog({ initial, options, onClose, onSaved }) {
  const f = useForm(initial ? { ...initial, minattendance: String(initial.minattendance ?? 75) } : { examname: '', examcode: '', academicyear: options.academicyears[0] || '', program: '', programcode: '', semester: '', startdate: '', enddate: '', minattendance: '75' }, examErrors);
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const { form, setForm, show, touch } = f;
  const text = (k, label, props = {}) => <TextField fullWidth size="small" label={label} value={form[k]} sx={inputSx} onChange={e => setForm(x => ({ ...x, [k]: e.target.value }))} onBlur={touch(k)} error={!!show(k)} helperText={show(k) || props.help || ' '} {...props.extra} />;
  const save = async () => {
    setError(''); if (!f.submit()) return;
    setBusy(true);
    try { await papi('create-exam', '/exam/save', { id: initial?._id, revision: initial?.revision, data: { ...form, minattendance: Number(form.minattendance === '' ? 75 : form.minattendance) } }); onSaved(initial ? 'Exam updated' : 'Exam created. Next, add its exam schedule.'); }
    catch (err) { setError(errorText(err)); setBusy(false); }
  };
  return <Modal title={initial ? 'Edit exam' : 'Create exam'} subtitle="Pre Exam Ayurveda" maxWidth="md" onClose={onClose} actions={<><FixChip f={f} /><Cancel onClick={onClose} /><Button variant="contained" sx={solidSx} disabled={busy} onClick={save}>{busy ? 'Saving…' : initial ? 'Save changes' : 'Create exam'}</Button></>}>
    {error && <Alert severity="error" sx={{ mb: 2, borderRadius: '12px' }}>{error}</Alert>}
    <Box sx={grid3}>
      <Box sx={{ gridColumn: { sm: 'span 2' } }}>{text('examname', 'Exam name *', { help: 'For example: First Professional BAMS Winter 2026' })}</Box>
      {text('examcode', 'Exam code', { help: 'Leave blank to create it automatically' })}
      <Autocomplete freeSolo options={options.academicyears} value={form.academicyear} onInputChange={(_, v) => setForm(x => ({ ...x, academicyear: v }))} renderInput={p => <TextField {...p} size="small" label="Academic year *" sx={inputSx} onBlur={touch('academicyear')} error={!!show('academicyear')} helperText={show('academicyear') || ' '} />} />
      <ProgramPicker programs={options.programs} program={form.program} programcode={form.programcode} onChange={v => setForm(x => ({ ...x, ...v }))} onBlur={touch} errors={{ program: show('program'), programcode: show('programcode') }} />
      <Autocomplete freeSolo options={options.semesters} value={form.semester} onInputChange={(_, v) => setForm(x => ({ ...x, semester: v }))} renderInput={p => <TextField {...p} size="small" label="Semester *" sx={inputSx} onBlur={touch('semester')} error={!!show('semester')} helperText={show('semester') || ' '} />} />
      {text('startdate', 'Exam start date *', { extra: { type: 'date', InputLabelProps: { shrink: true } } })}
      {text('enddate', 'Exam end date *', { extra: { type: 'date', InputLabelProps: { shrink: true }, inputProps: { min: form.startdate || undefined } } })}
      {text('minattendance', 'Minimum attendance', { help: 'Used on Confirm students', extra: { InputProps: { endAdornment: <InputAdornment position="end">%</InputAdornment> } } })}
    </Box>
  </Modal>;
}
function Confirm({ title, text, label = 'Delete', onClose, onConfirm }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  return <Modal title={title} subtitle="Please confirm" onClose={onClose} actions={<><Cancel onClick={onClose} /><Button variant="contained" disabled={busy} sx={{ ...solidSx, bgcolor: colors.red, '&:hover': { bgcolor: '#b91c1c' } }} onClick={async () => { setBusy(true); setError(''); try { await onConfirm(); } catch (err) { setError(errorText(err)); setBusy(false); } }}>{busy ? 'Working…' : label}</Button></>}>
    {error && <Alert severity="error" sx={{ mb: 2, borderRadius: '12px' }}>{error}</Alert>}<Typography>{text}</Typography>
  </Modal>;
}
export function PreExamCreatePage() {
  const [options, setOptions] = useState(null), [exams, setExams] = useState(null), [error, setError] = useState(''), [notice, setNotice] = useState(''), [dialog, setDialog] = useState(null), [ay, setAy] = useState('All'), [search, setSearch] = useState('');
  const load = useCallback(() => papi('create-exam', '/exams').then(d => setExams(d.exams)).catch(err => setError(errorText(err))), []);
  useEffect(() => { load(); papi('create-exam', '/options').then(setOptions).catch(err => setError(errorText(err))); }, [load]);
  const today = options?.today || '';
  const years = useMemo(() => [...new Set((exams || []).map(e => e.academicyear))].sort().reverse(), [exams]);
  const list = (exams || []).filter(e => (ay === 'All' || e.academicyear === ay) && (!search.trim() || `${e.examname} ${e.program} ${e.programcode} ${e.semester}`.toLowerCase().includes(search.trim().toLowerCase())));
  const done = text => { setDialog(null); setNotice(text); load(); };
  return <Box>
    <Hero eyebrow="Pre Exam Ayurveda" icon={EventOutlined} title="Create exam" subtitle="Set up the exam for an academic year, program and semester. Then add the schedule, exam forms and confirmations." action={<Button sx={heroButtonSx} startIcon={<Add />} disabled={!options} onClick={() => setDialog({ kind: 'exam' })}>New exam</Button>} />
    {error && <Alert severity="error" sx={{ mb: 2, borderRadius: '12px' }}>{error}</Alert>}
    {notice && <Alert severity="success" onClose={() => setNotice('')} sx={{ mb: 2, borderRadius: '12px' }}>{notice}</Alert>}
    <Tiles tiles={[{ label: 'Exams', value: exams ? exams.length : '—', icon: EventOutlined, color: colors.blue }, { label: 'Upcoming', value: (exams || []).filter(e => e.startdate > today).length, icon: CalendarMonthOutlined, color: theme.main }, { label: 'Papers scheduled', value: (exams || []).reduce((t, e) => t + e.scheduled, 0), icon: ScheduleOutlined, color: colors.violet }, { label: 'Students in exam rolls', value: (exams || []).reduce((t, e) => t + e.roll, 0), icon: GroupsOutlined, color: colors.amber }]} />
    <Stack direction={{ xs: 'column', sm: 'row' }} gap={1.5} alignItems={{ sm: 'center' }} sx={{ mb: 2.5 }}>
      <Stack direction="row" gap={1} flexWrap="wrap">{['All', ...years].map(y => <Chip key={y} label={y} onClick={() => setAy(y)} sx={{ fontWeight: 700, borderRadius: '10px', ...(ay === y ? { bgcolor: theme.main, color: '#fff', '&:hover': { bgcolor: theme.dark } } : { bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider' }) }} />)}</Stack>
      <Box sx={{ flex: 1 }} />
      <TextField size="small" placeholder="Search exam or program" value={search} onChange={e => setSearch(e.target.value)} sx={{ ...inputSx, width: { sm: 260 } }} />
    </Stack>
    {!exams ? <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr', lg: '1fr 1fr 1fr' }, gap: 2.5 }}>{[0, 1, 2].map(i => <Skeleton key={i} variant="rounded" height={220} sx={{ borderRadius: '16px' }} />)}</Box>
      : !list.length ? <Empty icon={EventOutlined} title={exams.length ? 'No exams match' : 'Create your first exam'} text={exams.length ? 'Try another academic year or search.' : 'Choose the academic year, program, semester and the exam dates.'} action={!exams.length && options && <Button variant="contained" sx={solidSx} startIcon={<Add />} onClick={() => setDialog({ kind: 'exam' })}>New exam</Button>} />
        : <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr', lg: '1fr 1fr 1fr' }, gap: 2.5 }}>{list.map(e => { const status = today > e.enddate ? ['Completed', colors.slate] : today >= e.startdate ? ['In progress', colors.green] : ['Upcoming', colors.blue];
          return <Box key={e._id} sx={{ ...card(status[1]), p: 2.5, display: 'flex', flexDirection: 'column' }}>
            <Stack direction="row" gap={1} sx={{ mb: 1.25 }} flexWrap="wrap"><Pill label={status[0]} color={status[1]} /><Pill label={e.academicyear} color={colors.slate} /><Pill label={`${e.programcode} · Sem ${e.semester}`} color={theme.main} /></Stack>
            <Typography sx={{ fontWeight: 800, fontSize: 18 }}>{e.examname}</Typography>
            <Typography color="text.secondary" sx={{ fontSize: 13.5, mb: 2 }}>{e.examcode} · {e.program} · {fmtDate(e.startdate)} – {fmtDate(e.enddate)}</Typography>
            <Stack direction="row" gap={1.25} sx={{ mb: 1.5 }}>{[['Papers', e.scheduled], ['In roll', e.roll], ['Approved', e.approved]].map(([l, v]) => <Box key={l} sx={{ flex: 1, p: 1.25, borderRadius: '12px', bgcolor: alpha(status[1], 0.07) }}><Typography sx={{ fontWeight: 800, fontSize: 18, color: status[1] }}>{v}</Typography><Typography variant="caption" color="text.secondary">{l}</Typography></Box>)}</Stack>
            <Stack direction="row" alignItems="center" sx={{ mt: 'auto' }}>
              <Typography variant="caption" color="text.secondary">Minimum attendance {e.minattendance}%</Typography><Box sx={{ flex: 1 }} />
              <Tooltip title="Edit"><IconButton aria-label={`Edit ${e.examname}`} size="small" onClick={() => setDialog({ kind: 'exam', initial: e })}><EditOutlined fontSize="small" /></IconButton></Tooltip>
              <Tooltip title={e.scheduled || e.roll ? 'Has a schedule or students' : 'Delete'}><span><IconButton aria-label={`Delete ${e.examname}`} size="small" disabled={!!(e.scheduled || e.roll)} onClick={() => setDialog({ kind: 'delete', exam: e })}><DeleteOutline fontSize="small" /></IconButton></span></Tooltip>
            </Stack>
          </Box>; })}</Box>}
    {dialog?.kind === 'exam' && <ExamDialog initial={dialog.initial} options={options} onClose={() => setDialog(null)} onSaved={done} />}
    {dialog?.kind === 'delete' && <Confirm title="Delete exam" text={`Delete ${dialog.exam.examname}? This cannot be undone.`} onClose={() => setDialog(null)} onConfirm={async () => { await papi('create-exam', '/exam/delete', { id: dialog.exam._id }); done('Exam deleted'); }} />}
  </Box>;
}

// ---------- Exam schedule ----------
export function scheduleErrors(r, exam) {
  const out = {};
  if (!String(r.coursecode || '').trim()) out.coursecode = 'Choose a course';
  if (!types.includes(r.type)) out.type = 'Choose the type';
  if (!validDay(r.examdate)) out.examdate = 'Exam date is required';
  else if (exam && (r.examdate < exam.startdate || r.examdate > exam.enddate)) out.examdate = `Between ${fmtDate(exam.startdate)} and ${fmtDate(exam.enddate)}`;
  if (!/^\d{2}:\d{2}$/.test(String(r.examtime || ''))) out.examtime = 'Exam time is required';
  if (r.examendtime && !out.examtime && r.examendtime <= r.examtime) out.examendtime = 'Must be after the exam time';
  if (!(Number(r.percentage) > 0 && Number(r.percentage) <= 100)) out.percentage = 'More than 0, at most 100';
  return out;
}
const timesClash = (a, b) => a.examtime === b.examtime || (!!a.examendtime && b.examtime > a.examtime && b.examtime < a.examendtime) || (!!b.examendtime && a.examtime > b.examtime && a.examtime < b.examendtime);
function ScheduleDialog({ exam, courses, initial, preset, rows, onClose, onSaved }) {
  const validate = useCallback(r => {
    const out = scheduleErrors(r, exam), peers = rows.filter(p => p._id !== initial?._id);
    if (!out.coursecode && !out.type && peers.some(p => p.coursecode.toLowerCase() === r.coursecode.toLowerCase() && p.type === r.type)) out.type = 'Already scheduled for this course';
    if (!out.examdate && !out.examtime && !out.examendtime) { const c = peers.find(p => p.examdate === r.examdate && timesClash(p, r)); if (c) out.examtime = `Clashes with ${c.coursecode} ${c.type}`; }
    if (!out.percentage && !out.coursecode) { const used = peers.filter(p => p.coursecode.toLowerCase() === r.coursecode.toLowerCase()).reduce((t, p) => t + p.percentage, 0); if (used + Number(r.percentage) > 100) out.percentage = `Only ${Math.max(0, 100 - used)}% left for this course`; }
    return out;
  }, [exam, rows, initial]);
  const f = useForm(initial ? { ...initial, examendtime: initial.examendtime || '', percentage: String(initial.percentage) } : { coursecode: preset || '', type: 'Paper 1', examdate: exam.startdate, examtime: '10:00', examendtime: '', percentage: '' }, validate);
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const { form, setForm, show, touch } = f;
  const course = courses.find(c => c.coursecode === form.coursecode) || null;
  const save = async () => {
    setError(''); if (!f.submit()) return; setBusy(true);
    try { await papi('schedule', `/exam/${exam._id}/schedule/save`, { id: initial?._id, revision: initial?.revision, data: { coursecode: form.coursecode, type: form.type, examdate: form.examdate, examtime: form.examtime, examendtime: form.examendtime, percentage: Number(form.percentage) } }); onSaved(initial ? 'Schedule updated' : 'Paper added to the schedule'); }
    catch (err) { setError(errorText(err)); setBusy(false); }
  };
  return <Modal title={initial ? 'Edit paper' : 'Add paper to schedule'} subtitle={exam.examname} maxWidth="md" onClose={onClose} actions={<><FixChip f={f} /><Cancel onClick={onClose} /><Button variant="contained" sx={solidSx} disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save'}</Button></>}>
    {error && <Alert severity="error" sx={{ mb: 2, borderRadius: '12px' }}>{error}</Alert>}
    {!courses.length && <Alert severity="warning" sx={{ mb: 2, borderRadius: '12px' }}>No courses were found for {exam.programcode} semester {exam.semester}. Add them in the regulation course map first.</Alert>}
    <Box sx={grid3}>
      <Box sx={{ gridColumn: { sm: 'span 2' } }}><Autocomplete options={courses} value={course} onChange={(_, v) => setForm(x => ({ ...x, coursecode: v?.coursecode || '' }))} getOptionLabel={c => `${c.course} (${c.coursecode})`} isOptionEqualToValue={(a, b) => a.coursecode === b.coursecode}
        filterOptions={(list, { inputValue }) => { const q = inputValue.trim().toLowerCase(); return list.filter(c => !q || `${c.course} ${c.coursecode}`.toLowerCase().includes(q)); }}
        renderOption={(p, c) => <li {...p} key={c.coursecode}><Stack direction="row" gap={1} sx={{ width: '100%' }} alignItems="center"><Typography sx={{ flex: 1, fontSize: 14, fontWeight: 600 }}>{c.course}</Typography><Pill label={c.coursecode} color={colors.blue} /></Stack></li>}
        renderInput={p => <TextField {...p} size="small" label="Course *" placeholder="Search course name or code" sx={inputSx} onBlur={touch('coursecode')} error={!!show('coursecode')} helperText={show('coursecode') || ' '} />} /></Box>
      <TextField size="small" label="Course code" value={form.coursecode} sx={inputSx} InputProps={{ readOnly: true }} helperText="Filled from the course" />
      <TextField select size="small" label="Type *" value={form.type} sx={inputSx} onChange={e => setForm(x => ({ ...x, type: e.target.value }))} error={!!show('type')} helperText={show('type') || ' '}>{types.map(t => <MenuItem key={t} value={t}>{t}</MenuItem>)}</TextField>
      <TextField size="small" type="date" label="Exam date *" value={form.examdate} sx={inputSx} InputLabelProps={{ shrink: true }} inputProps={{ min: exam.startdate, max: exam.enddate }} onChange={e => setForm(x => ({ ...x, examdate: e.target.value }))} onBlur={touch('examdate')} error={!!show('examdate')} helperText={show('examdate') || ' '} />
      <TextField size="small" type="time" label="Exam time *" value={form.examtime} sx={inputSx} InputLabelProps={{ shrink: true }} onChange={e => setForm(x => ({ ...x, examtime: e.target.value }))} onBlur={touch('examtime')} error={!!show('examtime')} helperText={show('examtime') || ' '} />
      <TextField size="small" type="time" label="End time" value={form.examendtime} sx={inputSx} InputLabelProps={{ shrink: true }} onChange={e => setForm(x => ({ ...x, examendtime: e.target.value }))} onBlur={touch('examendtime')} error={!!show('examendtime')} helperText={show('examendtime') || 'Blank prints Onwards on the hall ticket'} />
      <TextField size="small" label="Percentage *" value={form.percentage} sx={inputSx} onChange={e => setForm(x => ({ ...x, percentage: e.target.value }))} onBlur={touch('percentage')} error={!!show('percentage')} helperText={show('percentage') || 'Weight of this paper in the course'} InputProps={{ endAdornment: <InputAdornment position="end">%</InputAdornment> }} />
    </Box>
  </Modal>;
}
export function parseScheduleSheet(rows) {
  const head = (rows[0] || []).map(h => String(h).trim().toLowerCase());
  const col = re => head.findIndex(h => re.test(h));
  const c = { coursecode: col(/^course ?code/), type: col(/^type/), examdate: col(/^exam ?date|^date/), examtime: col(/^exam ?time|^time/), percentage: col(/^percent/) };
  const end = col(/^(exam )?end ?time/); // optional, so older templates still work
  const missing = Object.entries(c).filter(([, i]) => i < 0).map(([k]) => k);
  if (missing.length) return { rows: [], error: `Missing column(s): ${missing.join(', ')}. Download the template and fill that.` };
  return { rows: rows.slice(1).map((r, i) => ({ row: i + 2, coursecode: String(r[c.coursecode] ?? '').trim(), type: String(r[c.type] ?? '').trim(), examdate: r[c.examdate], examtime: r[c.examtime], ...(end >= 0 ? { examendtime: r[end] ?? '' } : {}), percentage: r[c.percentage] })).filter(r => r.coursecode || r.type), error: '' };
}
export function PreExamSchedulePage() {
  const choice = useExamChoice('schedule');
  const { exam } = choice;
  const [data, setData] = useState(null), [error, setError] = useState(''), [notice, setNotice] = useState(''), [dialog, setDialog] = useState(null);
  const fileRef = useRef(null);
  const load = useCallback(() => { if (!exam) { setData(null); return; } setError(''); papi('schedule', `/exam/${exam._id}/schedule`).then(setData).catch(err => setError(errorText(err))); }, [exam]);
  useEffect(() => { load(); }, [load]);
  const rows = useMemo(() => data?.rows || [], [data]), courses = useMemo(() => data?.courses || [], [data]);
  const days = useMemo(() => { const m = new Map(); rows.forEach(r => m.set(r.examdate, [...(m.get(r.examdate) || []), r])); return [...m.entries()]; }, [rows]);
  const covered = new Set(rows.map(r => r.coursecode.toLowerCase()));
  const notScheduled = courses.filter(c => !covered.has(c.coursecode.toLowerCase()));
  const done = text => { setDialog(null); setNotice(text); load(); };
  const template = () => saveWorkbook([{ name: 'Schedule', rows: [['Course code', 'Course name', 'Type', 'Exam date', 'Exam time', 'End time', 'Percentage'], ...(notScheduled.length ? notScheduled : courses).map(c => [c.coursecode, c.course, 'Paper 1', exam.startdate, '10:00', '13:00', 100])], widths: [16, 36, 12, 14, 12, 12, 12] }, { name: 'Instructions', rows: [['Type: Paper 1, Paper 2, Paper 3, Paper 4 or Practical'], [`Exam date: between ${exam.startdate} and ${exam.enddate} (YYYY-MM-DD or DD/MM/YYYY)`], ['Exam time and End time: 24-hour 10:00 or 2:00 PM. End time may be blank, for example for practicals.'], ['Percentage: weight of the paper; one course may not exceed 100% in total'], ['Course name is for reference only; the course code is used.']], widths: [90] }], `${safeName(exam.examname)}_schedule_template.xlsx`);
  const upload = async file => {
    try {
      const parsed = parseScheduleSheet(await readWorkbook(file));
      if (parsed.error) { setDialog({ kind: 'upload', result: { added: 0, skipped: 0, errors: [parsed.error] } }); return; }
      const result = await papi('schedule', `/exam/${exam._id}/schedule/import`, { rows: parsed.rows });
      setDialog({ kind: 'upload', result }); load();
    } catch (err) { setDialog({ kind: 'upload', result: { added: 0, skipped: 0, errors: [errorText(err)] } }); }
  };
  return <Box>
    <Hero eyebrow="Pre Exam Ayurveda" icon={ScheduleOutlined} title="Exam schedule" subtitle="Choose the academic year and exam, then add each paper with its date, time and percentage." action={exam && data && <Button sx={heroButtonSx} startIcon={<Add />} onClick={() => setDialog({ kind: 'row' })}>Add paper</Button>} />
    {(choice.error || error) && <Alert severity="error" sx={{ mb: 2, borderRadius: '12px' }}>{choice.error || error}</Alert>}
    <ExamChooser choice={choice} />
    {!exam ? <Empty icon={EventNoteOutlined} title="Choose an exam" text="Pick the academic year, then search for the exam created on Create exam." />
      : !data ? <Skeleton variant="rounded" height={300} sx={{ borderRadius: '16px' }} /> : <>
        {notice && <Alert severity="success" onClose={() => setNotice('')} sx={{ mb: 2, borderRadius: '12px' }}>{notice}</Alert>}
        <Tiles tiles={[{ label: 'Papers scheduled', value: rows.length, icon: ScheduleOutlined, color: colors.blue }, { label: 'Courses covered', value: `${courses.length - notScheduled.length}/${courses.length}`, icon: MenuBookOutlined, color: theme.main }, { label: 'Exam days', value: days.length, icon: CalendarMonthOutlined, color: colors.violet }, { label: 'Practicals', value: rows.filter(r => r.type === 'Practical').length, icon: ScienceOutlined, color: colors.pink }]} />
        <Stack direction={{ xs: 'column', sm: 'row' }} gap={1.25} alignItems={{ sm: 'center' }} sx={{ mb: 2 }}>
          {notScheduled.length > 0 ? <Typography variant="body2" color="text.secondary" sx={{ flex: 1 }}>Not scheduled yet: {notScheduled.map(c => <Chip key={c.coursecode} size="small" label={c.coursecode} onClick={() => setDialog({ kind: 'row', preset: c.coursecode })} sx={{ ml: 0.5, mb: 0.5, fontWeight: 700, bgcolor: alpha(colors.amber, 0.12), color: colors.amber }} />)}</Typography> : <Box sx={{ flex: 1 }} />}
          <Button sx={ghostSx} startIcon={<Download />} onClick={template}>Excel template</Button>
          <Button sx={ghostSx} startIcon={<UploadFile />} onClick={() => fileRef.current?.click()}>Upload Excel</Button>
          <input ref={fileRef} hidden type="file" accept=".xlsx,.xls,.csv" data-testid="schedule-upload" onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) upload(f); }} />
        </Stack>
        {!rows.length ? <Empty icon={ScheduleOutlined} title="No papers scheduled" text="Add papers one by one, or download the Excel template, fill it and upload it." action={<Button variant="contained" sx={solidSx} startIcon={<Add />} onClick={() => setDialog({ kind: 'row' })}>Add paper</Button>} />
          : <Stack gap={2}>{days.map(([day, list]) => <Box key={day} sx={{ ...card(theme.main, false), p: 0 }}>
            <Stack direction="row" alignItems="center" gap={1.5} sx={{ px: 2.5, pt: 2.25, pb: 1.25 }}><Box sx={{ width: 50, py: 0.5, textAlign: 'center', borderRadius: '12px', bgcolor: alpha(theme.main, 0.1), color: theme.main }}><Typography sx={{ fontSize: 18, fontWeight: 800, lineHeight: 1.1 }}>{day.slice(8)}</Typography><Typography sx={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase' }}>{new Date(`${day}T00:00:00`).toLocaleDateString('en-IN', { month: 'short' })}</Typography></Box>
              <Box><Typography sx={{ fontWeight: 800 }}>{new Date(`${day}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</Typography><Typography variant="caption" color="text.secondary">{list.length} paper{list.length > 1 ? 's' : ''}</Typography></Box></Stack>
            {list.map(r => <Stack key={r._id} direction="row" alignItems="center" gap={1.5} sx={{ px: 2.5, py: 1.25, borderTop: '1px solid', borderColor: 'divider', '&:hover': { bgcolor: alpha(theme.main, 0.03) } }}>
              <Typography sx={{ width: 84, fontWeight: 800, color: theme.main, fontVariantNumeric: 'tabular-nums' }}>{time12(r.examtime)}{r.examendtime && <Typography component="span" sx={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'text.secondary' }}>to {time12(r.examendtime)}</Typography>}</Typography>
              <Box sx={{ flex: 1, minWidth: 0 }}><Typography sx={{ fontWeight: 700 }} noWrap>{r.course}</Typography><Typography variant="caption" color="text.secondary">{r.coursecode}</Typography></Box>
              <Pill label={r.type} color={typeColor(r.type)} /><Pill label={`${r.percentage}%`} color={colors.slate} />
              <Tooltip title="Edit"><IconButton aria-label={`Edit ${r.coursecode} ${r.type}`} size="small" onClick={() => setDialog({ kind: 'row', initial: r })}><EditOutlined fontSize="small" /></IconButton></Tooltip>
              <Tooltip title="Delete"><IconButton aria-label={`Delete ${r.coursecode} ${r.type}`} size="small" onClick={() => setDialog({ kind: 'delete', row: r })}><DeleteOutline fontSize="small" /></IconButton></Tooltip>
            </Stack>)}
          </Box>)}</Stack>}
      </>}
    {dialog?.kind === 'row' && <ScheduleDialog exam={exam} courses={courses} rows={rows} initial={dialog.initial} preset={dialog.preset} onClose={() => setDialog(null)} onSaved={done} key={dialog.preset || 'row'} />}
    {dialog?.kind === 'delete' && <Confirm title="Remove paper" text={`Remove ${dialog.row.coursecode} ${dialog.row.type} on ${fmtDate(dialog.row.examdate)} from the schedule?`} label="Remove" onClose={() => setDialog(null)} onConfirm={async () => { await papi('schedule', `/exam/${exam._id}/schedule/delete`, { id: dialog.row._id }); done('Paper removed'); }} />}
    {dialog?.kind === 'upload' && <Modal title="Excel upload" subtitle="Exam schedule" onClose={() => setDialog(null)} actions={<Button variant="contained" sx={solidSx} onClick={() => setDialog(null)}>Done</Button>}>
      <Alert severity={dialog.result.added ? 'success' : 'warning'} sx={{ mb: 2, borderRadius: '12px' }}>{dialog.result.added} paper(s) added{dialog.result.skipped ? `, ${dialog.result.skipped} already scheduled and skipped` : ''}.</Alert>
      {dialog.result.errors.length > 0 && <Box sx={{ maxHeight: 240, overflow: 'auto', p: 1.5, borderRadius: '12px', bgcolor: alpha(colors.red, 0.05) }}>{dialog.result.errors.map(e => <Typography key={e} sx={{ fontSize: 13, color: colors.red }}>• {e}</Typography>)}</Box>}
    </Modal>}
  </Box>;
}
