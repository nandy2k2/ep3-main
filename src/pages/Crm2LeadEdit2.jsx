// New CRM 2 lead edit screen (/crm2-lead-edit-2?id=...; no id = new lead; mode=my&dashboardyear=... from the counselor dashboard).
// Used by Lead Master, the counselor dashboard, CRM 2 Admin Dashboard 2 and the lead details view.
// Keeps the original lead flow: same lead-editor load, duplicate check, stage-by-stage save (/api/v2/crm2/leads/save
// with wizardstep) and the original Applications, Interactions, Tasks/Notes and Documents components.
// New on top: a prominent Login card (username, view / change password) and Payments (record manually, or a QR / link
// the lead opens to pay online) via /api/v2/crm2-lead-admin.
import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Alert, Autocomplete, Avatar, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Grid,
  IconButton, InputAdornment, LinearProgress, Link, List, ListItemButton, ListItemIcon, ListItemText, MenuItem, Snackbar, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Tooltip, Typography
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import {
  AccountCircle, Add, ArrowBack, AutoAwesome, Cancel, CheckCircle, Close, ContentCopy, CurrencyRupee, Download, Key, Lock, OpenInNew,
  Payments, QrCode2, Receipt, Refresh, Save, Tune, Visibility, VisibilityOff, WhatsApp, RadioButtonUnchecked,
  Badge as BadgeIcon, PhotoCamera, FamilyRestroom, SupervisorAccount, Home, Diversity3, Campaign, SupportAgent, Handshake, HowToReg, EventAvailable,
  School, MenuBook, WorkOutline, Accessible, ContactPhone, Fingerprint, Map as MapIcon, Savings, Settings, Notes, Apps
} from '@mui/icons-material';
import { FieldTheme, inputScope } from './crm2FieldTheme';
import QRCode from 'qrcode';
import ep1 from '../api/ep1';
import global1 from './global1';
import MenuPageShell from './MenuPageShell';
import LeadFeeDesk, { LeadReceipt, candidateReceipt, paymentReceipt } from './Crm2LeadFeeDesk';
import { RemoteChoice, LeadDocuments, FileUpload, fieldLabel, crmDetailMasters, crmMasterFields, crm2Masters, orderFamilyFields, leadStages } from './Crm2Pages';
import Crm2Applications from './Crm2Applications';
import Crm2Interactions from './Crm2Interactions';
import Crm2ProgramsInterested from './Crm2ProgramsInterested';
import Crm2Education from './Crm2Education';
import { Crm2LeadRecords } from './Crm2LeadRecords';
import { LeadInputHistory } from './Crm2MailPages';
import { makePassword } from './UserManagementDashboard';
import { LeadDocumentApprovals } from './Crm2DocApprovalInbox';
import { LeadEmailButton, escHtml } from './Crm2LeadEmail';

const crm = '/api/v2/crm2', admin = '/api/v2/crm2-lead-admin';
const scope = () => ({ colid: global1.colid, user: global1.user || global1.email, token: global1.token });
const text = v => String(v ?? '').trim();
const messageOf = e => e?.response?.data?.message || e?.message || 'Something went wrong';
const inr = v => `₹${Number(v || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const day = v => (v ? new Date(v).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '');
const dateInput = v => (v ? String(v).slice(0, 10) : '');
const copy = v => navigator.clipboard?.writeText(String(v || '')).catch(() => {});
const initials = n => text(n).split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase()).join('') || '?';
export const payUrl = token => `${window.location.origin}/crm2-lead-pay?token=${token}`;
const WIZARD = leadStages.slice(0, 7);
const SECTIONS = [...WIZARD, 'Programs interested', 'Applications', 'Payments', 'Fees', 'Interactions', 'Tasks & notes', 'History'];
const STATUS_COLOR = { Paid: '#059669', Pending: '#d97706', Cancelled: '#64748b', Expired: '#64748b', Failed: '#dc2626' };
const card = (color = '#2563eb') => ({ p: { xs: 2, md: 2.5 }, borderRadius: '18px', border: '1px solid', borderColor: alpha(color, 0.22), bgcolor: 'background.paper', boxShadow: `0 10px 30px ${alpha(color, 0.08)}` });

/* ---------- login ---------- */
export const LoginPanel = memo(function LoginPanel({ lead }) {
  const [info, setInfo] = useState(null), [username, setUsername] = useState(''), [password, setPassword] = useState('');
  const [shown, setShown] = useState(null), [showNew, setShowNew] = useState(true), [busy, setBusy] = useState(false), [msg, setMsg] = useState(null);
  const load = useCallback(() => ep1.get(`${admin}/lead/${lead._id}/login`, { params: scope() }).then(r => { setInfo(r.data); setUsername(r.data.username || ''); }).catch(e => setMsg({ s: 'error', t: messageOf(e) })), [lead._id]);
  useEffect(() => { load(); }, [load]);
  const reveal = async () => {
    if (shown !== null) { setShown(null); return; }
    try { const r = await ep1.post(`${admin}/lead/${lead._id}/credentials`, scope()); setShown(r.data.password ?? ''); } catch (e) { setMsg({ s: 'error', t: messageOf(e) }); }
  };
  const save = async () => {
    setBusy(true); setMsg(null);
    try {
      const r = await ep1.post(`${admin}/lead/${lead._id}/login`, { ...scope(), username, ...(password ? { password } : {}) });
      setInfo(r.data); setUsername(r.data.username || ''); setMsg({ s: 'success', t: r.data.message });
      if (password) setShown(password); setPassword('');
    } catch (e) { setMsg({ s: 'error', t: messageOf(e) }); } finally { setBusy(false); }
  };
  const loginName = text(username) || info?.email || lead.email;
  const portal = `${window.location.origin}/lead-login`;
  const visible = shown !== null ? shown : '';
  const share = `Your admission portal login\nLink: ${portal}\nUsername: ${loginName}${visible ? `\nPassword: ${visible}` : ''}`;
  const phone = text(lead.phone).replace(/\D/g, '');
  const dirty = text(username).toLowerCase() !== text(info?.username).toLowerCase() || !!password;
  return (
    <Box sx={{ ...card('#7c3aed'), background: `linear-gradient(160deg, ${alpha('#7c3aed', 0.07)}, #fff 55%)` }} aria-label="Lead portal login">
      <Stack direction="row" alignItems="center" gap={1.25} sx={{ mb: 2 }}>
        <Avatar sx={{ bgcolor: alpha('#7c3aed', 0.14), color: '#6d28d9' }}><Key /></Avatar>
        <Box sx={{ flex: 1 }}><Typography sx={{ fontWeight: 800, fontSize: '18px !important' }}>Login &amp; access</Typography><Typography variant="caption" color="text.secondary">What the lead uses to sign in to the admission portal</Typography></Box>
        <Chip size="small" label={info?.password === 'Set' ? 'Password set' : info?.password === 'Encrypted' ? 'Password hidden' : 'No password'} sx={{ fontWeight: 700, bgcolor: alpha(info?.password === 'Not set' ? '#d97706' : '#059669', 0.12), color: info?.password === 'Not set' ? '#b45309' : '#047857' }} />
      </Stack>
      {!info ? <LinearProgress /> : <Stack spacing={2}>
        <TextField label="Username" value={username} onChange={e => setUsername(e.target.value)} placeholder={info.email} helperText={`Leave empty to sign in with email (${info.email})`}
          InputProps={{ startAdornment: <InputAdornment position="start"><AccountCircle /></InputAdornment>, endAdornment: <InputAdornment position="end"><Tooltip title="Copy login name"><IconButton onClick={() => copy(loginName)}><ContentCopy fontSize="small" /></IconButton></Tooltip></InputAdornment> }} />
        <Box sx={{ p: 1.75, borderRadius: '14px', bgcolor: alpha('#7c3aed', 0.06), border: '1px dashed', borderColor: alpha('#7c3aed', 0.3) }}>
          <Typography variant="caption" color="text.secondary">Current password</Typography>
          <Stack direction="row" alignItems="center" gap={1}>
            <Typography sx={{ flex: 1, fontWeight: 800, fontSize: '20px !important', fontFamily: shown !== null ? 'monospace' : undefined, letterSpacing: shown !== null ? 0.5 : 4 }} data-testid="current-password">
              {info.password === 'Not set' ? <Box component="span" sx={{ fontSize: 14, letterSpacing: 0, color: 'text.secondary', fontWeight: 600 }}>Not set yet</Box>
                : info.password === 'Encrypted' && shown === null ? '••••••••' : shown !== null ? (shown || '—') : '••••••••'}
            </Typography>
            {info.password !== 'Not set' && <Tooltip title={shown !== null ? 'Hide password' : 'View password'}><IconButton onClick={reveal} aria-label={shown !== null ? 'Hide password' : 'View password'}>{shown !== null ? <VisibilityOff /> : <Visibility />}</IconButton></Tooltip>}
            {shown && <Tooltip title="Copy password"><IconButton onClick={() => copy(shown)}><ContentCopy fontSize="small" /></IconButton></Tooltip>}
          </Stack>
          {info.password === 'Encrypted' && shown === '' && <Typography variant="caption" color="warning.main">This password was saved before viewing was possible. Set a new one to be able to view it.</Typography>}
        </Box>
        <TextField label="Set a new password" value={password} onChange={e => setPassword(e.target.value)} type={showNew ? 'text' : 'password'} autoComplete="new-password"
          helperText={password && password.length < 8 ? 'At least 8 characters' : 'The lead must use the new password after you save'} error={!!password && password.length < 8}
          InputProps={{ startAdornment: <InputAdornment position="start"><Lock fontSize="small" /></InputAdornment>, endAdornment: <InputAdornment position="end">
            <Tooltip title="Generate a 12-character password"><IconButton onClick={() => { setPassword(makePassword()); setShowNew(true); }} aria-label="Generate password"><AutoAwesome fontSize="small" /></IconButton></Tooltip>
            <IconButton onClick={() => setShowNew(v => !v)} aria-label={showNew ? 'Hide new password' : 'Show new password'}>{showNew ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}</IconButton></InputAdornment> }} />
        {msg && <Alert severity={msg.s} onClose={() => setMsg(null)}>{msg.t}</Alert>}
        <Stack direction="row" gap={1} flexWrap="wrap">
          <Button variant="contained" onClick={save} disabled={busy || !dirty || (!!password && password.length < 8)} startIcon={busy ? <CircularProgress size={16} color="inherit" /> : <Save />}
            sx={{ borderRadius: '12px', background: 'linear-gradient(135deg,#7c3aed,#4f46e5)' }}>Save login</Button>
          <Button startIcon={<WhatsApp />} disabled={!phone} component="a" href={`https://wa.me/${phone}?text=${encodeURIComponent(share)}`} target="_blank" rel="noopener noreferrer">Send login</Button>
          <LeadEmailButton lead={lead} start={() => ({ subject: 'Your admission portal login', showlogin: true, html: `<p>Dear {{name}},</p><p>Your admission portal login:</p><p>Username: <b>${escHtml(loginName)}</b>${visible ? `<br>Password: <b>${escHtml(visible)}</b>` : ''}</p><p>Regards,<br>{{institution}}</p>` })} />
        </Stack>
        <Typography variant="caption" color="text.secondary">Portal: <Link href={portal} target="_blank" rel="noopener noreferrer">{portal}</Link>{shown === null && info.password !== 'Not set' ? ' · view the password first to include it when sending' : ''}</Typography>
      </Stack>}
    </Box>
  );
});

