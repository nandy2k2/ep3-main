// Generate MCA marksheet 2: copy of the MCA marksheet print flow with the security-paper layout,
// multi-student selection and a ZIP of one PDF per student.
import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Accordion, AccordionDetails, AccordionSummary, Alert, Autocomplete, Box, Button, Card, Checkbox, Chip, CircularProgress, FormControlLabel,
  Grid, LinearProgress, MenuItem, Paper, Slider, Stack, TextField, Typography
} from '@mui/material';
import { Archive, Brush, ExpandMore, PictureAsPdf, Preview, Search, StopCircle } from '@mui/icons-material';
import { DataGrid, GridToolbar } from '@mui/x-data-grid';
import MenuPageShell from './MenuPageShell';
import ep1 from '../api/ep1';
import global1 from './global1';
import { MarksheetDocument, PAGE_W } from './McaMarksheet2Layout';
import { makeQr, renderMarksheetPdf, saveBlob, verifyUrlFor } from './McaMarksheet2Pdf';
import { makeZip, zipName } from '../utils/zipStore';

const text = v => String(v ?? '').trim();
const msg = (err, fallback) => err?.response?.data?.message || err?.response?.data?.msg || err?.message || fallback;
const todayIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const settingsKey = () => `mcaMarksheet2:${global1.colid}`;

export const DEFAULT_SETTINGS = {
  title: 'Semester Performance Report', tagline: '', establishedline: '', signatorytitle: 'Registrar', signatureurl: '',
  notes: ['# "Marks and credits for these subjects will not be considered for class or total."', '# "This marksheet reflects the current semester result only."', '* AB - Absent'],
  showevaluation: true, showEmptyMooc: false,
  textwatermark: true, logowatermark: true, watermarkurl: '', watermarkopacity: 0.08, watermarksize: 300,
  evaluationintro: 'The performance of the student is evaluated on the basis of continuous and semester-end examinations with letter grades which have numerical equivalents called grade points as indicated below:',
  spitext: 'The performance of a student in a semester is indicated by a number called SPI (Semester Performance Index). The SPI is the weighted average of the grade points obtained in all the subjects taken by the student during the semester, where C is the credit of a subject and G the grade point obtained in it.',
  schemenotes: ['SPI will be calculated (after re-examination, if any) up to two decimal places on the basis of the final grades.', 'The Cumulative Grade Points Average (CGPA) is the weighted average of all semesters.', 'Formula for conversion of equivalent percentage of SPI / CGPA: Percentage = (SPI/CGPA - 0.5) x 10'],
  abbreviations: ['SPI: Semester Performance Index', 'CGPA: Cumulative Grade Points Average', 'CCE: Continuous and Comprehensive Evaluation', 'SEE: Semester End Evaluation']
};
function loadSettings() {
  try { return { ...DEFAULT_SETTINGS, ...JSON.parse(window.localStorage.getItem(settingsKey()) || '{}') }; } catch { return { ...DEFAULT_SETTINGS }; }
}

// Request parameters for one student: the student's own year, regulation, program and semester unless overridden.
// Request parameters for one student. Marksheet rows are found by enrollment no and the marksheet semester chosen on
// this page, not by the student's current profile (whose semester and year have usually moved on), matched exactly.
export function marksheetParams(student, choice = {}) {
  const params = { colid: global1.colid, regno: text(student.regno), student: student.name, exact: '1' };
  for (const field of ['semester', 'academicyear', 'examcode', 'classconfigurationprogram']) if (text(choice[field])) params[field] = text(choice[field]);
  return params;
}
const semesterLabel = (item, total) => `Semester ${item.semester} · ${item.students} of ${total} student${total === 1 ? '' : 's'} have marks`;
// Subjects that stop a student counting as "all pass": overall grade F/Fail/AB/Absent (the same rule the result uses) or no overall grade yet.
export function notPassed(rows = []) {
  return rows.filter(r => !text(r.overallgrade) || /^(f|fail|ab|absent)$/i.test(text(r.overallgrade)))
    .map(r => `${text(r.coursecode) || text(r.course) || 'subject'} (${text(r.overallgrade) || 'no grade'})`);
}
export const pdfName = (student, used) => zipName(`${text(student.regno) || 'student'}_${text(student.name) || 'marksheet'}.pdf`, used);

