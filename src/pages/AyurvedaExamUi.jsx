import React, { memo } from 'react';
import { Autocomplete, Avatar, Box, Breadcrumbs, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Link, Stack, TextField, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { Close, InsightsOutlined } from '@mui/icons-material';
import * as XLSX from 'xlsx';
import ep1 from '../api/ep1';
import global1 from './global1';

// Shared look, API client and validation for the Exam Ayurveda module (/exam-ayurveda/*).
// The institution (colid) is taken from the login token by the server, never sent from here.
export const api = async (page, path, data) => (await ep1({ url: `/api/v2/exam-ayurveda/${page}${path}`, method: data === undefined ? 'get' : 'post', data, headers: { Authorization: 'Bearer ' + global1.token } })).data;
export const errorText = err => err?.response?.data?.message || err?.message || 'Something went wrong';
export const theme = { hero: 'linear-gradient(120deg, #065f46, #0f766e 48%, #4338ca)', main: '#0f766e', dark: '#065f46', soft: alpha('#0f766e', 0.08) };
export const colors = { blue: '#2563eb', green: '#059669', amber: '#d97706', violet: '#7c3aed', cyan: '#0891b2', pink: '#db2777', red: '#dc2626', slate: '#475569' };
export const groupColor = { External: colors.blue, Internal: colors.green, Repeater: colors.amber };
export const inputSx = { '& .MuiOutlinedInput-root': { borderRadius: '10px', bgcolor: 'background.paper', '&:not(.MuiInputBase-multiline)': { height: 42 }, '&.MuiAutocomplete-inputRoot': { py: 0 }, '& input': { m: 0 }, '&.Mui-focused': { boxShadow: `0 0 0 3px ${alpha('#0f766e', 0.14)}` } }, '& .MuiOutlinedInput-notchedOutline': { borderColor: '#dbe1ea' }, '& .MuiFormHelperText-root': { fontSize: '12px !important', lineHeight: '16px !important', letterSpacing: 'normal !important', mx: 0.5, mt: '4px', mb: '6px' } };
export const solidSx = { fontWeight: 700, borderRadius: '10px', px: 2.25, whiteSpace: 'nowrap', flexShrink: 0, bgcolor: theme.main, boxShadow: 'none', textTransform: 'none', '&:hover': { bgcolor: theme.dark, boxShadow: `0 6px 16px ${alpha(theme.main, 0.25)}` } , '&.Mui-disabled': { bgcolor: alpha(theme.main, 0.32), color: '#fff' } };
export const ghostSx = { fontWeight: 700, borderRadius: '10px', px: 1.75, textTransform: 'none', whiteSpace: 'nowrap', flexShrink: 0, color: theme.main, border: '1px solid', borderColor: alpha(theme.main, 0.35), bgcolor: 'background.paper', '&:hover': { bgcolor: theme.soft, borderColor: theme.main }, '&.Mui-disabled': { bgcolor: 'background.paper', color: '#94a3b8', borderColor: '#e2e8f0' } };
export const card = (color = theme.main, hover = true) => ({ borderRadius: '16px', border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', boxShadow: '0 1px 2px rgba(16,24,40,.06)', position: 'relative', overflow: 'hidden', transition: 'transform .15s, box-shadow .15s', '&:before': { content: '""', position: 'absolute', inset: '0 0 auto 0', height: 4, background: `linear-gradient(90deg, ${color}, ${alpha(color, 0.45)})` }, ...(hover ? { '&:hover': { transform: 'translateY(-2px)', boxShadow: `0 12px 28px ${alpha(color, 0.16)}` } } : {}) });
// The app has global td/th rules marked !important, so module tables reset them at the same priority.
export const tableSx = { '& th, & td': { borderTop: '0 !important', color: '#1e293b !important', fontSize: '14px !important', fontWeight: '400 !important', textAlign: 'center !important' },
  '& th': { fontSize: '12px !important', fontWeight: '800 !important', color: '#475569 !important' }, '& .l': { textAlign: 'left !important' }, '& .b': { fontWeight: '700 !important' },
  '& .t': { fontWeight: '800 !important', color: '#0f766e !important', fontSize: '15px !important' }, '& .m': { color: '#64748b !important', fontSize: '13px !important' } };
export const fmtDate = d => (d ? new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—');
export const rupees = n => `₹ ${Number(n || 0).toLocaleString('en-IN')}`;
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
// attempt: "any N" section, only the best N answers count. choice: one question with an OR alternative.
export const countText = s => (s.attempt ? `any ${s.attempt} of ${s.count}` : String(s.count));
export const patternText = pattern => (pattern || []).map(s => (s.choice ? `1 × ${s.marks} (OR)` : `${countText(s)} × ${s.marks}`)).join('  ·  ');
export const sectionTotal = s => (s.attempt || Number(s.count) || 0) * (Number(s.marks) || 0);

export function Hero({ title, subtitle, eyebrow = 'Exam Ayurveda', icon: Icon, action, compact }) {
  return <Box sx={{ position: 'relative', overflow: 'hidden', borderRadius: '20px', color: '#fff', background: theme.hero, px: { xs: 2.5, md: 4 }, py: compact ? 2.25 : { xs: 3, md: 3.5 }, mb: 3 }}>
    <Box sx={{ position: 'absolute', right: -60, top: -80, width: 260, height: 260, borderRadius: '50%', bgcolor: 'rgba(255,255,255,.08)' }} />
    <Box sx={{ position: 'absolute', right: 120, bottom: -110, width: 200, height: 200, borderRadius: '50%', bgcolor: 'rgba(255,255,255,.06)' }} />
    <Stack direction={{ xs: 'column', sm: 'row' }} gap={2} alignItems={{ sm: 'center' }} justifyContent="space-between" sx={{ position: 'relative' }}>
      <Stack direction="row" gap={2} alignItems="center" sx={{ minWidth: 0 }}>
        {Icon && <Avatar variant="rounded" sx={{ width: compact ? 44 : 56, height: compact ? 44 : 56, borderRadius: '16px', bgcolor: 'rgba(255,255,255,.16)', color: '#fff' }}><Icon /></Avatar>}
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontSize: 12, fontWeight: 800, letterSpacing: '.14em', textTransform: 'uppercase', opacity: 0.8 }}>{eyebrow}</Typography>
          <Typography component="div" role="heading" aria-level={1} sx={{ fontSize: compact ? 22 : 28, fontWeight: 800, lineHeight: 1.2 }}>{title}</Typography>
          {subtitle && <Typography sx={{ opacity: 0.85, mt: 0.5, fontSize: 14 }}>{subtitle}</Typography>}
        </Box>
      </Stack>
      {action}
    </Stack>
  </Box>;
}
export const heroButtonSx = { bgcolor: '#fff', color: theme.dark, fontWeight: 800, whiteSpace: 'nowrap', flexShrink: 0, borderRadius: '12px', px: 2.5, py: 1.1, textTransform: 'none', boxShadow: '0 8px 20px rgba(0,0,0,.15)', '&:hover': { bgcolor: '#f0fdfa' } };

export const Tiles = memo(function Tiles({ tiles }) {
  return <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: `repeat(${tiles.length}, 1fr)` }, gap: 2, mb: 3 }}>
    {tiles.map(t => { const Icon = t.icon || InsightsOutlined; return <Stack key={t.label} direction="row" gap={1.5} alignItems="center" sx={{ p: 2, borderRadius: '18px', bgcolor: 'background.paper', border: '1px solid', borderColor: alpha(t.color, 0.22), boxShadow: '0 1px 2px rgba(16,24,40,.05)' }}>
      <Avatar variant="rounded" sx={{ width: 46, height: 46, borderRadius: '14px', bgcolor: alpha(t.color, 0.12), color: t.color }}><Icon /></Avatar>
      <Box sx={{ minWidth: 0 }}><Typography component="div" sx={{ fontSize: '24px !important', fontWeight: 800, color: t.color, lineHeight: 1.15, fontVariantNumeric: 'tabular-nums' }}>{t.value}</Typography><Typography variant="caption" color="text.secondary" component="div" sx={{ lineHeight: 1.3 }}>{t.label}</Typography></Box>
    </Stack>; })}
  </Box>;
});

