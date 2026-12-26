import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Autocomplete, Avatar, Box, Button, Card, CardActionArea, Dialog, IconButton, Link, Snackbar, Stack, Tab, Tabs, TextField, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { Add, ArticleOutlined, Assignment, AutoAwesome, Close, ContentCopy, DeleteOutline, DescriptionOutlined, Download, Edit, InsertDriveFileOutlined, Link as LinkIcon, PersonOutline, WarningAmber } from '@mui/icons-material';
import { DataGrid } from '@mui/x-data-grid';
import ep1 from '../api/ep1';
import global1 from './global1';
import { FieldTheme, inputScope } from './crm2FieldTheme';
import { Empty, Failed, Heading, Loading, Pill, Popup, RefreshButton, SaveActions, SearchBox, Tiles, exportExcel, plural, primary, surface } from './Crm2CampusVisitScreens';
import { ConfirmDelete, problem } from './OnboardingKit';
import ExamFormBuilder, { ACCENT } from './ExamFormBuilder';
import { blank, fromForm, readyMade } from './examFormModel';

const root = '/api/v2/exam-coordinator-dashboard/forms', OK = '#059669', WARN = '#d97706', GREY = '#64748b';
const apiAt = base => async (path, { params, data, signal } = {}) => (await ep1({ url: base + path, method: data ? 'post' : 'get', params, data, signal, headers: { Authorization: 'Bearer ' + global1.token } })).data;
const fields = f => (f.tabs || []).reduce((n, t) => n + (t.fields || []).length, 0);
const day = v => (v ? new Date(v).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '');
const safeUrl = v => (/^https?:\/\//i.test(String(v || '')) ? v : undefined);

const FormCard = memo(function FormCard({ form, onOpen, onCopy, onDelete, onRelink }) {
  const active = form.status !== 'Inactive', color = active ? ACCENT : GREY;
  return <Card sx={{ ...surface, position: 'relative', overflow: 'hidden', transition: 'transform .18s, box-shadow .18s', '&:before': { content: '""', position: 'absolute', inset: '0 0 auto 0', height: 5, background: active ? 'linear-gradient(90deg,#2563eb,#4f46e5,#9333ea)' : '#cbd5e1' }, '&:hover': { transform: 'translateY(-3px)', boxShadow: `0 16px 34px ${alpha(color, 0.18)}` } }}>
    <CardActionArea onClick={() => onOpen(form)} aria-label={`Configure ${form.formname}`} sx={{ p: 2.25, pt: 2.75 }}>
      <Stack direction="row" gap={1.5}><Avatar variant="rounded" sx={{ width: 46, height: 46, borderRadius: '14px', bgcolor: alpha(color, 0.1), color }}><ArticleOutlined /></Avatar><Box sx={{ flex: 1, minWidth: 0 }}><Heading size={16}>{form.formname}</Heading><Typography variant="caption" color="text.secondary">Changed {day(form.updatedAt)}</Typography></Box><Box><Pill color={active ? OK : GREY} label={active ? 'Active' : 'Inactive'} /></Box></Stack>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 1, mt: 2 }}>{[['Sections', (form.tabs || []).length], ['Fields', fields(form)], ['Documents', (form.documents || []).length], ['Submitted', form.submitted || 0]].map(([l, n]) => <Box key={l} sx={{ p: 1, borderRadius: '12px', bgcolor: '#f8fafc', textAlign: 'center' }}><Heading size={18}>{n}</Heading><Typography sx={{ fontSize: '11px !important', color: GREY }}>{l}</Typography></Box>)}</Box>
      <Typography sx={{ mt: 1.75, color, fontWeight: 700, fontSize: '14px !important' }}>Open form builder</Typography>
    </CardActionArea>
    {form.outdated && <Alert severity="warning" sx={{ mx: 2, borderRadius: '12px' }} action={<Button size="small" onClick={() => onRelink(form)}>Update</Button>}>The exam was renamed. Update the form so students can see it.</Alert>}
    <Stack direction="row" justifyContent="flex-end" gap={0.5} sx={{ px: 1.5, py: 1 }}>
      <Button size="small" startIcon={<Edit />} onClick={() => onOpen(form)}>Configure</Button><Button size="small" startIcon={<ContentCopy />} onClick={() => onCopy(form)}>Copy</Button>
      <Tooltip title={form.submissions ? 'Students have used this form. Make it Inactive instead.' : 'Delete'}><span><IconButton size="small" disabled={form.submissions > 0} aria-label={`Delete ${form.formname}`} onClick={() => onDelete(form)}><DeleteOutline fontSize="small" /></IconButton></span></Tooltip>
    </Stack>
  </Card>;
});