/* ---------- payments ---------- */
function QrBox({ payment, lead }) {
  const url = payUrl(payment.token), [img, setImg] = useState('');
  useEffect(() => { let live = true; QRCode.toDataURL(url, { width: 560, margin: 1, errorCorrectionLevel: 'M' }).then(d => { if (live) setImg(d); }).catch(() => setImg('')); return () => { live = false; }; }, [url]);
  const phone = text(lead.phone).replace(/\D/g, '');
  const note = `Please pay ${inr(payment.amount)} for ${payment.purpose}: ${url}`;
  return (
    <Stack alignItems="center" spacing={1.5}>
      <Box sx={{ p: 1.5, borderRadius: '18px', bgcolor: '#fff', boxShadow: '0 12px 30px rgba(15,23,42,.12)' }}>{img ? <Box component="img" src={img} alt="Payment QR code" sx={{ width: 240, height: 240, display: 'block' }} /> : <Box sx={{ width: 240, height: 240, display: 'grid', placeItems: 'center' }}><CircularProgress /></Box>}</Box>
      <Typography sx={{ fontWeight: 800, fontSize: '22px !important' }}>{inr(payment.amount)}</Typography>
      <Typography variant="body2" color="text.secondary" textAlign="center">{payment.purpose}{payment.expiresAt ? ` · valid till ${day(payment.expiresAt)}` : ''}</Typography>
      <TextField size="small" fullWidth value={url} InputProps={{ readOnly: true, endAdornment: <InputAdornment position="end"><Tooltip title="Copy link"><IconButton onClick={() => copy(url)} aria-label="Copy payment link"><ContentCopy fontSize="small" /></IconButton></Tooltip></InputAdornment> }} inputProps={{ 'aria-label': 'Payment link' }} />
      <Stack direction="row" gap={1} flexWrap="wrap" justifyContent="center">
        <Button startIcon={<WhatsApp />} disabled={!phone} component="a" href={`https://wa.me/${phone}?text=${encodeURIComponent(note)}`} target="_blank" rel="noopener noreferrer">WhatsApp</Button>
        <LeadEmailButton lead={lead} start={() => ({ subject: `Payment for ${payment.purpose}`, html: `<p>Dear {{name}},</p><p>Please pay <b>${escHtml(inr(payment.amount))}</b> for ${escHtml(payment.purpose)}.</p><p><a href="${escHtml(url)}">Pay now</a></p><p>Regards,<br>{{institution}}</p>` })} />
        <Button startIcon={<Download />} disabled={!img} component="a" href={img} download={`payment-qr-${text(lead.name).replace(/\W+/g, '-') || 'lead'}.png`}>QR image</Button>
        <Button startIcon={<OpenInNew />} component="a" href={url} target="_blank" rel="noopener noreferrer">Open</Button>
      </Stack>
    </Stack>
  );
}
const PURPOSES = ['Application fee', 'Registration fee', 'Admission fee', 'Tuition fee', 'Hostel fee'];
function PaymentForm({ kind, lead, applications, methods, gateway, onDone, onClose }) {
  const [f, setF] = useState({ amount: '', purpose: 'Application fee', applicationid: '', method: 'UPI', reference: '', paiddate: new Date().toISOString().slice(0, 10), notes: '', validdays: 7 });
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [created, setCreated] = useState(null);
  const set = k => e => setF(v => ({ ...v, [k]: e.target.value }));
  const pickApp = id => { const a = applications.find(x => String(x._id) === id); setF(v => ({ ...v, applicationid: id, amount: v.amount || (a?.applicationfeeamount ? String(a.applicationfeeamount) : '') })); };
  const submit = async () => {
    setBusy(true); setError('');
    try {
      const r = await ep1.post(`${admin}/lead/${lead._id}/payments/${kind === 'manual' ? 'manual' : 'link'}`, { ...scope(), ...f });
      onDone(r.data.message, r.data.data); if (kind === 'manual') onClose(); else setCreated(r.data.data);
    } catch (e) { setError(messageOf(e)); } finally { setBusy(false); }
  };
  if (created) return <><DialogContent><QrBox payment={created} lead={lead} /></DialogContent><DialogActions><Button onClick={onClose}>Done</Button></DialogActions></>;
  const online = kind !== 'manual';
  return <>
    <DialogContent>
      <Stack spacing={2} sx={{ pt: 1 }}>
        {online && !gateway?.ready && <Alert severity="warning">Online payment is not set up. Add an active Admin Cashfree configuration, then create the link.</Alert>}
        <TextField label="Amount" type="number" value={f.amount} onChange={set('amount')} required autoFocus InputProps={{ startAdornment: <InputAdornment position="start"><CurrencyRupee fontSize="small" /></InputAdornment>, sx: { fontSize: 22, fontWeight: 800 } }} inputProps={{ min: 1, step: '0.01' }} />
        <Autocomplete freeSolo options={PURPOSES} value={f.purpose} onInputChange={(_, v) => setF(x => ({ ...x, purpose: v }))} renderInput={p => <TextField {...p} label="Payment for" required />} />
        <TextField select label="Link to application (optional)" value={f.applicationid} onChange={e => pickApp(e.target.value)} helperText={f.applicationid ? 'When paid, the amount is added to this application and it is marked paid' : 'Not linked to an application'}>
          <MenuItem value="">Not linked</MenuItem>
          {applications.map(a => <MenuItem key={a._id} value={String(a._id)}>{a.programapplied || a.programcode || 'Application'} {a.academicyear ? `· ${a.academicyear}` : ''} {a.paymentstatus ? `· ${a.paymentstatus}` : ''}</MenuItem>)}
        </TextField>
        {!online && <Grid container spacing={2}>
          <Grid item xs={12} sm={6}><TextField select fullWidth label="Received by" value={f.method} onChange={set('method')}>{methods.map(m => <MenuItem key={m} value={m}>{m}</MenuItem>)}</TextField></Grid>
          <Grid item xs={12} sm={6}><TextField fullWidth type="date" label="Payment date" InputLabelProps={{ shrink: true }} value={f.paiddate} onChange={set('paiddate')} /></Grid>
          <Grid item xs={12}><TextField fullWidth label={f.method === 'Cash' ? 'Reference (optional)' : 'Transaction / cheque / reference no'} value={f.reference} onChange={set('reference')} required={f.method !== 'Cash'} /></Grid>
        </Grid>}
        {online && <TextField select label="Link valid for" value={f.validdays} onChange={set('validdays')}>{[1, 3, 7, 15, 30].map(d => <MenuItem key={d} value={d}>{d} day{d > 1 ? 's' : ''}</MenuItem>)}</TextField>}
        <TextField label="Notes (optional)" value={f.notes} onChange={set('notes')} multiline minRows={2} />
        {error && <Alert severity="error">{error}</Alert>}
      </Stack>
    </DialogContent>
    <DialogActions sx={{ px: 3, pb: 2 }}>
      <Button onClick={onClose}>Cancel</Button>
      <Button variant="contained" onClick={submit} disabled={busy || !(Number(f.amount) >= 1) || !text(f.purpose) || (online && !gateway?.ready)} startIcon={busy ? <CircularProgress size={16} color="inherit" /> : online ? <QrCode2 /> : <Receipt />}
        sx={{ borderRadius: '10px' }}>{online ? 'Create QR & link' : 'Record payment'}</Button>
    </DialogActions>
  </>;
}
// Fee structure of the lead's chosen program (fee configuration + this lead's adjustments). Counselors / admins change an
// item's amount for this lead only (concession, waiver or increase) with a reason; the lead portal then charges the new amount.
const FEE_STATUS = { Due: '#d97706', Upcoming: '#64748b', Paid: '#059669', Waived: '#7c3aed' };
const cellReset = {
  '& td, & th': { color: '#0f172a !important', textAlign: 'left !important', fontSize: '13.5px !important', fontWeight: '400 !important', borderTop: '0 !important' },
  '& th': { color: '#64748b !important', fontWeight: '700 !important', whiteSpace: 'nowrap' }, '& .MuiTableCell-alignRight': { textAlign: 'right !important' }
};
function AdjustDialog({ item, onClose, onSave, busy, error }) {
  const [amount, setAmount] = useState(String(item.amount)), [reason, setReason] = useState(item.adjustreason || '');
  const original = item.originalamount, value = Number(amount), valid = amount !== '' && Number.isFinite(value) && value >= 0;
  const diff = valid ? value - original : 0, same = valid && value === original;
  const quick = [['Waive', 0], ['50% off', original * 0.5], ['25% off', original * 0.75], ['10% off', original * 0.9], ['Full fee', original]];
  return <Dialog open onClose={busy ? undefined : onClose} fullWidth maxWidth="xs" PaperProps={{ sx: { borderRadius: '18px' } }}>
    <DialogTitle sx={{ fontWeight: 800, pb: 0.5 }}>Adjust fee<Typography variant="body2" color="text.secondary">{item.feeitem} · {[item.feegroup, item.semester && `Sem ${item.semester}`].filter(Boolean).join(' · ')}</Typography></DialogTitle>
    <DialogContent>
      <Stack spacing={2} sx={{ pt: 1.5 }}>
        <Stack direction="row" justifyContent="space-between" sx={{ p: 1.5, borderRadius: '12px', bgcolor: '#f8fafc', border: '1px solid #e6eaf2' }}>
          <Typography variant="body2" color="text.secondary">Configured fee</Typography><Typography sx={{ fontWeight: 800 }}>{inr(original)}</Typography>
        </Stack>
        <Stack direction="row" gap={0.75} flexWrap="wrap">{quick.map(([label, v]) => <Chip key={label} label={label} clickable onClick={() => setAmount(String(Math.round(v * 100) / 100))}
          color={valid && value === Math.round(v * 100) / 100 ? 'primary' : 'default'} variant={valid && value === Math.round(v * 100) / 100 ? 'filled' : 'outlined'} />)}</Stack>
        <TextField label="Amount for this lead" type="number" value={amount} onChange={e => setAmount(e.target.value)} autoFocus inputProps={{ min: 0, step: '0.01' }}
          InputProps={{ startAdornment: <InputAdornment position="start">₹</InputAdornment> }} error={amount !== '' && !valid}
          helperText={!valid ? 'Enter 0 or more' : same ? 'Same as the configured fee: saving removes the adjustment' : diff < 0 ? `Concession of ${inr(-diff)} (${Math.round(-diff / (original || 1) * 100)}%)` : `${inr(diff)} more than the configured fee`} />
        <TextField label="Reason" value={reason} onChange={e => setReason(e.target.value)} multiline minRows={2} required={!same} placeholder="e.g. Merit scholarship, sibling concession" inputProps={{ maxLength: 300 }} />
        {item.adjusted && item.adjustedby && <Typography variant="caption" color="text.secondary">Last adjusted by {item.adjustedby}{item.adjustedat ? ` on ${day(item.adjustedat)}` : ''}</Typography>}
        {error && <Alert severity="error">{error}</Alert>}
      </Stack>
    </DialogContent>
    <DialogActions sx={{ px: 3, pb: 2.5 }}>
      <Button onClick={onClose} disabled={busy}>Cancel</Button>
      <Button variant="contained" disabled={busy || !valid || (!same && reason.trim().length < 3)} onClick={() => onSave(value, reason)} startIcon={busy ? <CircularProgress size={16} color="inherit" /> : <Save />} sx={{ borderRadius: '10px' }}>
        {same && item.adjusted ? 'Remove adjustment' : 'Save'}</Button>
    </DialogActions>
  </Dialog>;
}

