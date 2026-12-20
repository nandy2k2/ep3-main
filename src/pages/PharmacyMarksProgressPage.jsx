// Entry progress: pick academic year then exam; every assignment shows as a card with its completion ring.
import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert, Autocomplete, Box, Button, Card, CardActionArea, Chip, Dialog, DialogContent, DialogTitle, FormControl, IconButton, InputLabel,
  LinearProgress, MenuItem, Select, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { Close, DonutLarge, Download, FilterAltOff } from '@mui/icons-material';
import { DataGrid } from '@mui/x-data-grid';
import * as XLSX from 'xlsx';
import MenuPageShell from './MenuPageShell';
import {
  ComponentChip, EmptyState, Hero, MODES, ModeChip, Ring, SearchField, WindowChip, byNumber, cardGrid, componentColor, componentLabel, componentOrder, errorText, plural, pmGet, useDeferredSearch, useOptions
} from './PharmacyMarksShared';

export const stateOf = r => (r.percent >= 100 ? 'Complete' : r.entered > 0 ? 'In progress' : 'Not started');
const STATES = ['Complete', 'In progress', 'Not started'];

// Flatten entered marks into one sheet with Q1..Qn columns sized to the longest sub-component.
export function entryRowsForExcel(entries) {
  const maxQ = entries.reduce((m, e) => Math.max(m, (e.questions || []).length), 0);
  return entries.map(e => {
    const row = { Program: e.program, 'Program code': e.programcode, Semester: e.semester, Course: e.course, 'Course code': e.coursecode, Exam: e.exam, 'Exam code': e.examcode, Component: e.componentcode, Set: e.mode || 'Regular', 'Sub-component': e.subcomponent, 'Enrollment no': e.regno, Student: e.student };
    for (let i = 0; i < maxQ; i++) row[`Q${i + 1}`] = e.questions?.[i] ?? '';
    return { ...row, Total: e.total, 'Full marks': e.fullmarks, 'Entered by': e.user, 'Updated at': e.updatedAt ? new Date(e.updatedAt).toLocaleString('en-IN') : '' };
  });
}
const writeBook = (sheets, file) => { const book = XLSX.utils.book_new(); for (const [name, rows] of sheets) XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(rows.length ? rows : [{ Note: 'No data' }]), name.slice(0, 31)); XLSX.writeFile(book, file); };

const ProgressCard = memo(function ProgressCard({ r, onOpen }) {
  const color = componentColor(r.componentcode), st = stateOf(r);
  return (
    <Card elevation={0} sx={{ borderRadius: '18px', border: '1px solid', borderColor: 'divider', transition: 'all .2s', '&:hover': { transform: 'translateY(-3px)', boxShadow: `0 16px 30px -18px ${alpha(color, 0.8)}`, borderColor: alpha(color, 0.4) } }}>
      <CardActionArea onClick={() => onOpen(r)} sx={{ p: 2.25 }} aria-label={`Details ${r.course} ${r.componentcode}`}>
        <Stack direction="row" gap={2}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Stack direction="row" gap={1} mb={0.75} flexWrap="wrap"><ComponentChip code={r.componentcode} name={r.component} />{r.mode === 'Remedial' && <ModeChip mode="Remedial" />}<Chip size="small" label={st} color={st === 'Complete' ? 'success' : st === 'In progress' ? 'warning' : 'default'} variant="outlined" /></Stack>
            <Typography fontWeight={800} noWrap title={r.course}>{r.course}</Typography>
            <Typography variant="body2" color="text.secondary" noWrap>{r.coursecode} · Sem {r.semester} · {r.program}</Typography>
            <Typography variant="body2" noWrap sx={{ mt: 0.5 }}>{r.username || r.useremail}</Typography>
          </Box>
          <Ring value={r.percent} size={76} />
        </Stack>
        <Box sx={{ mt: 1.5 }}>
          <Stack direction="row" justifyContent="space-between"><Typography variant="caption" color="text.secondary">{r.entered} / {r.expected} entries</Typography><Typography variant="caption" color="text.secondary">{r.studentsdone} / {plural(r.students, 'student')} done</Typography></Stack>
          <LinearProgress variant="determinate" value={Math.min(100, r.percent)} sx={{ mt: 0.5, height: 6, borderRadius: 6, bgcolor: alpha(color, 0.12), '& .MuiLinearProgress-bar': { bgcolor: color, borderRadius: 6 } }} />
          <Stack direction="row" gap={0.75} mt={1.25} flexWrap="wrap" alignItems="center"><WindowChip {...r} />{r.subcomponents.slice(0, 3).map(n => <Chip key={n} size="small" variant="outlined" label={n} />)}</Stack>
        </Box>
      </CardActionArea>
    </Card>
  );
});