function NewForm({ data, source, onClose, onStart }) {
  const all = useMemo(() => [...data.forms, ...data.others], [data]);
  const [name, setName] = useState(source ? `${source.formname} (copy)` : ''), [start, setStart] = useState(source ? 'copy' : 'ready'), [from, setFrom] = useState(source || null), [tried, setTried] = useState(false);
  const clean = name.trim(), error = !clean ? 'Enter the form name' : clean.length > 120 ? 'Keep the form name within 120 characters' : data.forms.some(f => f.formname.trim().toLowerCase() === clean.toLowerCase()) ? 'This exam already has a form with this name' : '';
  const go = () => { setTried(true); if (error || (start === 'copy' && !from)) return; onStart(start === 'copy' ? { ...fromForm(from, true), formname: clean, status: 'Active' } : start === 'ready' ? readyMade(clean) : blank(clean)); };
  return <Popup title="New exam form" note={`For ${data.exam.exam} · ${data.exam.examcode}`} icon={Add} color={ACCENT} onClose={onClose} actions={<SaveActions onClose={onClose} onSave={go} label="Open builder" color={ACCENT} />}>
    <Stack spacing={2.25}>
      <TextField label="Form name" size="small" required autoFocus value={name} error={tried && Boolean(error)} helperText={tried && error} onChange={e => setName(e.target.value)} />
      <Box role="radiogroup" aria-label="Start from" sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3,1fr)' }, gap: 1.25 }}>{[['ready', 'Ready-made', 'Common fields, photo and signature', AutoAwesome], ['blank', 'Blank', 'Start with an empty section', InsertDriveFileOutlined], ['copy', 'Copy a form', 'From this or an earlier exam', ContentCopy]].map(([key, title, note, Icon]) => <Box key={key} component="button" type="button" role="radio" aria-checked={start === key} disabled={key === 'copy' && !all.length} onClick={() => setStart(key)} sx={{ p: 1.75, textAlign: 'left', font: 'inherit', borderRadius: '16px', cursor: 'pointer', bgcolor: start === key ? alpha(ACCENT, 0.06) : '#fff', border: '1.5px solid', borderColor: start === key ? ACCENT : '#e6eaf2', '&:disabled': { opacity: 0.45, cursor: 'not-allowed' } }}><Icon sx={{ color: ACCENT }} /><Heading size={14.5}>{title}</Heading><Typography sx={{ fontSize: '12px !important', color: GREY }}>{note}</Typography></Box>)}</Box>
      {start === 'copy' && <Autocomplete size="small" options={all} value={from} onChange={(_, v) => setFrom(v)} isOptionEqualToValue={(a, b) => a._id === b._id} getOptionLabel={f => f.formname} renderOption={(props, f) => <li {...props} key={f._id}><Box><Typography sx={{ fontWeight: 700 }}>{f.formname}</Typography><Typography variant="caption" color="text.secondary">{f.exam || 'No exam'} · {f.academicyear} · {plural(fields(f), 'field')}</Typography></Box></li>} renderInput={p => <TextField {...p} label="Form to copy" error={tried && !from} helperText={tried && !from ? 'Choose the form to copy' : ''} />} />}
    </Stack></Popup>;
}