export const FeeAdjustPanel = memo(function FeeAdjustPanel({ lead }) {
  const [pick, setPick] = useState(null), [state, setState] = useState({ loading: true, programs: [], data: null, error: '' });
  const [editing, setEditing] = useState(null), [saving, setSaving] = useState(false), [saveError, setSaveError] = useState(''), [toast, setToast] = useState('');
  const load = useCallback(() => {
    setState(s => ({ ...s, loading: true }));
    ep1.get(`${admin}/lead/${lead._id}/fees`, { params: { ...scope(), ...(pick || {}) } })
      .then(r => setState({ loading: false, programs: r.data.programs || [], data: r.data.data, error: '' }))
      .catch(e => setState(s => ({ ...s, loading: false, error: e.response?.data?.message || e.message })));
  }, [lead._id, pick]);
  useEffect(() => { load(); }, [load]);
  const save = async (amount, reason) => {
    setSaving(true); setSaveError('');
    try {
      const r = await ep1.post(`${admin}/lead/${lead._id}/fees/adjust`, { ...scope(), academicyear: state.data.academicyear, programcode: state.data.programcode, feeid: editing.feeid, amount, reason });
      setEditing(null); setToast(r.data.message); load();
    } catch (e) { setSaveError(e.response?.data?.message || e.message); }
    finally { setSaving(false); }
  };
  const d = state.data, items = d?.items || [];
  const current = d ? `${d.academicyear}|${d.programcode}` : '';
  return <Box sx={{ ...card('#0d9488'), p: { xs: 2, md: 2.5 } }}>
    <Stack direction="row" alignItems="center" gap={1.5} sx={{ mb: 2 }}>
      <Avatar sx={{ bgcolor: alpha('#0d9488', 0.12), color: '#0d9488' }}><CurrencyRupee /></Avatar>
      <Box sx={{ flex: 1 }}>
        <Typography sx={{ fontWeight: 800, fontSize: 17 }}>Fee structure & adjustments</Typography>
        <Typography variant="body2" color="text.secondary">Fees from fee configuration for the lead's program. Adjust an item to give a concession or waiver to this lead only.</Typography>
      </Box>
      <Tooltip title="Refresh"><IconButton onClick={load} aria-label="Refresh fee structure"><Refresh /></IconButton></Tooltip>
    </Stack>
    {state.loading && !d && <LinearProgress />}
    {state.error && <Alert severity="error">{state.error}</Alert>}
    {!state.loading && !state.error && !state.programs.length && <Alert severity="info">Add a program in Programs interested (with academic year and program code) to see its fees.</Alert>}
    {state.programs.length > 0 && <Stack direction="row" gap={1} flexWrap="wrap" sx={{ mb: 2 }} role="radiogroup" aria-label="Program">
      {state.programs.map(p => { const k = `${p.academicyear}|${p.programcode}`, on = k === current; return <Chip key={k} role="radio" aria-checked={on} clickable onClick={() => setPick({ academicyear: p.academicyear, programcode: p.programcode })}
        label={`${p.program || p.programcode} · ${p.academicyear}`} icon={on ? <CheckCircle /> : undefined} color={on ? 'primary' : 'default'} variant={on ? 'filled' : 'outlined'} sx={{ fontWeight: 700 }} />; })}
    </Stack>}
    {d?.needsCategory && <Alert severity="info">Set the lead's fee category or category (General / SC / ST / OBC) to see the fees.</Alert>}
    {d && !d.needsCategory && !items.length && <Alert severity="info">No Active fees in fee configuration for {d.program || d.programcode} {d.academicyear}, category {d.category}.</Alert>}
    {items.length > 0 && <>
      <Stack direction="row" gap={1.25} flexWrap="wrap" sx={{ mb: 2 }}>
        {[['Configured', d.original, '#64748b'], ['After adjustments', d.total, '#0d9488'], ['Adjustment', d.adjustment, d.adjustment < 0 ? '#7c3aed' : '#64748b'], ['Due now', d.payable, '#d97706'], ['Paid', d.paid, '#059669']].map(([label, v, color]) => (
          <Box key={label} sx={{ px: 1.75, py: 1, borderRadius: '12px', bgcolor: alpha(color, 0.08), minWidth: 120 }}>
            <Typography variant="caption" sx={{ color, fontWeight: 700 }}>{label}</Typography>
            <Typography sx={{ fontWeight: 800 }}>{label === 'Adjustment' && v > 0 ? '+' : ''}{inr(v)}</Typography>
          </Box>))}
      </Stack>
      <Box sx={{ overflowX: 'auto', border: '1px solid #e6eaf2', borderRadius: '14px' }}>
        <Table size="small" aria-label="Lead fee structure" sx={cellReset}>
          <TableHead sx={{ bgcolor: '#f8fafc' }}><TableRow>{['Sem', 'Fee', 'Due date'].map(h => <TableCell key={h}>{h}</TableCell>)}<TableCell align="right">Configured</TableCell><TableCell align="right">For this lead</TableCell><TableCell>Status</TableCell><TableCell /></TableRow></TableHead>
          <TableBody>{items.map(item => <TableRow key={item.feeid} hover>
            <TableCell>{item.semester}</TableCell>
            <TableCell><Box component="span" sx={{ fontWeight: 700 }}>{item.feeitem}</Box><Typography variant="caption" color="text.secondary" component="div">{item.feegroup}</Typography>
              {item.adjusted && <Typography variant="caption" component="div" sx={{ color: '#7c3aed' }}>{item.adjustreason}</Typography>}</TableCell>
            <TableCell>{day(item.duedate)}</TableCell>
            <TableCell align="right"><Box component="span" sx={{ color: item.adjusted ? '#94a3b8' : 'inherit', textDecoration: item.adjusted ? 'line-through' : 'none' }}>{inr(item.originalamount)}</Box></TableCell>
            <TableCell align="right"><Box component="span" sx={{ fontWeight: 800, color: item.adjusted ? '#7c3aed' : 'inherit' }}>{inr(item.amount)}</Box></TableCell>
            <TableCell><Chip size="small" label={item.status === 'Upcoming' ? 'Due later' : item.status} sx={{ fontWeight: 700, bgcolor: alpha(FEE_STATUS[item.status], 0.12), color: FEE_STATUS[item.status] }} /></TableCell>
            <TableCell align="right">{item.status !== 'Paid' && <Button size="small" startIcon={<Tune fontSize="small" />} onClick={() => { setSaveError(''); setEditing(item); }} aria-label={`Adjust ${item.feeitem}`} sx={{ borderRadius: '8px', whiteSpace: 'nowrap' }}>Adjust</Button>}</TableCell>
          </TableRow>)}</TableBody>
        </Table>
      </Box>
    </>}
    {editing && <AdjustDialog item={editing} busy={saving} error={saveError} onClose={() => setEditing(null)} onSave={save} />}
    <Snackbar open={!!toast} autoHideDuration={4000} onClose={() => setToast('')} message={toast} />
  </Box>;
});

// Program fees the lead paid (or started) from the lead portal: fee items from fee configuration, posted to the
// Student ledger against the lead's email when paid. Read-only for staff; collect other payments in Payments.
export const FeePaymentsPanel = memo(function FeePaymentsPanel({ lead }) {
  const [state, setState] = useState({ rows: [], loading: true, error: '' });
  const load = useCallback(() => {
    setState(s => ({ ...s, loading: true }));
    ep1.get(`${admin}/lead/${lead._id}/payments`, { params: scope() })
      .then(r => setState({ rows: (r.data.data || []).filter(p => p.items?.length), loading: false, error: '' }))
      .catch(e => setState({ rows: [], loading: false, error: e.response?.data?.message || e.message }));
  }, [lead._id]);
  useEffect(() => { load(); }, [load]);
  const paid = state.rows.filter(p => p.status === 'Paid');
  return <Box sx={{ ...card('#4f46e5'), p: { xs: 2, md: 2.5 } }}>
    <Stack direction="row" alignItems="center" gap={1.5} sx={{ mb: 2 }}>
      <Avatar sx={{ bgcolor: alpha('#4f46e5', 0.12), color: '#4f46e5' }}><Receipt /></Avatar>
      <Box sx={{ flex: 1 }}>
        <Typography sx={{ fontWeight: 800, fontSize: 17 }}>Fee payments</Typography>
        <Typography variant="body2" color="text.secondary">Program fees paid by the lead in the lead portal · {inr(paid.reduce((t, p) => t + p.amount, 0))} paid</Typography>
      </Box>
      <Tooltip title="Refresh"><IconButton onClick={load} aria-label="Refresh fee payments"><Refresh /></IconButton></Tooltip>
    </Stack>
    {state.loading ? <LinearProgress /> : state.error ? <Alert severity="error">{state.error}</Alert> : !state.rows.length
      ? <Typography color="text.secondary" variant="body2">No fee payments yet. When the lead pays program fees from the lead portal, each payment and its fee items appear here.</Typography>
      : <Stack spacing={2}>{state.rows.map(p => (
        <Box key={p._id} data-testid="fee-payment" sx={{ border: '1px solid #e6eaf2', borderRadius: '14px', overflow: 'hidden' }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ sm: 'center' }} gap={1} sx={{ px: 2, py: 1.5, bgcolor: '#fafbff' }}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontWeight: 800 }}>{inr(p.amount)} · {p.program || p.programcode} {p.academicyear ? `(${p.academicyear})` : ''}</Typography>
              <Typography variant="caption" color="text.secondary" component="div">{[p.receiptno && `Receipt ${p.receiptno}`, p.status === 'Paid' ? `Paid ${day(p.paiddate)}` : `Started ${day(p.createdAt)}`, p.gatewayref && `Ref ${p.gatewayref}`].filter(Boolean).join(' · ')}</Typography>
            </Box>
            {p.status === 'Paid' && (p.ledgererror
              ? <Chip size="small" color="error" variant="outlined" label="Ledger posting failed" title={p.ledgererror} />
              : p.ledgerposted && <Chip size="small" variant="outlined" color="success" label="In student ledger" />)}
            <Chip size="small" label={p.status} sx={{ fontWeight: 700, bgcolor: alpha(STATUS_COLOR[p.status] || '#64748b', 0.12), color: STATUS_COLOR[p.status] }} />
          </Stack>
          <Table size="small" aria-label={`Fee items for ${p.receiptno || p._id}`} sx={{
            '& td, & th': { color: '#0f172a !important', textAlign: 'left !important', fontSize: '13.5px !important', fontWeight: '400 !important', borderTop: '0 !important' },
            '& th': { color: '#64748b !important', fontWeight: '700 !important' }, '& .MuiTableCell-alignRight': { textAlign: 'right !important' }, '& td.MuiTableCell-alignRight': { fontWeight: '700 !important' } }}>
            <TableHead><TableRow>{['Semester', 'Fee group', 'Fee item', 'Due date'].map(h => <TableCell key={h} sx={{ fontWeight: 700, color: 'text.secondary' }}>{h}</TableCell>)}<TableCell align="right" sx={{ fontWeight: 700, color: 'text.secondary' }}>Amount</TableCell></TableRow></TableHead>
            <TableBody>{p.items.map(item => <TableRow key={item.feeid}><TableCell>{item.semester}</TableCell><TableCell>{item.feegroup}</TableCell><TableCell>{item.feeitem}</TableCell><TableCell>{day(item.duedate)}</TableCell><TableCell align="right" sx={{ fontWeight: 700 }}>{inr(item.amount)}</TableCell></TableRow>)}</TableBody>
          </Table>
        </Box>
      ))}</Stack>}
  </Box>;
});

