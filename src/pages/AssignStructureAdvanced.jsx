// Fees dashboard admin > Fees setup > Assign structure advanced: a fee structure for an admission year, academic year, program,
// semester, category and quota. Read only by Fee collection > Advanced fee collection.
import React, { memo, useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Alert, Autocomplete, Box, Button, Card, Checkbox, Chip, CircularProgress, FormControlLabel, InputAdornment, Skeleton, Stack, TextField } from '@mui/material';
import { AccountTree, Add, CloudUpload, DeleteOutline, EventNote, LibraryAddCheck, ReceiptLong, School, Search } from '@mui/icons-material';
import { get, post, msg, fmt, inr, sortSem } from './feesDashboardApi';
import { BigBox, Empty } from './feesDashboardUi';
import { Kpis, List, Output, Popup, T, panel } from './FeesReportParts';
import { Shell, two } from './FeesDeskKit';
import { DeskUpload } from './MiscFees';
import { AddButton, AddNames } from './FeeDropdowns';
import global1 from './global1';

const COLOR = '#7c3aed', low = v => String(v || '').trim().toLowerCase();
export const ASSIGN_ADVANCED = 'assign-advanced';
export const advancedCrumbs = v => (v === ASSIGN_ADVANCED ? [['Assign structure advanced', { view: v }]] : []);
export function AdvancedBox({ revision, go, structure }) {
  const [s, setS] = useState(null), n = v => (v === undefined ? '–' : fmt(v));
  useEffect(() => { const c = new AbortController(); get('/advanced/summary', {}, c.signal).then(r => setS(r.data)).catch(() => {}); return () => c.abort(); }, [revision]);
  return <BigBox icon={EventNote} color={COLOR} title="Assign structure advanced" text={`${structure ? 'Assign this structure' : 'Assign a structure'} by admission year as well as academic year, program, semester, category and quota. Used by Advanced fee collection.`}
    stats={[[n(s?.assignments), 'assignments'], [n(s?.structures), 'structures'], [n(s?.programs), 'programs', '#0f766e'], [n(s?.admissionyears), 'admission years', '#64748b']]} action="Open assign structure advanced" onClick={() => go({ view: ASSIGN_ADVANCED, ...(structure ? { id: String(structure._id) } : {}) })} />;
}
export function assignErrors(f) {
  const e = {}, start = y => (/^\d{4}/.exec(y || '') || [])[0], late = f.admissionyears.find(y => start(y) && start(f.academicyear) && start(y) > start(f.academicyear));
  if (!f.structure) e.structure = 'Choose the fee structure'; else if (f.structure.active !== 'Yes') e.structure = 'This structure is inactive. Make it active first.';
  if (!f.admissionyears.length) e.admissionyear = 'Choose the admission year'; else if (late) e.admissionyear = `${late} is after the academic year ${f.academicyear}`;
  if (!f.academicyear) e.academicyear = 'Choose the academic year';
  if (!f.programs.length) e.programcode = 'Choose at least one program'; if (!f.semesters.length) e.semester = 'Choose at least one semester';
  if (!f.categories.length) e.category = 'Choose at least one category'; if (!f.quotas.length) e.quota = 'Choose at least one quota';
  return e;
}
const Chips = ({ label, list, value, onChange, error, empty, action, name = v => v }) => <Box role="group" aria-label={label}><Stack direction="row" gap={1} alignItems="center"><T bold>{label} *</T>{list.length > 1 && <Button size="small" onClick={() => onChange(value.length === list.length ? [] : list)}>{value.length === list.length ? 'Clear' : 'Select all'}</Button>}{action}</Stack>
  <Stack direction="row" gap={1} flexWrap="wrap" sx={{ mt: 0.75 }}>{list.length ? list.map(v => { const on = value.includes(v); return <Chip key={v} clickable label={name(v)} aria-pressed={on} color={on ? 'primary' : 'default'} variant={on ? 'filled' : 'outlined'} onClick={() => onChange(on ? value.filter(x => x !== v) : list.filter(x => x === v || value.includes(x)))} />; }) : <T muted size={13.5}>{empty}</T>}</Stack>{error && <T size={12.5} sx={{ color: '#b91c1c', mt: 0.5 }}>{error}</T>}</Box>;

