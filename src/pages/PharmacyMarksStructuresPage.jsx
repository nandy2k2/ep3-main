// Pharmacy marks structures: hub card -> structure cards -> per structure, Components and Assign to courses.
import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert, Autocomplete, Box, Breadcrumbs, Button, Card, Checkbox, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Divider, FormControl,
  FormControlLabel, IconButton, InputLabel, LinearProgress, Link, MenuItem, Select, Skeleton, Snackbar, Stack, Switch, TextField, ToggleButton, ToggleButtonGroup, Tooltip, Typography
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import {
  AccountTree, Add, AssignmentInd, Calculate, Close, Delete, DonutLarge, EditNote, Layers, LibraryAdd, Refresh, Replay, UploadFile, WarningAmber, School
} from '@mui/icons-material';
import { DataGrid } from '@mui/x-data-grid';
import { useNavigate, useParams } from 'react-router-dom';
import MenuPageShell from './MenuPageShell';
import {
  ActionCard, AllocationBar, COMPONENT_CODES, EmptyState, Hero, KIND, PM_PAGES, cardGrid, componentColor, componentLabel, errorText, plural, pmGet, pmSend,
  round2, structureIssues, useOptions
} from './PharmacyMarksShared';
import MarksStructureUpload from './MarksStructureUpload';
import { ComponentPass, OverallPass } from './PassRuleFields';
import { partBody, passBody, passErrors, passText } from './passRules';

const key = c => `${c.programcode}|${c.semester}|${c.coursecode}`;
const blankSub = () => ({ name: '', fullmarks: '', scaledmarks: '', questions: 1 });
let seq = 0;
const nextKey = () => `k${++seq}`;
const draftComp = c => ({ _k: nextKey(), code: c.code || '', name: c.name || '', fullmarks: c.fullmarks ?? '', trackpass: !!c.trackpass, passmarks: c.passmarks ?? '', subcomponents: (c.subcomponents || []).map(x => ({ ...x })),
  remedial: { maxmarks: c.remedial?.maxmarks ?? '', copied: !!c.remedial?.copied, subcomponents: (c.remedial?.subcomponents || []).map(x => ({ ...x })) } });
const blankStructure = kind => ({ name: '', description: '', fullmarks: 100, scaledfullmarks: 100, roundoff: false, trackpass: false, passmarks: '', failany: false,
  components: kind === 'general' ? [draftComp({ name: '', fullmarks: '' })] : COMPONENT_CODES.map(code => draftComp({ code, name: code, fullmarks: 0 })) });
const toDraft = (s, kind) => ({
  name: s.name, description: s.description || '', fullmarks: s.fullmarks, scaledfullmarks: s.scaledfullmarks, roundoff: !!s.roundoff, trackpass: !!s.trackpass, passmarks: s.passmarks ?? '', failany: !!s.failany,
  components: kind === 'general' ? s.components.map(draftComp) : COMPONENT_CODES.map(code => draftComp(s.components.find(x => x.code === code) || { code, name: code, fullmarks: 0 }))
});
// The remedial set when "Copy regular to remedial" is ticked: the regular rows, keeping ids of remedial rows with the same name.
const copiedRemedial = c => c.subcomponents.map(x => {
  const same = c.remedial.subcomponents.find(r => r.name && r.name.toLowerCase() === String(x.name).toLowerCase());
  return { name: x.name, fullmarks: x.fullmarks, scaledmarks: x.scaledmarks, questions: x.questions, ...(same?._id ? { _id: same._id } : {}) };
});
const remedialSubs = c => (c.remedial.copied ? copiedRemedial(c) : c.remedial.subcomponents);

/* ---------- Structure editor (isolated draft) ---------- */
const SubRow = memo(function SubRow({ k, set, label, index, sub, onChange, onRemove, readOnly }) {
  const change = field => e => onChange(k, set, index, field, e.target.value);
  const tag = `${label}${set === 'remedial' ? ' remedial' : ''}`;
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: '2fr 1fr 1fr 1fr auto' }, gap: 1.25, alignItems: 'center' }}>
      <TextField size="small" label="Sub-component" value={sub.name} onChange={change('name')} required disabled={readOnly} inputProps={{ 'aria-label': `${tag} sub-component ${index + 1} name` }} sx={{ gridColumn: { xs: '1 / -1', md: 'auto' } }} />
      <TextField size="small" type="number" label="Full marks" value={sub.fullmarks} onChange={change('fullmarks')} disabled={readOnly} inputProps={{ min: 0, step: 'any', 'aria-label': `${tag} sub-component ${index + 1} full marks` }} />
      <TextField size="small" type="number" label="Scaled to" value={sub.scaledmarks} onChange={change('scaledmarks')} disabled={readOnly} inputProps={{ min: 0, step: 'any', 'aria-label': `${tag} sub-component ${index + 1} scaled to` }} />
      <TextField size="small" type="number" label="Questions" value={sub.questions} onChange={change('questions')} disabled={readOnly} inputProps={{ min: 1, max: 100, step: 1, 'aria-label': `${tag} sub-component ${index + 1} questions` }} />
      <Tooltip title="Remove sub-component"><span><IconButton disabled={readOnly} aria-label={`Remove ${tag} sub-component ${index + 1}`} onClick={() => onRemove(k, set, index)}><Delete /></IconButton></span></Tooltip>
    </Box>
  );
});

