import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Autocomplete, Box, Button, Checkbox, Chip, Dialog, DialogContent, DialogTitle, IconButton, Stack, Tab, Tabs, TextField, Typography } from '@mui/material';
import { Add, ArrowDownward, ArrowUpward, Close, Delete, Edit, Visibility } from '@mui/icons-material';
import MenuPageShell from './MenuPageShell';
import { api, Approver, Choice, Files, labels, Multi, Table, date, useWork } from './SelfWorkloadControls';
const contextFields = ['academicyear', 'regulation', 'programcode', 'type', 'subject', 'semester'];
const emptyContext = Object.fromEntries(contextFields.map(f => [f, '']));
const emptyOptions = { years: [], regulations: [], programs: [], types: [], subjects: [], semesters: [], courses: [], modules: {}, faculty: {} };
const titles = { self: 'Add my workload', workflow: 'Workload approval workflow', review: 'Approve faculty workload' };
const CloseTitle = ({ children, busy, onClose }) => <DialogTitle component="div">{children}<IconButton title="Close workload dialog" sx={{ float: 'right' }} disabled={busy} onClick={onClose}><Close /></IconButton></DialogTitle>;
export const CourseRow = memo(function CourseRow({ row, modules, onChange, onRemove }) {
  return <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'minmax(0,2fr) 140px minmax(0,2fr) 40px' }, gap: 2, alignItems: 'center', borderBottom: '1px solid #ddd', py: 2 }}>
    <Typography sx={{ overflowWrap: 'anywhere' }}>{row.course}<br />{row.coursecode} | {row.coursetype}</Typography>
    <TextField label="Hours/week" type="number" value={row.hoursperweek} inputProps={{ min: 0, max: 168, step: 'any', 'aria-label': 'Hours per week - ' + row.coursecode }} onChange={e => onChange(row.coursemapid, { hoursperweek: e.target.value })} />
    <Multi label={'Modules - ' + row.coursecode} options={modules} value={row.modules} onChange={v => onChange(row.coursemapid, { modules: v })} />
    <IconButton title={'Remove course ' + row.coursecode} onClick={() => onRemove(row.coursemapid)}><Delete /></IconButton>
  </Box>;
});
export const WorkloadEditor = memo(function WorkloadEditor({ record = {}, onSave, busy }) {
  const [context, setContext] = useState(() => record.rows?.length ? Object.fromEntries(contextFields.map(f => [f, record.rows[0][f] || ''])) : emptyContext);
  const [rows, setRows] = useState(() => (record.rows || []).map(r => ({ ...r, coursemapid: String(r.coursemapid), modules: r.modules || [] })));
  const [requestkey] = useState(() => record.requestkey || crypto.randomUUID());
  const [options, setOptions] = useState(emptyOptions), [loading, setLoading] = useState(false), [error, setError] = useState('');
  useEffect(() => {
    const c = new AbortController(); setLoading(true);
    api('/options?' + new URLSearchParams({ view: 'self', ...context }), undefined, c.signal)
      .then(r => { if (!c.signal.aborted) { setOptions(r); setError(''); } })
      .catch(e => { if (!c.signal.aborted) setError(e.response?.data?.message || e.message); })
      .finally(() => { if (!c.signal.aborted) setLoading(false); });
    return () => c.abort();
  }, [context]);
  const changeRow = useCallback((id, values) => setRows(p => p.map(r => r.coursemapid === id ? { ...r, ...values } : r)), []);
  const removeRow = useCallback(id => setRows(p => p.filter(r => r.coursemapid !== id)), []);
  const chooseContext = (field, value) => {
    const i = contextFields.indexOf(field); setContext(p => ({ ...p, [field]: value || '', ...Object.fromEntries(contextFields.slice(i + 1).map(f => [f, ''])) })); setRows([]);
  };
  const save = submit => {
    if (!rows.length || contextFields.some(f => !context[f]) || rows.some(r => String(r.hoursperweek).trim() === '' || !Number.isFinite(Number(r.hoursperweek)) || Number(r.hoursperweek) < 0 || Number(r.hoursperweek) > 168)) {
      setError('Select the academic details and courses, and enter valid hours per week from 0 to 168'); return;
    }
    onSave({ ...(record._id ? { id: record._id, revision: record.revision } : {}), requestkey, submit,
      rows: rows.map(r => ({ coursemapid: r.coursemapid, hoursperweek: r.hoursperweek, modules: r.modules })) });
  };
  const selected = rows.map(r => options.courses.find(c => String(c._id) === r.coursemapid) || { _id: r.coursemapid, name: r.course + ' (' + r.coursecode + ') - ' + r.coursetype });
  const chooseCourses = values => {
    const all = values.some(c => c._id === '__ALL__');
    const next = all ? rows.length === options.courses.length ? [] : options.courses : values;
    setRows(next.map(c => rows.find(r => r.coursemapid === String(c._id)) || { ...c, coursemapid: String(c._id), hoursperweek: '', modules: [] }));
  };
  return <Stack spacing={2}>
    {error && <Alert severity="error">{error}</Alert>}
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3,minmax(0,1fr))' }, gap: 2 }}>
      <TextField label="Faculty (login)" value={options.faculty.name || record.facultyname || ''} InputProps={{ readOnly: true }} />
      <TextField label="Faculty email (login)" value={options.faculty.email || record.facultyemail || ''} InputProps={{ readOnly: true }} />
      <TextField label="Department (login)" value={options.faculty.department || record.facultydepartment || ''} InputProps={{ readOnly: true }} />
      <Choice label="Academic year" options={options.years} value={context.academicyear || null} disabled={busy} onChange={v => chooseContext('academicyear', v)} />
      <Choice label="Regulation" options={options.regulations} value={context.regulation || null} disabled={busy || !context.academicyear} onChange={v => chooseContext('regulation', v)} />
      <Choice label="Program" options={options.programs} value={options.programs.find(p => p.programcode === context.programcode) || null} disabled={busy || !context.regulation} onChange={p => chooseContext('programcode', p?.programcode)} />
      <TextField label="Program code (automatic)" value={context.programcode} InputProps={{ readOnly: true }} />
      <Choice label="Type" options={options.types} value={context.type || null} disabled={busy || !context.programcode} onChange={v => chooseContext('type', v)} />
      <Choice label="Subject" options={options.subjects} value={context.subject || null} disabled={busy || !context.type} onChange={v => chooseContext('subject', v)} />
      <Choice label="Semester" options={options.semesters} value={context.semester || null} disabled={busy || !context.subject} onChange={v => chooseContext('semester', v)} />
    </Box>
    {context.programcode && !loading && !error && <Alert severity={options.workflow ? 'info' : 'success'}>{options.workflow ? 'Approval required: ' + options.workflow.name : 'No matching enabled workflow. Submitted workload will be activated immediately.'}</Alert>}
    <Autocomplete multiple disableCloseOnSelect size="small" disabled={busy || loading || !context.semester} options={[{ _id: '__ALL__', name: 'Select all courses' }, ...options.courses, ...selected.filter(s => !options.courses.some(c => String(c._id) === String(s._id)))]}
      value={selected} getOptionLabel={c => c.name} isOptionEqualToValue={(a, b) => String(a._id) === String(b._id)} onChange={(_, v) => chooseCourses(v)}
      renderOption={(props, c, { selected }) => <li {...props} key={c._id}><Checkbox checked={c._id === '__ALL__' ? !!options.courses.length && rows.length === options.courses.length : selected} />{c.name}</li>}
      renderInput={p => <TextField {...p} label="Courses" />} />
    {rows.map(r => <CourseRow key={r.coursemapid} row={r} modules={options.modules[r.coursemapid] || r.modules} onChange={changeRow} onRemove={removeRow} />)}
    <Stack direction="row" gap={1}><Button disabled={busy || loading} onClick={() => save(false)}>Save draft</Button>
      <Button variant="contained" disabled={busy || loading} onClick={() => save(true)}>{options.workflow ? 'Submit for approval' : 'Add workload'}</Button>
    </Stack>
  </Stack>;
});
export const WorkflowEditor = memo(function WorkflowEditor({ record = {}, onSave, busy }) {
  const [name, setName] = useState(record.name || ''), [year, setYear] = useState(record.academicyear || ''), [codes, setCodes] = useState(record.programcodes || []), [active, setActive] = useState(record.active || 'Yes');
  const [levels, setLevels] = useState((record.levels || []).map(l => ({ ...l, person: { _id: l.userid, name: l.name, email: l.email } })));
  const [options, setOptions] = useState({ years: [], programs: [] }), [error, setError] = useState('');
  useEffect(() => {
    const c = new AbortController(); api('/workflow-options?academicyear=' + encodeURIComponent(year), undefined, c.signal)
      .then(r => { if (!c.signal.aborted) setOptions(r); }).catch(e => { if (!c.signal.aborted) setError(e.response?.data?.message || e.message); });
    return () => c.abort();
  }, [year]);
  const move = (i, j) => setLevels(p => { const next = [...p]; [next[i], next[j]] = [next[j], next[i]]; return next; });
  return <Stack component="form" spacing={2} onSubmit={e => {
    e.preventDefault(); if (!levels.length || levels.some(l => !l.person)) { setError('Add an approver for every level'); return; }
    onSave({ ...(record._id ? { id: record._id, revision: record.revision } : {}), name, academicyear: year, programcodes: codes, active,
      levels: levels.map(l => ({ userid: l.person._id, title: l.title || 'Approval' })) });
  }}>
    {error && <Alert severity="error">{error}</Alert>}
    <TextField label="Workflow name" required value={name} onChange={e => setName(e.target.value)} />
    <Choice label="Academic year (optional)" options={options.years} value={year || null} onChange={v => { setYear(v || ''); setCodes([]); }} />
    <Multi label="Program codes (optional; blank means all)" options={options.programs} value={codes} onChange={setCodes} />
    <Choice label="Enabled" options={['Yes', 'No']} value={active} onChange={v => setActive(v || 'No')} />
    {levels.map((l, i) => <Box key={i} sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'minmax(0,1fr) minmax(0,1fr) 120px' }, gap: 1, borderBottom: '1px solid #ddd', py: 1 }}>
      <Approver value={l.person} onChange={person => setLevels(p => p.map((r, j) => j === i ? { ...r, person } : r))} />
      <TextField label={'Level ' + (i + 1) + ' title'} value={l.title || ''} onChange={e => setLevels(p => p.map((r, j) => j === i ? { ...r, title: e.target.value } : r))} />
      <Stack direction="row"><IconButton title="Move approval up" disabled={!i} onClick={() => move(i, i - 1)}><ArrowUpward /></IconButton><IconButton title="Move approval down" disabled={i === levels.length - 1} onClick={() => move(i, i + 1)}><ArrowDownward /></IconButton><IconButton title="Remove approval level" onClick={() => setLevels(p => p.filter((_, j) => i !== j))}><Delete /></IconButton></Stack>
    </Box>)}
    <Stack direction="row" gap={1}><Button startIcon={<Add />} disabled={levels.length >= 15} onClick={() => setLevels(p => [...p, { person: null, title: '' }])}>Add approval level</Button><Button type="submit" variant="contained" disabled={busy}>Save workflow</Button></Stack>
  </Stack>;
});
function Workflows() {
  const [rows, setRows] = useState([]), [record, setRecord] = useState(undefined), [selected, setSelected] = useState([]), { run, busy, notify, feedback } = useWork();
  const load = useCallback(async () => { setRows(await api('/workflows')); setSelected([]); }, []);
  useEffect(() => { run(load); }, [run, load]);
  const columns = useMemo(() => [{ field: 'edit', headerName: 'Edit', width: 70, renderCell: p => <IconButton title="Edit workload workflow" onClick={() => setRecord(p.row)}><Edit /></IconButton> },
    ...['name', 'academicyear', 'programcodes', 'active'].map(field => ({ field, headerName: field, minWidth: 150, flex: 1 })),
    { field: 'levels', headerName: 'Approval levels', minWidth: 300, flex: 2, renderCell: p => <Typography>{p.row.levels.map((l, i) => (i + 1) + '. ' + l.title + ' - ' + l.name).join('; ')}</Typography> }], []);
  return <Stack spacing={2}>{feedback}<Alert severity="info">Only faculty self-added workload uses these workflows. Existing admin workload assignment stays unchanged. Blank scope means all; academic-year-specific workflows take precedence, then program-specific workflows. Avoid equally specific overlapping workflows.</Alert>
    <Stack direction="row" gap={1}><Button variant="contained" startIcon={<Add />} onClick={() => setRecord(null)}>New workflow</Button><Button color="error" startIcon={<Delete />} disabled={busy || !selected.length} onClick={() => { if (window.confirm('Delete unused selected workflows?')) run(async () => { const r = await api('/workflows/delete', { ids: selected }); await load(); notify(r.message); }); }}>Delete selected</Button></Stack>
    <Table rows={rows} columns={columns} selected={selected} onSelect={setSelected} />
    <Dialog open={record !== undefined} fullWidth maxWidth="md" onClose={() => !busy && setRecord(undefined)}><CloseTitle busy={busy} onClose={() => setRecord(undefined)}>Workload approval workflow</CloseTitle><DialogContent sx={{ pt: '12px !important' }}>{record !== undefined && <WorkflowEditor key={record?._id || 'new'} record={record || {}} busy={busy} onSave={b => run(async () => { const r = await api('/workflow', b); setRecord(undefined); await load(); notify(r.message); })} />}</DialogContent></Dialog>
  </Stack>;
}
function requestColumns(open, edit) {
  return [{ field: 'details', headerName: 'Details', width: 75, renderCell: p => <IconButton title="Open workload request" onClick={() => open(p.row._id)}><Visibility /></IconButton> },
    ...(edit ? [{ field: 'edit', headerName: 'Edit', width: 60, renderCell: p => ['Draft', 'Rejected'].includes(p.row.status) ? <IconButton title="Edit my workload" onClick={() => edit(p.row)}><Edit /></IconButton> : null }] : []),
    ...['academicyear', 'regulation', 'program', 'programcode', 'semester', 'facultyname', 'facultyemail', 'status', 'workflowname'].map(field => ({ field, headerName: labels[field], minWidth: 155, flex: 1 })),
    { field: 'rows', headerName: 'Courses', minWidth: 300, flex: 2, renderCell: p => <Typography>{p.row.rows.map(r => r.course + ' (' + r.coursecode + ')').join('; ')}</Typography> },
    { field: 'publishedat', headerName: 'Activated', width: 180, valueFormatter: p => date(p.value) }];
}
export const ReviewEditor = memo(function ReviewEditor({ onSave, busy }) {
  const [text, setText] = useState(''), [documents, setDocuments] = useState([]), [uploading, setUploading] = useState(false);
  return <Stack spacing={2}><TextField label="Approval comments" multiline minRows={3} value={text} onChange={e => setText(e.target.value)} />
    <Files value={documents} onChange={setDocuments} onBusy={setUploading} />
    <Stack direction="row" gap={1}><Button variant="contained" disabled={busy || uploading} onClick={() => onSave({ text, documents, decision: 'Approved' })}>Approve</Button><Button variant="outlined" color="error" disabled={busy || uploading || (!text.trim() && !documents.length)} onClick={() => onSave({ text, documents, decision: 'Rejected' })}>Reject</Button></Stack>
  </Stack>;
});
function Detail({ id, view, onClose, onChanged }) {
  const [data, setData] = useState(null), { run, busy, notify, feedback } = useWork();
  const load = useCallback(async () => setData(await api('/requests/' + id + '?view=' + view)), [id, view]);
  useEffect(() => { run(load); }, [run, load]);
  const columns = useMemo(() => [...['course', 'coursecode', 'coursetype', 'hoursperweek'].map(field => ({ field, headerName: labels[field], minWidth: 150, flex: 1 })),
    { field: 'modules', headerName: 'Modules', minWidth: 200, flex: 1, renderCell: p => <Typography>{p.row.modules.join(', ')}</Typography> },
    { field: 'workloadid', headerName: 'Active workload ID', minWidth: 230, flex: 1 }], []);
  return <Dialog open fullWidth maxWidth="lg" onClose={() => !busy && onClose()}><CloseTitle busy={busy} onClose={onClose}>Faculty workload request</CloseTitle><DialogContent><Stack spacing={2}>{feedback}{data && <>
    <Typography variant="h6">{data.row.facultyname} - {data.row.facultyemail}</Typography><Chip label={data.row.status} sx={{ alignSelf: 'flex-start' }} />
    <Typography>{data.row.academicyear} | {data.row.regulation} | {data.row.program} ({data.row.programcode}) | Semester {data.row.semester}</Typography>
    <Typography>{data.row.approvalmode === 'Workflow' ? 'Workflow: ' + data.row.workflowname : 'Approval not required: no matching enabled workflow'}</Typography>
    <Table rows={data.row.rows} columns={columns} />
    {data.row.levels.map((l, i) => <Typography key={i}>Level {i + 1}: {l.title} - {l.name} {data.row.status === 'Pending approval' && i === data.row.step ? '(Current level)' : ''}</Typography>)}
    {data.row.history.map((h, i) => <Box key={i} sx={{ borderBottom: '1px solid #ddd', pb: 1 }}><Typography fontWeight={600}>{h.event} {h.decision || ''} - {h.actor} | {date(h.date)}</Typography><Typography sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{h.text}</Typography><Files readOnly value={h.documents} /></Box>)}
    {data.row.publishedat && <Alert severity="success">Workload activated on {date(data.row.publishedat)}. It is available to the existing LMS workload screens.</Alert>}
    {data.canreview && <ReviewEditor key={data.row.revision} busy={busy} onSave={b => run(async () => { const r = await api('/requests/' + id + '/review', { ...b, revision: data.row.revision }); await load(); await onChanged(); notify(r.message); })} />}
  </>}</Stack></DialogContent></Dialog>;
}
function MyWorkload() {
  const [data, setData] = useState({ faculty: {}, rows: [] }), [record, setRecord] = useState(undefined), [detail, setDetail] = useState(null), { run, busy, notify, feedback } = useWork();
  const load = useCallback(async () => setData(await api('/mine')), []);
  useEffect(() => { run(load); }, [run, load]);
  const columns = useMemo(() => requestColumns(setDetail, setRecord), []);
  return <Stack spacing={2}>{feedback}<Typography>{data.faculty.name} | {data.faculty.email} | {data.faculty.department}</Typography>
    <Button variant="contained" startIcon={<Add />} disabled={busy} onClick={() => setRecord(null)}>Add my workload</Button><Table rows={data.rows} columns={columns} />
    <Dialog open={record !== undefined} fullWidth maxWidth="lg" onClose={() => !busy && setRecord(undefined)}><CloseTitle busy={busy} onClose={() => setRecord(undefined)}>Add my workload</CloseTitle><DialogContent sx={{ pt: '12px !important' }}>{record !== undefined && <WorkloadEditor key={record?._id || 'new'} record={record || {}} busy={busy} onSave={b => run(async () => { const r = await api('/save', b); setRecord(undefined); await load(); notify(r.message); })} />}</DialogContent></Dialog>
    {detail && <Detail id={detail} view="self" onClose={() => setDetail(null)} onChanged={load} />}
  </Stack>;
}
const Filters = memo(function Filters({ options, onLoad, busy }) {
  const [filters, setFilters] = useState([]);
  const fields = ['academicyear', 'regulation', 'programcode', 'semester', 'facultyname', 'facultyemail', 'facultydepartment', 'status', 'workflowname'];
  return <Stack spacing={2}>{filters.map((f, i) => <Box key={i} sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '230px minmax(0,1fr) 40px' }, gap: 1 }}>
    <Choice label="Filter field" options={fields.map(field => ({ _id: field, name: labels[field] }))} value={{ _id: f.field, name: labels[f.field] }} onChange={v => setFilters(p => p.map((r, j) => i === j ? { field: v?._id || 'academicyear', values: [] } : r))} />
    <Multi label="Filter values" options={options[f.field] || []} value={f.values} onChange={values => setFilters(p => p.map((r, j) => i === j ? { ...r, values } : r))} />
    <IconButton title="Remove filter" onClick={() => setFilters(p => p.filter((_, j) => j !== i))}><Delete /></IconButton>
  </Box>)}<Stack direction="row" gap={1}><Button startIcon={<Add />} onClick={() => setFilters(p => [...p, { field: 'academicyear', values: [] }])}>Add filter</Button><Button variant="contained" disabled={busy} onClick={() => onLoad({ filters: filters.filter(f => f.values.length) })}>Load requests</Button></Stack></Stack>;
});
function Approvals() {
  const [options, setOptions] = useState({}), [data, setData] = useState({ rows: [], total: 0 }), [query, setQuery] = useState(null), [tab, setTab] = useState('Pending'), [page, setPage] = useState(0), [detail, setDetail] = useState(null), { run, busy, feedback } = useWork();
  useEffect(() => { run(async () => setOptions(await api('/setup'))); }, [run]);
  const load = useCallback(async (q, p = 0, t = 'Pending') => { setData(await api('/search', { ...q, tab: t, page: p })); setQuery(q); setPage(p); }, []);
  const columns = useMemo(() => requestColumns(setDetail), []);
  return <Stack spacing={2}>{feedback}<Filters options={options} onLoad={q => run(() => load(q, 0, tab))} busy={busy} />
    <Tabs value={tab} onChange={(_, t) => { setTab(t); if (query) run(() => load(query, 0, t)); }}><Tab value="Pending" label="Pending" /><Tab value="Completed" label="Completed" /></Tabs>
    {query && <Table rows={data.rows} columns={columns} rowCount={data.total} paginationMode="server" paginationModel={{ page, pageSize: 25 }} pageSizeOptions={[25]} onPaginationModelChange={p => run(() => load(query, p.page, tab))} />}
    {detail && <Detail id={detail} view="review" onClose={() => setDetail(null)} onChanged={() => query ? load(query, page, tab) : Promise.resolve()} />}
  </Stack>;
}
export default function SelfWorkloadPage({ page }) {
  return <MenuPageShell title={titles[page]}><Box sx={{ p: { xs: 2, md: 3 }, minWidth: 0, overflowX: 'clip' }}>{page === 'self' ? <MyWorkload /> : page === 'workflow' ? <Workflows /> : <Approvals />}</Box></MenuPageShell>;
}