// Owns the search and filters so typing only re-renders this block.
const ProgressBoard = memo(function ProgressBoard({ rows, onOpen }) {
  const [search, setSearch] = useState(''), deferred = useDeferredSearch(search);
  const [program, setProgram] = useState(null), [semester, setSemester] = useState(''), [component, setComponent] = useState(''), [state, setState] = useState(''), [user, setUser] = useState(null), [mode, setMode] = useState('');
  const components = useMemo(() => [...new Map(rows.map(r => [r.componentcode, { code: r.componentcode, name: r.component }])).values()].sort((a, b) => componentOrder(a.code) - componentOrder(b.code)), [rows]);
  const programs = useMemo(() => [...new Map(rows.map(r => [r.programcode, { programcode: r.programcode, program: r.program || r.programcode }])).values()], [rows]);
  const semesters = useMemo(() => [...new Set(rows.map(r => r.semester))].sort(byNumber), [rows]);
  const users = useMemo(() => [...new Set(rows.map(r => r.username || r.useremail))].sort(), [rows]);
  const shown = useMemo(() => {
    const t = deferred.trim().toLowerCase();
    return rows.filter(r => (!program || r.programcode === program.programcode) && (!semester || r.semester === semester) && (!component || r.componentcode === component) && (!mode || (r.mode || 'Regular') === mode) && (!state || stateOf(r) === state) && (!user || (r.username || r.useremail) === user)
      && (!t || [r.course, r.coursecode, r.program, r.username, r.useremail, ...r.subcomponents].some(v => String(v || '').toLowerCase().includes(t))));
  }, [rows, deferred, program, semester, component, state, user, mode]);
  const clear = () => { setSearch(''); setProgram(null); setSemester(''); setComponent(''); setState(''); setUser(null); setMode(''); };
  const filtered = search || program || semester || component || state || user || mode;
  return (
    <Stack gap={2}>
      <Card elevation={0} sx={{ p: 2, borderRadius: '16px', border: '1px solid', borderColor: 'divider' }}>
        <Stack direction={{ xs: 'column', lg: 'row' }} gap={1.5} alignItems={{ lg: 'center' }} flexWrap="wrap">
          <SearchField value={search} onChange={setSearch} placeholder="Search course, user, sub-component" />
          <Autocomplete size="small" sx={{ minWidth: 220 }} options={programs} value={program} onChange={(_, v) => setProgram(v)} getOptionLabel={o => o.program} isOptionEqualToValue={(o, v) => o.programcode === v.programcode} renderInput={p => <TextField {...p} label="Program" />} />
          <TextField size="small" select label="Semester" value={semester} onChange={e => setSemester(e.target.value)} sx={{ minWidth: 120 }}><MenuItem value="">All</MenuItem>{semesters.map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}</TextField>
          <Autocomplete size="small" sx={{ minWidth: 200 }} options={users} value={user} onChange={(_, v) => setUser(v)} renderInput={p => <TextField {...p} label="User" />} />
          <ToggleButtonGroup size="small" exclusive value={component} onChange={(_, v) => setComponent(v || '')} aria-label="Component filter">
            {components.map(c => <ToggleButton key={c.code} value={c.code} sx={{ px: 1.5, fontWeight: 800, color: componentColor(c.code), textTransform: 'none' }}>{/^C\d+$/.test(c.code) ? c.name || c.code : c.code}</ToggleButton>)}
          </ToggleButtonGroup>
          <ToggleButtonGroup size="small" exclusive value={mode} onChange={(_, v) => setMode(v || '')} aria-label="Regular or remedial filter">
            {MODES.map(m => <ToggleButton key={m} value={m} sx={{ textTransform: 'none' }}>{m}</ToggleButton>)}
          </ToggleButtonGroup>
          <ToggleButtonGroup size="small" exclusive value={state} onChange={(_, v) => setState(v || '')} aria-label="Status filter">
            {STATES.map(s => <ToggleButton key={s} value={s} sx={{ textTransform: 'none' }}>{s}</ToggleButton>)}
          </ToggleButtonGroup>
          {filtered && <Button startIcon={<FilterAltOff />} onClick={clear}>Clear</Button>}
        </Stack>
      </Card>
      <Typography variant="body2" color="text.secondary">Showing {shown.length} of {plural(rows.length, 'assignment')}</Typography>
      {shown.length ? <Box sx={cardGrid(320)}>{shown.map(r => <ProgressCard key={r._id} r={r} onOpen={onOpen} />)}</Box> : <EmptyState icon={DonutLarge} title="No assignments match" text="Change the search or filters." />}
    </Stack>
  );
});

