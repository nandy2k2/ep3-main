// The popups of Examroll edit 3 and 4: one entry (add, edit, history), many entries together, and the Excel upload.
import React, { createContext, memo, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Autocomplete, Box, Button, ButtonBase, Chip, CircularProgress, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { AddCircleOutline, ContentCopyOutlined, EditOutlined, EventSeatOutlined, FactCheckOutlined, HistoryOutlined, MenuBookOutlined, MoreHorizOutlined, PersonOutline, PlaylistAddCheckOutlined, SchoolOutlined, UploadFileOutlined } from '@mui/icons-material';
import ep1 from '../api/ep1';
import { Empty, Failed, Heading, Popup, SaveActions, auth, plural, surface } from './Crm2CampusVisitScreens';
import { useAction } from './payrollKit';
import { BulkUpload, inChunks, problem, readUpload, saveTemplate } from './OnboardingKit';
import { send as post } from './TransportKit';
import templates from './onboardingTemplates.json';

export const ROOT = '/api/v2/examroll-edit-3', INDIGO = '#4f46e5', GREEN = '#059669', RED = '#dc2626', SLATE = '#64748b', AMBER = '#b45309', VIOLET = '#7c3aed';
export const send = (path, body) => post(path, body, ROOT);
// The address of the page that opened the popup. Examroll edit 4 has its own.
export const Root = createContext(ROOT);
const useSend = () => { const root = useContext(Root); return useCallback((path, body) => post(path, body, root), [root]); };
export const SECTIONS = [['exam', 'Exam', SchoolOutlined, '#2563eb'], ['course', 'Program and course', MenuBookOutlined, VIOLET], ['student', 'Student', PersonOutline, '#0891b2'], ['seat', 'Room and seat', EventSeatOutlined, '#be185d'], ['status', 'Attendance and eligibility', FactCheckOutlined, GREEN], ['other', 'Payment, UFM and more', MoreHorizOutlined, AMBER]];
const show = v => String(v ?? '').trim(), ISO = /^\d{4}-\d\d-\d\d$/, SUGGEST = new Set(['academicyear', 'exam', 'examcode', 'regulation', 'examslot', 'batch', 'program', 'programcode', 'semester', 'course', 'coursecode', 'coursemastercode', 'subject', 'coursetype', 'subjecttype', 'section', 'examsection', 'campus', 'building', 'examroom', 'blockno']);
export const day = v => (ISO.test(v || '') ? v.split('-').reverse().join('/') : v || '');
// The same checks as the server, so a mistake shows while typing.
export function check(f, raw) {
  const t = show(raw); if (!t) return f.required || f.must ? `${f.label} is required` : ''; if (f.options) return f.options.includes(t) ? '' : `Choose ${f.options.join(', ')}`; if (t.length > (f.max || 200)) return `Use at most ${f.max || 200} characters`;
  if (f.kind === 'date') return ISO.test(t) || /^\d{1,2}[/.-]\d{1,2}[/.-]\d{4}$/.test(t) ? '' : 'Enter a date, for example 15/12/2026'; const n = Number(t); if (f.kind === 'whole') return Number.isInteger(n) && n >= 0 && n <= 200 ? '' : 'Enter a whole number from 0 to 200'; if (f.kind === 'percent') return n >= 0 && n <= 100 ? '' : 'Enter a number from 0 to 100';
  if (f.kind === 'email') return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t) ? '' : 'Enter a valid email'; if (f.kind === 'link') return /^https?:\/\/\S+$/i.test(t) ? '' : 'The link must start with http:// or https://'; return '';
}
export const changedOf = (fields, from, to) => Object.fromEntries(fields.filter(f => show(from[f.name]) !== show(to[f.name])).map(f => [f.name, to[f.name] ?? '']));