export const PaymentsPanel = memo(function PaymentsPanel({ lead, full = false }) {
  const [state, setState] = useState({ data: [], applications: [], methods: [], gateway: null, loading: true });
  const [dialog, setDialog] = useState(null), [qr, setQr] = useState(null), [toast, setToast] = useState(null), [busyId, setBusyId] = useState('');
  const [candidate, setCandidate] = useState([]), [version, setVersion] = useState(0), [receipt, setReceipt] = useState(null);
  const load = useCallback(() => ep1.get(`${admin}/lead/${lead._id}/payments`, { params: scope() }).then(r => setState({ ...r.data, loading: false })).catch(e => { setState(s => ({ ...s, loading: false })); setToast({ s: 'error', t: messageOf(e) }); }), [lead._id]);
  useEffect(() => { load(); }, [load]);
  const act = async (p, what) => {
    if (what === 'cancel' && !window.confirm(`Cancel the ${inr(p.amount)} payment link? The lead will no longer be able to pay with it.`)) return;
    setBusyId(p._id);
    try { const r = await ep1.post(`${admin}/payments/${p._id}/${what}`, scope()); setToast({ s: r.data.data?.status === 'Paid' ? 'success' : 'info', t: r.data.message }); await load(); if (p.feekind) setVersion(v => v + 1); }
    catch (e) { setToast({ s: 'error', t: messageOf(e) }); } finally { setBusyId(''); }
  };
  // Fees the candidate paid in the application form or lead login are listed with the payments taken here.
  const all = [...state.data, ...candidate.map(c => ({ ...c, status: 'Paid', mode: 'Candidate' }))].sort((a, b) => new Date(b.paiddate || b.createdAt || 0) - new Date(a.paiddate || a.createdAt || 0));
  const paid = all.filter(p => p.status === 'Paid').reduce((s, p) => s + p.amount, 0);
  const pending = state.data.filter(p => p.status === 'Pending').reduce((s, p) => s + p.amount, 0);
  const rows = full ? all : all.slice(0, 3);
  return (
    <Box sx={{ ...card('#059669'), background: `linear-gradient(160deg, ${alpha('#059669', 0.07)}, #fff 55%)` }} aria-label="Lead payments">
      <Stack direction="row" alignItems="center" gap={1.25} sx={{ mb: 2 }}>
        <Avatar sx={{ bgcolor: alpha('#059669', 0.14), color: '#047857' }}><Payments /></Avatar>
        <Box sx={{ flex: 1 }}><Typography sx={{ fontWeight: 800, fontSize: '18px !important' }}>Payments</Typography><Typography variant="caption" color="text.secondary">Record a payment or send a QR / link to pay online</Typography></Box>
        <Tooltip title="Refresh"><IconButton onClick={() => { load(); setVersion(v => v + 1); }}><Refresh /></IconButton></Tooltip>
      </Stack>
      <Stack direction="row" gap={1.5} sx={{ mb: 2 }}>
        {[['Collected', paid, '#059669'], ['Awaiting', pending, '#d97706']].map(([l, v, c]) => (
          <Box key={l} sx={{ flex: 1, p: 1.5, borderRadius: '14px', bgcolor: alpha(c, 0.08) }}><Typography variant="caption" color="text.secondary">{l}</Typography><Typography sx={{ fontWeight: 800, fontSize: '22px !important', color: c }}>{inr(v)}</Typography></Box>
        ))}
      </Stack>
      <LeadFeeDesk lead={lead} version={version} onLoaded={setCandidate} onChanged={load} onQr={setQr} />
      <Typography sx={{ fontWeight: 800, mb: 1 }}>Other payments</Typography>
      <Stack direction="row" gap={1} sx={{ mb: 2 }} flexWrap="wrap">
        <Button variant="contained" startIcon={<Receipt />} onClick={() => setDialog('manual')} sx={{ borderRadius: '12px', bgcolor: '#059669', '&:hover': { bgcolor: '#047857' } }}>Record payment</Button>
        <Button variant="outlined" startIcon={<QrCode2 />} onClick={() => setDialog('link')} sx={{ borderRadius: '12px' }} color="success">Create QR / link</Button>
      </Stack>
      {state.loading ? <LinearProgress /> : rows.length ? <Stack divider={<Divider flexItem />} spacing={1}>
        {rows.map(p => (
          <Stack key={p._id} direction="row" alignItems="center" gap={1.25} data-testid="payment-row">
            <Avatar sx={{ width: 34, height: 34, bgcolor: alpha(STATUS_COLOR[p.status] || '#64748b', 0.12), color: STATUS_COLOR[p.status] }}>{p.status === 'Paid' ? <CheckCircle fontSize="small" /> : p.mode === 'Online' ? <QrCode2 fontSize="small" /> : <Receipt fontSize="small" />}</Avatar>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontWeight: 700 }} noWrap>{inr(p.amount)} · {p.purpose}</Typography>
              <Typography variant="caption" color="text.secondary" component="div" noWrap>{[p.items?.length ? `Lead portal · ${p.items.length} fee item${p.items.length === 1 ? '' : 's'}` : p.mode === 'Candidate' ? `Paid by candidate${p.method ? ` · ${p.method}` : ''}` : p.mode === 'Online' ? 'Online link' : p.method, p.program, p.receiptno, day(p.paiddate || p.createdAt)].filter(Boolean).join(' · ')}</Typography>
            </Box>
            <Chip size="small" label={p.status} sx={{ fontWeight: 700, bgcolor: alpha(STATUS_COLOR[p.status] || '#64748b', 0.12), color: STATUS_COLOR[p.status] }} />
            {(p.status === 'Paid' || (p.feekind && p.mode === 'Manual' && p.status === 'Pending')) && <Tooltip title="Receipt"><IconButton size="small" color="success" aria-label={`Receipt for ${p.purpose}`} onClick={() => setReceipt(p)}><Receipt fontSize="small" /></IconButton></Tooltip>}
            {p.mode === 'Online' && p.status === 'Pending' && <>
              <Tooltip title="Show QR and link"><IconButton size="small" onClick={() => setQr(p)} aria-label={`Show QR for ${p.purpose}`}><QrCode2 fontSize="small" /></IconButton></Tooltip>
              <Tooltip title="Check if paid"><span><IconButton size="small" disabled={busyId === p._id} onClick={() => act(p, 'check')}><Refresh fontSize="small" /></IconButton></span></Tooltip>
              <Tooltip title="Cancel link"><span><IconButton size="small" disabled={busyId === p._id} onClick={() => act(p, 'cancel')}><Cancel fontSize="small" /></IconButton></span></Tooltip>
            </>}
          </Stack>
        ))}
        {!full && all.length > 3 && <Typography variant="caption" color="text.secondary">+ {all.length - 3} more in the Payments section</Typography>}
      </Stack> : <Typography color="text.secondary" variant="body2">No payments yet.</Typography>}
      <Dialog open={!!dialog} onClose={() => setDialog(null)} fullWidth maxWidth="sm" PaperProps={{ sx: { borderRadius: '18px' } }}>
        <DialogTitle sx={{ fontWeight: 800 }}>{dialog === 'manual' ? 'Record a payment' : 'Collect online with a QR / link'}<Typography variant="body2" color="text.secondary">{lead.name} · {lead.phone}</Typography></DialogTitle>
        {dialog && <PaymentForm kind={dialog} lead={lead} applications={state.applications} methods={state.methods} gateway={state.gateway} onClose={() => setDialog(null)} onDone={(t, made) => { setToast({ s: 'success', t }); load(); setVersion(v => v + 1); if (made?.status === 'Paid') setReceipt(made); }} />}
      </Dialog>
      {receipt && <LeadReceipt load={receipt.mode === 'Candidate' ? candidateReceipt(lead._id, receipt) : paymentReceipt(receipt._id)} onClose={() => setReceipt(null)} />}
      <Dialog open={!!qr} onClose={() => setQr(null)} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: '18px' } }}>
        <DialogTitle sx={{ fontWeight: 800 }}>Scan to pay</DialogTitle><DialogContent>{qr && <QrBox payment={qr} lead={lead} />}</DialogContent><DialogActions><Button onClick={() => setQr(null)}>Close</Button></DialogActions>
      </Dialog>
      <Snackbar open={!!toast} autoHideDuration={5000} onClose={() => setToast(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>{toast ? <Alert severity={toast.s} onClose={() => setToast(null)}>{toast.t}</Alert> : <span />}</Snackbar>
    </Box>
  );
});