const Editor = memo(function Editor({ options: o, structureid, year, onClose, onSaved, onLists }) {
  const [f, setF] = useState(() => ({ structure: o.structures.find(s => s._id === structureid) || null, admissionyears: [], academicyear: o.years.includes(year) ? year : o.years[0] || '', programs: [], semesters: [], categories: [], quotas: [], replace: false }));
  const [tried, setTried] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState(''), [server, setServer] = useState({}), [look, setLook] = useState(null), [adding, setAdding] = useState('');
  const closeAdd = useCallback(() => setAdding(''), []);
  // A new quota or category is added to the list and ticked at once.
  const added = useCallback(d => { const k = adding === 'quota' ? 'quotas' : 'categories'; onLists(d); setF(x => ({ ...x, replace: false, [k]: d[k].filter(v => x[k].includes(v) || d.added.some(a => low(a) === low(v))) })); setServer({}); setAdding(''); }, [adding, onLists]);
  const set = patch => { setF(x => ({ ...x, replace: false, ...patch })); setServer({}); setError(''); }, wrong = assignErrors(f), e = { ...(tried ? wrong : {}), ...server }, ok = !Object.keys(wrong).length;
  const programs = useMemo(() => o.programs.filter(p => p.year === f.academicyear && p.programcode), [o.programs, f.academicyear]);
  const semestersOf = list => sortSem([...new Set(list.flatMap(p => { const own = o.semesters.filter(s => s.academicyear === f.academicyear && String(s.programid) === String(p._id)).map(s => s.semester); return own.length ? own : o.semesterOptions; }))]);
  const semesters = semestersOf(f.programs);
  const setPrograms = list => { const has = semestersOf(list); set({ programs: list, semesters: f.semesters.filter(s => has.includes(s)) }); };
  const body = useMemo(() => ({ structureid: f.structure?._id, admissionyears: f.admissionyears, academicyear: f.academicyear, programcodes: f.programs.map(p => p.programcode), semesters: f.semesters, categories: f.categories, quotas: f.quotas }), [f.structure, f.admissionyears, f.academicyear, f.programs, f.semesters, f.categories, f.quotas]);
  useEffect(() => { setLook(null); if (!ok) return undefined; let live = true; const t = setTimeout(() => post('/advanced/preview', body).then(r => live && setLook(r.data)).catch(x => live && setLook({ error: msg(x, 'Unable to check') })), 350); return () => { live = false; clearTimeout(t); }; }, [ok, body]);
  const c = look?.counts, blocked = c?.replace > 0 && !f.replace;
  const save = async () => {
    setTried(true); if (!ok) { setError('Correct the fields marked in red.'); return; } setBusy(true); setError('');
    try { const r = await post('/advanced/assign', { ...body, replace: f.replace }); onSaved(`${f.structure.name} assigned to ${fmt(r.data.counts.total)} combination${r.data.counts.total === 1 ? '' : 's'}`); }
    catch (x) { setServer(x?.response?.data?.errors || {}); setError(msg(x, 'Unable to assign')); setBusy(false); }
  };
  return <Popup open onClose={busy ? undefined : onClose} title="Assign structure advanced" subtitle="Every combination you choose uses this structure in Advanced fee collection" icon={AccountTree} color={COLOR}
    actions={<><Button disabled={busy} onClick={onClose}>Cancel</Button><Button variant="contained" disabled={busy || blocked || !!look?.error} onClick={save} startIcon={busy ? <CircularProgress size={16} color="inherit" /> : <LibraryAddCheck />} sx={{ bgcolor: COLOR, '&:hover': { bgcolor: '#6d28d9' } }}>{c ? `Assign ${fmt(c.total)}` : 'Assign'}</Button></>}>
    <Stack gap={2.25}>
      <Autocomplete size="small" options={o.structures} value={f.structure} getOptionLabel={s => `${s.name} (${inr(s.total)})`} getOptionDisabled={s => s.active !== 'Yes'} isOptionEqualToValue={(a, b) => a._id === b._id} onChange={(_, v) => set({ structure: v })} noOptionsText="No fee structures. Add one in Structurewise." renderInput={p => <TextField {...p} label="Fee structure *" error={!!e.structure} helperText={e.structure || (f.structure ? `${f.structure.items} fee items` : 'From Fees setup > Structurewise')} />} />
      <Box sx={two}>
        <Autocomplete size="small" multiple disableCloseOnSelect options={o.admissionyears} value={f.admissionyears} onChange={(_, v) => set({ admissionyears: v })} renderInput={p => <TextField {...p} label="Admission year *" error={!!e.admissionyear} helperText={e.admissionyear || 'The year the student joined'} />} />
        <Autocomplete size="small" options={o.years} value={f.academicyear || null} onChange={(_, v) => set({ academicyear: v || '', programs: [], semesters: [] })} noOptionsText="No academic years in Program master" renderInput={p => <TextField {...p} label="Academic year *" error={!!e.academicyear} helperText={e.academicyear || 'The year the fee is for'} />} />
      </Box>
      <Box><Autocomplete size="small" multiple disableCloseOnSelect limitTags={4} options={programs} value={f.programs} getOptionLabel={p => `${p.program} (${p.programcode})`} isOptionEqualToValue={(a, b) => a._id === b._id} onChange={(_, v) => setPrograms(v)} noOptionsText={f.academicyear ? `No programs for ${f.academicyear} in Program master` : 'Choose the academic year first'}
        renderOption={(props, p, { selected }) => <li {...props} key={p._id}><Checkbox size="small" checked={selected} sx={{ mr: 1, p: 0 }} />{p.program} ({p.programcode})</li>} renderInput={p => <TextField {...p} label="Programs *" error={!!e.programcode} helperText={e.programcode || (f.programs.length ? `Program code: ${f.programs.slice(0, 8).map(x => x.programcode).join(', ')}${f.programs.length > 8 ? '…' : ''}` : 'Program codes fill in by themselves')} />} />
        <Button size="small" disabled={!programs.length} onClick={() => setPrograms(f.programs.length === programs.length ? [] : programs)}>{programs.length && f.programs.length === programs.length ? 'Clear programs' : `Select all ${programs.length} programs`}</Button></Box>
      <Chips label="Semesters" list={semesters} value={f.semesters} onChange={v => set({ semesters: v })} error={e.semester} name={s => (/^\d+$/.test(s) ? `Semester ${s}` : s)} empty={f.programs.length ? 'No semesters. Add them in Semester master.' : 'Choose programs to see their semesters.'} />
      <Box sx={two}><Chips label="Categories" list={o.categories} value={f.categories} onChange={v => set({ categories: v })} error={e.category} action={<AddButton kind="category" onClick={() => setAdding('category')} />} empty="No categories yet." /><Chips label="Quotas" list={o.quotas} value={f.quotas} onChange={v => set({ quotas: v })} error={e.quota} action={<AddButton kind="quota" onClick={() => setAdding('quota')} />} empty="No quotas yet. Click Add quota." /></Box>
      {look?.error && <Alert severity="warning">{look.error}</Alert>}
      {c && <Alert severity={c.replace ? 'warning' : 'info'} sx={{ borderRadius: '14px' }}><b>{fmt(c.total)}</b> combination{c.total === 1 ? '' : 's'}: {fmt(c.add)} new{c.same ? `, ${fmt(c.same)} already on this structure` : ''}{c.replace ? `, ${fmt(c.replace)} on another structure` : ''}.{c.skipped ? ` ${fmt(c.skipped)} left out, because the program does not have that semester.` : ''}
        {c.replace > 0 && <><T size={13} sx={{ mt: 0.5 }}>{look.conflicts.slice(0, 5).map(x => `${x.admissionyear} ${x.programcode} semester ${x.semester} ${x.category} ${x.quota} (${x.structurename})`).join('; ')}{c.replace > 5 ? '…' : ''}</T><FormControlLabel control={<Checkbox checked={f.replace} onChange={x => setF(y => ({ ...y, replace: x.target.checked }))} />} label={`Replace them with ${f.structure?.name}`} /></>}</Alert>}
      {error && <Alert severity="error">{error}</Alert>}
    </Stack>{adding && <AddNames kind={adding} have={adding === 'quota' ? o.quotas : o.categories} onClose={closeAdd} onAdded={added} />}</Popup>;
});

