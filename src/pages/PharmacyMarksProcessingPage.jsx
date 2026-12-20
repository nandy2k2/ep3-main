// Marks processing: aggregate sub-components into components, total, scale and round; then filter and export.
import React, { memo, useMemo, useState } from 'react';
import {
  Alert, Autocomplete, Box, Button, Card, Chip, FormControl, InputLabel, LinearProgress, MenuItem, Select, Stack, TextField, Typography
} from '@mui/material';
import { Calculate, Download, PlayArrow, Refresh } from '@mui/icons-material';
import { DataGrid, GridToolbar } from '@mui/x-data-grid';
import * as XLSX from 'xlsx';
import MenuPageShell from './MenuPageShell';
import { COMPONENT_CODES, EmptyState, Hero, byNumber, errorText, plural, pmGet, pmSend, useOptions } from './PharmacyMarksShared';

// Column plan from processed rows: every sub-component (by component and name) and every component, in E M I V order.
export function resultColumns(rows) {
  const subs = new Map(), comps = new Map();
  for (const r of rows) {
    for (const s of r.subcomponents || []) { const k = `${s.componentcode}|${s.name}`; if (!subs.has(k)) subs.set(k, { key: k, code: s.componentcode, name: s.name, fullmarks: s.fullmarks, scaledmarks: s.scaledmarks }); }
    for (const c of r.components || []) if (!comps.has(c.code)) comps.set(c.code, { code: c.code, name: c.name, fullmarks: c.fullmarks });
  }
  const order = c => COMPONENT_CODES.indexOf(c);
  return { subs: [...subs.values()].sort((a, b) => order(a.code) - order(b.code)), comps: [...comps.values()].sort((a, b) => order(a.code) - order(b.code)) };
}
export function flatten(rows, plan, detailed = true) {
  return rows.map(r => {
    const out = { 'Enrollment no': r.regno, Student: r.student, Program: r.program, 'Program code': r.programcode, Semester: r.semester, Course: r.course, 'Course code': r.coursecode, Structure: r.structure };
    if (detailed) for (const s of plan.subs) {
      const x = (r.subcomponents || []).find(v => `${v.componentcode}|${v.name}` === s.key);
      out[`${s.code} · ${s.name} raw (${s.fullmarks})`] = x ? (x.entered ? x.raw : 'Not entered') : '';
      out[`${s.code} · ${s.name} scaled (${s.scaledmarks})`] = x ? x.scaled : '';
    }
    for (const c of plan.comps) { const x = (r.components || []).find(v => v.code === c.code); out[`${c.code} total (${c.fullmarks})`] = x ? x.obtained : ''; }
    return { ...out, 'Marks obtained': r.obtained, 'Full marks': r.fullmarks, Scaled: r.scaled, 'Scaled full marks': r.scaledfullmarks, 'Final marks': r.final, 'Rounded off': r.roundoff ? 'Yes' : 'No', Status: r.status, Missing: (r.missing || []).join(', ') };
  });
}

