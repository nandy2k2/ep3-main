// Document approvals inbox (/crm2-doc-approvals): documents uploaded by CRM 2 leads that are waiting for the signed-in
// staff user (as a named approver or through their role), what they already acted on, and (approval admins) every
// request. Review popup: document preview, lead details, step timeline, Approve / Send back (with remarks) / Skip
// (admins, optional steps). Data: /api/v2/crm2-doc-approval (colid scoped, staff login).
import React, { memo, useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Alert, Avatar, Box, Button, Card, CardActionArea, Chip, CircularProgress, Dialog, DialogContent, Divider, IconButton, InputAdornment, LinearProgress, Snackbar,
  Stack, Tab, Tabs, TextField, Tooltip, Typography
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import {
  AccessTime, CheckCircle, Close, Description, DoneAll, Groups, HourglassTop, Inbox, MailOutline, NotificationsActive, OpenInNew, PersonOutline, Refresh, Replay, Search, SkipNext, SyncAlt, Undo, WarningAmber
} from '@mui/icons-material';
import ep1 from '../api/ep1';
import global1 from './global1';
import MenuPageShell from './MenuPageShell';

const root = '/api/v2/crm2-doc-approval';
const scope = () => ({ colid: global1.colid, token: global1.token, user: global1.user || global1.email });
const msg = (e, fallback) => e?.response?.data?.message || e?.message || fallback;
const fmt = n => Number(n || 0).toLocaleString('en-IN');
const day = v => (v ? new Date(v).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '');
const when = v => (v ? new Date(v).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '');
export const STATUS = {
  Pending: { color: '#d97706', icon: HourglassTop }, Approved: { color: '#059669', icon: CheckCircle }, 'Sent back': { color: '#dc2626', icon: Undo },
  Withdrawn: { color: '#64748b', icon: Close }, Waiting: { color: '#94a3b8', icon: AccessTime }, Skipped: { color: '#7c3aed', icon: SkipNext }
};
const initials = name => String(name || '?').split(/[\s@.]+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');
const kind = url => (/\.(png|jpe?g|gif|webp|bmp|svg)(\?|$)/i.test(url) ? 'image' : /\.pdf(\?|$)/i.test(url) ? 'pdf' : 'file');
const overdueBy = due => { if (!due) return 0; const d = Math.floor((Date.now() - new Date(due).getTime()) / 86400000); return Date.now() > new Date(due).getTime() ? Math.max(1, d) : 0; };
const Big = ({ children, color }) => <Typography component="div" sx={{ fontSize: '28px !important', fontWeight: 800, lineHeight: 1.1, color }}>{children}</Typography>;

export function StatusChip({ status, size = 'small' }) {
  const s = STATUS[status] || STATUS.Pending, Icon = s.icon;
  return <Chip size={size} icon={<Icon sx={{ fontSize: '16px !important', color: `${s.color} !important` }} />} label={status} sx={{ fontWeight: 700, bgcolor: alpha(s.color, 0.1), color: s.color }} />;
}

const InboxSearch = memo(function InboxSearch({ onChange }) {
  const [value, setValue] = useState('');
  const deferred = useDeferredValue(value);
  useEffect(() => { const t = setTimeout(() => onChange(deferred), 300); return () => clearTimeout(t); }, [deferred, onChange]);
  return <TextField size="small" placeholder="Search lead, email, phone, document or program" value={value} onChange={e => setValue(e.target.value)}
    sx={{ minWidth: { sm: 340 }, flex: { xs: 1, sm: 'none' }, '& .MuiOutlinedInput-root': { borderRadius: '12px', bgcolor: '#fff' } }}
    InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment> }} inputProps={{ 'aria-label': 'Search approvals' }} />;
});