function LinkForms({ forms, exam, onClose, onLink }) {
  const [busy, setBusy] = useState(''), [error, setError] = useState('');
  const link = async f => { setBusy(f._id); setError(''); try { await onLink(f); } catch (e) { setError(problem(e).message); } setBusy(''); };
  return <Popup title="Forms without an exam" note="Made before forms were linked to exams" icon={LinkIcon} color={WARN} onClose={onClose} busy={Boolean(busy)}><Stack spacing={1.5}>
    <Typography variant="body2" color="text.secondary">Link a form if it belongs to {exam.exam} ({exam.examcode}). A form can belong to only one exam, so use Copy for the others.</Typography>
    {error && <Alert severity="error">{error}</Alert>}
    {forms.length ? forms.map(f => <Stack key={f._id} direction="row" alignItems="center" gap={1.5} sx={{ p: 1.5, borderRadius: '16px', border: '1px solid #e6eaf2' }}><Box sx={{ flex: 1, minWidth: 0 }}><Heading size={15}>{f.formname}</Heading><Typography variant="caption" color="text.secondary">{plural(fields(f), 'field')} · {plural((f.documents || []).length, 'document')} · {plural(f.submissions, 'submission')} · {f.status}</Typography></Box><Button variant="contained" disabled={Boolean(busy)} startIcon={<LinkIcon />} onClick={() => link(f)} sx={primary(WARN)}>{busy === f._id ? 'Linking…' : 'Link'}</Button></Stack>) : <Typography>All forms are linked.</Typography>}
  </Stack></Popup>;
}

function SubmissionPopup({ row, labels, onClose }) {
  const answers = Object.entries(row.data || {}).filter(([, v]) => v !== '' && v != null);
  const Block = ({ title, children }) => <Box sx={{ ...surface, p: 2 }}><Heading size={15} sx={{ mb: 1.25 }}>{title}</Heading>{children}</Box>;
  const Pairs = ({ items }) => <Box component="dl" sx={{ m: 0, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.5 }}>{items.map(([l, v]) => <Box key={l}><Typography component="dt" variant="caption" color="text.secondary">{l}</Typography><Typography component="dd" sx={{ m: 0, fontWeight: 700, overflowWrap: 'anywhere' }}>{typeof v === 'object' ? JSON.stringify(v) : String(v || 'Not given')}</Typography></Box>)}</Box>;
  return <Popup title={row.student} note={`${row.regno} · ${row.formname}`} icon={PersonOutline} color={ACCENT} maxWidth="md" onClose={onClose}><Stack spacing={2}>
    <Block title="Submission"><Pairs items={[['Status', row.status], ['Submitted on', day(row.createdAt)], ['Semester', row.semester], ['Section', row.section], ['Email', row.email], ['Phone', row.phone], ['Course fees', `₹${row.basefee || 0}`], ['Fine', `₹${row.fineamount || 0}`], ['Total fee', `₹${row.totalfee || 0}`], ['Check result', row.validationstatus]]} /></Block>
    <Block title="Answers">{answers.length ? <Pairs items={answers.map(([k, v]) => [labels[k] || k, v])} /> : <Typography color="text.secondary">No answers were given.</Typography>}</Block>
    <Block title={plural((row.courses || []).length, 'course')}><Stack spacing={0.75}>{(row.courses || []).map((c, i) => <Typography key={`${c.coursecode}-${i}`}><b>{c.coursecode}</b> · {c.course} · ₹{c.fee || 0}</Typography>)}</Stack></Block>
    {(row.documents || []).length > 0 && <Block title="Documents"><Stack spacing={0.75}>{row.documents.map((d, i) => <Stack key={i} direction="row" gap={1} alignItems="center"><DescriptionOutlined sx={{ color: '#0d9488' }} />{safeUrl(d.url) ? <Link href={safeUrl(d.url)} target="_blank" rel="noreferrer">{d.documenttype}</Link> : d.documenttype}</Stack>)}</Stack></Block>}
  </Stack></Popup>;
}

