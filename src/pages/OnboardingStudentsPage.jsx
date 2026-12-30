// Menu Students > Student upload (/onboarding/students): Student data upload format 1 with a new design. Same Excel format,
// photos inside the sheet included; the server uses the same import rules.
import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Autocomplete, Avatar, Box, Button, Checkbox, IconButton, MenuItem, Pagination, Stack, TextField, ToggleButton, ToggleButtonGroup, Tooltip, Typography } from '@mui/material';
import { AddAPhotoOutlined, CloudUploadOutlined, DeleteOutline, DownloadOutlined, EditOutlined, GridViewOutlined, NoPhotographyOutlined, PersonAddAlt1Outlined, SchoolOutlined, TableRowsOutlined } from '@mui/icons-material';
import ep1 from '../api/ep1';
import global1 from './global1';
import { Empty, Failed, Heading, Loading, Pill, Popup, RefreshButton, SaveActions, SearchBox, Tiles, Toast, Toolbar, exportExcel, plural, primary, surface, useLoad } from './Crm2CampusVisitScreens';
import { API, BulkUpload, ConfirmDelete, Groups, HeroButton, MasterFrame, Page, SimpleTable, fetchData, post, problem, useDebounced, useSelection } from './OnboardingKit';
import { AddQuota, QuotaSelect } from './StudentBulkUpload';
import templates from './onboardingTemplates.json';