const RequestCard = memo(function RequestCard({ row, onOpen }) {
  const step = row.steps[row.currentstep], late = row.status === 'Pending' ? overdueBy(row.currentdue) : 0;
  const color = late ? '#dc2626' : (STATUS[row.status] || STATUS.Pending).color;
  return <Card elevation={0} sx={{ borderRadius: '18px', border: '1px solid', borderColor: alpha(color, 0.25), boxShadow: `0 10px 28px ${alpha(color, 0.07)}`, transition: 'transform .15s', '&:hover': { transform: 'translateY(-2px)' } }}>
    <CardActionArea onClick={() => onOpen(row._id)} sx={{ p: 2.25 }} aria-label={`Review ${row.documentname} of ${row.leadname}`}>
      <Stack spacing={1.5}>
        <Stack direction="row" gap={1.5} alignItems="center">
          <Avatar sx={{ bgcolor: alpha('#4f46e5', 0.12), color: '#4f46e5', fontWeight: 800 }}>{initials(row.leadname)}</Avatar>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={{ fontWeight: 800 }} noWrap>{row.leadname || row.leademail}</Typography>
            <Typography variant="caption" color="text.secondary" component="div" noWrap>{[row.program || row.programcode, row.academicyear].filter(Boolean).join(' · ')}</Typography>
          </Box>
          <StatusChip status={row.status} />
        </Stack>
        <Stack direction="row" gap={1} alignItems="center" sx={{ p: 1.25, borderRadius: '12px', bgcolor: '#f8fafc' }}>
          <Description sx={{ color: '#4f46e5' }} />
          <Typography sx={{ fontWeight: 700, flex: 1 }} noWrap>{row.documentname}</Typography>
          <Typography variant="caption" color="text.secondary">{day(row.uploadedat || row.createdAt)}</Typography>
        </Stack>
        {row.status === 'Pending' && step && <Stack direction="row" gap={1} alignItems="center" flexWrap="wrap">
          <Chip size="small" label={`Step ${row.currentstep + 1} of ${row.steps.length}`} sx={{ fontWeight: 700 }} />
          <Typography variant="body2" sx={{ flex: 1, minWidth: 0 }} noWrap>{step.name}</Typography>
          {late ? <Tooltip title={row.remindercount ? `${row.remindercount} daily reminder${row.remindercount === 1 ? '' : 's'} sent` : 'Overdue'}><Chip size="small" icon={<WarningAmber />} color="error" label={`${late} day${late === 1 ? '' : 's'} overdue`} /></Tooltip> : step.dueat && <Typography variant="caption" color="text.secondary">Due {day(step.dueat)}</Typography>}
        </Stack>}
        <Box sx={{ display: 'flex', gap: 0.5 }}>{row.steps.map((s, i) => <Box key={i} sx={{ flex: 1, height: 6, borderRadius: 3, bgcolor: s.status === 'Waiting' ? '#e2e8f0' : (STATUS[s.status] || STATUS.Pending).color }} />)}</Box>
      </Stack>
    </CardActionArea>
  </Card>;
});

function Preview({ url, name }) {
  const [failed, setFailed] = useState(false);
  const type = failed ? 'file' : kind(url);
  if (type === 'image') return <Box component="img" src={url} alt={name} onError={() => setFailed(true)} sx={{ width: '100%', minHeight: 240, maxHeight: '70vh', objectFit: 'contain', borderRadius: '14px', bgcolor: '#0f172a' }} />;
  if (type === 'pdf') return <Box component="iframe" src={url} title={name} sx={{ width: '100%', height: '70vh', border: 0, borderRadius: '14px', bgcolor: '#f1f5f9' }} />;
  return <Stack alignItems="center" justifyContent="center" spacing={1.5} sx={{ height: 320, borderRadius: '14px', bgcolor: '#f1f5f9' }}>
    <Description sx={{ fontSize: 56, color: '#94a3b8' }} /><Typography color="text.secondary">{failed ? 'The preview could not be loaded here' : 'No preview for this file type'}</Typography>
    <Button variant="contained" href={url} target="_blank" rel="noopener noreferrer" endIcon={<OpenInNew />}>Open document</Button>
  </Stack>;
}