export function Crumbs({ items }) {
  return <Breadcrumbs sx={{ mb: 2, '& a': { cursor: 'pointer', fontWeight: 600 } }}>{items.map((it, i) => (i < items.length - 1 ? <Link key={it.label} underline="hover" color="inherit" onClick={it.onClick}>{it.label}</Link> : <Typography key={it.label} color="text.primary" sx={{ fontWeight: 700 }}>{it.label}</Typography>))}</Breadcrumbs>;
}
export const Pill = ({ label, color = colors.slate, icon, sx }) => <Chip size="small" icon={icon} label={label} sx={{ fontWeight: 700, borderRadius: '8px', bgcolor: alpha(color, 0.12), color, '& .MuiChip-icon': { color }, ...sx }} />;
export function Empty({ icon: Icon = InsightsOutlined, title, text, action }) {
  return <Stack alignItems="center" gap={1.25} sx={{ py: 7, px: 3, textAlign: 'center', borderRadius: '18px', border: '1px dashed', borderColor: alpha(theme.main, 0.35), bgcolor: alpha(theme.main, 0.03) }}>
    <Avatar sx={{ width: 64, height: 64, bgcolor: alpha(theme.main, 0.1), color: theme.main }}><Icon fontSize="large" /></Avatar>
    <Typography sx={{ fontWeight: 800, fontSize: 18 }}>{title}</Typography>
    {text && <Typography color="text.secondary" sx={{ maxWidth: 460 }}>{text}</Typography>}
    {action}
  </Stack>;
}
export function Modal({ title, subtitle, children, onClose, actions, maxWidth = 'sm' }) {
  return <Dialog open fullWidth maxWidth={maxWidth} onClose={onClose} transitionDuration={0} PaperProps={{ sx: { borderRadius: '18px', overflow: 'hidden' } }}>
    <DialogTitle component="div" sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, px: 3, pt: 2.5, pb: 2, borderBottom: '1px solid', borderColor: 'divider', background: `linear-gradient(120deg, ${alpha(theme.main, 0.1)}, ${alpha('#4338ca', 0.06)})` }}>
      <Box sx={{ minWidth: 0 }}>{subtitle && <Typography sx={{ fontSize: 11, fontWeight: 800, letterSpacing: '.12em', textTransform: 'uppercase', color: theme.main }}>{subtitle}</Typography>}<Typography component="div" role="heading" aria-level={2} sx={{ fontSize: 20, fontWeight: 800 }}>{title}</Typography></Box>
      <IconButton aria-label="Close dialog" onClick={onClose}><Close /></IconButton>
    </DialogTitle>
    <DialogContent sx={{ pt: '22px !important' }}>{children}</DialogContent>
    {actions && <DialogActions sx={{ px: 3, py: 2, borderTop: '1px solid #eef0f4', gap: 1 }}>{actions}</DialogActions>}
  </Dialog>;
}
export const Cancel = ({ onClick }) => <Button onClick={onClick} sx={{ textTransform: 'none', fontWeight: 700, color: 'text.secondary' }}>Cancel</Button>;

