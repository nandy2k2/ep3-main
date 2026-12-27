// User search (name, email or phone) and the tabbed user profile popup used by the User management dashboard.
// View mode shows every field grouped into tabs; Edit switches the same tabs to inputs and saves only what changed.
// Data: /api/v2/manage-all-users/umd/search, /umd/user/:id (colid scoped on the server).
import React, { memo, useEffect, useMemo, useState } from 'react';
import {
  Alert, Autocomplete, Avatar, Box, Button, Chip, CircularProgress, Dialog, DialogContent, IconButton, InputAdornment, LinearProgress, MenuItem, Stack, Tab, Tabs,
  TextField, Tooltip, Typography
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import {
  AccountCircle, Autorenew, Badge, Close, ContentCopy, Edit, FamilyRestroom, Home, Key, MoreHoriz, Person, Save, School, Search, Work, AccountBalance
} from '@mui/icons-material';
import { MASTER_FIELDS, MasterField } from './StudentMasterFields';
import { managementRequest } from './ManageAllUsersPages';
import { FieldTheme, inputScope } from './crm2FieldTheme';

const errorText = e => e?.response?.data?.message || e?.message || 'Something went wrong';
const initials = t => String(t || '').split(/[\s_-]+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?';
const isStudent = role => /^student$/i.test(role || '');
const PASSWORD_SETS = ['ABCDEFGHJKLMNPQRSTUVWXYZ', 'abcdefghijkmnpqrstuvwxyz', '23456789', '@#$%&*!?'];
function randomPassword() {
  const int = n => { const b = new Uint32Array(1), lim = 2 ** 32 - (2 ** 32 % n); do { window.crypto.getRandomValues(b); } while (b[0] >= lim); return b[0] % n; };
  const all = PASSWORD_SETS.join(''), chars = [...PASSWORD_SETS.map(set => set[int(set.length)]), ...Array.from({ length: 8 }, () => all[int(all.length)])];
  for (let i = chars.length - 1; i > 0; i--) { const j = int(i + 1); [chars[i], chars[j]] = [chars[j], chars[i]]; }
  return chars.join('');
}

const LABELS = {
  name: 'Full name', email: 'Email', phone: 'Phone', googleemail: 'Google email', gender: 'Gender', dob: 'Date of birth (text)', birthdate: 'Date of birth', nationality: 'Nationality', category: 'Category',
  photo: 'Photo link', aadhar: 'Aadhaar', pan: 'PAN', abcid: 'ABC ID', biometricid: 'Biometric ID', institution: 'Institution', department: 'Department', designation: 'Designation', joiningdate: 'Joining date',
  degree: 'Degree', specialization1: 'Specialization 1', specialization2: 'Specialization 2', skills: 'Skills', regno: 'Registration no.', rollno: 'Roll no.', scholarnumber: 'Scholar no.', program: 'Program',
  programcode: 'Program code', admissionyear: 'Admission year', academicyear: 'Academic year', regulation: 'Regulation', semester: 'Semester', section: 'Section', isfinalyear: 'Final year',
  Mediumofinstruction: 'Medium of instruction', minorsub: 'Minor subject', vocationalsub: 'Vocational subject', mdcsub: 'MDC subject', othersub: 'Other subject', feecategory: 'Fee category', quota: 'Quota',
  annualincome: 'Annual family income', freeshipcardholder: 'Freeship card holder', scholarship: 'Scholarship', merit: 'Merit', obtain: 'Marks obtained', bonus: 'Bonus', weightage: 'Weightage',
  eligibilityname: 'Eligibility', admissionapplicationid: 'Application ID', samestate: 'Same state', ncctype: 'NCC type', isdisabled: 'Person with disability', profileapprovalstatus: 'Profile approval',
  profileapprovalcomments: 'Profile approval remarks', address: 'Address', presentaddress: 'Present address', permanentaddress: 'Permanent address', city: 'City', district: 'District', state: 'State',
  country: 'Country', pincode: 'PIN code', contact: 'Alternate contact', fathername: "Father's name", fathermobile: "Father's mobile", mothername: "Mother's name", mothermobile: "Mother's mobile",
  guardianname: 'Guardian', guardianmobile: "Guardian's mobile", guardianemail: "Guardian's email", role: 'Role', status: 'Status', excluded: 'Excluded', comments: 'Comments', lastlogin: 'Last sign-in',
  addedby: 'Added by', alternateemail: 'Alternate email', uilanguage: 'Interface language', status1: 'Status note', srno: 'Sr. no.', createdAt: 'Created', updatedAt: 'Last updated'
};
const nice = f => LABELS[f] || String(f).replace(/_/g, ' ').replace(/([a-z])([A-Z0-9])/g, '$1 $2').replace(/^./, c => c.toUpperCase());
const WIDE = new Set(['address', 'presentaddress', 'permanentaddress', 'comments', 'skills', 'profileapprovalcomments', 'photo']);
const CHOICES = { gender: ['Male', 'Female', 'Other'], category: ['General', 'SC', 'ST', 'OBC'], isfinalyear: ['Yes', 'No'], samestate: ['Yes', 'No'], isdisabled: ['Yes', 'No'], freeshipcardholder: ['Yes', 'No'] };

// Tabs and their blocks. Fields missing from a user are still shown (empty) so they can be filled in.
const TABS = {
  staff: [
    { label: 'Personal', icon: Person, blocks: [['Basic details', ['name', 'email', 'phone', 'googleemail', 'alternateemail', 'gender', 'birthdate', 'nationality', 'category']], ['Identity', ['aadhar', 'pan', 'biometricid', 'photo']]] },
    { label: 'Work', icon: Work, blocks: [['Position', ['institution', 'department', 'designation', 'joiningdate']], ['Qualification', ['degree', 'specialization1', 'specialization2', 'skills']]] },
    { label: 'Family & address', icon: Home, blocks: [['Address', ['address', 'presentaddress', 'permanentaddress', 'city', 'district', 'state', 'country', 'pincode', 'contact']], ['Family', ['fathername', 'fathermobile', 'mothername', 'mothermobile', 'guardianname', 'guardianmobile', 'guardianemail']]] }
  ],
  student: [
    { label: 'Personal', icon: Person, blocks: [['Basic details', ['name', 'email', 'phone', 'googleemail', 'alternateemail', 'gender', 'birthdate', 'dob', 'nationality', 'category']], ['Identity', ['aadhar', 'abcid', 'biometricid', 'photo']]] },
    { label: 'Academic', icon: School, blocks: [['Enrolment', ['institution', 'regno', 'rollno', 'scholarnumber', 'program', 'programcode', 'department', 'admissionyear', 'academicyear', 'regulation', 'semester', 'section', 'isfinalyear']],
      ['Subjects', ['Major', 'Minor', 'AEC', 'SEC', 'VAC', 'IDC', 'MDC', 'minorsub', 'vocationalsub', 'mdcsub', 'othersub', 'specialization1', 'specialization2', 'Mediumofinstruction']]] },
    { label: 'Admission & fees', icon: AccountBalance, blocks: [['Fees & scholarship', ['feecategory', 'quota', 'annualincome', 'freeshipcardholder', 'scholarship']], ['Admission', ['admissionapplicationid', 'eligibilityname', 'merit', 'obtain', 'bonus', 'weightage', 'samestate', 'ncctype', 'isdisabled']],
      ['Profile approval', ['profileapprovalstatus', 'profileapprovalcomments']]] },
    { label: 'Family & address', icon: FamilyRestroom, blocks: [['Address', ['address', 'presentaddress', 'permanentaddress', 'city', 'district', 'state', 'country', 'pincode', 'contact']], ['Family', ['fathername', 'fathermobile', 'mothername', 'mothermobile', 'guardianname', 'guardianmobile', 'guardianemail', 'annualincome']]] }
  ]
};
const ACCOUNT = ['role', 'status', 'comments', 'excluded', 'lastlogin', 'addedby', 'createdAt', 'updatedAt'];
const SKIP_OTHER = new Set(['_id', 'education', 'crmleadid', 'user', 'status1', 'scholarshipapplicationrevision', 'feecategorytransferrevision', 'enrollmentprofilerevision', 'uilanguage', 'srno', 'degree']);

const shown = (v, type) => {
  if (v === undefined || v === null || v === '') return '';
  if (type === 'Date' || (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(v))) { const d = new Date(v); return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }); }
  if (typeof v === 'object') return Array.isArray(v) ? `${v.length} item${v.length === 1 ? '' : 's'}` : JSON.stringify(v);
  return String(v);
};
const toInput = (v, type) => (v === undefined || v === null ? '' : type === 'Date' ? String(new Date(v).toISOString()).slice(0, 10) : String(v));