function Timeline({ steps, current, status }) {
  return <Stack>{steps.map((s, i) => {
    const st = STATUS[s.status] || STATUS.Waiting, Icon = st.icon, active = status === 'Pending' && i === current;
    return <Stack key={i} direction="row" gap={1.5}>
      <Stack alignItems="center">
        <Avatar sx={{ width: 32, height: 32, bgcolor: active ? st.color : alpha(st.color, 0.14), color: active ? '#fff' : st.color, boxShadow: active ? `0 0 0 4px ${alpha(st.color, 0.2)}` : 'none' }}><Icon sx={{ fontSize: 18 }} /></Avatar>
        {i < steps.length - 1 && <Box sx={{ width: 2, flex: 1, minHeight: 18, bgcolor: '#e2e8f0' }} />}
      </Stack>
      <Box sx={{ pb: 2, flex: 1, minWidth: 0 }}>
        <Stack direction="row" gap={1} alignItems="center" flexWrap="wrap">
          <Typography sx={{ fontWeight: 800 }}>{i + 1}. {s.name}</Typography>
          <Chip size="small" label={s.status} sx={{ height: 20, fontSize: 11, fontWeight: 700, bgcolor: alpha(st.color, 0.1), color: st.color }} />
          {!s.mandatory && <Chip size="small" label="Optional" variant="outlined" sx={{ height: 20, fontSize: 11 }} />}
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          {s.approvertype === 'Role' ? <Groups sx={{ fontSize: 16 }} /> : <PersonOutline sx={{ fontSize: 16 }} />}{s.approvertype === 'Role' ? `Role: ${s.approver}` : s.approvername || s.approver}
          {s.status === 'Pending' && s.dueat ? ` · due ${day(s.dueat)}` : ''}
        </Typography>
        {s.actedat && <Typography variant="caption" color="text.secondary" component="div">{s.status} by {s.actedbyname || s.actedby} · {when(s.actedat)}</Typography>}
        {s.remarks && <Box sx={{ mt: 0.75, px: 1.25, py: 0.75, borderRadius: '10px', bgcolor: alpha(st.color, 0.06), borderLeft: `3px solid ${st.color}` }}><Typography variant="body2">{s.remarks}</Typography></Box>}
      </Box>
    </Stack>;
  })}</Stack>;
}

const EVENT = { step: 'To approvers', approved: 'To lead: approved', sentback: 'To lead: sent back', reminder: 'Overdue reminder to approvers' };
const MAIL_TONE = { Sent: '#059669', 'Partly sent': '#d97706', Failed: '#dc2626', Skipped: '#64748b' };
function EmailLog({ log, admin, status, id }) {
  const [rows, setRows] = useState(log || []), [busy, setBusy] = useState(false), [note, setNote] = useState(null);
  useEffect(() => setRows(log || []), [log]);
  const resend = async () => {
    setBusy(true); setNote(null);
    try { const r = await ep1.post(`${root}/requests/${id}/resend`, scope()); setNote({ severity: 'success', text: r.data.message }); if (r.data.result) setRows(x => [...x, { ...r.data.result, at: new Date().toISOString() }]); }
    catch (e) { setNote({ severity: 'warning', text: msg(e, 'Unable to send') }); if (e?.response?.data?.result) setRows(x => [...x, { ...e.response.data.result, at: new Date().toISOString() }]); }
    finally { setBusy(false); }
  };
  if (!rows.length && !admin) return null;
  return <Box>
    <Stack direction="row" alignItems="center" sx={{ mb: 0.75 }}>
      <Typography variant="body2" sx={{ fontWeight: 700, flex: 1 }}>Email alerts</Typography>
      {admin && status !== 'Withdrawn' && <Button size="small" onClick={resend} disabled={busy} startIcon={busy ? <CircularProgress size={14} /> : <MailOutline />}>Resend email</Button>}
    </Stack>
    {!rows.length && <Typography variant="caption" color="text.secondary">No email alerts sent yet.</Typography>}
    <Stack spacing={0.75}>{rows.slice(-5).reverse().map((r, i) => <Stack key={i} direction="row" gap={1} alignItems="flex-start">
      <Box sx={{ width: 8, height: 8, mt: 0.8, borderRadius: '50%', bgcolor: MAIL_TONE[r.status] || '#64748b', flexShrink: 0 }} />
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>{EVENT[r.event] || r.event} · <Box component="span" sx={{ color: MAIL_TONE[r.status] }}>{r.status}</Box></Typography>
        <Typography variant="caption" color="text.secondary" component="div" sx={{ overflowWrap: 'anywhere' }}>{[r.to?.join(', '), r.error, when(r.at)].filter(Boolean).join(' · ')}</Typography>
      </Box>
    </Stack>)}</Stack>
    {note && <Alert severity={note.severity} sx={{ mt: 1, borderRadius: '10px' }}>{note.text}</Alert>}
  </Box>;
}