// ---------- Searchable program and course pickers: pick by name, the code fills itself ----------
const findBy = (list, key, value) => list.find(o => String(o[key]).toLowerCase() === String(value || '').trim().toLowerCase());
export function ProgramPicker({ programs, program, programcode, onChange, errors = {}, onBlur, disabled, codeField = true, label = 'Program *' }) {
  const picked = findBy(programs, 'programcode', programcode);
  const option = picked && String(picked.program).toLowerCase() === String(program).toLowerCase() ? picked : null;
  return <>
    <Autocomplete freeSolo disabled={disabled} options={programs} value={option || program || null} inputValue={program || ''}
      getOptionLabel={o => (typeof o === 'string' ? o : o.program)} isOptionEqualToValue={(a, b) => a.programcode === b.programcode}
      filterOptions={(list, { inputValue }) => { const q = inputValue.trim().toLowerCase(); return (q ? list.filter(o => `${o.program} ${o.programcode}`.toLowerCase().includes(q)) : list).slice(0, 80); }}
      onInputChange={(_, v, reason) => { if (reason === 'input') { const exact = findBy(programs, 'program', v); onChange({ program: v, programcode: exact ? exact.programcode : (picked && !exact ? '' : programcode) }); } if (reason === 'clear') onChange({ program: '', programcode: '' }); }}
      onChange={(_, v) => { if (v && typeof v === 'object') onChange({ program: v.program, programcode: v.programcode }); }}
      renderOption={(p, o) => <li {...p} key={o.programcode}><Stack direction="row" gap={1.25} alignItems="center" sx={{ width: '100%' }}><Box sx={{ flex: 1, minWidth: 0 }}><Typography sx={{ fontSize: 14, fontWeight: 600 }}>{o.program}</Typography></Box><Chip size="small" label={o.programcode} sx={{ fontWeight: 700, borderRadius: '8px', bgcolor: alpha(theme.main, 0.1), color: theme.main }} /></Stack></li>}
      renderInput={p => <TextField {...p} size="small" label={label} placeholder="Search program name or code" sx={inputSx} onBlur={onBlur?.('program')} error={!!errors.program} helperText={errors.program || ' '} />} />
    {codeField && <TextField size="small" label="Program code *" value={programcode || ''} disabled={disabled} sx={inputSx} InputProps={{ readOnly: !!option }}
      onChange={e => onChange({ program, programcode: e.target.value })} onBlur={onBlur?.('programcode')} error={!!errors.programcode} helperText={errors.programcode || (option ? 'Filled from the program' : 'Type the code if the program is new')} />}
  </>;
}
export function CoursePicker({ courses, programcode, semester, course, coursecode, onChange, errors = {}, onBlur, disabled, codeField = true, label = 'Course *' }) {
  const list = React.useMemo(() => {
    const byProgram = courses.filter(c => !programcode || !c.programcode || String(c.programcode).toLowerCase() === String(programcode).toLowerCase());
    const bySem = byProgram.filter(c => !semester || !c.semester || String(c.semester).toLowerCase() === String(semester).toLowerCase());
    const pool = bySem.length ? bySem : byProgram.length ? byProgram : courses;
    return [...new Map(pool.map(c => [String(c.coursecode).toLowerCase(), c])).values()];
  }, [courses, programcode, semester]);
  const picked = findBy(list, 'coursecode', coursecode);
  const option = picked && String(picked.course).toLowerCase() === String(course).toLowerCase() ? picked : null;
  return <>
    <Autocomplete freeSolo disabled={disabled} options={list} value={option || course || null} inputValue={course || ''}
      getOptionLabel={o => (typeof o === 'string' ? o : o.course)} isOptionEqualToValue={(a, b) => a.coursecode === b.coursecode}
      filterOptions={(opts, { inputValue }) => { const q = inputValue.trim().toLowerCase(); return (q ? opts.filter(o => `${o.course} ${o.coursecode}`.toLowerCase().includes(q)) : opts).slice(0, 80); }}
      onInputChange={(_, v, reason) => { if (reason === 'input') { const exact = findBy(list, 'course', v); onChange({ course: v, coursecode: exact ? exact.coursecode : (picked && !exact ? '' : coursecode) }); } if (reason === 'clear') onChange({ course: '', coursecode: '' }); }}
      onChange={(_, v) => { if (v && typeof v === 'object') onChange({ course: v.course, coursecode: v.coursecode }); }}
      renderOption={(p, o) => <li {...p} key={o.coursecode}><Stack direction="row" gap={1.25} alignItems="center" sx={{ width: '100%' }}><Box sx={{ flex: 1, minWidth: 0 }}><Typography sx={{ fontSize: 14, fontWeight: 600 }}>{o.course}</Typography>{o.semester && <Typography variant="caption" color="text.secondary">Semester {o.semester}</Typography>}</Box><Chip size="small" label={o.coursecode} sx={{ fontWeight: 700, borderRadius: '8px', bgcolor: alpha(colors.blue, 0.1), color: colors.blue }} /></Stack></li>}
      renderInput={p => <TextField {...p} size="small" label={label} placeholder="Search course name or code" sx={inputSx} onBlur={onBlur?.('course')} error={!!errors.course} helperText={errors.course || ' '} />} />
    {codeField && <TextField size="small" label="Course code *" value={coursecode || ''} disabled={disabled} sx={inputSx} InputProps={{ readOnly: !!option }}
      onChange={e => onChange({ course, coursecode: e.target.value })} onBlur={onBlur?.('coursecode')} error={!!errors.coursecode} helperText={errors.coursecode || (option ? 'Filled from the course' : 'Type the code if the course is new')} />}
  </>;
}

