import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Alert, Autocomplete, Box, Button, Checkbox, Chip, IconButton, LinearProgress, Skeleton, Stack, TextField, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { ConfirmationNumberOutlined, EventNoteOutlined, EventSeatOutlined, NoPhotographyOutlined, PictureAsPdfOutlined, PrintOutlined, TuneOutlined, VisibilityOutlined } from '@mui/icons-material';
import { Cancel, card, colors, Empty, errorText, fmtDate, ghostSx, Hero, heroButtonSx, inputSx, Modal, Pill, safeName, solidSx, theme, Tiles } from './AyurvedaExamUi';
import { printHtml } from './AyurvedaExamPrint';
import { papi, StudentAvatar, useExamChoice, validYear } from './PreExamAyurvedaUi';
import { photoWarning } from './PreExamAyurvedaStudents';
import { hallTicketsHtml, hallTicketsPdf, specialityLine, standardLine, ticketKey } from './PreExamAyurvedaHallTicket';

const SHOW = 60, round = { mb: 2, borderRadius: '12px' };
const label = e => `${e.examname} · ${e.programcode} Sem ${e.semester}`;

export function ticketErrors(s) {
  const out = {}, list = s.instructions.split('\n').map(x => x.trim()).filter(Boolean);
  if (s.name.trim().length < 3) out.name = 'At least 3 characters';
  if (!s.address.trim()) out.address = 'Address is required';
  if (!s.faculty.trim()) out.faculty = 'Faculty is required';
  if (s.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.email.trim())) out.email = 'Email is not valid';
  if (s.website.trim() && !/^(https?:\/\/)?[^\s/.]+(\.[^\s/.]+)+(\/\S*)?$/i.test(s.website.trim())) out.website = 'Must look like www.example.edu.in';
  if (!list.length) out.instructions = 'Enter at least one instruction';
  else if (list.length > 10) out.instructions = 'At most 10 instructions fit on the hall ticket';
  else if (list.some(x => x.length > 300)) out.instructions = 'Each instruction can have at most 300 characters';
  else if (new Set(list.map(x => x.toLowerCase())).size !== list.length) out.instructions = 'The same instruction is entered twice';
  return out;
}
function DetailsDialog({ settings, sets, onClose, onSaved }) {
  const [form, setForm] = useState(() => ({ name: settings.name, address: settings.address, email: settings.email, website: settings.website, faculty: settings.faculty, instructions: settings.instructions.join('\n') }));
  const [lines, setLines] = useState(() => sets.map(({ exam }) => ({ id: exam._id, exam, speciality: exam.ticketspeciality || '', standard: exam.ticketstandard || '' })));
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const errors = ticketErrors(form);
  const field = (k, name, max, help, more) => <TextField size="small" label={name} value={form[k]} onChange={e => setForm(x => ({ ...x, [k]: e.target.value }))} error={!!errors[k]} helperText={errors[k] || help || ' '} inputProps={{ maxLength: max }} sx={inputSx} {...more} />;
  const setLine = (i, k, v) => setLines(l => l.map((x, n) => (n === i ? { ...x, [k]: v } : x)));
  const save = async () => {
    setBusy(true); setError('');
    try { await papi('hall-ticket', '/halltickets/settings', { revision: settings.revision, settings: { ...form, instructions: form.instructions.split('\n').map(x => x.trim()).filter(Boolean) }, exams: lines.map(({ id, speciality, standard }) => ({ id, speciality, standard })) }); onSaved(); }
    catch (err) { setError(errorText(err)); setBusy(false); }
  };
  return <Modal title="Hall ticket details" subtitle="Printed on every ticket" maxWidth="md" onClose={onClose} actions={<><Cancel onClick={onClose} /><Button variant="contained" sx={solidSx} disabled={busy || !!Object.keys(errors).length} onClick={save}>{busy ? 'Saving…' : 'Save details'}</Button></>}>
    {error && <Alert severity="error" sx={round}>{error}</Alert>}
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.5 }}>
      {field('name', 'University name *', 150)}{field('faculty', 'Faculty of *', 80, 'For example Ayurveda - college name, city')}
      <Box sx={{ gridColumn: '1 / -1', display: 'grid' }}>{field('address', 'Address and phone *', 250)}</Box>
      {field('email', 'Email', 120)}{field('website', 'Website', 120)}
      <Box sx={{ gridColumn: '1 / -1', display: 'grid' }}>{field('instructions', 'Instructions *', 3100, 'One instruction per line. Numbers are added when printing.', { multiline: true, minRows: 6, maxRows: 12 })}</Box>
    </Box>
    <Typography sx={{ fontWeight: 800, mt: 1 }}>Lines for each selected exam</Typography>
    <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>Leave a box blank to print the text shown in grey.</Typography>
    <Stack gap={1.5}>{lines.map((l, i) => <Box key={l.id} sx={{ p: 2, borderRadius: '14px', border: '1px solid', borderColor: 'divider' }}>
      <Typography sx={{ fontWeight: 700, fontSize: 14, mb: 1.5 }}>{label(l.exam)}</Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1.6fr' }, gap: 1.5 }}>
        <TextField size="small" label="Speciality" value={l.speciality} onChange={e => setLine(i, 'speciality', e.target.value)} placeholder={specialityLine({ ...l.exam, ticketspeciality: '' })} InputLabelProps={{ shrink: true }} inputProps={{ maxLength: 120, 'aria-label': `Speciality of ${l.exam.examname}` }} sx={inputSx} />
        <TextField size="small" label="Year/Semester of Std." value={l.standard} onChange={e => setLine(i, 'standard', e.target.value)} placeholder={standardLine({ ...l.exam, ticketstandard: '' })} InputLabelProps={{ shrink: true }} inputProps={{ maxLength: 160, 'aria-label': `Year or semester of ${l.exam.examname}` }} sx={inputSx} />
      </Box></Box>)}</Stack>
  </Modal>;
}