export function ReviewDialog({ id, onClose, onActed }) {
  const [state, setState] = useState({ loading: true, error: '' }), [remarks, setRemarks] = useState(''), [busy, setBusy] = useState(''), [error, setError] = useState('');
  useEffect(() => {
    const c = new AbortController();
    ep1.get(`${root}/requests/${id}`, { params: scope(), signal: c.signal }).then(r => setState({ loading: false, ...r.data, error: '' }))
      .catch(e => { if (!c.signal.aborted) setState({ loading: false, error: msg(e, 'Unable to open this document') }); });
    return () => c.abort();
  }, [id]);
  const act = async action => {
    if (action === 'sendback' && remarks.trim().length < 3) { setError('Write what the lead should fix before sending it back'); return; }
    setBusy(action); setError('');
    try { const r = await ep1.post(`${root}/requests/${id}/act`, { ...scope(), action, remarks }); onActed(r.data.message); }
    catch (e) { setError(msg(e, 'Unable to save')); }
    finally { setBusy(''); }
  };
  const d = state.data, lead = state.lead || {};
  return <Dialog open onClose={busy ? undefined : onClose} fullWidth maxWidth="lg" PaperProps={{ sx: { borderRadius: '22px', overflow: 'hidden' } }}>
    <Stack direction="row" alignItems="center" gap={1.5} sx={{ px: 3, py: 2, color: '#fff', background: 'linear-gradient(120deg, #312e81, #6d28d9 55%, #0d9488)' }}>
      <Avatar sx={{ bgcolor: 'rgba(255,255,255,.18)', color: '#fff' }}><Description /></Avatar>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography component="div" sx={{ fontSize: '20px !important', fontWeight: 800 }} noWrap>{d ? d.documentname : 'Document'}</Typography>
        <Typography variant="body2" sx={{ opacity: 0.85 }} noWrap>{d ? `${d.leadname} · ${d.workflowname}` : ' '}</Typography>
      </Box>
      {d && <StatusChip status={d.status} />}
      <IconButton onClick={onClose} disabled={!!busy} sx={{ color: '#fff' }} aria-label="Close"><Close /></IconButton>
    </Stack>
    <DialogContent sx={{ p: 0, bgcolor: '#f8fafc' }}>
      {state.loading && <LinearProgress />}
      {state.error && <Alert severity="error" sx={{ m: 3 }}>{state.error}</Alert>}
      {d && <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1.35fr 1fr' } }}>
        <Box sx={{ p: { xs: 2, md: 3 } }}>
          <Preview url={d.url} name={d.documentname} />
          <Stack direction="row" gap={1} sx={{ mt: 1.5 }} alignItems="center">
            <Typography variant="body2" color="text.secondary" sx={{ flex: 1 }}>{d.title || d.documentname} · uploaded {day(d.uploadedat || d.createdAt)}</Typography>
            <Button size="small" href={d.url} target="_blank" rel="noopener noreferrer" endIcon={<OpenInNew />}>Open in new tab</Button>
          </Stack>
        </Box>
        <Stack spacing={2} sx={{ p: { xs: 2, md: 3 }, bgcolor: '#fff', borderLeft: { md: '1px solid #e6eaf2' } }}>
          <Stack direction="row" gap={1.5} alignItems="center">
            <Avatar src={lead.photo || undefined} sx={{ width: 48, height: 48, bgcolor: alpha('#4f46e5', 0.12), color: '#4f46e5', fontWeight: 800 }}>{initials(d.leadname)}</Avatar>
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontWeight: 800 }} noWrap>{lead.name || d.leadname}</Typography>
              <Typography variant="caption" color="text.secondary" component="div" noWrap>{[lead.email || d.leademail, lead.phone || d.leadphone].filter(Boolean).join(' · ')}</Typography>
              <Typography variant="caption" color="text.secondary" component="div" noWrap>{[d.program || d.programcode, d.academicyear, lead.category, lead.counsellorname && `Counsellor ${lead.counsellorname}`].filter(Boolean).join(' · ')}</Typography>
            </Box>
          </Stack>
          <Divider />
          <Typography sx={{ fontWeight: 800 }}>Approval steps</Typography>
          <Timeline steps={d.steps} current={d.currentstep} status={d.status} />
          {state.canAct || state.canSkip ? <Stack spacing={1.5} sx={{ p: 2, borderRadius: '16px', bgcolor: '#f8fafc', border: '1px solid #e6eaf2' }}>
            <TextField label="Remarks" value={remarks} onChange={e => setRemarks(e.target.value)} multiline minRows={2} placeholder="Required when sending back: tell the lead what to fix" inputProps={{ maxLength: 1000 }} />
            {error && <Alert severity="error">{error}</Alert>}
            <Stack direction="row" gap={1} flexWrap="wrap">
              {state.canAct && <Button variant="contained" color="success" disabled={!!busy} onClick={() => act('approve')} startIcon={busy === 'approve' ? <CircularProgress size={16} color="inherit" /> : <CheckCircle />} sx={{ borderRadius: '10px', flex: 1 }}>Approve</Button>}
              {state.canAct && <Button variant="outlined" color="error" disabled={!!busy} onClick={() => act('sendback')} startIcon={busy === 'sendback' ? <CircularProgress size={16} color="inherit" /> : <Undo />} sx={{ borderRadius: '10px', flex: 1 }}>Send back</Button>}
              {state.canSkip && <Button variant="text" disabled={!!busy} onClick={() => act('skip')} startIcon={<SkipNext />}>Skip optional step</Button>}
            </Stack>
          </Stack> : d.status === 'Pending' && <Alert severity="info" sx={{ borderRadius: '12px' }}>Waiting for step {d.currentstep + 1}: {d.steps[d.currentstep]?.name}. You can act when it is your step.</Alert>}
          <EmailLog log={d.emaillog} admin={state.admin} status={d.status} id={d._id} />
          {state.history?.length > 0 && <Box>
            <Typography variant="body2" sx={{ fontWeight: 700, mb: 0.75 }}>Other documents of this lead</Typography>
            <Stack spacing={0.75}>{state.history.slice(0, 6).map(h => <Stack key={h._id} direction="row" gap={1} alignItems="center"><Typography variant="body2" sx={{ flex: 1 }} noWrap>{h.documentname}</Typography><StatusChip status={h.status} /></Stack>)}</Stack>
          </Box>}
        </Stack>
      </Box>}
    </DialogContent>
  </Dialog>;
}