const ComponentPanel = memo(function ComponentPanel({ component: c, index, general, passError, onField, onRemedial, onSub, onAddSub, onRemoveSub, onRemove }) {
  const [view, setView] = useState('regular');
  const color = componentColor(c.code || `C${index + 1}`), full = Number(c.fullmarks) || 0;
  const label = general ? c.name || `Component ${index + 1}` : c.code;
  const rem = remedialSubs(c), list = view === 'regular' ? c.subcomponents : rem;
  const scaled = round2(list.reduce((t, x) => t + (Number(x.scaledmarks) || 0), 0));
  const maxBad = c.remedial.maxmarks !== '' && c.remedial.maxmarks != null && Number(c.remedial.maxmarks) > full;
  return (
    <Card elevation={0} sx={{ borderRadius: '16px', border: '1px solid', borderColor: alpha(color, 0.35), borderLeft: `5px solid ${color}`, p: 2 }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} gap={1.5} alignItems={{ sm: 'center' }}>
        <Box sx={{ minWidth: 40, height: 40, px: 1, borderRadius: '12px', display: 'grid', placeItems: 'center', bgcolor: alpha(color, 0.12), color, fontWeight: 800, fontSize: general ? 14 : 18 }}>{general ? index + 1 : c.code}</Box>
        <TextField size="small" required={general} label={general ? 'Component name' : `Component ${c.code} name`} value={c.name} onChange={e => onField(c._k, 'name', e.target.value)} inputProps={{ 'aria-label': general ? `Component ${index + 1} name` : `Component ${c.code} name` }} sx={{ flex: 1 }} />
        <TextField size="small" type="number" label={`Full marks of ${label}`} value={c.fullmarks} onChange={e => onField(c._k, 'fullmarks', e.target.value)} inputProps={{ min: 0, step: 'any', 'aria-label': `Full marks of ${general ? `component ${index + 1}` : c.code}` }} sx={{ width: { sm: 190 } }} />
        {general && <Tooltip title="Remove component"><IconButton aria-label={`Remove component ${index + 1}`} onClick={() => onRemove(c._k)}><Delete /></IconButton></Tooltip>}
      </Stack>
      <ComponentPass label={label} full={c.fullmarks} track={c.trackpass} passmarks={c.passmarks} error={passError} onTrack={v => onField(c._k, 'trackpass', v)} onMarks={v => onField(c._k, 'passmarks', v)} />
      <Stack direction={{ xs: 'column', sm: 'row' }} gap={1.5} alignItems={{ sm: 'center' }} mt={2}>
        <ToggleButtonGroup size="small" exclusive value={view} onChange={(_, v) => v && setView(v)} aria-label={`${label} sub-component set`}>
          <ToggleButton value="regular" sx={{ px: 2, fontWeight: 700 }}>Regular · {c.subcomponents.length}</ToggleButton>
          <ToggleButton value="remedial" sx={{ px: 2, fontWeight: 700, '&.Mui-selected': { color: '#e11d48', bgcolor: alpha('#e11d48', 0.1) } }}>Remedial · {rem.length}</ToggleButton>
        </ToggleButtonGroup>
        <Box sx={{ flex: 1 }} />
        <Chip size="small" color={list.length && scaled !== full ? 'warning' : 'default'} label={`${view === 'regular' ? 'Regular' : 'Remedial'} sub-components scale to ${scaled} / ${full}`} />
      </Stack>
      {view === 'remedial' && (
        <Box sx={{ mt: 2, p: 1.5, borderRadius: '12px', bgcolor: alpha('#e11d48', 0.04), border: '1px dashed', borderColor: alpha('#e11d48', 0.3) }}>
          <Stack direction={{ xs: 'column', md: 'row' }} gap={2} alignItems={{ md: 'center' }}>
            <TextField size="small" type="number" label="Remedial max marks" value={c.remedial.maxmarks} error={maxBad} onChange={e => onRemedial(c._k, 'maxmarks', e.target.value)}
              helperText={maxBad ? `Cannot be more than ${full}` : 'Optional cap on this component'} inputProps={{ min: 0, step: 'any', 'aria-label': `${label} remedial max marks` }} sx={{ width: { md: 210 } }} />
            <FormControlLabel control={<Checkbox checked={c.remedial.copied} onChange={e => onRemedial(c._k, 'copied', e.target.checked)} inputProps={{ 'aria-label': `Copy ${label} regular to remedial` }} />} label="Copy regular to remedial" />
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            For a student with remedial marks, this component's remedial total replaces the regular total. <b>If Remedial max marks is blank, the actual remedial marks are counted</b>; otherwise they are capped at it.
            {c.remedial.copied ? ' The remedial set follows the regular set while Copy is ticked.' : ''}
          </Typography>
        </Box>
      )}
      <Stack gap={1.25} mt={2}>
        {list.map((x, i) => <SubRow key={x._id || `${view}${i}`} k={c._k} set={view} label={label} index={i} sub={x} onChange={onSub} onRemove={onRemoveSub} readOnly={view === 'remedial' && c.remedial.copied} />)}
        {view === 'remedial' && !list.length && <Typography variant="body2" color="text.secondary">No remedial sub-components. Remedial marks cannot be entered for {label} until you add them or tick Copy.</Typography>}
        <Box><Button size="small" startIcon={<Add />} disabled={view === 'remedial' && c.remedial.copied} onClick={() => onAddSub(c._k, view)} sx={{ color: view === 'remedial' ? '#e11d48' : color }}>Add {view} sub-component to {label}</Button></Box>
      </Stack>
    </Card>
  );
});

