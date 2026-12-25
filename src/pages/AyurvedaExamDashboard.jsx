import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Alert, Autocomplete, Avatar, Box, Button, CardActionArea, Chip, Divider, IconButton, InputAdornment, LinearProgress, MenuItem, Skeleton, Stack, TextField, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { Add, MailOutline, MarkEmailReadOutlined, PictureAsPdfOutlined, PrintOutlined, SendOutlined, AssignmentIndOutlined, CheckCircle, DeleteOutline, EditOutlined, EventOutlined, FactCheckOutlined, GroupsOutlined, LockOutlined, MenuBookOutlined, Refresh, RestartAlt, Search, SpaOutlined } from '@mui/icons-material';
import { downloadPdf, printHtml, wrap } from './AyurvedaExamPrint';
import { api, card, Cancel, colors, CoursePicker, ProgramPicker, Crumbs, Empty, errorText, examErrors, fmtDate, ghostSx, groupColor, Hero, heroButtonSx, inputSx, Modal, months, paperErrors, patternText, Pill, rupees, solidSx, theme, Tiles, today } from './AyurvedaExamUi';

const PAGE = 'dashboard';
const blankExam = university => ({ university: university || '', title: '', group: 'External', month: months[new Date().getMonth()], year: String(new Date().getFullYear()), startdate: '', enddate: '', formfillingdate: '', fineperday: '', latefineperday: '' });
const blankPaper = (examid, defaults) => ({ examid, academicyear: '', program: '', programcode: '', semester: '', course: '', coursecode: '', startdate: '', enddate: '', passpercent: '50', examiner1: '', examiner2: '', examiner3: '', pattern: defaults.map(s => ({ ...s })) });
function examStatus(e, now) {
  if (now > e.enddate) return ['Completed', colors.slate];
  if (now >= e.startdate) return ['Exam in progress', colors.green];
  if (now <= e.formfillingdate) return ['Form filling open', colors.blue];
  return ['Upcoming', colors.amber];
}
const initials = name => String(name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();

// ---------- Exam popup ----------
function ExamDialog({ initial, university, onClose, onSaved }) {
  const [form, setForm] = useState(() => (initial ? { university: '', ...initial, year: String(initial.year), fineperday: String(initial.fineperday ?? ''), latefineperday: String(initial.latefineperday ?? '') } : blankExam(university)));
  const [touched, setTouched] = useState({}), [submitted, setSubmitted] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const errors = useMemo(() => examErrors(form), [form]);
  const show = k => (touched[k] || submitted) && errors[k];
  const field = (k, label, extra = {}) => <TextField fullWidth size="small" label={label} value={form[k]} sx={inputSx} onChange={e => setForm(f => ({ ...f, [k]: e.target.value }))} onBlur={() => setTouched(t => ({ ...t, [k]: true }))} error={!!show(k)} helperText={show(k) || extra.help || ' '} {...extra.props} />;
  const save = async () => {
    setSubmitted(true); setError('');
    if (Object.keys(errors).length) return;
    setBusy(true);
    try { await api(PAGE, '/exam/save', { id: initial?._id, revision: initial?.revision, data: { ...form, year: Number(form.year) } }); onSaved(initial ? 'Exam updated' : 'Exam created'); }
    catch (err) { setError(errorText(err)); setBusy(false); }
  };
  const count = Object.keys(errors).length;
  return <Modal title={initial ? 'Edit exam' : 'Create exam'} subtitle="Exam details" onClose={onClose} maxWidth="md" actions={<>
    {submitted && count > 0 && <Pill label={`Fix ${count} field${count > 1 ? 's' : ''} to save`} color={colors.red} sx={{ mr: 'auto' }} />}
    <Cancel onClick={onClose} /><Button variant="contained" sx={solidSx} disabled={busy} onClick={save}>{busy ? 'Saving…' : initial ? 'Save changes' : 'Create exam'}</Button></>}>
    {error && <Alert severity="error" sx={{ mb: 2, borderRadius: '12px' }}>{error}</Alert>}
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr 1fr' }, columnGap: 2 }}>
      <Box sx={{ gridColumn: { sm: 'span 3' } }}>{field('university', 'University / institution name', { help: 'Printed at the top of statements of marks, marksheets and allotment letters' })}</Box>
      <Box sx={{ gridColumn: { sm: 'span 3' } }}>{field('title', 'Exam title *', { help: 'For example: First Professional BAMS Examination' })}</Box>
      {field('group', 'Exam group *', { props: { select: true, children: ['External', 'Internal', 'Repeater'].map(g => <MenuItem key={g} value={g}>{g}</MenuItem>) } })}
      {field('month', 'Exam month *', { props: { select: true, children: months.map(m => <MenuItem key={m} value={m}>{m}</MenuItem>) } })}
      {field('year', 'Year *', { props: { inputProps: { inputMode: 'numeric' } } })}
      {field('startdate', 'Start date *', { props: { type: 'date', InputLabelProps: { shrink: true } } })}
      {field('enddate', 'End date *', { props: { type: 'date', InputLabelProps: { shrink: true } } })}
      {field('formfillingdate', 'Form filling last date *', { props: { type: 'date', InputLabelProps: { shrink: true } } })}
      {field('fineperday', 'Fine per day', { props: { InputProps: { startAdornment: <InputAdornment position="start">₹</InputAdornment> } } })}
      {field('latefineperday', 'Late fine per day', { props: { InputProps: { startAdornment: <InputAdornment position="start">₹</InputAdornment> } } })}
    </Box>
    <Typography variant="caption" color="text.secondary">Fines are recorded with the exam for reference only. This module is not linked to fee collection.</Typography>
  </Modal>;
}

// ---------- Paper (course + examiners) popup ----------
export function PatternEditor({ pattern, onChange, errors, show, locked, defaults }) {
  const total = pattern.reduce((t, s) => t + (Number(s.count) || 0) * (Number(s.marks) || 0), 0);
  const set = (i, k, v) => onChange(pattern.map((s, j) => (j === i ? { ...s, [k]: v } : s)));
  return <Box sx={{ p: 2, borderRadius: '14px', bgcolor: alpha(theme.main, 0.04), border: '1px solid', borderColor: alpha(theme.main, 0.18) }}>
    <Stack direction="row" alignItems="center" gap={1} sx={{ mb: 1.5 }}>
      <Typography sx={{ fontWeight: 800 }}>Question pattern</Typography>
      <Pill label={`Total ${Math.round(total * 100) / 100} marks`} color={theme.main} />
      <Box sx={{ flex: 1 }} />
      {!locked && <Button size="small" startIcon={<RestartAlt />} sx={{ textTransform: 'none' }} onClick={() => onChange(defaults.map(s => ({ ...s })))}>BAMS UG default</Button>}
      {!locked && pattern.length < 10 && <Button size="small" startIcon={<Add />} sx={{ textTransform: 'none' }} onClick={() => onChange([...pattern, { title: `Section ${pattern.length + 1}`, count: 1, marks: 1 }])}>Section</Button>}
    </Stack>
    {locked && <Alert severity="info" sx={{ mb: 1.5, borderRadius: '10px' }}>Marks have been entered, so the pattern is locked.</Alert>}
    {pattern.map((s, i) => <Stack key={i} direction="row" gap={1.25} alignItems="flex-start" sx={{ mb: 1 }}>
      <Avatar sx={{ width: 30, height: 30, mt: 0.5, fontSize: 13, fontWeight: 800, bgcolor: alpha(theme.main, 0.14), color: theme.main }}>Q{i + 1}</Avatar>
      <TextField size="small" label="Section title" value={s.title} disabled={locked} sx={{ ...inputSx, flex: 2 }} onChange={e => set(i, 'title', e.target.value)} />
      <TextField size="small" label="Questions" value={s.count} disabled={locked} sx={{ ...inputSx, width: 110 }} onChange={e => set(i, 'count', e.target.value)} error={!!show(`count${i}`)} helperText={show(`count${i}`) || ''} />
      <TextField size="small" label="Marks each" value={s.marks} disabled={locked} sx={{ ...inputSx, width: 110 }} onChange={e => set(i, 'marks', e.target.value)} error={!!show(`marks${i}`)} helperText={show(`marks${i}`) || ''} />
      <Typography sx={{ width: 70, mt: 1, fontWeight: 700, color: 'text.secondary', textAlign: 'right' }}>{(Number(s.count) || 0) * (Number(s.marks) || 0)}</Typography>
      {!locked && <IconButton aria-label={`Remove section ${i + 1}`} disabled={pattern.length === 1} onClick={() => onChange(pattern.filter((_, j) => j !== i))}><DeleteOutline fontSize="small" /></IconButton>}
    </Stack>)}
    {show('pattern') && <Typography color="error" variant="caption">{errors.pattern}</Typography>}
  </Box>;
}
function PaperDialog({ exam, initial, options, onClose, onSaved }) {
  const [form, setForm] = useState(() => (initial ? { ...initial, passpercent: String(initial.passpercent ?? 50), ...Object.fromEntries([1, 2, 3].map(s => [`examiner${s}`, initial.examiners.find(e => e.slot === s)?.email || ''])) } : blankPaper(exam._id, options.defaultPattern)));
  const [touched, setTouched] = useState({}), [submitted, setSubmitted] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState(''), [students, setStudents] = useState(null);
  const locked = !!initial && initial.examiners.some(e => e.entered > 0);
  const errors = useMemo(() => paperErrors(form), [form]);
  const show = k => (touched[k] || submitted) && errors[k];
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const touch = k => () => setTouched(t => ({ ...t, [k]: true }));
  useEffect(() => {
    if (!form.programcode.trim() || !form.semester.trim()) { setStudents(null); return undefined; }
    const timer = setTimeout(() => api(PAGE, '/paper/students', { programcode: form.programcode.trim(), semester: form.semester.trim() }).then(setStudents).catch(() => setStudents(null)), 450);
    return () => clearTimeout(timer);
  }, [form.programcode, form.semester]);
  const shown = Object.fromEntries(['program', 'programcode', 'course', 'coursecode'].map(k => [k, show(k) || '']));
  const text = (k, label, extra = {}) => <TextField fullWidth size="small" label={label} value={form[k]} sx={inputSx} onChange={e => set(k, e.target.value)} onBlur={touch(k)} error={!!show(k)} helperText={show(k) || extra.help || ' '} {...extra.props} />;
  const free = (k, label, list, extra = {}) => <Autocomplete freeSolo options={list} value={form[k]} onInputChange={(_, v) => set(k, v)} disabled={extra.disabled} renderInput={p => <TextField {...p} size="small" label={label} sx={inputSx} onBlur={touch(k)} error={!!show(k)} helperText={show(k) || extra.help || ' '} />} />;
  const staffBy = useMemo(() => new Map(options.staff.map(s => [s.email.toLowerCase(), s])), [options.staff]);
  const examiner = slot => <Autocomplete options={options.staff} value={staffBy.get(String(form[`examiner${slot}`]).toLowerCase()) || null} getOptionLabel={o => `${o.name} — ${o.email}`} isOptionEqualToValue={(a, b) => a.email === b.email}
    disabled={locked && initial.examiners.find(e => e.slot === slot)?.entered > 0}
    onChange={(_, v) => { set(`examiner${slot}`, v?.email || ''); setTouched(t => ({ ...t, [`examiner${slot}`]: true })); }}
    renderOption={(p, o) => <li {...p} key={o.email}><Stack direction="row" gap={1.25} alignItems="center"><Avatar sx={{ width: 28, height: 28, fontSize: 12, bgcolor: alpha(theme.main, 0.14), color: theme.main }}>{initials(o.name)}</Avatar><Box><Typography sx={{ fontSize: 14, fontWeight: 600 }}>{o.name}</Typography><Typography variant="caption" color="text.secondary">{o.email}{o.role ? ` · ${o.role}` : ''}</Typography></Box></Stack></li>}
    renderInput={p => <TextField {...p} size="small" label={`Examiner ${slot}${slot === 1 ? ' *' : slot === 3 ? ' (third evaluation, optional)' : ''}`} sx={inputSx} error={!!show(`examiner${slot}`)} helperText={show(`examiner${slot}`) || ' '} />} />;
  const save = async () => {
    setSubmitted(true); setError('');
    if (Object.keys(errors).length) return;
    setBusy(true);
    try {
      const res = await api(PAGE, '/paper/save', { id: initial?._id, revision: initial?.revision, data: { ...form, passpercent: Number(form.passpercent || 50), pattern: form.pattern.map(s => ({ title: s.title, count: Number(s.count), marks: Number(s.marks) })) } });
      onSaved(res.warning || (initial ? 'Course and examiners updated' : 'Course and examiners assigned. Send the allotment letters to the examiners.'), res.warning ? 'warning' : 'success', String(res.paper?._id || ''));
    } catch (err) { setError(errorText(err)); setBusy(false); }
  };
  const count = Object.keys(errors).length;
  return <Modal title={initial ? 'Edit course and examiners' : 'Assign course and examiners'} subtitle={`${exam.title} · ${exam.month} ${exam.year}`} onClose={onClose} maxWidth="md" actions={<>
    {submitted && count > 0 && <Pill label={`Fix ${count} field${count > 1 ? 's' : ''} to save`} color={colors.red} sx={{ mr: 'auto' }} />}
    <Cancel onClick={onClose} /><Button variant="contained" sx={solidSx} disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save'}</Button></>}>
    {error && <Alert severity="error" sx={{ mb: 2, borderRadius: '12px' }}>{error}</Alert>}
    <Typography sx={{ fontWeight: 800, mb: 1.5 }}>Course</Typography>
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' }, columnGap: 2 }}>
      {free('academicyear', 'Academic year *', options.academicyears, { help: 'For example 2025-26' })}
      <ProgramPicker programs={options.programs} program={form.program} programcode={form.programcode} disabled={locked} onChange={v => setForm(f => ({ ...f, ...v }))} onBlur={touch} errors={shown} />
      {free('semester', 'Semester *', options.semesters, { disabled: locked })}
      <CoursePicker courses={options.courses} programcode={form.programcode} semester={form.semester} course={form.course} coursecode={form.coursecode} onChange={v => setForm(f => ({ ...f, ...v }))} onBlur={touch} errors={shown} />
      {text('startdate', 'Marks entry from *', { props: { type: 'date', InputLabelProps: { shrink: true } } })}
      {text('enddate', 'Marks entry until *', { props: { type: 'date', InputLabelProps: { shrink: true } } })}
      {text('passpercent', 'Pass percentage', { props: { InputProps: { endAdornment: <InputAdornment position="end">%</InputAdornment> } } })}
    </Box>
    {students && <Alert icon={<GroupsOutlined />} severity={students.count ? 'success' : 'warning'} sx={{ mb: 2, borderRadius: '12px' }}>
      {students.count ? `${students.count} students with role Student will be loaded for marks entry (for example ${students.sample.map(s => s.regno || s.name).join(', ')}).` : 'No students with role Student match this program code and semester yet.'}
    </Alert>}
    <Divider sx={{ my: 1.5 }} />
    <Typography sx={{ fontWeight: 800, mb: 1.5 }}>Examiners</Typography>
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' }, columnGap: 2 }}>{examiner(1)}{examiner(2)}{examiner(3)}</Box>
    <PatternEditor pattern={form.pattern} onChange={p => set('pattern', p)} errors={errors} show={show} locked={locked} defaults={options.defaultPattern} />
  </Modal>;
}

// ---------- Allotment letters ----------
export function LetterDialog({ paper, onClose, onSent }) {
  const slots = paper.examiners.map(e => e.slot);
  const [slot, setSlot] = useState(slots[0]), [letter, setLetter] = useState(null), [error, setError] = useState(''), [cc, setCc] = useState(''), [busy, setBusy] = useState(false), [sent, setSent] = useState({});
  useEffect(() => { let live = true; setLetter(null); setError(''); api(PAGE, `/paper/${paper._id}/letter/${slot}`).then(l => live && setLetter(l)).catch(err => live && setError(errorText(err))); return () => { live = false; }; }, [paper._id, slot]);
  const ccError = cc.trim() && cc.split(/[,;\s]+/).filter(Boolean).some(x => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x)) ? 'Enter valid email addresses separated by commas' : '';
  const sentAt = sent[slot] || letter?.sentAt;
  const send = async () => {
    if (ccError) return;
    setBusy(true); setError('');
    try { const r = await api(PAGE, `/paper/${paper._id}/letter/${slot}/send`, { cc }); setSent(x => ({ ...x, [slot]: r.sentAt })); onSent?.(); }
    catch (err) { setError(errorText(err)); }
    setBusy(false);
  };
  const doc = letter ? wrap(letter.subject, `<div style="padding:6px 4px">${letter.html}</div>`) : '';
  return <Modal title="Allotment letters" subtitle={`${paper.course} (${paper.coursecode})`} maxWidth="md" onClose={onClose} actions={<>
    <Button sx={ghostSx} startIcon={<PrintOutlined />} disabled={!letter} onClick={() => printHtml(doc)}>Print</Button>
    <Button sx={ghostSx} startIcon={<PictureAsPdfOutlined />} disabled={!letter} onClick={() => downloadPdf(doc, `${letter.ref.replace(/\//g, '-')}.pdf`)}>Download PDF</Button>
    <Box sx={{ flex: 1 }} />
    <Button variant="contained" sx={solidSx} startIcon={<SendOutlined />} disabled={!letter || busy || !!ccError} onClick={send}>{busy ? 'Sending…' : sentAt ? 'Send again' : 'Send by email'}</Button></>}>
    <Stack direction="row" gap={1} sx={{ mb: 2 }} flexWrap="wrap">{paper.examiners.map(e => { const done = sent[e.slot] || e.letterSentAt; return <Chip key={e.slot} onClick={() => setSlot(e.slot)} icon={done ? <MarkEmailReadOutlined /> : <MailOutline />} label={`Examiner ${e.slot}: ${e.name}`}
      sx={{ fontWeight: 700, borderRadius: '10px', ...(slot === e.slot ? { bgcolor: theme.main, color: '#fff', '& .MuiChip-icon': { color: '#fff' }, '&:hover': { bgcolor: theme.dark } } : { bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider', '& .MuiChip-icon': { color: done ? colors.green : '#94a3b8' } }) }} />; })}</Stack>
    {error && <Alert severity="error" sx={{ mb: 2, borderRadius: '12px' }}>{error}</Alert>}
    {sentAt && <Alert icon={<MarkEmailReadOutlined />} severity="success" sx={{ mb: 2, borderRadius: '12px' }}>Letter emailed to {letter?.to} on {new Date(sentAt).toLocaleString('en-IN')}.</Alert>}
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2, mb: 1 }}>
      <TextField size="small" label="To" value={letter?.to || ''} sx={inputSx} InputProps={{ readOnly: true }} helperText="The examiner's login email" />
      <TextField size="small" label="CC (optional)" value={cc} onChange={e => setCc(e.target.value)} sx={inputSx} error={!!ccError} helperText={ccError || 'For example the principal or exam section'} />
    </Box>
    <Box sx={{ p: { xs: 2, sm: 3 }, borderRadius: '14px', border: '1px solid', borderColor: 'divider', bgcolor: '#fff', maxHeight: '52vh', overflow: 'auto', boxShadow: 'inset 0 1px 3px rgba(15,23,42,.05)' }}>
      {letter ? <div data-testid="letter-preview" dangerouslySetInnerHTML={{ __html: letter.html }} /> : !error && <Skeleton variant="rounded" height={360} />}
    </Box>
  </Modal>;
}

function Confirm({ title, text, onClose, onConfirm, label = 'Delete' }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  return <Modal title={title} subtitle="Please confirm" onClose={onClose} actions={<><Cancel onClick={onClose} /><Button variant="contained" color="error" disabled={busy} sx={{ ...solidSx, bgcolor: colors.red, '&:hover': { bgcolor: '#b91c1c' } }} onClick={async () => { setBusy(true); setError(''); try { await onConfirm(); } catch (err) { setError(errorText(err)); setBusy(false); } }}>{busy ? 'Working…' : label}</Button></>}>
    {error && <Alert severity="error" sx={{ mb: 2, borderRadius: '12px' }}>{error}</Alert>}
    <Typography>{text}</Typography>
  </Modal>;
}

// ---------- Cards ----------
const ExamCard = memo(function ExamCard({ exam, papers, now, onOpen, onEdit, onDelete, onAssign }) {
  const color = groupColor[exam.group] || theme.main;
  const [status, statusColor] = examStatus(exam, now);
  const sheets = papers.flatMap(p => p.examiners), done = sheets.filter(e => e.submitted).length;
  const final = papers.filter(p => p.status === 'Finalised').length;
  return <Box sx={{ ...card(color), display: 'flex', flexDirection: 'column' }}>
    <CardActionArea aria-label={`Open ${exam.title}`} onClick={() => onOpen(exam._id)} sx={{ p: 2.5, flex: 1, alignItems: 'stretch' }}>
      <Stack direction="row" gap={1} sx={{ mb: 1.25 }}><Pill label={exam.group} color={color} /><Pill label={status} color={statusColor} /></Stack>
      <Typography sx={{ fontWeight: 800, fontSize: 18, lineHeight: 1.3 }}>{exam.title}</Typography>
      <Typography color="text.secondary" sx={{ fontSize: 14, mb: 2 }}>{exam.month} {exam.year} · {fmtDate(exam.startdate)} – {fmtDate(exam.enddate)}</Typography>
      <Stack direction="row" gap={1.25} sx={{ mb: 2 }}>
        {[['Courses', papers.length], ['Sheets submitted', `${done}/${sheets.length}`], ['Finalised', `${final}/${papers.length}`]].map(([l, v]) => <Box key={l} sx={{ flex: 1, p: 1.25, borderRadius: '12px', bgcolor: alpha(color, 0.07) }}>
          <Typography sx={{ fontWeight: 800, fontSize: 18, color }}>{v}</Typography><Typography variant="caption" color="text.secondary" component="div" noWrap>{l}</Typography></Box>)}
      </Stack>
      <LinearProgress variant="determinate" value={sheets.length ? (done / sheets.length) * 100 : 0} sx={{ height: 7, borderRadius: 9, bgcolor: alpha(color, 0.12), '& .MuiLinearProgress-bar': { bgcolor: color, borderRadius: 9 } }} />
      <Stack direction="row" gap={2} sx={{ mt: 1.75, color: 'text.secondary', fontSize: 13 }} flexWrap="wrap">
        <span>Form filling till <b>{fmtDate(exam.formfillingdate)}</b></span><span>Fine {rupees(exam.fineperday)}/day</span><span>Late fine {rupees(exam.latefineperday)}/day</span>
      </Stack>
    </CardActionArea>
    <Stack direction="row" alignItems="center" sx={{ px: 2, py: 1.25, borderTop: '1px solid', borderColor: 'divider' }}>
      <Tooltip title="Edit exam"><IconButton aria-label={`Edit ${exam.title}`} size="small" onClick={() => onEdit(exam)}><EditOutlined fontSize="small" /></IconButton></Tooltip>
      <Tooltip title={papers.length ? 'Delete its courses first' : 'Delete exam'}><span><IconButton aria-label={`Delete ${exam.title}`} size="small" disabled={papers.length > 0} onClick={() => onDelete(exam)}><DeleteOutline fontSize="small" /></IconButton></span></Tooltip>
      <Box sx={{ flex: 1 }} />
      <Button size="small" startIcon={<AssignmentIndOutlined />} sx={ghostSx} onClick={() => onAssign(exam)}>Assign course</Button>
    </Stack>
  </Box>;
});

export const PaperCard = memo(function PaperCard({ paper, onEdit, onDelete, onLetters }) {
  const finalised = paper.status === 'Finalised';
  const anyMarks = paper.examiners.some(e => e.entered > 0);
  return <Box sx={{ ...card(finalised ? colors.violet : theme.main, false), p: 2.5 }}>
    <Stack direction="row" gap={1} alignItems="flex-start">
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Stack direction="row" gap={1} sx={{ mb: 1 }} flexWrap="wrap"><Pill label={paper.coursecode} color={theme.main} /><Pill label={`${paper.programcode} · Sem ${paper.semester}`} color={colors.blue} /><Pill label={paper.academicyear} color={colors.slate} />{finalised && <Pill icon={<LockOutlined />} label="Finalised" color={colors.violet} />}</Stack>
        <Typography sx={{ fontWeight: 800, fontSize: 17 }}>{paper.course}</Typography>
        <Typography color="text.secondary" sx={{ fontSize: 13 }}>{paper.students} students · {patternText(paper.pattern)} = {paper.totalmarks} marks · Entry {fmtDate(paper.startdate)} – {fmtDate(paper.enddate)}</Typography>
      </Box>
      {onLetters && <Button size="small" sx={ghostSx} startIcon={<MailOutline />} onClick={() => onLetters(paper)}>Allotment letters</Button>}
      {onEdit && <Tooltip title="Edit"><span><IconButton aria-label={`Edit ${paper.coursecode}`} size="small" disabled={finalised} onClick={() => onEdit(paper)}><EditOutlined fontSize="small" /></IconButton></span></Tooltip>}
      {onDelete && <Tooltip title={anyMarks ? 'Marks entered; cannot delete' : 'Delete'}><span><IconButton aria-label={`Delete ${paper.coursecode}`} size="small" disabled={anyMarks} onClick={() => onDelete(paper)}><DeleteOutline fontSize="small" /></IconButton></span></Tooltip>}
    </Stack>
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' }, gap: 1.25, mt: 2 }}>
      {[1, 2, 3].map(slot => { const e = paper.examiners.find(x => x.slot === slot); const pct = e && paper.students ? (e.entered / paper.students) * 100 : 0;
        return <Box key={slot} sx={{ p: 1.5, borderRadius: '12px', bgcolor: e ? alpha(theme.main, 0.05) : '#f8fafc', border: '1px solid', borderColor: e ? alpha(theme.main, 0.15) : '#eef2f7' }}>
          <Stack direction="row" gap={1} alignItems="center">
            <Avatar sx={{ width: 30, height: 30, fontSize: 12, fontWeight: 800, bgcolor: e ? alpha(theme.main, 0.15) : '#e2e8f0', color: e ? theme.main : '#94a3b8' }}>{e ? initials(e.name) : slot}</Avatar>
            <Box sx={{ minWidth: 0, flex: 1 }}><Typography variant="caption" color="text.secondary" component="div">Examiner {slot}</Typography><Typography sx={{ fontSize: 13.5, fontWeight: 700 }} noWrap>{e ? e.name : 'Not assigned'}</Typography></Box>
            {e?.letterSentAt && <Tooltip title={`Allotment letter emailed ${new Date(e.letterSentAt).toLocaleDateString('en-IN')}`}><MarkEmailReadOutlined sx={{ color: colors.blue }} fontSize="small" /></Tooltip>}
            {e?.submitted && <Tooltip title="Submitted"><CheckCircle sx={{ color: colors.green }} fontSize="small" /></Tooltip>}
          </Stack>
          {e && <><LinearProgress variant="determinate" value={pct} sx={{ mt: 1.25, height: 5, borderRadius: 9, bgcolor: alpha(theme.main, 0.1), '& .MuiLinearProgress-bar': { bgcolor: e.submitted ? colors.green : theme.main } }} /><Typography variant="caption" color="text.secondary">{e.entered}/{paper.students} entered{e.submitted ? ' · submitted' : ''}</Typography></>}
        </Box>; })}
    </Box>
  </Box>;
});

export function useOverview(page, client = api) {
  const [data, setData] = useState(null), [error, setError] = useState('');
  const load = useCallback(() => { setError(''); return client(page, '/overview').then(setData).catch(err => setError(errorText(err))); }, [page, client]);
  useEffect(() => { load(); }, [load]);
  return { data, error, load };
}

export default function ExamAyurvedaDashboard() {
  const [params, setParams] = useSearchParams();
  const examId = params.get('exam');
  const { data, error, load } = useOverview(PAGE);
  const [options, setOptions] = useState(null), [dialog, setDialog] = useState(null), [notice, setNotice] = useState(null), [filter, setFilter] = useState('All'), [search, setSearch] = useState('');
  useEffect(() => { api(PAGE, '/options').then(setOptions).catch(err => setNotice({ severity: 'error', text: errorText(err) })); }, []);
  const now = data?.today || today();
  const byExam = useMemo(() => { const m = new Map(); (data?.papers || []).forEach(p => m.set(p.examid, [...(m.get(p.examid) || []), p])); return m; }, [data]);
  const exam = examId ? data?.exams.find(e => e._id === examId) : null;
  const done = (text, severity = 'success', paperId) => { setDialog(paperId ? { kind: 'letters', paperId } : null); setNotice({ severity, text }); load(); };
  const open = useCallback(id => setParams({ exam: id }), [setParams]);
  const editExam = useCallback(e => setDialog({ kind: 'exam', initial: e }), []);
  const deleteExam = useCallback(e => setDialog({ kind: 'deleteExam', exam: e }), []);
  const assign = useCallback(e => setDialog({ kind: 'paper', exam: e }), []);
  const tiles = useMemo(() => {
    const papers = data?.papers || [], sheets = papers.flatMap(p => p.examiners);
    return [
      { label: 'Exams', value: data?.exams.length ?? '—', icon: EventOutlined, color: colors.blue },
      { label: 'Courses assigned', value: papers.length, icon: MenuBookOutlined, color: colors.green },
      { label: 'Examiner sheets submitted', value: `${sheets.filter(e => e.submitted).length}/${sheets.length}`, icon: FactCheckOutlined, color: colors.amber },
      { label: 'Courses finalised', value: papers.filter(p => p.status === 'Finalised').length, icon: LockOutlined, color: colors.violet }
    ];
  }, [data]);
  const exams = useMemo(() => (data?.exams || []).filter(e => (filter === 'All' || e.group === filter) && (!search.trim() || `${e.title} ${e.month} ${e.year}`.toLowerCase().includes(search.trim().toLowerCase()))), [data, filter, search]);

  const dialogs = <>
    {dialog?.kind === 'letters' && (data?.papers || []).some(p => p._id === dialog.paperId) && <LetterDialog paper={data.papers.find(p => p._id === dialog.paperId)} onClose={() => setDialog(null)} onSent={load} />}
    {dialog?.kind === 'exam' && <ExamDialog initial={dialog.initial} university={data?.exams.find(e => e.university)?.university} onClose={() => setDialog(null)} onSaved={done} />}
    {dialog?.kind === 'paper' && options && <PaperDialog exam={dialog.exam} initial={dialog.initial} options={options} onClose={() => setDialog(null)} onSaved={done} />}
    {dialog?.kind === 'deleteExam' && <Confirm title="Delete exam" text={`Delete ${dialog.exam.title} (${dialog.exam.month} ${dialog.exam.year})? This cannot be undone.`} onClose={() => setDialog(null)} onConfirm={async () => { await api(PAGE, '/exam/delete', { id: dialog.exam._id }); done('Exam deleted'); }} />}
    {dialog?.kind === 'deletePaper' && <Confirm title="Delete course" text={`Remove ${dialog.paper.course} (${dialog.paper.coursecode}) and its examiners from this exam?`} onClose={() => setDialog(null)} onConfirm={async () => { await api(PAGE, '/paper/delete', { id: dialog.paper._id }); done('Course removed'); }} />}
  </>;
  const banner = <>{error && <Alert severity="error" sx={{ mb: 2, borderRadius: '12px' }} action={<Button onClick={load}>Retry</Button>}>{error}</Alert>}{notice && <Alert severity={notice.severity} onClose={() => setNotice(null)} sx={{ mb: 2, borderRadius: '12px' }}>{notice.text}</Alert>}</>;

  if (examId) {
    const papers = byExam.get(examId) || [];
    return <Box>
      <Crumbs items={[{ label: 'Exams', onClick: () => setParams({}) }, { label: exam?.title || 'Exam' }]} />
      <Hero compact icon={SpaOutlined} eyebrow={exam ? `${exam.group} · ${exam.month} ${exam.year}` : 'Exam'} title={exam?.title || 'Loading…'} subtitle={exam ? `${fmtDate(exam.startdate)} – ${fmtDate(exam.enddate)} · form filling till ${fmtDate(exam.formfillingdate)}` : ''}
        action={exam && <Stack direction="row" gap={1}><Button sx={{ ...heroButtonSx, bgcolor: 'rgba(255,255,255,.16)', color: '#fff', boxShadow: 'none', '&:hover': { bgcolor: 'rgba(255,255,255,.26)' } }} startIcon={<EditOutlined />} onClick={() => editExam(exam)}>Edit exam</Button><Button sx={heroButtonSx} startIcon={<Add />} disabled={!options} onClick={() => assign(exam)}>Assign course</Button></Stack>} />
      {banner}
      {!data ? <Skeleton variant="rounded" height={200} sx={{ borderRadius: '16px' }} /> : !exam ? <Empty title="Exam not found" text="It may have been deleted." action={<Button sx={ghostSx} onClick={() => setParams({})}>Back to exams</Button>} />
        : papers.length ? <Stack gap={2}>{papers.map(p => <PaperCard key={p._id} paper={p} onLetters={paper => setDialog({ kind: 'letters', paperId: paper._id })} onEdit={paper => setDialog({ kind: 'paper', exam, initial: paper })} onDelete={paper => setDialog({ kind: 'deletePaper', paper })} />)}</Stack>
          : <Empty icon={AssignmentIndOutlined} title="No courses yet" text="Assign each course of this exam with its academic year, program, semester, marks-entry dates and examiners 1, 2 and 3." action={<Button variant="contained" sx={solidSx} startIcon={<Add />} disabled={!options} onClick={() => assign(exam)}>Assign course</Button>} />}
      {dialogs}
    </Box>;
  }
  return <Box>
    <Hero icon={SpaOutlined} title="Exams and examiners" subtitle="Create exams, assign courses to examiners and watch marks entry progress." action={<Button sx={heroButtonSx} startIcon={<Add />} onClick={() => setDialog({ kind: 'exam' })}>New exam</Button>} />
    {banner}
    <Tiles tiles={tiles} />
    <Stack direction={{ xs: 'column', sm: 'row' }} gap={1.5} alignItems={{ sm: 'center' }} sx={{ mb: 2.5 }}>
      <Stack direction="row" gap={1}>{['All', 'External', 'Internal', 'Repeater'].map(g => <Chip key={g} label={g} onClick={() => setFilter(g)} sx={{ fontWeight: 700, borderRadius: '10px', ...(filter === g ? { bgcolor: groupColor[g] || theme.main, color: '#fff', '&:hover': { bgcolor: groupColor[g] || theme.main } } : { bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider' }) }} />)}</Stack>
      <Box sx={{ flex: 1 }} />
      <TextField size="small" placeholder="Search exams" value={search} onChange={e => setSearch(e.target.value)} sx={{ ...inputSx, width: { sm: 260 } }} InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment> }} />
      <Tooltip title="Refresh"><IconButton aria-label="Refresh" onClick={load}><Refresh /></IconButton></Tooltip>
    </Stack>
    {!data ? <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr', lg: '1fr 1fr 1fr' }, gap: 2.5 }}>{[0, 1, 2].map(i => <Skeleton key={i} variant="rounded" height={280} sx={{ borderRadius: '16px' }} />)}</Box>
      : exams.length ? <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr', lg: '1fr 1fr 1fr' }, gap: 2.5 }}>{exams.map(e => <ExamCard key={e._id} exam={e} papers={byExam.get(e._id) || []} now={now} onOpen={open} onEdit={editExam} onDelete={deleteExam} onAssign={assign} />)}</Box>
        : <Empty icon={EventOutlined} title={data.exams.length ? 'No exams match' : 'Create your first exam'} text={data.exams.length ? 'Try another group or search.' : 'Start with the exam title, group, month, dates and fines. Then assign courses and examiners.'} action={!data.exams.length && <Button variant="contained" sx={solidSx} startIcon={<Add />} onClick={() => setDialog({ kind: 'exam' })}>New exam</Button>} />}
    {dialogs}
  </Box>;
}