// Values already used on the exam roll are offered, but anything can be typed.
function Suggest({ f, value, onChange, ...p }) {
  const send = useSend(), [list, setList] = useState(null), live = useRef(true); useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);
  const load = () => { if (list) return; setList([]); send('/values', { field: f.name }).then(r => live.current && setList(r.values.map(x => String(x.value)))).catch(() => live.current && setList(null)); };
  return <Autocomplete freeSolo options={list || []} inputValue={show(value) === '' ? '' : String(value)} onOpen={load} onInputChange={(_, v, why) => why !== 'reset' && onChange(f.name, v)} onChange={(_, v) => typeof v === 'string' && onChange(f.name, v)} renderInput={q => <TextField {...q} {...p} />} />;
}
const Field = memo(function Field({ f, value, old, error, onChange }) {
  const label = `${f.label}${f.required ? ' *' : ''}`, edited = old !== undefined && show(old) !== show(value), long = (f.max || 0) >= 500 && f.kind !== 'link', help = error || (edited ? `Was: ${day(show(old)) || 'empty'}` : f.name === 'shortbarcode' || f.name === 'roomseat' ? 'Saved in capital letters' : '');
  const p = { size: 'small', fullWidth: true, label, error: !!error, helperText: help, InputLabelProps: { shrink: true }, sx: { ...(long ? { gridColumn: '1 / -1' } : {}), ...(edited && !error ? { '& fieldset': { borderColor: `${INDIGO} !important`, borderWidth: '2px' }, '& .MuiFormHelperText-root': { color: INDIGO, fontWeight: 600 } } : {}) } };
  if (f.options) { const l = show(value) && !f.options.includes(show(value)) ? [show(value), ...f.options] : f.options; return <TextField {...p} select value={show(value)} onChange={e => onChange(f.name, e.target.value)} SelectProps={{ displayEmpty: true }}>{!f.required && !f.must && <MenuItem value="">Not set</MenuItem>}{l.map(o => <MenuItem key={o} value={o}>{o}</MenuItem>)}</TextField>; }
  if (SUGGEST.has(f.name)) return <Suggest f={f} value={value} onChange={onChange} {...p} />;
  // An older date in another style stays visible as text.
  const date = f.kind === 'date' && (!show(old) || ISO.test(show(old))); return <TextField {...p} type={date ? 'date' : 'text'} value={value ?? ''} multiline={long} minRows={long ? 2 : undefined} onChange={e => onChange(f.name, e.target.value)} inputProps={['whole', 'percent'].includes(f.kind) ? { inputMode: 'decimal' } : undefined} />;
});