export const StructureEditor = memo(function StructureEditor({ initial, kind = 'pharmacy', onSaved, onCancel }) {
  const general = kind === 'general';
  const [draft, setDraft] = useState(() => (initial ? toDraft(initial, kind) : blankStructure(kind)));
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const issues = useMemo(() => structureIssues({ ...draft, components: draft.components.map(c => ({ ...c, code: c.code || 'C0', remedial: { ...c.remedial, subcomponents: remedialSubs(c) } })) }), [draft]);
  const [tried, setTried] = useState(false), wrong = useMemo(() => passErrors(draft, c => c._k), [draft]), shown = tried ? wrong : {}, setPass = useCallback(p => setDraft(d => ({ ...d, ...p })), []);
  const setTop = field => e => setDraft(d => ({ ...d, [field]: field === 'roundoff' ? e.target.checked : e.target.value }));
  const mapComp = (k, fn) => setDraft(d => ({ ...d, components: d.components.map(c => (c._k === k ? fn(c) : c)) }));
  const withSet = (c, set, fn) => (set === 'remedial' ? { ...c, remedial: { ...c.remedial, subcomponents: fn(c.remedial.subcomponents) } } : { ...c, subcomponents: fn(c.subcomponents) });
  const onField = useCallback((k, field, value) => mapComp(k, c => ({ ...c, [field]: value })), []);
  // Unticking Copy keeps the copied rows as an editable remedial set.
  const onRemedial = useCallback((k, field, value) => mapComp(k, c => ({ ...c, remedial: { ...c.remedial, ...(field === 'copied' && !value ? { subcomponents: copiedRemedial(c) } : {}), [field]: value } })), []);
  const onSub = useCallback((k, set, index, field, value) => mapComp(k, c => withSet(c, set, list => list.map((x, i) => (i === index ? { ...x, [field]: value } : x)))), []);
  const onAddSub = useCallback((k, set) => mapComp(k, c => withSet(c, set, list => [...list, blankSub()])), []);
  const onRemoveSub = useCallback((k, set, index) => mapComp(k, c => withSet(c, set, list => list.filter((_, i) => i !== index))), []);
  const onRemove = useCallback(k => setDraft(d => ({ ...d, components: d.components.filter(c => c._k !== k) })), []);
  const addComponent = () => setDraft(d => ({ ...d, components: [...d.components, draftComp({ name: '', fullmarks: '' })] }));
  const save = async e => {
    e.preventDefault(); setTried(true); if (Object.keys(wrong).length) { setError('Correct the pass marks shown in red'); return; }
    setBusy(true); setError('');
    const num = v => (v === '' || v == null ? v : Number(v));
    const subs = list => list.map(x => ({ ...x, fullmarks: num(x.fullmarks), scaledmarks: num(x.scaledmarks), questions: num(x.questions) }));
    const body = {
      kind, name: draft.name, description: draft.description, roundoff: draft.roundoff, fullmarks: num(draft.fullmarks), scaledfullmarks: num(draft.scaledfullmarks), ...passBody(draft), failany: draft.failany,
      components: draft.components.map(c => ({ code: c.code, name: c.name, fullmarks: num(c.fullmarks) || 0, ...partBody(c), subcomponents: subs(c.subcomponents),
        remedial: { maxmarks: c.remedial.maxmarks === '' || c.remedial.maxmarks == null ? null : Number(c.remedial.maxmarks), copied: c.remedial.copied, subcomponents: subs(remedialSubs(c)) } }))
    };
    try { const r = initial ? await pmSend('put', `/structures/${initial._id}`, body) : await pmSend('post', '/structures', body); onSaved(r.structure, r.message); }
    catch (err) { setError(errorText(err)); } finally { setBusy(false); }
  };
  const allocated = round2(draft.components.reduce((t, c) => t + (Number(c.fullmarks) || 0), 0));
  const bar = draft.components.map((c, i) => ({ ...c, code: c.code || `C${i + 1}`, name: c.name || `Component ${i + 1}` }));
  return (
    <Stack component="form" onSubmit={save} gap={2.5}>
      {error && <Alert severity="error">{error}</Alert>}
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: '2fr 1fr 1fr auto' }, alignItems: 'center' }}>
        <TextField required autoFocus label="Structure name" value={draft.name} onChange={setTop('name')} />
        <TextField required type="number" label="Full marks" value={draft.fullmarks} onChange={setTop('fullmarks')} inputProps={{ min: 0, step: 'any' }} />
        <TextField required type="number" label="Scaled full marks" helperText="Marks obtained are scaled to this" value={draft.scaledfullmarks} onChange={setTop('scaledfullmarks')} inputProps={{ min: 0, step: 'any' }} />
        <FormControlLabel control={<Switch checked={draft.roundoff} onChange={setTop('roundoff')} />} label="Round off final marks" />
      </Box>
      <TextField label="Description" value={draft.description} onChange={setTop('description')} multiline minRows={1} />
      <Card elevation={0} sx={{ p: 2, borderRadius: '14px', bgcolor: 'action.hover' }}>
        <Stack direction="row" justifyContent="space-between" mb={1}>
          <Typography fontWeight={700}>Full marks allocation</Typography>
          <Typography fontWeight={700} color={allocated === round2(Number(draft.fullmarks) || 0) ? 'success.main' : 'warning.main'}>{allocated} / {Number(draft.fullmarks) || 0}</Typography>
        </Stack>
        <AllocationBar components={bar} total={draft.fullmarks} />
      </Card>
      <Alert severity="info" icon={<Replay />} sx={{ borderRadius: '12px' }}>
        Each component has a <b>Regular</b> and a <b>Remedial</b> sub-component set. Open the Remedial tab of a component to add its remedial set (or tick <b>Copy regular to remedial</b>) and an optional max marks. If Remedial max marks is blank, the actual remedial marks are counted for that component.
      </Alert>
      {draft.components.map((c, i) => <ComponentPanel key={c._k} component={c} index={i} general={general} passError={shown[`${c._k}.passmarks`]} onField={onField} onRemedial={onRemedial} onSub={onSub} onAddSub={onAddSub} onRemoveSub={onRemoveSub} onRemove={onRemove} />)}
      {general && <Box><Button startIcon={<Add />} onClick={addComponent} disabled={draft.components.length >= 20} sx={{ borderRadius: '10px' }}>Add component</Button></Box>}
      <OverallPass d={draft} set={setPass} errors={shown} />
      {issues.length > 0 && <Alert severity="warning" icon={<WarningAmber />}><b>Fix before processing:</b> {issues.join(' · ')}. You can save and finish later.</Alert>}
      <Stack direction="row" justifyContent="flex-end" gap={1}>
        <Button onClick={onCancel} disabled={busy}>Cancel</Button>
        <Button type="submit" variant="contained" disabled={busy} sx={{ borderRadius: '10px', px: 3 }}>{initial ? 'Save structure' : 'Create structure'}</Button>
      </Stack>
    </Stack>
  );
});

