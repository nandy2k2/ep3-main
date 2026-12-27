// Admission officer dashboard (/crm2-admission-office-dashboard): one page. Stage cards (Ready to admit, Awaiting
// documents, Awaiting profile verification, Fees pending, Admitted) open a list popup; a lead opens its details popup
// (fees, documents, profile, payments and ledger) where the profile is verified and the lead is admitted. Admitting
// creates the student user with a new registration number (automatic or typed) and updates the lead and the ledger.
// Data: /api/v2/crm2-admission-office (colid scoped, staff login).
import React, { memo, useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Alert, Avatar, Box, Button, Card, CardActionArea, Checkbox, Chip, CircularProgress, Dialog, DialogContent, Divider, FormControlLabel, IconButton, InputAdornment, LinearProgress,
  MenuItem, Snackbar, Stack, Tab, Table, TableBody, TableCell, TableHead, TableRow, Tabs, TextField, ToggleButton, ToggleButtonGroup, Tooltip, Typography
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import {
  AccountBalanceWallet, AssignmentInd, AutoAwesome, Badge as BadgeIcon, CheckCircle, Close, ContentCopy, Description, EditNote, HourglassTop, HowToReg, OpenInNew,
  Refresh, Replay, School, Search, TaskAlt, Verified, WarningAmber
} from '@mui/icons-material';
import ep1 from '../api/ep1';
import global1 from './global1';
import { AwardResults, NewAwardPicker } from './FeeAwardsDesk';
import MenuPageShell from './MenuPageShell';
import { FieldTheme, inputScope } from './crm2FieldTheme';

const root = '/api/v2/crm2-admission-office';
const scope = () => ({ colid: global1.colid, token: global1.token, user: global1.user || global1.email });
const msg = (e, fallback) => e?.response?.data?.message || e?.message || fallback;
const fmt = n => Number(n || 0).toLocaleString('en-IN');
const inr = v => `₹${Number(v || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const day = v => (v ? new Date(v).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '');
const initials = n => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');
const cellReset = { '& td, & th': { color: '#0f172a !important', textAlign: 'left !important', fontWeight: '500 !important', fontSize: '13.5px !important', borderTop: '0 !important', borderBottom: '1px solid #eef2f7 !important', py: 1 }, '& th': { color: '#64748b !important', fontWeight: '700 !important', fontSize: '12px !important' } };

export const STAGES = [
  { key: 'ready', title: 'Ready to admit', hint: 'Fees paid, documents and profile verified', color: '#059669', icon: HowToReg },
  { key: 'documents', title: 'Awaiting documents', hint: 'Fees paid; documents missing, under review or sent back', color: '#d97706', icon: Description },
  { key: 'profile', title: 'Awaiting profile verification', hint: 'Fees paid, documents verified; profile to check', color: '#7c3aed', icon: AssignmentInd },
  { key: 'fees', title: 'Fees pending', hint: 'Paid something, but program fees are still due', color: '#dc2626', icon: AccountBalanceWallet },
  { key: 'admitted', title: 'Admitted', hint: 'Student created with a registration number', color: '#2563eb', icon: School }
];
const TONE = { Paid: '#059669', Verified: '#059669', Approved: '#059669', 'No approval needed': '#0d9488', Pending: '#d97706', 'Under review': '#d97706', 'Partly paid': '#d97706', 'Not due yet': '#64748b', Due: '#dc2626', 'Sent back': '#dc2626', Missing: '#dc2626', 'No fees set': '#64748b', 'No fee category': '#dc2626', Upcoming: '#64748b', Waived: '#7c3aed' };
const Pill = ({ label, value, color }) => <Chip size="small" label={label ? `${label}: ${value}` : value} sx={{ height: 22, fontWeight: 700, fontSize: 11.5, bgcolor: alpha(color || TONE[value] || '#64748b', 0.1), color: color || TONE[value] || '#64748b' }} />;
const Big = ({ children, color }) => <Typography component="div" sx={{ fontSize: '30px !important', fontWeight: 800, lineHeight: 1.1, color }}>{children}</Typography>;

function checks(row) {
  return [['Fees', row.fee.state], ['Documents', row.docs.state], ['Profile', row.profile.verified ? 'Verified' : row.profile.complete ? 'Pending' : `${row.profile.done}/${row.profile.total}`]];
}

const ListSearch = memo(function ListSearch({ onChange }) {
  const [value, setValue] = useState('');
  const deferred = useDeferredValue(value);
  useEffect(() => { onChange(deferred); }, [deferred, onChange]);
  return <TextField size="small" placeholder="Search name, email, phone or program" value={value} onChange={e => setValue(e.target.value)} sx={{ flex: 1, minWidth: 220 }}
    InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment> }} inputProps={{ 'aria-label': 'Search leads' }} />;
});

/* ---------- list popup for one stage ---------- */
function StageDialog({ stage, rows, onClose, onOpenLead, onBulkDone }) {
  const [search, setSearch] = useState(''), [picked, setPicked] = useState([]), [bulk, setBulk] = useState(null);
  const q = search.trim().toLowerCase();
  const list = useMemo(() => rows.filter(r => !q || [r.name, r.email, r.phone, r.fee.program?.program, r.fee.program?.programcode, r.regno, r.admittedprogram].some(v => String(v || '').toLowerCase().includes(q))), [rows, q]);
  const ready = stage.key === 'ready';
  const toggle = id => setPicked(p => (p.includes(id) ? p.filter(x => x !== id) : [...p, id]));
  return <Dialog open onClose={onClose} fullWidth maxWidth="lg" PaperProps={{ sx: { borderRadius: '22px', overflow: 'hidden' } }}>
    <Stack direction="row" alignItems="center" gap={1.5} sx={{ px: 3, py: 2, color: '#fff', background: `linear-gradient(120deg, ${stage.color}, ${alpha(stage.color, 0.75)})` }}>
      <Avatar sx={{ bgcolor: 'rgba(255,255,255,.2)', color: '#fff' }}><stage.icon /></Avatar>
      <Box sx={{ flex: 1 }}><Typography component="div" sx={{ fontSize: '20px !important', fontWeight: 800 }}>{stage.title}</Typography><Typography variant="body2" sx={{ opacity: 0.9 }}>{fmt(rows.length)} lead{rows.length === 1 ? '' : 's'} · {stage.hint}</Typography></Box>
      <IconButton onClick={onClose} sx={{ color: '#fff' }} aria-label="Close"><Close /></IconButton>
    </Stack>
    <DialogContent sx={{ p: { xs: 2, md: 3 }, bgcolor: '#f8fafc' }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} gap={1.5} sx={{ mb: 2 }} alignItems={{ sm: 'center' }}>
        <ListSearch onChange={setSearch} />
        {ready && <>
          <Button variant="outlined" onClick={() => setPicked(picked.length === list.length ? [] : list.map(r => r._id))} disabled={!list.length}>{picked.length === list.length && list.length ? 'Clear selection' : `Select all ${list.length}`}</Button>
          <Button variant="contained" color="success" startIcon={<HowToReg />} disabled={!picked.length} onClick={() => setBulk(picked)} sx={{ borderRadius: '12px' }}>Admit {picked.length || ''} selected</Button>
        </>}
      </Stack>
      {!list.length && <Stack alignItems="center" sx={{ py: 6, color: 'text.secondary' }}><TaskAlt sx={{ fontSize: 48, color: '#cbd5e1' }} /><Typography>{q ? 'Nothing matches your search' : 'No leads at this stage'}</Typography></Stack>}
      <Stack spacing={1.25}>{list.map(r => <Stack key={r._id} direction={{ xs: 'column', md: 'row' }} gap={1.5} alignItems={{ md: 'center' }} sx={{ p: 1.5, borderRadius: '16px', bgcolor: '#fff', border: '1px solid #e6eaf2', '&:hover': { borderColor: alpha(stage.color, 0.4), boxShadow: `0 8px 24px ${alpha(stage.color, 0.08)}` } }}>
        <Stack direction="row" gap={1.5} alignItems="center" sx={{ flex: 1, minWidth: 0 }}>
          {ready && <Checkbox checked={picked.includes(r._id)} onChange={() => toggle(r._id)} inputProps={{ 'aria-label': `Select ${r.name}` }} />}
          <Avatar src={r.photo || undefined} sx={{ bgcolor: alpha(stage.color, 0.12), color: stage.color, fontWeight: 800 }}>{initials(r.name)}</Avatar>
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontWeight: 800 }} noWrap>{r.name}{r.regno && <Chip size="small" label={r.regno} sx={{ ml: 1, height: 20, fontWeight: 800, bgcolor: alpha('#2563eb', 0.1), color: '#2563eb' }} />}</Typography>
            <Typography variant="caption" color="text.secondary" component="div" noWrap>{[r.email, r.phone, r.admittedprogram || r.fee.program?.program || r.fee.programs[0]?.program, r.admittedacademicyear || r.fee.program?.academicyear].filter(Boolean).join(' · ')}</Typography>
          </Box>
        </Stack>
        <Stack direction="row" gap={0.75} flexWrap="wrap">{stage.key === 'admitted' ? <Pill value={`Admitted ${day(r.admittedat)}`} color="#2563eb" /> : checks(r).map(([l, v]) => <Pill key={l} label={l} value={v} />)}</Stack>
        <Button size="small" variant="outlined" onClick={() => onOpenLead(r._id)} endIcon={<OpenInNew />} sx={{ borderRadius: '10px', alignSelf: { xs: 'flex-start', md: 'center' } }} aria-label={`Open ${r.name}`}>Open</Button>
      </Stack>)}</Stack>
    </DialogContent>
    {bulk && <BulkAdmitDialog ids={bulk} rows={rows} onClose={() => setBulk(null)} onOpenLead={onOpenLead} onDone={() => { setPicked([]); onBulkDone(); }} />}
  </Dialog>;
}

/* ---------- bulk admission ---------- */
function BulkAdmitDialog({ ids, rows, onClose, onDone, onOpenLead }) {
  const [form, setForm] = useState({ prefix: '', semester: '1', section: 'A', awards: true }), [busy, setBusy] = useState(false), [result, setResult] = useState(null), [error, setError] = useState('');
  const run = async () => {
    setBusy(true); setError('');
    try { const r = await ep1.post(`${root}/admit-bulk`, { ...scope(), ids, ...form, awards: form.awards ? 'all' : [] }); setResult(r.data); onDone(); }
    catch (e) { setError(msg(e, 'Unable to admit')); } finally { setBusy(false); }
  };
  const name = id => rows.find(r => r._id === id)?.name || id;
  return <Dialog open onClose={busy ? undefined : onClose} fullWidth maxWidth="sm" PaperProps={{ sx: { borderRadius: '20px' } }}>
    <Box sx={{ p: 3 }}>
      <Typography component="div" sx={{ fontSize: '19px !important', fontWeight: 800 }}>{result ? result.message : `Admit ${ids.length} lead${ids.length === 1 ? '' : 's'}`}</Typography>
      {!result ? <>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, mb: 2 }}>Each lead is admitted to the program whose fees are paid, with an automatic registration number. A lead whose email is already used by another user is skipped so you can give it a new email one by one.</Typography>
        <Stack spacing={2}>
          <TextField size="small" label="Registration number prefix" value={form.prefix} onChange={e => setForm(f => ({ ...f, prefix: e.target.value }))} helperText="Leave empty for program code + year, e.g. MBA20260001" />
          <Stack direction="row" gap={2}>
            <TextField size="small" label="Semester" value={form.semester} onChange={e => setForm(f => ({ ...f, semester: e.target.value }))} fullWidth />
            <TextField size="small" label="Section" value={form.section} onChange={e => setForm(f => ({ ...f, section: e.target.value }))} fullWidth />
          </Stack>
          <FormControlLabel control={<Checkbox checked={form.awards} onChange={e => setForm(f => ({ ...f, awards: e.target.checked }))} />} label="Apply the scholarships and concessions each student fits" />
          {error && <Alert severity="error">{error}</Alert>}
          {busy && <LinearProgress />}
          <Stack direction="row" gap={1} justifyContent="flex-end"><Button onClick={onClose} disabled={busy}>Cancel</Button><Button variant="contained" color="success" onClick={run} disabled={busy} startIcon={<HowToReg />}>Admit {ids.length}</Button></Stack>
        </Stack>
      </> : <Stack spacing={1} sx={{ mt: 2 }}>
        {result.results.map(r => <Stack key={r.id} direction="row" gap={1} alignItems="center" sx={{ p: 1.25, borderRadius: '12px', bgcolor: r.ok ? alpha('#059669', 0.06) : alpha('#dc2626', 0.06) }}>
          {r.ok ? <CheckCircle sx={{ color: '#059669' }} /> : <WarningAmber sx={{ color: '#dc2626' }} />}
          <Box sx={{ flex: 1, minWidth: 0 }}><Typography sx={{ fontWeight: 700 }} noWrap>{r.ok ? r.data.name : r.name || name(r.id)}</Typography>
            <Typography variant="caption" color="text.secondary" component="div">{r.ok ? `${r.data.regno} · ${r.data.program} · password ${r.data.password}` : r.message}</Typography>{r.ok && r.data.awards?.map(a => <Typography key={a.kind + a.name} variant="caption" component="div" sx={{ color: a.ok ? '#047857' : '#b91c1c' }}>{a.ok ? `${a.name}: ${inr(a.amount)} applied` : `${a.name}: not applied. ${a.message}`}</Typography>)}</Box>
          {!r.ok && <Button size="small" onClick={() => onOpenLead(r.id)}>Resolve</Button>}
        </Stack>)}
        <Alert severity="info" sx={{ borderRadius: '12px' }}>Note the passwords now; they are shown only once. Students can change them after signing in.</Alert>
        <Stack direction="row" justifyContent="flex-end"><Button variant="contained" onClick={onClose}>Done</Button></Stack>
      </Stack>}
    </Box>
  </Dialog>;
}

/* ---------- admit one lead ---------- */
export function AdmitDialog({ detail, onClose, onAdmitted }) {
  const lead = detail.lead, paid = detail.fee.programs.filter(p => p.state === 'Paid');
  const [form, setForm] = useState(() => ({ program: paid[0] ? `${paid[0].academicyear}|${paid[0].programcode}` : '', regnomode: 'auto', prefix: '', regno: '', email: lead.email || '', semester: '1', section: 'A', department: '', admissionyear: '' }));
  const [preview, setPreview] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState(null), [result, setResult] = useState(null);
  const [academicyear, programcode] = form.program.split('|');
  const set = patch => setForm(f => ({ ...f, ...patch }));
  useEffect(() => {
    if (form.regnomode !== 'auto' || !programcode) return undefined;
    const c = new AbortController();
    const t = setTimeout(() => ep1.get(`${root}/regno/next`, { params: { ...scope(), programcode, academicyear, prefix: form.prefix }, signal: c.signal }).then(r => setPreview(r.data.regno)).catch(() => { if (!c.signal.aborted) setPreview(""); }), 350);
    return () => { clearTimeout(t); c.abort(); };
  }, [form.regnomode, form.prefix, programcode, academicyear]);
  // Scholarships and concessions for new students that fit this lead. All are ticked until the officer unticks them.
  const [awards, setAwards] = useState([]), [chosen, setChosen] = useState([]), [awardNote, setAwardNote] = useState('');
  useEffect(() => {
    setAwards([]); setChosen([]); setAwardNote(''); if (!programcode) return undefined;
    const c = new AbortController();
    const t = setTimeout(() => ep1.get(`${root}/lead/${lead._id}/awards`, { params: { ...scope(), programcode, academicyear, semester: form.semester }, signal: c.signal }).then(r => { const l = r.data.data || []; setAwards(l); setChosen(l.map(x => x._id)); }).catch(() => { if (!c.signal.aborted) setAwardNote('Scholarships and concessions could not be checked. You can admit the student and give them later from Fees dashboard admin.'); }), 350);
    return () => { clearTimeout(t); c.abort(); };
  }, [lead._id, programcode, academicyear, form.semester]);
  const emailTaken = error?.code === 'EMAIL_EXISTS';
  const submit = async () => {
    setBusy(true); setError(null);
    try { const r = await ep1.post(`${root}/lead/${lead._id}/admit`, { ...scope(), ...form, academicyear, programcode, awards: chosen }); setResult(r.data.data); onAdmitted(r.data.message); }
    catch (e) { setError({ message: msg(e, 'Unable to admit'), code: e?.response?.data?.code }); } finally { setBusy(false); }
  };
  if (result) return <Dialog open onClose={onClose} fullWidth maxWidth="sm" PaperProps={{ sx: { borderRadius: '22px', overflow: 'hidden' } }}>
    <Box sx={{ p: 3, textAlign: 'center', color: '#fff', background: 'linear-gradient(120deg, #047857, #059669 55%, #0d9488)' }}>
      <Verified sx={{ fontSize: 54 }} /><Typography component="div" sx={{ fontSize: '22px !important', fontWeight: 800 }}>{result.name} is admitted</Typography>
      <Typography sx={{ opacity: 0.9 }}>{result.program} · {result.academicyear} · Semester {result.semester} · Section {result.section}</Typography>
    </Box>
    <Stack spacing={1.5} sx={{ p: 3 }}>
      {[['Registration number', result.regno], ['Login email', result.email], ['Password', result.password]].map(([l, v]) => <Stack key={l} direction="row" alignItems="center" sx={{ p: 1.5, borderRadius: '14px', bgcolor: '#f8fafc', border: '1px solid #e6eaf2' }}>
        <Box sx={{ flex: 1 }}><Typography variant="caption" color="text.secondary">{l}</Typography><Typography sx={{ fontWeight: 800, fontFamily: l === 'Password' ? 'monospace' : undefined, fontSize: '17px !important' }} component="div">{v}</Typography></Box>
        <Tooltip title="Copy"><IconButton onClick={() => navigator.clipboard?.writeText(v)} aria-label={`Copy ${l}`}><ContentCopy fontSize="small" /></IconButton></Tooltip>
      </Stack>)}
      {result.alternateemail && <Alert severity="info" sx={{ borderRadius: '12px' }}>The lead's email {result.alternateemail} was saved as the student's alternate email.</Alert>}
      <Typography variant="body2" color="text.secondary">{result.ledgerupdated} Student ledger row{result.ledgerupdated === 1 ? '' : 's'} now carry {result.regno}. {result.createdfields.length ? `${result.createdfields.length} lead fields with no matching student column were added to the student record.` : ''}</Typography>
      <AwardResults list={result.awards} />
      <Alert severity="warning" sx={{ borderRadius: '12px' }}>Note the password now; it is shown only once.</Alert>
      <Button variant="contained" onClick={onClose} sx={{ alignSelf: 'flex-end' }}>Done</Button>
    </Stack>
  </Dialog>;
  return <Dialog open onClose={busy ? undefined : onClose} fullWidth maxWidth="sm" PaperProps={{ sx: { borderRadius: '22px' } }}>
    <Box sx={{ p: 3 }}>
      <Stack direction="row" alignItems="center" gap={1.5} sx={{ mb: 2 }}>
        <Avatar sx={{ bgcolor: alpha('#059669', 0.12), color: '#059669' }}><HowToReg /></Avatar>
        <Box sx={{ flex: 1 }}><Typography component="div" sx={{ fontSize: '19px !important', fontWeight: 800 }}>Admit {lead.name}</Typography><Typography variant="body2" color="text.secondary">Creates the student login with every lead detail and education record.</Typography></Box>
      </Stack>
      <Stack spacing={2}>
        <TextField select size="small" label="Program" value={form.program} onChange={e => set({ program: e.target.value })} disabled={!paid.length} helperText={paid.length ? 'Programs whose fees are fully paid' : 'No program has its fees fully paid'}>
          {paid.map(p => <MenuItem key={`${p.academicyear}|${p.programcode}`} value={`${p.academicyear}|${p.programcode}`}>{p.program} ({p.programcode}) · {p.academicyear} · paid {inr(p.paidamount)}</MenuItem>)}
        </TextField>
        <Box>
          <Typography variant="body2" sx={{ fontWeight: 700, mb: 0.75 }}>Registration number</Typography>
          <ToggleButtonGroup exclusive size="small" value={form.regnomode} onChange={(_, v) => v && set({ regnomode: v })} sx={{ mb: 1.25 }}>
            <ToggleButton value="auto" sx={{ textTransform: 'none', px: 2 }}><AutoAwesome fontSize="small" sx={{ mr: 0.75 }} />Automatic</ToggleButton>
            <ToggleButton value="manual" sx={{ textTransform: 'none', px: 2 }}><EditNote fontSize="small" sx={{ mr: 0.75 }} />Enter manually</ToggleButton>
          </ToggleButtonGroup>
          {form.regnomode === 'auto' ? <Stack direction="row" gap={1.5} alignItems="center">
            <TextField size="small" label="Prefix (optional)" value={form.prefix} onChange={e => set({ prefix: e.target.value })} sx={{ flex: 1 }} />
            <Box sx={{ px: 2, py: 1, borderRadius: '12px', bgcolor: alpha('#4f46e5', 0.08), minWidth: 150, textAlign: 'center' }}><Typography variant="caption" color="text.secondary" component="div">Next number</Typography><Typography sx={{ fontWeight: 800, color: '#4f46e5' }} component="div" data-testid="regno-preview">{preview || '—'}</Typography></Box>
          </Stack> : <TextField size="small" fullWidth required label="Registration number" value={form.regno} onChange={e => set({ regno: e.target.value })} error={error?.code === 'REGNO_EXISTS'} />}
        </Box>
        <TextField size="small" label="Student login email" value={form.email} onChange={e => set({ email: e.target.value })} error={emailTaken} focused={emailTaken || undefined}
          helperText={emailTaken ? `Already used in this institution. Enter a new email; ${lead.email} will be kept as the alternate email.` : form.email.trim().toLowerCase() !== String(lead.email || '').toLowerCase() ? `The lead's email ${lead.email} will be saved as the alternate email, and the ledger will use the new one.` : 'Used to sign in; also set on the Student ledger rows'} />
        <Stack direction="row" gap={2}>
          <TextField size="small" label="Semester" value={form.semester} onChange={e => set({ semester: e.target.value })} fullWidth />
          <TextField size="small" label="Section" value={form.section} onChange={e => set({ section: e.target.value })} fullWidth />
        </Stack>
        <Stack direction="row" gap={2}>
          <TextField size="small" label="Admission year" value={form.admissionyear} onChange={e => set({ admissionyear: e.target.value })} placeholder={academicyear} fullWidth helperText="Empty = academic year" />
          <TextField size="small" label="Department" value={form.department} onChange={e => set({ department: e.target.value })} fullWidth helperText="Empty = from the program" />
        </Stack>
        <NewAwardPicker rules={awards} value={chosen} onChange={setChosen} />{awardNote && <Alert severity="info" sx={{ borderRadius: '12px' }}>{awardNote}</Alert>}
        {error && <Alert severity={emailTaken ? 'warning' : 'error'} sx={{ borderRadius: '12px' }}>{error.message}</Alert>}
        {busy && <LinearProgress />}
        <Stack direction="row" gap={1} justifyContent="flex-end">
          <Button onClick={onClose} disabled={busy}>Cancel</Button>
          <Button variant="contained" color="success" size="large" onClick={submit} startIcon={<HowToReg />} disabled={busy || !form.program || (form.regnomode === 'manual' && !form.regno.trim()) || !form.email.trim()} sx={{ borderRadius: '12px' }}>Admit student</Button>
        </Stack>
      </Stack>
    </Box>
  </Dialog>;
}

