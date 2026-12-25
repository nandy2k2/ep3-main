import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Alert, Box, Button, CardActionArea, Checkbox, IconButton, InputAdornment, LinearProgress, Pagination, Skeleton, Stack, TextField, ToggleButton, ToggleButtonGroup, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { AssignmentTurnedInOutlined, KeyOutlined, CheckCircle, Download, EditNoteOutlined, ErrorOutline, EventAvailableOutlined, GroupsOutlined, HourglassEmptyOutlined, LockOutlined, Refresh, Save, Search, Send, UploadFile } from '@mui/icons-material';
import { api, card, Cancel, tableSx, cellError, colors, countText, Crumbs, Empty, errorText, fmtDate, ghostSx, Hero, Modal, inputSx, patternText, Pill, readWorkbook, safeName, saveWorkbook, sectionTotal, solidSx, theme, Tiles } from './AyurvedaExamUi';

const PAGE = 'marks-entry';
const PER_PAGE = 50;
const r2 = n => Math.round(n * 100) / 100;
const fromServer = e => ({ absent: !!e?.absent, answers: Object.fromEntries(Object.entries(e?.answers || {}).map(([k, v]) => [k, String(v)])), total: e?.total === null || e?.total === undefined ? '' : String(e.total) });
const blank = () => ({ absent: false, answers: {}, total: '' });
// "Any N" sections count only the best N answers. Returns the answers that are left out of the total.
export function leftOut(answers, questions = []) {
  const by = {}, out = new Set();
  questions.forEach(q => { const v = answers[q.key]; if (q.attempt && v !== '' && v !== undefined && Number.isFinite(Number(v))) (by[q.section] = by[q.section] || { n: q.attempt, list: [] }).list.push([q.key, Number(v)]); });
  Object.values(by).forEach(({ n, list }) => list.sort((a, b) => b[1] - a[1]).slice(n).forEach(([k]) => out.add(k)));
  return out;
}
export const sumAnswers = (answers, questions) => { const skip = leftOut(answers, questions), vals = Object.entries(answers).filter(([k, v]) => !skip.has(k) && v !== '' && Number.isFinite(Number(v))); return vals.length ? r2(vals.reduce((t, [, v]) => t + Number(v), 0)) : ''; };
const nameOf = q => q.label || q.key;
export function entryState(entry, questions, mode, totalmarks, omr) {
  if (!entry || entry.absent) return { filled: !!entry?.absent, errors: 0 };
  if (mode === 'question') { const errors = questions.filter(q => cellError(entry.answers[q.key], q.max)).length; return { filled: questions.some(q => (entry.answers[q.key] ?? '') !== '' && omr?.[q.key] === undefined) || (!!omr && questions.every(q => omr[q.key] !== undefined)), errors }; }
  return { filled: entry.total !== '', errors: cellError(entry.total, totalmarks) ? 1 : 0 };
}
function createStore(entries) {
  const listeners = new Set();
  return { entries, dirty: false, subscribe: l => { listeners.add(l); return () => listeners.delete(l); }, emit() { listeners.forEach(l => l()); } };
}
function sheetStatus(p, today) {
  if (p.status === 'Finalised') return ['Finalised', colors.violet, LockOutlined];
  if (p.mine?.submitted) return ['Submitted', colors.green, CheckCircle];
  if (today < p.startdate) return [`Opens ${fmtDate(p.startdate)}`, colors.amber, HourglassEmptyOutlined];
  if (today > p.enddate) return ['Entry closed', colors.red, LockOutlined];
  return ['Open for entry', theme.main, EditNoteOutlined];
}

// ---------- One student row: keeps its own state so typing never re-renders the grid ----------
const cellSx = { '& input.mk': { width: 46, height: 32, border: '1px solid #dbe1ea', borderRadius: '8px', textAlign: 'center', font: 'inherit', fontSize: 14, fontVariantNumeric: 'tabular-nums', bgcolor: 'transparent', outline: 'none', transition: 'border-color .1s, box-shadow .1s' },
  '& input.mk:focus': { borderColor: theme.main, boxShadow: `0 0 0 3px ${alpha(theme.main, 0.16)}` }, '& input.mk.bad': { borderColor: colors.red, bgcolor: alpha(colors.red, 0.06), color: colors.red }, '& input.mk:disabled': { bgcolor: '#f8fafc', color: '#94a3b8' },
  '& input.mk.total': { width: 72 }, '& input.mk.extra:not(:focus)': { color: '#94a3b8', textDecoration: 'line-through', borderStyle: 'dashed' }, '& input.mk.omr:disabled': { bgcolor: alpha(colors.violet, 0.08), color: colors.violet, borderColor: alpha(colors.violet, 0.25) }, '& tr.open td': { bgcolor: '#e6f4f1 !important' }, '& .seat': { whiteSpace: 'nowrap' }, '& td.omrsum': { textAlign: 'center', fontWeight: '700 !important', color: `${colors.violet} !important` } };