const COLOR = '#0f766e', INDIGO = '#4f46e5', AMBER = '#d97706';
const T = templates.students, LABEL = { name: 'Name as per qualifying marksheet', regno: 'Regno', feecategory: 'Fees category', gender: 'Gender', category: 'Category', dob: 'Birth date', permanentaddress: 'Permanent address', presentaddress: 'Present address', contact: 'Contact number', photo: 'Photo link', abcid: 'ABC ID', aadhar: 'Aadhaar', quota: 'Quota' };
const addQuota = name => post('/students/quotas', { name });
const COLUMNS = Object.entries(LABEL), blank = v => !String(v ?? '').trim() || /^na$/i.test(String(v).trim()), today = () => new Date().toISOString().slice(0, 10);
// Older records hold DD/MM/YYYY or a timestamp; the date field needs YYYY-MM-DD.
export function dateField(v) { const s = String(v || '').trim(), iso = s.match(/^\d{4}-\d{2}-\d{2}/), m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/); return iso ? iso[0] : m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : s; }
export function studentErrors(v, adding) {
  const e = {}, digits = k => String(v[k] || '').replace(/[\s-]/g, '');
  if (!String(v.name || '').trim()) e.name = 'Enter the name'; if (!String(v.regno || '').trim()) e.regno = 'Enter the Regno';
  if (blank(v.contact)) { if (adding) e.contact = 'Enter the contact number'; } else if (!/^\+?\d{10,15}$/.test(digits('contact'))) e.contact = 'Enter at least 10 digits';
  for (const k of ['aadhar', 'abcid']) if (!blank(v[k]) && !/^\d{12}$/.test(digits(k))) e[k] = 'Enter 12 digits';
  if (/^\d{4}-/.test(v.dob || '') && v.dob >= today()) e.dob = 'Birth date must be in the past';
  if (!blank(v.photo) && !/^https?:\/\//i.test(v.photo)) e.photo = 'The link must start with http';
  return e;
}
export function contextErrors(c) { const e = {}; if (!c.academicyear) e.academicyear = 'Choose the academic year'; if (!c.programcode) e.program = 'Choose the program'; if (!c.semester) e.semester = 'Choose the semester'; if (!String(c.section || '').trim()) e.section = 'Enter the section'; if (String(c.password || '').trim().length < 8) e.password = 'Use at least 8 characters'; return e; }
const NEW = { academicyear: '', program: '', programcode: '', regulation: '', semester: '', section: 'A', password: '' };
const payload = c => ({ context: { academicyear: c.academicyear, program: c.program, programcode: c.programcode, regulation: c.regulation, semester: c.semester, section: c.section.trim() }, defaultPassword: c.password.trim() });

function ContextFields({ setup, value, onChange, tried, onMaster }) {
  const errors = contextErrors(value), err = k => tried && errors[k], set = patch => onChange({ ...value, ...patch }), years = useMemo(() => [...new Set(setup.programs.map(p => p.year).filter(Boolean))].sort().reverse(), [setup]);
  const programs = setup.programs.filter(p => p.year === value.academicyear), domain = setup.institutionname.toLowerCase().replace(/[^a-z0-9.-]/g, '').replace(/^[.-]+|[.-]+$/g, '');
  const list = (key, label, options, required) => <Autocomplete options={options} value={value[key] || null} onChange={(_, v) => set({ [key]: v || '' })} renderInput={p => <TextField {...p} size="small" label={`${label}${required ? ' *' : ''}`} error={!!err(key)} helperText={err(key)} />} />;
  return <Box sx={{ p: 2, borderRadius: '18px', border: '1px solid #e6eaf2' }}><Stack direction="row" alignItems="center" flexWrap="wrap" sx={{ mb: 1.5 }}><Heading size={15} sx={{ flex: 1 }}>Class of the new students</Heading>{[['Programs', '/programmanagement'], ['Regulations', '/regulationmaster'], ['Semesters', '/semester-master']].map(([title, path]) => <Button key={path} size="small" onClick={() => onMaster({ title, path })}>Add {title.toLowerCase()}</Button>)}</Stack>
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(3, 1fr)' }, gap: 1.75 }}>
      <Autocomplete options={years} value={value.academicyear || null} onChange={(_, v) => set({ academicyear: v || '', program: '', programcode: '' })} renderInput={p => <TextField {...p} size="small" label="Academic year *" error={!!err('academicyear')} helperText={err('academicyear')} />} />
      <Autocomplete options={programs} disabled={!value.academicyear} value={programs.find(p => p.programcode === value.programcode) || null} getOptionLabel={p => `${p.program} (${p.programcode})`} isOptionEqualToValue={(a, b) => a.programcode === b.programcode} renderOption={(p, o) => <li {...p} key={o.programcode + o.program}>{o.program} ({o.programcode})</li>} onChange={(_, p) => set({ program: p?.program || '', programcode: p?.programcode || '' })} renderInput={p => <TextField {...p} size="small" label="Program *" error={!!err('program')} helperText={err('program') || (!value.academicyear ? 'Choose the year first' : '')} />} />
      <TextField size="small" label="Program code" value={value.programcode} InputProps={{ readOnly: true }} />
      {list('regulation', 'Regulation', setup.regulations)}{list('semester', 'Semester', setup.semesters, true)}
      <Autocomplete freeSolo options={setup.sections} inputValue={value.section} onInputChange={(_, v) => set({ section: v })} renderInput={p => <TextField {...p} size="small" label="Section *" error={!!err('section')} helperText={err('section')} />} />
      <TextField size="small" type="password" autoComplete="new-password" label="Initial password *" value={value.password} onChange={e => set({ password: e.target.value })} error={!!err('password')} helperText={err('password') || 'For new students only'} />
    </Box>
    <Alert severity={domain ? 'info' : 'warning'} sx={{ mt: 1.75, borderRadius: '14px' }}>{domain ? `New students log in with regno@${domain}. Students who already have an account keep their email and password.` : 'Add the institution name in Institution details first. It is needed for the login email.'}</Alert></Box>;
}
export function StudentEditor({ record, setup, onMaster, onQuotas, onClose, onSaved }) {
  const adding = !record._id, [v, setV] = useState(Object.fromEntries(COLUMNS.map(([k]) => [k, k === 'dob' ? dateField(record[k]) : k === 'quota' && blank(record[k]) ? '' : record[k] || '']))), [context, setContext] = useState(NEW), [photo, setPhoto] = useState(null), [quotas, setQuotas] = useState(setup.quotas || []), [tried, setTried] = useState(false), [server, setServer] = useState({}), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const errors = { ...studentErrors(v, adding), ...server }, set = (k, x) => { setV(o => ({ ...o, [k]: x })); setServer(s => { const { [k]: _, ...rest } = s; return rest; }); };
  const choose = e => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; if (!['image/jpeg', 'image/png'].includes(f.type) || f.size > 8 * 1024 * 1024) return setError('Choose a JPG or PNG photo up to 8 MB'); const r = new FileReader(); r.onload = () => { setPhoto(String(r.result)); setError(''); }; r.onerror = () => setError('Could not read the photo'); r.readAsDataURL(f); };
  const save = async () => {
    setTried(true); setError(''); if (Object.keys(errors).length || (adding && Object.keys(contextErrors(context)).length)) return; setBusy(true);
    try { const d = await post('/students/save', { ...v, ...(photo ? { embeddedPhoto: { base64: photo.split(',')[1] } } : {}), ...(adding ? { ...payload(context), createOnly: true } : { id: record._id }) }); onSaved(adding ? `${v.name} added. Login: ${d.email}` : `${v.name} updated`); }
    catch (e) { const p = problem(e); if (p.errors) setServer(p.errors); setError(p.message); setBusy(false); }
  };
  const field = (k, props) => <TextField size="small" fullWidth label={`${LABEL[k]}${k === 'name' || k === 'regno' || (k === 'contact' && adding) ? ' *' : ''}`} value={v[k]} onChange={e => set(k, e.target.value)} error={tried && !!errors[k]} helperText={tried && errors[k]} {...props} />;
  return <Popup title={adding ? 'Add student' : 'Edit student'} note={adding ? 'Creates a student login' : `${record.program || ''} ${record.semester ? `· Semester ${record.semester}` : ''}`} icon={SchoolOutlined} color={COLOR} busy={busy} onClose={onClose} maxWidth="md" actions={<SaveActions busy={busy} onClose={onClose} onSave={save} label="Save student" color={COLOR} />}>
    <Stack spacing={2}>{error && <Alert severity="error">{error}</Alert>}{adding && <ContextFields setup={setup} value={context} onChange={setContext} tried={tried} onMaster={onMaster} />}
      <Stack direction={{ xs: 'column', sm: 'row' }} gap={2.5}><Stack alignItems="center" gap={1}><Avatar variant="rounded" src={photo || (blank(v.photo) ? undefined : v.photo)} sx={{ width: 120, height: 140, borderRadius: '18px', bgcolor: '#e6f4f1', color: COLOR }}><SchoolOutlined sx={{ fontSize: 48 }} /></Avatar><Button size="small" component="label" startIcon={<AddAPhotoOutlined />}>{photo ? 'Change' : 'Photo'}<input hidden type="file" aria-label="Student photo" accept="image/jpeg,image/png" onChange={choose} /></Button></Stack>
        <Box sx={{ flex: 1, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.75 }}>{field('name')}{field('regno')}
          <TextField select size="small" label="Gender" value={v.gender} onChange={e => set('gender', e.target.value)}>{[...new Set(['', 'Male', 'Female', 'Other', v.gender])].map(g => <MenuItem key={g} value={g}>{g || 'Not given'}</MenuItem>)}</TextField>
          {field('dob', { type: 'date', InputLabelProps: { shrink: true }, inputProps: { max: today() } })}{field('contact')}{field('category')}{field('feecategory')}
          <QuotaSelect size="small" value={v.quota} list={quotas} add={addQuota} onChange={x => set('quota', x)} onList={list => { setQuotas(list); onQuotas?.(); }} error={tried && errors.quota} helperText={(tried && errors.quota) || (!adding && v.quota !== (blank(record.quota) ? '' : record.quota) ? 'Fees already in the ledger do not change' : '')} />{field('abcid')}{field('aadhar')}{field('photo')}
          <Box sx={{ gridColumn: '1 / -1' }}>{field('permanentaddress', { multiline: true, minRows: 2 })}</Box><Box sx={{ gridColumn: '1 / -1' }}>{field('presentaddress', { multiline: true, minRows: 2 })}<Button size="small" onClick={() => set('presentaddress', v.permanentaddress)}>Same as permanent address</Button></Box></Box></Stack>
    </Stack></Popup>;
}
// Made on the server, so the Quota dropdown holds the quota list of today.
export async function studentTemplate() {
  const { file } = await post('/students/template', { headers: Object.keys(T.headers), samples: T.samples.map(s => Object.fromEntries(Object.entries(T.headers).map(([h, k]) => [h, s[k]]))) });
  const a = document.createElement('a'), url = URL.createObjectURL(new Blob([Uint8Array.from(atob(file), c => c.charCodeAt(0))], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  a.href = url; a.download = 'student_upload_template.xlsx'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 5000);
}
// Quota names of the file that are not in the quota list, one entry each.
export const newQuotas = (rows, list) => { const have = new Set(list.map(q => q.toLowerCase())), out = new Map(); for (const r of rows) if (!blank(r.quota)) { const q = String(r.quota).trim(); if (!have.has(q.toLowerCase()) && !out.has(q.toLowerCase())) out.set(q.toLowerCase(), q); } return [...out.values()]; };
export function StudentUpload({ setup, onMaster, onQuotas, onClose, onDone }) {
  const [context, setContext] = useState(NEW), [existing, setExisting] = useState('skip'), [need, setNeed] = useState([]), [adding, setAdding] = useState(''), [note, setNote] = useState(''), [failed, setFailed] = useState(''), [round, setRound] = useState(0), missing = Object.values(contextErrors(context));
  const check = async file => {
    if (!/\.xlsx$/i.test(file.name)) throw Error('Choose an Excel .xlsx file'); if (file.size > 25 * 1024 * 1024) throw Error('The file is larger than 25 MB');
    const form = new FormData(); form.append('file', file);
    const { rows, warnings } = (await ep1.post(`${API}/students/preview`, form, { headers: { Authorization: `Bearer ${global1.token}` } })).data, known = await post('/students/existing', { regnos: rows.map(r => r.regno) }), have = new Set(known.regnos), fresh = newQuotas(rows, known.quotas || []), unknown = new Set(fresh.map(q => q.toLowerCase()));
    setNeed(fresh); setNote('');
    return { warnings, rows: rows.map(r => { const e = r.error || (/^sample/i.test(r.regno) ? 'This is the sample row. Enter the real Regno' : [...Object.values(studentErrors({ ...r, photo: r.photo }, !have.has(r.regno))), ...(unknown.has(String(r.quota || '').trim().toLowerCase()) ? [`Quota ${r.quota} is not in the list`] : [])].join('. ')); return { ...r, error: e, exists: have.has(r.regno), warning: !e && have.has(r.regno) ? 'Already registered' : '', hasphoto: r.embeddedPhoto || r.photo ? 'Yes' : 'No' }; }) };
  };
  const send = async (rows, progress) => {
    const out = [];
    for (const r of rows) {
      const { error, warning, exists, hasphoto, ...row } = r, line = { rowNumber: r.rowNumber, name: r.name, regno: r.regno };
      if (exists && existing === 'skip') out.push({ ...line, status: 'Skipped', error: 'Already registered' });
      else try { const d = await post('/students/save', { ...row, ...payload(context), createOnly: !exists }); out.push({ ...line, email: d.email, status: d.action === 'Updated' ? 'Updated' : 'Saved' }); } catch (e) { out.push({ ...line, status: 'Failed', error: problem(e).message }); }
      progress(Math.round((out.length / rows.length) * 100));
    }
    return out;
  };
  const template = async () => { setFailed(''); try { await studentTemplate(); } catch (e) { setFailed(problem(e).message); } };
  return <><BulkUpload key={round} title="Upload students" note="Student data upload format 1. Photos placed in the photo column are uploaded too." color={COLOR} accept=".xlsx" columns={[...COLUMNS.filter(([k]) => k !== 'photo'), ['hasphoto', 'Photo']]} resultColumns={[['regno', 'Regno'], ['name', 'Name'], ['email', 'Login email']]} blocked={missing.length ? `To upload: ${missing.join('. ')}.` : ''} onTemplate={template} check={check} send={send} onClose={onClose} onDone={onDone}
    settings={<>{failed && <Alert severity="error">{failed}</Alert>}{note && <Alert severity="success">{note}</Alert>}{need.length > 0 && <Alert severity="warning" sx={{ borderRadius: '14px' }}>These quotas are not in your list. Add them, or correct the file.<Stack direction="row" gap={1} flexWrap="wrap" sx={{ mt: 1 }}>{need.map(q => <Button key={q} size="small" variant="outlined" onClick={() => setAdding(q)}>Add {q}</Button>)}</Stack></Alert>}<ContextFields setup={setup} value={context} onChange={setContext} onMaster={onMaster} /><Stack direction="row" alignItems="center" gap={1.5} flexWrap="wrap"><Typography variant="body2" sx={{ fontWeight: 700 }}>If the Regno already exists</Typography><ToggleButtonGroup exclusive size="small" value={existing} onChange={(_, x) => x && setExisting(x)}><ToggleButton value="skip">Skip the row</ToggleButton><ToggleButton value="update">Update the student</ToggleButton></ToggleButtonGroup>{existing === 'update' && <Typography variant="caption" color="text.secondary">Their details, program, semester and section are replaced. An empty Quota keeps the present one.</Typography>}</Stack></>} />
    {adding && <AddQuota start={adding} add={addQuota} onClose={() => setAdding('')} onAdded={name => { setAdding(''); setNeed(n => n.filter(q => q !== adding)); setNote(`${name} added. Choose the file again to check it.`); setRound(r => r + 1); onQuotas?.(); }} />}</>;
}
const StudentCard = memo(function StudentCard({ row, checked, onToggle, onEdit, onDelete }) {
  return <Box sx={{ ...surface, p: 2.25, borderColor: checked ? COLOR : '#e6eaf2', transition: 'all .15s', '&:hover': { transform: 'translateY(-3px)', boxShadow: '0 16px 34px rgba(15,23,42,.1)' } }}><Stack direction="row" gap={1.75}>
    <Avatar variant="rounded" src={blank(row.photo) ? undefined : row.photo} alt="" sx={{ width: 68, height: 80, borderRadius: '16px', fontWeight: 800, fontSize: 22, background: 'linear-gradient(135deg, #0f766e, #4f46e5)' }}>{String(row.name || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase()}</Avatar>
    <Box sx={{ flex: 1, minWidth: 0 }}><Stack direction="row"><Box sx={{ flex: 1, minWidth: 0 }}><Heading size={16}>{row.name}</Heading><Typography variant="body2" sx={{ color: COLOR, fontWeight: 700 }}>{row.regno}</Typography></Box><Checkbox size="small" checked={checked} inputProps={{ 'aria-label': `Select ${row.name}` }} onChange={() => onToggle(row._id)} sx={{ p: 0.25, alignSelf: 'flex-start' }} /></Stack>
      <Typography variant="body2" color="text.secondary">{[row.program, row.academicyear].filter(x => !blank(x)).join(' · ')}</Typography></Box></Stack>
    <Stack direction="row" gap={0.75} flexWrap="wrap" sx={{ mt: 1.5 }}>{!blank(row.semester) && <Pill color={INDIGO} label={`Semester ${row.semester}`} />}{!blank(row.section) && <Pill color={COLOR} label={`Section ${row.section}`} />}{!blank(row.quota) && <Pill color="#db2777" label={row.quota} />}{blank(row.photo) && <Pill color={AMBER} icon={<NoPhotographyOutlined />} label="No photo" />}</Stack>
    <Stack direction="row" alignItems="center" sx={{ mt: 1.25 }}><Typography variant="body2" sx={{ flex: 1 }}>{blank(row.contact) ? '' : row.contact}</Typography><Button size="small" startIcon={<EditOutlined />} aria-label={`Edit ${row.name}`} onClick={() => onEdit(row)}>Edit</Button><Tooltip title="Delete"><IconButton size="small" color="error" aria-label={`Delete ${row.name}`} onClick={() => onDelete([row])}><DeleteOutline fontSize="small" /></IconButton></Tooltip></Stack></Box>;
});
const Results = memo(function Results({ rows, view, ids, onToggle, onEdit, onDelete }) {
  if (view === 'list') return <Box sx={{ ...surface, p: 1 }}><SimpleTable height={620} head={['', 'Regno', 'Name', 'Program', 'Year', 'Semester', 'Section', 'Contact', 'Category', 'Quota', '']} rows={rows.map(r => ({ key: r._id, cells: [<Checkbox size="small" checked={ids.includes(r._id)} inputProps={{ 'aria-label': `Select ${r.name}` }} onChange={() => onToggle(r._id)} sx={{ p: 0 }} />, <b>{r.regno}</b>, r.name, r.program, r.academicyear, r.semester, r.section, r.contact, r.category, r.quota, <><IconButton size="small" aria-label={`Edit ${r.name}`} onClick={() => onEdit(r)}><EditOutlined fontSize="small" /></IconButton><IconButton size="small" color="error" aria-label={`Delete ${r.name}`} onClick={() => onDelete([r])}><DeleteOutline fontSize="small" /></IconButton></>] }))} /></Box>;
  return <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: 2 }}>{rows.map(r => <StudentCard key={r._id} row={r} checked={ids.includes(r._id)} onToggle={onToggle} onEdit={onEdit} onDelete={onDelete} />)}</Box>;
});
export default function OnboardingStudentsPage() {
  const [year, setYear] = useState(null), [program, setProgram] = useState(''), [field, setField] = useState('name'), [search, setSearch] = useState(''), [page, setPage] = useState(0), [revision, setRevision] = useState(0), [view, setView] = useState('cards');
  const [editing, setEditing] = useState(null), [uploading, setUploading] = useState(false), [deleting, setDeleting] = useState(null), [master, setMaster] = useState(null), [toast, setToast] = useState(''), select = useSelection(), { clear } = select;
  const text = useDebounced(search), filters = JSON.stringify([year && { field: 'academicyear', value: year }, program && { field: 'programcode', value: program }, text && { field, value: text }].filter(Boolean));
  useEffect(() => { setPage(0); clear(); }, [filters, clear]);
  const setup = useLoad(`${API}/students/setup`, {}, revision), { data, error, loading } = useLoad(`${API}/students`, { filters, page, limit: 24 }, revision);
  const reload = useCallback(() => { setRevision(r => r + 1); clear(); }, [clear]), saved = message => { setToast(message); setEditing(null); setDeleting(null); reload(); };
  const groups = useMemo(() => setup.data?.groups || [], [setup.data]), sum = (list, k) => list.reduce((a, g) => a + g[k], 0), years = [...new Set(groups.map(g => g.academicyear).filter(y => !blank(y)))].slice(0, 3), inYear = year ? groups.filter(g => g.academicyear === year) : groups;
  const programs = useMemo(() => { const m = new Map(); for (const g of inYear) if (!blank(g.programcode)) { const o = m.get(g.programcode) || { key: g.programcode, name: g.program || g.programcode, note: g.programcode, n: 0 }; o.n += g.n; m.set(g.programcode, o); } return [...m.values()].sort((a, b) => b.n - a.n); }, [groups, year]); // eslint-disable-line react-hooks/exhaustive-deps
  const exportAll = async () => { try { const out = []; for (let p = 0; ; p++) { const d = await fetchData('/students', { filters, page: p, limit: 500 }); out.push(...d.rows); if (!d.rows.length || out.length >= d.total) break; } await exportExcel('students', out.map(r => ({ ...Object.fromEntries(COLUMNS.map(([k, l]) => [l, r[k] || ''])), Program: r.program, 'Program code': r.programcode, 'Academic year': r.academicyear, Semester: r.semester, Section: r.section }))); } catch (e) { setToast(problem(e).message); } };
  const reloadLists = () => setRevision(r => r + 1), chosen = (data?.rows || []).filter(r => select.ids.includes(r._id));
  return <Page group="Menu Students" title="Student upload" subtitle="Bring students in from the enrollment workbook, with photos, or add one at a time." hero="linear-gradient(120deg, #0f766e, #0e7490 48%, #4338ca)" icon={SchoolOutlined} actions={<><HeroButton startIcon={<PersonAddAlt1Outlined />} disabled={!setup.data} onClick={() => setEditing({})}>Add student</HeroButton><HeroButton solid color={COLOR} startIcon={<CloudUploadOutlined />} disabled={!setup.data} onClick={() => setUploading(true)}>Bulk upload</HeroButton></>}>
    <Failed error={error || setup.error} retry={reload} />
    {setup.data && <><Tiles value={year || ''} onChange={v => { setYear(v || null); setProgram(''); }} items={[['', 'All students', sum(groups, 'n'), COLOR], ...years.map((y, i) => [y, y, sum(groups.filter(g => g.academicyear === y), 'n'), [INDIGO, '#0891b2', '#db2777'][i]])]} />
      {sum(inYear, 'nophoto') > 0 && <Alert severity="info" icon={<NoPhotographyOutlined />} sx={{ borderRadius: '14px' }}>{plural(sum(inYear, 'nophoto'), 'student')} without a photo.</Alert>}
      <Groups title="Programs" color={INDIGO} value={program} onChange={setProgram} items={programs} /></>}
    <Toolbar><TextField select size="small" label="Search in" value={field} onChange={e => setField(e.target.value)} sx={{ minWidth: 150 }}>{[['name', 'Name'], ['regno', 'Regno'], ['contact', 'Contact'], ['semester', 'Semester'], ['section', 'Section'], ['category', 'Category'], ['quota', 'Quota'], ['aadhar', 'Aadhaar'], ['abcid', 'ABC ID']].map(([k, l]) => <MenuItem key={k} value={k}>{l}</MenuItem>)}</TextField><SearchBox label="Search students" onSearch={setSearch} />
      <Box sx={{ flex: 1 }} />{chosen.length > 0 && <Button color="error" startIcon={<DeleteOutline />} onClick={() => setDeleting(chosen)}>Delete {chosen.length}</Button>}<Button startIcon={<DownloadOutlined />} onClick={exportAll}>Excel</Button><ToggleButtonGroup exclusive size="small" value={view} onChange={(_, x) => x && setView(x)}><ToggleButton value="cards" aria-label="Cards"><GridViewOutlined fontSize="small" /></ToggleButton><ToggleButton value="list" aria-label="List"><TableRowsOutlined fontSize="small" /></ToggleButton></ToggleButtonGroup><RefreshButton loading={loading} onClick={reload} /></Toolbar>
    {!data && loading ? <Loading /> : data && !data.rows.length ? <Empty icon={SchoolOutlined} color={COLOR} title="No students found" text="Change the filters, or upload the enrollment workbook." action={<Button variant="contained" onClick={() => setUploading(true)} sx={primary(COLOR)}>Bulk upload</Button>} /> : data && <><Typography variant="body2" color="text.secondary">{plural(data.total, 'student')}</Typography><Results rows={data.rows} view={view} ids={select.ids} onToggle={select.toggle} onEdit={setEditing} onDelete={setDeleting} />
      {data.total > 24 && <Stack alignItems="center"><Pagination color="primary" count={Math.ceil(data.total / 24)} page={page + 1} onChange={(_, p) => setPage(p - 1)} /></Stack>}</>}
    {editing && <StudentEditor record={editing} setup={setup.data} onMaster={setMaster} onQuotas={reloadLists} onClose={() => setEditing(null)} onSaved={saved} />}
    {uploading && <StudentUpload setup={setup.data} onMaster={setMaster} onQuotas={reloadLists} onClose={() => setUploading(false)} onDone={reload} />}
    {deleting && <ConfirmDelete title={`Delete ${plural(deleting.length, 'student')}?`} text={`The student accounts of ${deleting.slice(0, 5).map(r => `${r.name} (${r.regno})`).join(', ')}${deleting.length > 5 ? ` and ${deleting.length - 5} more` : ''} will be deleted.`} action={async () => ({ message: `${plural((await post('/students/delete', { ids: deleting.map(r => r._id) })).deleted, 'student')} deleted` })} onClose={() => setDeleting(null)} onDone={saved} />}
    <MasterFrame page={master} onClose={() => { setMaster(null); setRevision(r => r + 1); }} /><Toast text={toast} clear={() => setToast('')} />
  </Page>;
}
