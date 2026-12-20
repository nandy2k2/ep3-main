// Pharmacy marks structures: hub card -> structure cards -> per structure, Components and Assign to courses.
import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert, Autocomplete, Box, Breadcrumbs, Button, Card, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Divider, FormControl,
  FormControlLabel, IconButton, InputLabel, LinearProgress, Link, MenuItem, Select, Skeleton, Snackbar, Stack, Switch, TextField, Tooltip, Typography
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import {
  AccountTree, Add, AssignmentInd, Calculate, Close, Delete, DonutLarge, EditNote, Layers, LibraryAdd, Refresh, WarningAmber, School
} from '@mui/icons-material';
import { DataGrid } from '@mui/x-data-grid';
import { useNavigate, useParams } from 'react-router-dom';
import MenuPageShell from './MenuPageShell';
import {
  ActionCard, AllocationBar, COMPONENT_CODES, COMPONENT_COLORS, EmptyState, Hero, PM_PAGES, cardGrid, errorText, plural, pmGet, pmSend,
  round2, structureIssues, useOptions
} from './PharmacyMarksShared';

const home = PM_PAGES.structures;
const key = c => `${c.programcode}|${c.semester}|${c.coursecode}`;
const blankSub = () => ({ name: '', fullmarks: '', scaledmarks: '', questions: 1 });
const blankStructure = () => ({ name: '', description: '', fullmarks: 100, scaledfullmarks: 100, roundoff: false, components: COMPONENT_CODES.map(code => ({ code, name: code, fullmarks: 0, subcomponents: [] })) });
const toDraft = s => ({
  name: s.name, description: s.description || '', fullmarks: s.fullmarks, scaledfullmarks: s.scaledfullmarks, roundoff: !!s.roundoff,
  components: COMPONENT_CODES.map(code => { const c = s.components.find(x => x.code === code) || { code, name: code, fullmarks: 0, subcomponents: [] }; return { code, name: c.name || code, fullmarks: c.fullmarks, subcomponents: (c.subcomponents || []).map(x => ({ ...x })) }; })
});

/* ---------- Structure editor (isolated draft) ---------- */
const SubRow = memo(function SubRow({ code, index, sub, onChange, onRemove }) {
  const set = field => e => onChange(code, index, field, e.target.value);
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: '2fr 1fr 1fr 1fr auto' }, gap: 1.25, alignItems: 'center' }}>
      <TextField size="small" label="Sub-component" value={sub.name} onChange={set('name')} required sx={{ gridColumn: { xs: '1 / -1', md: 'auto' } }} />
      <TextField size="small" type="number" label="Full marks" value={sub.fullmarks} onChange={set('fullmarks')} inputProps={{ min: 0, step: 'any' }} />
      <TextField size="small" type="number" label="Scaled to" value={sub.scaledmarks} onChange={set('scaledmarks')} inputProps={{ min: 0, step: 'any' }} />
      <TextField size="small" type="number" label="Questions" value={sub.questions} onChange={set('questions')} inputProps={{ min: 1, max: 100, step: 1 }} />
      <Tooltip title="Remove sub-component"><IconButton aria-label={`Remove ${code} sub-component ${index + 1}`} onClick={() => onRemove(code, index)}><Delete /></IconButton></Tooltip>
    </Box>
  );
});

const ComponentPanel = memo(function ComponentPanel({ component: c, onField, onSub, onAddSub, onRemoveSub }) {
  const color = COMPONENT_COLORS[c.code], scaled = round2(c.subcomponents.reduce((t, x) => t + (Number(x.scaledmarks) || 0), 0)), full = Number(c.fullmarks) || 0;
  return (
    <Card elevation={0} sx={{ borderRadius: '16px', border: '1px solid', borderColor: alpha(color, 0.35), borderLeft: `5px solid ${color}`, p: 2 }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} gap={1.5} alignItems={{ sm: 'center' }}>
        <Box sx={{ width: 40, height: 40, borderRadius: '12px', display: 'grid', placeItems: 'center', bgcolor: alpha(color, 0.12), color, fontWeight: 800, fontSize: 18 }}>{c.code}</Box>
        <TextField size="small" label={`Component ${c.code} name`} value={c.name} onChange={e => onField(c.code, 'name', e.target.value)} sx={{ flex: 1 }} />
        <TextField size="small" type="number" label={`Full marks of ${c.code}`} value={c.fullmarks} onChange={e => onField(c.code, 'fullmarks', e.target.value)} inputProps={{ min: 0, step: 'any' }} sx={{ width: { sm: 170 } }} />
        <Chip size="small" color={c.subcomponents.length && scaled !== full ? 'warning' : 'default'} label={`Sub-components scale to ${scaled} / ${full}`} />
      </Stack>
      <Stack gap={1.25} mt={2}>
        {c.subcomponents.map((s, i) => <SubRow key={s._id || `n${i}`} code={c.code} index={i} sub={s} onChange={onSub} onRemove={onRemoveSub} />)}
        <Box><Button size="small" startIcon={<Add />} onClick={() => onAddSub(c.code)} sx={{ color }}>Add sub-component to {c.code}</Button></Box>
      </Stack>
    </Card>
  );
});

