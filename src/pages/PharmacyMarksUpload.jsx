// Bulk upload for one marks entry sheet: a template with the assigned students, then a checked preview before saving.
import React, { memo, useRef, useState } from 'react';
import { Alert, Avatar, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, IconButton, LinearProgress, Stack, Switch, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { CheckCircle, Close, CloudUpload, Download, ErrorOutline, UploadFile } from '@mui/icons-material';
import * as XLSX from 'xlsx';
import { errorText, plural, pmSend, round2 } from './PharmacyMarksShared';

// '' = blank; otherwise a number between 0 and max with at most 2 decimals.
export const cellError = (v, max) => {
  if (v === '' || v == null) return '';
  const n = Number(v);
  if (!Number.isFinite(n)) return 'Not a number';
  if (n < 0) return 'Below 0';
  if (n > max) return `Above ${max}`;
  if (round2(n) !== n) return 'Max 2 decimals';
  return '';
};
export const subTotal = list => round2(list.reduce((t, v) => t + (v === '' || !Number.isFinite(Number(v)) ? 0 : Number(v)), 0));

export const REGNO = 'Enrollment no', STUDENT = 'Student';
const SHEET = 'Marks', GUIDE = 'How to fill', FILE_KEY = 'File key (do not change)';
const MAX_SIZE = 5 * 1024 * 1024;
const text = v => (v == null ? '' : String(v).trim());
const norm = v => text(v).toLowerCase().replace(/\s+/g, ' ');

// One entry per question column, in the order shown on screen. Two sub-components with one name get a number.
export function markColumns(subs) {
  const seen = {};
  return subs.flatMap(s => {
    const key = norm(s.name); seen[key] = (seen[key] || 0) + 1;
    const name = seen[key] > 1 ? `${text(s.name)} (${seen[key]})` : text(s.name);
    return Array.from({ length: s.questions }, (_, q) => ({ subid: s._id, q, header: `${name} Q${q + 1}` }));
  });
}

export function templateRows(students, subs, current) {
  const cols = markColumns(subs);
  return [[REGNO, STUDENT, ...cols.map(c => c.header)],
    ...students.map(st => [st.regno, st.student || '', ...cols.map(c => { const v = current(st.regno)[c.subid][c.q]; return v === '' || !Number.isFinite(Number(v)) ? '' : Number(v); })])];
}
export function guideRows(a, subs) {
  const cols = markColumns(subs);
  return [
    ['How to fill the Marks sheet'],
    ['1. Type marks beside each student. Do not change the enrollment numbers or the headings.'],
    ['2. Leave a question blank if it was not answered. Type 0 only when the mark is zero.'],
    ['3. Marks can have up to 2 decimals. The total of a sub-component cannot be more than its full marks.'],
    [],
    ['Course', `${text(a.course)} (${text(a.coursecode)})`], ['Exam', `${text(a.exam)} (${text(a.examcode)})`], ['Set', a.mode || 'Regular'], [FILE_KEY, text(a._id)],
    [],
    ['Sub-component', 'Questions', 'Full marks'], ...subs.map(s => [s.name, s.questions, s.fullmarks]),
    [],
    ['Sample (this sheet is not uploaded)'],
    [REGNO, STUDENT, ...cols.map(c => c.header)],
    ...[['SAMPLE-1', 'Asha Sample', 0.8], ['SAMPLE-2', 'Ravi Sample', 0.6]].map(([r, n, part]) => [r, n, ...cols.map(c => { const s = subs.find(x => x._id === c.subid); return Math.floor(s.fullmarks * part / s.questions); })])
  ];
}
export function downloadTemplate({ assignment: a, subs, students, current }) {
  const book = XLSX.utils.book_new(), rows = templateRows(students, subs, current), sheet = XLSX.utils.aoa_to_sheet(rows), guide = XLSX.utils.aoa_to_sheet(guideRows(a, subs));
  sheet['!cols'] = rows[0].map((h, i) => ({ wch: i === 0 ? 20 : i === 1 ? 28 : Math.max(10, h.length + 2) }));
  guide['!cols'] = [{ wch: 30 }, { wch: 30 }];
  XLSX.utils.book_append_sheet(book, sheet, SHEET); XLSX.utils.book_append_sheet(book, guide, GUIDE);
  XLSX.writeFile(book, `Marks ${a.coursecode} ${a.componentcode} ${a.examcode}${a.mode === 'Remedial' ? ' Remedial' : ''}.xlsx`.replace(/[\\/:*?"<>|]+/g, '-'));
}

// The file key is only in files made from the template; a plain list with the same headings is accepted too.
export function readBook(book) {
  const aoa = name => XLSX.utils.sheet_to_json(book.Sheets[name], { header: 1, raw: true, defval: '', blankrows: true });
  const find = name => book.SheetNames.find(n => norm(n) === norm(name));
  const guide = find(GUIDE), key = guide ? text(aoa(guide).find(r => text(r[0]) === FILE_KEY)?.[1]) : '';
  return { key, rows: aoa(find(SHEET) || book.SheetNames[0]) };
}

// Compares the file with the sheet. A blank cell keeps the present mark unless clearBlank is on.
export function checkUpload({ rows, key }, { assignment, subs, students, current, clearBlank }) {
  if (key && key !== String(assignment._id)) throw new Error('This file was made for another marks entry. Download the template of this one.');
  const top = rows.slice(0, 10).findIndex(r => r.some(c => norm(c) === norm(REGNO)));
  if (top < 0) throw new Error(`The heading "${REGNO}" was not found. Use the template.`);
  const heads = rows[top].map(norm), cols = markColumns(subs).map(c => ({ ...c, at: heads.indexOf(norm(c.header)) })), used = cols.filter(c => c.at >= 0);
  const twice = heads.find((h, i) => h && heads.indexOf(h) !== i);
  if (twice) throw new Error(`The heading "${rows[top][heads.indexOf(twice)]}" is in the file twice.`);
  if (!used.length) throw new Error('No question columns were found. Use the template.');
  const at = heads.indexOf(norm(REGNO)), known = new Map(students.map(s => [norm(s.regno), s])), first = new Map();
  const out = { save: [], errors: [], same: 0, blank: 0, missing: cols.filter(c => c.at < 0).map(c => c.header) };
  rows.slice(top + 1).forEach((r, i) => {
    if (r.every(c => text(c) === '')) return;
    const row = top + i + 2, regno = text(r[at]), st = known.get(norm(regno)), bad = m => out.errors.push({ row, regno: regno || '–', student: st?.student || '', message: m });
    if (!regno) { bad('Enrollment no is blank'); return; }
    if (!st) { bad('Not in this student list'); return; }
    if (first.has(st.regno)) { bad(`Repeated, already in row ${first.get(st.regno)}`); return; }
    first.set(st.regno, row);
    const now = current(st.regno), next = Object.fromEntries(subs.map(s => [s._id, [...now[s._id]]])), issues = [];
    let filled = 0, changed = 0;
    for (const c of used) {
      const v = text(r[c.at]);
      if (v !== '') filled++; else if (!clearBlank) continue;
      const e = cellError(v, subs.find(s => s._id === c.subid).fullmarks);
      if (e) { issues.push(`${c.header}: ${e.toLowerCase()} (${v})`); continue; }
      const old = next[c.subid][c.q];
      if (v === '' ? old !== '' : old === '' || Number(old) !== Number(v)) { next[c.subid][c.q] = v === '' ? '' : String(Number(v)); changed++; }
    }
    if (!issues.length) for (const s of subs) {
      const e = next[s._id].some(v => cellError(v, s.fullmarks)), total = subTotal(next[s._id]);
      if (e) issues.push(`${s.name}: correct the mark in red on the screen first`); else if (total > s.fullmarks) issues.push(`${s.name}: total ${total} is above ${s.fullmarks}`);
    }
    if (issues.length) bad(issues.join('; ')); else if (changed) out.save.push({ row, regno: st.regno, student: st.student, marks: next, changed }); else if (filled) out.same++; else out.blank++;
  });
  return out;
}

const Step = ({ n, title, children, color }) => (
  <Box sx={{ flex: 1, minWidth: 0, p: 2.25, borderRadius: '16px', border: '1px solid', borderColor: 'divider', display: 'flex', flexDirection: 'column', gap: 1.25 }}>
    <Stack direction="row" gap={1} alignItems="center"><Avatar sx={{ width: 26, height: 26, fontSize: 13, fontWeight: 800, bgcolor: alpha(color, 0.14), color }}>{n}</Avatar><Typography fontWeight={800}>{title}</Typography></Stack>
    {children}
  </Box>
);
const Tile = ({ value, label, color }) => <Box sx={{ flex: 1, minWidth: 110, p: 1.5, borderRadius: '14px', bgcolor: alpha(color, 0.08) }}><Typography variant="h5" fontWeight={800} sx={{ color }}>{value}</Typography><Typography variant="caption" color="text.secondary">{label}</Typography></Box>;
const list = { maxHeight: 220, overflow: 'auto', border: '1px solid', borderColor: 'divider', borderRadius: '12px', '& > div': { px: 1.5, py: 0.9, borderBottom: '1px solid', borderColor: 'divider' }, '& > div:last-of-type': { borderBottom: 0 } };

export const MarksUploadDialog = memo(function MarksUploadDialog({ assignment, subs, students, current, color, onClose, onUploaded }) {
  const input = useRef(null), turn = useRef(0);
  const [file, setFile] = useState(null), [clearBlank, setClearBlank] = useState(false), [result, setResult] = useState(null), [error, setError] = useState(''), [busy, setBusy] = useState(false), [over, setOver] = useState(false);
  const check = (parsed, clear) => { try { setResult(checkUpload(parsed, { assignment, subs, students, current, clearBlank: clear })); setError(''); } catch (e) { setResult(null); setError(e.message); } };
  const read = async f => {
    if (!f || busy) return;
    const mine = ++turn.current;
    setResult(null); setFile(null); setError('');
    if (!/\.(xlsx|xls|csv)$/i.test(f.name)) { setError('Choose an Excel file (.xlsx, .xls) or a CSV file.'); return; }
    if (f.size > MAX_SIZE) { setError('The file is larger than 5 MB.'); return; }
    try {
      const data = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsArrayBuffer(f); });
      const parsed = readBook(XLSX.read(data, { type: 'array' }));
      if (mine !== turn.current) return;
      setFile({ name: f.name, parsed }); check(parsed, clearBlank);
    } catch { if (mine === turn.current) setError('This file could not be read. Save it again as .xlsx and retry.'); }
  };
  const save = async () => {
    setBusy(true); setError('');
    const rows = result.save.map(({ regno, marks }) => ({ regno, marks }));
    try { await pmSend('post', `/entry/sheet/${assignment._id}`, { rows }); onUploaded(rows); } catch (e) { setError(errorText(e)); setBusy(false); }
  };
  const drop = e => { e.preventDefault(); setOver(false); read(e.dataTransfer.files?.[0]); };
  return (
    <Dialog open onClose={busy ? undefined : onClose} fullWidth maxWidth="md" PaperProps={{ sx: { borderRadius: '20px' } }}>
      <DialogTitle component="div" sx={{ display: 'flex', alignItems: 'center', gap: 1.5, bgcolor: alpha(color, 0.07) }}>
        <Avatar variant="rounded" sx={{ bgcolor: color, borderRadius: '12px' }}><UploadFile /></Avatar>
        <Box sx={{ flex: 1, minWidth: 0 }}><Typography component="div" sx={{ fontSize: 18, fontWeight: 800, lineHeight: 1.3 }}>Bulk upload marks</Typography><Typography variant="body2" color="text.secondary">{assignment.course} · {subs.map(s => s.name).join(', ')} · {plural(students.length, 'student')}</Typography></Box>
        <IconButton aria-label="Close" onClick={onClose} disabled={busy}><Close /></IconButton>
      </DialogTitle>
      <DialogContent sx={{ pt: '20px !important' }}>
        <Stack gap={2}>
          <Stack direction={{ xs: 'column', md: 'row' }} gap={2}>
            <Step n={1} title="Download the template" color={color}>
              <Typography variant="body2" color="text.secondary" sx={{ flex: 1 }}>It already has your students, a column for each question and the marks entered so far. A second sheet shows the limits and sample rows.</Typography>
              <Button variant="outlined" startIcon={<Download />} onClick={() => downloadTemplate({ assignment, subs, students, current })} sx={{ borderRadius: '10px', color, borderColor: alpha(color, 0.5), alignSelf: 'flex-start' }}>Download template</Button>
            </Step>
            <Step n={2} title="Upload the filled file" color={color}>
              <Box role="button" tabIndex={0} aria-label="Choose the filled file" onClick={() => input.current.click()} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.current.click(); } }}
                onDragOver={e => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={drop}
                sx={{ flex: 1, minHeight: 96, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', p: 1.5, cursor: 'pointer', borderRadius: '14px', border: '2px dashed', borderColor: over ? color : alpha(color, 0.35), bgcolor: alpha(color, over ? 0.12 : 0.04), '&:hover, &:focus-visible': { bgcolor: alpha(color, 0.1), outline: 'none' } }}>
                <CloudUpload sx={{ color }} /><Typography variant="body2" fontWeight={700} sx={{ wordBreak: 'break-word' }}>{file ? file.name : 'Drop the file here or click to choose'}</Typography><Typography variant="caption" color="text.secondary">{file ? 'Click to choose another file' : 'Excel or CSV, up to 5 MB'}</Typography>
              </Box>
              <input ref={input} hidden type="file" data-testid="marks-file" accept=".xlsx,.xls,.csv" onChange={e => { read(e.target.files?.[0]); e.target.value = ''; }} />
            </Step>
          </Stack>
          <FormControlLabel sx={{ ml: 0, gap: 1 }} control={<Switch checked={clearBlank} disabled={busy} onChange={e => { setClearBlank(e.target.checked); if (file) check(file.parsed, e.target.checked); }} />}
            label={<Box><Typography variant="body2" fontWeight={700}>Blank cells clear marks already entered</Typography><Typography variant="caption" color="text.secondary">{clearBlank ? 'A blank cell removes the mark on this screen.' : 'Off: a blank cell leaves the present mark as it is.'}</Typography></Box>} />
          {error && <Alert severity="error">{error}</Alert>}
          {busy && <LinearProgress />}
          {result && <>
            <Stack direction="row" gap={1.25} flexWrap="wrap">
              <Tile value={result.save.length} label="Ready to save" color="#15803d" /><Tile value={result.errors.length} label="With errors" color="#dc2626" /><Tile value={result.same} label="No change" color="#475569" /><Tile value={result.blank} label="No marks in the file" color="#b45309" />
            </Stack>
            {!!result.missing.length && <Alert severity="warning">These columns are not in the file and will stay as they are: {result.missing.slice(0, 8).join(', ')}{result.missing.length > 8 ? ` and ${result.missing.length - 8} more` : ''}</Alert>}
            {!!result.errors.length && <Box>
              <Typography fontWeight={800} mb={0.75}>Rows with errors, not saved</Typography>
              <Box sx={list}>{result.errors.slice(0, 200).map(e => <Stack key={e.row} direction="row" gap={1.25} alignItems="center"><ErrorOutline color="error" fontSize="small" /><Chip size="small" label={`Row ${e.row}`} /><Box sx={{ minWidth: 0 }}><Typography variant="body2" fontWeight={700}>{e.regno} {e.student}</Typography><Typography variant="caption" color="error.main">{e.message}</Typography></Box></Stack>)}</Box>
              {result.errors.length > 200 && <Typography variant="caption" color="text.secondary">Showing the first 200 of {result.errors.length}.</Typography>}
            </Box>}
            {!!result.save.length && <Box>
              <Typography fontWeight={800} mb={0.75}>Ready to save</Typography>
              <Box sx={list}>{result.save.slice(0, 200).map(r => <Stack key={r.regno} direction="row" gap={1.25} alignItems="center"><CheckCircle color="success" fontSize="small" /><Box sx={{ flex: 1, minWidth: 0 }}><Typography variant="body2" fontWeight={700}>{r.regno}</Typography><Typography variant="caption" color="text.secondary">{r.student}</Typography></Box><Stack direction="row" gap={0.75} flexWrap="wrap" justifyContent="flex-end">{subs.map(s => <Chip key={s._id} size="small" variant="outlined" label={`${s.name}: ${r.marks[s._id].every(v => v === '') ? '–' : subTotal(r.marks[s._id])} / ${s.fullmarks}`} />)}</Stack></Stack>)}</Box>
              {result.save.length > 200 && <Typography variant="caption" color="text.secondary">Showing the first 200 of {result.save.length}. All of them are saved.</Typography>}
            </Box>}
            {!result.save.length && !result.errors.length && <Alert severity="info">There is nothing new to save in this file.</Alert>}
          </>}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} disabled={busy}>Cancel</Button>
        <Button variant="contained" disabled={busy || !result?.save.length} onClick={save} startIcon={<CloudUpload />} sx={{ borderRadius: '10px', bgcolor: color, '&:hover': { bgcolor: color, filter: 'brightness(.92)' } }}>{result?.save.length ? `Save marks of ${plural(result.save.length, 'student')}` : 'Save marks'}</Button>
      </DialogActions>
    </Dialog>
  );
});