const Find = memo(function Find({ onFind }) { const [q, setQ] = useState(''); useEffect(() => { const t = setTimeout(() => onFind(low(q)), 250); return () => clearTimeout(t); }, [q, onFind]); return <TextField size="small" placeholder="Find a program, structure or quota" value={q} onChange={e => setQ(e.target.value)} inputProps={{ 'aria-label': 'Find an assignment' }} InputProps={{ startAdornment: <InputAdornment position="start"><Search /></InputAdornment> }} sx={{ minWidth: 270 }} />; });
const COLUMNS = [['admissionyear', 'Admission year', 130], ['academicyear', 'Academic year', 125], ['program', 'Program', 0], ['programcode', 'Program code', 125], ['semester', 'Semester', 95], ['category', 'Category', 105], ['quota', 'Quota', 120], ['structurename', 'Fee structure', 0], ['amount', 'Amount', 120]];
const grid = COLUMNS.map(([field, headerName, width]) => ({ field, headerName, ...(width ? { width } : { flex: 1, minWidth: 180 }), ...(field === 'amount' ? { type: 'number', valueFormatter: ({ value }) => inr(value) } : {}) }));
const FILTERS = [['admissionyear', 'Admission year'], ['academicyear', 'Academic year'], ['programcode', 'Program code'], ['semester', 'Semester'], ['category', 'Category'], ['quota', 'Quota']];
const guide = [['Structure', 'Required. The name in Fees setup > Structurewise.'], ['Admission Year', 'Required. The year the student joined, such as 2025-26.'], ['Academic Year', 'Required. As in Program master.'], ['Program', 'Optional. It is taken from Program master.'], ['Program Code', 'Required. As in Program master for that year.'], ['Semester', 'Required. As in Semester master.'], ['Category', 'Required. As in Category master.'], ['Quota', 'Required. As in Quota master.']].map(([Column, How]) => ({ Column, 'How to fill': How }));
const SHOW = [['structure', 'Structure'], ['admissionyear', 'Admission year'], ['academicyear', 'Academic year'], ['programcode', 'Program code'], ['semester', 'Semester'], ['category', 'Category'], ['quota', 'Quota']];

