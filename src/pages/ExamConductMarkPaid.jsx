// Exam conduct dashboard > Exam fee payment > Mark as paid. The ledger fee id is optional: pick a matching ledger entry or type it.
import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Box, Button, Checkbox, CircularProgress, FormControlLabel, Pagination, Stack, TextField, Typography } from '@mui/material';
import { AutoFixHighOutlined, LinkOutlined, TaskAltOutlined } from '@mui/icons-material';
import { Failed, Pill, Popup, fmt, plural, primary, surface } from './Crm2CampusVisitScreens';
import { Pick, money } from './payrollKit';
import { problem } from './OnboardingKit';
import { send } from './TransportKit';
import { AMBER, GREEN, RED, ROOT, SLATE } from './examConductModel';

const SIZE = 20, NONE = { mode: '', text: '' }, refOf = v => (v.mode === 'type' ? v.text.trim() : v.mode), plain = v => String(v || '').trim().toLowerCase();
// One paid entry of the same year is a safe match. With more than one the user has to choose.
export const bestMatch = entries => { const l = (entries || []).filter(e => !e.blocked && e.sameyear && e.settled); return l.length === 1 ? l[0] : null; };
export const entryLabel = e => `${e.feeid} · ${e.feeitem || 'Exam fee'} · ${e.academicyear} · ${money(e.paid)} paid${e.balance > 0 ? `, ${money(e.balance)} due` : ''}${e.blocked ? ` · ${e.blocked}` : ''}`;
// What is saved for one student, and what is wrong with it.
export function checkRows(people, values) {
  const errors = {}, warn = {}, typed = new Map(); for (const s of people) { const v = values[s.id] || NONE; if (v.mode !== 'type') continue; const t = v.text.trim(); if (!t) errors[s.id] = 'Enter the ledger fee id, or choose No reference'; else if (t.length > 100) errors[s.id] = 'Use at most 100 characters'; else { const k = plain(t); typed.set(k, [...(typed.get(k) || []), s.id]); } }
  for (const l of typed.values()) if (l.length > 1) l.forEach(id => { warn[id] = `The same id is typed for ${l.length} students`; }); return { errors, warn };
}
const Row = memo(function Row({ s, entries, v, error, warn, onChange }) {
  const pick = entries.find(e => e.ledgerid === v.mode), typed = v.mode === 'type', found = typed && v.text.trim() && entries.find(e => plain(e.feeid) === plain(v.text)), can = entries.filter(e => !e.blocked).length;
  const help = error || warn || (found ? (found.blocked ? found.blocked : 'Found in the student ledger. It will be linked.') : typed && v.text.trim() ? 'Not in the student ledger. Saved as typed.' : pick?.balance > 0 ? `This entry still has ${money(pick.balance)} due` : '');
  return <Box data-testid="mark-row" sx={{ p: 1.5, borderRadius: '14px', border: `1px solid ${error ? RED : '#e6eaf2'}`, display: 'grid', gridTemplateColumns: { xs: '1fr', md: '220px 1fr' }, gap: 1.5, alignItems: 'center' }}>
    <Box><Typography sx={{ fontWeight: 700 }}>{s.student}</Typography><Typography sx={{ fontSize: 12.5, color: SLATE }}>{s.regno} · {s.status}{s.balance > 0 ? ` · ${money(s.balance)} due` : ''}</Typography><Pill color={can ? GREEN : SLATE} label={can ? plural(can, 'ledger match', 'ledger matches') : 'No ledger match'} /></Box>
    <Box><Stack direction={{ xs: 'column', sm: 'row' }} gap={1}><Pick label={`Ledger fee id of ${s.student}`} value={v.mode} onChange={mode => onChange(s.id, { ...v, mode })} all="No reference" options={[['type', 'Type it myself'], ...entries.map(e => [e.ledgerid, entryLabel(e)])]} sx={{ flex: 1, minWidth: 0 }} />
      {typed && <TextField size="small" label={`Type the fee id for ${s.student}`} value={v.text} onChange={e => onChange(s.id, { ...v, text: e.target.value })} error={!!error} inputProps={{ maxLength: 120 }} InputLabelProps={{ shrink: true }} sx={{ flex: 1 }} />}</Stack>
      {help && <Typography role={error ? 'alert' : undefined} sx={{ mt: 0.5, fontSize: 12.5, color: error || found?.blocked ? RED : found ? GREEN : AMBER }}>{help}</Typography>}</Box></Box>;
});
const EMPTY = [];
export default function MarkPaid({ people, academicyear, onClose, onDone }) {
  const [data, setData] = useState(null), [failed, setFailed] = useState(''), [again, setAgain] = useState(0), [values, setValues] = useState({}), [note, setNote] = useState(''), [sure, setSure] = useState(false), [tried, setTried] = useState(false), [server, setServer] = useState({}), [busy, setBusy] = useState(false), [error, setError] = useState(''), [page, setPage] = useState(1);
  const asked = useMemo(() => people.map(s => ({ regno: s.regno, examcode: s.examcode })), [people]);
  useEffect(() => { let on = true; setFailed(''); send('/payments/match', { academicyear, students: asked }, ROOT).then(r => on && setData(new Map(r.rows.map(x => [x.id.toLowerCase(), x.entries])))).catch(e => on && setFailed(problem(e).message)); return () => { on = false; }; }, [academicyear, asked, again]);
  const entriesOf = useCallback(s => data?.get(`${s.examcode}|${s.regno}`.toLowerCase()) || EMPTY, [data]), change = useCallback((id, v) => { setValues(o => ({ ...o, [id]: v })); setServer(o => { if (!o[id]) return o; const n = { ...o }; delete n[id]; return n; }); }, []);
  const { errors, warn } = useMemo(() => checkRows(people, values), [people, values]), matches = useMemo(() => people.map(s => [s.id, bestMatch(entriesOf(s))]).filter(([, e]) => e), [people, entriesOf]), withRef = people.filter(s => refOf(values[s.id] || NONE)).length, noteError = note.trim().length > 300 ? 'Use at most 300 characters' : '', bad = s => server[s.id] || (tried && errors[s.id]) || '';
  // Students with a problem come first, so a mistake is never hidden on another page.
  const list = useMemo(() => (Object.keys(server).length ? [...people].sort((a, b) => !!server[b.id] - !!server[a.id]) : people), [people, server]), pages = Math.ceil(list.length / SIZE);
  const fill = () => { setValues(o => { const n = { ...o }; for (const [id, e] of matches) if (!refOf(n[id] || NONE)) n[id] = { mode: e.ledgerid, text: '' }; return n; }); };
  const save = async () => {
    setTried(true); setError(''); const first = list.findIndex(s => errors[s.id]); if (first >= 0) { setPage(Math.floor(first / SIZE) + 1); return; } if (noteError || !sure) return; setBusy(true);
    try { const r = await send('/payments/mark', { academicyear, note: note.trim(), students: people.map(s => { const v = values[s.id] || NONE; return { regno: s.regno, examcode: s.examcode, ...(v.mode === 'type' ? { reference: v.text.trim() } : v.mode ? { ledgerid: v.mode } : {}) }; }) }, ROOT); onDone(r); }
    catch (e) { const p = problem(e), low = new Map(people.map(s => [s.id.toLowerCase(), s.id])); setServer(Object.fromEntries(Object.entries(p.errors || {}).map(([k, m]) => [low.get(k.toLowerCase()), m]).filter(([k]) => k))); setError(p.message); setPage(1); setBusy(false); }
  };
  return <Popup title="Mark exam fee as paid" note={plural(people.length, 'student')} icon={TaskAltOutlined} color={GREEN} maxWidth="md" busy={busy} onClose={onClose} actions={<><Button disabled={busy} onClick={onClose}>Cancel</Button><Button variant="contained" disabled={busy || !data} startIcon={busy ? <CircularProgress size={16} color="inherit" /> : <TaskAltOutlined />} onClick={save} sx={primary(GREEN)}>{`Mark ${fmt(people.length)} as paid`}</Button></>}>
    <Stack spacing={2}>
      <Alert severity="info" sx={{ borderRadius: '14px' }}>This counts the students as paid for this exam only. It does not record money, change the student ledger or make a receipt. Use Counter fee to collect a payment.</Alert>
      <Failed error={failed} retry={() => setAgain(n => n + 1)} />{error && <Alert severity="error" sx={{ borderRadius: '14px' }}>{error}</Alert>}{!data && !failed && <Box sx={{ textAlign: 'center', py: 6 }}><CircularProgress aria-label="Looking in the student ledger" /></Box>}
      {data && <><Stack direction="row" gap={1.5} alignItems="center" flexWrap="wrap" sx={{ ...surface, boxShadow: 'none', p: 1.75 }}><LinkOutlined sx={{ color: GREEN }} /><Box sx={{ flex: '1 1 240px' }}><Typography sx={{ fontWeight: 700 }}>Ledger fee id (optional)</Typography><Typography sx={{ fontSize: 13, color: SLATE }}>{fmt(withRef)} of {fmt(people.length)} have a reference. {matches.length ? `${plural(matches.length, 'student has', 'students have')} one paid exam fee in the ledger for ${academicyear}.` : `No single paid exam fee was found in the ledger for ${academicyear}.`}</Typography></Box><Button variant="outlined" disabled={!matches.length} startIcon={<AutoFixHighOutlined />} onClick={fill}>Use matching entries</Button></Stack>
        <Stack spacing={1}>{list.slice((page - 1) * SIZE, page * SIZE).map(s => <Row key={s.id} s={s} entries={entriesOf(s)} v={values[s.id] || NONE} error={bad(s)} warn={warn[s.id]} onChange={change} />)}</Stack>{pages > 1 && <Pagination size="small" count={pages} page={page} onChange={(_, p) => setPage(p)} sx={{ alignSelf: 'center' }} />}
        <TextField label="Note (optional)" placeholder="For example: paid by bank transfer, approved by accounts" value={note} onChange={e => setNote(e.target.value)} error={!!noteError} helperText={noteError || `${note.trim().length}/300, saved for all selected students`} multiline minRows={2} InputLabelProps={{ shrink: true }} />
        <Box><FormControlLabel control={<Checkbox checked={sure} onChange={e => setSure(e.target.checked)} />} label={`I checked that ${people.length === 1 ? 'this student has' : `these ${fmt(people.length)} students have`} paid the exam fee`} />{tried && !sure && <Typography role="alert" sx={{ fontSize: 12.5, color: RED }}>Tick this box to continue</Typography>}</Box></>}
    </Stack></Popup>;
}
