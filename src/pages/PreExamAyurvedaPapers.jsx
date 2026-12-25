import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Box, Button, IconButton, LinearProgress, Popover, Skeleton, Slider, Stack, TextField, ToggleButton, ToggleButtonGroup, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { AddPhotoAlternateOutlined, ArrowBack, KeyOutlined, UploadFileOutlined, CheckCircleOutline, Close, DownloadOutlined, DrawOutlined, EditNoteOutlined, FunctionsOutlined, HighlightOff, HourglassEmptyOutlined, HowToVoteOutlined, MenuBookOutlined, OpenInNew, PrintOutlined, SaveOutlined, SendOutlined, UndoOutlined, VisibilityOutlined } from '@mui/icons-material';
import { Cancel, card, colors, countText, Empty, errorText, fmtDate, ghostSx, Hero, heroButtonSx, inputSx, Modal, Pill, solidSx, theme, Tiles } from './AyurvedaExamUi';
import { printHtml } from './AyurvedaExamPrint';
import { CourseChooser, downloadFile, ExamChooser, fileBlob, papi, readDataUrl, typeColor, useExamChoice, useExamData } from './PreExamAyurvedaUi';
import { answerKeyHtml, mathHtml, questionPaperHtml, richHtml } from './PreExamAyurvedaPrint';
import { PaperUploadDialog } from './PreExamAyurvedaPaperExcel';
import { ReasonDialog, statusColor, TabChip } from './PreExamAyurvedaExaminers';

const EYE = 'Pre Exam Ayurveda';
const Errors = ({ list }) => list.filter(Boolean).map(e => <Alert key={e} severity="error" sx={{ mb: 2, borderRadius: '12px' }}>{e}</Alert>);
const loadImages = async (page, paper) => Object.fromEntries(await Promise.all([...new Set(paper.questions.flatMap(q => q.images))].map(async id => [id, await readDataUrl(await fileBlob(page, id))])));
const PaperFrame = ({ html }) => <Box component="iframe" title="Question paper" sandbox="" srcDoc={html.replace('body{margin:0;', 'body{margin:24px;')} sx={{ width: '100%', height: '68vh', border: '1px solid', borderColor: 'divider', borderRadius: '12px', bgcolor: '#fff' }} />;

