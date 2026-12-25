// Onboarding > Employee onboarding (/onboarding/employees): staff accounts one by one or through Excel. An email that is
// already registered opens a popup and is never saved.
import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Autocomplete, Box, Button, Checkbox, IconButton, InputAdornment, Link, MenuItem, Pagination, Stack, TextField, ToggleButton, ToggleButtonGroup, Tooltip, Typography } from '@mui/material';
import { AutorenewOutlined, BadgeOutlined, CloudUploadOutlined, DeleteOutline, DownloadOutlined, EditOutlined, EmailOutlined, GridViewOutlined, PersonAddAlt1Outlined, PhoneIphoneOutlined, TableRowsOutlined, VisibilityOffOutlined, VisibilityOutlined } from '@mui/icons-material';
import { alpha } from '@mui/material/styles';
import { Empty, Failed, Heading, Loading, Person, Pill, Popup, RefreshButton, SaveActions, SearchBox, Tiles, Toast, Toolbar, exportExcel, plural, primary, surface, useLoad } from './Crm2CampusVisitScreens';
import { API, BulkUpload, ConfirmDelete, DuplicateEmail, Groups, HeroButton, MasterFrame, Page, SimpleTable, fetchData, inChunks, post, problem, readUpload, saveTemplate, useDebounced, useSelection } from './OnboardingKit';
import templates from './onboardingTemplates.json';

const COLOR = '#2563eb', VIOLET = '#7c3aed', TEAL = '#0891b2';
const T = templates.employees, COLUMNS = Object.entries(T.headers).map(([label, key]) => [key, label]);
const BLANK = { institution: '', role: '', department: '', name: '', designation: '', address: '', city: '', pin: '', state: '', country: 'India', mobile: '', phone: '', email: '', password: '' };
const isIndia = c => /^(india|in|bharat|)$/i.test(String(c || '').trim());
export function employeeErrors(v, editing) {
  const e = {}, t = k => String(v[k] || '').trim();
  for (const [k, l] of [['institution', 'Choose the institution'], ['role', 'Choose the role'], ['department', 'Choose the department'], ['name', 'Enter the name'], ['designation', 'Choose the designation'], ['mobile', 'Enter the mobile number'], ['email', 'Enter the email']]) if (!t(k)) e[k] = l;
  if (!e.mobile) { const d = t('mobile').replace(/[\s()+.-]/g, ''); if (!(isIndia(v.country) ? /^(?:91|0)?[6-9]\d{9}$/ : /^\d{7,15}$/).test(d)) e.mobile = isIndia(v.country) ? 'Enter a 10-digit mobile number' : 'Enter a valid mobile number'; }
  if (t('phone') && !/^\+?[\d\s()./-]{5,20}$/.test(t('phone'))) e.phone = 'Enter a valid phone number';
  if (t('pin') && !(isIndia(v.country) ? /^[1-9]\d{5}$/ : /^[A-Za-z\d][A-Za-z\d -]{2,9}$/).test(t('pin'))) e.pin = isIndia(v.country) ? 'PIN code must have 6 digits' : 'Enter a valid PIN code';
  if (!editing) { if (!e.email && !/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;.]{2,}$/.test(t('email'))) e.email = 'Enter a valid email'; if (t('password').length < 8) e.password = 'Use at least 8 characters'; }
  return e;
}
export function makePassword() {
  const sets = ['ABCDEFGHJKLMNPQRSTUVWXYZ', 'abcdefghijkmnpqrstuvwxyz', '23456789'], n = max => { const a = new Uint32Array(1); window.crypto.getRandomValues(a); return a[0] % max; }, one = s => s[n(s.length)];
  return [...sets.map(one), '@', ...Array.from({ length: 6 }, () => one(sets.join('')))].join('');
}
const MASTERS = { institution: ['Institutions', '/academic-master-institutions'], role: ['Roles', '/role-master'], department: ['Departments', '/academic-master-departments'], designation: ['Designations', '/academic-designations'] };