const withOmr = (entry, omr) => (omr ? { ...(entry || blank()), answers: { ...entry?.answers, ...Object.fromEntries(Object.entries(omr).map(([k, v]) => [k, String(v)])) } } : entry);
export const MarksRow = memo(function MarksRow({ student, index, row, questions, mode, totalmarks, store, readOnly, allotted, omr, omrKeys, books, onBook, active }) {
  const [entry, setEntry] = useState(() => store.entries[student._id] || blank());
  const update = next => { store.entries[student._id] = next; store.dirty = true; setEntry(next); store.emit(); };
  const total = mode === 'question' ? sumAnswers(entry.answers, questions) : entry.total, extra = mode === 'question' ? leftOut(entry.answers, questions) : null;
  const off = readOnly || entry.absent;
  return <tr className={entry.absent ? 'ab' : active ? 'open' : undefined}>
    <td className="n">{index + 1}</td>
    <td className="reg">{student.regno}</td>
    <td className="name">{student.name}</td>
    {allotted ? <><td className="seat">{student.seatno || '—'}</td><td className="c"><Button size="small" disabled={!books?.length} onClick={() => onBook(student._id)} aria-label={`View answer sheet of ${student.regno}`} sx={{ textTransform: 'none', fontWeight: 700, color: theme.main, minWidth: 0, whiteSpace: 'nowrap', '&.Mui-disabled': { bgcolor: 'transparent !important', color: '#94a3b8 !important' } }}>{books?.length ? `View${books.length > 1 ? ` (${books.length})` : ''}` : 'No scan'}</Button></td></> : <td className="c"><Checkbox size="small" checked={entry.absent} disabled={readOnly} inputProps={{ 'aria-label': `${student.regno} absent` }} onChange={e => update({ ...entry, absent: e.target.checked })} /></td>}
    {omrKeys && <td className="omrsum">{omrKeys.reduce((t, k) => t + omr[k], 0)}</td>}
    {mode === 'question' ? questions.map((q, c) => { const v = entry.answers[q.key] ?? '', err = cellError(v, q.max), skip = !err && extra.has(q.key);
      return <td key={q.key} className="c"><Tooltip title={err || (skip ? 'Not counted: only the best answers of this section count' : '')} disableHoverListener={!err && !skip} disableFocusListener={!err && !skip}><input className={`mk${err ? ' bad' : ''}${skip ? ' extra' : ''}${omr?.[q.key] !== undefined ? ' omr' : ''}`} data-r={row} data-c={c} inputMode="decimal" aria-label={`${student.regno} question ${nameOf(q)}`} aria-invalid={!!err} disabled={off || omr?.[q.key] !== undefined} value={off && entry.absent ? '' : v}
        onChange={e => update({ ...entry, answers: { ...entry.answers, [q.key]: e.target.value.trim() } })} /></Tooltip></td>; })
      : (() => { const err = cellError(entry.total, totalmarks); return <td className="c"><Tooltip title={err} disableHoverListener={!err} disableFocusListener={!err}><input className={`mk total${err ? ' bad' : ''}`} data-r={row} data-c={0} inputMode="decimal" aria-label={`${student.regno} total`} aria-invalid={!!err} disabled={off} value={entry.absent ? '' : entry.total} onChange={e => update({ ...entry, total: e.target.value.trim() })} /></Tooltip></td>; })()}
    {mode === 'question' && <td className="tot">{entry.absent ? <Pill label="AB" color={colors.red} /> : total === '' ? '—' : total}</td>}
  </tr>;
});

const Progress = memo(function Progress({ store, students, questions, mode, totalmarks, omr, allotted }) {
  const [, tick] = useState(0);
  useEffect(() => store.subscribe(() => tick(t => t + 1)), [store]);
  let filled = 0, absent = 0, errors = 0;
  for (const s of students) { const e = store.entries[s._id]; if (e?.absent) absent++; const st = entryState(e, questions, mode, totalmarks, omr?.[s._id]); if (st.filled) filled++; errors += st.errors; }
  return <Stack direction="row" gap={1} flexWrap="wrap" alignItems="center">
    <Pill icon={<GroupsOutlined />} label={`${filled}/${students.length} entered`} color={filled === students.length ? colors.green : theme.main} />
    {!allotted && <Pill label={`${absent} absent`} color={colors.slate} />}
    {errors > 0 && <Pill icon={<ErrorOutline />} label={`${errors} cell${errors > 1 ? 's' : ''} to fix`} color={colors.red} />}
    {store.dirty && <Pill label="Unsaved changes" color={colors.amber} />}
  </Stack>;
});