// ---------- Symbols, equations and drawing ----------
const symbols = ['α', 'β', 'γ', 'δ', 'θ', 'λ', 'μ', 'π', 'σ', 'ω', 'Δ', 'Ω', '±', '×', '÷', '≤', '≥', '≠', '≈', '∞', '√', '∑', '∫', '°', '℃', '→', '←', '⇌', '↑', '↓', '½', '¼', '¾', '²', '³', '₁', '₂', '₃', '₄', '•', '✓', '♂', '♀', '₹', '§', 'ā', 'ī', 'ū', 'ṛ', 'ṃ', 'ḥ', 'ṅ', 'ñ', 'ṭ', 'ḍ', 'ṇ', 'ś', 'ṣ', '।', '॥'];
const templates = [['Fraction', '\\frac{a}{b}'], ['Power', 'x^{2}'], ['Subscript', 'H_{2}O'], ['Root', '\\sqrt{x}'], ['nth root', '\\sqrt[3]{x}'], ['Sum', '\\sum_{i=1}^{n} x_{i}'], ['Integral', '\\int_{a}^{b} f(x) dx'], ['Limit', '\\lim_{x \\rightarrow 0}'], ['Mean', '\\bar{x}'], ['Reaction', 'A + B \\rightarrow C'], ['Equilibrium', 'A \\rightleftharpoons B'], ['×', '\\times'], ['±', '\\pm'], ['≤', '\\le'], ['≥', '\\ge'], ['α', '\\alpha'], ['β', '\\beta'], ['π', '\\pi'], ['μ', '\\mu'], ['Δ', '\\Delta']];
function EquationDialog({ onClose, onInsert }) {
  const [value, setValue] = useState(''), input = useRef(null);
  const put = piece => { const el = input.current, a = el?.selectionStart ?? value.length, b = el?.selectionEnd ?? a; setValue(value.slice(0, a) + piece + value.slice(b)); setTimeout(() => { el?.focus(); el?.setSelectionRange(a + piece.length, a + piece.length); }, 0); };
  const clean = value.replace(/[$\n]/g, ' ').trim();
  return <Modal title="Add equation" subtitle="Question paper" maxWidth="md" onClose={onClose} actions={<><Cancel onClick={onClose} /><Button variant="contained" sx={solidSx} disabled={!clean} onClick={() => onInsert(`$${clean}$`)}>Insert equation</Button></>}>
    <Typography variant="body2" color="text.secondary" sx={{ mb: 1.25 }}>Click a shape to add it, then replace the letters with your own values.</Typography>
    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2 }}>{templates.map(([name, piece]) => <Tooltip key={name} title={name}><Button aria-label={`Add ${name}`} onClick={() => put(piece)} sx={{ minWidth: 56, minHeight: 44, textTransform: 'none', color: 'text.primary', border: '1px solid', borderColor: 'divider', borderRadius: '10px', fontSize: 15 }}><span dangerouslySetInnerHTML={{ __html: mathHtml(piece) }} /></Button></Tooltip>)}</Box>
    <TextField fullWidth multiline minRows={2} label="Equation" value={value} inputRef={input} onChange={e => setValue(e.target.value)} sx={inputSx} />
    <Box data-testid="equation-preview" sx={{ mt: 2, minHeight: 84, p: 2, display: 'grid', placeItems: 'center', borderRadius: '12px', bgcolor: alpha(theme.main, 0.05), fontSize: 24, overflow: 'auto' }}>{clean ? <span dangerouslySetInnerHTML={{ __html: mathHtml(clean) }} /> : <Typography color="text.secondary">The equation shows here</Typography>}</Box>
  </Modal>;
}
function DrawingDialog({ onClose, onSave }) {
  const canvas = useRef(null), history = useRef([]), start = useRef(null);
  const [tool, setTool] = useState('pen'), [color, setColor] = useState('#111111'), [width, setWidth] = useState(3), [marks, setMarks] = useState(0), [busy, setBusy] = useState(false), [error, setError] = useState('');
  // The dialog mounts its content late, so the white background is painted when the canvas itself appears.
  const mount = useCallback(el => { canvas.current = el; const c = el?.getContext('2d'); if (c) { c.fillStyle = '#fff'; c.fillRect(0, 0, 900, 460); } }, []);
  const at = e => { const r = canvas.current.getBoundingClientRect(); return [((e.clientX - r.left) * 900) / r.width, ((e.clientY - r.top) * 460) / r.height]; };
  const down = e => { const c = canvas.current.getContext('2d'); canvas.current.setPointerCapture(e.pointerId); const before = c.getImageData(0, 0, 900, 460); history.current = [...history.current.slice(-19), before]; start.current = { p: at(e), last: at(e), before }; move(e); };
  const move = e => {
    const s = start.current; if (!s) return;
    const c = canvas.current.getContext('2d'), [x, y] = at(e), [x0, y0] = s.p;
    c.strokeStyle = tool === 'eraser' ? '#fff' : color; c.lineWidth = tool === 'eraser' ? width * 6 : width; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath();
    if (tool === 'pen' || tool === 'eraser') { c.moveTo(...s.last); c.lineTo(x, y); s.last = [x, y]; }
    else { c.putImageData(s.before, 0, 0); if (tool === 'line') { c.moveTo(x0, y0); c.lineTo(x, y); } else if (tool === 'box') c.rect(x0, y0, x - x0, y - y0); else c.ellipse((x0 + x) / 2, (y0 + y) / 2, Math.abs(x - x0) / 2, Math.abs(y - y0) / 2, 0, 0, Math.PI * 2); }
    c.stroke();
  };
  const up = () => { if (start.current) { start.current = null; setMarks(history.current.length); } };
  const undo = () => { const last = history.current.pop(); if (last) canvas.current.getContext('2d').putImageData(last, 0, 0); setMarks(history.current.length); };
  const save = async () => { setBusy(true); setError(''); try { await onSave(canvas.current.toDataURL('image/png')); } catch (err) { setError(errorText(err)); setBusy(false); } };
  return <Modal title="Draw a figure" subtitle="Question paper" maxWidth="md" onClose={onClose} actions={<><Cancel onClick={onClose} /><Button variant="contained" sx={solidSx} disabled={!marks || busy} onClick={save}>{busy ? 'Adding…' : 'Add drawing'}</Button></>}>
    <Errors list={[error]} />
    <Stack direction="row" gap={2} alignItems="center" flexWrap="wrap" sx={{ mb: 1.5 }}>
      <ToggleButtonGroup exclusive size="small" value={tool} onChange={(_, v) => v && setTool(v)}>{[['pen', 'Pen'], ['line', 'Line'], ['box', 'Box'], ['oval', 'Oval'], ['eraser', 'Eraser']].map(([k, l]) => <ToggleButton key={k} value={k} sx={{ textTransform: 'none', fontWeight: 700 }}>{l}</ToggleButton>)}</ToggleButtonGroup>
      <Stack direction="row" gap={0.75}>{['#111111', '#dc2626', '#2563eb', '#059669'].map(c => <IconButton key={c} size="small" aria-label={`Colour ${c}`} aria-pressed={color === c} onClick={() => setColor(c)} sx={{ width: 30, height: 30, bgcolor: c, border: '3px solid #fff', boxShadow: color === c ? `0 0 0 2px ${c}` : '0 0 0 1px #cbd5e1', '&:hover': { bgcolor: c } }} />)}</Stack>
      <Box sx={{ width: 120 }}><Slider size="small" min={1} max={10} value={width} onChange={(_, v) => setWidth(v)} aria-label="Line thickness" sx={{ color: theme.main }} /></Box>
      <Button sx={ghostSx} size="small" startIcon={<UndoOutlined />} disabled={!marks} onClick={undo}>Undo</Button>
    </Stack>
    {/* A plain canvas: Box would turn width and height into styles and leave the drawing size at 300 x 150. */}
    <canvas ref={mount} width={900} height={460} data-testid="drawing" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} style={{ width: '100%', aspectRatio: '900 / 460', display: 'block', boxSizing: 'border-box', touchAction: 'none', cursor: 'crosshair', border: '1px solid #dbe1ea', borderRadius: 12, background: '#fff' }} />
  </Modal>;
}
// Large photos are reduced in the browser before upload; the server also checks type and size.
async function shrink(file) {
  if (!/^image\/(png|jpeg)$/.test(file.type)) throw new Error('Choose a PNG or JPG image');
  const url = await readDataUrl(file); if (file.size < 700 * 1024) return url;
  const img = await new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => bad(new Error('The image could not be read')); i.src = url; });
  const k = Math.min(1, 1500 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.88);
}