export default function AssignStructureAdvanced({ structureid, year, onChanged, onToast, go }) {
  const [data, setData] = useState(null), [error, setError] = useState(''), [turn, setTurn] = useState(0), [q, setQ] = useState(''), [filter, setFilter] = useState({}), [picked, setPicked] = useState([]), [editing, setEditing] = useState(false), [upload, setUpload] = useState(false), [removing, setRemoving] = useState(null), find = useDeferredValue(q);
  useEffect(() => { const c = new AbortController(); setError(''); get('/advanced/list', {}, c.signal).then(r => setData(r.data)).catch(e => { if (!c.signal.aborted) setError(msg(e, 'Unable to load the assignments')); }); return () => c.abort(); }, [turn]);
  const changed = useCallback(() => { setTurn(t => t + 1); setPicked([]); onChanged(); }, [onChanged]), lists = useCallback(({ quotas, categories }) => { setData(d => d && { ...d, options: { ...d.options, quotas, categories } }); onChanged(); }, [onChanged]), close = useCallback(() => setEditing(false), []), saved = useCallback(t => { setEditing(false); onToast(t); changed(); }, [changed, onToast]);
  const structure = data?.options.structures.find(s => s._id === structureid), rows = useMemo(() => (data?.rows || []).filter(r => !structureid || r.structureid === structureid), [data, structureid]);
  const values = useMemo(() => Object.fromEntries(FILTERS.map(([k]) => [k, sortSem([...new Set(rows.map(r => r[k]).filter(Boolean))])])), [rows]);
  const shown = useMemo(() => rows.filter(r => FILTERS.every(([k]) => !filter[k] || r[k] === filter[k]) && (!find || low(`${r.program} ${r.programcode} ${r.structurename} ${r.quota} ${r.category}`).includes(find))), [rows, filter, find]);
  const chosen = useMemo(() => { const s = new Set(shown.map(r => r._id)); return picked.filter(id => s.has(id)); }, [picked, shown]), count = f => new Set(rows.map(f)).size;
  const remove = async () => { setRemoving({ busy: true }); try { const r = await post('/advanced/remove', { ids: chosen }); setRemoving(null); onToast(`Removed ${r.data.removed} assignment${r.data.removed === 1 ? '' : 's'}`); changed(); } catch (e) { setRemoving({ error: msg(e, 'Unable to remove') }); } };
  const first = data?.options.structures[0]?.name || 'BAMS First Year', p = data?.options.programs[0], samples = ['General', 'SC'].map(c => ({ Structure: first, 'Admission Year': p?.year || '2026-27', 'Academic Year': p?.year || '2026-27', Program: p?.program || 'Bachelor of Ayurvedic Medicine and Surgery', 'Program Code': p?.programcode || 'BAMS', Semester: data?.options.semesterOptions[0] || '1', Category: c, Quota: data?.options.quotas[0] || 'Management' }));
  const solid = { bgcolor: '#fff', color: COLOR, fontWeight: 700, borderRadius: '12px', '&:hover': { bgcolor: '#f8fafc' } }, line = { color: '#fff', borderColor: 'rgba(255,255,255,.55)', borderRadius: '12px', '&:hover': { borderColor: '#fff' } };
  return <Shell>
    <Box sx={{ p: 3, borderRadius: '22px', color: '#fff', background: 'linear-gradient(120deg, #4c1d95, #7c3aed 55%, #0f766e)' }}><Stack direction="row" gap={2} alignItems="center" flexWrap="wrap"><EventNote sx={{ fontSize: 44 }} /><Box sx={{ flex: 1, minWidth: 260 }}><T bold size={24}>Assign structure advanced</T><T sx={{ opacity: 0.9 }}>Which fee structure a student pays, by admission year, academic year, program, semester, category and quota.</T></Box><Button variant="contained" startIcon={<Add />} disabled={!data} onClick={() => setEditing(true)} sx={solid}>Assign structure</Button><Button variant="outlined" startIcon={<CloudUpload />} disabled={!data} onClick={() => setUpload(true)} sx={line}>Upload from Excel</Button></Stack></Box>
    {structure && <Alert severity="info" action={<Button onClick={() => go({ view: ASSIGN_ADVANCED })}>Show all structures</Button>} sx={{ borderRadius: '14px' }}>Showing only <b>{structure.name}</b>.</Alert>}
    {error && <Alert severity="error" action={<Button onClick={() => setTurn(t => t + 1)}>Retry</Button>}>{error}</Alert>}
    {!data && !error && <Skeleton variant="rounded" height={320} />}
    {data && <><Kpis items={[{ label: 'Assignments', value: fmt(rows.length), color: COLOR, icon: LibraryAddCheck }, { label: 'Fee structures used', value: fmt(count(r => r.structureid)), color: '#4f46e5', icon: ReceiptLong }, { label: 'Programs', value: fmt(count(r => low(r.programcode))), color: '#0f766e', icon: School }, { label: 'Admission years', value: fmt(count(r => r.admissionyear)), color: '#b45309', icon: EventNote }]} />
      {!rows.length ? <Empty title="No structure is assigned here yet" text="Assign a fee structure, or upload the list from Excel. Advanced fee collection reads it when a student has no ledger." action={<Button variant="contained" startIcon={<Add />} onClick={() => setEditing(true)} sx={{ bgcolor: COLOR }}>Assign structure</Button>} /> : <Card elevation={0} sx={panel}>
        <Stack direction="row" gap={1} flexWrap="wrap" alignItems="center" sx={{ mb: 2 }}><Find onFind={setQ} />{FILTERS.map(([k, l]) => <Autocomplete key={k} size="small" sx={{ width: 165 }} options={values[k]} value={filter[k] || null} onChange={(_, v) => setFilter(x => ({ ...x, [k]: v || '' }))} renderInput={x => <TextField {...x} label={l} />} />)}<Box sx={{ flex: 1 }} />
          {chosen.length > 0 && <Button color="error" startIcon={<DeleteOutline />} onClick={() => setRemoving({})}>Remove {fmt(chosen.length)}</Button>}
          <Output name="assign_structure_advanced" disabled={!shown.length} make={() => ({ institution: data.institution, title: 'Assign structure advanced', by: global1.name, subtitle: FILTERS.filter(([k]) => filter[k]).map(([k, l]) => `${l}: ${filter[k]}`).join(', ') || 'All assignments', sections: [{ title: 'Assignments', columns: COLUMNS.map(([k, l]) => [k, l]), rows: shown, money: ['amount'], detail: true }] })} /></Stack>
        <List rows={shown} columns={grid} height={540} checkboxSelection rowSelectionModel={chosen} onRowSelectionModelChange={m => setPicked(m)} /></Card>}</>}
    {editing && data && <Editor options={data.options} structureid={structureid} year={year} onClose={close} onSaved={saved} onLists={lists} />}
    {removing && <Popup open onClose={removing.busy ? undefined : () => setRemoving(null)} title={`Remove ${fmt(chosen.length)} assignment${chosen.length === 1 ? '' : 's'}?`} icon={DeleteOutline} color="#b91c1c" width="xs" actions={<><Button disabled={removing.busy} onClick={() => setRemoving(null)}>Keep</Button><Button variant="contained" color="error" disabled={removing.busy} onClick={remove}>Remove</Button></>}><T>Advanced fee collection will no longer find a structure for these students. Ledgers already created stay as they are.</T>{removing.error && <Alert severity="error" sx={{ mt: 2 }}>{removing.error}</Alert>}</Popup>}
    {upload && <DeskUpload kind="fee-structure-advanced" path="/advanced" title="Upload advanced assignments" note="One row for each combination, up to 500 rows. A combination that is already assigned is refused." color={COLOR} samples={samples} guide={guide} dates={[]} columns={SHOW} resultColumns={SHOW} onClose={() => setUpload(false)} onDone={changed} />}
  </Shell>;
}