const headNote = s => (s.choice ? 'OR' : s.attempt ? `any ${s.attempt}` : `${s.count} × ${s.marks}`);
const sectionHeads = list => list.map(s => <th key={s.no} colSpan={s.count} className="sec" style={s.part ? { whiteSpace: 'nowrap', height: 33, ...(s.choice ? { minWidth: 74 } : {}) } : undefined}>{s.part ? <Tooltip title={s.choice ? `${s.title}, ${s.marks} marks. One mark for the question answered: either the first or the OR question` : `${s.title}: ${countText(s)} × ${s.marks} marks`}><span style={{ color: 'inherit', fontWeight: 'inherit' }}>Q{s.no}{s.choice ? '' : ` · ${s.title}`} <span>({headNote(s)})</span></span></Tooltip> : <>Q{s.no} · {s.title} <span>({s.count} × {s.marks})</span></>}</th>);
// Right answers of the MCQs, as marked by the paper setter in the accepted question paper.
function AnswerKeyDialog({ papers, pattern, onClose }) {
  return <Modal title="MCQ right answers" subtitle="From the accepted question paper" maxWidth="md" onClose={onClose} actions={<Button variant="contained" sx={solidSx} onClick={onClose}>Close</Button>}>{papers.map((p, i) => <Box key={i} sx={{ mb: 2 }}><Typography sx={{ fontWeight: 800, mb: 1 }}>{p.type}</Typography>{pattern.filter(s => p.answers.some(a => a.section === s.no)).map(s => <Box key={s.no} sx={{ mb: 1.5 }}><Typography variant="caption" color="text.secondary">{s.part ? `Section ${s.part} · ` : ''}Q{s.no} {s.title}</Typography><Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(92px, 1fr))', gap: 1, mt: 0.5 }}>{p.answers.filter(a => a.section === s.no).map(a => <Stack key={a.no} direction="row" alignItems="center" justifyContent="space-between" sx={{ px: 1.25, py: 0.75, borderRadius: '10px', bgcolor: alpha(colors.green, 0.08) }}><Typography sx={{ fontSize: 13, color: 'text.secondary' }}>{a.no}</Typography><Typography sx={{ fontWeight: 800, color: colors.green }}>{a.answer}</Typography></Stack>)}</Box></Box>)}</Box>)}</Modal>;
}

// ---------- Excel template and upload ----------
function template(sheet, mode, allotted) {
  const { paper, exam, students, questions } = sheet, entries = sheet.store.entries;
  const head = ['Reg no', 'Student name', 'Absent (Yes/No)', ...(mode === 'question' ? questions.map(nameOf) : ['Total'])];
  const max = ['MAX MARKS', '', '', ...(mode === 'question' ? questions.map(q => q.max) : [paper.totalmarks])];
  const rows = students.map(s => { const e = entries[s._id] || blank(); return [s.regno, s.name, e.absent ? 'Yes' : 'No', ...(mode === 'question' ? questions.map(q => (e.answers[q.key] === undefined || e.answers[q.key] === '' ? '' : Number(e.answers[q.key]))) : [e.total === '' ? '' : Number(e.total)])]; });
  const cut = r => (allotted ? r.filter((_, i) => i !== 2) : r);
  saveWorkbook([
    { name: 'Marks', rows: [head, max, ...rows].map(cut), widths: cut([16, 28, 14, ...head.slice(3).map(() => 7)]) },
    { name: 'Instructions', rows: [[`${paper.course} (${paper.coursecode})`], [`${exam?.title || ''} ${exam ? `${exam.month} ${exam.year}` : ''}`], [''], ['Fill one row per student. Do not change Reg no or the column headings.'], ['Leave a cell blank if not yet marked. Use whole or half marks only.'], ...(allotted ? [] : [['Write Yes in Absent for absent students.']]), ['The MAX MARKS row is for reference and is ignored on upload.'], ...paper.pattern.filter(s => s.attempt).map(s => [`Question ${s.no}: any ${s.attempt} of ${s.count}. If more are marked, only the best ${s.attempt} count.`]), ...paper.pattern.filter(s => s.choice).map(s => [`Question ${s.no}: enter the marks of the question the student answered, either the first or the OR question.`])], widths: [90] }
  ], `${safeName(paper.coursecode)}_${sheet.slot ? `examiner${sheet.slot}` : 'recheck'}_${mode === 'question' ? 'questionwise' : 'total'}.xlsx`);
}
export function parseUpload(rows, { students, questions, mode, totalmarks }) {
  const head = (rows[0] || []).map(h => String(h).trim().toLowerCase());
  const col = name => head.indexOf(name);
  const reg = head.findIndex(h => /^reg/.test(h)), ab = head.findIndex(h => /^absent/.test(h));
  if (reg < 0) return { applied: {}, errors: ['The first row must have a Reg no column. Download the template and fill that.'] };
  const qcols = questions.map(q => [q, Math.max(col(q.key), col(nameOf(q)))]), tcol = col('total');
  if (mode === 'question' && !qcols.some(([, i]) => i >= 0)) return { applied: {}, errors: [tcol >= 0 ? 'This file has a Total column only. Switch to Total marks, or download the question-wise template.' : 'No question columns (1.1, 1.2 …) were found.'] };
  if (mode === 'total' && tcol < 0) return { applied: {}, errors: ['No Total column was found. Switch to Question-wise, or download the total marks template.'] };
  const byReg = new Map(students.map(s => [String(s.regno).trim().toLowerCase(), s]));
  const applied = {}, errors = [];
  rows.slice(1).forEach((r, i) => {
    const regno = String(r[reg] ?? '').trim(), line = i + 2;
    if (!regno || /^max marks$/i.test(regno)) return;
    const st = byReg.get(regno.toLowerCase());
    if (!st) { errors.push(`Row ${line}: Reg no ${regno} is not in this course`); return; }
    if (applied[st._id]) { errors.push(`Row ${line}: Reg no ${regno} appears more than once`); return; }
    const absent = ab >= 0 && /^(y|yes|ab|absent)$/i.test(String(r[ab]).trim());
    const entry = { absent, answers: {}, total: '' }, bad = [];
    if (!absent) {
      if (mode === 'question') qcols.forEach(([q, c]) => { if (c < 0) return; const v = String(r[c] ?? '').trim(); if (v === '') return; const err = cellError(v, q.max); if (err) bad.push(`${nameOf(q)} ${err.toLowerCase()}`); else entry.answers[q.key] = v; });
      else { const v = String(r[tcol] ?? '').trim(); const err = cellError(v, totalmarks); if (err) bad.push(`total ${err.toLowerCase()}`); else entry.total = v; }
    }
    if (bad.length) errors.push(`Row ${line} (${regno}): ${bad.join(', ')}`); else applied[st._id] = entry;
  });
  return { applied, errors };
}

// ---------- Sheet ----------
function Sheet({ paperId, onBack, client, pageKey, allotted, Viewer }) {
  const [sheet, setSheet] = useState(null), [error, setError] = useState(''), [notice, setNotice] = useState(null), [mode, setMode] = useState('question'), [gridKey, setGridKey] = useState(0), [search, setSearch] = useState(''), [page, setPage] = useState(1), [busy, setBusy] = useState(false), [dialog, setDialog] = useState(null), [book, setBook] = useState(null);
  const fileRef = useRef(null);
  const load = useCallback(async () => {
    setError('');
    try {
      const data = await client(pageKey, `/sheet/${paperId}`);
      const entries = Object.fromEntries(Object.entries(data.sheet.entries || {}).map(([id, e]) => [id, fromServer(e)]));
      Object.entries(data.omr || {}).forEach(([id, o]) => { entries[id] = withOmr(entries[id], o); });
      setSheet({ ...data, store: createStore(entries) }); setMode(data.sheet.mode === 'total' ? 'total' : 'question'); setGridKey(k => k + 1);
    } catch (err) { setError(errorText(err)); }
  }, [paperId, client, pageKey]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { const warn = e => { if (sheet?.store.dirty) { e.preventDefault(); e.returnValue = ''; } }; window.addEventListener('beforeunload', warn); return () => window.removeEventListener('beforeunload', warn); }, [sheet]);
  const filtered = useMemo(() => { const q = search.trim().toLowerCase(); return (sheet?.students || []).filter(s => !q || `${s.regno} ${s.name}`.toLowerCase().includes(q)); }, [sheet, search]);
  const shown = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  if (error) return <Alert severity="error" sx={{ borderRadius: '12px' }} action={<Button onClick={load}>Retry</Button>}>{error}</Alert>;
  if (!sheet) return <Stack gap={2}><Skeleton variant="rounded" height={110} sx={{ borderRadius: '18px' }} /><Skeleton variant="rounded" height={420} sx={{ borderRadius: '16px' }} /></Stack>;
  const { paper, exam, students, questions, store, slot, omr } = sheet, hasOmr = Object.keys(omr || {}).length > 0, label = slot ? `Examiner ${slot}` : 'Rechecking';
  // Once every answer book has OMR marks, those locked questions shrink to one column so the examiner starts at the first question to mark.
  const omrKeys = hasOmr && students.length > 0 && students.every(s => omr[s._id]) && questions.some(q => omr[students[0]._id][q.key] === undefined) ? Object.keys(omr[students[0]._id]) : null, columns = omrKeys ? questions.filter(q => !omrKeys.includes(q.key)) : questions, noOmr = hasOmr ? students.filter(s => !omr[s._id]).length : 0;
  const readOnly = !sheet.open || sheet.sheet.submitted;
  const lockReason = paper.status === 'Finalised' ? 'This course is finalised. Marks can no longer be changed.' : sheet.sheet.submitted ? 'You have submitted this sheet. Ask the exam office to unlock it if a correction is needed.' : !sheet.open ? `Marks entry for this course is open from ${fmtDate(paper.startdate)} to ${fmtDate(paper.enddate)}.` : '';
  const counts = () => { let blanks = 0, errors = 0; for (const s of students) { const st = entryState(store.entries[s._id], questions, mode, paper.totalmarks, omr?.[s._id]); if (!st.filled) blanks++; errors += st.errors; } return { blanks, errors }; };
  const switchMode = (_, next) => {
    if (!next || next === mode) return;
    if (next === 'total') for (const [id, e] of Object.entries(store.entries)) { if (!e.absent && e.total === '' && Object.keys(e.answers).length) store.entries[id] = { ...e, total: String(sumAnswers(e.answers, questions)) }; }
    else if (Object.values(store.entries).some(e => !e.absent && e.total !== '' && !Object.values(e.answers).some(v => v !== ''))) { setDialog({ kind: 'mode' }); return; }
    store.dirty = true; setMode(next); setGridKey(k => k + 1);
  };
  const save = async submit => {
    const { blanks, errors } = counts();
    if (errors) { setNotice({ severity: 'error', text: `Fix the ${errors} highlighted cell${errors > 1 ? 's' : ''} before saving.` }); return; }
    if (submit && blanks) { setNotice({ severity: 'error', text: `${blanks} student${blanks > 1 ? 's have' : ' has'} no marks. ${allotted ? 'Enter marks for every answer book before submitting.' : 'Enter marks or tick Absent for every student before submitting.'}` }); setDialog(null); return; }
    setBusy(true); setNotice(null);
    try {
      const rows = students.map(s => { const e = store.entries[s._id] || blank(); return { studentid: s._id, regno: s.regno, absent: e.absent, answers: e.answers, total: e.total }; });
      const res = await client(pageKey, `/sheet/${paperId}/save`, { mode, rows, submit, revision: sheet.sheet.revision });
      store.dirty = false;
      setSheet(sh => ({ ...sh, sheet: res.sheet })); store.emit();
      setNotice({ severity: 'success', text: submit ? (slot === 0 ? 'Rechecking marks submitted. They now replace the original marks on the marksheet.' : 'Marks submitted. The exam office can now compare and finalise them.') : 'Marks saved as draft.' }); setDialog(null);
    } catch (err) { setNotice({ severity: 'error', text: errorText(err) }); }
    setBusy(false);
  };
  const upload = async file => {
    try {
      const { applied, errors } = parseUpload(await readWorkbook(file), { students, questions, mode, totalmarks: paper.totalmarks });
      if (allotted) Object.keys(applied).forEach(id => { applied[id] = withOmr({ ...applied[id], absent: false }, omr?.[id]); });
      Object.assign(store.entries, applied); if (Object.keys(applied).length) store.dirty = true;
      setGridKey(k => k + 1); store.emit();
      setDialog({ kind: 'upload', applied: Object.keys(applied).length, errors });
    } catch (err) { setDialog({ kind: 'upload', applied: 0, errors: [`Could not read the file: ${errorText(err)}`] }); }
  };
  const keys = e => {
    if (!['Enter', 'ArrowDown', 'ArrowUp'].includes(e.key) || e.target.tagName !== 'INPUT' || !e.target.dataset.r) return;
    e.preventDefault();
    const r = Number(e.target.dataset.r) + (e.key === 'ArrowUp' ? -1 : 1);
    e.currentTarget.querySelector(`input[data-r="${r}"][data-c="${e.target.dataset.c}"]`)?.focus();
  };
  const sections = paper.pattern, shownSections = sections.filter(s => columns.some(q => q.key.startsWith(`${s.no}.`))), parts = [...new Set(sections.map(s => s.part).filter(Boolean))], span = mode === 'question' ? (parts.length ? 3 : 2) : 1, anyOf = sections.some(s => s.attempt), keys_ = sheet.answerKeys || [];
  return <Box>
    <Crumbs items={[{ label: 'My courses', onClick: onBack }, { label: `${paper.course} (${paper.coursecode})` }]} />
    <Box sx={{ ...card(theme.main, false), p: 2.5, mb: 2 }}>
      <Stack direction={{ xs: 'column', md: 'row' }} gap={2} alignItems={{ md: 'center' }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Stack direction="row" gap={1} sx={{ mb: 0.75 }} flexWrap="wrap"><Pill label={label} color={colors.violet} /><Pill label={paper.coursecode} color={theme.main} /><Pill label={`${paper.programcode} · Sem ${paper.semester}`} color={colors.blue} /><Pill label={`${paper.totalmarks} marks`} color={colors.slate} /></Stack>
          <Typography sx={{ fontWeight: 800, fontSize: 20 }}>{paper.course}</Typography>
          <Typography color="text.secondary" sx={{ fontSize: 13.5 }}>{exam?.title} · {exam?.month} {exam?.year} · Entry {fmtDate(paper.startdate)} – {fmtDate(paper.enddate)} · {patternText(paper.pattern)}</Typography>
        </Box>
        <ToggleButtonGroup exclusive size="small" value={mode} onChange={switchMode} disabled={readOnly || hasOmr} sx={{ '& .MuiToggleButton-root': { textTransform: 'none', fontWeight: 700, px: 2, borderRadius: '10px' }, '& .MuiToggleButton-root.Mui-disabled:not(.Mui-selected)': { bgcolor: 'transparent !important', color: '#94a3b8 !important' }, '& .Mui-selected': { bgcolor: `${alpha(theme.main, 0.12)} !important`, color: `${theme.main} !important` } }}>
          <ToggleButton value="question">Question-wise</ToggleButton><ToggleButton value="total">Total marks</ToggleButton>
        </ToggleButtonGroup>
      </Stack>
    </Box>
    {lockReason && <Alert icon={<LockOutlined />} severity={sheet.sheet.submitted ? 'success' : 'info'} sx={{ mb: 2, borderRadius: '12px' }}>{lockReason}</Alert>}
    {hasOmr && !readOnly && <Alert severity="info" sx={{ mb: 2, borderRadius: '12px' }}>Marks shown in violet come from the OMR sheet and cannot be changed here. Enter the other questions.{noOmr > 0 && ` ${noOmr} answer book(s) have no OMR marks yet, so enter all questions for those.`}</Alert>}
    {anyOf && !readOnly && mode === 'question' && <Alert severity="info" sx={{ mb: 2, borderRadius: '12px' }}>In “any three” questions, only the best three answers count. An extra answer is crossed out and left out of the total. For an OR question, enter the marks of the one the student answered.</Alert>}
    {notice && <Alert severity={notice.severity} onClose={() => setNotice(null)} sx={{ mb: 2, borderRadius: '12px' }}>{notice.text}</Alert>}
    <Stack direction={{ xs: 'column', md: 'row' }} gap={1.5} alignItems={{ md: 'center' }} flexWrap="wrap" sx={{ mb: 1.5 }}>
      <Progress key={`${gridKey}-${mode}`} store={store} students={students} questions={questions} mode={mode} totalmarks={paper.totalmarks} omr={omr} allotted={allotted} />
      <Box sx={{ flex: 1 }} />
      <Stack direction="row" gap={1.25} alignItems="center" sx={{ ml: { md: 'auto' } }}>
        <TextField size="small" placeholder="Find student" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} sx={{ ...inputSx, width: 190 }} InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment> }} />
        {sheet.solutions?.length > 0 && <Button sx={ghostSx} startIcon={<AssignmentTurnedInOutlined />} onClick={() => setBook('solution')}>Solution</Button>}
        {keys_.length > 0 && <Button sx={ghostSx} startIcon={<KeyOutlined />} onClick={() => setDialog({ kind: 'key' })}>MCQ answers</Button>}
        <Button sx={ghostSx} startIcon={<Download />} onClick={() => template(sheet, mode, allotted)}>Excel template</Button>
        <Button sx={ghostSx} startIcon={<UploadFile />} disabled={readOnly} onClick={() => fileRef.current?.click()}>Upload Excel</Button>
      </Stack>
      <input ref={fileRef} type="file" hidden accept=".xlsx,.xls,.csv" data-testid="marks-upload" onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) upload(f); }} />
    </Stack>
    <Box sx={book ? { display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1fr) minmax(0, 1fr)' }, gap: 2, alignItems: 'start' } : undefined}>
    {!students.length ? <Empty icon={GroupsOutlined} title="No students found" text={`No users with role Student have program code ${paper.programcode} and semester ${paper.semester}. Ask the exam office to check the course details.`} /> :
      <Box onKeyDown={keys} sx={{ ...card(theme.main, false), '&:before': { display: 'none' }, overflow: 'auto', maxHeight: '64vh', ...cellSx,
        '& table': { borderCollapse: 'separate', borderSpacing: 0, width: '100%', fontSize: 14 }, '& th, & td': { borderBottom: '1px solid #eef2f7', px: 0.75, py: 0.6, whiteSpace: 'nowrap', bgcolor: 'background.paper' },
        '& thead th': { position: 'sticky', zIndex: 2, fontSize: 12, fontWeight: 800, color: '#475569', bgcolor: '#f8fafc' }, '& thead tr:first-of-type th': { top: 0 }, '& thead tr:nth-of-type(2) th': { top: 33 }, '& thead tr:nth-of-type(3) th': { top: 66 }, '& thead .part': { color: `${theme.main} !important` },
        ...tableSx, '& .n': { color: '#94a3b8 !important', width: 36 }, '& .reg': { fontWeight: '700 !important', position: 'sticky', left: 0, zIndex: 1, textAlign: 'left !important' }, '& .name': { minWidth: 180, maxWidth: 240, overflow: 'hidden', textOverflow: 'ellipsis', textAlign: 'left !important' },
        '& .tot': { fontWeight: '800 !important', color: `${theme.main} !important`, minWidth: 72, position: 'sticky', right: 0, zIndex: 1, boxShadow: '-8px 0 10px -8px rgba(15,23,42,.22)' },
        '& tbody .reg, & tbody .tot': { backgroundColor: '#fff !important' }, '& thead .reg, & thead .tot': { backgroundColor: '#f8fafc !important', zIndex: 3 }, '& tr.ab td.reg, & tr.ab td.tot': { backgroundColor: '#fef7f7 !important' }, '& .sec': { borderLeft: '2px solid #e2e8f0', textAlign: 'left !important', paddingLeft: '12px !important' }, '& .sec span': { fontWeight: 600, color: '#94a3b8' }, '& tr.ab td': { bgcolor: alpha(colors.red, 0.03) }, '& tbody tr:hover td': { bgcolor: alpha(theme.main, 0.035) }, ...(book ? { '& .seat': { display: 'none' }, '& .name': { minWidth: 96, maxWidth: 112, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', textAlign: 'left !important' } } : {}) }}>
        <table>
          <thead>
            <tr><th rowSpan={span}>#</th><th className="reg" rowSpan={span}>Reg no</th><th className="name" rowSpan={span}>Student</th>{allotted ? <><th className="seat" rowSpan={span}>Seat no</th><th rowSpan={span}>Answer sheet</th></> : <th rowSpan={span}>Absent</th>}
              {omrKeys && <th rowSpan={span} style={{ color: colors.violet }}><Tooltip title="Marks from the OMR sheet"><span>OMR /{questions.filter(q => omrKeys.includes(q.key)).reduce((t, q) => t + q.max, 0)}</span></Tooltip></th>}
              {mode === 'question' ? (parts.length ? parts.map(p => { const list = shownSections.filter(s => s.part === p); return list.length ? <th key={p} colSpan={list.reduce((t, s) => t + s.count, 0)} className="sec part" style={{ height: 33 }}>Section {p} <span>[{sections.filter(s => s.part === p).reduce((t, s) => t + sectionTotal(s), 0)} marks]</span></th> : null; }) : sectionHeads(shownSections)) : <th>Total (out of {paper.totalmarks})</th>}
              {mode === 'question' && <th className="tot" rowSpan={span}>Total /{paper.totalmarks}</th>}</tr>
            {mode === 'question' && parts.length > 0 && <tr>{sectionHeads(shownSections)}</tr>}
            {mode === 'question' && <tr>{columns.map(q => <th key={q.key}><Tooltip title={`Maximum ${q.max}`}><span>{nameOf(q)}</span></Tooltip></th>)}</tr>}
          </thead>
          <tbody key={`${gridKey}-${mode}`}>{shown.map((s, i) => <MarksRow key={s._id} student={s} index={(page - 1) * PER_PAGE + i} row={i} questions={columns} omrKeys={omrKeys} mode={mode} totalmarks={paper.totalmarks} store={store} readOnly={readOnly} allotted={allotted} omr={omr?.[s._id]} books={sheet.books?.[s._id]} onBook={setBook} active={book === s._id} />)}</tbody>
        </table>
        {!shown.length && <Typography color="text.secondary" sx={{ p: 3, textAlign: 'center' }}>No student matches “{search}”.</Typography>}
      </Box>}
    {book && Viewer && <Viewer page={pageKey} students={students} books={sheet.books || {}} solutions={sheet.solutions || []} current={book} onChange={setBook} onClose={() => setBook(null)} />}
    </Box>
    {students.length > 0 && <>
      <Stack direction={{ xs: 'column', sm: 'row' }} gap={1.5} alignItems="center" sx={{ mt: 2 }}>
        {filtered.length > PER_PAGE && <Pagination count={Math.ceil(filtered.length / PER_PAGE)} page={page} onChange={(_, p) => setPage(p)} shape="rounded" />}
        <Typography variant="caption" color="text.secondary">Tip: Enter or ↓ moves to the next student, Tab moves to the next question.</Typography>
        <Box sx={{ flex: 1 }} />
        <Tooltip title="Reload saved marks"><span><IconButton aria-label="Reload" onClick={load} disabled={busy}><Refresh /></IconButton></span></Tooltip>
        <Button sx={ghostSx} startIcon={<Save />} disabled={readOnly || busy} onClick={() => save(false)}>{busy ? 'Saving…' : 'Save draft'}</Button>
        <Button variant="contained" sx={solidSx} startIcon={<Send />} disabled={readOnly || busy} onClick={() => setDialog({ kind: 'submit' })}>Submit marks</Button>
      </Stack>
    </>}
    {dialog?.kind === 'key' && <AnswerKeyDialog papers={keys_} pattern={paper.pattern} onClose={() => setDialog(null)} />}
    {dialog?.kind === 'submit' && <Modal title="Submit marks" subtitle={`${paper.course} · ${label}`} onClose={() => setDialog(null)} actions={<><Cancel onClick={() => setDialog(null)} /><Button variant="contained" sx={solidSx} disabled={busy} onClick={() => save(true)}>{busy ? 'Submitting…' : 'Submit'}</Button></>}>
      <Typography>After you submit, the marks are locked and sent to the exam office. Only the exam office can unlock them for a correction.</Typography>
    </Modal>}
    {dialog?.kind === 'mode' && <Modal title="Switch to question-wise?" subtitle="Marks entry mode" onClose={() => setDialog(null)} actions={<><Cancel onClick={() => setDialog(null)} /><Button variant="contained" sx={solidSx} onClick={() => { for (const [id, e] of Object.entries(store.entries)) if (!e.absent) store.entries[id] = { ...e, total: '' }; store.dirty = true; setMode('question'); setGridKey(k => k + 1); setDialog(null); }}>Switch</Button></>}>
      <Typography>Some students have only a total. In question-wise mode the total is worked out from the questions, so those totals will be cleared.</Typography>
    </Modal>}
    {dialog?.kind === 'upload' && <Modal title="Excel upload" subtitle="Bulk upload" onClose={() => setDialog(null)} actions={<Button variant="contained" sx={solidSx} onClick={() => setDialog(null)}>Done</Button>}>
      <Alert severity={dialog.applied ? 'success' : 'warning'} sx={{ mb: 2, borderRadius: '12px' }}>{dialog.applied} student row{dialog.applied === 1 ? '' : 's'} filled in the sheet. Check them, then click Save draft.</Alert>
      {dialog.errors.length > 0 && <><Typography sx={{ fontWeight: 800, mb: 1 }}>{dialog.errors.length} row{dialog.errors.length > 1 ? 's were' : ' was'} skipped</Typography>
        <Box sx={{ maxHeight: 240, overflow: 'auto', p: 1.5, borderRadius: '12px', bgcolor: alpha(colors.red, 0.05) }}>{dialog.errors.slice(0, 200).map(e => <Typography key={e} sx={{ fontSize: 13, color: colors.red }}>• {e}</Typography>)}</Box></>}
    </Modal>}
  </Box>;
}

// ---------- My courses ----------
export default function ExamAyurvedaMarksEntry({ client = api, pageKey = PAGE, eyebrow, title = 'My marks entry', subtitle = 'Only the courses where you are an examiner are shown here.', emptyText = 'When the exam office makes you examiner 1, 2 or 3 for a course, it appears here.', allotted = false, Viewer }) {
  const [params, setParams] = useSearchParams();
  const paperId = params.get('paper');
  const [data, setData] = useState(null), [error, setError] = useState('');
  const load = useCallback(() => { setError(''); return client(pageKey, '/mine').then(setData).catch(err => setError(errorText(err))); }, [client, pageKey]);
  useEffect(() => { if (!paperId) load(); }, [load, paperId]);
  if (paperId) return <Sheet client={client} pageKey={pageKey} allotted={allotted} Viewer={Viewer} paperId={paperId} onBack={() => setParams({})} />;
  const papers = data?.papers || [], t = data?.today;
  const tiles = [
    { label: 'Courses assigned to me', value: data ? papers.length : '—', icon: AssignmentTurnedInOutlined, color: colors.blue },
    { label: 'Open for entry now', value: papers.filter(p => p.open && !p.mine?.submitted).length, icon: EventAvailableOutlined, color: theme.main },
    { label: 'Submitted', value: papers.filter(p => p.mine?.submitted).length, icon: CheckCircle, color: colors.green },
    { label: allotted ? 'Answer books left' : 'Students still blank', value: papers.filter(p => !p.mine?.submitted).reduce((n, p) => n + Math.max(0, p.students - (p.mine?.entered || 0)), 0), icon: HourglassEmptyOutlined, color: colors.amber }
  ];
  return <Box>
    <Hero icon={EditNoteOutlined} eyebrow={eyebrow} title={title} subtitle={subtitle} />
    {error && <Alert severity="error" sx={{ mb: 2, borderRadius: '12px' }} action={<Button onClick={load}>Retry</Button>}>{error}</Alert>}
    {data?.elsewhere?.length > 0 && <Alert severity="info" sx={{ mb: 2, borderRadius: '12px' }}>You also have {data.elsewhere.map(e => `${e.courses} course(s) on ${e.title}`).join(' and ')}. Open that page from the menu.</Alert>}
    <Tiles tiles={tiles} />
    {!data ? <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr', lg: '1fr 1fr 1fr' }, gap: 2.5 }}>{[0, 1, 2].map(i => <Skeleton key={i} variant="rounded" height={210} sx={{ borderRadius: '16px' }} />)}</Box>
      : !papers.length ? <Empty icon={AssignmentTurnedInOutlined} title="No courses assigned to you" text={emptyText} />
        : <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr', lg: '1fr 1fr 1fr' }, gap: 2.5 }}>{papers.map(p => { const [label, color, Icon] = sheetStatus(p, t), pct = p.students ? ((p.mine?.entered || 0) / p.students) * 100 : 0;
          return <Box key={p._id} sx={card(color)}><CardActionArea aria-label={`Open ${p.course}`} onClick={() => setParams({ paper: p._id })} sx={{ p: 2.5 }}>
            <Stack direction="row" gap={1} sx={{ mb: 1.25 }} flexWrap="wrap"><Pill icon={<Icon />} label={label} color={color} /><Pill label={p.slot ? `Examiner ${p.slot}` : 'Rechecking'} color={colors.violet} /></Stack>
            <Typography sx={{ fontWeight: 800, fontSize: 18 }}>{p.course}</Typography>
            <Typography color="text.secondary" sx={{ fontSize: 13.5, mb: 2 }}>{p.coursecode} · {p.programcode} Sem {p.semester} · {p.exam?.title} {p.exam ? `${p.exam.month} ${p.exam.year}` : ''}</Typography>
            <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.75 }}><Typography sx={{ fontSize: 13, fontWeight: 700 }}>{p.mine?.entered || 0} of {p.students} {allotted ? 'answer books' : 'students'}</Typography><Typography sx={{ fontSize: 13, color: 'text.secondary' }}>Till {fmtDate(p.enddate)}</Typography></Stack>
            <LinearProgress variant="determinate" value={pct} sx={{ height: 7, borderRadius: 9, bgcolor: alpha(color, 0.12), '& .MuiLinearProgress-bar': { bgcolor: color, borderRadius: 9 } }} />
          </CardActionArea></Box>; })}</Box>}
  </Box>;
}