// ---------- One question ----------
const bubble = { width: 28, height: 28, marginRight: 8, flexShrink: 0, borderRadius: '50%', fontWeight: 800, fontSize: 13, padding: 0, cursor: 'pointer' };
const AnswerBubble = ({ letter, on, readOnly, label, onClick }) => <span role="button" tabIndex={readOnly ? -1 : 0} aria-label={label} aria-pressed={on} aria-disabled={readOnly || undefined} title={on ? 'Right answer' : readOnly ? undefined : 'Mark as the right answer'} onClick={readOnly ? undefined : onClick} onKeyDown={e => { if (!readOnly && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onClick(); } }} style={{ ...bubble, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', border: `1.5px solid ${on ? colors.green : '#cbd5e1'}`, background: on ? colors.green : '#fff', color: on ? '#fff' : '#475569', ...(readOnly ? { cursor: 'default' } : {}) }}>{letter}</span>;
const noAnswer = q => q.options.length > 0 && !q.answer;
export const questionReady = q => (!!q.text.trim() || q.images.length > 0) && q.options.every(o => o.trim());
// Keeps its own text, so typing redraws only this question. The latest value is always in the paper's store for saving.
const Question = memo(function Question({ initial, images, readOnly, onEdit, onUpload, hint }) {
  const [q, setQ] = useState(initial), latest = useRef(initial), field = useRef('text'), refs = useRef({}), file = useRef(null);
  const [popup, setPopup] = useState(null), [anchor, setAnchor] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const change = next => { latest.current = next; setQ(next); onEdit(next); };
  const read = k => (k === 'text' ? latest.current.text : latest.current.options[k]), write = (k, v) => change(k === 'text' ? { ...latest.current, text: v } : { ...latest.current, options: latest.current.options.map((o, i) => (i === k ? v : o)) });
  const insert = piece => { const k = field.current, el = refs.current[k], v = read(k), a = el?.selectionStart ?? v.length, b = el?.selectionEnd ?? a; write(k, v.slice(0, a) + piece + v.slice(b)); setTimeout(() => { el?.focus(); el?.setSelectionRange(a + piece.length, a + piece.length); }, 0); };
  const add = async data => { const id = await onUpload(data); change({ ...latest.current, images: [...latest.current.images, id] }); setPopup(null); };
  const pick = async f => { setBusy(true); setError(''); try { await add(await shrink(f)); } catch (err) { setError(errorText(err)); } finally { setBusy(false); } };
  const full = q.images.length >= 4, rich = /\$[^$\n]+\$/.test(q.text + q.options.join('\n')), ready = questionReady(q);
  const tool = { textTransform: 'none', fontWeight: 700, fontSize: 13, color: theme.main, borderRadius: '8px', px: 1.25 };
  return <Box sx={{ ...card(ready ? colors.green : colors.slate, false), p: 2 }}>
    <Stack direction="row" alignItems="center" gap={1} flexWrap="wrap" sx={{ mb: 1.25 }}>
      <Typography sx={{ fontWeight: 800, color: theme.main, fontSize: 17 }}>Q {q.no.replace(' OR', '')}</Typography>{/ OR$/.test(q.no) && <Pill label="OR question" color={colors.amber} />}<Pill label={`${q.marks} mark${q.marks === 1 ? '' : 's'}`} />{ready && <CheckCircleOutline fontSize="small" sx={{ color: colors.green }} />}<Box sx={{ flex: 1 }} />
      {!readOnly && <><Button size="small" sx={{ ...tool, fontSize: 15 }} aria-label={`Symbols for question ${q.no}`} onClick={e => setAnchor(e.currentTarget)}>Ω&nbsp;<span style={{ fontSize: 13 }}>Symbols</span></Button><Button size="small" sx={tool} startIcon={<FunctionsOutlined />} aria-label={`Equation for question ${q.no}`} onClick={() => setPopup('equation')}>Equation</Button><Button size="small" sx={tool} startIcon={<DrawOutlined />} disabled={full} aria-label={`Drawing for question ${q.no}`} onClick={() => setPopup('drawing')}>Drawing</Button><Button size="small" sx={tool} startIcon={<AddPhotoAlternateOutlined />} disabled={full || busy} aria-label={`Image for question ${q.no}`} onClick={() => file.current.click()}>{busy ? 'Uploading…' : 'Image'}</Button></>}
    </Stack>
    {error && <Alert severity="error" onClose={() => setError('')} sx={{ mb: 1.25, borderRadius: '10px' }}>{error}</Alert>}
    <TextField fullWidth multiline minRows={q.options.length ? 2 : 3} value={q.text} inputRef={el => { refs.current.text = el; }} placeholder={hint || 'Type the question'} inputProps={{ 'aria-label': `Question ${q.no}`, maxLength: 5000, readOnly }} onFocus={() => { field.current = 'text'; }} onChange={e => write('text', e.target.value)} sx={inputSx} />
    {q.options.length > 0 && <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 1.25, mt: 1.25 }}>{q.options.map((o, i) => <TextField key={i} size="small" value={o} inputRef={el => { refs.current[i] = el; }} inputProps={{ 'aria-label': `Question ${q.no} option ${'ABCD'[i]}`, maxLength: 500, readOnly }} InputProps={{ startAdornment: <AnswerBubble letter={'ABCD'[i]} on={q.answer === 'ABCD'[i]} readOnly={readOnly} label={`Question ${q.no}: ${'ABCD'[i]} is the right answer`} onClick={() => change({ ...latest.current, answer: latest.current.answer === 'ABCD'[i] ? '' : 'ABCD'[i] })} /> }} onFocus={() => { field.current = i; }} onChange={e => write(i, e.target.value)} sx={{ ...inputSx, ...(q.answer === 'ABCD'[i] ? { '& .MuiOutlinedInput-root': { borderRadius: '10px', bgcolor: alpha(colors.green, 0.07) }, '& .MuiOutlinedInput-notchedOutline': { borderColor: colors.green } } : {}) }} />)}</Box>}
    {q.options.length > 0 && <Typography variant="caption" sx={{ display: 'block', mt: 0.75, color: q.answer ? colors.green : 'text.secondary', fontWeight: q.answer ? 700 : 400 }}>{q.answer ? `Right answer: ${q.answer}` : readOnly ? 'No right answer marked' : 'Click A, B, C or D to mark the right answer'}</Typography>}
    {rich && <Box data-testid={`preview-${q.no}`} sx={{ mt: 1.25, p: 1.5, borderRadius: '10px', bgcolor: alpha(theme.main, 0.04) }}><Typography variant="caption" color="text.secondary">Preview</Typography><Box sx={{ lineHeight: 1.8 }} dangerouslySetInnerHTML={{ __html: richHtml(q.text) + q.options.map((o, i) => (o ? `<div>${'ABCD'[i]}. ${richHtml(o)}</div>` : '')).join('') }} /></Box>}
    {q.images.length > 0 && <Stack direction="row" gap={1.25} flexWrap="wrap" sx={{ mt: 1.25 }}>{q.images.map((id, i) => <Box key={id} sx={{ position: 'relative', border: '1px solid', borderColor: 'divider', borderRadius: '10px', p: 0.75, bgcolor: '#fff' }}>{images.current[id] ? <img src={images.current[id]} alt={`Question ${q.no} figure ${i + 1}`} style={{ height: 110, maxWidth: 240, objectFit: 'contain', display: 'block' }} /> : <Skeleton variant="rounded" width={140} height={110} />}{!readOnly && <IconButton size="small" aria-label={`Remove figure ${i + 1} from question ${q.no}`} onClick={() => change({ ...latest.current, images: latest.current.images.filter(x => x !== id) })} sx={{ position: 'absolute', top: -10, right: -10, bgcolor: colors.red, color: '#fff', width: 24, height: 24, '&:hover': { bgcolor: '#b91c1c' } }}><Close sx={{ fontSize: 15 }} /></IconButton>}</Box>)}</Stack>}
    <input ref={file} hidden type="file" accept="image/png,image/jpeg" onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) pick(f); }} />
    <Popover open={!!anchor} anchorEl={anchor} onClose={() => setAnchor(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}><Box sx={{ p: 1.5, display: 'grid', gridTemplateColumns: 'repeat(10, 36px)', gap: 0.5 }}>{symbols.map(s => <Button key={s} aria-label={`Insert ${s}`} onClick={() => insert(s)} sx={{ minWidth: 0, height: 36, fontSize: 17, color: 'text.primary', textTransform: 'none' }}>{s}</Button>)}</Box></Popover>
    {popup === 'equation' && <EquationDialog onClose={() => setPopup(null)} onInsert={v => { insert(v); setPopup(null); }} />}
    {popup === 'drawing' && <DrawingDialog onClose={() => setPopup(null)} onSave={add} />}
  </Box>;
});

