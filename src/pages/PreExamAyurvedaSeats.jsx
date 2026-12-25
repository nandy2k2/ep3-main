import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Box, Button, Chip, MenuItem, Skeleton, Stack, TextField, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { EventSeatOutlined, GroupsOutlined, HourglassEmptyOutlined, PictureAsPdfOutlined, PrintOutlined, QrCode2Outlined, RefreshOutlined, WarningAmberOutlined } from '@mui/icons-material';
import { Cancel, card, colors, Empty, errorText, fmtDate, ghostSx, Hero, heroButtonSx, inputSx, Modal, Pill, safeName, solidSx, theme, Tiles } from './AyurvedaExamUi';
import { CourseChooser, ExamChooser, gridSx, papi, StudentAvatar, time12, useExamChoice, useExamData } from './PreExamAyurvedaUi';
import { printHtml } from './AyurvedaExamPrint';
import { barcodesHtml, barcodesPdf, drawLabels, LABEL, labelSvg, PER_SHEET } from './PreExamAyurvedaBarcode';

const EYE = 'Pre Exam Ayurveda';
const find = (list, q) => { const t = q.trim().toLowerCase(); return list.filter(s => !t || `${s.seatno || ''} ${s.regno} ${s.rollno || ''} ${s.name} ${s.code || ''}`.toLowerCase().includes(t)); };
const Search = ({ value, onChange, placeholder = 'Search seat no, reg no or name' }) => <TextField size="small" placeholder={placeholder} value={value} onChange={e => onChange(e.target.value)} sx={{ ...inputSx, width: { xs: '100%', md: 240 } }} />;
const Errors = ({ list }) => list.filter(Boolean).map(e => <Alert key={e} severity="error" sx={{ mb: 2, borderRadius: '12px' }}>{e}</Alert>);

// ---------- Seat numbers ----------
export function seatErrors(f, count) {
  const out = {}, start = Number(f.start), digits = Number(f.digits);
  if (!/^[A-Za-z0-9/-]{0,20}$/.test(f.prefix)) out.prefix = 'Up to 20 letters, numbers, - or /';
  if (!Number.isInteger(start) || start < 1) out.start = 'A whole number from 1';
  if (!Number.isInteger(digits) || digits < 1 || digits > 8) out.digits = 'From 1 to 8';
  if (!out.start && !out.digits && String(start + Math.max(count, 1) - 1).length > digits) out.digits = `Too few digits for ${count} student(s)`;
  return out;
}
function SeatDialog({ exam, suggest, count, regenerate, onClose, onDone }) {
  const [f, setF] = useState({ prefix: suggest.prefix, start: String(regenerate ? 1 : suggest.start), digits: String(suggest.digits) }), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const errors = seatErrors(f, count), field = (k, label, help) => <TextField size="small" label={label} value={f[k]} onChange={e => setF(x => ({ ...x, [k]: e.target.value }))} error={!!errors[k]} helperText={errors[k] || help || ' '} sx={inputSx} />;
  const sample = n => f.prefix + String(Number(f.start) + n).padStart(Number(f.digits), '0');
  const go = async () => {
    setBusy(true); setError('');
    try { const r = await papi('seat-numbers', `/exam/${exam._id}/seats/generate`, { prefix: f.prefix, start: Number(f.start), digits: Number(f.digits), regenerate }); onDone(`${r.generated} seat number(s) generated`); }
    catch (err) { setError(errorText(err)); setBusy(false); }
  };
  return <Modal title={regenerate ? 'Regenerate all seat numbers' : 'Generate seat numbers'} subtitle={exam.examname} onClose={onClose} actions={<><Cancel onClick={onClose} /><Button variant="contained" sx={{ ...solidSx, ...(regenerate ? { bgcolor: colors.red, '&:hover': { bgcolor: '#b91c1c' } } : {}) }} disabled={busy || Object.keys(errors).length > 0} onClick={go}>{busy ? 'Generating…' : `Generate for ${count}`}</Button></>}>
    <Errors list={[error]} />
    {regenerate && <Alert severity="warning" sx={{ mb: 2, borderRadius: '12px' }}>Every seat number of this exam will change. Print hall tickets and barcodes again afterwards.</Alert>}
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1.4fr 1fr 1fr' }, gap: 2 }}>{field('prefix', 'Prefix', 'From the exam code')}{field('start', 'Start number *')}{field('digits', 'Digits *')}</Box>
    {!Object.keys(errors).length && <Box sx={{ p: 2, mt: 1, borderRadius: '12px', bgcolor: alpha(theme.main, 0.06) }}><Typography variant="caption" color="text.secondary">Students are numbered in reg no order</Typography><Typography sx={{ fontWeight: 800, color: theme.main }}>{sample(0)}{count > 1 ? ` to ${sample(count - 1)}` : ''}</Typography></Box>}
  </Modal>;
}
export function PreExamSeatPage() {
  const choice = useExamChoice('seat-numbers'), { exam } = choice, { data, error, reload } = useExamData('seat-numbers', exam, 'seats');
  const [q, setQ] = useState(''), [dialog, setDialog] = useState(null), [notice, setNotice] = useState('');
  const roll = useMemo(() => data?.roll || [], [data]), seated = roll.filter(r => r.seatno).length, left = roll.length - seated, shown = useMemo(() => find(roll, q), [roll, q]);
  useEffect(() => setNotice(''), [exam?._id]);
  return <Box>
    <Hero eyebrow={EYE} icon={EventSeatOutlined} title="Seat numbers" subtitle="Load every student approved for the exam and give each one a seat number in one click." action={left > 0 && <Button sx={heroButtonSx} startIcon={<EventSeatOutlined />} onClick={() => setDialog({ regenerate: false })}>Generate seat numbers</Button>} />
    <Errors list={[choice.error, error]} /><ExamChooser choice={choice} />
    {notice && <Alert severity="success" onClose={() => setNotice('')} sx={{ mb: 2, borderRadius: '12px' }}>{notice}</Alert>}
    {!exam ? <Empty icon={EventSeatOutlined} title="Choose an exam" text="Pick the academic year, then search for the exam." />
      : !data ? !error && <Skeleton variant="rounded" height={320} sx={{ borderRadius: '16px' }} />
        : !roll.length ? <Empty icon={GroupsOutlined} title="No eligible students" text="Only students approved on Confirm students for exam get a seat number." /> : <>
          <Tiles tiles={[{ label: 'Eligible students', value: roll.length, icon: GroupsOutlined, color: colors.blue }, { label: 'With seat number', value: seated, icon: EventSeatOutlined, color: colors.green }, { label: 'Without seat number', value: left, icon: HourglassEmptyOutlined, color: colors.amber }, { label: 'Not approved yet', value: data.waiting, icon: WarningAmberOutlined, color: colors.slate }]} />
          <Stack direction={{ xs: 'column', md: 'row' }} gap={1.25} alignItems={{ md: 'center' }} sx={{ mb: 2 }}><Search value={q} onChange={setQ} /><Box sx={{ flex: 1 }} />{seated > 0 && <Button sx={ghostSx} startIcon={<RefreshOutlined />} onClick={() => setDialog({ regenerate: true })}>Regenerate all</Button>}</Stack>
          <Box sx={gridSx}><table><thead><tr><th className="l">Seat no</th><th className="l">Student</th><th className="l">Reg no</th><th className="l">Roll no</th><th>Category</th></tr></thead><tbody>{shown.map(s => <tr key={s.studentid}><td className="l b">{s.seatno || <Pill label="Not generated" color={colors.amber} />}</td><td className="l"><Stack direction="row" gap={1.25} alignItems="center"><StudentAvatar student={s} size={34} /><span>{s.name}</span></Stack></td><td className="l">{s.regno}</td><td className="l">{s.rollno || '—'}</td><td><Pill label={s.category} color={s.category === 'Remedial' ? colors.red : colors.blue} /></td></tr>)}</tbody></table></Box>
        </>}
    {dialog && <SeatDialog exam={exam} suggest={data.suggest} count={dialog.regenerate ? roll.length : left} regenerate={dialog.regenerate} onClose={() => setDialog(null)} onDone={text => { setDialog(null); setNotice(text); reload(); }} />}
  </Box>;
}