const ResultsGrid = memo(function ResultsGrid({ rows }) {
  const plan = useMemo(() => resultColumns(rows), [rows]);
  const data = useMemo(() => flatten(rows, plan).map((r, i) => ({ id: rows[i]._id || i, ...r })), [rows, plan]);
  const columns = useMemo(() => Object.keys(data[0] || {}).filter(k => k !== 'id').map(k => {
    const numeric = /raw|scaled|total|Marks obtained|Full marks|^Scaled|Final marks/i.test(k) && !['Rounded off'].includes(k);
    const base = { field: k, headerName: k, width: k === 'Student' || k === 'Course' ? 200 : k === 'Missing' ? 260 : Math.max(110, Math.min(220, k.length * 8)) };
    if (k === 'Status') return { ...base, width: 120, renderCell: p => <Chip size="small" label={p.value} color={p.value === 'Complete' ? 'success' : 'warning'} variant="outlined" /> };
    if (k === 'Final marks') return { ...base, type: 'number', renderCell: p => <Typography fontWeight={800} color="primary.main">{p.value}</Typography> };
    return numeric ? { ...base, type: 'number', valueGetter: p => (typeof p.value === 'number' ? p.value : null), renderCell: p => (typeof p.row[k] === 'number' ? p.row[k] : <Typography variant="body2" color="text.secondary">{p.row[k] || '—'}</Typography>) } : base;
  }), [data]);
  return (
    <Box sx={{ height: 600 }}>
      <DataGrid rows={data} columns={columns} density="compact" disableRowSelectionOnClick slots={{ toolbar: GridToolbar }} slotProps={{ toolbar: { showQuickFilter: true, quickFilterProps: { debounceMs: 300 }, csvOptions: { disableToolbarButton: true }, printOptions: { disableToolbarButton: true } } }}
        initialState={{ pagination: { paginationModel: { pageSize: 100 } } }} pageSizeOptions={[25, 50, 100]} sx={{ border: 0 }} />
    </Box>
  );
});