export const StructureEditor = memo(function StructureEditor({ initial, onSaved, onCancel }) {
  const [draft, setDraft] = useState(() => (initial ? toDraft(initial) : blankStructure()));
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const issues = useMemo(() => structureIssues(draft), [draft]);
  const setTop = field => e => setDraft(d => ({ ...d, [field]: field === 'roundoff' ? e.target.checked : e.target.value }));
  const mapComp = (code, fn) => setDraft(d => ({ ...d, components: d.components.map(c => (c.code === code ? fn(c) : c)) }));
  const onField = useCallback((code, field, value) => mapComp(code, c => ({ ...c, [field]: value })), []);
  const onSub = useCallback((code, index, field, value) => mapComp(code, c => ({ ...c, subcomponents: c.subcomponents.map((s, i) => (i === index ? { ...s, [field]: value } : s)) })), []);
  const onAddSub = useCallback(code => mapComp(code, c => ({ ...c, subcomponents: [...c.subcomponents, blankSub()] })), []);
  const onRemoveSub = useCallback((code, index) => mapComp(code, c => ({ ...c, subcomponents: c.subcomponents.filter((_, i) => i !== index) })), []);
  const save = async e => {
    e.preventDefault(); setBusy(true); setError('');
    const num = v => (v === '' || v == null ? v : Number(v));
    const body = { ...draft, fullmarks: num(draft.fullmarks), scaledfullmarks: num(draft.scaledfullmarks), components: draft.components.map(c => ({ ...c, fullmarks: num(c.fullmarks) || 0, subcomponents: c.subcomponents.map(s => ({ ...s, fullmarks: num(s.fullmarks), scaledmarks: num(s.scaledmarks), questions: num(s.questions) })) })) };
    try { const r = initial ? await pmSend('put', `/structures/${initial._id}`, body) : await pmSend('post', '/structures', body); onSaved(r.structure, r.message); }
    catch (err) { setError(errorText(err)); } finally { setBusy(false); }
  };
  const allocated = round2(draft.components.reduce((t, c) => t + (Number(c.fullmarks) || 0), 0));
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
        <AllocationBar components={draft.components} total={draft.fullmarks} />
      </Card>
      {draft.components.map(c => <ComponentPanel key={c.code} component={c} onField={onField} onSub={onSub} onAddSub={onAddSub} onRemoveSub={onRemoveSub} />)}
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
  const color = '#4f46e5';
  return (
    <ActionCard icon={AccountTree} color={color} title={s.name} caption={`${s.fullmarks} → ${s.scaledfullmarks}${s.roundoff ? ' · rounded' : ''}`} onClick={() => onOpen(s._id)}>
      <AllocationBar components={s.allocation} total={s.fullmarks} />
      <Stack direction="row" gap={1} mt={2} flexWrap="wrap">
        <Chip size="small" icon={<Layers />} label={`${plural(s.components, 'component')} · ${plural(s.subcomponents, 'sub-component')}`} />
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

export default function PharmacyMarksStructuresPage() {
  const { structureid } = useParams(), navigate = useNavigate();
  const [data, setData] = useState(null), [detail, setDetail] = useState(null), [error, setError] = useState(''), [notice, setNotice] = useState('');
  const [dialog, setDialog] = useState(null), [tick, setTick] = useState(0);
  const refresh = useCallback(() => setTick(t => t + 1), []);
  useEffect(() => {
    const c = new AbortController(); setError('');
    pmGet('/structures', undefined, c.signal).then(d => { if (!c.signal.aborted) setData(d); }).catch(e => { if (!c.signal.aborted) setError(errorText(e)); });
    return () => c.abort();
  }, [tick]);
  const single = structureid && structureid !== 'all';
  useEffect(() => {
    if (!single) { setDetail(null); return undefined; }
    const c = new AbortController();
    pmGet(`/structures/${structureid}`, undefined, c.signal).then(d => { if (!c.signal.aborted) setDetail(d); }).catch(e => { if (!c.signal.aborted) setError(errorText(e)); });
    return () => c.abort();
  }, [single, structureid, tick]);
  const saved = useCallback((s, message) => { setDialog(null); setNotice(message || 'Saved'); refresh(); if (s?._id) navigate(`${home}/${s._id}`); }, [navigate, refresh]);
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
  const crumbs = [<Link key="h" component="button" underline="hover" onClick={() => navigate(home)}>Pharmacy marks</Link>];
  if (structureid) crumbs.push(<Link key="a" component="button" underline="hover" onClick={() => navigate(`${home}/all`)}>Structures</Link>);
  if (single && detail) crumbs.push(<Typography key="s" color="text.primary">{detail.structure.name}</Typography>);
  const summary = detail?.summary;
  return (
    <MenuPageShell title="Pharmacy marks structures">
      <Stack gap={3} sx={{ p: { xs: 2, md: 3 }, minWidth: 0 }}>
        <Hero icon={AccountTree} color="#4f46e5" title="Pharmacy marks processing" subtitle="Structures, course mapping, marks entry and processing in one flow"
          stats={[{ label: 'Structures', value: structures.length }, { label: 'Ready', value: totals.ready }, { label: 'Courses mapped', value: totals.courses }]} />
        <Stack direction="row" alignItems="center" justifyContent="space-between"><Breadcrumbs>{crumbs}</Breadcrumbs><IconButton aria-label="Refresh" onClick={refresh}><Refresh /></IconButton></Stack>
        {error && <Alert severity="error" onClose={() => setError('')}>{error}</Alert>}
        {!data && !error && <Box sx={cardGrid(280)}>{[0, 1, 2].map(i => <Skeleton key={i} variant="rounded" height={170} sx={{ borderRadius: '18px' }} />)}</Box>}
        {data && !structureid && (
          <Box sx={cardGrid(280)}>
            <ActionCard icon={AccountTree} color="#4f46e5" title="Structures" value={structures.length} caption={`${totals.ready} ready · ${plural(totals.courses, 'course')} mapped`} onClick={() => navigate(`${home}/all`)} />
            <ActionCard icon={AssignmentInd} color="#0d9488" title="Marks entry assignment" value={data.assignments} caption="Who enters which component, and when" onClick={() => navigate(PM_PAGES.assign)} />
            <ActionCard icon={EditNote} color="#d97706" title="Marks entry" caption="Your assigned courses and components" onClick={() => navigate(PM_PAGES.entry)} />
            <ActionCard icon={DonutLarge} color="#db2777" title="Entry progress" caption="Completion across assignments" onClick={() => navigate(PM_PAGES.progress)} />
            <ActionCard icon={Calculate} color="#2563eb" title="Marks processing" caption="Aggregate, scale and export" onClick={() => navigate(PM_PAGES.processing)} />
          </Box>
        )}
        {data && structureid === 'all' && (
          <Box sx={cardGrid(300)}>
            <Card elevation={0} sx={{ borderRadius: '18px', border: '2px dashed', borderColor: 'divider', display: 'grid', placeItems: 'center', minHeight: 170 }}>
              <Button size="large" startIcon={<Add />} onClick={() => setDialog({ kind: 'new' })}>New structure</Button>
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
              <ActionCard icon={Layers} color="#4f46e5" title="Components" value={summary.subcomponents} caption={`${plural(summary.components, 'component')} · sub-components, questions and scaling`} onClick={() => setDialog({ kind: 'edit' })}>
                <AllocationBar components={summary.allocation} total={summary.fullmarks} />
                <Stack direction="row" gap={0.75} mt={1.5} flexWrap="wrap">{detail.structure.components.filter(c => c.subcomponents.length).map(c => c.subcomponents.map(x => <Chip key={x._id} size="small" variant="outlined" sx={{ borderColor: alpha(COMPONENT_COLORS[c.code], 0.5) }} label={`${c.code} · ${x.name} · ${x.questions}Q · ${x.fullmarks}→${x.scaledmarks}`} />))}</Stack>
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
      <Dialog open={!!dialog} onClose={() => setDialog(null)} fullWidth maxWidth={dialog?.kind === 'assign' ? 'md' : 'lg'} scroll="paper">
        <DialogTitle sx={{ fontWeight: 800 }}>
          {dialog?.kind === 'new' ? 'New marks structure' : dialog?.kind === 'edit' ? `Components · ${detail?.structure.name}` : `Assign ${detail?.structure.name || ''} to courses`}
          <IconButton aria-label="Close" sx={{ position: 'absolute', right: 12, top: 12 }} onClick={() => setDialog(null)}><Close /></IconButton>
        </DialogTitle>
        <Divider />
        <DialogContent>
          {dialog?.kind === 'new' && <StructureEditor onSaved={saved} onCancel={() => setDialog(null)} />}
          {dialog?.kind === 'edit' && detail && <StructureEditor initial={detail.structure} onSaved={saved} onCancel={() => setDialog(null)} />}
          {dialog?.kind === 'assign' && detail && <AssignCourses structure={detail.structure} onSaved={m => { setNotice(m); refresh(); }} onCancel={() => setDialog(null)} />}
        </DialogContent>
        <DialogActions sx={{ display: 'none' }} />
      </Dialog>
      <Snackbar open={!!notice} autoHideDuration={4000} onClose={() => setNotice('')} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}><Alert severity="success" variant="filled" onClose={() => setNotice('')}>{notice}</Alert></Snackbar>
    </MenuPageShell>
  );
}