/* ---------- lead details ---------- */
function Panel({ title, icon: Icon, color, state, children }) {
  return <Box sx={{ borderRadius: '16px', border: '1px solid #e6eaf2', bgcolor: '#fff', overflow: 'hidden' }} role="group" aria-label={title}>
    <Stack direction="row" alignItems="center" gap={1.25} sx={{ px: 2, py: 1.25, bgcolor: alpha(color, 0.05), borderBottom: '1px solid #eef2f7' }}>
      <Box sx={{ width: 30, height: 30, borderRadius: '9px', display: 'grid', placeItems: 'center', bgcolor: alpha(color, 0.14), color }}><Icon sx={{ fontSize: 18 }} /></Box>
      <Typography component="div" sx={{ fontWeight: 800, flex: 1 }}>{title}</Typography>{state && <Pill value={state} />}
    </Stack>
    <Box sx={{ p: 2 }}>{children}</Box>
  </Box>;
}

function ProfileVerify({ lead, profile, onChanged }) {
  const [remarks, setRemarks] = useState(profile.remarks || ''), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const save = async verified => {
    setBusy(true); setError('');
    try { const r = await ep1.post(`${root}/lead/${lead._id}/verify-profile`, { ...scope(), verified, remarks }); onChanged(r.data.message); }
    catch (e) { setError(msg(e, 'Unable to save')); } finally { setBusy(false); }
  };
  return <Stack spacing={1.5}>
    <Box><Stack direction="row" justifyContent="space-between"><Typography variant="body2" sx={{ fontWeight: 700 }}>Profile completeness</Typography><Typography variant="body2" sx={{ fontWeight: 800 }}>{profile.done}/{profile.total}</Typography></Stack>
      <LinearProgress variant="determinate" value={(profile.done / profile.total) * 100} color={profile.complete ? 'success' : 'warning'} sx={{ height: 8, borderRadius: 4, mt: 0.75 }} /></Box>
    {profile.missing.length > 0 && <Alert severity="warning" sx={{ borderRadius: '12px' }}>Missing: {profile.missing.join(', ')}. Fill them in the lead edit screen.</Alert>}
    {profile.verified ? <Alert severity="success" icon={<Verified />} sx={{ borderRadius: '12px' }} action={lead.admitted !== 'Yes' && <Button color="inherit" size="small" disabled={busy} onClick={() => save(false)}>Undo</Button>}>Verified by {profile.verifiedby} on {day(profile.verifiedat)}{profile.remarks ? ` · ${profile.remarks}` : ''}</Alert>
      : <Stack direction={{ xs: 'column', sm: 'row' }} gap={1}>
        <TextField size="small" label="Remarks (optional)" value={remarks} onChange={e => setRemarks(e.target.value)} sx={{ flex: 1 }} />
        <Button variant="contained" startIcon={busy ? <CircularProgress size={16} color="inherit" /> : <Verified />} disabled={busy || !profile.complete} onClick={() => save(true)} sx={{ borderRadius: '12px' }}>Verify profile</Button>
      </Stack>}
    {error && <Alert severity="error">{error}</Alert>}
  </Stack>;
}