export default function PharmacyMarksProcessingPage() {
  const [year, setYear] = useState(''), [exam, setExam] = useState(null), [program, setProgram] = useState(null), [semester, setSemester] = useState(''), [courses, setCourses] = useState([]);
  const [rows, setRows] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState(''), [info, setInfo] = useState(null);
  const options = useOptions('/progress/options', { academicyear: year });
  const scope = useOptions('/process/courses', { academicyear: year, examcode: exam?.examcode }, !!year && !!exam);
  const programs = useMemo(() => [...new Map((scope.data || []).map(c => [c.programcode, { programcode: c.programcode, program: c.program }])).values()], [scope.data]);
  const semesters = useMemo(() => [...new Set((scope.data || []).filter(c => c.programcode === program?.programcode).map(c => c.semester))].sort(byNumber), [scope.data, program]);
  const courseList = useMemo(() => (scope.data || []).filter(c => c.programcode === program?.programcode && c.semester === semester), [scope.data, program, semester]);
  const body = () => ({ academicyear: year, examcode: exam.examcode, programcode: program.programcode, semester, coursecodes: courses.map(c => c.coursecode) });
  const run = async process => {
    setBusy(true); setError(''); setInfo(null);
    try {
      if (process) { const r = await pmSend('post', '/process', body()); setRows(r.rows); setInfo({ message: r.message, blocked: r.blocked }); }
      else { const b = body(); setRows(await pmGet('/results', { ...b, coursecodes: b.coursecodes.join(',') })); }
    } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };
  const reset = level => { setRows(null); setInfo(null); if (level <= 1) setExam(null); if (level <= 2) setProgram(null); if (level <= 3) setSemester(''); setCourses([]); };
  const download = () => {
    const plan = resultColumns(rows), book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(flatten(rows, plan, false)), 'Component totals');
    XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(flatten(rows, plan, true)), 'With sub-components');
    XLSX.writeFile(book, `Processed marks ${exam.examcode} ${program.programcode} sem ${semester}.xlsx`);
  };
  const ready = year && exam && program && semester;
  const stats = useMemo(() => (rows ? { complete: rows.filter(r => r.status === 'Complete').length } : null), [rows]);
  return (
    <MenuPageShell title="Pharmacy marks processing">
      <Stack gap={3} sx={{ p: { xs: 2, md: 3 }, minWidth: 0 }}>
        <Hero icon={Calculate} color="#2563eb" title="Marks processing" subtitle="Sub-components → components → total → scaled final, for every student on the examroll"
          stats={rows ? [{ label: 'Students', value: rows.length }, { label: 'Complete', value: stats.complete }, { label: 'Incomplete', value: rows.length - stats.complete }] : []} />
        <Card elevation={0} sx={{ p: { xs: 2, md: 2.5 }, borderRadius: '18px', border: '1px solid', borderColor: 'divider' }}>
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0,1fr))' } }}>
            <FormControl><InputLabel id="pr-ay">Academic year</InputLabel>
              <Select labelId="pr-ay" label="Academic year" value={year} onChange={e => { setYear(e.target.value); reset(1); }}>{(options.data?.years || []).map(y => <MenuItem key={y} value={y}>{y}</MenuItem>)}</Select></FormControl>
            <Autocomplete disabled={!year} options={options.data?.exams || []} value={exam} onChange={(_, v) => { reset(2); setExam(v); }} getOptionLabel={o => o.exam} isOptionEqualToValue={(o, v) => o.examcode === v.examcode} renderInput={p => <TextField {...p} label="Exam" placeholder="Search exams" />} />
            <TextField label="Exam code" value={exam?.examcode || ''} InputProps={{ readOnly: true }} />
            <Autocomplete disabled={!exam} loading={scope.loading} options={programs} value={program} onChange={(_, v) => { reset(3); setProgram(v); }} getOptionLabel={o => o.program} isOptionEqualToValue={(o, v) => o.programcode === v.programcode} renderInput={p => <TextField {...p} label="Program" placeholder="Search programs" />} />
            <TextField label="Program code" value={program?.programcode || ''} InputProps={{ readOnly: true }} />
            <FormControl disabled={!program}><InputLabel id="pr-sem">Semester</InputLabel>
              <Select labelId="pr-sem" label="Semester" value={semester} onChange={e => { reset(4); setSemester(e.target.value); }}>{semesters.map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}</Select></FormControl>
            <Autocomplete multiple disableCloseOnSelect disabled={!semester} sx={{ gridColumn: { md: 'span 2' } }} options={courseList} value={courses} onChange={(_, v) => { setCourses(v); setRows(null); }}
              getOptionLabel={o => `${o.course} (${o.coursecode})`} isOptionEqualToValue={(o, v) => o.coursecode === v.coursecode}
              renderInput={p => <TextField {...p} label="Courses" placeholder={courses.length ? '' : `All ${plural(courseList.length, 'course')}`} helperText="Leave empty to include every course of the semester" />} />
            <TextField label="Course codes" value={courses.map(c => c.coursecode).join(', ')} InputProps={{ readOnly: true }} />
          </Box>
          <Stack direction="row" gap={1} justifyContent="flex-end" mt={2} flexWrap="wrap">
            <Button startIcon={<Refresh />} disabled={!ready || busy} onClick={() => run(false)}>Load processed results</Button>
            <Button variant="contained" startIcon={<PlayArrow />} disabled={!ready || busy} onClick={() => run(true)} sx={{ borderRadius: '10px', px: 3 }}>Process</Button>
            <Button variant="outlined" startIcon={<Download />} disabled={!rows?.length} onClick={download}>Download Excel</Button>
          </Stack>
        </Card>
        {busy && <LinearProgress />}
        {error && <Alert severity="error" onClose={() => setError('')}>{error}</Alert>}
        {info && <Alert severity={info.blocked?.length ? 'warning' : 'success'}>{info.message}{info.blocked?.length ? `. Not processed: ${info.blocked.join(' | ')}` : ''}</Alert>}
        {!rows && <EmptyState icon={Calculate} title="Choose what to process" text="Select academic year, exam, program and semester, then Process. Missing marks count as 0 and the student is marked Incomplete." />}
        {rows && (rows.length ? (
          <Card elevation={0} sx={{ borderRadius: '18px', border: '1px solid', borderColor: 'divider', p: 1 }}>
            <Typography variant="body2" color="text.secondary" sx={{ px: 1, pt: 1 }}>Use the toolbar to filter any column, search across all of them, and choose columns.</Typography>
            <ResultsGrid rows={rows} />
          </Card>
        ) : <EmptyState icon={Calculate} title="No processed results yet" text="Click Process to calculate them." />)}
      </Stack>
    </MenuPageShell>
  );
}
