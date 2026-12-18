import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Autocomplete, Box, Button, Checkbox, Chip, IconButton, LinearProgress, MenuItem, Stack, Tab, Tabs, TextField, Tooltip, Typography } from '@mui/material';
import { Add, Delete, Download, Save, UploadFile } from '@mui/icons-material';
import { DataGrid, GridToolbar, useGridApiRef } from '@mui/x-data-grid';
import * as XLSX from 'xlsx';
import ep1 from '../api/ep1';
import global1 from './global1';
import MenuPageShell from './MenuPageShell';
import { useWork } from './HrManagementControls';
const base = '/api/v2/admission-competitive-marks';
export const competitiveMarksApi = async (path, data, signal) => (await ep1({ url: base + path, method: data === undefined ? 'get' : 'post', data, signal, headers: { Authorization: `Bearer ${global1.token}` } })).data;
export const competitiveMarkHeaders = ['applicationrecordid', 'applicationnumber', 'applicationid', 'applicantname', 'applicantemail', 'competitiveexam', 'marks'];
const label = f => ({ component: 'Assessment component', programapplied: 'Program', programcode: 'Program code', applicationrecordid: 'Application Record ID', applicationid: 'Application ID', applicationnumber: 'Application No', name: 'Applicant', email: 'Email', phone: 'Phone', gender: 'Gender', formid: 'Form ID', category: 'Category', regulation: 'Regulation', program: 'Program', status: 'Status', applicationstatus: 'Application status', enrollmentstatus: 'Enrollment status', paymentstatus: 'Payment status', country_form: 'Country', state_form: 'State', district_form: 'District' }[f] || f);
export function competitiveMarksTemplate(rows, context, assessment) {
  const data = rows.map(r => ({ applicationrecordid: String(r._id), applicationnumber: r.applicationnumber || '', applicationid: r.applicationid || '', applicantname: r.name || '', applicantemail: r.email || '', competitiveexam: context.competitiveexam, marks: r.marks ?? '' }));
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(data, { header: competitiveMarkHeaders }), 'Marks');
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([
    ['Setting', 'Value'], ['Academic year', context.academicyear], ['Assessment', assessment.component], ['Program code', assessment.programcode], ['Regulation', assessment.regulation || ''], ['Maximum marks', assessment.maxmarks],
    ['Required', 'marks and at least one applicant identifier; Application Record ID is recommended'], ['Identifiers', 'applicationrecordid, applicationnumber, applicationid or applicantemail'],
    ['Applicant details', 'Names and profile data are loaded from admission applications, not changed by this upload'], ['Competitive exam', 'Uses the selected exam when the cell is blank'], ['Marks', `Enter numeric assessment marks from 0 to ${assessment.maxmarks}; blank is not zero. Scores are not automatically normalized.`],
    ['Existing scores', 'Replaces only the selected assessment component; other component marks are preserved'], ['Matching', 'Must match the selected academic year, assessment program code and applicant filters'], ['Invalid rows', 'Skipped and listed in the result; valid rows continue saving']
  ]), 'Instructions');
  return book;
}
const FilterValue = memo(function FilterValue({ scope, field, value, onChange, multiple }) {
  const [options, setOptions] = useState([]), [search, setSearch] = useState('');
  useEffect(() => { if (!scope.academicyear || !field) return; const c = new AbortController(); const timer = setTimeout(() => { competitiveMarksApi('/filter-options', { ...scope, field, search }, c.signal).then(r => setOptions(r.values || [])).catch(() => {}); }, 250); return () => { clearTimeout(timer); c.abort(); }; }, [scope, field, search]);
  return <Autocomplete freeSolo multiple={multiple} disableCloseOnSelect={multiple} options={options} value={value} onInputChange={(_, s, reason) => { if (reason === 'input') { setSearch(s); if (!multiple) onChange(s); } }} onChange={(_, v) => onChange(v || (multiple ? [] : ''))} renderOption={(props, option, { selected }) => <li {...props}>{multiple && <Checkbox checked={selected} />}{option}</li>} renderInput={p => <TextField {...p} label="Filter value" size="small" />} />;
});
const CompetitiveFilters = memo(function CompetitiveFilters({ fields, scope, busy, onLoad, buttonLabel }) {
  const [draft, setDraft] = useState([]);
  return <Stack spacing={1.5}>{draft.map((f, i) => <Box key={i} sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '210px 150px minmax(180px,1fr) 40px' }, gap: 1 }}><Autocomplete options={fields} value={f.field} getOptionLabel={label} onChange={(_, field) => setDraft(p => p.map((r, j) => j === i ? { ...r, field: field || fields[0], value: '', values: [] } : r))} renderInput={p => <TextField {...p} size="small" label="Filter field" />} /><TextField select size="small" label="Operator" value={f.operator} onChange={e => setDraft(p => p.map((r, j) => j === i ? { ...r, operator: e.target.value, value: '', values: [] } : r))}>{['equals', 'contains', 'in'].map(v => <MenuItem key={v} value={v}>{v === 'in' ? 'One of' : v === 'equals' ? 'Equals' : 'Contains'}</MenuItem>)}</TextField><FilterValue scope={scope} field={f.field} multiple={f.operator === 'in'} value={f.operator === 'in' ? f.values : f.value} onChange={value => setDraft(p => p.map((r, j) => j === i ? { ...r, [f.operator === 'in' ? 'values' : 'value']: value } : r))} /><Tooltip title="Remove filter"><IconButton onClick={() => setDraft(p => p.filter((_, j) => i !== j))}><Delete /></IconButton></Tooltip></Box>)}<Stack direction="row" gap={1} flexWrap="wrap"><Button startIcon={<Add />} onClick={() => setDraft(p => [...p, { field: fields[0], operator: 'contains', value: '', values: [] }])}>Add filter</Button><Button variant="contained" disabled={busy} onClick={() => onLoad(draft.filter(f => f.operator === 'in' ? f.values.length : f.value !== ''))}>{buttonLabel}</Button></Stack></Stack>;
});
export const CompetitiveAssessmentPicker = memo(function CompetitiveAssessmentPicker({ options, onSelect }) {
  const [year, setYear] = useState(''), [rows, setRows] = useState([]), [selected, setSelected] = useState(null), { run, busy, feedback } = useWork();
  const scope = useMemo(() => ({ academicyear: year, kind: 'assessment' }), [year]);
  return <Stack spacing={2}>{feedback}<Typography variant="h6">1. Entrance assessment</Typography><Autocomplete options={options.academicyears} value={year || null} onChange={(_, v) => { setYear(v || ''); setRows([]); setSelected(null); onSelect(null); }} renderInput={p => <TextField {...p} label="Academic year" required />} />{year && <CompetitiveFilters fields={options.assessmentFields} scope={scope} busy={busy} buttonLabel="Load assessments" onLoad={filters => run(async () => { const r = await competitiveMarksApi('/assessments', { academicyear: year, filters }); setRows(r.rows); setSelected(null); onSelect(null); })} />}<Autocomplete disabled={!rows.length} options={rows} value={selected} isOptionEqualToValue={(a, b) => a._id === b._id} getOptionLabel={c => `${c.component} | ${c.program || ''} (${c.programcode}) | ${c.regulation || '-'}`} onChange={(_, v) => { setSelected(v); onSelect(v ? { ...v, academicyear: year } : null); }} renderInput={p => <TextField {...p} label="Entrance assessment component" required />} />{selected && <Chip label={`Maximum marks: ${selected.maxmarks}`} sx={{ alignSelf: 'flex-start' }} />}</Stack>;
});
const CompetitiveApplicantPicker = memo(function CompetitiveApplicantPicker({ assessment, options, onLoad, busy }) {
  const [exam, setExam] = useState('');
  const scope = useMemo(() => ({ academicyear: assessment.academicyear, assessmentid: assessment._id, kind: 'applicant' }), [assessment]);
  return <Stack spacing={2}><Typography variant="h6">2. Applicants and competitive exam</Typography><Autocomplete freeSolo options={options.exams} inputValue={exam} onInputChange={(_, v) => setExam(v)} onChange={(_, v) => setExam(v || '')} renderInput={p => <TextField {...p} label="Competitive exam" required />} /><CompetitiveFilters fields={options.applicantFields} scope={scope} busy={busy || !exam.trim()} buttonLabel="Load applicants" onLoad={filters => onLoad({ academicyear: assessment.academicyear, assessmentid: assessment._id, competitiveexam: exam.trim(), filters })} /></Stack>;
});
export const CompetitiveManualMarks = memo(function CompetitiveManualMarks({ rows, context, assessment, onResult, onReload, active = true }) {
  const apiRef = useGridApiRef(), [selected, setSelected] = useState([]), { run, busy, feedback } = useWork();
  useEffect(() => { if (!active) return; const frame = requestAnimationFrame(() => { apiRef.current.resize(); apiRef.current.resetRowHeights(); }); return () => cancelAnimationFrame(frame); }, [active, apiRef]);
  const columns = useMemo(() => [
    { field: 'name', headerName: 'Applicant', width: 200 }, { field: 'marks', headerName: `Marks / ${assessment.maxmarks}`, editable: true, type: 'number', width: 155, renderCell: p => <CompetitiveMarkCell {...p} maximum={assessment.maxmarks} disabled={busy || p.row.conflict} />, renderEditCell: p => <CompetitiveMarkCell {...p} maximum={assessment.maxmarks} disabled={busy || p.row.conflict} /> },
    { field: 'email', headerName: 'Email', minWidth: 220 }, { field: 'applicationnumber', headerName: 'Application No', width: 160 }, { field: 'applicationid', headerName: 'Application ID', width: 170 }, { field: 'programcode', headerName: 'Program code', width: 130 }, { field: 'category', headerName: 'Category', width: 130 }, { field: 'savedcompetitiveexam', headerName: 'Saved competitive exam', width: 190 }, { field: 'conflict', headerName: 'Duplicate Application ID', type: 'boolean', width: 170 }, { field: 'applicationrecordid', headerName: 'Application Record ID', width: 225 }
  ], [assessment.maxmarks, busy]);
  const save = () => run(async () => {
    const entries = selected.map(id => { const row = apiRef.current.getRowWithUpdatedValues(id, 'marks'); return { applicationrecordid: String(id), marks: row.marks }; });
    const result = await competitiveMarksApi('/save', { ...context, rows: entries }); onResult(result); await onReload();
  });
  return <Stack spacing={2}>{feedback}<Stack direction="row" gap={1} flexWrap="wrap"><Button variant="contained" startIcon={<Save />} disabled={busy || !selected.length} onClick={save}>Save selected marks ({selected.length})</Button><Button color="error" startIcon={<Delete />} disabled={busy || !selected.length} onClick={() => { if (window.confirm(`Remove the selected assessment marks for ${selected.length} applicant(s)? Other component scores will remain.`)) run(async () => { const result = await competitiveMarksApi('/delete', { ...context, ids: selected }); onResult({ saved: 0, removed: result.removed, skipped: 0, errors: [] }); await onReload(); }); }}>Delete selected marks</Button></Stack><DataGrid apiRef={apiRef} autoHeight rows={rows} getRowId={r => r._id} columns={columns} checkboxSelection disableRowSelectionOnClick rowSelectionModel={selected} onRowSelectionModelChange={setSelected} isRowSelectable={p => !p.row.conflict} isCellEditable={p => !busy && !p.row.conflict} processRowUpdate={r => r} slots={{ toolbar: GridToolbar }} slotProps={{ toolbar: { showQuickFilter: true, csvOptions: { fileName: 'competitive-exam-marks' } } }} pageSizeOptions={[10, 25, 50, 100]} getRowHeight={() => 'auto'} sx={{ '& .MuiDataGrid-cell': { whiteSpace: 'normal', py: 1 } }} /></Stack>;
});
// DataGrid keeps edit state separately from the page, including uncommitted cells.
export function CompetitiveMarkCell({ id, field, value, api, maximum, disabled }) {
  return <TextField size="small" type="number" value={value ?? ''} disabled={disabled} inputProps={{ min: 0, max: maximum, step: 'any', 'aria-label': `Marks ${id}` }} onFocus={() => { if (!disabled && api.getCellMode(id, field) !== 'edit') api.startCellEditMode({ id, field }); }} onChange={e => api.setEditCellValue({ id, field, value: e.target.value })} onKeyDown={e => { if (e.key === ' ') e.stopPropagation(); }} />;
}
const CompetitiveBulkMarks = memo(function CompetitiveBulkMarks({ rows, context, assessment, onResult, onReload }) {
  const { run, busy, feedback } = useWork();
  const upload = e => { const file = e.target.files?.[0]; e.target.value = ''; if (!file) return; run(async () => {
    const book = XLSX.read(await file.arrayBuffer(), { type: 'array' }); if (!book.SheetNames.length) throw Error('No sheet found');
    const sheet = book.Sheets[book.SheetNames[0]], heading = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '', raw: false })[0] || [];
    if (!heading.includes('marks') || !['applicationrecordid', 'applicationnumber', 'applicationid', 'applicantemail'].some(h => heading.includes(h))) throw Error('Use the template: marks and at least one applicant identifier are required');
    const entries = XLSX.utils.sheet_to_json(sheet, { defval: '', raw: false });
    if (!entries.length || entries.length > 20000) throw Error('Upload between 1 and 20,000 rows');
    const result = await competitiveMarksApi('/save', { ...context, rows: entries }); onResult(result); await onReload();
  }); };
  return <Stack spacing={2}>{feedback}<Stack direction="row" gap={1} flexWrap="wrap"><Button startIcon={<Download />} onClick={() => XLSX.writeFile(competitiveMarksTemplate(rows, context, assessment), 'competitive-exam-marks-template.xlsx')}>Download template</Button><Button component="label" variant="contained" startIcon={<UploadFile />} disabled={busy}>Upload marks<input type="file" hidden accept=".xlsx,.xls,.csv" onChange={upload} aria-label="Upload competitive exam marks" /></Button></Stack></Stack>;
});
const CompetitiveImportResults = memo(function CompetitiveImportResults({ result }) {
  if (!result) return null;
  return <Stack spacing={2}><Stack direction="row" gap={1} flexWrap="wrap"><Chip color="success" label={`Saved: ${result.saved || 0}`} /><Chip color={result.skipped ? 'warning' : 'default'} label={`Skipped: ${result.skipped || 0}`} />{result.removed !== undefined && <Chip label={`Removed: ${result.removed}`} />}</Stack>{!!result.errors?.length && <><Button startIcon={<Download />} onClick={() => { const b = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(b, XLSX.utils.json_to_sheet(result.errors), 'Errors'); XLSX.writeFile(b, 'competitive-marks-errors.xlsx'); }}>Download errors</Button><DataGrid autoHeight rows={result.errors.map((r, i) => ({ ...r, id: i }))} columns={[{ field: 'row', headerName: 'Excel row', width: 110 }, { field: 'identifier', headerName: 'Applicant identifier', width: 250 }, { field: 'message', headerName: 'Error', flex: 1, minWidth: 220 }]} pageSizeOptions={[10, 25, 50]} getRowHeight={() => 'auto'} sx={{ '& .MuiDataGrid-cell': { py: 1, whiteSpace: 'normal' } }} /></>}</Stack>;
});
export default function AdmissionCompetitiveExamMarksPage() {
  const [options, setOptions] = useState(null), [assessment, setAssessment] = useState(null), [context, setContext] = useState(null), [rows, setRows] = useState([]), [result, setResult] = useState(null), [tab, setTab] = useState(0), [revision, setRevision] = useState(0), { run, busy, notify, feedback } = useWork();
  useEffect(() => { const c = new AbortController(); competitiveMarksApi('/options', undefined, c.signal).then(setOptions).catch(e => { if (!c.signal.aborted) notify(e.response?.data?.message || e.message, true); }); return () => c.abort(); }, [notify]);
  const generation = useRef(0);
  const select = useCallback(v => { generation.current++; setAssessment(v); setContext(null); setRows([]); setResult(null); }, []);
  const load = useCallback(q => run(async () => { const ticket = ++generation.current; const r = await competitiveMarksApi('/applicants', q); if (ticket !== generation.current) return; setResult(null); setContext(q); setRows(r.rows); setAssessment(r.assessment); setRevision(v => v + 1); }), [run]);
  const reload = useCallback(async () => { if (!context) return; const ticket = generation.current; const r = await competitiveMarksApi('/applicants', context); if (ticket !== generation.current) return; setRows(r.rows); setRevision(v => v + 1); }, [context]);
  const showResult = useCallback(r => { setResult(r); notify(r.removed !== undefined ? `${r.removed} assessment mark(s) removed` : `${r.saved} saved; ${r.skipped} skipped`, !!r.skipped); }, [notify]);
  return <MenuPageShell title="Import Competitive exam marks">
    <Box sx={{ p: { xs: 1.5, md: 3 }, minWidth: 0 }}><Stack spacing={3}>
      <Typography variant="h5">Import Competitive exam marks</Typography>{feedback}
      {!options ? <LinearProgress /> : <CompetitiveAssessmentPicker options={options} onSelect={select} />}
      {assessment && <CompetitiveApplicantPicker key={assessment._id} assessment={assessment} options={options} onLoad={load} busy={busy} />}
      {context && <>
        <Stack direction="row" gap={1} flexWrap="wrap"><Chip label={context.academicyear} /><Chip label={assessment.component} /><Chip label={context.competitiveexam} /><Chip label={`${rows.length} applicants`} /></Stack>
        <Tabs value={tab} onChange={(_, v) => setTab(v)}><Tab label="Manual marks" /><Tab label="Bulk upload" /></Tabs>
        <Box hidden={tab !== 0}><CompetitiveManualMarks key={revision} active={tab === 0} rows={rows} context={context} assessment={assessment} onResult={showResult} onReload={reload} /></Box>
        <Box hidden={tab !== 1}><CompetitiveBulkMarks rows={rows} context={context} assessment={assessment} onResult={showResult} onReload={reload} /></Box>
        <CompetitiveImportResults result={result} />
      </>}
    </Stack></Box>
  </MenuPageShell>;
}