const BOXES = [['mine', 'Waiting for me'], ['done', 'I acted on'], ['all', 'All requests']];
function InboxContent() {
  const [params, setParams] = useSearchParams();
  const box = BOXES.some(([k]) => k === params.get('box')) ? params.get('box') : 'mine';
  const status = params.get('status') || '', openId = params.get('request') || '';
  const nav = useCallback(next => { const p = new URLSearchParams(params); for (const [k, v] of Object.entries(next)) { if (v) p.set(k, v); else p.delete(k); } setParams(p); }, [params, setParams]);
  const [search, setSearch] = useState(''), [revision, setRevision] = useState(0), [toast, setToast] = useState(''), [scanning, setScanning] = useState(false), [reminding, setReminding] = useState(false);
  const [state, setState] = useState({ loading: true, data: [], counts: {}, admin: false, error: '' });
  useEffect(() => {
    const c = new AbortController();
    setState(s => ({ ...s, loading: true, error: '' }));
    ep1.get(`${root}/inbox`, { params: { ...scope(), box, status, search }, signal: c.signal })
      .then(r => setState({ loading: false, data: r.data.data || [], counts: r.data.counts || {}, admin: !!r.data.admin, error: '' }))
      .catch(e => { if (!c.signal.aborted) setState(s => ({ ...s, loading: false, error: msg(e, 'Unable to load approvals') })); });
    return () => c.abort();
  }, [box, status, search, revision]);
  const open = useCallback(id => nav({ request: id }), [nav]);
  const acted = text => { setToast(text); nav({ request: '' }); setRevision(v => v + 1); };
  const scan = async () => {
    setScanning(true);
    try { const r = await ep1.post(`${root}/sync-all`, scope()); setToast(r.data.message); setRevision(v => v + 1); }
    catch (e) { setToast(msg(e, 'Unable to scan documents')); } finally { setScanning(false); }
  };
  const remind = async () => {
    setReminding(true);
    try { const r = await ep1.post(`${root}/reminders/run`, scope()); setToast(r.data.message); }
    catch (e) { setToast(msg(e, 'Unable to send reminders')); } finally { setReminding(false); }
  };
  const c = state.counts;
  const tiles = [['mine', 'Waiting for me', c.mine, '#4f46e5', Inbox], ['overdue', 'Overdue', c.overdue, '#dc2626', WarningAmber], ['done', 'I acted on', c.done, '#059669', DoneAll],
    ...(state.admin ? [['all', 'All pending', c.pending, '#d97706', HourglassTop]] : [])];
  const boxes = useMemo(() => BOXES.filter(([k]) => k !== 'all' || state.admin), [state.admin]);

  return <Stack spacing={3} sx={{ p: { xs: 2, md: 3 }, minWidth: 0 }}>
      <Box sx={{ borderRadius: '22px', p: { xs: 2.5, md: 3.5 }, color: '#fff', position: 'relative', overflow: 'hidden', background: 'linear-gradient(120deg, #1e1b4b, #4f46e5 55%, #0d9488)' }}>
        <Box sx={{ position: 'absolute', right: -60, top: -60, width: 240, height: 240, borderRadius: '50%', bgcolor: 'rgba(255,255,255,.08)' }} />
        <Stack direction={{ xs: 'column', md: 'row' }} gap={2} alignItems={{ md: 'center' }} sx={{ position: 'relative' }}>
          <Box sx={{ flex: 1 }}>
            <Typography sx={{ opacity: 0.85 }}>Hello{global1.name ? `, ${global1.name}` : ''}</Typography>
            <Typography component="div" sx={{ fontSize: { xs: '24px !important', md: '30px !important' }, fontWeight: 800, lineHeight: 1.2 }}>Document approvals</Typography>
            <Typography sx={{ opacity: 0.85, mt: 0.5 }}>Lead documents waiting for you, as a named approver or through your role.</Typography>
          </Box>
          {state.admin && <Stack direction={{ xs: 'column', sm: 'row' }} gap={1} sx={{ alignSelf: { xs: 'flex-start', md: 'center' } }}>
            <Tooltip describeChild title="Overdue documents are reminded automatically every morning; this sends today's reminders now">
              <Button variant="contained" onClick={remind} disabled={reminding} startIcon={reminding ? <CircularProgress size={16} color="inherit" /> : <NotificationsActive />}
                sx={{ bgcolor: 'rgba(255,255,255,.16)', '&:hover': { bgcolor: 'rgba(255,255,255,.26)' }, borderRadius: '12px' }}>Send overdue reminders</Button>
            </Tooltip>
            <Button variant="contained" onClick={scan} disabled={scanning} startIcon={scanning ? <CircularProgress size={16} color="inherit" /> : <SyncAlt />}
              sx={{ bgcolor: 'rgba(255,255,255,.16)', '&:hover': { bgcolor: 'rgba(255,255,255,.26)' }, borderRadius: '12px' }}>Scan existing documents</Button>
          </Stack>}
        </Stack>
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: `repeat(${tiles.length}, 1fr)` }, gap: 2 }}>
        {tiles.map(([key, label, n, color, Icon]) => <Card key={key} elevation={0} sx={{ borderRadius: '18px', border: '1px solid', borderColor: alpha(color, (key === box || (key === 'overdue' && box === 'mine')) ? 0.5 : 0.18) }}>
          <CardActionArea onClick={() => nav({ box: key === 'overdue' ? 'mine' : key, status: key === 'all' ? 'Pending' : '' })} sx={{ p: 2 }} aria-label={label}>
            <Stack direction="row" gap={1.5} alignItems="center">
              <Avatar variant="rounded" sx={{ borderRadius: '12px', bgcolor: alpha(color, 0.12), color }}><Icon /></Avatar>
              <Box><Big color={color}>{n === null || n === undefined ? '–' : fmt(n)}</Big><Typography variant="caption" color="text.secondary">{label}</Typography></Box>
            </Stack>
          </CardActionArea>
        </Card>)}
      </Box>

      <Stack direction={{ xs: 'column', md: 'row' }} gap={1.5} alignItems={{ md: 'center' }}>
        <Tabs value={box} onChange={(_, v) => nav({ box: v, status: '' })} sx={{ flex: 1, minHeight: 40, '& .MuiTab-root': { textTransform: 'none', fontWeight: 700, minHeight: 40 } }}>
          {boxes.map(([k, label]) => <Tab key={k} value={k} label={label} />)}
        </Tabs>
        {box !== 'mine' && <Stack direction="row" gap={0.75} flexWrap="wrap">{['', 'Pending', 'Approved', 'Sent back', 'Withdrawn'].map(s => <Chip key={s || 'any'} label={s || 'Any status'} clickable onClick={() => nav({ status: s })}
          color={status === s ? 'primary' : 'default'} variant={status === s ? 'filled' : 'outlined'} />)}</Stack>}
        <InboxSearch onChange={setSearch} />
        <Tooltip title="Refresh"><span><IconButton onClick={() => setRevision(v => v + 1)} disabled={state.loading}><Refresh /></IconButton></span></Tooltip>
      </Stack>
      {state.loading && <LinearProgress sx={{ borderRadius: 2 }} />}
      {state.error && <Alert severity="error" action={<Button onClick={() => setRevision(v => v + 1)} startIcon={<Replay />}>Retry</Button>}>{state.error}</Alert>}
      {!state.loading && !state.error && !state.data.length && <Stack alignItems="center" spacing={1} sx={{ py: 6, borderRadius: '22px', border: '2px dashed #e2e8f0', bgcolor: '#fff' }}>
        <CheckCircle sx={{ fontSize: 52, color: '#a7f3d0' }} />
        <Typography sx={{ fontWeight: 800 }}>{box === 'mine' ? (search ? 'Nothing matches your search' : 'All caught up') : 'No documents here'}</Typography>
        <Typography variant="body2" color="text.secondary" textAlign="center" sx={{ maxWidth: 460 }}>{box === 'mine' ? 'No lead documents are waiting for you. New uploads appear here when a workflow step names you or your role.' : 'Try another status or clear the search.'}</Typography>
      </Stack>}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(auto-fill, minmax(320px, 1fr))' }, gap: 2.5 }}>
        {state.data.map(row => <RequestCard key={row._id} row={row} onOpen={open} />)}
      </Box>
      {state.data.length >= 500 && <Typography variant="caption" color="text.secondary">Showing the first 500. Use search to narrow down.</Typography>}
      {openId && <ReviewDialog key={openId} id={openId} onClose={() => nav({ request: '' })} onActed={acted} />}
      <Snackbar open={!!toast} autoHideDuration={4500} onClose={() => setToast('')} message={toast} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }} />
    </Stack>;
}
export default function Crm2DocApprovalInbox() {
  return <MenuPageShell title="Document approvals"><InboxContent /></MenuPageShell>;
}