// ---------- Preview: the question paper, or the right answers on their own sheet ----------
const PreviewTabs = ({ tab, onChange }) => <Stack direction="row" gap={1} sx={{ mb: 1.5 }}><TabChip on={tab === 'paper'} label="Question paper" onClick={() => onChange('paper')} /><TabChip on={tab === 'key'} label="Answer key" onClick={() => onChange('key')} /></Stack>;
function PaperView({ args }) {
  const [tab, setTab] = useState('paper');
  return <><PreviewTabs tab={tab} onChange={setTab} /><PaperFrame html={tab === 'key' ? answerKeyHtml(args) : questionPaperHtml(args)} /></>;
}

// ---------- Submit paper ----------
function Editor({ page, item, type, onBack }) {
  const [data, setData] = useState(null), [error, setError] = useState(''), [notice, setNotice] = useState(''), [section, setSection] = useState(1), [busy, setBusy] = useState(false), [popup, setPopup] = useState(''), [status, setStatus] = useState(''), [ready, setReady] = useState({}), [dirty, setDirty] = useState(false), [unkeyed, setUnkeyed] = useState({}), [version, setVersion] = useState(0);
  const store = useRef({}), images = useRef({}), revision = useRef(0), instructions = useRef(''), edits = useRef(0), base = `/mine/${item._id}/${encodeURIComponent(type)}`;
  useEffect(() => {
    let live = true;
    papi(page, base).then(async d => { images.current = await loadImages(page, d.paper).catch(() => ({})); if (!live) return; store.current = Object.fromEntries(d.paper.questions.map(q => [q.no, q])); revision.current = d.paper.revision; instructions.current = d.paper.instructions; setReady(Object.fromEntries(d.paper.questions.map(q => [q.no, questionReady(q)]))); setUnkeyed(Object.fromEntries(d.paper.questions.map(q => [q.no, noAnswer(q)]))); setStatus(d.paper.status); setData(d); }).catch(err => live && setError(errorText(err)));
    return () => { live = false; };
  }, [base, page]);
  useEffect(() => { if (!dirty) return undefined; const warn = e => { e.preventDefault(); e.returnValue = ''; }; window.addEventListener('beforeunload', warn); return () => window.removeEventListener('beforeunload', warn); }, [dirty]);
  const edited = useCallback(q => { store.current[q.no] = q; edits.current++; setDirty(true); const ok = questionReady(q); setReady(r => (r[q.no] === ok ? r : { ...r, [q.no]: ok })); const none = noAnswer(q); setUnkeyed(r => (r[q.no] === none ? r : { ...r, [q.no]: none })); }, []);
  const upload = useCallback(async url => { const { id } = await papi(page, `${base}/image`, { file: { name: 'figure', data: url } }); images.current[id] = url; return id; }, [base, page]);
  const current = () => ({ ...data.paper, instructions: instructions.current, questions: data.paper.questions.map(q => store.current[q.no]) });
  const save = async submit => {
    const at = edits.current; setBusy(true); setError(''); setNotice('');
    try { const r = await papi(page, `${base}/save`, { revision: revision.current, submit, ...(data.replaces ? { replace: true } : {}), instructions: instructions.current, questions: current().questions.map(({ no, text, options, answer, images: figs }) => ({ no, text, options, answer: answer || '', images: figs })) }); revision.current = r.revision; setStatus(r.status); if (edits.current === at) setDirty(false); setPopup(''); setNotice(submit ? 'Paper submitted. The examination section can now review it.' : 'Draft saved'); }
    catch (err) { setPopup(''); setError(errorText(err)); } finally { setBusy(false); }
  };
  if (!data) return <><Button sx={ghostSx} startIcon={<ArrowBack />} onClick={onBack}>My courses</Button><Box sx={{ mt: 2 }}><Errors list={[error]} />{!error && <Skeleton variant="rounded" height={420} sx={{ borderRadius: '16px' }} />}</Box></>;
  const { paper } = data, mcqs = paper.questions.filter(q => q.options.length).length, noKey = paper.questions.filter(q => unkeyed[q.no]).map(q => q.no), readOnly = !!data.closed || status === 'Submitted' || status === 'Accepted', missing = paper.questions.filter(q => !ready[q.no]).map(q => q.no), done = paper.questions.length - missing.length;
  const back = () => (dirty ? setPopup('leave') : onBack());
  return <Box>
    <Stack direction="row" gap={1.25} alignItems="center" flexWrap="wrap" sx={{ position: 'sticky', top: 70, zIndex: 5, mb: 2, p: 1.75, borderRadius: '14px', bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider', boxShadow: '0 8px 24px rgba(15,23,42,.08)' }}>
      <IconButton aria-label="Back to my courses" onClick={back}><ArrowBack /></IconButton><Box sx={{ flex: 1, minWidth: 220 }}><Typography sx={{ fontWeight: 800 }}>{item.course} ({item.coursecode}) · {type}</Typography><Typography variant="caption" color="text.secondary">{item.examname} · {done} of {paper.questions.length} questions ready · {mcqs - noKey.length} of {mcqs} right answers marked{dirty ? ' · unsaved changes' : ''}</Typography><LinearProgress variant="determinate" value={(done / paper.questions.length) * 100} sx={{ mt: 0.5, height: 6, borderRadius: 3, bgcolor: alpha(theme.main, 0.12), '& .MuiLinearProgress-bar': { bgcolor: theme.main } }} /></Box>
      <Pill label={status} color={statusColor(status)} /><Button sx={ghostSx} startIcon={<VisibilityOutlined />} onClick={() => setPopup('preview')}>Preview</Button>{!readOnly && <><Button sx={ghostSx} startIcon={<UploadFileOutlined />} onClick={() => setPopup('excel')}>Excel</Button><Button sx={ghostSx} startIcon={<SaveOutlined />} disabled={busy} onClick={() => save(false)}>{busy ? 'Saving…' : 'Save draft'}</Button><Button variant="contained" sx={solidSx} startIcon={<SendOutlined />} disabled={busy} onClick={() => setPopup('submit')}>Submit paper</Button></>}
    </Stack>
    <Errors list={[error]} />{notice && <Alert severity="success" onClose={() => setNotice('')} sx={{ mb: 2, borderRadius: '12px' }}>{notice}</Alert>}
    {status === 'Rejected' && paper.remark && <Alert severity="warning" sx={{ mb: 2, borderRadius: '12px' }}>This paper was rejected: {paper.remark}. Change it and submit it again.</Alert>}
    {data.replaces && revision.current === paper.revision && <Alert severity="warning" sx={{ mb: 2, borderRadius: '12px' }}>This paper has a draft on {data.replaces}. Saving here replaces that draft.</Alert>}
    {data.closed && <Alert severity="info" sx={{ mb: 2, borderRadius: '12px' }}>{data.closed}. You can read the paper but not change it.</Alert>}
    <Stack direction="row" gap={1} flexWrap="wrap" sx={{ mb: 2 }}>{paper.pattern.map(s => <TabChip key={s.no} on={section === s.no} label={`${s.part ? `${s.part} · Q` : ''}${s.no}${s.part ? '' : '.'} ${s.title} (${s.choice ? `${s.marks} marks, OR` : `${countText(s)} × ${s.marks}`})`} onClick={() => setSection(s.no)} />)}<TabChip on={section === 0} label="Instructions" onClick={() => setSection(0)} /></Stack>
    {section === 0 ? <TextField key="ins" fullWidth multiline minRows={7} label="Instructions, one per line" defaultValue={instructions.current} inputProps={{ readOnly, maxLength: 2000 }} onChange={e => { instructions.current = e.target.value; edits.current++; setDirty(true); }} sx={inputSx} helperText={paper.format && paper.format !== 'bams' ? 'Printed at the top of the paper.' : 'Printed above the written questions. The multiple choice page has its own standard instructions.'} />
      : <Stack gap={1.75}>{paper.questions.filter(q => q.section === section).map(q => <Question key={`${q.no}-${version}`} hint={paper.pattern.find(p => p.no === q.section)?.choice ? 'Type the question. Put each part on its own line, for example: 1. Define … (2)' : ''} initial={store.current[q.no]} images={images} readOnly={readOnly} onEdit={edited} onUpload={upload} />)}</Stack>}
    {popup === 'preview' && <Modal title="Preview" subtitle={`${item.coursecode} ${type}`} maxWidth="md" onClose={() => setPopup('')}><PaperView args={{ paper: current(), exam: data.exam, institution: data.institution, examdate: data.examdate, examtime: data.examtime, examendtime: data.examendtime, images: images.current }} /></Modal>}
    {popup === 'excel' && <PaperUploadDialog paper={current()} onClose={() => setPopup('')} onApply={list => { list.forEach(edited); setVersion(v => v + 1); setPopup(''); setNotice(`${list.length} question(s) filled from Excel. Check them, then save the draft.`); }} />}
    {popup === 'submit' && <Modal title="Submit paper" subtitle={`${item.coursecode} ${type}`} onClose={() => setPopup('')} actions={<><Cancel onClick={() => setPopup('')} /><Button variant="contained" sx={solidSx} disabled={busy || missing.length > 0} onClick={() => save(true)}>{busy ? 'Submitting…' : 'Submit'}</Button></>}>{missing.length ? <Alert severity="warning" sx={{ borderRadius: '12px' }}>{missing.length} question(s) are not complete: {missing.join(', ')}. Every question needs text or a figure, and multiple choice questions need all four options.</Alert> : <>{noKey.length > 0 && <Alert severity="warning" sx={{ mb: 2, borderRadius: '12px' }}>No right answer is marked for {noKey.length} multiple choice question(s): {noKey.join(', ')}. You can still submit.</Alert>}<Typography>After you submit, you cannot change the paper unless it is rejected. Submit now?</Typography></>}</Modal>}
    {popup === 'leave' && <Modal title="Leave without saving?" onClose={() => setPopup('')} actions={<><Cancel onClick={() => setPopup('')} /><Button variant="contained" sx={{ ...solidSx, bgcolor: colors.red, '&:hover': { bgcolor: '#b91c1c' } }} onClick={onBack}>Leave</Button></>}><Typography>Your latest changes are not saved.</Typography></Modal>}
  </Box>;
}
export const submitFormats = {
  'submit-paper': { title: 'Submit paper' },
  'submit-paper-nursing': { title: 'Submit paper - Nursing format', note: '75 marks: two sections with multiple choice, one long question with an OR, short notes and short answers (any three).' },
  'submit-paper-bca': { title: 'Submit paper - BCA format', note: '50 marks: two sections with multiple choice, short questions and two long questions with an OR.' }
};
export function PreExamSubmitPaperPage({ page = 'submit-paper' }) {
  const view = submitFormats[page], [replace, setReplace] = useState(null);
  const [items, setItems] = useState(null), [error, setError] = useState(''), [open, setOpen] = useState(null);
  const load = useCallback(() => papi(page, '/mine').then(d => { setItems(d.items); setError(''); }).catch(err => setError(errorText(err))), [page]);
  useEffect(() => { load(); }, [load]);
  const papers = (items || []).flatMap(i => i.papers), n = (...s) => papers.filter(p => s.includes(p.status)).length;
  if (open) return <Editor page={page} item={open.item} type={open.type} onBack={() => { setOpen(null); load(); }} />;
  return <Box>
    <Hero eyebrow={EYE} icon={EditNoteOutlined} title={view.title} subtitle={`Your appointed courses. Open a paper, write each question and submit it to the examination section.${view.note ? ` ${view.note}` : ''}`} />
    <Errors list={[error]} />
    {!items ? !error && <Skeleton variant="rounded" height={280} sx={{ borderRadius: '16px' }} /> : !items.length ? <Empty icon={EditNoteOutlined} title="No courses are assigned to you" text="Courses appear here after your appointment as paper setter is approved. The appointment must use your login email." /> : <>
      <Tiles tiles={[{ label: 'My courses', value: items.length, icon: MenuBookOutlined, color: colors.blue }, { label: 'To write', value: n('Not started', 'Draft', 'Rejected'), icon: HourglassEmptyOutlined, color: colors.amber }, { label: 'Submitted', value: n('Submitted'), icon: SendOutlined, color: colors.violet }, { label: 'Accepted', value: n('Accepted'), icon: CheckCircleOutline, color: colors.green }]} />
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' }, gap: 2 }}>{items.map(i => <Box key={i._id} sx={{ ...card(theme.main), p: 2.5 }}>
        <Stack direction="row" gap={1} flexWrap="wrap" sx={{ mb: 1 }}><Pill label={i.coursecode} color={colors.blue} /><Pill label={`${i.type} ${i.coursetype === 'Practical' ? 'examiner' : 'paper setter'}`} color={colors.violet} /></Stack>
        <Typography sx={{ fontWeight: 800, fontSize: 18 }}>{i.course}</Typography><Typography variant="body2" color="text.secondary">{i.examname} ({i.examcode}) · {i.programcode} Sem {i.semester}</Typography><Typography variant="body2" color="text.secondary">Submit between {fmtDate(i.fromdate)} and {fmtDate(i.todate)}</Typography>
        <Stack direction="row" gap={1} flexWrap="wrap" sx={{ my: 1.5 }}>{i.files.length ? i.files.map(f => <Button key={f._id} size="small" sx={ghostSx} startIcon={<DownloadOutlined />} onClick={() => downloadFile(page, f.fileid, f.name).catch(err => setError(errorText(err)))}>{f.kind === 'syllabus' ? 'Syllabus' : 'Paper format'}</Button>) : <Typography variant="caption" color="text.secondary">No syllabus or paper format uploaded yet</Typography>}</Stack>
        {i.papers.map(p => <Stack key={p.type} direction="row" gap={1} alignItems="center" sx={{ py: 1.25, borderTop: '1px solid', borderColor: 'divider' }}><Pill label={p.type} color={typeColor(p.type)} /><Pill label={p.status} color={statusColor(p.status)} /><Box sx={{ flex: 1, minWidth: 0 }}>{p.other && <Typography variant="caption" sx={{ color: colors.amber, fontWeight: 700 }}>Written on {p.other}</Typography>}{p.remark && p.status === 'Rejected' && <Typography variant="caption" sx={{ color: colors.red }}>{p.remark}</Typography>}</Box><Button variant="contained" size="small" sx={solidSx} startIcon={<OpenInNew />} aria-label={`Open ${i.coursecode} ${p.type}`} disabled={!!p.other && !!p.closed} onClick={() => (p.other ? setReplace({ item: i, type: p.type, other: p.other }) : setOpen({ item: i, type: p.type }))}>{p.other ? 'Use this format' : p.closed ? 'View' : p.status === 'Not started' ? 'Write paper' : 'Continue'}</Button></Stack>)}
      </Box>)}</Box>
    </>}
    {replace && <Modal title="Change the paper format?" subtitle={`${replace.item.coursecode} ${replace.type}`} onClose={() => setReplace(null)} actions={<><Cancel onClick={() => setReplace(null)} /><Button variant="contained" sx={solidSx} onClick={() => { setOpen({ item: replace.item, type: replace.type }); setReplace(null); }}>Start in this format</Button></>}><Typography>This paper has a draft on {replace.other}. You will start with a blank paper here. The old draft is replaced only when you save.</Typography></Modal>}
  </Box>;
}