// ---------- Validation (mirrors backend-main/services/ayurvedaExamRules.js) ----------
export const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const validDay = d => /^\d{4}-\d{2}-\d{2}$/.test(String(d || '')) && !Number.isNaN(Date.parse(`${d}T00:00:00Z`)) && new Date(`${d}T00:00:00Z`).toISOString().slice(0, 10) === d;
const amount = (v, label) => (v === '' || v === undefined ? '' : !(Number(v) >= 0) || Number(v) > 100000 ? `${label} must be between 0 and 100000` : '');
export function examErrors(e) {
  const out = {};
  if (String(e.title || '').trim().length < 3) out.title = 'Exam title must have at least 3 characters';
  if (!['External', 'Internal', 'Repeater'].includes(e.group)) out.group = 'Choose External, Internal or Repeater';
  if (!months.includes(e.month)) out.month = 'Choose the exam month';
  if (!(Number.isInteger(Number(e.year)) && Number(e.year) >= 2000 && Number(e.year) <= 2100)) out.year = 'Year must be between 2000 and 2100';
  for (const [k, l] of [['startdate', 'Start date'], ['enddate', 'End date'], ['formfillingdate', 'Form filling last date']]) if (!validDay(e[k])) out[k] = `${l} is required`;
  if (!out.enddate && !out.startdate && e.enddate < e.startdate) out.enddate = 'End date cannot be before the start date';
  if (!out.formfillingdate && !out.startdate && e.formfillingdate > e.startdate) out.formfillingdate = 'Must be on or before the exam start date';
  for (const [k, l] of [['fineperday', 'Fine per day'], ['latefineperday', 'Late fine per day']]) { const m = amount(e[k], l); if (m) out[k] = m; }
  return out;
}
export function patternErrors(pattern) {
  const out = {};
  (pattern || []).forEach((s, i) => {
    if (!(Number.isInteger(Number(s.count)) && Number(s.count) >= 1 && Number(s.count) <= 100)) out[`count${i}`] = '1 to 100';
    if (!(Number(s.marks) > 0 && Number(s.marks) <= 100)) out[`marks${i}`] = '0.01 to 100';
  });
  if (!(pattern || []).length) out.pattern = 'Add at least one section';
  if ((pattern || []).reduce((t, s) => t + (Number(s.count) || 0), 0) > 200) out.pattern = 'A paper can have at most 200 questions';
  return out;
}
export function paperErrors(p) {
  const out = {};
  const m = /^(\d{4})-(\d{2})$/.exec(String(p.academicyear || ''));
  if (!m || (Number(m[1]) + 1) % 100 !== Number(m[2])) out.academicyear = 'Use the form 2025-26';
  for (const [k, l] of [['program', 'Program'], ['programcode', 'Program code'], ['semester', 'Semester'], ['course', 'Course'], ['coursecode', 'Course code']]) if (!String(p[k] || '').trim()) out[k] = `${l} is required`;
  if (!out.coursecode && !/^[A-Za-z0-9][A-Za-z0-9 ._/-]*$/.test(String(p.coursecode).trim())) out.coursecode = 'Letters, numbers, spaces, - _ / or . only';
  for (const [k, l] of [['startdate', 'Start date'], ['enddate', 'End date']]) if (!validDay(p[k])) out[k] = `${l} is required`;
  if (!out.startdate && !out.enddate && p.enddate < p.startdate) out.enddate = 'Cannot be before the start date';
  if (p.passpercent !== '' && !(Number(p.passpercent) >= 0 && Number(p.passpercent) <= 100)) out.passpercent = '0 to 100';
  if (!p.examiner1) out.examiner1 = 'Examiner 1 is required';
  const picked = [1, 2, 3].map(i => String(p[`examiner${i}`] || '').toLowerCase()).filter(Boolean);
  [2, 3].forEach(i => { const v = String(p[`examiner${i}`] || '').toLowerCase(); if (v && picked.indexOf(v) !== picked.lastIndexOf(v)) out[`examiner${i}`] = 'Already chosen as another examiner'; });
  return { ...out, ...patternErrors(p.pattern) };
}
export function cellError(value, max) {
  if (value === '' || value === undefined || value === null) return '';
  const n = Number(value);
  if (!Number.isFinite(n) || String(value).trim() === '') return 'Enter a number';
  if (n < 0) return 'Cannot be negative';
  if (n > max) return `Maximum is ${max}`;
  if (Math.round(n * 2) !== n * 2) return 'Use whole or half marks';
  return '';
}

// ---------- Excel ----------
export function saveWorkbook(sheets, filename) {
  const wb = XLSX.utils.book_new();
  for (const { name, rows, widths, merges } of sheets) {
    const ws = XLSX.utils.aoa_to_sheet(rows);
    if (widths) ws['!cols'] = widths.map(wch => ({ wch }));
    if (merges) ws['!merges'] = merges;
    XLSX.utils.book_append_sheet(wb, ws, name.slice(0, 31));
  }
  XLSX.writeFile(wb, filename);
}
export const safeName = s => String(s || 'marks').replace(/[^A-Za-z0-9_-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 60);
export async function readWorkbook(file) {
  const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
  return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '', raw: true });
}