export function buildTabs(user, types) {
  const set = user && isStudent(user.role) ? TABS.student : TABS.staff;
  const used = new Set([...set.flatMap(t => t.blocks.flatMap(b => b[1])), ...ACCOUNT]);
  const filled = v => v !== undefined && v !== null && typeof v !== 'object' && String(v).trim() !== '' && String(v).trim().toUpperCase() !== 'NA';
  const other = Object.keys(user || {}).filter(k => !used.has(k) && !SKIP_OTHER.has(k) && filled(user[k])).sort();
  const extraEducation = other.filter(k => !types[k]);
  const otherSchema = other.filter(k => types[k]);
  const tabs = [...set];
  if (extraEducation.length || (user?.education || []).length) tabs.push({ label: 'Education', icon: School, blocks: [['Education details', extraEducation]], education: user?.education || [] });
  if (otherSchema.length) tabs.push({ label: 'Other', icon: MoreHoriz, blocks: [['Other details', otherSchema]] });
  tabs.push({ label: 'Account', icon: Key, account: true, blocks: [['Login & access', ACCOUNT]] });
  return tabs;
}

/* ---------- search box ---------- */
export const UserQuickSearch = memo(function UserQuickSearch({ onPick, light }) {
  const [input, setInput] = useState(''), [options, setOptions] = useState([]), [loading, setLoading] = useState(false), [error, setError] = useState('');
  useEffect(() => {
    const q = input.trim();
    if (q.length < 2) { setOptions([]); setError(''); return undefined; }
    const c = new AbortController();
    const t = setTimeout(() => {
      setLoading(true);
      managementRequest(`/umd/search?q=${encodeURIComponent(q)}`, undefined, c.signal).then(r => { setOptions(r.rows || []); setError(''); })
        .catch(e => { if (!c.signal.aborted) { setOptions([]); setError(errorText(e)); } }).finally(() => { if (!c.signal.aborted) setLoading(false); });
    }, 300);
    return () => { clearTimeout(t); c.abort(); };
  }, [input]);
  return <Autocomplete
    options={options} loading={loading} filterOptions={x => x} value={null} inputValue={input} blurOnSelect clearOnBlur={false}
    onInputChange={(_, v, reason) => { if (reason !== 'reset') setInput(v); }}
    onChange={(_, v) => { if (v) { onPick(v._id); setInput(''); setOptions([]); } }}
    getOptionLabel={o => o.name || ''} isOptionEqualToValue={(a, b) => a._id === b._id}
    noOptionsText={error || (input.trim().length < 2 ? 'Type at least 2 characters' : 'No user matches')}
    sx={{ width: { xs: '100%', md: 380 } }}
    renderOption={(props, o) => <Box component="li" {...props} key={o._id} sx={{ gap: 1.5, py: '8px !important' }}>
      <Avatar src={o.photo || undefined} sx={{ width: 34, height: 34, fontSize: 13, fontWeight: 700, bgcolor: alpha('#4f46e5', 0.12), color: '#4f46e5' }}>{initials(o.name)}</Avatar>
      <Box sx={{ minWidth: 0, flex: 1 }}><Typography fontWeight={700} noWrap>{o.name}</Typography><Typography variant="caption" color="text.secondary" noWrap component="div">{[o.email, o.phone, isStudent(o.role) ? o.regno : o.department].filter(Boolean).join(' · ')}</Typography></Box>
      <Chip size="small" label={o.role} sx={{ fontWeight: 700, bgcolor: isStudent(o.role) ? alpha('#0d9488', 0.12) : alpha('#4f46e5', 0.1), color: isStudent(o.role) ? '#0d9488' : '#4f46e5' }} />
    </Box>}
    renderInput={params => <TextField {...params} size="small" placeholder="Search users by name, email or phone" inputProps={{ ...params.inputProps, 'aria-label': 'Search users' }}
      sx={light ? { '& .MuiOutlinedInput-root': { bgcolor: '#fff', borderRadius: '12px' } } : undefined}
      InputProps={{ ...params.InputProps, startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment>, endAdornment: <>{loading && <CircularProgress size={16} />}{params.InputProps.endAdornment}</> }} />} />;
});