/* ---------- Assign structure to courses (academic year first, then cascade) ---------- */
export const AssignCourses = memo(function AssignCourses({ structure, onSaved, onCancel }) {
  const [year, setYear] = useState(''), [regulation, setRegulation] = useState(''), [programs, setPrograms] = useState([]), [semesters, setSemesters] = useState([]), [courses, setCourses] = useState([]);
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [result, setResult] = useState(null);
  const programcodes = programs.map(p => p.programcode).join(',');
  const years = useOptions('/options/years', {});
  const regs = useOptions('/options/regulations', { academicyear: year }, !!year);
  const progs = useOptions('/options/programs', { academicyear: year, regulation }, !!year && !!regulation);
  const sems = useOptions('/options/semesters', { academicyear: year, regulation, programcodes }, !!programcodes);
  const list = useOptions('/options/courses', { academicyear: year, regulation, programcodes, semesters: semesters.join(',') }, !!programcodes && semesters.length > 0);
  const available = useMemo(() => (list.data || []).map(c => ({ ...c, taken: c.structureid && c.structureid !== String(structure._id), here: c.structureid === String(structure._id) })), [list.data, structure._id]);
  useEffect(() => { setCourses(cs => cs.filter(c => available.some(a => key(a) === key(c) && !a.taken))); }, [available]);
  const save = async () => {
    setBusy(true); setError(''); setResult(null);
    try { const r = await pmSend('post', `/structures/${structure._id}/courses`, { academicyear: year, regulation, courses: courses.map(({ programcode, semester, coursecode }) => ({ programcode, semester, coursecode })) }); setResult(r); setCourses([]); onSaved(r.message); }
    catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };
  const selectable = available.filter(a => !a.taken && !a.here);
  return (
    <Stack gap={2}>
      {error && <Alert severity="error">{error}</Alert>}
      {result?.skipped?.length > 0 && <Alert severity="warning">Not assigned: {result.skipped.join('; ')}</Alert>}
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } }}>
        <FormControl required><InputLabel id="pm-ay">Academic year</InputLabel>
          <Select labelId="pm-ay" label="Academic year" value={year} onChange={e => { setYear(e.target.value); setRegulation(''); setPrograms([]); setSemesters([]); setCourses([]); }}>
            {(years.data || []).map(y => <MenuItem key={y} value={y}>{y}</MenuItem>)}
          </Select></FormControl>
        <FormControl required disabled={!year}><InputLabel id="pm-reg">Regulation</InputLabel>
          <Select labelId="pm-reg" label="Regulation" value={regulation} onChange={e => { setRegulation(e.target.value); setPrograms([]); setSemesters([]); setCourses([]); }}>
            {(regs.data || []).map(y => <MenuItem key={y} value={y}>{y}</MenuItem>)}
          </Select></FormControl>
      </Box>
      <Autocomplete multiple disableCloseOnSelect disabled={!regulation} options={progs.data || []} loading={progs.loading} value={programs}
        isOptionEqualToValue={(o, v) => o.programcode === v.programcode} getOptionLabel={o => o.program}
        onChange={(_, v) => { setPrograms(v); setSemesters([]); setCourses([]); }}
        renderOption={(p, o) => <li {...p} key={o.programcode}><Box><Typography>{o.program}</Typography><Typography variant="caption" color="text.secondary">{o.programcode}</Typography></Box></li>}
        renderInput={p => <TextField {...p} label="Programs" placeholder="Search programs" />} />
      <TextField label="Program codes" value={programcodes.split(',').filter(Boolean).join(', ')} InputProps={{ readOnly: true }} helperText="Selected automatically from the programs" />
      <Autocomplete multiple disableCloseOnSelect disabled={!programcodes} options={sems.data || []} value={semesters} loading={sems.loading}
        onChange={(_, v) => { setSemesters(v); }} renderInput={p => <TextField {...p} label="Semesters" />} />
      <Stack direction="row" alignItems="center" gap={1}>
        <Autocomplete multiple disableCloseOnSelect sx={{ flex: 1 }} disabled={!semesters.length} loading={list.loading} options={available} value={courses}
          getOptionDisabled={o => o.taken || o.here} isOptionEqualToValue={(o, v) => key(o) === key(v)} groupBy={o => `${o.program} · Semester ${o.semester}`}
          getOptionLabel={o => `${o.course} (${o.coursecode})`} onChange={(_, v) => setCourses(v)}
          renderOption={(p, o) => <li {...p} key={key(o)}><Stack direction="row" gap={1} alignItems="center" sx={{ width: '100%' }}><Typography sx={{ flex: 1 }}>{o.course} <Typography component="span" variant="caption" color="text.secondary">{o.coursecode}</Typography></Typography>{o.here ? <Chip size="small" color="success" label="Already here" /> : o.taken ? <Chip size="small" label={`Uses ${o.structure || 'another structure'}`} /> : null}</Stack></li>}
          renderInput={p => <TextField {...p} label="Courses" placeholder="Search courses" />} />
        <Button disabled={!selectable.length} onClick={() => setCourses(selectable)}>Select all ({selectable.length})</Button>
      </Stack>
      <Stack direction="row" justifyContent="flex-end" gap={1}>
        <Button onClick={onCancel} disabled={busy}>Close</Button>
        <Button variant="contained" disabled={busy || !courses.length} startIcon={<LibraryAdd />} onClick={save} sx={{ borderRadius: '10px' }}>Assign {courses.length ? plural(courses.length, 'course') : 'courses'}</Button>
      </Stack>
    </Stack>
  );
});