const columns = [{ field: 'student', headerName: 'Student', flex: 1, minWidth: 180 }, { field: 'regno', headerName: 'Reg no', width: 140 }, { field: 'formname', headerName: 'Form', flex: 1, minWidth: 160 }, { field: 'semester', headerName: 'Semester', width: 95 }, { field: 'count', headerName: 'Courses', width: 90, type: 'number' }, { field: 'totalfee', headerName: 'Fee (₹)', width: 105, type: 'number' }, { field: 'status', headerName: 'Status', width: 120, renderCell: p => <Pill color={p.value === 'Submitted' ? OK : WARN} label={p.value} /> }, { field: 'date', headerName: 'Date', width: 125 }];
function Submissions({ api, scope, revision }) {
  const [state, setState] = useState({ rows: null, labels: {}, error: '' }), [filter, setFilter] = useState('all'), [query, setQuery] = useState(''), [open, setOpen] = useState(null), [again, setAgain] = useState(0);
  useEffect(() => { const c = new AbortController(); setState(s => ({ ...s, error: '' })); api('/submissions', { params: scope, signal: c.signal }).then(r => { if (!c.signal.aborted) setState({ rows: r.rows.map(x => ({ ...x, count: (x.courses || []).length, date: day(x.createdAt) })), labels: r.labels, error: '' }); }).catch(e => { if (!c.signal.aborted) setState(s => ({ ...s, error: problem(e).message })); }); return () => c.abort(); }, [api, scope, revision, again]);
  const rows = useMemo(() => (state.rows || []).filter(r => (filter === 'all' || r.status === filter) && (!query || [r.student, r.regno, r.formname, r.email].some(v => String(v || '').toLowerCase().includes(query)))), [state.rows, filter, query]);
  if (state.error) return <Failed error={state.error} retry={() => setAgain(v => v + 1)} />;
  if (!state.rows) return <Loading />;
  if (!state.rows.length) return <Empty icon={Assignment} color={ACCENT} title="No student has filled the form yet" text="Submissions appear here as students submit their exam form." />;
  const n = s => state.rows.filter(r => r.status === s).length;
  const download = () => exportExcel('Exam form submissions', rows.map(r => ({ Student: r.student, 'Reg no': r.regno, Form: r.formname, Semester: r.semester, Courses: (r.courses || []).map(c => c.coursecode).join(', '), 'Total fee': r.totalfee, Status: r.status, Date: r.date, ...Object.fromEntries(Object.entries(r.data || {}).map(([k, v]) => [state.labels[r.formid]?.[k] || k, typeof v === 'object' ? JSON.stringify(v) : v])) })));
  return <Stack spacing={2}><Tiles value={filter} onChange={setFilter} items={[['all', 'All', state.rows.length, ACCENT], ['Submitted', 'Submitted', n('Submitted'), OK], ['Draft', 'Drafts', n('Draft'), WARN]]} />
    <Stack direction="row" flexWrap="wrap" gap={1.5} justifyContent="space-between"><SearchBox label="Search student, reg no or form" onSearch={setQuery} /><Button startIcon={<Download />} disabled={!rows.length} onClick={download}>Excel</Button></Stack>
    <Box sx={{ ...surface, height: 460, overflow: 'hidden' }}><DataGrid rows={rows} columns={columns} getRowId={r => r._id} onRowClick={p => setOpen(p.row)} disableRowSelectionOnClick pageSizeOptions={[25, 50, 100]} initialState={{ pagination: { paginationModel: { pageSize: 25 } } }} sx={{ border: 0, '& .MuiDataGrid-row': { cursor: 'pointer' }, '& .MuiDataGrid-columnHeaders': { bgcolor: '#f8fafc' } }} /></Box>
    {open && <SubmissionPopup row={open} labels={state.labels[open.formid] || {}} onClose={() => setOpen(null)} />}
  </Stack>;
}

