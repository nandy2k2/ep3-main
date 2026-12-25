// Marks-entry assignment: who enters which component's sub-components for which courses and exam, and when.
import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert, Autocomplete, Box, Button, Card, Checkbox, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControl, FormControlLabel,
  IconButton, InputLabel, MenuItem, Select, Snackbar, Stack, TextField, ToggleButton, ToggleButtonGroup, Tooltip, Typography
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { AssignmentInd, Delete, EditCalendar, PersonSearch } from '@mui/icons-material';
import { DataGrid } from '@mui/x-data-grid';
import MenuPageShell from './MenuPageShell';
import { ComponentChip, Hero, KIND, ModeChip, SearchField, WindowChip, componentLabel, errorText, plural, pmGet, pmSend, useDeferredSearch, useOptions } from './PharmacyMarksShared';

const grid2 = { display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0,1fr))' } };
const grid3 = { display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0,1fr))' } };

// Searches users only after 2 characters and a short pause; the typed text always shows immediately.
const UserPicker = memo(function UserPicker({ value, onChange }) {
  const [input, setInput] = useState(''), [options, setOptions] = useState([]), [loading, setLoading] = useState(false);
  useEffect(() => {
    const term = input.trim();
    if (term.length < 2 || (value && input === `${value.name} (${value.email})`)) { setLoading(false); return undefined; }
    const c = new AbortController(), t = setTimeout(() => {
      setLoading(true);
      pmGet('/options/users', { search: term }, c.signal).then(r => { if (!c.signal.aborted) setOptions(r); }).catch(() => {}).finally(() => { if (!c.signal.aborted) setLoading(false); });
    }, 300);
    return () => { clearTimeout(t); c.abort(); };
  }, [input, value]);
  return (
    <Autocomplete options={options} value={value} loading={loading} filterOptions={x => x} inputValue={input}
      onInputChange={(_, v) => setInput(v)} onChange={(_, v) => onChange(v)}
      isOptionEqualToValue={(o, v) => o.email === v.email} getOptionLabel={o => `${o.name} (${o.email})`}
      noOptionsText={input.trim().length < 2 ? 'Type at least 2 letters' : 'No matching users'}
      renderOption={(p, o) => <li {...p} key={o.email}><Box><Typography>{o.name}</Typography><Typography variant="caption" color="text.secondary">{o.email}{o.department ? ` · ${o.department}` : ''}{o.role ? ` · ${o.role}` : ''}</Typography></Box></li>}
      renderInput={p => <TextField {...p} required label="User for marks entry" InputProps={{ ...p.InputProps, startAdornment: <><PersonSearch color="action" sx={{ mr: 0.5 }} />{p.InputProps.startAdornment}</> }} />} />
  );
});

const blank = { regulation: '', program: null, semester: '', courses: [], mode: 'Regular', componentcode: '', subcomponentids: [], structure: null, user: null, startdate: '', enddate: '', exam: null };
const setOf = (c, mode) => (mode === 'Remedial' ? c.remedial?.subcomponents || [] : c.subcomponents || []);