const StudentCard = memo(function StudentCard({ exam, student: s, on, onToggle, onPreview }) {
  return <Stack direction="row" alignItems="center" sx={{ ...card(on ? theme.main : colors.slate), borderColor: on ? theme.main : 'divider', boxShadow: on ? `0 0 0 2px ${alpha(theme.main, 0.35)}` : undefined }}>
    <Stack component="button" type="button" aria-pressed={on} direction="row" gap={1.5} alignItems="center" onClick={() => onToggle([ticketKey(exam, s)], !on)} sx={{ flex: 1, minWidth: 0, p: 1.75, textAlign: 'left', font: 'inherit', color: 'text.primary', cursor: 'pointer', border: 0, bgcolor: 'transparent' }}>
      <StudentAvatar student={s} size={48} />
      <Box sx={{ flex: 1, minWidth: 0 }}><Typography sx={{ fontWeight: 800, color: theme.main }}>{s.seatno}</Typography><Typography noWrap sx={{ fontWeight: 600, fontSize: 14 }}>{s.name}</Typography><Typography variant="caption" color="text.secondary">{s.regno}{s.photo ? '' : ' · No photo'}</Typography></Box>
      {s.category === 'Remedial' && <Pill label="Remedial" color={colors.red} />}
    </Stack>
    <Tooltip title="Preview hall ticket"><IconButton aria-label={`Preview ${s.seatno}`} onClick={() => onPreview(exam, s)} sx={{ mr: 1 }}><VisibilityOutlined fontSize="small" /></IconButton></Tooltip>
  </Stack>;
});
const ExamGroup = memo(function ExamGroup({ set, q, sel, onToggle, onPreview }) {
  const [all, setAll] = useState(false), { exam, roll } = set, t = q.trim().toLowerCase();
  const found = useMemo(() => roll.filter(s => !t || `${s.seatno} ${s.regno} ${s.name}`.toLowerCase().includes(t)), [roll, t]);
  const keys = roll.map(s => ticketKey(exam, s)), picked = keys.filter(k => sel.has(k)).length;
  if (t && !found.length) return null;
  return <Box component="section" aria-label={exam.examname} sx={{ mb: 3 }}>
    <Stack direction="row" alignItems="center" gap={1} flexWrap="wrap" sx={{ mb: 1.25 }}>
      <Checkbox disabled={!roll.length} checked={!!roll.length && picked === roll.length} indeterminate={picked > 0 && picked < roll.length} onChange={() => onToggle(keys, picked !== roll.length)} inputProps={{ 'aria-label': `Select all of ${exam.examname}` }} sx={{ p: 0.5, color: theme.main, '&.Mui-checked, &.MuiCheckbox-indeterminate': { color: theme.main } }} />
      <Box sx={{ flex: 1, minWidth: 200 }}><Typography sx={{ fontWeight: 800 }}>{exam.examname}</Typography><Typography variant="caption" color="text.secondary">{specialityLine(exam)} · Semester {exam.semester} · {fmtDate(exam.startdate)} – {fmtDate(exam.enddate)}</Typography></Box>
      <Pill label={`${roll.length} ticket${roll.length === 1 ? '' : 's'}`} color={theme.main} />{set.noSeat > 0 && <Pill label={`${set.noSeat} without seat no.`} color={colors.amber} />}{!set.schedule.length && <Pill label="No schedule" color={colors.red} />}
    </Stack>
    {!roll.length ? <Alert severity="info" sx={{ borderRadius: '12px' }}>{set.noSeat ? 'Generate seat numbers for this exam on Seat numbers first.' : 'No approved students. Approve them on Confirm students for exam, then generate seat numbers.'}</Alert>
      : <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(3, 1fr)' }, gap: 1.5 }}>{(all ? found : found.slice(0, SHOW)).map(s => <StudentCard key={s.studentid} exam={exam} student={s} on={sel.has(ticketKey(exam, s))} onToggle={onToggle} onPreview={onPreview} />)}</Box>}
    {!all && found.length > SHOW && <Button size="small" sx={{ ...ghostSx, mt: 1.5 }} onClick={() => setAll(true)}>Show all {found.length}</Button>}
  </Box>;
});

export function PreExamHallTicketPage() {
  const choice = useExamChoice('hall-ticket'), { ay, exams, options, setAy } = choice, [params, setParams] = useSearchParams(), picked = params.get('exam') || '';
  const [data, setData] = useState(null), [error, setError] = useState(''), [tick, setTick] = useState(0), [q, setQ] = useState(''), [sel, setSel] = useState(() => new Set());
  const [progress, setProgress] = useState(null), [notice, setNotice] = useState(null), [details, setDetails] = useState(false), [view, setView] = useState(null);
  const chosen = useMemo(() => { const ids = picked.split(',').filter(Boolean); return (exams || []).filter(e => ids.includes(e._id)); }, [exams, picked]);
  const idList = chosen.map(e => e._id).join(',');
  const choose = list => setParams(list.length ? { ay, exam: list.map(e => e._id).join(',') } : { ay });
  useEffect(() => { setSel(new Set()); setNotice(null); }, [idList]);
  useEffect(() => {
    setError(''); if (!idList) { setData(null); return undefined; }
    let live = true; setData(null);
    papi('hall-ticket', '/halltickets', { examids: idList.split(',') }).then(d => live && setData(d)).catch(err => live && setError(errorText(err)));
    return () => { live = false; };
  }, [idList, tick]);
  const sets = useMemo(() => data?.sets || [], [data]), total = sets.reduce((t, s) => t + s.roll.length, 0), noSeat = sets.reduce((t, s) => t + s.noSeat, 0), noPhoto = sets.reduce((t, s) => t + s.roll.filter(r => !r.photo).length, 0), count = sel.size || total;
  const toggle = useCallback((keys, on) => setSel(o => { const n = new Set(o); keys.forEach(k => (on ? n.add(k) : n.delete(k))); return n; }), []);
  const settings = data?.settings;
  const preview = useCallback(async (exam, s) => { const set = sets.find(x => x.exam._id === exam._id); setView({ title: `${s.seatno} · ${s.name}`, html: await hallTicketsHtml({ settings, sets: [{ ...set, students: [s] }] }) }); }, [sets, settings]);
  const chosenSets = () => sets.map(s => ({ ...s, students: sel.size ? s.roll.filter(r => sel.has(ticketKey(s.exam, r))) : s.roll })).filter(s => s.students.length);
  const attempt = async fn => { setNotice(null); setProgress({ done: 0, total: count }); try { await fn(); } catch (err) { setNotice({ severity: 'error', text: errorText(err) }); } finally { setProgress(null); } };
  const print = () => attempt(async () => printHtml(await hallTicketsHtml({ settings, sets: chosenSets() })));
  const download = () => attempt(async () => {
    const list = chosenSets(), r = await hallTicketsPdf({ settings, sets: list, onProgress: (done, all) => setProgress({ done, total: all }) });
    r.pdf.save(`Hall_tickets_${list.length === 1 ? safeName(list[0].exam.examcode) : `${list.length}_exams_${ay}`}.pdf`);
    setNotice(r.missing ? { severity: 'warning', text: photoWarning(r.missing) } : { severity: 'success', text: `${count} hall ticket${count === 1 ? '' : 's'} saved in one PDF.` });
  });
  return <Box>
    <Hero eyebrow="Pre Exam Ayurveda" icon={ConfirmationNumberOutlined} title="Hall tickets" subtitle="Generate hall tickets in the university format for one exam or many exams together, one page per student." action={data && <Button sx={heroButtonSx} startIcon={<TuneOutlined />} onClick={() => setDetails(true)}>Hall ticket details</Button>} />
    {[choice.error, error].filter(Boolean).map(e => <Alert key={e} severity="error" sx={round}>{e}</Alert>)}
    <Box sx={{ ...card(theme.main, false), p: 2.5, mb: 3 }}><Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '0.6fr 2.4fr auto' }, gap: 2, alignItems: 'start' }}>
      <Autocomplete size="small" freeSolo options={options?.academicyears || []} value={ay || null} onChange={(_, v) => setAy(v || '')} onInputChange={(_, v, reason) => { if (reason === 'input' && validYear(v)) setAy(v); if (reason === 'clear') setAy(''); }}
        renderInput={p => <TextField {...p} size="small" label="Academic year *" placeholder="2025-26" sx={inputSx} helperText={ay ? ' ' : 'Choose the academic year first'} />} />
      <Autocomplete multiple disableCloseOnSelect size="small" limitTags={3} options={exams || []} value={chosen} disabled={!ay} loading={!!ay && !exams} onChange={(_, v) => choose(v)} getOptionLabel={label} isOptionEqualToValue={(a, b) => a._id === b._id}
        filterOptions={(list, { inputValue }) => { const t = inputValue.trim().toLowerCase(); return list.filter(e => !t || `${e.examname} ${e.examcode || ''} ${e.program} ${e.programcode} ${e.semester}`.toLowerCase().includes(t)); }}
        noOptionsText={ay ? 'No exams for this academic year. Create one on Create exam.' : 'Choose the academic year first'}
        renderTags={(v, tag) => v.map((e, i) => <Chip {...tag({ index: i })} key={e._id} size="small" label={label(e)} sx={{ fontWeight: 700, borderRadius: '8px', bgcolor: alpha(theme.main, 0.1), color: theme.main }} />)}
        renderOption={(p, e, { selected }) => <li {...p} key={e._id}><Checkbox size="small" checked={selected} tabIndex={-1} sx={{ p: 0.5, mr: 1 }} /><Box sx={{ flex: 1, minWidth: 0 }}><Typography sx={{ fontSize: 14, fontWeight: 700 }}>{e.examname}</Typography><Typography variant="caption" color="text.secondary">{e.program} · Semester {e.semester} · {fmtDate(e.startdate)} – {fmtDate(e.enddate)}</Typography></Box><Pill label={`${e.approved || 0} approved`} color={theme.main} /></li>}
        renderInput={p => <TextField {...p} size="small" label="Exams *" placeholder={chosen.length ? '' : 'Search and tick one or more exams'} helperText="Tick several exams to generate all their hall tickets in one PDF" sx={{ ...inputSx, '& .MuiOutlinedInput-root': { borderRadius: '10px', minHeight: 42, py: '4px !important' }, '& input': { m: 0 } }} />} />
      <Button sx={{ ...ghostSx, height: 42 }} disabled={!exams?.length || chosen.length === exams.length || exams.length > 100} onClick={() => choose(exams)}>Select all exams</Button>
    </Box></Box>
    {notice && <Alert severity={notice.severity} onClose={() => setNotice(null)} sx={round}>{notice.text}</Alert>}
    {!idList ? <Empty icon={ConfirmationNumberOutlined} title="Choose the exams" text="Pick the academic year, then tick one exam, several exams or all of them." />
      : !data ? !error && <Skeleton variant="rounded" height={320} sx={{ borderRadius: '16px' }} /> : <>
        <Tiles tiles={[{ label: 'Exams', value: sets.length, icon: EventNoteOutlined, color: colors.blue }, { label: 'Hall tickets ready', value: total, icon: ConfirmationNumberOutlined, color: theme.main }, { label: 'Without seat number', value: noSeat, icon: EventSeatOutlined, color: colors.amber }, { label: 'Without photo', value: noPhoto, icon: NoPhotographyOutlined, color: colors.pink }]} />
        {!settings.saved && <Alert severity="warning" sx={round} action={<Button size="small" sx={{ fontWeight: 700, textTransform: 'none' }} onClick={() => setDetails(true)}>Fill details</Button>}>Fill in the hall ticket details once: university name, address, email, website and faculty.</Alert>}
        {!settings.logo && <Alert severity="info" sx={round}>There is no logo in Institution details, so the tickets print without one.</Alert>}
        {total > 0 && <Box sx={{ mb: 2.5, p: 1.5, borderRadius: '14px', bgcolor: alpha(theme.main, 0.05), border: '1px solid', borderColor: alpha(theme.main, 0.15) }}>
          <Stack direction="row" gap={1.25} alignItems="center" flexWrap="wrap">
            <Typography sx={{ fontWeight: 700 }}>{sel.size ? `${sel.size} selected` : `All ${total} students`}</Typography>{sel.size > 0 && <Button size="small" sx={ghostSx} onClick={() => setSel(new Set())}>Clear</Button>}<Box sx={{ flex: 1 }} />
            <TextField size="small" placeholder="Search seat no, reg no or name" value={q} onChange={e => setQ(e.target.value)} sx={{ ...inputSx, width: { xs: '100%', md: 240 } }} />
            <Button sx={ghostSx} startIcon={<PrintOutlined />} disabled={!!progress} onClick={print}>Print</Button>
            <Button variant="contained" sx={solidSx} startIcon={<PictureAsPdfOutlined />} disabled={!!progress} onClick={download}>{progress ? 'Generating…' : `Generate ${count} hall ticket${count === 1 ? '' : 's'} (PDF)`}</Button>
          </Stack>
          {progress && <Box sx={{ mt: 1.5 }}><LinearProgress variant="determinate" value={(progress.done / Math.max(progress.total, 1)) * 100} sx={{ height: 6, borderRadius: 3, bgcolor: alpha(theme.main, 0.12), '& .MuiLinearProgress-bar': { bgcolor: theme.main } }} /><Typography variant="caption" color="text.secondary">{progress.done} of {progress.total} hall tickets</Typography></Box>}
        </Box>}
        {sets.map(s => <ExamGroup key={s.exam._id} set={s} q={q} sel={sel} onToggle={toggle} onPreview={preview} />)}
      </>}
    {details && <DetailsDialog settings={settings} sets={sets} onClose={() => setDetails(false)} onSaved={() => { setDetails(false); setTick(t => t + 1); setNotice({ severity: 'success', text: 'Hall ticket details saved.' }); }} />}
    {view && <Modal title="Hall ticket preview" subtitle={view.title} maxWidth="lg" onClose={() => setView(null)} actions={<><Cancel onClick={() => setView(null)} /><Button variant="contained" sx={solidSx} startIcon={<PrintOutlined />} onClick={() => printHtml(view.html)}>Print this ticket</Button></>}>
      <Box sx={{ overflow: 'auto', borderRadius: '12px', border: '1px solid', borderColor: 'divider' }}><Box component="iframe" title="Hall ticket" srcDoc={view.html} sx={{ display: 'block', border: 0, width: '1126px', height: '796px', bgcolor: '#fff' }} /></Box>
    </Modal>}
  </Box>;
}