/* ---------- Cards ---------- */
const StructureCard = memo(function StructureCard({ s, onOpen }) {
  const color = KIND[s.kind || 'pharmacy'].color;
  return (
    <ActionCard icon={AccountTree} color={color} title={s.name} caption={`${s.fullmarks} → ${s.scaledfullmarks}${s.roundoff ? ' · rounded' : ''}`} onClick={() => onOpen(s._id)}>
      <AllocationBar components={s.allocation} total={s.fullmarks} />
      <Stack direction="row" gap={1} mt={2} flexWrap="wrap">
        <Chip size="small" icon={<Layers />} label={`${plural(s.components, 'component')} · ${plural(s.subcomponents, 'sub-component')}`} />
        {s.remedialsubcomponents > 0 && <Chip size="small" icon={<Replay />} sx={{ bgcolor: alpha('#e11d48', 0.1), color: '#e11d48', '& .MuiChip-icon': { color: '#e11d48' } }} label={`${s.remedialsubcomponents} remedial`} />}
        <Chip size="small" icon={<School />} color={s.courses ? 'primary' : 'default'} variant={s.courses ? 'filled' : 'outlined'} label={plural(s.courses, 'course')} />
        {s.issues.length > 0 && <Chip size="small" color="warning" icon={<WarningAmber />} label={plural(s.issues.length, 'issue')} />}
      </Stack>
      {s.courses > 0 && (
        <Box mt={1.5}>
          <Typography variant="caption" color="text.secondary" fontWeight={700}>SEMESTER-WISE</Typography>
          <Stack direction="row" gap={0.75} flexWrap="wrap" mt={0.5}>{s.semesters.map(x => <Chip key={x.semester} size="small" variant="outlined" label={`Sem ${x.semester}: ${x.courses}`} />)}</Stack>
          <Typography variant="caption" color="text.secondary" fontWeight={700} component="div" mt={1}>PROGRAM-WISE</Typography>
          {s.programs.slice(0, 3).map(p => (
            <Stack key={p.programcode} direction="row" justifyContent="space-between"><Typography variant="body2" noWrap sx={{ mr: 1 }}>{p.program}</Typography><Typography variant="body2" fontWeight={700}>{p.courses}</Typography></Stack>
          ))}
          {s.programs.length > 3 && <Typography variant="caption" color="text.secondary">+{s.programs.length - 3} more programs</Typography>}
        </Box>
      )}
    </ActionCard>
  );
});