// ---------- Answer book barcodes ----------
const LabelCard = React.memo(function LabelCard({ label, ops }) {
  return <Box role="img" aria-label={`Barcode ${label.code}`} sx={{ borderRadius: '12px', border: '1px solid', borderColor: 'divider', bgcolor: '#fff', color: '#111', overflow: 'hidden' }}>
    <Box component="svg" viewBox={`0 2 ${LABEL.w + 6} 27`} sx={{ display: 'block', width: '100%', fontFamily: 'Arial, Helvetica, sans-serif', letterSpacing: 0 }} dangerouslySetInnerHTML={{ __html: labelSvg(ops) }} />
    <Stack direction="row" gap={1} sx={{ px: 2, py: 0.75, bgcolor: '#f8fafc', borderTop: '1px solid', borderColor: 'divider' }}><Typography sx={{ fontSize: 12, fontWeight: 700, flex: 1, color: '#334155' }} noWrap>{label.regno} · {label.name}</Typography><Typography sx={{ fontSize: 12, letterSpacing: '.08em', color: '#64748b' }}>{label.code}</Typography></Stack>
  </Box>;
});
export function PreExamBarcodePage() {
  const choice = useExamChoice('barcodes'), { exam } = choice, { data, error } = useExamData('barcodes', exam, 'courses');
  const [course, setCourse] = useState(null), [type, setType] = useState(''), [result, setResult] = useState(null), [busy, setBusy] = useState(false), [problem, setProblem] = useState(''), [view, setView] = useState(''), [q, setQ] = useState('');
  useEffect(() => { setCourse(null); setType(''); setResult(null); setProblem(''); }, [exam?._id]);
  const pickCourse = c => { setCourse(c); setType(c?.papers[0]?.type || ''); setResult(null); setProblem(''); };
  const generate = async () => { setBusy(true); setProblem(''); try { const r = await papi('barcodes', `/exam/${exam._id}/barcodes`, { coursecode: course.coursecode, type }), drawn = await drawLabels(r); setResult({ ...r, drawn, labels: r.labels.map((l, i) => ({ ...l, ops: drawn[i] })) }); setQ(''); } catch (err) { setProblem(errorText(err)); } finally { setBusy(false); } };
  const save = async () => { setBusy(true); setProblem(''); try { const pdf = await barcodesPdf(result.drawn); pdf.save(`Barcodes_${safeName(exam.examcode)}_${safeName(course.coursecode)}${type ? `_${safeName(type)}` : ''}.pdf`); } catch (err) { setProblem(errorText(err)); } finally { setBusy(false); } };
  const labels = useMemo(() => result?.labels || [], [result]), shown = useMemo(() => find(labels, q), [labels, q]);
  return <Box>
    <Hero eyebrow={EYE} icon={QrCode2Outlined} title="Answer book barcodes" subtitle="Create one barcode per student for a course, print them 16 to a page and paste them on the answer books." />
    <Errors list={[choice.error, error, problem]} /><ExamChooser choice={choice} />
    {!exam ? <Empty icon={QrCode2Outlined} title="Choose an exam" text="Pick the academic year, then search for the exam." /> : !data ? !error && <Skeleton variant="rounded" height={120} sx={{ borderRadius: '16px' }} /> : <>
      <Box sx={{ ...card(colors.violet, false), p: 2.5, mb: 3, display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1.6fr .8fr .9fr auto' }, gap: 2, alignItems: 'start' }}>
        <CourseChooser courses={data.courses} value={course} onChange={pickCourse} />
        <TextField select size="small" label="Paper" value={type} disabled={!course?.papers.length} onChange={e => { setType(e.target.value); setResult(null); }} sx={inputSx} helperText={course && !course.papers.length ? 'Not in the exam schedule' : ' '}>{(course?.papers || []).map(p => <MenuItem key={p.type} value={p.type}>{p.type} · {fmtDate(p.examdate)} {time12(p.examtime)}</MenuItem>)}</TextField>
        <Button variant="contained" sx={{ ...solidSx, py: 1 }} startIcon={<QrCode2Outlined />} disabled={!course || busy} onClick={generate}>{busy && !result ? 'Generating…' : 'Generate barcodes'}</Button>
      </Box>
      {!result ? <Empty icon={QrCode2Outlined} title="Choose a course" text="Barcodes are saved, so generating again gives the same number for each student." />
        : !labels.length ? <Empty icon={EventSeatOutlined} title="No students with a seat number" text={result.noSeat ? `${result.noSeat} approved student(s) need a seat number first.` : 'No approved students take this course.'} /> : <>
          {result.noSeat > 0 && <Alert severity="warning" sx={{ mb: 2, borderRadius: '12px' }}>{result.noSeat} approved student(s) have no seat number and are not included.</Alert>}
          <Stack direction="row" gap={1.5} alignItems="center" flexWrap="wrap" sx={{ mb: 2 }}>
            <Chip label={`${labels.length} barcodes · ${Math.ceil(labels.length / PER_SHEET)} A4 page(s)`} sx={{ fontWeight: 700, bgcolor: alpha(theme.main, 0.1), color: theme.main }} /><Search value={q} onChange={setQ} placeholder="Search or scan a barcode" /><Box sx={{ flex: 1 }} />
            <Button sx={ghostSx} startIcon={<PictureAsPdfOutlined />} disabled={busy} onClick={save}>{busy ? 'Creating PDF…' : 'Download PDF'}</Button>
            <Button variant="contained" sx={solidSx} startIcon={<PrintOutlined />} disabled={busy} onClick={() => setView(barcodesHtml(result.drawn, `${course.course} barcodes`))}>Print preview</Button>
          </Stack>
          {!shown.length ? <Empty icon={QrCode2Outlined} title="No match" text="No barcode matches the search." /> : <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' }, gap: 1.5 }}>{shown.map(l => <LabelCard key={l.studentid} label={l} ops={l.ops} />)}</Box>}
        </>}
    </>}
    {view && <Modal title="Print preview" subtitle={`${course?.course}${type ? ` · ${type}` : ''} · ${labels.length} barcodes`} maxWidth="lg" onClose={() => setView('')} actions={<><Cancel onClick={() => setView('')} /><Button sx={ghostSx} startIcon={<PictureAsPdfOutlined />} disabled={busy} onClick={save}>{busy ? 'Creating PDF…' : 'Download PDF'}</Button><Button variant="contained" sx={solidSx} startIcon={<PrintOutlined />} onClick={() => printHtml(view)}>Print</Button></>}>
      <Errors list={[problem]} /><Alert severity="info" sx={{ mb: 2, borderRadius: '12px' }}>Print on A4 at 100% (Actual size). Do not use Fit to page, or the labels will shift.</Alert>
      <Box component="iframe" title="Barcode print preview" srcDoc={view} sx={{ width: '100%', height: '62vh', border: '1px solid', borderColor: 'divider', borderRadius: '12px', bgcolor: '#e2e8f0' }} />
    </Modal>}
  </Box>;
}