/* ---------- field editor ---------- */
// Readable labels for lead fields whose stored names run words together.
const LABELS = {
  googleemail: 'Google email', guardianname: 'Guardian name', guardianmobile: 'Guardian mobile', guardianemail: 'Guardian email', fathername: "Father's name", mothername: "Mother's name",
  fathermobile: "Father's mobile", mothermobile: "Mother's mobile", annualincome: 'Annual family income', freeshipcardholder: 'Freeship card holder', samestate: 'Same state as institution',
  pincode: 'PIN code', telecallername: 'Telecaller', telecalleremail: 'Telecaller email', campuscounsellor: 'Campus counsellor', campuscounseloremail: 'Campus counsellor email',
  agentname: 'Agent', agentemail: 'Agent email', publisheremail: 'Publisher email', admissionstatus: 'Admission status', admissionoffice: 'Admission office', admissionofficeid: 'Admission office ID',
  followupdate: 'Next follow-up', campusvisitdate: 'Campus visit date', academicyear: 'Academic year', joiningdate: 'Joining date', isdisabled: 'Person with disability', Mediumofinstruction: 'Medium of instruction',
  '12thinstitution': 'School / college', '12thboard': 'Board', '12thpassingyear': 'Passing year', '12thmarks': 'Marks (%)', '12thgrade': 'Grade',
  '10thinstitution': 'School', '10thboard': 'Board', '10thpassingyear': 'Passing year', '10thmarks': 'Marks (%)', '10thgrade': 'Grade',
  contact: 'Alternate contact', aadhar: 'Aadhaar number', pan: 'PAN', presentaddress: 'Present address', permanentaddress: 'Permanent address', feecategory: 'Fee category',
  feecategorytransferrevision: 'Fee category revision', scholarshipapplicationrevision: 'Scholarship application revision', enrollmentprofilerevision: 'Enrolment profile revision',
  uilanguage: 'Portal language', status1: 'Status note', lastlogin: 'Last portal login', comments: 'Comments'
};
const nice = k => LABELS[k] || fieldLabel(k);
function fieldRenderer(form, setForm, openAdd, refresh) {
  const change = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const person = (title, nameKey, emailKey, endpoint = '/counsellors', kind = 'counsellor') => <RemoteChoice title={title} endpoint={endpoint} refresh={refresh} value={form[emailKey] ? { name: form[nameKey], email: form[emailKey] } : null} onAdd={() => openAdd(kind)} onChange={p => setForm(x => ({ ...x, [nameKey]: p?.name || '', [emailKey]: p?.email || '' }))} />;
  const readOnly = (k, l) => <TextField fullWidth size="small" label={l || nice(k)} value={form[k] || ''} InputProps={{ readOnly: true }} />;
  const master = kind => { const k = crmMasterFields[kind] || kind; return <RemoteChoice title={crm2Masters[kind]} endpoint={`/masters/${kind}`} refresh={refresh} value={form[k] ? { name: form[k] } : null} onAdd={() => openAdd(kind)} onChange={v => change(k, v?.name || '')} />; };
  return item => {
    const k = item.field, v = form[k];
    if (['country', 'state', 'city'].includes(k)) return <RemoteChoice title={nice(k)} endpoint="/config/address-options" field={k} params={{ country: form.country || '', state: form.state || '' }} disabled={k === 'state' ? !form.country : k === 'city' ? !form.country || !form.state : false} value={v || null} refresh={refresh} onAdd={() => openAdd('address')} onChange={s => setForm(p => ({ ...p, [k]: typeof s === 'string' ? s : s?.name || '', ...(k === 'country' ? { state: '', city: '' } : k === 'state' ? { city: '' } : {}) }))} />;
    if (k === 'telecallername') return person('Telecaller', 'telecallername', 'telecalleremail');
    if (k === 'campuscounsellor') return person('Campus counsellor', 'campuscounsellor', 'campuscounseloremail');
    if (k === 'agentname') return person('Agent', 'agentname', 'agentemail', '/masters/agent', 'agent');
    if (k === 'publisher') return person('Publisher', 'publisher', 'publisheremail', '/masters/publisher', 'publisher');
    if (['telecalleremail', 'campuscounseloremail', 'agentemail', 'publisheremail', 'admissionofficeid'].includes(k)) return readOnly(k);
    if (k === 'admissionoffice') return <RemoteChoice title="Admission office" endpoint="/masters/admissionoffice" refresh={refresh} value={v ? { _id: form.admissionofficeid, name: v } : null} onAdd={() => openAdd('admissionoffice')} onChange={o => setForm(p => ({ ...p, admissionoffice: o?.name || '', admissionofficeid: o?._id || '' }))} />;
    if (k === 'quota') return master('quota');
    if (k === 'Mediumofinstruction') return master('mediumofinstruction');
    if (k === 'photo') return <Stack spacing={1}><TextField size="small" fullWidth label="Photo link" value={v || ''} onChange={e => change(k, e.target.value)} /><FileUpload title="Upload photo" kind="photo" onActivity={() => {}} onUploaded={d => change(k, d.url)} /></Stack>;
    if (['Map', 'Mixed'].includes(item.type)) return <TextField size="small" fullWidth multiline minRows={3} label={nice(k)} value={typeof v === 'string' ? v : JSON.stringify(v || {}, null, 2)} onChange={e => change(k, e.target.value)} />;
    if (item.options?.length) return <Autocomplete options={item.options} value={v || null} onChange={(_, s) => change(k, s || '')} renderInput={p => <TextField {...p} size="small" label={nice(k)} />} />;
    if (item.type === 'Date') return <TextField fullWidth size="small" type="date" label={nice(k)} InputLabelProps={{ shrink: true }} value={dateInput(v)} onChange={e => change(k, e.target.value)} />;
    const multi = /comments|address|skills/i.test(k);
    if (item.type === 'Number' || /name|email|phone|mobile|address|comments|token|regno|abcid|pan|pincode|dob|status|skills/i.test(k)) return <TextField fullWidth size="small" type={item.type === 'Number' ? 'number' : 'text'} label={nice(k)} value={v ?? ''} onChange={e => change(k, e.target.value)} multiline={multi} minRows={multi ? 2 : undefined} />;
    return <RemoteChoice title={nice(k)} endpoint="/field-options" field={k} freeSolo value={v || ''} onChange={s => change(k, s || '')} />;
  };
}
const HIDDEN = new Set(['password', 'leadgroup', 'email', 'phone', 'name']);
// Logical blocks of each field tab. '@…' entries are fields drawn by the editor itself (name/email/phone, CRM masters,
// counsellor). Fields a tab has that no block lists still show, under "Other details", so new fields never disappear.
export const LEAD_GROUPS = {
  Identity: [
    { title: 'Basic details', icon: BadgeIcon, color: '#4f46e5', fields: ['@name', '@email', '@phone', 'googleemail', 'gender', 'nationality'] },
    { title: 'Photo', icon: PhotoCamera, color: '#0891b2', fields: ['photo'] }
  ],
  'Family & Address': [
    { title: 'Parents', icon: FamilyRestroom, color: '#7c3aed', fields: ['fathername', 'mothername', 'fathermobile', 'mothermobile'] },
    { title: 'Guardian', icon: SupervisorAccount, color: '#0d9488', fields: ['guardianname', 'guardianmobile', 'guardianemail'] },
    { title: 'Address', icon: Home, color: '#2563eb', fields: ['country', 'state', 'city', 'district', 'pincode', 'samestate', 'address'] },
    { title: 'Category & income', icon: Diversity3, color: '#d97706', fields: ['category', 'quota', 'annualincome', 'freeshipcardholder'] }
  ],
  'CRM Details': [
    { title: 'Lead source & classification', icon: Campaign, color: '#4f46e5', fields: ['@master:source', '@master:utmsource', '@master:pipeline', '@master:leadgroup', '@master:type', '@master:category', '@master:leadrating', '@master:case', '@master:distributiontype'] },
    { title: 'Counselling team', icon: SupportAgent, color: '#0d9488', fields: ['@counsellor', 'telecallername', 'telecalleremail', 'campuscounsellor', 'campuscounseloremail'] },
    { title: 'Agent & publisher', icon: Handshake, color: '#7c3aed', fields: ['agentname', 'agentemail', 'publisher', 'publisheremail'] },
    { title: 'Admission status', icon: HowToReg, color: '#db2777', fields: ['active', 'admissionstatus', 'admitted', 'admissionoffice', 'admissionofficeid'] },
    { title: 'Follow-up & campus visit', icon: EventAvailable, color: '#d97706', fields: ['followupdate', 'campusvisitdate'] }
  ],
  'Education & Work': [
    { title: 'Class 12', icon: School, color: '#4f46e5', fields: ['12thinstitution', '12thboard', '12thpassingyear', '12thmarks', '12thgrade'] },
    { title: 'Class 10', icon: MenuBook, color: '#0891b2', fields: ['10thinstitution', '10thboard', '10thpassingyear', '10thmarks', '10thgrade'] },
    { title: 'Higher education & work', icon: WorkOutline, color: '#0d9488', fields: ['degree', 'department', 'academicyear', 'joiningdate', 'Mediumofinstruction'] },
    { title: 'Scholarship, skills & support', icon: Accessible, color: '#d97706', fields: ['scholarship', 'isdisabled', 'skills'] }
  ],
  'Additional Details': [
    { title: 'Contact numbers', icon: ContactPhone, color: '#0d9488', fields: ['contact', 'fathermobile', 'mothermobile'] },
    { title: 'Identity documents', icon: Fingerprint, color: '#4f46e5', fields: ['aadhar', 'pan'] },
    { title: 'Addresses', icon: MapIcon, color: '#2563eb', fields: ['presentaddress', 'permanentaddress'] },
    { title: 'Fees & scholarship', icon: Savings, color: '#d97706', fields: ['feecategory', 'feecategorytransferrevision', 'scholarshipapplicationrevision'] },
    { title: 'Remarks', icon: Notes, color: '#7c3aed', fields: ['comments'] },
    { title: 'Portal & system', icon: Settings, color: '#64748b', fields: ['status', 'status1', 'uilanguage', 'lastlogin', 'enrollmentprofilerevision'] }
  ]
};
// Fields edited elsewhere in the editor (the CRM master of the same name), so they are not shown twice.
const DUPLICATES = { 'Additional Details': new Set(['utmsource']) };
const WIDE = /address|comments|skills/i;