export function LeadDialog({ id, onClose, onChanged }) {
  const [state, setState] = useState({ loading: true }), [tab, setTab] = useState(0), [revision, setRevision] = useState(0), [admitting, setAdmitting] = useState(false), [toast, setToast] = useState('');
  useEffect(() => {
    const c = new AbortController();
    setState(s => ({ ...s, loading: true }));
    ep1.get(`${root}/lead/${id}`, { params: scope(), signal: c.signal }).then(r => setState({ loading: false, ...r.data })).catch(e => { if (!c.signal.aborted) setState({ loading: false, error: msg(e, 'Unable to open the lead') }); });
    return () => c.abort();
  }, [id, revision]);
  const changed = text => { setToast(text); setRevision(v => v + 1); onChanged(); };
  const lead = state.lead, admitted = lead?.admitted === 'Yes';
  const ready = state.bucket === 'ready';
  return <Dialog open onClose={onClose} fullWidth maxWidth="lg" PaperProps={{ sx: { borderRadius: '22px', overflow: 'hidden' } }}>
    <Box sx={{ px: 3, py: 2.25, color: '#fff', background: 'linear-gradient(120deg, #1e1b4b, #4f46e5 55%, #0d9488)' }}>
      <Stack direction="row" alignItems="center" gap={2}>
        <Avatar src={lead?.photo || undefined} sx={{ width: 56, height: 56, bgcolor: 'rgba(255,255,255,.18)', color: '#fff', fontWeight: 800 }}>{initials(lead?.name)}</Avatar>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography component="div" sx={{ fontSize: '22px !important', fontWeight: 800 }} noWrap>{lead?.name || 'Lead'}</Typography>
          <Typography variant="body2" sx={{ opacity: 0.88 }} noWrap>{[lead?.email, lead?.phone, lead?.counsellorname && `Counsellor ${lead.counsellorname}`].filter(Boolean).join(' · ')}</Typography>
        </Box>
        {admitted ? <Chip icon={<School sx={{ color: '#fff !important' }} />} label={`Admitted · ${lead.regno}`} sx={{ bgcolor: 'rgba(255,255,255,.2)', color: '#fff', fontWeight: 800 }} />
          : <Button variant="contained" color="success" startIcon={<HowToReg />} disabled={!ready} onClick={() => setAdmitting(true)} sx={{ borderRadius: '12px', boxShadow: 'none' }}>Admit</Button>}
        <IconButton onClick={onClose} sx={{ color: '#fff' }} aria-label="Close"><Close /></IconButton>
      </Stack>
      {state.fee && <Stack direction="row" gap={1} sx={{ mt: 1.5 }} flexWrap="wrap">
        {[['Fees', state.fee.state], ['Documents', state.docs.state], ['Profile', state.profile.verified ? 'Verified' : state.profile.complete ? 'Pending' : 'Incomplete']].map(([l, v]) => <Chip key={l} size="small" label={`${l}: ${v}`} sx={{ bgcolor: 'rgba(255,255,255,.16)', color: '#fff', fontWeight: 700 }} icon={['Paid', 'Verified'].includes(v) ? <CheckCircle sx={{ color: '#6ee7b7 !important' }} /> : <HourglassTop sx={{ color: '#fde68a !important' }} />} />)}
      </Stack>}
    </Box>
    <DialogContent sx={{ p: 0, bgcolor: '#f8fafc' }}>
      {state.loading && <LinearProgress />}
      {state.error && <Alert severity="error" sx={{ m: 3 }}>{state.error}</Alert>}
      {lead && <>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ px: 2, bgcolor: '#fff', borderBottom: '1px solid #e6eaf2', '& .MuiTab-root': { textTransform: 'none', fontWeight: 700 } }} variant="scrollable">
          <Tab label="Admission checklist" /><Tab label="Payments & ledger" /><Tab label="Profile details" />
        </Tabs>
        <Box sx={{ p: { xs: 2, md: 3 } }}>
          {tab === 0 && <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>
            <Panel title="Program fees" icon={AccountBalanceWallet} color="#059669" state={state.fee.state}>
              {!state.fee.programs.length && <Typography color="text.secondary">No programs interested on this lead.</Typography>}
              <Stack spacing={1.5}>{state.fee.programs.map(p => <Box key={`${p.academicyear}${p.programcode}`} sx={{ p: 1.5, borderRadius: '12px', border: '1px solid #eef2f7' }}>
                <Stack direction="row" alignItems="center" gap={1}><Typography sx={{ fontWeight: 800, flex: 1 }}>{p.program} <Typography component="span" variant="caption" color="text.secondary">{p.programcode} · {p.academicyear}</Typography></Typography><Pill value={p.state} /></Stack>
                <Stack direction="row" gap={2} sx={{ mt: 0.75 }}>{[['Paid', p.paidamount, '#059669'], ['Due', p.dueamount, '#dc2626'], ['Upcoming', p.upcoming, '#64748b']].map(([l, v, c]) => <Box key={l}><Typography variant="caption" color="text.secondary">{l}</Typography><Typography sx={{ fontWeight: 800, color: c }} component="div">{inr(v)}</Typography></Box>)}</Stack>
                {p.items?.length > 0 && <Table size="small" sx={{ mt: 1, ...cellReset }}><TableBody>{p.items.map(i => <TableRow key={i.feeid}><TableCell>{i.feeitem || i.feegroup}<Typography variant="caption" color="text.secondary" component="div">Sem {i.semester || '—'} · due {day(i.duedate) || '—'}</Typography></TableCell><TableCell>{inr(i.amount)}</TableCell><TableCell><Pill value={i.status} /></TableCell></TableRow>)}</TableBody></Table>}
                {p.error && <Typography variant="caption" color="error">{p.error}</Typography>}
              </Box>)}</Stack>
            </Panel>
            <Panel title="Documents" icon={Description} color="#d97706" state={state.docs.state}>
              {!state.docs.list.length ? <Typography color="text.secondary">No documents uploaded yet.</Typography>
                : <Stack spacing={1}>{state.docs.list.map(d => <Stack key={d.url} direction="row" gap={1} alignItems="center" sx={{ p: 1.25, borderRadius: '12px', border: '1px solid #eef2f7' }}>
                  <Description sx={{ color: '#4f46e5' }} />
                  <Box sx={{ flex: 1, minWidth: 0 }}><Typography component="a" href={d.url} target="_blank" rel="noopener noreferrer" sx={{ fontWeight: 700, color: '#2563eb', display: 'block' }} noWrap>{d.documentname || d.title}</Typography>
                    <Typography variant="caption" color="text.secondary" component="div">{d.step ? `Step ${d.step}` : d.remarks || day(d.uploadedat)}</Typography></Box>
                  <Pill value={d.status} />
                  {d.requestid && <Tooltip title="Open in Document approvals"><IconButton size="small" component="a" href={`/crm2-doc-approvals?request=${d.requestid}`} target="_blank" aria-label={`Review ${d.documentname}`}><OpenInNew fontSize="small" /></IconButton></Tooltip>}
                </Stack>)}</Stack>}
            </Panel>
            <Panel title="Profile verification" icon={AssignmentInd} color="#7c3aed" state={state.profile.verified ? 'Verified' : state.profile.complete ? 'Pending' : 'Missing'}>
              <ProfileVerify lead={lead} profile={state.profile} onChanged={changed} />
            </Panel>
            <Panel title={admitted ? 'Student record' : 'Ready to admit?'} icon={admitted ? School : HowToReg} color="#2563eb">
              {admitted ? <Stack spacing={0.75}>{[['Registration number', lead.regno], ['Login email', lead.studentemail || lead.email], ['Program', `${lead.admittedprogram} (${lead.admittedprogramcode}) · ${lead.admittedacademicyear}`], ['Admitted', `${day(lead.admittedat)} by ${lead.admittedbyname || lead.admittedby}`]].map(([l, v]) => <Stack key={l} direction="row" gap={1}><Typography variant="body2" color="text.secondary" sx={{ width: 150 }}>{l}</Typography><Typography variant="body2" sx={{ fontWeight: 700 }}>{v}</Typography></Stack>)}</Stack>
                : <Stack spacing={1}>
                  {[['Program fees fully paid', state.fee.paid], ['Documents submitted and verified', state.docs.verified], ['Profile complete', state.profile.complete], ['Profile verified', state.profile.verified]].map(([l, ok]) => <Stack key={l} direction="row" gap={1} alignItems="center">{ok ? <CheckCircle sx={{ color: '#059669' }} /> : <HourglassTop sx={{ color: '#d97706' }} />}<Typography variant="body2" sx={{ fontWeight: 600 }}>{l}</Typography></Stack>)}
                  <Button variant="contained" color="success" startIcon={<HowToReg />} disabled={!ready} onClick={() => setAdmitting(true)} sx={{ alignSelf: 'flex-start', mt: 1, borderRadius: '12px' }}>Admit student</Button>
                </Stack>}
            </Panel>
          </Box>}
          {tab === 1 && <Stack spacing={2}>
            <Panel title="Lead payments" icon={AccountBalanceWallet} color="#059669">
              {!state.payments.length ? <Typography color="text.secondary">No payments.</Typography> : <Table size="small" sx={cellReset}><TableHead><TableRow><TableCell>Purpose</TableCell><TableCell>Amount</TableCell><TableCell>Mode</TableCell><TableCell>Receipt</TableCell><TableCell>Status</TableCell></TableRow></TableHead>
                <TableBody>{state.payments.map(p => <TableRow key={p._id}><TableCell>{p.purpose}<Typography variant="caption" color="text.secondary" component="div">{day(p.paiddate || p.createdAt)}</Typography></TableCell><TableCell>{inr(p.amount)}</TableCell><TableCell>{p.mode}{p.method ? ` · ${p.method}` : ''}</TableCell><TableCell>{p.receiptno || '—'}</TableCell><TableCell><Pill value={p.status} color={p.status === 'Paid' ? '#059669' : undefined} /></TableCell></TableRow>)}</TableBody></Table>}
            </Panel>
            <Panel title="Student ledger" icon={BadgeIcon} color="#2563eb">
              {!state.ledger.length ? <Typography color="text.secondary">No ledger rows yet.</Typography> : <Table size="small" sx={cellReset}><TableHead><TableRow><TableCell>Fee</TableCell><TableCell>Paid</TableCell><TableCell>Concession</TableCell><TableCell>Reg. no</TableCell><TableCell>Paid on</TableCell></TableRow></TableHead>
                <TableBody>{state.ledger.map(l => <TableRow key={l._id}><TableCell>{l.feeitem}<Typography variant="caption" color="text.secondary" component="div">{l.feegroup} · {l.programcode} · Sem {l.semester || '—'}</Typography></TableCell><TableCell>{inr(l.paid)}</TableCell><TableCell>{inr(l.concession)}</TableCell><TableCell>{l.regno}</TableCell><TableCell>{day(l.paiddate)}</TableCell></TableRow>)}</TableBody></Table>}
            </Panel>
          </Stack>}
          {tab === 2 && <Panel title="Profile details" icon={AssignmentInd} color="#7c3aed">
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(3, 1fr)' }, gap: 1.5 }}>
              {[['Gender', 'gender'], ['Nationality', 'nationality'], ['Category', 'category'], ["Father's name", 'fathername'], ["Mother's name", 'mothername'], ['Guardian', 'guardianname'], ['Address', 'address'], ['City', 'city'], ['State', 'state'], ['PIN code', 'pincode'], ['Class 12 marks', '12thmarks'], ['Class 12 board', '12thboard'], ['Class 10 marks', '10thmarks'], ['Class 10 board', '10thboard'], ['Fee category', 'feecategory'], ['Quota', 'quota']].map(([l, k]) => <Box key={k}><Typography variant="caption" color="text.secondary">{l}</Typography><Typography sx={{ fontWeight: 600 }} component="div">{lead[k] ?? '—'}</Typography></Box>)}
            </Box>
            {(lead.education || []).length > 0 && <><Divider sx={{ my: 2 }} /><Typography sx={{ fontWeight: 800, mb: 1 }}>Education records</Typography>
              <Table size="small" sx={cellReset}><TableHead><TableRow><TableCell>Level</TableCell><TableCell>Institution</TableCell><TableCell>Board</TableCell><TableCell>Year</TableCell><TableCell>Marks / grade</TableCell><TableCell>Subjects</TableCell></TableRow></TableHead>
                <TableBody>{lead.education.map((e, i) => <TableRow key={i}><TableCell>{e.level}</TableCell><TableCell>{e.institution}</TableCell><TableCell>{e.board}</TableCell><TableCell>{e.passingyear}</TableCell><TableCell>{[e.marks, e.grade].filter(v => v !== undefined && v !== null && v !== '').join(' / ')}</TableCell><TableCell>{(e.subjects || []).map(s => s.subject).join(', ')}</TableCell></TableRow>)}</TableBody></Table></>}
            <Button size="small" component="a" href={`/crm2-lead-edit-2?id=${lead._id}`} target="_blank" endIcon={<OpenInNew />} sx={{ mt: 2 }}>Edit lead</Button>
          </Panel>}
        </Box>
      </>}
    </DialogContent>
    {admitting && state.fee && <AdmitDialog detail={state} onClose={() => setAdmitting(false)} onAdmitted={text => { setToast(text); setRevision(v => v + 1); onChanged(); }} />}
    <Snackbar open={!!toast} autoHideDuration={4500} onClose={() => setToast('')} message={toast} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }} />
  </Dialog>;
}