function DetailDialog({ row, onClose }) {
  const [data, setData] = useState(null), [error, setError] = useState('');
  useEffect(() => { const c = new AbortController(); pmGet(`/progress/${row._id}`, undefined, c.signal).then(d => { if (!c.signal.aborted) setData(d); }).catch(e => { if (!c.signal.aborted) setError(errorText(e)); }); return () => c.abort(); }, [row._id]);
  const grid = useMemo(() => {
    if (!data) return { rows: [], columns: [] };
    const by = {};
    for (const e of data.entries) { by[e.regno] = by[e.regno] || {}; by[e.regno][e.subcomponentid] = e; }
    const rows = data.students.map(s => {
      const r = { id: s.regno, regno: s.regno, student: s.student }; let done = 0;
      for (const sub of data.subcomponents) { const e = by[s.regno]?.[sub._id]; r[sub._id] = e ? e.total : null; if (e) done++; }
      r.status = done === data.subcomponents.length ? 'Complete' : done ? 'Partial' : 'Pending';
      return r;
    });
    const columns = [{ field: 'regno', headerName: 'Enrollment no', width: 150 }, { field: 'student', headerName: 'Student', flex: 1, minWidth: 180 },
      ...data.subcomponents.map(s => ({ field: s._id, headerName: `${s.name} (${s.fullmarks})`, width: 150, type: 'number', valueFormatter: p => (p.value == null ? '—' : p.value) })),
      { field: 'status', headerName: 'Status', width: 120, renderCell: p => <Chip size="small" label={p.value} color={p.value === 'Complete' ? 'success' : p.value === 'Partial' ? 'warning' : 'default'} variant="outlined" /> }];
    return { rows, columns };
  }, [data]);
  const exportCard = () => {
    const subs = new Map(data.subcomponents.map(s => [s._id, s.name])), names = new Map(data.students.map(s => [s.regno, s.student])), a = data.assignment;
    writeBook([['Entries', entryRowsForExcel(data.entries.map(e => ({ ...a, ...e, subcomponent: subs.get(e.subcomponentid), student: names.get(e.regno), fullmarks: data.subcomponents.find(s => s._id === e.subcomponentid)?.fullmarks })))],
      ['Status', grid.rows.map(r => ({ 'Enrollment no': r.regno, Student: r.student, ...Object.fromEntries(data.subcomponents.map(s => [s.name, r[s._id] ?? ''])), Status: r.status }))]], `${a.coursecode}-${a.componentcode}-${a.examcode}.xlsx`);
  };
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="lg">
      <DialogTitle sx={{ pr: 7 }}>
        <Typography variant="h6" fontWeight={800}>{row.course} · {componentLabel({ code: row.componentcode, name: row.component })}{row.mode === 'Remedial' ? ' · Remedial' : ''}</Typography>
        <Typography variant="body2" color="text.secondary">{row.coursecode} · Sem {row.semester} · {row.program} · {row.username || row.useremail} · {row.percent}% complete</Typography>
        <IconButton aria-label="Close" onClick={onClose} sx={{ position: 'absolute', right: 12, top: 12 }}><Close /></IconButton>
      </DialogTitle>
      <DialogContent>
        {error && <Alert severity="error">{error}</Alert>}
        {!data && !error && <LinearProgress />}
        {data && <>
          <Stack direction="row" justifyContent="flex-end" mb={1}><Button startIcon={<Download />} onClick={exportCard}>Export this card</Button></Stack>
          <Box sx={{ height: 480 }}><DataGrid rows={grid.rows} columns={grid.columns} density="compact" disableRowSelectionOnClick sx={{ border: 0 }} /></Box>
        </>}
      </DialogContent>
    </Dialog>
  );
}