// Splits a tab's fields into its blocks, in block order; a field listed in two blocks goes to the first that has it.
export function groupFields(section, items) {
  const byField = new Map(items.map(i => [i.field, i])), used = new Set();
  const groups = (LEAD_GROUPS[section] || []).map(g => ({ ...g, entries: g.fields.filter(f => {
    if (f.startsWith('@')) return true;
    if (!byField.has(f) || used.has(f)) return false;
    used.add(f); return true;
  }).map(f => (f.startsWith('@') ? { special: f } : byField.get(f))) })).filter(g => g.entries.length);
  const rest = items.filter(i => !used.has(i.field));
  if (rest.length) groups.push({ title: 'Other details', icon: Apps, color: '#64748b', entries: rest });
  return groups;
}
const filled = v => (Array.isArray(v) ? v.length > 0 : v !== undefined && v !== null && String(v).trim() !== '' && !(typeof v === 'object' && !Object.keys(v).length));

function FieldBlock({ title, icon: Icon, color, done, total, children }) {
  const complete = total > 0 && done === total;
  return <Box sx={{ borderRadius: '16px', border: '1px solid #e6eaf2', bgcolor: '#fff', overflow: 'hidden', boxShadow: '0 1px 2px rgba(15,23,42,.04), 0 10px 28px -20px rgba(15,23,42,.25)' }} role="group" aria-label={title}>
    <Stack direction="row" alignItems="center" gap={1.25} sx={{ px: 2, py: 1.25, bgcolor: alpha(color, 0.04), borderBottom: '1px solid #eef2f7' }}>
      <Box sx={{ width: 30, height: 30, borderRadius: '9px', display: 'grid', placeItems: 'center', bgcolor: alpha(color, 0.12), color }}><Icon sx={{ fontSize: 18 }} /></Box>
      <Typography component="div" sx={{ fontWeight: 800, fontSize: '15px !important', flex: 1, color: '#0f172a' }}>{title}</Typography>
      {total > 0 && <Chip size="small" icon={complete ? <CheckCircle sx={{ fontSize: '15px !important' }} /> : undefined} label={`${done}/${total}`}
        sx={{ height: 22, fontWeight: 700, bgcolor: complete ? '#ecfdf5' : '#f1f5f9', color: complete ? '#047857' : '#64748b', '& .MuiChip-icon': { color: '#059669' } }} />}
    </Stack>
    <Box sx={{ p: 2 }}>{children}</Box>
  </Box>;
}
function FieldsGrid({ section, metadata, form, setForm, openAdd, refresh }) {
  const render = fieldRenderer(form, setForm, openAdd, refresh);
  const skip = DUPLICATES[section];
  const items = metadata.filter(i => i.group === section && !HIDDEN.has(i.field) && !skip?.has(i.field));
  const list = section === 'Family & Address' ? orderFamilyFields(items) : items;
  const basic = (k, l) => <TextField fullWidth size="small" required label={l} value={form[k] || ''} onChange={e => setForm(p => ({ ...p, [k]: e.target.value }))} />;
  const special = key => {
    if (key === '@name') return { key: 'name', node: basic('name', 'Full name') };
    if (key === '@email') return { key: 'email', node: basic('email', 'Email') };
    if (key === '@phone') return { key: 'phone', node: basic('phone', 'Phone') };
    if (key === '@counsellor') return { key: 'counselloremail', node: <RemoteChoice title="Counsellor" endpoint="/counsellors" refresh={refresh} value={form.counselloremail ? { name: form.counsellorname, email: form.counselloremail } : null} onAdd={() => openAdd('counsellor')} onChange={p => setForm(x => ({ ...x, counsellorname: p?.name || '', counselloremail: p?.email || '' }))} /> };
    const kind = key.slice(8);
    return crmDetailMasters.includes(kind) ? { key: crmMasterFields[kind] || kind, node: masterField(kind, form, setForm, openAdd, refresh) } : null;
  };
  return <Stack spacing={2}>
    {groupFields(section, list).map(g => {
      const cells = g.entries.map(e => (e.special ? special(e.special) : { key: e.field, node: render(e), wide: e.type === 'Map' || e.type === 'Mixed' || WIDE.test(e.field) || e.field === 'photo' })).filter(Boolean);
      if (!cells.length) return null;
      return <FieldBlock key={g.title} title={g.title} icon={g.icon} color={g.color} total={cells.length} done={cells.filter(c => filled(form[c.key])).length}>
        <Grid container spacing={2}>{cells.map(c => <Grid item xs={12} sm={c.wide ? 12 : 6} md={c.wide ? 12 : 4} key={c.key}>{c.node}</Grid>)}</Grid>
      </FieldBlock>;
    })}
  </Stack>;
}
function masterField(kind, form, setForm, openAdd, refresh) {
  const k = crmMasterFields[kind] || kind;
  return <RemoteChoice title={crm2Masters[kind]} endpoint={`/masters/${kind}`} refresh={refresh} value={form[k] ? { name: form[k] } : null} onAdd={() => openAdd(kind)} onChange={v => setForm(p => ({ ...p, [k]: v?.name || '' }))} />;
}