/* ---------- page ---------- */
function DashboardContent() {
  const [params, setParams] = useSearchParams();
  const year = params.get('year') || '', stageKey = params.get('stage') || '', leadId = params.get('lead') || '';
  const nav = useCallback(next => { const p = new URLSearchParams(params); for (const [k, v] of Object.entries(next)) { if (v) p.set(k, v); else p.delete(k); } setParams(p); }, [params, setParams]);
  const [state, setState] = useState({ loading: true, rows: [], counts: {}, years: [] }), [revision, setRevision] = useState(0);
  useEffect(() => {
    const c = new AbortController();
    setState(s => ({ ...s, loading: true, error: '' }));
    ep1.get(`${root}/dashboard`, { params: { ...scope(), academicyear: year }, signal: c.signal }).then(r => setState({ loading: false, ...r.data }))
      .catch(e => { if (!c.signal.aborted) setState(s => ({ ...s, loading: false, error: msg(e, 'Unable to load the dashboard') })); });
    return () => c.abort();
  }, [year, revision]);
  const refresh = useCallback(() => setRevision(v => v + 1), []);
  const stage = STAGES.find(s => s.key === stageKey);
  const total = state.rows.length || 0;
  return <Stack spacing={3} sx={{ p: { xs: 2, md: 3 }, minWidth: 0, ...inputScope }}>
    <Box sx={{ borderRadius: '24px', p: { xs: 2.5, md: 3.5 }, color: '#fff', position: 'relative', overflow: 'hidden', background: 'linear-gradient(120deg, #0f172a, #312e81 45%, #0d9488)' }}>
      <Box sx={{ position: 'absolute', right: -70, top: -70, width: 260, height: 260, borderRadius: '50%', bgcolor: 'rgba(255,255,255,.07)' }} />
      <Stack direction={{ xs: 'column', md: 'row' }} gap={2} alignItems={{ md: 'center' }} sx={{ position: 'relative' }}>
        <Box sx={{ flex: 1 }}>
          <Typography sx={{ opacity: 0.85 }}>Hello{global1.name ? `, ${global1.name}` : ''}</Typography>
          <Typography component="div" sx={{ fontSize: { xs: '24px !important', md: '30px !important' }, fontWeight: 800, lineHeight: 1.2 }}>Admission officer dashboard</Typography>
          <Typography sx={{ opacity: 0.85, mt: 0.5 }}>Admit leads whose program fees are paid and whose documents and profile are verified.</Typography>
        </Box>
        <Stack direction="row" gap={1} alignItems="center">
          <TextField select size="small" label="Academic year" value={year} onChange={e => nav({ year: e.target.value })} sx={{ minWidth: 170, '& .MuiOutlinedInput-root': { bgcolor: '#fff' } }}>
            <MenuItem value="">All years</MenuItem>{(state.years || []).map(y => <MenuItem key={y} value={y}>{y}</MenuItem>)}
          </TextField>
          <Tooltip title="Refresh"><span><IconButton onClick={refresh} disabled={state.loading} sx={{ color: '#fff', bgcolor: 'rgba(255,255,255,.12)' }}><Refresh /></IconButton></span></Tooltip>
        </Stack>
      </Stack>
      {total > 0 && <Box sx={{ mt: 2.5, display: 'flex', height: 10, borderRadius: 5, overflow: 'hidden', bgcolor: 'rgba(255,255,255,.12)', position: 'relative' }} aria-label="Stage distribution">
        {STAGES.map(s => (state.counts[s.key] ? <Tooltip key={s.key} title={`${s.title}: ${state.counts[s.key]}`}><Box sx={{ width: `${(state.counts[s.key] / total) * 100}%`, bgcolor: s.color }} /></Tooltip> : null))}
      </Box>}
    </Box>
    {state.loading && <LinearProgress sx={{ borderRadius: 2 }} />}
    {state.error && <Alert severity="error" action={<Button onClick={refresh} startIcon={<Replay />}>Retry</Button>}>{state.error}</Alert>}
    {state.truncated && <Alert severity="info">Showing the 1,000 most recently updated leads. Pick an academic year to narrow down.</Alert>}
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(5, 1fr)' }, gap: 2 }}>
      {STAGES.map(s => {
        const n = state.counts[s.key] || 0, rows = state.rows.filter(r => r.bucket === s.key);
        return <Card key={s.key} elevation={0} sx={{ borderRadius: '20px', border: '1px solid', borderColor: alpha(s.color, 0.22), boxShadow: `0 12px 30px ${alpha(s.color, 0.08)}`, transition: 'transform .15s', '&:hover': { transform: 'translateY(-3px)' } }}>
          <CardActionArea onClick={() => nav({ stage: s.key })} sx={{ p: 2.25, height: '100%' }} aria-label={s.title}>
            <Stack spacing={1.5}>
              <Stack direction="row" alignItems="center" justifyContent="space-between"><Avatar variant="rounded" sx={{ borderRadius: '14px', bgcolor: alpha(s.color, 0.12), color: s.color }}><s.icon /></Avatar>
                <Typography variant="caption" sx={{ fontWeight: 800, color: s.color }}>{total ? Math.round((n / total) * 100) : 0}%</Typography></Stack>
              <Box><Big color={s.color}>{fmt(n)}</Big><Typography sx={{ fontWeight: 800 }}>{s.title}</Typography><Typography variant="caption" color="text.secondary" component="div">{s.hint}</Typography></Box>
              <Stack direction="row" sx={{ '& .MuiAvatar-root': { width: 28, height: 28, fontSize: 11, border: '2px solid #fff', ml: -0.75 }, pl: 0.75 }}>
                {rows.slice(0, 5).map(r => <Avatar key={r._id} src={r.photo || undefined} sx={{ bgcolor: alpha(s.color, 0.2), color: s.color, fontWeight: 800 }}>{initials(r.name)}</Avatar>)}
                {rows.length > 5 && <Avatar sx={{ bgcolor: '#f1f5f9', color: '#64748b' }}>+{rows.length - 5}</Avatar>}
              </Stack>
            </Stack>
          </CardActionArea>
        </Card>;
      })}
    </Box>
    {!state.loading && !state.error && !total && <Stack alignItems="center" spacing={1} sx={{ py: 6, borderRadius: '22px', border: '2px dashed #e2e8f0', bgcolor: '#fff' }}>
      <School sx={{ fontSize: 52, color: '#c7d2fe' }} /><Typography sx={{ fontWeight: 800 }}>No leads with fee payments yet</Typography>
      <Typography variant="body2" color="text.secondary" textAlign="center" sx={{ maxWidth: 480 }}>Leads appear here once they pay program fees (lead portal or Student ledger). The application fee alone does not count.</Typography>
    </Stack>}
    {stage && <StageDialog key={stage.key} stage={stage} rows={state.rows.filter(r => r.bucket === stage.key)} onClose={() => nav({ stage: '' })} onOpenLead={id => nav({ lead: id })} onBulkDone={refresh} />}
    {leadId && <LeadDialog key={leadId} id={leadId} onClose={() => nav({ lead: '' })} onChanged={refresh} />}
  </Stack>;
}

export default function Crm2AdmissionOfficeDashboard() {
  return <MenuPageShell title="Admission officer dashboard"><FieldTheme><DashboardContent /></FieldTheme></MenuPageShell>;
}