// base and target: another dashboard's address and its own way to name the exam. target must keep its identity between renders.
export default function ExamFormsPopup({ assignmentid, examcode, base = root, target, onClose, onChanged }) {
  const api = useMemo(() => apiAt(base), [base]), scope = useMemo(() => target || { assignmentid, examcode }, [target, assignmentid, examcode]);
  const [data, setData] = useState(null), [error, setError] = useState(''), [revision, setRevision] = useState(0), [tab, setTab] = useState('forms'), [query, setQuery] = useState(''), [filter, setFilter] = useState('all'), [popup, setPopup] = useState(null), [builder, setBuilder] = useState(null), [dirty, setDirty] = useState(false), [toast, setToast] = useState('');
  useEffect(() => { const c = new AbortController(); setError(''); api('', { params: scope, signal: c.signal }).then(r => { if (!c.signal.aborted) setData(r); }).catch(e => { if (!c.signal.aborted) setError(problem(e).message); }); return () => c.abort(); }, [api, scope, revision]);
  const refresh = useCallback(text => { if (text) setToast(text); setRevision(v => v + 1); onChanged?.(); }, [onChanged]);
  const openForm = useCallback(f => { setDirty(false); setBuilder({ id: f._id, updatedAt: f.updatedAt, used: f.submissions > 0, initial: fromForm(f) }); }, []);
  const copy = useCallback(f => setPopup({ kind: 'new', source: f }), []), remove = useCallback(f => setPopup({ kind: 'delete', form: f }), []);
  const link = useCallback(async f => { const r = await api('/link', { data: { ...scope, id: f._id } }); refresh(r.message); }, [api, scope, refresh]);
  const relink = useCallback(f => link(f).catch(e => setError(problem(e).message)), [link]);
  const leave = next => { if (dirty) setPopup({ kind: 'leave', next }); else next(); };
  const close = () => leave(onClose), back = () => leave(() => { setBuilder(null); setDirty(false); });
  const save = async form => { const r = await api('', { data: { ...scope, form, ...(builder.id ? { id: builder.id, updatedAt: builder.updatedAt } : {}) } }); setBuilder(null); setDirty(false); refresh(r.message); };
  const forms = data?.forms || [], active = forms.filter(f => f.status !== 'Inactive'), linkable = (data?.others || []).filter(f => f.linkable);
  const shown = forms.filter(f => (filter === 'all' || (filter === 'active') === (f.status !== 'Inactive')) && (!query || f.formname.toLowerCase().includes(query)));
  return <Dialog open fullWidth maxWidth="xl" onClose={close} PaperProps={{ sx: { borderRadius: { xs: '16px', md: '26px' }, height: '94vh', overflow: 'hidden', bgcolor: '#f4f6fb' } }}>
    <Box sx={{ position: 'relative', overflow: 'hidden', px: { xs: 2, md: 3.5 }, py: builder ? 1.75 : 2.75, color: '#fff', background: 'linear-gradient(120deg,#2563eb,#4f46e5 50%,#9333ea)', '&:after': { content: '""', position: 'absolute', right: -60, top: -90, width: 260, height: 260, borderRadius: '50%', bgcolor: 'rgba(255,255,255,.08)' } }}>
      <Stack direction="row" alignItems="center" gap={2} sx={{ position: 'relative', zIndex: 1 }}>
        <Avatar variant="rounded" sx={{ width: builder ? 42 : 54, height: builder ? 42 : 54, borderRadius: '16px', bgcolor: 'rgba(255,255,255,.18)' }}><Assignment /></Avatar>
        <Box sx={{ flex: 1, minWidth: 0 }}><Heading size={builder ? 18 : 23} sx={{ color: '#fff' }}>{builder ? 'Exam form builder' : 'Exam forms'}</Heading><Typography sx={{ opacity: 0.92, fontSize: '14px !important' }}>{data ? `${[data.exam.exam, data.exam.examcode].filter(Boolean).join(' · ')} · ${data.assignment.program} (${data.assignment.programcode}) · ${data.assignment.academicyear}` : examcode}</Typography></Box>
        {data && !builder && <Button startIcon={<Add />} onClick={() => setPopup({ kind: 'new' })} sx={{ bgcolor: '#fff', color: ACCENT, borderRadius: '14px', px: 2.25, py: 1, fontWeight: 700, whiteSpace: 'nowrap', '&:hover': { bgcolor: '#eef2ff' } }}>New form</Button>}
        <IconButton aria-label="Close exam forms" onClick={close} sx={{ color: '#fff' }}><Close /></IconButton>
      </Stack>
    </Box>
    {builder && data ? <ExamFormBuilder key={builder.id || 'new'} initial={builder.initial} isNew={!builder.id} used={Boolean(builder.used)} exam={data.exam} onBack={back} onSave={save} onDirty={setDirty} />
      : <FieldTheme><Box sx={{ ...inputScope, flex: 1, overflow: 'auto', px: { xs: 2, md: 3.5 }, py: 2 }}><Stack spacing={2}>
        <Failed error={error} retry={() => setRevision(v => v + 1)} />{!data && !error && <Loading />}
        {data && <><Stack direction="row" alignItems="center" justifyContent="space-between"><Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ '& .MuiTab-root': { textTransform: 'none', fontWeight: 700 } }}><Tab value="forms" label={`Forms (${forms.length})`} /><Tab value="submissions" label={`Submissions (${forms.reduce((n, f) => n + f.submissions, 0)})`} /></Tabs><RefreshButton onClick={() => setRevision(v => v + 1)} /></Stack>
          {tab === 'submissions' ? <Submissions api={api} scope={scope} revision={revision} /> : <>
            {linkable.length > 0 && <Alert severity="warning" icon={<WarningAmber />} sx={{ borderRadius: '16px' }} action={<Button onClick={() => setPopup({ kind: 'link' })}>View and link</Button>}>{plural(linkable.length, 'form')} of this program {linkable.length === 1 ? 'serves' : 'serve'} every exam that has no form of its own. Link one here only if it should be used for this exam alone.</Alert>}
            {active.length > 1 && <Alert severity="info" sx={{ borderRadius: '16px' }}>{active.length} forms are active, so students must choose one. Make the others Inactive to show a single form.</Alert>}
            {forms.length > 0 && <><Tiles value={filter} onChange={setFilter} items={[['all', 'Forms of this exam', forms.length, ACCENT], ['active', 'Active', active.length, OK], ['inactive', 'Inactive', forms.length - active.length, GREY]]} /><Box sx={{ display: 'flex' }}><SearchBox label="Search forms" onSearch={setQuery} /></Box></>}
            {!forms.length ? <Empty icon={ArticleOutlined} color={ACCENT} title={linkable.length ? 'This exam uses the form of the program' : 'No form for this exam yet'} text={linkable.length ? 'Use View and link to give that form to this exam, or create a separate one.' : 'Create one, and students will see it in Programwise form 2b and 2c when they choose this exam.'} action={<Button variant="contained" startIcon={<Add />} onClick={() => setPopup({ kind: 'new' })} sx={primary(ACCENT)}>Create the first form</Button>} />
              : shown.length ? <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(auto-fill,minmax(340px,1fr))' }, gap: 2 }}>{shown.map(f => <FormCard key={f._id} form={f} onOpen={openForm} onCopy={copy} onDelete={remove} onRelink={relink} />)}</Box> : <Typography color="text.secondary">No form matches.</Typography>}
          </>}</>}
      </Stack></Box></FieldTheme>}
    {popup?.kind === 'new' && <NewForm data={data} source={popup.source} onClose={() => setPopup(null)} onStart={initial => { setPopup(null); setBuilder({ initial }); setDirty(true); }} />}
    {popup?.kind === 'link' && <LinkForms forms={linkable} exam={data.exam} onClose={() => setPopup(null)} onLink={link} />}
    {popup?.kind === 'delete' && <ConfirmDelete title={`Delete ${popup.form.formname}?`} text="No student has used this form. It will be removed." onClose={() => setPopup(null)} action={() => api('/delete', { data: { ...scope, id: popup.form._id } })} onDone={text => { setPopup(null); refresh(text); }} />}
    {popup?.kind === 'leave' && <Popup title="Leave without saving?" note="Your changes to this form are not saved" icon={WarningAmber} color={WARN} onClose={() => setPopup(null)} actions={<><Button onClick={() => setPopup(null)}>Keep editing</Button><Button variant="contained" sx={primary(WARN)} onClick={() => { const { next } = popup; setPopup(null); setDirty(false); next(); }}>Leave</Button></>}><Typography>Changes since the last save will be lost.</Typography></Popup>}
    <Snackbar open={Boolean(toast)} autoHideDuration={4500} onClose={() => setToast('')} message={toast} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }} />
  </Dialog>;
}