/* ---------- editor ---------- */
// mode 'my' = counselor workspace (only leads assigned to the user, as in the original editor); year = counselor dashboard year.
export function LeadEditor(props) {
  return <FieldTheme><Box sx={inputScope}><LeadEditorContent {...props} /></Box></FieldTheme>;
}
function LeadEditorContent({ leadId, onSaved, onClose, embedded = false, mode = '', year = '' }) {
  const work = useCallback(() => ({ ...scope(), ...(mode ? { leadmode: mode } : {}), ...(year ? { dashboardyear: year } : {}) }), [mode, year]);
  const [base, setBase] = useState(null), [form, setForm] = useState({}), [metadata, setMetadata] = useState([]);
  const [section, setSection] = useState('Identity'), [busy, setBusy] = useState(!!leadId), [error, setError] = useState(''), [toast, setToast] = useState(null);
  const [add, setAdd] = useState(''), [refresh, setRefresh] = useState(0), [checked, setChecked] = useState(false);
  const load = useCallback(async id => {
    setBusy(true); setError('');
    try { const r = await ep1.get(`${crm}/lead-editor/${encodeURIComponent(id)}`, { params: work() }); setBase(r.data.data); setForm(r.data.data); }
    catch (e) { setError(messageOf(e)); } finally { setBusy(false); }
  }, [work]);
  useEffect(() => { if (leadId) load(leadId); }, [leadId, load]);
  useEffect(() => { ep1.get(`${crm}/metadata`, { params: scope() }).then(r => setMetadata(r.data.fields || [])).catch(() => {}); }, []);
  useEffect(() => { if (base?._id && WIZARD.includes(base.stage)) setSection(base.stage); }, [base?._id]); // eslint-disable-line react-hooks/exhaustive-deps
  const completed = useMemo(() => (base?._id ? (base.wizardcompleted?.length ? base.wizardcompleted : leadStages) : []), [base]);
  const allowed = s => (!WIZARD.includes(s) ? !!base?._id : WIZARD.slice(0, WIZARD.indexOf(s)).every(x => completed.includes(x)));
  const openAdd = useCallback(kind => setAdd(kind === 'counsellor' ? '/mbuser' : kind === 'address' ? '/crm2-address-master' : `/crm2-${kind}-master`), []);
  const save = async stage => {
    setBusy(true); setError('');
    try {
      const payload = { ...form, ...work(), id: form._id, wizardstep: stage };
      if (typeof payload.customFields === 'string') payload.customFields = payload.customFields.trim() ? JSON.parse(payload.customFields) : {};
      const r = await ep1.post(`${crm}/leads/save`, payload, { timeout: 45000 });
      if (r.data?.success === false || !r.data?.data?._id) throw new Error(r.data?.message || 'The server did not return the saved lead');
      setBase(r.data.data); setForm(r.data.data); onSaved?.(r.data.data);
      setToast({ s: r.data.assignmentwarning ? 'warning' : 'success', t: r.data.assignmentwarning || (form._id ? `${stage} saved` : 'Lead created') });
      if (!form._id) { if (!embedded) { const q = new URLSearchParams(window.location.search); q.set('id', r.data.data._id); window.history.replaceState(null, '', `/crm2-lead-edit-2?${q}`); } setSection('Education & Work'); }
      else if (WIZARD.includes(stage)) { const next = SECTIONS[SECTIONS.indexOf(stage) + 1]; if (next) setSection(next); }
    } catch (e) { setError(e.code === 'ECONNABORTED' ? 'The server is taking too long. Check the lead before retrying, as the save may still complete.' : messageOf(e)); }
    finally { setBusy(false); }
  };
  const check = async () => {
    setBusy(true); setError('');
    try {
      const r = await ep1.post(`${crm}/leads/check`, { ...work(), email: form.email, phone: form.phone }, { timeout: 45000 });
      if (r.data?.success !== true || (!r.data.available && !r.data.reassigned)) throw new Error(r.data?.message || 'Unable to check duplicate leads');
      if (r.data.reassigned) { setBase(r.data.data); setForm(r.data.data); setToast({ s: 'info', t: r.data.message }); } else setChecked(true);
    } catch (e) { setError(messageOf(e)); } finally { setBusy(false); }
  };
  const closeAdd = () => { setAdd(''); setRefresh(v => v + 1); };

  if (leadId && !base && busy) return <Stack alignItems="center" sx={{ py: 10 }}><CircularProgress /></Stack>;
  if (leadId && !base) return <Alert severity="error" sx={{ m: 2 }}>{error || 'Lead not found'}</Alert>;
  const isNew = !base?._id, color = base?.admitted === 'Yes' ? '#db2777' : '#2563eb';
  return (
    <Box>
      {/* header */}
      <Box sx={{ px: { xs: 2, md: 3 }, py: 2.5, background: `linear-gradient(135deg, ${alpha(color, 0.14)}, ${alpha('#7c3aed', 0.07)} 60%, transparent)`, borderBottom: '1px solid', borderColor: 'divider' }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} gap={2} alignItems={{ sm: 'center' }}>
          {!embedded && <IconButton onClick={() => (window.history.length > 1 ? window.history.back() : window.location.assign(mode === 'my' ? '/counsellor-dashboard' : '/crm2-leads'))} aria-label="Back"><ArrowBack /></IconButton>}
          <Avatar src={form.photo || undefined} sx={{ width: 56, height: 56, bgcolor: color, fontWeight: 800 }}>{initials(form.name)}</Avatar>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={{ fontSize: '22px !important', fontWeight: 800, lineHeight: 1.2 }}>{isNew ? 'New lead' : form.name || 'Unnamed lead'}</Typography>
            {!isNew && <Typography variant="body2" color="text.secondary">{[base.email, base.phone].filter(Boolean).join(' · ')}</Typography>}
            {!isNew && <Stack direction="row" gap={0.75} flexWrap="wrap" sx={{ mt: 0.75 }}>
              {base.pipeline && <Chip size="small" label={base.pipeline} color="primary" variant="outlined" />}
              {base.stage && <Chip size="small" label={`Next: ${base.stage}`} variant="outlined" />}
              <Chip size="small" label={base.admitted === 'Yes' ? 'Admitted' : 'Not admitted'} sx={{ bgcolor: alpha(base.admitted === 'Yes' ? '#db2777' : '#64748b', 0.12), fontWeight: 700 }} />
            </Stack>}
          </Box>
          {!isNew && !embedded && <Button variant="outlined" startIcon={<OpenInNew />} component="a" href={`/crm2-lead-view?id=${base._id}`} sx={{ borderRadius: '10px' }}>View lead</Button>}
          {onClose && <IconButton onClick={onClose} aria-label="Close"><Close /></IconButton>}
        </Stack>
      </Box>
      {busy && <LinearProgress />}
      <Box sx={{ p: { xs: 2, md: 3 }, bgcolor: alpha('#f1f5f9', 0.6) }}>
        {/* new lead: duplicate check first, then identity / address / CRM details, as in the original flow */}
        {isNew ? <Box sx={{ ...card(), maxWidth: 1100, mx: 'auto' }}>
          <Typography sx={{ fontWeight: 800, fontSize: '18px !important', mb: 0.5 }}>{checked ? 'Lead details' : 'Start with email and phone'}</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>{checked ? 'Fill in the basics. You can add education, documents, programs and applications after the lead is created.' : 'We check for an existing lead with the same email or phone first.'}</Typography>
          {!checked ? <Grid container spacing={2}>
            <Grid item xs={12} md={5}><TextField fullWidth label="Email" value={form.email || ''} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} /></Grid>
            <Grid item xs={12} md={4}><TextField fullWidth label="Phone" value={form.phone || ''} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} /></Grid>
            <Grid item xs={12} md={3}><Button fullWidth size="large" variant="contained" onClick={check} disabled={busy || !text(form.email) || !text(form.phone)} sx={{ height: '100%', borderRadius: '12px' }}>Check &amp; continue</Button></Grid>
          </Grid> : <Stack spacing={3}>
            {['Identity', 'Family & Address', 'CRM Details'].map((s, i) => <Box key={s}><Stack direction="row" alignItems="center" gap={1} sx={{ mb: 1.5 }}><Avatar sx={{ width: 26, height: 26, fontSize: 13, fontWeight: 800, bgcolor: alpha('#4f46e5', 0.12), color: '#4f46e5' }}>{i + 1}</Avatar><Typography component="div" sx={{ fontWeight: 800, fontSize: '16px !important' }}>{s}</Typography></Stack><FieldsGrid section={s} metadata={metadata} form={form} setForm={setForm} openAdd={openAdd} refresh={refresh} /></Box>)}
            <Button variant="contained" size="large" startIcon={<Save />} disabled={busy || !text(form.name)} onClick={() => save('CRM Details')} sx={{ alignSelf: 'flex-start', borderRadius: '12px' }}>Create lead</Button>
          </Stack>}
          {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
        </Box> : <>
          {/* prominent login + payments */}
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' }, gap: 2, mb: 2.5 }}>
            <LoginPanel lead={base} />
            <PaymentsPanel lead={base} />
          </Box>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '240px 1fr' }, gap: 2, alignItems: 'start' }}>
            <Box sx={{ ...card('#64748b'), p: 1, position: { md: 'sticky' }, top: 16 }}>
              <List dense disablePadding aria-label="Lead sections">
                {SECTIONS.map(s => {
                  const ok = allowed(s), done = WIZARD.includes(s) && completed.includes(s);
                  return <ListItemButton key={s} selected={section === s} disabled={!ok} onClick={() => setSection(s)} sx={{ borderRadius: '10px', mb: 0.25 }}>
                    <ListItemIcon sx={{ minWidth: 30 }}>{!ok ? <Lock fontSize="small" /> : done ? <CheckCircle fontSize="small" sx={{ color: '#059669' }} /> : <RadioButtonUnchecked fontSize="small" />}</ListItemIcon>
                    <ListItemText primary={s} primaryTypographyProps={{ fontWeight: section === s ? 800 : 600, fontSize: 14 }} />
                  </ListItemButton>;
                })}
              </List>
            </Box>
            <Box sx={card()}>
              <Stack direction="row" alignItems="center" sx={{ mb: 2 }}><Typography sx={{ fontWeight: 800, fontSize: '18px !important', flex: 1 }}>{section}</Typography>
                {WIZARD.includes(section) && <Chip size="small" label={completed.includes(section) ? 'Saved' : 'Not saved yet'} color={completed.includes(section) ? 'success' : 'default'} variant="outlined" />}</Stack>
              {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
              {['Identity', 'Family & Address', 'CRM Details', 'Education & Work', 'Additional Details'].includes(section) && <FieldsGrid section={section} metadata={metadata} form={form} setForm={setForm} openAdd={openAdd} refresh={refresh} />}
              {section === 'Subjectwise Education' && <Grid container spacing={2}><Crm2Education value={form.education || []} onChange={v => setForm(p => ({ ...p, education: v }))} /></Grid>}
              {section === 'Documents' && <LeadDocuments documents={form.documents || []} onActivity={() => {}} onAdd={() => openAdd('document')} refresh={refresh} busy={busy}
                append={d => setForm(p => ({ ...p, documents: [...(p.documents || []), d] }))} remove={i => setForm(p => ({ ...p, documents: p.documents.filter((_, x) => x !== i) }))} />}
              {section === 'Documents' && base?._id && (base.documents || []).length > 0 && <Box sx={{ ...card('#6d28d9'), mt: 2.5 }}>
                <Typography sx={{ fontWeight: 800, fontSize: 17 }}>Document approvals</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>Approval status of the saved documents. New documents start their approval when the lead is saved.</Typography>
                <LeadDocumentApprovals lead={base} documents={base.documents} />
              </Box>}
              {section === 'Programs interested' && <Crm2ProgramsInterested value={form.programsinterested || []} onChange={v => setForm(p => ({ ...p, programsinterested: v }))} />}
              {section === 'Applications' && <Crm2Applications key={base._id} lead={base} />}
              {section === 'Payments' && <PaymentsPanel lead={base} full />}
              {section === 'Fees' && <Stack spacing={2.5}><FeeAdjustPanel lead={base} /><FeePaymentsPanel lead={base} /></Stack>}
              {section === 'Interactions' && <Crm2Interactions key={base._id} lead={base} Choice={RemoteChoice} onAdd={openAdd} notify={(t, s = 'success') => setToast({ s, t })} refresh={refresh}
                onSaved={l => { setBase(b => ({ ...b, pipeline: l.pipeline, followupdate: l.followupdate })); setForm(f => ({ ...f, pipeline: l.pipeline, followupdate: l.followupdate })); }} />}
              {section === 'Tasks & notes' && <Grid container spacing={2}>
                <Grid item xs={12} lg={6}><Crm2LeadRecords key={`${base._id}-tasks`} kind="tasks" lead={base} compact /></Grid>
                <Grid item xs={12} lg={6}><Crm2LeadRecords key={`${base._id}-notes`} kind="notes" lead={base} compact /></Grid>
              </Grid>}
              {section === 'History' && <LeadInputHistory lead={base} />}
              {(WIZARD.includes(section) || section === 'Programs interested') && <Stack direction="row" gap={1} sx={{ mt: 3 }}>
                <Button variant="contained" size="large" startIcon={busy ? <CircularProgress size={16} color="inherit" /> : <Save />} disabled={busy || !text(form.name) || !text(form.email) || !text(form.phone)} onClick={() => save(section)} sx={{ borderRadius: '12px' }}>Save {section === 'Programs interested' ? 'programs' : '& continue'}</Button>
                <Button onClick={() => setForm(base)} disabled={busy}>Discard changes</Button>
              </Stack>}
            </Box>
          </Box>
        </>}
      </Box>
      <Dialog open={!!add} onClose={closeAdd} fullWidth maxWidth="lg" PaperProps={{ sx: { borderRadius: '18px' } }}>
        <Stack direction="row" alignItems="center" sx={{ px: 2.5, py: 1.25, borderBottom: 1, borderColor: 'divider' }}><Typography sx={{ flex: 1, fontWeight: 800 }}><Add sx={{ verticalAlign: 'middle', mr: 1 }} />Add</Typography><IconButton onClick={closeAdd} aria-label="Close add"><Close /></IconButton></Stack>
        <DialogContent sx={{ p: 0, height: '75vh' }}>{add && <iframe title="Add master" src={`${add}?embedded=1`} style={{ width: '100%', height: '100%', border: 0 }} />}</DialogContent>
      </Dialog>
      <Snackbar open={!!toast} autoHideDuration={5000} onClose={() => setToast(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>{toast ? <Alert severity={toast.s} onClose={() => setToast(null)}>{toast.t}</Alert> : <span />}</Snackbar>
    </Box>
  );
}

export default function Crm2LeadEdit2Page() {
  const [params] = useSearchParams(), id = params.get('id') || '';
  const mode = params.get('mode') === 'my' ? 'my' : '', year = params.get('dashboardyear') || '';
  return (
    <MenuPageShell title={id ? 'Edit lead' : 'New lead'}>
      <Box sx={{ p: { xs: 1, md: 2 } }}>
        <Box sx={{ borderRadius: '18px', overflow: 'hidden', border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', maxWidth: 1400, mx: 'auto' }}>
          <LeadEditor key={id || 'new'} leadId={id} mode={mode} year={year} embedded={params.get('embedded') === '1'} />
        </Box>
      </Box>
    </MenuPageShell>
  );
}