const mapColumns = onRemove => [
  { field: 'academicyear', headerName: 'Academic year', width: 120 }, { field: 'regulation', headerName: 'Regulation', width: 110 },
  { field: 'program', headerName: 'Program', flex: 1, minWidth: 160 }, { field: 'programcode', headerName: 'Program code', width: 120 },
  { field: 'semester', headerName: 'Semester', width: 90 }, { field: 'course', headerName: 'Course', flex: 1, minWidth: 180 }, { field: 'coursecode', headerName: 'Course code', width: 120 },
  { field: 'remove', headerName: '', width: 60, sortable: false, filterable: false, renderCell: p => <Tooltip title="Remove from structure"><IconButton size="small" aria-label={`Remove ${p.row.coursecode}`} onClick={() => onRemove(p.row)}><Delete fontSize="small" /></IconButton></Tooltip> }
];
const MapGrid = memo(function MapGrid({ rows, onRemove }) {
  const columns = useMemo(() => mapColumns(onRemove), [onRemove]);
  return <Box sx={{ height: 420 }}><DataGrid rows={rows} getRowId={r => r._id} columns={columns} disableRowSelectionOnClick density="compact" initialState={{ sorting: { sortModel: [{ field: 'semester', sort: 'asc' }] } }} sx={{ border: 0 }} /></Box>;
});