export const AssignEditor = memo(function AssignEditor({ year, onYear, onCreated, kind = 'pharmacy' }) {
  const general = kind === 'general';
  const [reload, setReload] = useState(0);
  const [d, setD] = useState(blank), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const set = patch => setD(x => ({ ...x, ...patch }));
  const programcode = d.program?.programcode || '';
  const years = useOptions('/options/years', {});
  const regs = useOptions('/options/regulations', { academicyear: year }, !!year);
  const progs = useOptions('/options/programs', { academicyear: year, regulation: d.regulation }, !!year && !!d.regulation);
  const sems = useOptions('/options/semesters', { academicyear: year, regulation: d.regulation, programcodes: programcode }, !!programcode);
  const courses = useOptions('/options/courses', { academicyear: year, regulation: d.regulation, programcodes: programcode, semesters: d.semester, ...(reload ? { reload } : {}) }, !!programcode && !!d.semester);
  const exams = useOptions('/options/exams', { academicyear: year }, !!year);
  // A course without a structure takes the one of the other chosen courses, or the one picked here.
  const mapped = useMemo(() => [...new Set(d.courses.map(c => c.structureid).filter(Boolean))], [d.courses]);
  const unmapped = useMemo(() => d.courses.filter(c => !c.structureid), [d.courses]);
  const structureIds = mapped.length ? mapped : unmapped.length && d.structure ? [d.structure._id] : [];
  const choices = useOptions('/options/structures', {}, unmapped.length > 0);
  const names = unmapped.map(c => c.course).join(', '), one = unmapped.length === 1;
  const structure = useOptions(`/options/structure/${structureIds[0]}`, {}, structureIds.length === 1);
  const component = structure.data?.components.find(c => c.code === d.componentcode);
  const usable = (structure.data?.components || []).filter(c => setOf(c, d.mode).length);
  const subs = component ? setOf(component, d.mode) : [];
  const save = async e => {
    e.preventDefault(); setBusy(true); setError('');
    try {
      const r = await pmSend('post', '/assignments', { academicyear: year, regulation: d.regulation, programcode, semester: d.semester, coursecodes: d.courses.map(c => c.coursecode), componentcode: d.componentcode, mode: d.mode, kind, ...(unmapped.length ? { structureid: structureIds[0] } : {}), subcomponentids: d.subcomponentids, useremail: d.user?.email, startdate: d.startdate, enddate: d.enddate, examcode: d.exam?.examcode });
      onCreated(r.message); setD(x => ({ ...x, courses: [], structure: null, componentcode: '', subcomponentids: [] })); if (unmapped.length) setReload(n => n + 1);
    } catch (err) { setError(errorText(err)); } finally { setBusy(false); }
  };
  return (
    <Card component="form" onSubmit={save} elevation={0} sx={{ p: { xs: 2, md: 3 }, borderRadius: '18px', border: '1px solid', borderColor: 'divider' }}>
      <Stack gap={2.25}>
        <Typography fontWeight={800}>{general ? 'New general marks-entry assignment' : 'New marks-entry assignment'}</Typography>
        {error && <Alert severity="error" onClose={() => setError('')}>{error}</Alert>}
        <Box sx={grid2}>
          <FormControl required><InputLabel id="as-ay">Academic year</InputLabel>
            <Select labelId="as-ay" label="Academic year" value={year} onChange={e => { onYear(e.target.value); setD(blank); }}>
              {(years.data || []).map(y => <MenuItem key={y} value={y}>{y}</MenuItem>)}
            </Select></FormControl>
          <FormControl required disabled={!year}><InputLabel id="as-reg">Regulation</InputLabel>
            <Select labelId="as-reg" label="Regulation" value={d.regulation} onChange={e => setD({ ...blank, regulation: e.target.value })}>
              {(regs.data || []).map(y => <MenuItem key={y} value={y}>{y}</MenuItem>)}
            </Select></FormControl>
        </Box>
        <Box sx={grid3}>
          <Autocomplete disabled={!d.regulation} options={progs.data || []} value={d.program} loading={progs.loading} sx={{ gridColumn: { md: 'span 2' } }}
            isOptionEqualToValue={(o, v) => o.programcode === v.programcode} getOptionLabel={o => o.program}
            onChange={(_, v) => setD(x => ({ ...blank, regulation: x.regulation, program: v }))} renderInput={p => <TextField {...p} required label="Program" placeholder="Search programs" />} />
          <TextField label="Program code" value={programcode} InputProps={{ readOnly: true }} />
        </Box>
        <Box sx={grid3}>
          <FormControl required disabled={!programcode}><InputLabel id="as-sem">Semester</InputLabel>
            <Select labelId="as-sem" label="Semester" value={d.semester} onChange={e => set({ semester: e.target.value, courses: [], componentcode: '', subcomponentids: [] })}>
              {(sems.data || []).map(y => <MenuItem key={y} value={y}>{y}</MenuItem>)}
            </Select></FormControl>
          <Autocomplete multiple disableCloseOnSelect disabled={!d.semester} sx={{ gridColumn: { md: 'span 2' } }} options={courses.data || []} value={d.courses} loading={courses.loading}
            isOptionEqualToValue={(o, v) => o.coursecode === v.coursecode} getOptionLabel={o => `${o.course} (${o.coursecode})`}
            onChange={(_, v) => set({ courses: v, ...(v.some(c => !c.structureid) ? {} : { structure: null }), componentcode: '', subcomponentids: [] })}
            renderOption={(p, o) => <li {...p} key={o.coursecode}><Stack direction="row" gap={1} sx={{ width: '100%' }} alignItems="center"><Typography sx={{ flex: 1 }}>{o.course} <Typography component="span" variant="caption" color="text.secondary">{o.coursecode}</Typography></Typography><Chip size="small" variant="outlined" color={o.structureid ? 'default' : 'warning'} label={!o.structureid ? 'No structure yet' : (o.structurekind || 'pharmacy') !== kind ? `${o.structure} · ${o.structurekind === 'general' ? 'general' : 'pharmacy'}` : o.structure} /></Stack></li>}
            renderInput={p => <TextField {...p} required={!d.courses.length} label="Courses" placeholder="Search courses" />} />
        </Box>
        {unmapped.length > 0 && mapped.length === 1 && <Alert severity="info">{names} {one ? 'has' : 'have'} no marks structure yet. {one ? 'It' : 'They'} will use {structure.data?.name || 'the same structure as the other courses'} when you click Assign.</Alert>}
        {unmapped.length > 0 && !mapped.length && (
          <Stack gap={1}>
            <Autocomplete options={choices.data || []} value={d.structure} loading={choices.loading} isOptionEqualToValue={(o, v) => o._id === v._id} getOptionLabel={o => o.name}
              onChange={(_, v) => set({ structure: v, componentcode: '', subcomponentids: [] })}
              renderOption={(p, o) => <li {...p} key={o._id}><Stack direction="row" gap={1} sx={{ width: '100%' }} alignItems="center"><Typography sx={{ flex: 1 }}>{o.name}</Typography><Chip size="small" variant="outlined" label={`${o.kind === 'general' ? 'General' : 'Pharmacy'} · ${o.fullmarks} marks`} /></Stack></li>}
              renderInput={p => <TextField {...p} required label="Marks structure" placeholder="Search structures" error={!!choices.error} helperText={choices.error || `${names} ${one ? 'has' : 'have'} no marks structure yet. The one you choose is saved for ${one ? 'it' : 'them'} when you click Assign.`} />} />
            {choices.data && !choices.data.length && <Alert severity="warning">There is no marks structure you can use. Create one in Marks structures or General marks structures, or ask for access to those pages.</Alert>}
          </Stack>
        )}
        {structureIds.length > 1 && <Alert severity="warning">The selected courses use different structures. Assign them separately.</Alert>}
        {structureIds.length === 1 && (
          <Stack direction={{ xs: 'column', sm: 'row' }} gap={2} alignItems={{ sm: 'center' }}>
            <ToggleButtonGroup exclusive size="small" value={d.mode} onChange={(_, v) => v && set({ mode: v, componentcode: '', subcomponentids: [] })} aria-label="Regular or remedial">
              <ToggleButton value="Regular" sx={{ px: 2.5, fontWeight: 700 }}>Regular</ToggleButton>
              <ToggleButton value="Remedial" sx={{ px: 2.5, fontWeight: 700, '&.Mui-selected': { color: '#e11d48', bgcolor: alpha('#e11d48', 0.1) } }}>Remedial</ToggleButton>
            </ToggleButtonGroup>
            <Typography variant="body2" color="text.secondary">{d.mode === 'Remedial' ? 'Remedial sub-components of the structure. Their marks replace the regular marks of that component for these students (capped at the remedial max marks, if set).' : 'Regular sub-components of the structure.'}</Typography>
          </Stack>
        )}
        {structureIds.length === 1 && structure.data && !usable.length && <Alert severity="info">{structure.data.name} has no {d.mode.toLowerCase()} sub-components yet. Add them in {structure.data.kind === 'general' ? 'General marks structures' : 'Marks structures'}.</Alert>}
        {structureIds.length === 1 && (
          <Box sx={grid3}>
            <FormControl required><InputLabel id="as-comp">Component</InputLabel>
              <Select labelId="as-comp" label="Component" value={d.componentcode} onChange={e => set({ componentcode: e.target.value, subcomponentids: [] })}>
                {usable.map(c => <MenuItem key={c.code} value={c.code}>{componentLabel(c)} ({c.fullmarks}){d.mode === 'Remedial' && c.remedial?.maxmarks != null ? ` · max ${c.remedial.maxmarks}` : ''}</MenuItem>)}
              </Select></FormControl>
            <Box sx={{ gridColumn: { md: 'span 2' } }}>
              {component && (
                <Stack direction="row" gap={1} flexWrap="wrap" alignItems="center">
                  <Typography variant="body2" color="text.secondary">{d.mode} sub-components:</Typography>
                  {subs.map(s => {
                    const on = d.subcomponentids.includes(s._id);
                    return <FormControlLabel key={s._id} control={<Checkbox size="small" checked={on} onChange={() => set({ subcomponentids: on ? d.subcomponentids.filter(x => x !== s._id) : [...d.subcomponentids, s._id] })} />} label={`${s.name} · ${s.questions}Q · ${s.fullmarks}`} />;
                  })}
                </Stack>
              )}
            </Box>
          </Box>
        )}
        <Box sx={grid2}><UserPicker value={d.user} onChange={user => set({ user })} />
          <Box sx={grid2}>
            <TextField required type="date" label="Start date" InputLabelProps={{ shrink: true }} value={d.startdate} onChange={e => set({ startdate: e.target.value })} />
            <TextField required type="date" label="End date" InputLabelProps={{ shrink: true }} value={d.enddate} inputProps={{ min: d.startdate || undefined }} onChange={e => set({ enddate: e.target.value })} />
          </Box>
        </Box>
        <Box sx={grid3}>
          <Autocomplete disabled={!year} sx={{ gridColumn: { md: 'span 2' } }} options={exams.data || []} value={d.exam} loading={exams.loading}
            isOptionEqualToValue={(o, v) => o.examcode === v.examcode} getOptionLabel={o => o.exam || o.examcode} onChange={(_, v) => set({ exam: v })}
            renderOption={(p, o) => <li {...p} key={o.examcode}><Box><Typography>{o.exam}</Typography><Typography variant="caption" color="text.secondary">{o.examcode}{o.type ? ` · ${o.type}` : ''}{o.programcode ? ` · ${o.programcode}` : ''}</Typography></Box></li>}
            noOptionsText={exams.loading ? 'Loading exams…' : exams.error || 'No exams created for this academic year'}
            renderInput={p => <TextField {...p} required label="Exam" placeholder="Search exams" />} />
          <TextField label="Exam code" value={d.exam?.examcode || ''} InputProps={{ readOnly: true }} />
        </Box>
        <Stack direction="row" justifyContent="flex-end">
          <Button type="submit" variant="contained" startIcon={<AssignmentInd />} disabled={busy || !d.courses.length || structureIds.length !== 1 || !d.subcomponentids.length || !d.user || !d.exam} sx={{ borderRadius: '10px', px: 3 }}>
            Assign {d.courses.length > 1 ? plural(d.courses.length, 'course') : ''}
          </Button>
        </Stack>
      </Stack>
    </Card>
  );
});