/* ---------- Step 1: find students (isolated filter editor) ---------- */
const blankFilter = () => ({ field: '', operator: 'equals', value: '' });
const StudentFinder = memo(function StudentFinder({ onStudents, onError }) {
  const [fields, setFields] = useState([]), [options, setOptions] = useState({}), [filters, setFilters] = useState([blankFilter()]), [loading, setLoading] = useState(false);
  useEffect(() => {
    const c = new AbortController();
    ep1.get('/api/v2/student-dynamic-filter/options', { params: { colid: global1.colid }, signal: c.signal })
      .then(res => { setFields(res.data?.fields || []); setOptions(res.data?.options || {}); }).catch(() => {});
    return () => c.abort();
  }, []);
  const update = (index, field, value) => setFilters(prev => prev.map((f, i) => {
    if (i !== index) return f;
    const next = { ...f, [field]: value };
    if (field === 'field' || (field === 'operator' && value === 'notempty')) next.value = '';
    return next;
  }));
  const load = async () => {
    setLoading(true); onError('');
    try {
      const clean = filters.map(f => ({ field: f.field, operator: f.operator || 'equals', value: text(f.value) })).filter(f => f.field && (f.operator === 'notempty' || f.value));
      const res = await ep1.post('/api/v2/student-dynamic-filter/search', { colid: global1.colid, filters: clean });
      onStudents(res.data?.data || []);
    } catch (err) { onError(msg(err, 'Unable to load students from dynamic filters')); } finally { setLoading(false); }
  };
  return (
    <Paper elevation={0} sx={{ p: 2, border: '1px solid #e5e7eb', borderRadius: 2 }}>
      <Typography fontWeight={900} sx={{ mb: 1 }}>1. Find students</Typography>
      <Stack spacing={1.5}>
        {filters.map((f, index) => (
          <Grid container spacing={1.5} key={index}>
            <Grid item xs={12} md={3}>
              <TextField select fullWidth size="small" label="Field" value={f.field} onChange={e => update(index, 'field', e.target.value)}>
                <MenuItem value="">Select field</MenuItem>
                {fields.map(item => <MenuItem key={item.field} value={item.field}>{item.label}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={12} md={2}>
              <TextField select fullWidth size="small" label="Operator" value={f.operator} onChange={e => update(index, 'operator', e.target.value)}>
                <MenuItem value="equals">Equals</MenuItem><MenuItem value="contains">Contains</MenuItem><MenuItem value="notempty">Not empty</MenuItem>
              </TextField>
            </Grid>
            <Grid item xs={12} md={5}>
              {f.operator === 'notempty' ? <TextField fullWidth size="small" label="Value" value="Not empty" disabled /> : (
                <Autocomplete freeSolo options={f.field ? options[f.field]?.values || [] : []} value={f.value || ''} onInputChange={(_, v) => update(index, 'value', v || '')}
                  renderInput={p => <TextField {...p} size="small" label={fields.find(item => item.field === f.field)?.label || 'Value'} />} />
              )}
            </Grid>
            <Grid item xs={12} md={2}>
              <Stack direction="row" spacing={1}>
                <Button variant="outlined" onClick={() => setFilters(prev => [...prev, blankFilter()])}>Add</Button>
                <Button color="error" variant="outlined" onClick={() => setFilters(prev => (prev.length === 1 ? [blankFilter()] : prev.filter((_, i) => i !== index)))}>Remove</Button>
              </Stack>
            </Grid>
          </Grid>
        ))}
        <Box><Button variant="contained" startIcon={loading ? <CircularProgress size={16} color="inherit" /> : <Search />} disabled={loading} onClick={load}>Load students</Button></Box>
      </Stack>
    </Paper>
  );
});

const studentColumns = [
  { field: 'name', headerName: 'Student', width: 200 }, { field: 'regno', headerName: 'Enrollment no', width: 150 },
  { field: 'academicyear', headerName: 'Academic year', width: 120 }, { field: 'regulation', headerName: 'Regulation', width: 110 },
  { field: 'program', headerName: 'Program', width: 220 }, { field: 'programcode', headerName: 'Program code', width: 120 },
  { field: 'semester', headerName: 'Semester', width: 90 }, { field: 'email', headerName: 'Email', width: 220 }
];
const studentId = r => r._id || r.regno || r.email;
const StudentsGrid = memo(function StudentsGrid({ rows, selection, onSelection }) {
  return (
    <Paper elevation={0} sx={{ height: 420, border: '1px solid #e5e7eb', borderRadius: 2 }}>
      <DataGrid rows={rows} columns={studentColumns} getRowId={studentId} checkboxSelection rowSelectionModel={selection} onRowSelectionModelChange={onSelection}
        slots={{ toolbar: GridToolbar }} slotProps={{ toolbar: { showQuickFilter: true } }} pageSizeOptions={[25, 50, 100]} initialState={{ pagination: { paginationModel: { pageSize: 50 } } }} density="compact" sx={{ border: 0 }} />
    </Paper>
  );
});

/* ---------- Design settings (isolated draft, applied on Save) ---------- */
const lines = v => v.split('\n');
const DesignEditor = memo(function DesignEditor({ settings, onSave }) {
  const [d, setD] = useState(() => ({ ...settings, notes: settings.notes.join('\n'), schemenotes: settings.schemenotes.join('\n'), abbreviations: settings.abbreviations.join('\n') }));
  const set = field => e => setD(x => ({ ...x, [field]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const save = () => onSave({ ...d, notes: lines(d.notes), schemenotes: lines(d.schemenotes), abbreviations: lines(d.abbreviations) });
  const reset = () => setD({ ...DEFAULT_SETTINGS, notes: DEFAULT_SETTINGS.notes.join('\n'), schemenotes: DEFAULT_SETTINGS.schemenotes.join('\n'), abbreviations: DEFAULT_SETTINGS.abbreviations.join('\n') });
  return (
    <Stack spacing={2}>
      <Typography variant="body2" color="text.secondary">Institution name, logo and address come from the institution details. These lines are saved in this browser for your institution.</Typography>
      <Grid container spacing={1.5}>
        <Grid item xs={12} md={6}><TextField fullWidth size="small" label="Report title" value={d.title} onChange={set('title')} /></Grid>
        <Grid item xs={12} md={6}><TextField fullWidth size="small" label="Tagline under the name (red)" value={d.tagline} onChange={set('tagline')} /></Grid>
        <Grid item xs={12} md={6}><TextField fullWidth size="small" label="Second header line" placeholder="e.g. (Established by ... Act No. ...)" value={d.establishedline} onChange={set('establishedline')} /></Grid>
        <Grid item xs={12} md={3}><TextField fullWidth size="small" label="Signatory title" value={d.signatorytitle} onChange={set('signatorytitle')} /></Grid>
        <Grid item xs={12} md={3}><TextField fullWidth size="small" label="Signature image URL" value={d.signatureurl} onChange={set('signatureurl')} /></Grid>
        <Grid item xs={12} md={6}><TextField fullWidth size="small" multiline minRows={3} label="Notes on the marksheet (one per line)" value={d.notes} onChange={set('notes')} /></Grid>
        <Grid item xs={12} md={6}>
          <FormControlLabel control={<Checkbox checked={d.showevaluation} onChange={set('showevaluation')} />} label="Add evaluation scheme page" />
          <FormControlLabel control={<Checkbox checked={d.showEmptyMooc} onChange={set('showEmptyMooc')} />} label="Show MOOC table when empty" />
        </Grid>
        <Grid item xs={12}><Typography variant="subtitle2" fontWeight={800} sx={{ mt: 1 }}>Watermark</Typography></Grid>
        <Grid item xs={12} md={4}>
          <FormControlLabel control={<Checkbox checked={d.logowatermark} onChange={set('logowatermark')} />} label="Logo watermark in the centre" />
          <FormControlLabel control={<Checkbox checked={d.textwatermark} onChange={set('textwatermark')} />} label="Repeated institution name" />
        </Grid>
        <Grid item xs={12} md={5}>
          <TextField fullWidth size="small" label="Watermark image link" placeholder="https://... (blank = institution logo)" value={d.watermarkurl} onChange={set('watermarkurl')} disabled={!d.logowatermark}
            error={!!d.watermarkurl && !/^https?:\/\//i.test(d.watermarkurl)} helperText={d.watermarkurl && !/^https?:\/\//i.test(d.watermarkurl) ? 'Use a link starting with http:// or https://' : 'Blank uses the logo from institution details'} />
        </Grid>
        <Grid item xs={12} md={3}>
          {d.logowatermark && <Box sx={{ height: 72, border: '1px dashed #cbd5e1', borderRadius: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: '#eef5e3', overflow: 'hidden' }}>
            {d.watermarkurl ? <img src={d.watermarkurl} alt="Watermark preview" style={{ maxHeight: 64, maxWidth: '90%', opacity: Math.max(0.25, Number(d.watermarkopacity) * 3) }} /> : <Typography variant="caption" color="text.secondary">Institution logo</Typography>}
          </Box>}
        </Grid>
        <Grid item xs={12} md={6}>
          <Typography variant="caption" color="text.secondary">Watermark strength: {Math.round(Number(d.watermarkopacity) * 100)}%</Typography>
          <Slider size="small" min={0.02} max={0.4} step={0.01} value={Number(d.watermarkopacity)} onChange={(_, v) => setD(x => ({ ...x, watermarkopacity: v }))} disabled={!d.logowatermark} aria-label="Watermark strength" />
        </Grid>
        <Grid item xs={12} md={6}>
          <Typography variant="caption" color="text.secondary">Watermark size: {d.watermarksize}px</Typography>
          <Slider size="small" min={120} max={560} step={10} value={Number(d.watermarksize)} onChange={(_, v) => setD(x => ({ ...x, watermarksize: v }))} disabled={!d.logowatermark} aria-label="Watermark size" />
        </Grid>
        {d.showevaluation && <>
          <Grid item xs={12} md={6}><TextField fullWidth size="small" multiline minRows={3} label="Evaluation introduction" value={d.evaluationintro} onChange={set('evaluationintro')} /></Grid>
          <Grid item xs={12} md={6}><TextField fullWidth size="small" multiline minRows={3} label="SPI explanation" value={d.spitext} onChange={set('spitext')} /></Grid>
          <Grid item xs={12} md={6}><TextField fullWidth size="small" multiline minRows={3} label="Scheme notes (one per line)" value={d.schemenotes} onChange={set('schemenotes')} /></Grid>
          <Grid item xs={12} md={6}><TextField fullWidth size="small" multiline minRows={3} label="Abbreviations (one per line)" value={d.abbreviations} onChange={set('abbreviations')} /></Grid>
        </>}
      </Grid>
      <Stack direction="row" spacing={1}><Button variant="contained" onClick={save}>Save design</Button><Button onClick={reset}>Restore defaults</Button></Stack>
    </Stack>
  );
});

// Options, actions, progress and preview. Owns its own inputs so typing never re-renders the page shell or the student grid.
const GeneratePanel = memo(function GeneratePanel({ selected, settings, onError, onNotice }) {
  const [gradingTemplates, setGradingTemplates] = useState([]), [classConfigurations, setClassConfigurations] = useState([]);
  const [overrides, setOverrides] = useState({ academicyear: '', semester: '', examcode: '', classconfigurationprogram: '' });
  const [semesters, setSemesters] = useState([]), [semLoading, setSemLoading] = useState(false);
  const [templateid, setTemplateid] = useState(''), [grades, setGrades] = useState([]), [issuedate, setIssuedate] = useState(todayIso()), [storeChain, setStoreChain] = useState(false), [passOnly, setPassOnly] = useState(false);
  const [preview, setPreview] = useState(null), [progress, setProgress] = useState(null), [skipped, setSkipped] = useState([]);
  const cancel = useRef(false);
  useEffect(() => {
    const c = new AbortController();
    ep1.get('/api/v2/mca-marksheet/options', { params: { colid: global1.colid }, signal: c.signal })
      .then(res => { setGradingTemplates(res.data?.gradingTemplates || []); setClassConfigurations(res.data?.classConfigurations || []); })
      .catch(() => {});
    return () => c.abort();
  }, []);
  useEffect(() => {
    if (!templateid) { setGrades([]); return undefined; }
    const c = new AbortController();
    ep1.get('/api/v2/mca-marksheet/grading-template', { params: { colid: global1.colid, templateid }, signal: c.signal }).then(res => setGrades(res.data?.rows || [])).catch(e => { if (!c.signal.aborted) onError(msg(e, 'Unable to load the grading template')); });
    return () => c.abort();
  }, [templateid, onError]);
  useEffect(() => { setPreview(null); }, [selected]);
  // Which marksheet semesters exist for the ticked students (debounced while ticking).
  const regnoKey = useMemo(() => [...new Set(selected.map(s => text(s.regno)).filter(Boolean))].sort().join('\n'), [selected]);
  useEffect(() => {
    if (!regnoKey) { setSemesters([]); return undefined; }
    const c = new AbortController();
    const t = setTimeout(() => {
      setSemLoading(true);
      ep1.post('/api/v2/mca-marksheet/student-semesters', { colid: global1.colid, regnos: regnoKey.split('\n') }, { signal: c.signal })
        .then(res => {
          const list = res.data?.semesters || [];
          setSemesters(list);
          // Keep the chosen semester if it still has data, otherwise pick the one most of the selection has.
          setOverrides(o => {
            if (list.some(x => x.semester === o.semester)) return o;
            const best = [...list].sort((a, b) => b.students - a.students || b.semester.localeCompare(a.semester, undefined, { numeric: true }))[0];
            return { ...o, semester: best?.semester || '', academicyear: '', examcode: '' };
          });
        })
        .catch(e => { if (!c.signal.aborted) onError(msg(e, 'Unable to load marksheet semesters')); })
        .finally(() => { if (!c.signal.aborted) setSemLoading(false); });
    }, 300);
    return () => { clearTimeout(t); c.abort(); };
  }, [regnoKey, onError]);
  const current = useMemo(() => semesters.find(x => x.semester === overrides.semester), [semesters, overrides.semester]);
  const regnoCount = regnoKey ? regnoKey.split('\n').length : 0;
  const classPrograms = useMemo(() => [...new Set(classConfigurations.map(c => text(c.program)).filter(Boolean))].sort(), [classConfigurations]);
  const effectiveSettings = useMemo(() => ({ ...settings, issuedate }), [settings, issuedate]);
  // Class bands for page 2: the chosen class configuration program, else the marksheet's own program code (same year first).
  const schemeFor = useCallback(data => {
    const first = data?.rows?.[0] || {}, seen = new Set(), low = v => text(v).toLowerCase();
    let classes;
    if (text(overrides.classconfigurationprogram)) classes = classConfigurations.filter(c => low(c.program) === low(overrides.classconfigurationprogram));
    else {
      const byCode = classConfigurations.filter(c => low(c.programcode) && low(c.programcode) === low(first.programcode));
      const sameYear = byCode.filter(c => low(c.academicyear) === low(first.academicyear));
      classes = sameYear.length ? sameYear : byCode;
    }
    classes = [...classes].sort((a, b) => Number(b.fromsgpa) - Number(a.fromsgpa));
    return { grades, classes: classes.filter(c => { const k = `${c.fromsgpa}|${c.tosgpa}|${c.classassigned}`; if (seen.has(k)) return false; seen.add(k); return true; }) };
  }, [grades, classConfigurations, overrides.classconfigurationprogram]);
  const fetchMarksheet = async student => {
    const params = marksheetParams(student, overrides);
    const res = await ep1.get('/api/v2/mca-marksheet/print', { params });
    let data = res.data || {};
    const rows = data.rows || [];
    if (!rows.length) return data;
    // Pass-only: check before storing so students who are not cleared never get a blockchain record.
    const pending = passOnly ? notPassed(rows) : [];
    if (pending.length) return { ...data, notPassed: pending };
    // Hash from a fresh blockchain store (with this design snapshot), else from an earlier store saved on the rows.
    let hash = text(rows.find(r => text(r.blockchainhash))?.blockchainhash);
    if (storeChain) {
      const presentation = { settings: effectiveSettings, scheme: schemeFor(data) };
      const chain = await ep1.post('/api/v2/mca-marksheet/blockchain-store', { ...params, origin: window.location.origin, user: global1.user, presentation });
      hash = text(chain.data?.data?.hash) || hash;
      data = { ...data, statementno: chain.data?.data?.statementno || '' };
    }
    const verifyUrl = verifyUrlFor({ colid: global1.colid, regno: student.regno, hash });
    return { ...data, verifyUrl, qr: await makeQr(verifyUrl) };
  };
  const showPreview = async () => {
    const student = selected[0]; if (!student) return;
    onError(''); setProgress({ done: 0, total: 1, name: student.name });
    try {
      const data = await fetchMarksheet(student);
      if (!(data.rows || []).length) onError(`No MCA marksheet rows for ${student.name} (${student.regno}) in semester ${overrides.semester}.`);
      if (data.notPassed) { onError(`${student.name} (${student.regno}) will be skipped because not all subjects are passed: ${data.notPassed.join(', ')}.`); setPreview(null); return; }
      setPreview({ data, student });
    }
    catch (e) { onError(msg(e, 'Unable to generate marksheet')); } finally { setProgress(null); }
  };
  const generate = async () => {
    cancel.current = false; onError(''); setSkipped([]);
    const used = new Set(), files = [], missed = [];
    for (let i = 0; i < selected.length; i++) {
      if (cancel.current) break;
      const s = selected[i];
      setProgress({ done: i, total: selected.length, name: s.name });
      try {
        const data = await fetchMarksheet(s);
        if (!(data.rows || []).length) { missed.push(`${s.regno || '-'} ${s.name || ''}: no marksheet rows for semester ${overrides.semester}${overrides.examcode ? `, exam ${overrides.examcode}` : ''}${overrides.academicyear ? `, ${overrides.academicyear}` : ''}`); continue; }
        if (data.notPassed) { missed.push(`${s.regno || '-'} ${s.name || ''}: not all subjects passed - ${data.notPassed.join(', ')}`); continue; }
        files.push({ name: pdfName(s, used), data: await renderMarksheetPdf(data, effectiveSettings, schemeFor(data), { qr: data.qr, verifyUrl: data.verifyUrl }) });
      } catch (e) { missed.push(`${s.regno || '-'} ${s.name || ''}: ${msg(e, 'failed')}`); }
    }
    const stopped = cancel.current, count = files.length;
    setProgress(null); setSkipped(missed);
    if (!count) { onError(stopped ? 'Stopped before any marksheet was generated.' : 'No marksheets were generated.'); return; }
    if (count === 1 && selected.length === 1) saveBlob(files[0].data, files[0].name, 'application/pdf');
    else {
      if (missed.length) files.push({ name: 'not-generated.txt', data: missed.join('\r\n') });
      saveBlob(makeZip(files), `MCA marksheets ${text(overrides.examcode) || todayIso()}.zip`, 'application/zip');
    }
    const failed = missed.filter(m => m.includes('not all subjects passed')).length;
    onNotice(`${count} marksheet PDF${count === 1 ? '' : 's'} downloaded${failed ? `; ${failed} skipped for not passing every subject` : ''}${stopped ? ' (stopped early)' : ''}`);
  };
  const busy = !!progress;
  const setOverride = field => (_, v) => setOverrides(o => ({ ...o, [field]: v || '' }));
  return (
    <>
      {skipped.length > 0 && <Alert severity="info" onClose={() => setSkipped([])}><b>Not generated ({skipped.length}):</b> {skipped.slice(0, 5).join('; ')}{skipped.length > 5 ? ` and ${skipped.length - 5} more (listed in not-generated.txt)` : ''}</Alert>}
      <Paper elevation={0} sx={{ p: 2, border: '1px solid #e5e7eb', borderRadius: 2 }}>
        <Typography fontWeight={900} sx={{ mb: 0.5 }}>3. Marksheet options</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>Pick the semester of the marksheet. The list shows only semesters that have marks for the ticked students, whatever semester they are in now.</Typography>
        {!!regnoCount && !semLoading && !semesters.length && <Alert severity="warning" sx={{ mb: 1.5 }}>None of the {regnoCount} selected students have MCA marksheet rows yet. Enter or upload them in MCA marksheet entry first.</Alert>}
        <Grid container spacing={1.5}>
          <Grid item xs={12} md={4}>
            <TextField select fullWidth size="small" label="Marksheet semester" value={current ? overrides.semester : ''} onChange={e => setOverrides(o => ({ ...o, semester: e.target.value, academicyear: '', examcode: '' }))}
              disabled={!semesters.length} helperText={semLoading ? 'Checking marksheet data...' : !regnoCount ? 'Tick students first' : ' '}
              InputProps={{ endAdornment: semLoading ? <CircularProgress size={16} sx={{ mr: 3 }} /> : null }}>
              {semesters.map(x => <MenuItem key={x.semester} value={x.semester}>{semesterLabel(x, regnoCount)}</MenuItem>)}
            </TextField>
          </Grid>
          <Grid item xs={12} md={3}>
            <TextField select fullWidth size="small" label="Academic year" value={overrides.academicyear} onChange={e => setOverrides(o => ({ ...o, academicyear: e.target.value }))} disabled={!current} helperText=" ">
              <MenuItem value="">Any</MenuItem>
              {(current?.academicyears || []).map(y => <MenuItem key={y} value={y}>{y}</MenuItem>)}
            </TextField>
          </Grid>
          <Grid item xs={12} md={5}>
            <TextField select fullWidth size="small" label="Exam" value={overrides.examcode} onChange={e => setOverrides(o => ({ ...o, examcode: e.target.value }))} disabled={!current}
              helperText={(current?.exams?.length || 0) > 1 && !overrides.examcode ? 'This semester has more than one exam: pick one so results are not mixed' : ' '}>
              <MenuItem value="">Any</MenuItem>
              {(current?.exams || []).map(x => <MenuItem key={x.examcode} value={x.examcode}>{x.exam && x.exam !== x.examcode ? `${x.exam} (${x.examcode})` : x.examcode}</MenuItem>)}
            </TextField>
          </Grid>
          <Grid item xs={12} md={4}><Autocomplete freeSolo options={classPrograms} inputValue={overrides.classconfigurationprogram} onInputChange={setOverride('classconfigurationprogram')} renderInput={p => <TextField {...p} size="small" label="Class configuration program" helperText="Blank = the marksheet's program code" />} /></Grid>
          <Grid item xs={12} md={4}>
            <TextField select fullWidth size="small" label="Grading template (evaluation page)" value={templateid} onChange={e => setTemplateid(e.target.value)}>
              <MenuItem value="">None</MenuItem>
              {gradingTemplates.map(t => <MenuItem key={t.templateid} value={t.templateid}>{t.templatename}{t.academicyear ? ` (${t.academicyear})` : ''}</MenuItem>)}
            </TextField>
          </Grid>
          <Grid item xs={12} md={3}><TextField fullWidth size="small" type="date" label="Date of issue" InputLabelProps={{ shrink: true }} value={issuedate} onChange={e => setIssuedate(e.target.value)} /></Grid>
          <Grid item xs={12} md={5}>
            <FormControlLabel control={<Checkbox checked={passOnly} onChange={e => setPassOnly(e.target.checked)} />} label="Only students who passed every subject" />
            <Typography variant="caption" color="text.secondary" component="div" sx={{ ml: 4, mt: -0.5 }}>Skips anyone with an F, Fail, AB or missing overall grade; they are listed in not-generated.txt.</Typography>
          </Grid>
          <Grid item xs={12} md={7}><FormControlLabel control={<Checkbox checked={storeChain} onChange={e => setStoreChain(e.target.checked)} />} label="Store in blockchain (adds statement number and verification QR)" />
            <Typography variant="caption" color="text.secondary" component="div" sx={{ ml: 4, mt: -0.5 }}>Marksheets stored earlier show their QR automatically. Storing an unchanged marksheet again reuses its record.</Typography></Grid>
        </Grid>
        <Stack direction="row" spacing={1} sx={{ mt: 2 }} flexWrap="wrap" useFlexGap>
          <Button variant="outlined" startIcon={<Preview />} disabled={!selected.length || busy || !current} onClick={showPreview}>Preview first selected</Button>
          <Button variant="contained" startIcon={selected.length > 1 ? <Archive /> : <PictureAsPdf />} disabled={!selected.length || busy || !current} onClick={generate}>
            {selected.length > 1 ? `Download ZIP (${selected.length} PDFs)` : 'Download PDF'}
          </Button>
          {busy && progress.total > 1 && <Button color="error" startIcon={<StopCircle />} onClick={() => { cancel.current = true; }}>Stop</Button>}
        </Stack>
        {busy && (
          <Box sx={{ mt: 2 }}>
            <LinearProgress variant={progress.total > 1 ? 'determinate' : 'indeterminate'} value={(progress.done / progress.total) * 100} />
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>Generating {progress.done + 1} of {progress.total}: {progress.name}</Typography>
          </Box>
        )}
      </Paper>
      {preview?.data?.rows?.length ? (
        <Card elevation={0} sx={{ border: '1px solid #e5e7eb', borderRadius: 2, p: 2, overflow: 'auto', bgcolor: '#f1f5f9' }}>
          <Typography fontWeight={900} sx={{ mb: 1 }}>Preview: {preview.student.name} ({preview.student.regno})</Typography>
          <Box sx={{ width: PAGE_W, mx: 'auto', '& [data-ms2-page]': { boxShadow: '0 6px 24px rgba(15,23,42,.18)', mb: 3 } }}>
            <MarksheetDocument data={preview.data} settings={effectiveSettings} scheme={schemeFor(preview.data)} qr={preview.data.qr} verifyUrl={preview.data.verifyUrl} />
          </Box>
        </Card>
      ) : (
        <Card elevation={0} sx={{ border: '1px dashed #cbd5e1', borderRadius: 2, p: 3 }}><Typography color="text.secondary">Load students, tick the ones you need, then preview or download. Several students download as one ZIP with a PDF for each.</Typography></Card>
      )}
    </>
  );
});

export default function McaMarksheetPrint2Page() {
  const [students, setStudents] = useState([]), [selection, setSelection] = useState([]), [error, setError] = useState(''), [notice, setNotice] = useState('');
  const [settings, setSettings] = useState(loadSettings);
  const onStudents = useCallback(list => { setStudents(list); setSelection([]); }, []);
  const onSelection = useCallback(model => setSelection(model), []);
  const saveDesign = useCallback(next => { setSettings(next); try { window.localStorage.setItem(settingsKey(), JSON.stringify(next)); } catch { /* storage blocked */ } setNotice('Design saved'); }, []);
  const selected = useMemo(() => { const ids = new Set(selection.map(String)); return students.filter(s => ids.has(String(studentId(s)))); }, [students, selection]);
  return (
    <MenuPageShell title="MCA Marksheet 2">
      <Stack spacing={2} sx={{ p: 2, minWidth: 0 }}>
        {error && <Alert severity="warning" onClose={() => setError('')}>{error}</Alert>}
        {notice && <Alert severity="success" onClose={() => setNotice('')}>{notice}</Alert>}
        <StudentFinder onStudents={onStudents} onError={setError} />
        <Stack direction="row" alignItems="center" spacing={1}>
          <Typography fontWeight={900}>2. Select students</Typography>
          <Chip size="small" color={selected.length ? 'primary' : 'default'} label={`${selected.length} of ${students.length} selected`} />
        </Stack>
        <StudentsGrid rows={students} selection={selection} onSelection={onSelection} />
        <Accordion elevation={0} sx={{ border: '1px solid #e5e7eb', borderRadius: 2, '&:before': { display: 'none' } }}>
          <AccordionSummary expandIcon={<ExpandMore />}><Brush sx={{ mr: 1 }} color="action" /><Typography fontWeight={900}>Marksheet design (header lines, signature, notes, evaluation page)</Typography></AccordionSummary>
          <AccordionDetails><DesignEditor settings={settings} onSave={saveDesign} /></AccordionDetails>
        </Accordion>
        <GeneratePanel selected={selected} settings={settings} onError={setError} onNotice={setNotice} />
      </Stack>
    </MenuPageShell>
  );
}