export default function PharmacyMarksStructuresPage({ kind = 'pharmacy' }) {
  const { structureid } = useParams(), navigate = useNavigate(), home = KIND[kind].structures, general = kind === 'general', accent = KIND[kind].color;
  const [data, setData] = useState(null), [detail, setDetail] = useState(null), [error, setError] = useState(''), [notice, setNotice] = useState('');
  const [dialog, setDialog] = useState(null), [uploading, setUploading] = useState(false), [tick, setTick] = useState(0);
  const refresh = useCallback(() => setTick(t => t + 1), []), closeUpload = useCallback(() => setUploading(false), []);
  useEffect(() => {
    const c = new AbortController(); setError('');
    pmGet('/structures', { kind }, c.signal).then(d => { if (!c.signal.aborted) setData(d); }).catch(e => { if (!c.signal.aborted) setError(errorText(e)); });
    return () => c.abort();
  }, [tick, kind]);
  const single = structureid && structureid !== 'all';
  useEffect(() => {
    if (!single) { setDetail(null); return undefined; }
    const c = new AbortController();
    pmGet(`/structures/${structureid}`, undefined, c.signal).then(d => { if (!c.signal.aborted) setDetail(d); }).catch(e => { if (!c.signal.aborted) setError(errorText(e)); });
    return () => c.abort();
  }, [single, structureid, tick]);
  const saved = useCallback((s, message) => { setDialog(null); setNotice(message || 'Saved'); refresh(); if (s?._id) navigate(`${home}/${s._id}`); }, [navigate, refresh, home]);
  const removeMap = useCallback(async row => {
    if (!window.confirm(`Remove ${row.course || row.coursecode} (semester ${row.semester}) from this structure?`)) return;
    try { const r = await pmSend('delete', `/course-maps/${row._id}`); setNotice(r.message); refresh(); } catch (e) { setError(errorText(e)); }
  }, [refresh]);
  const removeStructure = async () => {
    if (!window.confirm(`Delete structure ${detail.structure.name}?`)) return;
    try { const r = await pmSend('delete', `/structures/${detail.structure._id}`); setNotice(r.message); refresh(); navigate(`${home}/all`); } catch (e) { setError(errorText(e)); }
  };
  const structures = useMemo(() => data?.structures || [], [data]);
  const totals = useMemo(() => ({ courses: structures.reduce((t, s) => t + s.courses, 0), ready: structures.filter(s => !s.issues.length).length }), [structures]);
  const crumbs = [<Link key="h" component="button" underline="hover" onClick={() => navigate(home)}>{general ? 'General marks' : 'Pharmacy marks'}</Link>];
  if (structureid) crumbs.push(<Link key="a" component="button" underline="hover" onClick={() => navigate(`${home}/all`)}>Structures</Link>);
  if (single && detail) crumbs.push(<Typography key="s" color="text.primary">{detail.structure.name}</Typography>);
  const summary = detail?.summary;
  return (
    <MenuPageShell title={general ? 'General marks structures' : 'Pharmacy marks structures'}>
      <Stack gap={3} sx={{ p: { xs: 2, md: 3 }, minWidth: 0 }}>
        <Hero icon={AccountTree} color={accent} title={general ? 'General marks structures' : 'Pharmacy marks processing'} subtitle={general ? 'Components and sub-components with any names, Regular and Remedial sets, mapped to courses' : 'Structures, course mapping, marks entry and processing in one flow'}
          stats={[{ label: 'Structures', value: structures.length }, { label: 'Ready', value: totals.ready }, { label: 'Courses mapped', value: totals.courses }]} />
        <Stack direction="row" alignItems="center" gap={1}><Breadcrumbs sx={{ flex: 1 }}>{crumbs}</Breadcrumbs>{data && !single && <Button variant="outlined" startIcon={<UploadFile />} onClick={() => setUploading(true)} sx={{ borderRadius: '10px', color: accent, borderColor: alpha(accent, 0.5) }}>Bulk upload</Button>}<IconButton aria-label="Refresh" onClick={refresh}><Refresh /></IconButton></Stack>
        {error && <Alert severity="error" onClose={() => setError('')}>{error}</Alert>}
        {!data && !error && <Box sx={cardGrid(280)}>{[0, 1, 2].map(i => <Skeleton key={i} variant="rounded" height={170} sx={{ borderRadius: '18px' }} />)}</Box>}
        {data && !structureid && (
          <Box sx={cardGrid(280)}>
            <ActionCard icon={AccountTree} color={accent} title={general ? 'General structures' : 'Structures'} value={structures.length} caption={`${totals.ready} ready · ${plural(totals.courses, 'course')} mapped`} onClick={() => navigate(`${home}/all`)} />
            <ActionCard icon={AssignmentInd} color="#0d9488" title="Marks entry assignment" value={data.assignments} caption="Who enters which component, and when" onClick={() => navigate(KIND[kind].assign)} />
            <ActionCard icon={EditNote} color="#d97706" title="Marks entry" caption="Your assigned courses and components" onClick={() => navigate(PM_PAGES.entry)} />
            <ActionCard icon={DonutLarge} color="#db2777" title="Entry progress" caption="Completion across assignments" onClick={() => navigate(PM_PAGES.progress)} />
            <ActionCard icon={Calculate} color="#2563eb" title="Marks processing" caption="Aggregate, scale and export" onClick={() => navigate(PM_PAGES.processing)} />
          </Box>
        )}
        {data && structureid === 'all' && (
          <Box sx={cardGrid(300)}>
            <Card elevation={0} sx={{ borderRadius: '18px', border: '2px dashed', borderColor: 'divider', display: 'grid', placeItems: 'center', minHeight: 170 }}>
              <Button size="large" startIcon={<Add />} onClick={() => setDialog({ kind: 'new' })}>{general ? 'New general structure' : 'New structure'}</Button>
            </Card>
            {structures.map(s => <StructureCard key={s._id} s={s} onOpen={id => navigate(`${home}/${id}`)} />)}
          </Box>
        )}
        {single && !detail && !error && <LinearProgress />}
        {single && detail && (
          <Stack gap={3}>
            <Stack direction={{ xs: 'column', md: 'row' }} gap={2} alignItems={{ md: 'center' }}>
              <Box sx={{ flex: 1 }}>
                <Typography variant="h5" fontWeight={800}>{detail.structure.name}</Typography>
                <Typography color="text.secondary">Full marks {summary.fullmarks} scaled to {summary.scaledfullmarks}{summary.roundoff ? ', final rounded off' : ''}{detail.structure.description ? ` · ${detail.structure.description}` : ''}</Typography>
              </Box>
              <Button color="error" startIcon={<Delete />} onClick={removeStructure} disabled={summary.courses > 0}>Delete</Button>
            </Stack>
            {summary.issues.length > 0 && <Alert severity="warning">Processing is blocked until fixed: {summary.issues.join(' · ')}</Alert>}
            <Box sx={cardGrid(320)}>
              <ActionCard icon={Layers} color={accent} title="Components" value={summary.subcomponents} caption={`${plural(summary.components, 'component')} · Regular and Remedial sub-components, questions and scaling`} onClick={() => setDialog({ kind: 'edit' })}>
                <AllocationBar components={summary.allocation} total={summary.fullmarks} />
                {passText(detail.structure) && <Typography variant="body2" sx={{ mt: 1.25, fontWeight: 700, color: '#059669' }}>Pass marks: {passText(detail.structure)}</Typography>}
                <Stack direction="row" gap={0.75} mt={1.5} flexWrap="wrap">{detail.structure.components.map(c => (c.subcomponents || []).map(x => <Chip key={x._id} size="small" variant="outlined" sx={{ borderColor: alpha(componentColor(c.code), 0.5) }} label={`${componentLabel(c)} · ${x.name} · ${x.questions}Q · ${x.fullmarks}→${x.scaledmarks}`} />))}</Stack>
                {summary.remedialsubcomponents > 0 && (
                  <Stack direction="row" gap={0.75} mt={1} flexWrap="wrap" alignItems="center">
                    <Typography variant="caption" fontWeight={800} sx={{ color: '#e11d48' }}>REMEDIAL</Typography>
                    {detail.structure.components.map(c => (c.remedial?.subcomponents || []).map(x => <Chip key={x._id} size="small" variant="outlined" sx={{ borderColor: alpha('#e11d48', 0.4) }} label={`${componentLabel(c)} · ${x.name} · ${x.questions}Q`} />))}
                    {summary.allocation.filter(c => c.remedial).map(c => <Chip key={`max${c.code}`} size="small" sx={{ bgcolor: alpha('#e11d48', 0.08) }} label={c.maxmarks != null ? `${componentLabel(c)}: capped at ${c.maxmarks}` : `${componentLabel(c)}: actual remedial marks`} />)}
                  </Stack>
                )}
              </ActionCard>
              <ActionCard icon={LibraryAdd} color="#0d9488" title="Assign to courses" value={summary.courses} caption="Academic year, regulation, programs, semesters and courses" onClick={() => setDialog({ kind: 'assign' })}>
                <Stack direction="row" gap={0.75} flexWrap="wrap">{summary.semesters.map(x => <Chip key={x.semester} size="small" label={`Sem ${x.semester}: ${x.courses}`} />)}</Stack>
                <Stack mt={1}>{summary.programs.map(p => <Stack key={p.programcode} direction="row" justifyContent="space-between"><Typography variant="body2">{p.program} <Typography component="span" variant="caption" color="text.secondary">{p.programcode}</Typography></Typography><Typography variant="body2" fontWeight={700}>{plural(p.courses, 'course')}</Typography></Stack>)}</Stack>
              </ActionCard>
            </Box>
            <Card elevation={0} sx={{ borderRadius: '18px', border: '1px solid', borderColor: 'divider' }}>
              <Typography fontWeight={700} sx={{ p: 2, pb: 0 }}>Courses using this structure</Typography>
              {detail.maps.length ? <MapGrid rows={detail.maps} onRemove={removeMap} /> : <EmptyState icon={School} title="No courses yet" text="Use Assign to courses to map this structure." />}
            </Card>
          </Stack>
        )}
      </Stack>
      <Dialog open={!!dialog} onClose={() => setDialog(null)} fullWidth maxWidth={dialog?.kind === 'assign' ? 'md' : 'lg'} scroll="paper" sx={{ '& .MuiDialog-container': { pt: '65px', boxSizing: 'border-box' }, '& .MuiDialog-paper': { my: 2, maxHeight: 'calc(100% - 32px)' } }}>
        <DialogTitle component="div" sx={{ fontWeight: 800, fontSize: 20, pr: 7 }}>
          {dialog?.kind === 'new' ? (general ? 'New general marks structure' : 'New marks structure') : dialog?.kind === 'edit' ? `Components · ${detail?.structure.name}` : `Assign ${detail?.structure.name || ''} to courses`}
          <IconButton aria-label="Close" sx={{ position: 'absolute', right: 12, top: 12 }} onClick={() => setDialog(null)}><Close /></IconButton>
        </DialogTitle>
        <Divider />
        <DialogContent>
          {dialog?.kind === 'new' && <StructureEditor kind={kind} onSaved={saved} onCancel={() => setDialog(null)} />}
          {dialog?.kind === 'edit' && detail && <StructureEditor kind={kind} initial={detail.structure} onSaved={saved} onCancel={() => setDialog(null)} />}
          {dialog?.kind === 'assign' && detail && <AssignCourses structure={detail.structure} onSaved={m => { setNotice(m); refresh(); }} onCancel={() => setDialog(null)} />}
        </DialogContent>
        <DialogActions sx={{ display: 'none' }} />
      </Dialog>
      {uploading && <MarksStructureUpload kind={kind} onClose={closeUpload} onDone={refresh} />}
      <Snackbar open={!!notice} autoHideDuration={4000} onClose={() => setNotice('')} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}><Alert severity="success" variant="filled" onClose={() => setNotice('')}>{notice}</Alert></Snackbar>
    </MenuPageShell>
  );
}