const AssignmentsGrid = memo(function AssignmentsGrid({ rows, onEdit, onDelete }) {
  const columns = useMemo(() => [
    { field: 'program', headerName: 'Program', minWidth: 150, flex: 1 }, { field: 'semester', headerName: 'Sem', width: 70 },
    { field: 'course', headerName: 'Course', minWidth: 170, flex: 1, renderCell: p => <Box><Typography variant="body2">{p.row.course}</Typography><Typography variant="caption" color="text.secondary">{p.row.coursecode}</Typography></Box> },
    { field: 'componentcode', headerName: 'Component', width: 140, renderCell: p => <ComponentChip code={p.value} name={p.row.component} /> },
    { field: 'mode', headerName: 'Set', width: 100, renderCell: p => <ModeChip mode={p.value} /> },
    { field: 'subcomponents', headerName: 'Sub-components', minWidth: 160, flex: 1 },
    { field: 'username', headerName: 'User', minWidth: 160, flex: 1, renderCell: p => <Box><Typography variant="body2">{p.row.username}</Typography><Typography variant="caption" color="text.secondary">{p.row.useremail}</Typography></Box> },
    { field: 'exam', headerName: 'Exam', minWidth: 140, flex: 1 },
    { field: 'window', headerName: 'Window', width: 160, renderCell: p => (p.row.status === 'Active' ? <WindowChip {...p.row} /> : <Chip size="small" label="Inactive" />) },
    { field: 'actions', headerName: '', width: 96, sortable: false, filterable: false, renderCell: p => <Stack direction="row"><Tooltip title="Edit dates or status"><IconButton size="small" aria-label={`Edit ${p.row.coursecode}`} onClick={() => onEdit(p.row)}><EditCalendar fontSize="small" /></IconButton></Tooltip><Tooltip title="Remove"><IconButton size="small" aria-label={`Remove ${p.row.coursecode}`} onClick={() => onDelete(p.row)}><Delete fontSize="small" /></IconButton></Tooltip></Stack> }
  ], [onEdit, onDelete]);
  return <Box sx={{ height: 520 }}><DataGrid rows={rows} getRowId={r => r._id} columns={columns} rowHeight={56} disableRowSelectionOnClick sx={{ border: 0 }} /></Box>;
});