// Document approval status of one lead, for the staff lead screens (lead details and lead edit). Review opens the same
// review popup as the inbox; approvers can act there.
export function LeadDocumentApprovals({ lead, documents }) {
  const [rows, setRows] = useState(null), [error, setError] = useState(''), [openId, setOpenId] = useState(''), [revision, setRevision] = useState(0), [toast, setToast] = useState('');
  const docs = documents || lead?.documents || [];
  useEffect(() => {
    if (!lead?._id) return undefined;
    const c = new AbortController();
    ep1.get(`${root}/lead/${lead._id}/requests`, { params: scope(), signal: c.signal }).then(r => { setRows(r.data.data || []); setError(''); })
      .catch(e => { if (!c.signal.aborted) { setRows([]); setError(msg(e, 'Unable to load document approvals')); } });
    return () => c.abort();
  }, [lead?._id, revision]);
  const byUrl = useMemo(() => { const m = {}; for (const r of rows || []) if (!m[r.url] && r.status !== 'Withdrawn') m[r.url] = r; return m; }, [rows]);
  if (!docs.length) return <Typography color="text.secondary">No documents uploaded.</Typography>;
  return <Box>
    {error && <Alert severity="warning" sx={{ mb: 1.5 }}>{error}</Alert>}
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' }, gap: 1.5 }}>{docs.map((doc, i) => {
      const r = byUrl[doc.url], step = r && r.status === 'Pending' ? r.steps[r.currentstep] : null;
      return <Stack key={`${doc.url}-${i}`} spacing={1} sx={{ p: 1.5, borderRadius: '14px', bgcolor: 'background.paper', border: '1px solid', borderColor: r ? alpha((STATUS[r.status] || STATUS.Pending).color, 0.3) : 'divider' }} data-testid="lead-document">
        <Stack direction="row" gap={1.25} alignItems="center">
          <Description sx={{ color: '#2563eb' }} />
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography component="a" href={doc.url} target="_blank" rel="noopener noreferrer" sx={{ fontWeight: 700, color: '#2563eb', overflowWrap: 'anywhere', display: 'block' }}>{doc.title || doc.documentname}</Typography>
            <Typography variant="caption" color="text.secondary" component="div">{doc.documentname}{doc.uploadedat ? ` · ${day(doc.uploadedat)}` : ''}</Typography>
          </Box>
        </Stack>
        <Stack direction="row" gap={1} alignItems="center" flexWrap="wrap">
          {rows === null ? <Typography variant="caption" color="text.secondary">Checking approval…</Typography>
            : r ? <><StatusChip status={r.status} />{step && <Typography variant="caption" color="text.secondary" sx={{ flex: 1 }}>Step {r.currentstep + 1}/{r.steps.length}: {step.name}</Typography>}
              <Button size="small" onClick={() => setOpenId(r._id)} sx={{ ml: 'auto' }}>Review</Button></>
              : <Typography variant="caption" color="text.secondary">No approval workflow for this document</Typography>}
        </Stack>
        {r?.status === 'Sent back' && <Typography variant="caption" sx={{ color: STATUS['Sent back'].color }}>{r.steps.find(s => s.status === 'Sent back')?.remarks}</Typography>}
      </Stack>;
    })}</Box>
    {openId && <ReviewDialog key={openId} id={openId} onClose={() => setOpenId('')} onActed={text => { setToast(text); setOpenId(''); setRevision(v => v + 1); }} />}
    <Snackbar open={!!toast} autoHideDuration={4000} onClose={() => setToast('')} message={toast} />
  </Box>;
}