export function EmployeeEditor({ record, lists, onAddMaster, onClose, onSaved }) {
  const editing = !!record._id, [v, setV] = useState({ ...BLANK, ...record }), [touched, setTouched] = useState({}), [tried, setTried] = useState(false), [server, setServer] = useState({}), [error, setError] = useState(''), [busy, setBusy] = useState(false), [dup, setDup] = useState(null), [show, setShow] = useState(false);
  const errors = { ...employeeErrors(v, editing), ...server }, err = k => (tried || touched[k]) && errors[k];
  const set = (k, value) => { setV(o => ({ ...o, [k]: value })); setServer(s => { const { [k]: _, ...rest } = s; return rest; }); };
  const departments = useMemo(() => { const own = lists.departmentmap.filter(d => d.institution.toLowerCase() === v.institution.toLowerCase()).map(d => d.department); return own.length ? [...new Set(own)] : lists.departments; }, [lists, v.institution]);
  const save = async () => {
    setTried(true); setError(''); if (Object.keys(errors).length) return; setBusy(true);
    try { onSaved((await post('/employees/save', { ...v, id: record._id })).message); }
    catch (e) { const p = problem(e); setBusy(false); if (p.errors) setServer(p.errors); if (p.code === 'DUPLICATE_EMAIL') { setServer({ email: 'This email is already registered' }); setDup(p); } else setError(p.message); }
  };
  const field = (key, label, props = {}) => <TextField size="small" fullWidth label={label} value={v[key]} onChange={e => set(key, e.target.value)} onBlur={() => setTouched(t => ({ ...t, [key]: true }))} error={!!err(key)} helperText={err(key) || props.hint} {...props.field} />;
  const choice = (key, label, options) => <Box><Autocomplete options={options} value={v[key] || null} isOptionEqualToValue={(a, b) => a === b} onChange={(_, x) => { set(key, x || ''); if (key === 'institution') set('department', ''); }} onBlur={() => setTouched(t => ({ ...t, [key]: true }))} renderInput={p => <TextField {...p} size="small" label={`${label} *`} error={!!err(key)} helperText={err(key)} />} />
    <Link component="button" type="button" onClick={() => onAddMaster({ title: MASTERS[key][0], path: MASTERS[key][1] })} sx={{ fontSize: 12.5 }}>Add to list</Link></Box>;
  const block = (title, children) => <Box sx={{ p: 2, borderRadius: '18px', border: '1px solid #e6eaf2' }}><Heading size={15} sx={{ mb: 1.75 }}>{title}</Heading><Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.75 }}>{children}</Box></Box>;
  return <Popup title={editing ? 'Edit employee' : 'Add employee'} note={editing ? record.email : 'Creates a login for the employee'} icon={BadgeOutlined} color={COLOR} busy={busy} onClose={onClose} maxWidth="md" actions={<SaveActions busy={busy} onClose={onClose} onSave={save} label="Save employee" color={COLOR} />}>
    <Stack spacing={2}>{error && <Alert severity="error">{error}</Alert>}
      {block('Work', <>{choice('institution', 'Institution', lists.institutions)}{choice('role', 'Role', lists.roles)}{choice('department', 'Department', departments)}{choice('designation', 'Designation', lists.designations)}</>)}
      {block('Person and contact', <>{field('name', 'Name *')}{field('email', 'Email *', { hint: editing ? 'The login email cannot be changed' : 'Used to log in', field: { disabled: editing, type: 'email', autoComplete: 'off' } })}{field('mobile', 'Mobile *')}{field('phone', 'Phone')}</>)}
      {block('Address', <><Box sx={{ gridColumn: '1 / -1' }}>{field('address', 'Address', { field: { multiline: true, minRows: 2 } })}</Box>{field('city', 'City')}{field('pin', 'PIN code')}{field('state', 'State')}{field('country', 'Country')}</>)}
      {!editing && block('Login password', <><TextField size="small" fullWidth label="Initial password *" type={show ? 'text' : 'password'} autoComplete="new-password" value={v.password} onChange={e => set('password', e.target.value)} onBlur={() => setTouched(t => ({ ...t, password: true }))} error={!!err('password')} helperText={err('password') || 'Give it to the employee'} InputProps={{ endAdornment: <InputAdornment position="end"><IconButton size="small" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(s => !s)}>{show ? <VisibilityOffOutlined fontSize="small" /> : <VisibilityOutlined fontSize="small" />}</IconButton></InputAdornment> }} />
        <Button variant="outlined" startIcon={<AutorenewOutlined />} onClick={() => { set('password', makePassword()); setShow(true); }} sx={{ borderRadius: '12px', height: 40 }}>Generate password</Button></>)}
    </Stack>
    <DuplicateEmail info={dup} onClose={() => setDup(null)} />
  </Popup>;
}