// Holds its own search text so typing never re-renders the editor or the page.
const AssignmentsPanel = memo(function AssignmentsPanel({ year, rows, onEdit, onDelete }) {
  const [search, setSearch] = useState(''), deferred = useDeferredSearch(search);
  const shown = useMemo(() => {
    const t = deferred.trim().toLowerCase();
    return t ? rows.filter(r => [r.program, r.course, r.coursecode, r.username, r.useremail, r.exam, r.examcode, r.subcomponents, r.component, r.mode].some(v => String(v || '').toLowerCase().includes(t))) : rows;
  }, [rows, deferred]);
  return (
    <Card elevation={0} sx={{ borderRadius: '18px', border: '1px solid', borderColor: 'divider' }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} gap={2} alignItems={{ sm: 'center' }} sx={{ p: 2 }}>
        <Typography fontWeight={800} sx={{ flex: 1 }}>Assignments for {year}</Typography>
        <SearchField value={search} onChange={setSearch} placeholder="Search assignments" />
      </Stack>
      <AssignmentsGrid rows={shown} onEdit={onEdit} onDelete={onDelete} />
    </Card>
  );
});

function EditDialog({ row, onClose, onSaved }) {
  const [v, setV] = useState({ startdate: row.startdate, enddate: row.enddate, status: row.status || 'Active' }), [error, setError] = useState('');
  const save = async () => { try { const r = await pmSend('patch', `/assignments/${row._id}`, v); onSaved(r.message); } catch (e) { setError(errorText(e)); } };
  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>{row.course} · {componentLabel({ code: row.componentcode, name: row.component })}{row.mode === 'Remedial' ? ' · Remedial' : ''}</DialogTitle>
      <DialogContent><Stack gap={2} pt={1}>
        {error && <Alert severity="error">{error}</Alert>}
        <TextField type="date" label="Start date" InputLabelProps={{ shrink: true }} value={v.startdate} onChange={e => setV(x => ({ ...x, startdate: e.target.value }))} />
        <TextField type="date" label="End date" InputLabelProps={{ shrink: true }} value={v.enddate} onChange={e => setV(x => ({ ...x, enddate: e.target.value }))} />
        <TextField select label="Status" value={v.status} onChange={e => setV(x => ({ ...x, status: e.target.value }))}><MenuItem value="Active">Active</MenuItem><MenuItem value="Inactive">Inactive</MenuItem></TextField>
      </Stack></DialogContent>
      <DialogActions><Button onClick={onClose}>Cancel</Button><Button variant="contained" onClick={save}>Save</Button></DialogActions>
    </Dialog>
  );
}