export default function PharmacyMarksProgressPage() {
  const [year, setYear] = useState(''), [exam, setExam] = useState(null), [rows, setRows] = useState(null), [error, setError] = useState(''), [busy, setBusy] = useState(false), [detail, setDetail] = useState(null);
  const options = useOptions('/progress/options', { academicyear: year });
  useEffect(() => {
    setRows(null);
    if (!year || !exam) return undefined;
    const c = new AbortController(); setError('');
    pmGet('/progress', { academicyear: year, examcode: exam.examcode }, c.signal).then(r => { if (!c.signal.aborted) setRows(r); }).catch(e => { if (!c.signal.aborted) setError(errorText(e)); });
    return () => c.abort();
  }, [year, exam]);
  const exportAll = async () => {
    setBusy(true); setError('');
    try { const entries = await pmGet('/export', { academicyear: year, examcode: exam.examcode }); writeBook([['Entered marks', entryRowsForExcel(entries)], ['Progress', (rows || []).map(r => ({ Program: r.program, 'Program code': r.programcode, Semester: r.semester, Course: r.course, 'Course code': r.coursecode, Component: componentLabel({ code: r.componentcode, name: r.component }), Set: r.mode || 'Regular', 'Sub-components': r.subcomponents.join(', '), User: r.username, Email: r.useremail, Window: `${r.startdate} to ${r.enddate}`, Students: r.students, Expected: r.expected, Entered: r.entered, 'Percent complete': r.percent, Status: stateOf(r) }))]], `Pharmacy marks ${exam.examcode} ${year}.xlsx`); }
    catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };
  const onOpen = useCallback(r => setDetail(r), []);
  const total = useMemo(() => { const list = rows || [], expected = list.reduce((t, r) => t + r.expected, 0), entered = list.reduce((t, r) => t + r.entered, 0); return { expected, entered, percent: expected ? Math.round((entered / expected) * 1000) / 10 : 0, done: list.filter(r => r.percent >= 100).length }; }, [rows]);
  return (
    <MenuPageShell title="Pharmacy marks entry progress">
      <Stack gap={3} sx={{ p: { xs: 2, md: 3 }, minWidth: 0 }}>
        <Hero icon={DonutLarge} color="#db2777" title="Marks entry progress" subtitle="Completion of every marks-entry assignment for an exam"
          stats={rows ? [{ label: 'Assignments', value: rows.length }, { label: 'Complete', value: total.done }, { label: 'Overall', value: `${total.percent}%` }] : []} />
        <Card elevation={0} sx={{ p: 2, borderRadius: '16px', border: '1px solid', borderColor: 'divider' }}>
          <Stack direction={{ xs: 'column', md: 'row' }} gap={2} alignItems={{ md: 'center' }}>
            <FormControl sx={{ minWidth: 200 }}><InputLabel id="pg-ay">Academic year</InputLabel>
              <Select labelId="pg-ay" label="Academic year" value={year} onChange={e => { setYear(e.target.value); setExam(null); }}>{(options.data?.years || []).map(y => <MenuItem key={y} value={y}>{y}</MenuItem>)}</Select></FormControl>
            <Autocomplete sx={{ minWidth: 280, flex: 1 }} disabled={!year} options={options.data?.exams || []} value={exam} onChange={(_, v) => setExam(v)} getOptionLabel={o => o.exam} isOptionEqualToValue={(o, v) => o.examcode === v.examcode} renderInput={p => <TextField {...p} label="Exam" placeholder="Search exams" />} />
            <TextField label="Exam code" value={exam?.examcode || ''} InputProps={{ readOnly: true }} sx={{ minWidth: 160 }} />
            <Button variant="contained" startIcon={<Download />} disabled={!rows?.length || busy} onClick={exportAll} sx={{ borderRadius: '10px', bgcolor: '#db2777', '&:hover': { bgcolor: '#be185d' } }}>Export all entered data</Button>
          </Stack>
        </Card>
        {error && <Alert severity="error">{error}</Alert>}
        {busy && <LinearProgress />}
        {year && exam && !rows && !error && <LinearProgress />}
        {!exam && <EmptyState icon={DonutLarge} title="Select an academic year and exam" text="Assignments for that exam appear here as cards." />}
        {rows && (rows.length ? <ProgressBoard rows={rows} onOpen={onOpen} /> : <EmptyState icon={DonutLarge} title="No assignments for this exam" />)}
      </Stack>
      {detail && <DetailDialog row={detail} onClose={() => setDetail(null)} />}
    </MenuPageShell>
  );
}