const EmployeeCard = memo(function EmployeeCard({ row, checked, onToggle, onEdit, onDelete }) {
  const line = (Icon, value) => value && <Stack direction="row" gap={1} alignItems="center" sx={{ color: '#475569', minWidth: 0 }}><Icon sx={{ fontSize: 17, color: alpha(COLOR, 0.7) }} /><Typography variant="body2" noWrap title={value}>{value}</Typography></Stack>;
  return <Box sx={{ ...surface, p: 2.25, display: 'flex', flexDirection: 'column', gap: 1.5, borderColor: checked ? COLOR : '#e6eaf2', transition: 'all .15s', '&:hover': { transform: 'translateY(-3px)', boxShadow: '0 16px 34px rgba(15,23,42,.1)' } }}>
    <Stack direction="row" gap={1.5} alignItems="flex-start"><Person name={row.name} size={48} color={COLOR} /><Box sx={{ flex: 1, minWidth: 0 }}><Heading size={16}>{row.name}</Heading><Typography variant="body2" color="text.secondary">{row.designation || 'No designation'}</Typography></Box><Checkbox size="small" checked={checked} inputProps={{ 'aria-label': `Select ${row.name}` }} onChange={() => onToggle(row._id)} sx={{ p: 0.25 }} /></Stack>
    <Stack direction="row" gap={0.75} flexWrap="wrap"><Pill color={VIOLET} label={row.role} />{row.department && <Pill color={TEAL} label={row.department} />}{!row.active && <Pill color="#64748b" label="Not active" />}</Stack>
    <Stack spacing={0.6}>{line(EmailOutlined, row.email)}{line(PhoneIphoneOutlined, [row.mobile, row.phone].filter(Boolean).join(' · '))}{line(BadgeOutlined, row.institution)}</Stack>
    <Box sx={{ flex: 1 }} /><Stack direction="row" gap={1}><Button size="small" startIcon={<EditOutlined />} onClick={() => onEdit(row)} aria-label={`Edit ${row.name}`}>Edit</Button><Box sx={{ flex: 1 }} /><Tooltip title="Delete"><IconButton size="small" color="error" aria-label={`Delete ${row.name}`} onClick={() => onDelete([row])}><DeleteOutline fontSize="small" /></IconButton></Tooltip></Stack>
  </Box>;
});
const Results = memo(function Results({ rows, view, ids, onToggle, onEdit, onDelete }) {
  if (view === 'list') return <Box sx={{ ...surface, p: 1 }}><SimpleTable height={620} head={['', 'Name', 'Role', 'Department', 'Designation', 'Institution', 'Mobile', 'Email', '']} rows={rows.map(r => ({ key: r._id, cells: [<Checkbox size="small" checked={ids.includes(r._id)} inputProps={{ 'aria-label': `Select ${r.name}` }} onChange={() => onToggle(r._id)} sx={{ p: 0 }} />, <b>{r.name}</b>, r.role, r.department, r.designation, r.institution, r.mobile, r.email, <><IconButton size="small" aria-label={`Edit ${r.name}`} onClick={() => onEdit(r)}><EditOutlined fontSize="small" /></IconButton><IconButton size="small" color="error" aria-label={`Delete ${r.name}`} onClick={() => onDelete([r])}><DeleteOutline fontSize="small" /></IconButton></>] }))} /></Box>;
  return <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: 2 }}>{rows.map(r => <EmployeeCard key={r._id} row={r} checked={ids.includes(r._id)} onToggle={onToggle} onEdit={onEdit} onDelete={onDelete} />)}</Box>;
});
const EMPTY = { institutions: [], roles: [], departments: [], departmentmap: [], designations: [] };
export function EmployeeUpload({ lists, onClose, onDone }) {
  const [password, setPassword] = useState(''), blocked = password.trim() && password.trim().length < 8 ? 'The password must have at least 8 characters, or leave it empty.' : '';
  const template = () => { const first = (list, i, fallback) => list[i % (list.length || 1)] || fallback; return saveTemplate('employees', 'employee_onboarding_template', T.samples.map((s, i) => ({ ...s, Institution: first(lists.institutions, 0, s.Institution), Role: lists.roles.find(r => r === s.Role) || first(lists.roles, i, s.Role), Department: first(lists.departments, i, s.Department), Designation: first(lists.designations, i, s.Designation) })), { Institutions: lists.institutions.map(v => ({ Institution: v })), Roles: lists.roles.map(v => ({ Role: v })), Departments: lists.departments.map(v => ({ Department: v })), Designations: lists.designations.map(v => ({ Designation: v })) }); };
  return <BulkUpload title="Upload employees" note="Duplicate emails are never saved" color={COLOR} columns={COLUMNS} blocked={blocked} onTemplate={template}
    settings={<TextField size="small" type="password" autoComplete="new-password" label="Initial password for all (optional)" value={password} onChange={e => setPassword(e.target.value)} error={!!blocked} helperText={blocked || 'Leave empty to create a different password for each employee. You can download them after the upload.'} />}
    check={async f => post('/employees/check', { rows: await readUpload('employees', f) })} send={(rows, progress) => inChunks(rows, 50, async part => (await post('/employees/bulk', { rows: part, password: password.trim() })).results, progress)} onClose={onClose} onDone={onDone} />;
}
export default function OnboardingEmployeesPage() {
  const [filter, setFilter] = useState(''), [department, setDepartment] = useState(''), [institution, setInstitution] = useState(''), [search, setSearch] = useState(''), [page, setPage] = useState(0), [revision, setRevision] = useState(0), [view, setView] = useState('cards');
  const [editing, setEditing] = useState(null), [uploading, setUploading] = useState(false), [deleting, setDeleting] = useState(null), [master, setMaster] = useState(null), [toast, setToast] = useState(''), select = useSelection(), { clear } = select;
  const query = { search: useDebounced(search), department, institution, ...(filter === 'recent' ? { recent: 'yes' } : filter ? { role: filter } : {}) }, key = JSON.stringify(query);
  useEffect(() => { setPage(0); clear(); }, [key, clear]);
  const { data, error, loading } = useLoad(`${API}/employees`, { ...query, page, limit: 24 }, revision), options = useLoad(`${API}/employees/options`, {}, revision), lists = options.data || EMPTY;
  const reload = useCallback(() => { setRevision(r => r + 1); clear(); }, [clear]), saved = message => { setToast(message); setEditing(null); setDeleting(null); reload(); };
  const exportAll = async () => { try { const d = await fetchData('/employees', { ...query, limit: 5000 }); await exportExcel('employees', d.rows.map(r => Object.fromEntries(COLUMNS.map(([k, l]) => [l, r[k]])))); } catch (e) { setToast(problem(e).message); } };
  const s = data?.summary, chosen = (data?.rows || []).filter(r => select.ids.includes(r._id));
  return <Page title="Employee onboarding" subtitle="Add staff and their logins, one by one or from Excel." hero="linear-gradient(120deg, #1d4ed8, #4338ca 52%, #7c3aed)" icon={BadgeOutlined} actions={<><HeroButton startIcon={<CloudUploadOutlined />} disabled={!options.data} onClick={() => setUploading(true)}>Bulk upload</HeroButton><HeroButton solid color={COLOR} startIcon={<PersonAddAlt1Outlined />} disabled={!options.data} onClick={() => setEditing({})}>Add employee</HeroButton></>}>
    <Failed error={error || options.error} retry={reload} />
    {s && <><Tiles value={filter} onChange={setFilter} items={[['', 'All employees', s.total, COLOR], ['recent', 'Added in 30 days', s.recent, '#059669'], ...s.roles.slice(0, 3).map((r, i) => [r.name, r.name, r.n, [VIOLET, TEAL, '#db2777'][i]])]} />
      <Groups title="Departments" color={TEAL} value={department} onChange={setDepartment} items={s.departments.map(d => ({ key: d.name, name: d.name, n: d.n }))} /></>}
    <Toolbar><SearchBox label="Search name, email, mobile" onSearch={setSearch} />
      <TextField select size="small" label="Institution" value={institution} onChange={e => setInstitution(e.target.value)} sx={{ minWidth: 200 }}><MenuItem value="">All</MenuItem>{lists.institutions.map(i => <MenuItem key={i} value={i}>{i}</MenuItem>)}</TextField>
      <Box sx={{ flex: 1 }} />{chosen.length > 0 && <Button color="error" startIcon={<DeleteOutline />} onClick={() => setDeleting(chosen)}>Delete {chosen.length}</Button>}
      <Button startIcon={<DownloadOutlined />} onClick={exportAll}>Excel</Button><ToggleButtonGroup exclusive size="small" value={view} onChange={(_, x) => x && setView(x)}><ToggleButton value="cards" aria-label="Cards"><GridViewOutlined fontSize="small" /></ToggleButton><ToggleButton value="list" aria-label="List"><TableRowsOutlined fontSize="small" /></ToggleButton></ToggleButtonGroup><RefreshButton loading={loading} onClick={reload} /></Toolbar>
    {!data && loading ? <Loading /> : data && !data.rows.length ? <Empty icon={BadgeOutlined} color={COLOR} title="No employees found" text="Change the filters, or add employees." action={<Button variant="contained" onClick={() => setEditing({})} sx={primary(COLOR)}>Add employee</Button>} /> : data && <><Typography variant="body2" color="text.secondary">{plural(data.count, 'employee')}</Typography><Results rows={data.rows} view={view} ids={select.ids} onToggle={select.toggle} onEdit={setEditing} onDelete={setDeleting} />
      {data.count > 24 && <Stack alignItems="center"><Pagination color="primary" count={Math.ceil(data.count / 24)} page={page + 1} onChange={(_, p) => setPage(p - 1)} /></Stack>}</>}
    {editing && <EmployeeEditor record={editing} lists={lists} onAddMaster={setMaster} onClose={() => setEditing(null)} onSaved={saved} />}
    {uploading && <EmployeeUpload lists={lists} onClose={() => setUploading(false)} onDone={reload} />}
    {deleting && <ConfirmDelete title={`Delete ${plural(deleting.length, 'employee')}?`} text={`${deleting.slice(0, 5).map(r => r.name).join(', ')}${deleting.length > 5 ? ` and ${deleting.length - 5} more` : ''} will no longer be able to log in.`} action={() => post('/employees/delete', { ids: deleting.map(r => r._id) })} onClose={() => setDeleting(null)} onDone={saved} />}
    <MasterFrame page={master} onClose={() => { setMaster(null); setRevision(r => r + 1); }} /><Toast text={toast} clear={() => setToast('')} />
  </Page>;
}