export default function PharmacyMarksAssignPage({ kind = 'pharmacy' }) {
  const general = kind === 'general';
  const [year, setYear] = useState(''), [rows, setRows] = useState([]), [tick, setTick] = useState(0), [notice, setNotice] = useState(''), [error, setError] = useState(''), [editing, setEditing] = useState(null);
  useEffect(() => {
    if (!year) { setRows([]); return undefined; }
    const c = new AbortController();
    pmGet('/assignments', { academicyear: year, kind }, c.signal).then(r => { if (!c.signal.aborted) setRows(r); }).catch(e => { if (!c.signal.aborted) setError(errorText(e)); });
    return () => c.abort();
  }, [year, tick, kind]);
  const created = useCallback(m => { setNotice(m); setTick(t => t + 1); }, []);
  const onEdit = useCallback(r => setEditing(r), []);
  const onDelete = useCallback(async r => {
    if (!window.confirm(`Remove the ${r.mode === 'Remedial' ? 'remedial ' : ''}${componentLabel({ code: r.componentcode, name: r.component })} assignment of ${r.course} for ${r.username}? Marks already entered are kept.`)) return;
    try { const res = await pmSend('delete', `/assignments/${r._id}`); setNotice(res.message); setTick(t => t + 1); } catch (e) { setError(errorText(e)); }
  }, []);
  const open = rows.filter(r => r.window === 'Open' && r.status === 'Active').length;
  return (
    <MenuPageShell title={general ? 'General marks entry assignment' : 'Pharmacy marks entry assignment'}>
      <Stack gap={3} sx={{ p: { xs: 2, md: 3 }, minWidth: 0 }}>
        <Hero icon={AssignmentInd} color={general ? KIND.general.color : '#0d9488'} title={general ? 'General marks entry assignment' : 'Marks entry assignment'} subtitle={general ? 'Give users a component of a general structure (Regular or Remedial) to enter, for an exam and a date window' : 'Give users a course component (Regular or Remedial) to enter, for an exam and a date window'}
          stats={year ? [{ label: 'Assignments', value: rows.length }, { label: 'Remedial', value: rows.filter(r => r.mode === 'Remedial').length }, { label: 'Open now', value: open }] : []} />
        <AssignEditor year={year} onYear={setYear} onCreated={created} kind={kind} />
        {error && <Alert severity="error" onClose={() => setError('')}>{error}</Alert>}
        {year && <AssignmentsPanel year={year} rows={rows} onEdit={onEdit} onDelete={onDelete} />}
      </Stack>
      {editing && <EditDialog row={editing} onClose={() => setEditing(null)} onSaved={m => { setEditing(null); setNotice(m); setTick(t => t + 1); }} />}
      <Snackbar open={!!notice} autoHideDuration={4000} onClose={() => setNotice('')}><Alert severity="success" variant="filled">{notice}</Alert></Snackbar>
    </MenuPageShell>
  );
}