// ---------- Paper selection ----------
export function PreExamSelectionPage() {
  const choice = useExamChoice('paper-selection'), { exam } = choice, list = useExamData('paper-selection', exam, 'courses');
  const [course, setCourse] = useState(null), { data, error, reload } = useExamData('paper-selection', exam, course ? `papers/${encodeURIComponent(course.coursecode)}` : '');
  const [tab, setTab] = useState('Submitted'), [notice, setNotice] = useState(null), [view, setView] = useState(null), [reject, setReject] = useState(null), [busy, setBusy] = useState('');
  useEffect(() => { setCourse(null); setNotice(null); }, [exam?._id]);
  const papers = data?.papers || [], n = s => papers.filter(p => p.status === s).length, shown = papers.filter(p => p.status === tab);
  const decide = async (p, decision, reason) => { const r = await papi('paper-selection', `/papers/${p._id}/decide`, { decision, reason, revision: p.revision }); setReject(null); setView(null); setNotice({ text: decision === 'Undo' ? 'Paper moved back to submitted' : `Paper of ${p.name} ${r.status.toLowerCase()}` }); reload(); };
  const run = async (p, decision) => { setBusy(p._id); try { await decide(p, decision); } catch (err) { setNotice({ severity: 'error', text: errorText(err) }); } finally { setBusy(''); } };
  const open = async p => { setBusy(p._id); try { const slot = course.papers.find(x => x.type === p.type); const args = { paper: p, exam: data.exam, institution: data.institution, examdate: slot?.examdate, examtime: slot?.examtime, examendtime: slot?.examendtime, images: await loadImages('paper-selection', p) }; setView({ p, tab: 'paper', paper: questionPaperHtml(args), key: answerKeyHtml(args) }); } catch (err) { setNotice({ severity: 'error', text: errorText(err) }); } finally { setBusy(''); } };
  const actions = p => (p.status === 'Submitted' ? <><Button sx={{ ...ghostSx, color: colors.red, borderColor: alpha(colors.red, 0.35) }} startIcon={<HighlightOff />} disabled={!!busy} onClick={() => setReject(p)}>Reject</Button><Button variant="contained" sx={solidSx} startIcon={<CheckCircleOutline />} disabled={!!busy} onClick={() => run(p, 'Accept')}>Accept</Button></> : p.status === 'Accepted' ? <Button sx={ghostSx} startIcon={<UndoOutlined />} disabled={!!busy} onClick={() => run(p, 'Undo')}>Undo accept</Button> : null);
  return <Box>
    <Hero eyebrow={EYE} icon={HowToVoteOutlined} title="Paper selection" subtitle="Read the question papers submitted for a course and accept or reject each one." action={data && <Button sx={heroButtonSx} onClick={reload}>Refresh</Button>} />
    <Errors list={[choice.error, list.error, error]} /><ExamChooser choice={choice} />
    {!exam ? <Empty icon={HowToVoteOutlined} title="Choose an exam" text="Pick the academic year, then search for the exam." /> : !list.data ? !list.error && <Skeleton variant="rounded" height={120} sx={{ borderRadius: '16px' }} /> : <>
      <Box sx={{ ...card(colors.violet, false), p: 2.5, mb: 2.5, display: 'grid', gridTemplateColumns: { xs: '1fr', md: '2fr 1fr' }, gap: 2 }}><CourseChooser courses={list.data.courses} value={course} onChange={c => { setCourse(c); setTab('Submitted'); setNotice(null); }} /></Box>
      {notice && <Alert severity={notice.severity || 'success'} onClose={() => setNotice(null)} sx={{ mb: 2, borderRadius: '12px' }}>{notice.text}</Alert>}
      {!course ? <Empty icon={MenuBookOutlined} title="Choose a course" text="All papers submitted against the orders for that course are listed here." /> : !data ? !error && <Skeleton variant="rounded" height={220} sx={{ borderRadius: '16px' }} /> : <>
        <Stack direction="row" gap={1} flexWrap="wrap" sx={{ mb: 2 }}>{[['Submitted', n('Submitted')], ['Accepted', n('Accepted')], ['Rejected', n('Rejected')], ['Not submitted', data.waiting.length]].map(([s, c]) => <TabChip key={s} on={tab === s} label={`${s} · ${c}`} onClick={() => setTab(s)} />)}</Stack>
        {tab === 'Not submitted' ? (!data.waiting.length ? <Empty icon={CheckCircleOutline} title="Everyone has submitted" /> : <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>{data.waiting.map(i => <Box key={i._id} sx={{ ...card(colors.amber), p: 2.25 }}><Typography sx={{ fontWeight: 800 }}>{i.name}</Typography><Typography variant="body2" color="text.secondary">{i.email} · {i.type}</Typography><Typography variant="body2" color="text.secondary">Due by {fmtDate(i.todate)}</Typography></Box>)}</Box>)
          : !shown.length ? <Empty icon={HowToVoteOutlined} title={`No ${tab.toLowerCase()} papers`} text={tab === 'Submitted' ? 'Papers waiting for a decision appear here.' : undefined} />
            : <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>{shown.map(p => <Box key={p._id} sx={{ ...card(statusColor(p.status)), p: 2.25 }}>
              <Stack direction="row" gap={1} flexWrap="wrap" sx={{ mb: 1 }}><Pill label={p.type} color={typeColor(p.type)} /><Pill label={p.status} color={statusColor(p.status)} />{p.invite && <Pill label={p.invite.type} color={colors.violet} />}{p.format && p.format !== 'bams' && <Pill label={p.formatlabel} color={colors.blue} />}{p.questions?.some(q => q.options.length) && <Pill icon={<KeyOutlined />} label={`${p.questions.filter(q => q.answer).length} of ${p.questions.filter(q => q.options.length).length} answers`} color={p.questions.some(noAnswer) ? colors.amber : colors.green} />}</Stack>
              <Typography sx={{ fontWeight: 800 }}>{p.name}</Typography><Typography variant="body2" color="text.secondary">{p.email}</Typography><Typography variant="body2" color="text.secondary">Submitted on {fmtDate(String(p.submittedAt || '').slice(0, 10))}{p.invite ? ` · order ${fmtDate(p.invite.fromdate)} – ${fmtDate(p.invite.todate)}` : ''}</Typography>{p.remark && <Alert severity="error" sx={{ mt: 1, borderRadius: '10px' }}>{p.remark}</Alert>}
              <Stack direction="row" gap={1} flexWrap="wrap" justifyContent="flex-end" sx={{ mt: 1.75 }}><Button sx={ghostSx} startIcon={<VisibilityOutlined />} aria-label={`View paper of ${p.name} ${p.type}`} disabled={!!busy} onClick={() => open(p)}>{busy === p._id ? 'Opening…' : 'View paper'}</Button>{actions(p)}</Stack>
            </Box>)}</Box>}
      </>}
    </>}
    {view && <Modal title={`${view.p.coursecode} ${view.p.type}`} subtitle={view.p.name} maxWidth="md" onClose={() => setView(null)} actions={<><Button sx={ghostSx} startIcon={<PrintOutlined />} onClick={() => printHtml(view[view.tab])}>{view.tab === 'key' ? 'Print answer key' : 'Print paper'}</Button><Box sx={{ flex: 1 }} />{actions(view.p)}</>}><PreviewTabs tab={view.tab} onChange={tab => setView(v => ({ ...v, tab }))} /><PaperFrame html={view[view.tab]} /></Modal>}
    {reject && <ReasonDialog title="Reject paper" subtitle={`${reject.coursecode} ${reject.type}`} text={`${reject.name} will see this reason and can change the paper and submit it again.`} label="Reason *" button="Reject" onClose={() => setReject(null)} onConfirm={reason => decide(reject, 'Reject', reason)} />}
  </Box>;
}