function History({ id, labels }) {
  const root = useContext(Root), [rows, setRows] = useState(null), [error, setError] = useState(''), [again, setAgain] = useState(0);
  useEffect(() => { let on = true; setError(''); ep1.get(`${root}/history/${id}`, auth()).then(r => on && setRows(r.data.rows)).catch(e => on && setError(problem(e).message)); return () => { on = false; }; }, [id, again, root]);
  if (error) return <Failed error={error} retry={() => setAgain(n => n + 1)} />; if (!rows) return <Box sx={{ textAlign: 'center', py: 5 }}><CircularProgress /></Box>; if (!rows.length) return <Empty icon={HistoryOutlined} color={SLATE} title="No changes yet" text="Changes made on this page are listed here." />;
  return <Stack spacing={1.25}>{rows.map(r => <Box key={r._id} sx={{ ...surface, boxShadow: 'none', borderRadius: '14px', p: 1.75 }}><Typography sx={{ fontWeight: 700 }}>{r.action} <Typography component="span" sx={{ color: SLATE, fontSize: 13 }}>by {r.by} on {new Date(r.at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</Typography></Typography>{r.changes.slice(0, 50).map(c => <Typography key={c.field} sx={{ fontSize: 13.5, overflowWrap: 'anywhere' }}><b>{labels[c.field] || c.field}:</b> {c.from ? <><s style={{ color: SLATE }}>{c.from}</s> → </> : ''}{c.to || 'cleared'}</Typography>)}</Box>)}</Stack>;
}

// entry: the record to edit, or null to add a new one; initial: first values of a new entry; first: the section to open.
export function EntryPopup({ fields, defaults, entry, initial, first, onClose, onDone, onCopy }) {
  const send = useSend(), start = useMemo(() => entry || { ...defaults, ...initial }, [entry, defaults, initial]), [v, setV] = useState(start), [at, setAt] = useState(first || (entry || initial ? 'student' : 'exam')), [tried, setTried] = useState(false), { busy, error, run, clear } = useAction(onDone);
  const change = useCallback((name, value) => { setV(o => ({ ...o, [name]: value })); clear(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const changes = useMemo(() => changedOf(fields, entry || {}, v), [fields, entry, v]), n = entry ? Object.keys(changes).length : 0;
  const errors = useMemo(() => Object.fromEntries(fields.filter(f => !entry || f.name in changes).map(f => [f.name, check(f, v[f.name])]).filter(([, e]) => e)), [fields, entry, changes, v]), shown = f => error?.errors?.[f.name] || ((tried || show(v[f.name])) && errors[f.name]) || '';
  const save = () => { setTried(true); const bad = fields.find(f => errors[f.name]); if (bad) { setAt(bad.section); return; } run(() => send('/save', entry ? { id: entry.id, stamp: entry.stamp, values: changes } : { values: v })); };
  useEffect(() => { const bad = fields.find(f => error?.errors?.[f.name]); if (bad) setAt(bad.section); }, [error, fields]);
  const labels = useMemo(() => Object.fromEntries(fields.map(f => [f.name, f.label])), [fields]), count = k => fields.filter(f => f.section === k && shown(f)).length, edits = k => fields.filter(f => f.section === k && f.name in changes).length;
  return <Popup title={entry ? entry.student : 'Add to exam roll'} note={entry ? `${entry.regno} · ${entry.course} (${entry.coursecode}) · ${entry.exam}` : 'Fields with * are required. Only the exam roll is checked and changed.'} icon={entry ? EditOutlined : AddCircleOutline} color={INDIGO} busy={busy} maxWidth="lg" onClose={onClose} actions={<>{entry && <Button disabled={busy} startIcon={<ContentCopyOutlined />} onClick={() => onCopy(v)}>Copy as new entry</Button>}<Box sx={{ flex: 1 }} /><SaveActions busy={busy} onClose={onClose} onSave={save} color={INDIGO} disabled={at === 'history' || (entry && !n)} label={entry ? (n ? `Save ${plural(n, 'change')}` : 'No changes') : 'Add entry'} /></>}>
    <Stack spacing={2}>{error && <Alert severity="error" sx={{ borderRadius: '14px' }}>{error.message}</Alert>}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '250px minmax(0, 1fr)' }, gap: 2.5 }}>
        <Stack role="tablist" aria-label="Sections" direction={{ xs: 'row', md: 'column' }} flexWrap="wrap" gap={1}>{[...SECTIONS, ...(entry ? [['history', 'Change history', HistoryOutlined, SLATE]] : [])].map(([k, l, I, c]) => { const on = at === k, bad = count(k), m = entry ? edits(k) : 0; return <ButtonBase key={k} role="tab" aria-selected={on} onClick={() => setAt(k)} sx={{ p: 1.25, gap: 1.25, justifyContent: 'flex-start', textAlign: 'left', borderRadius: '14px', fontFamily: 'inherit', fontWeight: 700, fontSize: 14, color: on ? '#fff' : '#334155', bgcolor: on ? c : alpha(c, 0.06), boxShadow: on ? `0 10px 22px ${alpha(c, 0.3)}` : 'none', transition: 'all .15s', '&:hover': { bgcolor: on ? c : alpha(c, 0.13) } }}><I fontSize="small" sx={{ color: on ? '#fff' : c }} /><Box sx={{ flex: 1 }}>{l}</Box>{bad > 0 ? <Chip size="small" label={`${bad} to fix`} sx={{ bgcolor: RED, color: '#fff', fontWeight: 700 }} /> : m > 0 && <Chip size="small" label={`${m} changed`} sx={{ bgcolor: on ? 'rgba(255,255,255,.25)' : alpha(c, 0.15), color: on ? '#fff' : c, fontWeight: 700 }} />}</ButtonBase>; })}</Stack>
        <Box sx={{ minHeight: { md: 340 } }}>{at === 'history' ? <History id={entry.id} labels={labels} /> : <><Heading size={17} sx={{ mb: 2 }}>{SECTIONS.find(s => s[0] === at)[1]}</Heading><Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>{fields.filter(f => f.section === at).map(f => <Field key={f.name} f={f} value={v[f.name]} old={entry ? entry[f.name] ?? '' : undefined} error={shown(f)} onChange={change} />)}</Box></>}</Box>
      </Box></Stack></Popup>;
}

// target: { count, body } where body is { ids } or { all, filters, q, count }.
export function ManyPopup({ fields, target, onClose, onDone }) {
  const send = useSend(), can = useMemo(() => fields.filter(f => !f.single), [fields]), [names, setNames] = useState([]), [v, setV] = useState({}), [tried, setTried] = useState(false), { busy, error, run, clear } = useAction(onDone), change = useCallback((name, value) => { setV(o => ({ ...o, [name]: value })); clear(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const chosen = can.filter(f => names.includes(f.name)), errors = Object.fromEntries(chosen.map(f => [f.name, error?.errors?.[f.name] || check(f, v[f.name])]).filter(([, e]) => e)), cleared = chosen.filter(f => !show(v[f.name]) && !errors[f.name]);
  const save = () => { setTried(true); if (chosen.length && !Object.keys(errors).length) run(() => send('/bulk', { ...target.body, values: Object.fromEntries(chosen.map(f => [f.name, v[f.name] ?? ''])) })); };
  return <Popup title={`Change ${plural(target.count, 'entry', 'entries')}`} note="The same values are saved in all of them" icon={PlaylistAddCheckOutlined} color={VIOLET} busy={busy} maxWidth="md" onClose={onClose} actions={<SaveActions busy={busy} onClose={onClose} onSave={save} color={VIOLET} label={`Change ${plural(target.count, 'entry', 'entries')}`} />}><Stack spacing={2}>{error && <Alert severity="error" sx={{ borderRadius: '14px' }}>{error.message}</Alert>}
    <Autocomplete multiple disableCloseOnSelect options={can} groupBy={f => SECTIONS.find(s => s[0] === f.section)[1]} getOptionLabel={f => f.label} value={chosen} isOptionEqualToValue={(a, b) => a.name === b.name} onChange={(_, l) => { setNames(l.map(f => f.name)); clear(); }} renderInput={p => <TextField {...p} size="small" label="Fields to change *" error={tried && !chosen.length} helperText={tried && !chosen.length ? 'Choose at least one field' : 'Name, reg no, email, phone, seat numbers and barcode are changed one by one'} />} />
    {chosen.length > 0 && <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>{chosen.map(f => <Field key={f.name} f={f} value={v[f.name]} error={(tried || show(v[f.name])) && errors[f.name]} onChange={change} />)}</Box>}{cleared.length > 0 && <Alert severity="warning" sx={{ borderRadius: '14px' }}>Left empty, so the present value is removed: {cleared.map(f => f.label).join(', ')}</Alert>}</Stack></Popup>;
}

const MODES = [['update', 'Update it', 'Filled cells replace the old values. Empty cells change nothing.'], ['skip', 'Leave it', 'Only new entries are added.']];
export function UploadPopup({ fields, onClose, onDone }) {
  const send = useSend(), [mode, setMode] = useState('update'), allowed = useMemo(() => fields.filter(f => f.options).flatMap(f => f.options.map(o => ({ Column: f.label, 'Allowed value': o }))), [fields]), required = fields.filter(f => f.required).map(f => f.label);
  return <BulkUpload key={mode} title="Bulk upload exam roll" note="Add new entries and change existing ones. Only the exam roll is checked, no other page." color={GREEN} icon={UploadFileOutlined} columns={[['action', 'Action'], ['regno', 'Reg No'], ['student', 'Student'], ['examcode', 'Exam Code'], ['coursecode', 'Course Code']]} resultColumns={[['regno', 'Reg No'], ['student', 'Student'], ['examcode', 'Exam Code'], ['coursecode', 'Course Code']]} onClose={onClose} onDone={onDone}
    onTemplate={() => saveTemplate('examroll3', 'examroll_template', templates.examroll3.samples, { 'Allowed values': allowed, Help: [{ Help: `Required for a new entry: ${required.join(', ')}.` }, { Help: 'Record ID: leave empty for a new entry. To change entries, download them with Excel on the page, edit the file and upload it.' }, { Help: 'Without Record ID, the same academic year, regulation, exam code, program code, semester, course code and reg no is the same entry.' }, { Help: 'Empty cells do not change an existing entry. Dates: day/month/year.' }] })}
    settings={<Box sx={{ ...surface, boxShadow: 'none', borderRadius: '18px', p: 2 }}><Heading size={15}>If the entry is already on the exam roll</Heading><Stack role="radiogroup" aria-label="If the entry is already on the exam roll" direction={{ xs: 'column', sm: 'row' }} gap={1.25} sx={{ mt: 1.25 }}>{MODES.map(([k, l, t]) => <ButtonBase key={k} role="radio" aria-checked={mode === k} onClick={() => setMode(k)} sx={{ flex: 1, p: 1.5, borderRadius: '14px', border: `2px solid ${mode === k ? GREEN : '#e2e8f0'}`, bgcolor: mode === k ? alpha(GREEN, 0.06) : '#fff', display: 'block', textAlign: 'left', fontFamily: 'inherit' }}><Typography sx={{ fontWeight: 700 }}>{l}</Typography><Typography sx={{ fontSize: 13, color: SLATE }}>{t}</Typography></ButtonBase>)}</Stack></Box>}
    check={async f => ({ rows: (await (async rows => { const r = await send('/upload/check', { rows, existing: mode }), by = new Map(rows.map(x => [x.rowNumber, x])); return r.rows.map(x => ({ ...by.get(x.rowNumber), ...x })); })(await readUpload('examroll3', f))) })}
    send={(rows, progress) => inChunks(rows, 250, async l => (await send('/upload/save', { existing: mode, rows: l.map(({ error, errors, warning, action, ...x }) => x) })).results, progress)} />;
}