/* ---------- profile popup ---------- */
function Block({ title, children }) {
  return <Box role="group" aria-label={title} sx={{ border: '1px solid #e6eaf2', borderRadius: '16px', bgcolor: '#fff', overflow: 'hidden' }}>
    <Typography component="div" sx={{ px: 2, py: 1.1, fontWeight: 800, fontSize: '14px !important', bgcolor: '#f8fafc', borderBottom: '1px solid #eef2f7' }}>{title}</Typography>
    <Box sx={{ p: 2, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(3, minmax(0, 1fr))' }, gap: 2 }}>{children}</Box>
  </Box>;
}

const Field = memo(function Field({ field, value, type, editing, readOnly, onChange, roles }) {
  const wide = WIDE.has(field) ? { gridColumn: '1 / -1' } : null;
  if (!editing || readOnly) {
    const v = field === 'status' ? (Number(value) === 1 ? 'Active' : value === undefined ? '' : 'Inactive') : shown(value, type);
    return <Box sx={wide}><Typography variant="caption" color="text.secondary" component="div">{nice(field)}</Typography>
      <Typography component="div" sx={{ fontWeight: 600, color: v ? '#0f172a' : '#cbd5e1', overflowWrap: 'anywhere' }}>{field === 'photo' && v ? <a href={v} target="_blank" rel="noopener noreferrer">Open photo</a> : v || '—'}</Typography></Box>;
  }
  const common = { size: 'small', fullWidth: true, label: nice(field), sx: wide, inputProps: { 'aria-label': nice(field) } };
  if (field === 'status') return <TextField select {...common} value={Number(value) === 1 ? '1' : '0'} onChange={e => onChange(field, Number(e.target.value))}><MenuItem value="1">Active</MenuItem><MenuItem value="0">Inactive</MenuItem></TextField>;
  if (field === 'role') return <TextField select {...common} value={value || ''} onChange={e => onChange(field, e.target.value)}>{[...new Set([value, ...roles].filter(Boolean))].map(r => <MenuItem key={r} value={r}>{r}</MenuItem>)}</TextField>;
  if (CHOICES[field]) return <TextField select {...common} value={value || ''} onChange={e => onChange(field, e.target.value)}><MenuItem value="">—</MenuItem>{[...new Set([...CHOICES[field], value].filter(Boolean))].map(o => <MenuItem key={o} value={o}>{o}</MenuItem>)}</TextField>;
  return <TextField {...common} type={type === 'Date' ? 'date' : type === 'Number' ? 'number' : 'text'} InputLabelProps={type === 'Date' ? { shrink: true } : undefined}
    multiline={WIDE.has(field) && field !== 'photo'} minRows={WIDE.has(field) && field !== 'photo' ? 2 : undefined} value={toInput(value, type)} onChange={e => onChange(field, e.target.value)} />;
});

function PasswordBox({ value, onChange }) {
  const [copied, setCopied] = useState(false);
  return <Box sx={{ gridColumn: '1 / -1', p: 2, borderRadius: '14px', bgcolor: alpha('#4f46e5', 0.05), border: `1px dashed ${alpha('#4f46e5', 0.35)}` }}>
    <Typography fontWeight={700} sx={{ mb: 1 }}>Set a new password</Typography>
    <TextField size="small" fullWidth label="New password" value={value} onChange={e => onChange(e.target.value)} helperText={copied ? 'Copied to clipboard' : 'Leave empty to keep the current password. At least 6 characters.'}
      inputProps={{ 'aria-label': 'New password' }} InputProps={{ endAdornment: <InputAdornment position="end">
        <Tooltip title="Generate a 12-character password"><IconButton aria-label="Generate password" onClick={() => onChange(randomPassword())}><Autorenew /></IconButton></Tooltip>
        {value && <Tooltip title="Copy"><IconButton aria-label="Copy password" onClick={() => { navigator.clipboard?.writeText(value); setCopied(true); }}><ContentCopy fontSize="small" /></IconButton></Tooltip>}
      </InputAdornment> }} />
  </Box>;
}

export function UserProfileDialog({ id, roles = [], onClose, onSaved }) {
  const [state, setState] = useState({ loading: true }), [tab, setTab] = useState(0), [editing, setEditing] = useState(false), [draft, setDraft] = useState({}), [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState('');
  useEffect(() => {
    const c = new AbortController();
    setState({ loading: true }); setTab(0); setEditing(false); setDraft({}); setPassword('');
    managementRequest(`/umd/user/${id}`, undefined, c.signal).then(r => setState({ loading: false, ...r })).catch(e => { if (!c.signal.aborted) setState({ loading: false, error: errorText(e) }); });
    return () => c.abort();
  }, [id]);
  const user = state.user, types = useMemo(() => state.types || {}, [state.types]), readonly = useMemo(() => new Set(state.readonly || []), [state.readonly]);
  const tabs = useMemo(() => (user ? buildTabs(user, types) : []), [user, types]);
  const value = f => (f in draft ? draft[f] : user?.[f]);
  // A student's program, years, regulation, semester, section and institution are chosen from their masters.
  const [masters, setMasters] = useState(null), needMasters = editing && isStudent(user?.role) && !masters;
  useEffect(() => { if (!needMasters) return undefined; const c = new AbortController(); managementRequest('/umd/user-options', undefined, c.signal).then(r => { if (!c.signal.aborted) setMasters(r.masters); }).catch(e => { if (!c.signal.aborted) setError(errorText(e)); }); return () => c.abort(); }, [needMasters]);
  const now = Object.fromEntries(MASTER_FIELDS.map(f => [f, value(f) ?? '']));
  const onChange = useMemo(() => (f, v) => setDraft(d => ({ ...d, [f]: v })), []);
  const changes = useMemo(() => {
    const out = {};
    for (const [f, v] of Object.entries(draft)) { const before = toInput(user?.[f], types[f]); if (String(v ?? '') !== before) out[f] = v; }
    if (password) out.password = password;
    return out;
  }, [draft, password, user, types]);
  const dirty = Object.keys(changes).length;
  const close = () => { if (editing && dirty && !window.confirm('Discard your unsaved changes?')) return; onClose(); };
  const save = async () => {
    setSaving(true); setError('');
    try {
      const r = await managementRequest(`/umd/user/${id}`, { changes });
      setState(s => ({ ...s, user: r.user })); setDraft({}); setPassword(''); setEditing(false);
      setNotice(`${r.message}${r.password ? ' · password changed' : ''}`); onSaved?.();
    } catch (e) { setError(errorText(e)); } finally { setSaving(false); }
  };
  const student = isStudent(user?.role), accent = student ? '#0d9488' : '#4f46e5', current = tabs[tab];
  const readOnlyField = f => readonly.has(f) || ['lastlogin', 'addedby', 'createdAt', 'updatedAt'].includes(f) || (f === 'role' && (state.self || student)) || (f === 'status' && state.self);
  return <Dialog open onClose={close} fullWidth maxWidth="lg" PaperProps={{ sx: { borderRadius: '22px', overflow: 'hidden', height: { md: '88vh' } } }}>
    <Box sx={{ px: 3, py: 2.25, color: '#fff', background: `linear-gradient(120deg, #0f172a, ${accent} 60%, ${alpha(accent, 0.8)})` }}>
      <Stack direction="row" alignItems="center" gap={2}>
        <Avatar src={user?.photo || undefined} sx={{ width: 60, height: 60, bgcolor: 'rgba(255,255,255,.18)', color: '#fff', fontWeight: 800, fontSize: 22 }}>{user ? initials(user.name) : <AccountCircle />}</Avatar>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography component="div" sx={{ fontSize: '22px !important', fontWeight: 800 }} noWrap>{user?.name || 'User'}</Typography>
          <Typography variant="body2" sx={{ opacity: 0.88 }} noWrap>{[user?.email, user?.phone].filter(Boolean).join(' · ')}</Typography>
          {user && <Stack direction="row" gap={0.75} sx={{ mt: 0.75 }} flexWrap="wrap">
            <Chip size="small" icon={<Badge sx={{ color: '#fff !important' }} />} label={user.role} sx={{ bgcolor: 'rgba(255,255,255,.18)', color: '#fff', fontWeight: 700 }} />
            <Chip size="small" label={Number(user.status) === 1 ? 'Active' : 'Inactive'} sx={{ bgcolor: Number(user.status) === 1 ? 'rgba(110,231,183,.25)' : 'rgba(252,165,165,.3)', color: '#fff', fontWeight: 700 }} />
            {(student ? user.regno : user.department) && <Chip size="small" label={student ? `${user.regno} · ${user.programcode || user.program || ''}` : [user.department, user.designation].filter(Boolean).join(' · ')} sx={{ bgcolor: 'rgba(255,255,255,.12)', color: '#fff' }} />}
          </Stack>}
        </Box>
        {user && state.canedit && !editing && <Button variant="contained" startIcon={<Edit />} onClick={() => setEditing(true)} sx={{ bgcolor: '#fff', color: accent, borderRadius: '12px', boxShadow: 'none', '&:hover': { bgcolor: '#f1f5f9' } }}>Edit</Button>}
        {editing && <>
          <Button onClick={() => { setDraft({}); setPassword(''); setEditing(false); setError(''); }} disabled={saving} sx={{ color: '#fff' }}>Cancel</Button>
          <Button variant="contained" startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <Save />} disabled={!dirty || saving} onClick={save} sx={{ bgcolor: '#fff', color: accent, borderRadius: '12px', boxShadow: 'none', '&:hover': { bgcolor: '#f1f5f9' } }}>Save{dirty ? ` (${dirty})` : ''}</Button>
        </>}
        <IconButton onClick={close} sx={{ color: '#fff' }} aria-label="Close"><Close /></IconButton>
      </Stack>
    </Box>
    <DialogContent sx={{ p: 0, bgcolor: '#f8fafc', display: 'flex', flexDirection: 'column' }}>
      {state.loading && <LinearProgress />}
      {state.error && <Alert severity="error" sx={{ m: 3 }}>{state.error}</Alert>}
      {user && <>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" sx={{ px: 2, bgcolor: '#fff', borderBottom: '1px solid #e6eaf2', '& .MuiTab-root': { textTransform: 'none', fontWeight: 700, minHeight: 52 } }}>
          {tabs.map(t => <Tab key={t.label} label={t.label} icon={<t.icon fontSize="small" />} iconPosition="start" />)}
        </Tabs>
        {!state.canedit && <Alert severity="info" sx={{ m: 2, mb: 0, borderRadius: '12px' }}>Only All or Sysadmin users can edit a {user.role} user.</Alert>}
        {error && <Alert severity="error" sx={{ m: 2, mb: 0, borderRadius: '12px' }} onClose={() => setError('')}>{error}</Alert>}
        {notice && <Alert severity="success" sx={{ m: 2, mb: 0, borderRadius: '12px' }} onClose={() => setNotice('')}>{notice}</Alert>}
        <FieldTheme><Box sx={{ p: { xs: 2, md: 3 }, overflowY: 'auto', flex: 1, ...inputScope }}>
          <Stack spacing={2}>
            {current?.blocks.filter(([, fields]) => fields.length).map(([title, fields]) => <Block key={title} title={title}>
              {fields.map(f => editing && student && MASTER_FIELDS.includes(f) ? (masters ? <MasterField key={f} field={f} label={nice(f)} size="small" now={now} masters={masters} onPatch={p => setDraft(d => ({ ...d, ...p }))} /> : <Field key={f} field={f} value={value(f)} />) : <Field key={f} field={f} value={value(f)} type={types[f]} editing={editing} readOnly={readOnlyField(f)} onChange={onChange} roles={roles} />)}
              {current.account && editing && <PasswordBox value={password} onChange={setPassword} />}
            </Block>)}
            {current?.education?.length > 0 && <Block title="Education records">
              {current.education.map((e, i) => <Box key={i} sx={{ p: 1.5, borderRadius: '12px', border: '1px solid #eef2f7' }}>
                <Typography fontWeight={800}>{e.level || 'Education'}</Typography>
                <Typography variant="body2" color="text.secondary">{[e.institution, e.board, e.passingyear].filter(Boolean).join(' · ')}</Typography>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>{[e.marks !== undefined && e.marks !== '' ? `Marks ${e.marks}` : '', e.grade ? `Grade ${e.grade}` : ''].filter(Boolean).join(' · ')}</Typography>
                {(e.subjects || []).length > 0 && <Typography variant="caption" color="text.secondary">{e.subjects.map(s => s.subject).join(', ')}</Typography>}
              </Box>)}
            </Block>}
          </Stack>
        </Box></FieldTheme>
      </>}
    </DialogContent>
  </Dialog>;
}

export { randomPassword };
export default UserProfileDialog;
