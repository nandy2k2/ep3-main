// The screens of the campus visit dashboard (CRM 2 Admin Dashboard 2 > Form setup > Campus visit form): visit forms, token
// board, program journeys (levels and counsellors), counters, counter bookings and the TV display. They use the same API,
// data and page permissions as the CRM 2 Campus Queue menu. All adding and editing happens in popups.
import React, { memo, useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import {
  Alert, Autocomplete, Avatar, Box, Button, ButtonBase, Checkbox, Chip, CircularProgress, Dialog, DialogActions, DialogContent, FormControlLabel, IconButton, InputAdornment, Link,
  Skeleton, Snackbar, Stack, Switch, TextField, Tooltip, Typography
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import {
  AccessTime, Add, ApartmentOutlined, CheckCircleOutline, ChevronLeft, ChevronRight, Close, ConfirmationNumberOutlined, ContentCopy, DownloadOutlined, EditOutlined, EventAvailableOutlined, HeadsetMicOutlined,
  OpenInNew, PersonAddAlt1Outlined, QrCode2, Refresh, Save, SchemaOutlined, Search, StorefrontOutlined, TvOutlined, WarningAmberRounded
} from '@mui/icons-material';
import QRCode from 'qrcode';
import ep1 from '../api/ep1';
import global1 from './global1';
import { FieldTheme, inputScope } from './crm2FieldTheme';
import { ProgramChoice } from './Crm2ProgramPages';
import { BOARD_BACKGROUND, QueueBoard } from './Crm2QueueBoard';

const root = '/api/v2/crm2-campus-queue';
export const COLOR = '#7c3aed', STATUS = { Waiting: '#d97706', Serving: '#2563eb', Completed: '#059669' };
const OK = '#059669', WARN = '#b45309', MUTED = '#64748b';
export const auth = signal => ({ headers: { Authorization: `Bearer ${global1.token}` }, signal });
export const msg = e => (e?.response?.status === 404 ? 'This is not available on the server yet. Restart or deploy the backend.' : e?.response?.data?.message || e?.message || 'Something went wrong');
export const fmt = n => Number(n || 0).toLocaleString('en-IN');
const lookup = { get: (url, config) => ep1.get(url, { ...config, headers: { Authorization: `Bearer ${global1.token}` } }) };
const plural = (n, one, many = `${one}s`) => `${fmt(n)} ${n === 1 ? one : many}`;
const has = (q, ...values) => !q || values.some(v => String(v ?? '').toLowerCase().includes(q));
const place = c => [c?.building, c?.floor && `Floor ${String(c.floor).replace(/^floor\s+/i, '')}`].filter(Boolean).join(' · ');
const surface = { borderRadius: '20px', bgcolor: '#fff', border: '1px solid #e6eaf2', boxShadow: '0 10px 30px rgba(15,23,42,.05)', minWidth: 0 };
const primary = color => ({ borderRadius: '12px', px: 2, bgcolor: color, boxShadow: `0 8px 20px ${alpha(color, 0.28)}`, '&:hover': { bgcolor: color, filter: 'brightness(.93)' } });

function useLoad(url, params, revision) {
  const [state, setState] = useState({ data: null, error: '', loading: true }), key = JSON.stringify(params);
  useEffect(() => {
    const c = new AbortController(); setState(s => ({ ...s, error: '', loading: true }));
    ep1.get(url, { ...auth(c.signal), params: JSON.parse(key) }).then(r => { if (!c.signal.aborted) setState({ data: r.data, error: '', loading: false }); })
      .catch(e => { if (!c.signal.aborted) setState(s => ({ ...s, error: msg(e), loading: false })); });
    return () => c.abort();
  }, [url, key, revision]);
  return state;
}
async function exportExcel(name, rows) {
  const XLSX = await import('xlsx'), book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(rows), 'Sheet1'); XLSX.writeFile(book, `${name}.xlsx`);
}

/* ---------- shared pieces ---------- */
export const Figure = ({ value, label, color }) => <Box sx={{ px: 1.75, py: 1, borderRadius: '14px', bgcolor: alpha(color, 0.07), minWidth: 88 }}>
  <Typography component="div" sx={{ fontSize: '22px !important', fontWeight: 800, color, lineHeight: 1.15 }}>{value === undefined || value === null ? '–' : fmt(value)}</Typography><Typography variant="caption" color="text.secondary">{label}</Typography></Box>;
const Heading = ({ size = 17, children, sx }) => <Typography component="div" sx={{ fontSize: `${size}px !important`, fontWeight: 800, color: '#0f172a', lineHeight: 1.3, overflowWrap: 'anywhere', ...sx }}>{children}</Typography>;
const Pill = ({ color, label, icon }) => <Chip size="small" label={label} icon={icon} sx={{ fontWeight: 700, bgcolor: alpha(color, 0.1), color, '& .MuiChip-icon': { color } }} />;
const Person = ({ name, size = 32, color }) => <Avatar sx={{ width: size, height: size, fontSize: size * 0.4, fontWeight: 700, background: `linear-gradient(135deg, ${color}, ${alpha(color, 0.65)})` }}>{String(name || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase()}</Avatar>;
// Filter tiles: a figure that also filters the screen.
const Tiles = ({ items, value, onChange }) => <Box role="group" aria-label="Filter" sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: `repeat(${items.length}, 1fr)` }, gap: 1.5 }}>{items.map(([key, label, n, color]) => { const on = value === key;
  return <ButtonBase key={key || 'all'} aria-pressed={on} aria-label={`${label} (${fmt(n)})`} onClick={() => onChange(key)} sx={{ display: 'block', textAlign: 'left', p: 2, borderRadius: '18px', border: '1px solid', borderColor: on ? color : '#e6eaf2', bgcolor: on ? color : '#fff', boxShadow: on ? `0 12px 26px ${alpha(color, 0.3)}` : '0 6px 18px rgba(15,23,42,.04)', transition: 'all .15s', '&:hover': { borderColor: color } }}>
    <Typography component="div" sx={{ fontSize: '26px !important', fontWeight: 800, lineHeight: 1.1, color: on ? '#fff' : color }}>{fmt(n)}</Typography><Typography variant="body2" sx={{ color: on ? 'rgba(255,255,255,.9)' : MUTED, fontWeight: 600 }}>{label}</Typography></ButtonBase>; })}</Box>;
const SearchBox = memo(function SearchBox({ label, onSearch }) {
  const [text, setText] = useState(''), deferred = useDeferredValue(text);
  useEffect(() => { onSearch(deferred.trim().toLowerCase()); }, [deferred, onSearch]);
  return <TextField size="small" label={label} value={text} onChange={e => setText(e.target.value)} sx={{ flex: '1 1 240px', maxWidth: { sm: 380 } }} InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment> }} />;
});
const Toolbar = ({ children }) => <Stack direction="row" gap={1.5} alignItems="center" flexWrap="wrap" sx={{ ...surface, p: 1.5 }}>{children}</Stack>;
const RefreshButton = ({ loading, onClick }) => <Tooltip title="Refresh"><span><IconButton aria-label="Reload" disabled={loading} onClick={onClick}>{loading ? <CircularProgress size={20} /> : <Refresh />}</IconButton></span></Tooltip>;
const Empty = ({ icon: Icon, title, text, color, action }) => <Stack alignItems="center" spacing={1} sx={{ ...surface, py: 6, px: 2, textAlign: 'center' }}><Avatar sx={{ width: 68, height: 68, bgcolor: alpha(color, 0.1), color }}><Icon sx={{ fontSize: 34 }} /></Avatar><Heading size={18}>{title}</Heading><Typography color="text.secondary">{text}</Typography>{action}</Stack>;
const Failed = ({ error, retry }) => error ? <Alert severity="error" sx={{ borderRadius: '14px' }} action={<Button onClick={retry}>Retry</Button>}>{error}</Alert> : null;
const Loading = () => <Stack spacing={2}>{[0, 1, 2].map(i => <Skeleton key={i} variant="rounded" height={130} sx={{ borderRadius: '20px' }} />)}</Stack>;
const Toast = ({ text, clear }) => <Snackbar open={!!text} autoHideDuration={4500} onClose={clear} message={text} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }} />;
function Popup({ title, note, icon: Icon, color, onClose, children, actions, busy, maxWidth = 'sm' }) {
  return <Dialog open fullWidth maxWidth={maxWidth} onClose={busy ? undefined : onClose} sx={{ '& .MuiDialog-container': { pt: '65px', boxSizing: 'border-box' } }} PaperProps={{ sx: { borderRadius: '22px', my: 2, maxHeight: 'calc(100% - 32px)' } }}>
    <Stack direction="row" alignItems="center" gap={1.5} sx={{ px: 3, py: 2, background: `linear-gradient(120deg, ${alpha(color, 0.14)}, ${alpha(color, 0.03)})`, borderBottom: '1px solid', borderColor: alpha(color, 0.15) }}>
      <Avatar variant="rounded" sx={{ borderRadius: '14px', width: 44, height: 44, bgcolor: color, color: '#fff' }}><Icon /></Avatar>
      <Box sx={{ flex: 1, minWidth: 0 }}><Heading size={18}>{title}</Heading>{note && <Typography variant="caption" color="text.secondary">{note}</Typography>}</Box>
      <IconButton aria-label="Close" disabled={busy} onClick={onClose}><Close /></IconButton>
    </Stack>
    <FieldTheme><DialogContent sx={{ ...inputScope, pt: '22px !important' }}>{children}</DialogContent></FieldTheme>
    {actions && <DialogActions sx={{ px: 3, pb: 2.5 }}>{actions}</DialogActions>}
  </Dialog>;
}
const SaveActions = ({ busy, onClose, onSave, label, color, disabled }) => <><Button disabled={busy} onClick={onClose}>Cancel</Button><Button variant="contained" disabled={busy || disabled} startIcon={busy ? <CircularProgress size={16} color="inherit" /> : <Save />} onClick={onSave} sx={primary(color)}>{label}</Button></>;
// Runs one save: shows the error in the popup, or closes it through onDone.
function useSave(request, onDone) {
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const run = async () => { setBusy(true); setError(''); try { onDone((await request()).data); } catch (e) { setError(msg(e)); setBusy(false); } };
  return { busy, error, run };
}
const copyText = async (text, done) => { try { await navigator.clipboard.writeText(text); done('Link copied'); } catch { done('Could not copy. Select the link and copy it yourself.'); } };
function useQr(href, width) {
  const [qr, setQr] = useState('');
  useEffect(() => { let on = true; setQr(''); if (href) QRCode.toDataURL(href, { width, margin: 1 }).then(d => { if (on) setQr(d); }).catch(() => {}); return () => { on = false; }; }, [href, width]);
  return qr;
}

/* ---------- campus visit forms ---------- */
const REQUIRED = ['name', 'email', 'phone'];
const fieldLabel = f => ({ academicyear: 'Academic year', pincode: 'PIN code', fathername: "Father's name", mothername: "Mother's name", guardianname: 'Guardian name', guardianmobile: 'Guardian mobile', guardianemail: 'Guardian email', annualincome: 'Annual income' }[f] || f[0].toUpperCase() + f.slice(1));
const formLink = f => { const url = new URL(`/crm2-public-lead-form/${f.key}`, window.location.origin); for (const k of ['colid', 'source', 'utmsource']) url.searchParams.set(k, f[k]); return url.href; };
function VisitFormEditor({ record, options, onClose, onSaved }) {
  const [form, setForm] = useState({ title: '', source: '', utmsource: '', fields: REQUIRED, active: true, ...record }), [tried, setTried] = useState(false);
  const set = patch => setForm(f => ({ ...f, ...patch })), title = String(form.title || '').trim();
  const errors = { title: !title ? 'Enter the form title' : title.length > 150 ? 'Keep the title under 150 characters' : options.forms.some(f => f._id !== record._id && String(f.title || '').trim().toLowerCase() === title.toLowerCase()) ? 'Another campus visit form has this title' : '', source: form.source ? '' : 'Choose a source', utmsource: form.utmsource ? '' : 'Choose a UTM source' };
  const { busy, error, run } = useSave(() => ep1.post('/api/v2/crm2-lead-forms/save', { title, source: form.source, utmsource: form.utmsource, fields: form.fields, active: form.active, id: record._id, campus: true }, auth()), onSaved);
  const save = () => { setTried(true); if (!Object.values(errors).some(Boolean)) run(); };
  const pick = (key, label, list, link) => <Box><Autocomplete options={[...new Set(list.map(r => r.name))]} value={form[key] || null} onChange={(_, v) => set({ [key]: v || '' })} renderInput={p => <TextField {...p} size="small" label={`${label} *`} error={tried && !!errors[key]} helperText={tried && errors[key]} />} />
    <Link href={link} target="_blank" rel="noreferrer" sx={{ fontSize: 12.5 }}>Add a new {label.replace('Source', 'source')}</Link></Box>;
  return <Popup title={record._id ? 'Edit campus visit form' : 'New campus visit form'} note="Program is always asked. Name, email and phone are required." icon={QrCode2} color={COLOR} busy={busy} onClose={onClose} actions={<SaveActions busy={busy} onClose={onClose} onSave={save} label="Save form" color={COLOR} />}>
    <Stack spacing={2}>{error && <Alert severity="error">{error}</Alert>}
      <TextField size="small" label="Form title *" value={form.title} onChange={e => set({ title: e.target.value })} error={!!errors.title && (tried || !!title)} helperText={(tried || title) && errors.title} />
      {pick('source', 'Source', options.sources, '/crm2-source-master')}{pick('utmsource', 'UTM source', options.utmsources, '/crm2-utmsource-master')}
      <Autocomplete multiple disableCloseOnSelect options={options.fields} value={form.fields || REQUIRED} getOptionLabel={fieldLabel} onChange={(_, v) => set({ fields: [...new Set([...REQUIRED, ...v])] })} renderOption={(p, f, { selected }) => <li {...p} key={f}><Checkbox size="small" checked={selected} disabled={REQUIRED.includes(f)} />{fieldLabel(f)}</li>} renderInput={p => <TextField {...p} size="small" label="Fields on the form" />} />
      <FormControlLabel control={<Switch checked={!!form.active} onChange={e => set({ active: e.target.checked })} />} label="Active: visitors can open the form" />
    </Stack>
  </Popup>;
}
const FormCard = memo(function FormCard({ form, onEdit, notify }) {
  const href = formLink(form), qr = useQr(form.active ? href : '', 360), color = form.active ? COLOR : MUTED, fields = form.fields || [];
  return <Box sx={{ ...surface, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
    <Stack direction="row" alignItems="flex-start" gap={1} sx={{ p: 2.25, color: '#fff', background: form.active ? 'linear-gradient(120deg, #6d28d9, #4f46e5 60%, #2563eb)' : 'linear-gradient(120deg, #64748b, #94a3b8)' }}>
      <Box sx={{ flex: 1, minWidth: 0 }}><Heading size={18} sx={{ color: '#fff' }}>{form.title}</Heading><Typography variant="body2" sx={{ opacity: 0.85 }}>{form.source} · {form.utmsource}</Typography></Box>
      <Chip size="small" label={form.active ? 'Active' : 'Inactive'} sx={{ fontWeight: 700, bgcolor: 'rgba(255,255,255,.2)', color: '#fff' }} />
      <Tooltip title="Edit"><IconButton size="small" aria-label={`Edit ${form.title}`} onClick={() => onEdit(form)} sx={{ color: '#fff', bgcolor: 'rgba(255,255,255,.18)', '&:hover': { bgcolor: 'rgba(255,255,255,.3)' } }}><EditOutlined fontSize="small" /></IconButton></Tooltip>
    </Stack>
    <Stack direction={{ xs: 'column', sm: 'row' }} gap={2.5} sx={{ p: 2.25, flex: 1 }}>
      <Box sx={{ width: 164, height: 164, flexShrink: 0, alignSelf: 'center', p: 1, borderRadius: '18px', border: '1px solid', borderColor: alpha(color, 0.25), display: 'grid', placeItems: 'center' }}>{qr ? <Box component="img" src={qr} alt={`QR code for ${form.title}`} sx={{ width: '100%', height: '100%' }} /> : <QrCode2 sx={{ fontSize: 80, color: alpha(MUTED, 0.3) }} />}</Box>
      <Stack spacing={1.5} sx={{ flex: 1, minWidth: 0 }}>
        <Box><Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>{plural(fields.length, 'field')}</Typography><Stack direction="row" gap={0.75} flexWrap="wrap" sx={{ mt: 0.5 }}>{fields.slice(0, 6).map(f => <Pill key={f} color={color} label={fieldLabel(f)} />)}{fields.length > 6 && <Tooltip title={fields.slice(6).map(fieldLabel).join(', ')}><span><Pill color={MUTED} label={`+${fields.length - 6} more`} /></span></Tooltip>}</Stack></Box>
        <Box sx={{ flex: 1 }} />
        {form.active ? <Stack direction="row" gap={1} flexWrap="wrap">
          <Button size="small" variant="contained" startIcon={<ContentCopy />} onClick={() => copyText(href, notify)} sx={primary(COLOR)}>Copy link</Button>
          <Button size="small" variant="outlined" component="a" href={href} target="_blank" rel="noreferrer" startIcon={<OpenInNew />} sx={{ borderRadius: '12px' }}>Open</Button>
          {qr && <Button size="small" variant="outlined" component="a" href={qr} download={`${form.title}-qr.png`} startIcon={<DownloadOutlined />} sx={{ borderRadius: '12px' }}>QR code</Button>}
        </Stack> : <Typography variant="body2" color="text.secondary">Turn it on in Edit to share the link and QR code.</Typography>}
      </Stack>
    </Stack>
  </Box>;
});
export function VisitForms() {
  const [revision, setRevision] = useState(0), [editing, setEditing] = useState(null), [toast, setToast] = useState(''), [show, setShow] = useState('');
  const { data: options, error, loading } = useLoad('/api/v2/crm2-lead-forms/setup', { campus: true }, revision), forms = options?.forms || [], on = forms.filter(f => f.active).length, reload = () => setRevision(v => v + 1);
  const add = <Button variant="contained" startIcon={<Add />} disabled={!options} onClick={() => setEditing({})} sx={primary(COLOR)}>New campus visit form</Button>;
  return <Stack spacing={2.5}>
    <Failed error={error} retry={reload} />{loading && !options && <Loading />}
    {options && !forms.length && <Empty icon={QrCode2} color={COLOR} title="No campus visit form yet" text="Create one, then print its QR code for reception." action={add} />}
    {forms.length > 0 && <><Tiles value={show} onChange={setShow} items={[['', 'All forms', forms.length, COLOR], ['on', 'Active', on, OK], ['off', 'Inactive', forms.length - on, MUTED]]} />
      <Toolbar><Typography variant="body2" color="text.secondary" sx={{ flex: '1 1 260px' }}>Each visitor who submits a form becomes a lead and joins the first active step of the chosen program.</Typography><RefreshButton loading={loading} onClick={reload} />{add}</Toolbar>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' }, gap: 2 }}>{forms.filter(f => !show || !!f.active === (show === 'on')).map(f => <FormCard key={f._id} form={f} onEdit={setEditing} notify={setToast} />)}</Box></>}
    {editing && <VisitFormEditor record={editing} options={options} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); setToast('Campus visit form saved'); }} />}
    <Toast text={toast} clear={() => setToast('')} />
  </Stack>;
}

/* ---------- token board ---------- */
function IssuePopup({ onClose, onIssued }) {
  const color = STATUS.Serving, [program, setProgram] = useState(null), [lead, setLead] = useState(null), [token, setToken] = useState(null);
  const { busy, error, run } = useSave(() => ep1.post(`${root}/tokens`, { programcode: program.programcode, leadid: lead._id }, auth()), d => { setToken(d); onIssued(); });
  return <Popup title="Generate token" note="For a lead at reception. Tokens are always for today." icon={ConfirmationNumberOutlined} color={color} busy={busy && !token} onClose={onClose}
    actions={token ? <Button variant="contained" onClick={onClose} sx={primary(color)}>Done</Button> : <SaveActions busy={busy} disabled={!program || !lead} onClose={onClose} onSave={run} label="Generate token" color={color} />}>
    {token ? <Stack alignItems="center" sx={{ p: 3, borderRadius: '22px', border: '2px dashed', borderColor: alpha(color, 0.4), background: `linear-gradient(160deg, ${alpha(color, 0.1)}, ${alpha(COLOR, 0.06)})`, textAlign: 'center' }}>
      <Typography sx={{ fontWeight: 700, color }}>{token.existing ? 'This lead already has a token today' : 'Token generated'}</Typography>
      <Typography component="div" sx={{ fontSize: '72px !important', fontWeight: 900, lineHeight: 1.1, color: '#0f172a' }}>{token.data.number}</Typography>
      <Heading>{token.data.lead || lead.name}</Heading><Typography color="text.secondary">{token.data.program} · Step {token.data.level}{token.data.title ? `: ${token.data.title}` : ''}</Typography>
    </Stack> : <Stack spacing={2}>{error && <Alert severity="error">{error}</Alert>}<ProgramChoice title="Program" endpoint={`${root}/programs`} api={lookup} value={program} onChange={setProgram} disabled={busy} /><ProgramChoice title="Lead" endpoint={`${root}/leads`} api={lookup} value={lead} onChange={setLead} disabled={busy} /></Stack>}
  </Popup>;
}
const clock = v => (v ? new Date(v).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }) : '');
const Ticket = memo(function Ticket({ token, color }) {
  return <Stack direction="row" sx={{ borderRadius: '16px', bgcolor: '#fff', border: '1px solid #e6eaf2', overflow: 'hidden', boxShadow: '0 4px 14px rgba(15,23,42,.05)' }}>
    <Box sx={{ width: 66, flexShrink: 0, display: 'grid', placeItems: 'center', bgcolor: alpha(color, 0.1), borderRight: '2px dashed', borderColor: alpha(color, 0.35) }}><Typography component="div" sx={{ fontSize: '24px !important', fontWeight: 900, color }}>{token.number}</Typography></Box>
    <Box sx={{ p: 1.25, minWidth: 0, flex: 1 }}><Heading size={14.5}>{token.lead}</Heading><Typography variant="caption" color="text.secondary" component="div" noWrap title={token.program}>{token.program}</Typography>
      <Stack direction="row" gap={0.75} flexWrap="wrap" alignItems="center" sx={{ mt: 0.75 }}><Pill color={MUTED} label={`${token.level}. ${token.title}`} />{token.counter && <Pill color={color} label={`Counter ${token.counter}`} />}{token.createdAt && <Typography variant="caption" color="text.secondary"><AccessTime sx={{ fontSize: 13, verticalAlign: '-2px' }} /> {clock(token.createdAt)}</Typography>}</Stack></Box>
  </Stack>;
});
const COLUMN_NOTE = { Waiting: 'No one is waiting', Serving: 'No one is being served', Completed: 'No visit completed yet' };
const Lane = memo(function Lane({ status, rows }) {
  const [limit, setLimit] = useState(25), color = STATUS[status];
  return <Box role="region" aria-label={status} sx={{ borderRadius: '20px', bgcolor: alpha(color, 0.05), border: '1px solid', borderColor: alpha(color, 0.18), borderTop: `4px solid ${color}`, p: 1.5, minWidth: 0 }}>
    <Stack direction="row" alignItems="center" sx={{ mb: 1.5, px: 0.5 }}><Heading size={16} sx={{ flex: 1 }}>{status}</Heading><Pill color={color} label={fmt(rows.length)} /></Stack>
    <Stack spacing={1.25}>{rows.slice(0, limit).map(t => <Ticket key={t._id} token={t} color={color} />)}</Stack>
    {!rows.length && <Typography variant="body2" color="text.secondary" sx={{ py: 4, textAlign: 'center' }}>{COLUMN_NOTE[status]}</Typography>}
    {rows.length > limit && <Button fullWidth onClick={() => setLimit(n => n + 50)} sx={{ mt: 1 }}>Show more ({fmt(rows.length - limit)})</Button>}
  </Box>;
});
export function Tokens({ data, onChanged }) {
  const [q, setQ] = useState(''), [program, setProgram] = useState(null), [issuing, setIssuing] = useState(false), all = data?.tokens, color = STATUS.Serving;
  const rows = useMemo(() => (all || []).filter(t => (!program || t.programcode === program.programcode) && has(q, t.number, t.lead, t.counter, t.title)), [all, q, program]);
  const lanes = useMemo(() => Object.keys(STATUS).map(s => [s, rows.filter(t => t.status === s)]), [rows]);
  return <Stack spacing={2.5}>
    <Toolbar><SearchBox label="Search token, visitor or counter" onSearch={setQ} />
      <Autocomplete options={data?.queue?.programs || []} value={program} onChange={(_, v) => setProgram(v)} getOptionLabel={p => `${p.program} (${p.programcode})`} isOptionEqualToValue={(a, b) => a.programcode === b.programcode} renderInput={p => <TextField {...p} size="small" label="Program" />} sx={{ flex: '1 1 220px', maxWidth: 320 }} />
      <Box sx={{ flex: 1 }} /><Button startIcon={<DownloadOutlined />} disabled={!rows.length} onClick={() => exportExcel(`campus-queue-${data.day}`, rows.map(t => ({ Token: t.number, Visitor: t.lead, Program: t.program, 'Program code': t.programcode, Level: t.level, Step: t.title, Counter: t.counter, Status: t.status })))}>Excel</Button>
      <Button variant="contained" startIcon={<Add />} onClick={() => setIssuing(true)} sx={primary(color)}>Generate token</Button></Toolbar>
    {all?.length >= 2000 && <Alert severity="info">Showing the first 2,000 tokens.</Alert>}
    {!data ? <Loading /> : <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' }, gap: 2, alignItems: 'start' }}>{lanes.map(([s, list]) => <Lane key={s} status={s} rows={list} />)}</Box>}
    {issuing && <IssuePopup onClose={() => setIssuing(false)} onIssued={onChanged} />}
  </Stack>;
}

/* ---------- levels and counsellors: one journey per program ---------- */
const byProgram = rows => { const map = new Map(); for (const r of rows) { if (!map.has(r.programcode)) map.set(r.programcode, { program: r.program, programcode: r.programcode, rows: [] }); map.get(r.programcode).rows.push(r); } return [...map.values()]; };
const JOURNEY = '#4f46e5';
function LevelEditor({ record, rows, onClose, onSaved }) {
  const [program, setProgram] = useState(record.programcode ? { program: record.program, programcode: record.programcode } : null), [tried, setTried] = useState(false);
  const [draft, setDraft] = useState({ level: record.level ?? '', title: record.title || '', description: record.description || '', active: record.active || 'Yes' });
  const set = patch => setDraft(d => ({ ...d, ...patch })), level = Number(draft.level), title = draft.title.trim();
  const pickProgram = p => { setProgram(p); if (p && !record._id) set({ level: Math.max(0, ...rows.filter(r => r.programcode === p.programcode).map(r => r.level)) + 1 }); };
  const errors = { program: program?.programcode ? '' : 'Choose a program', level: !Number.isSafeInteger(level) || level < 1 ? 'Enter a whole number from 1' : rows.some(r => r._id !== record._id && r.programcode === program?.programcode && r.level === level) ? `Step ${level} already exists for this program` : '', title: title ? '' : 'Enter what happens at this step' };
  const { busy, error, run } = useSave(() => ep1.post(`${root}/levels`, { ...draft, title, level, id: record._id, programcode: program.programcode }, auth()), onSaved);
  const save = () => { setTried(true); if (!Object.values(errors).some(Boolean)) run(); };
  return <Popup title={record._id ? 'Edit step' : 'Add step'} note="A visitor goes through the active steps in order." icon={SchemaOutlined} color={JOURNEY} busy={busy} onClose={onClose} actions={<SaveActions busy={busy} onClose={onClose} onSave={save} label="Save step" color={JOURNEY} />}>
    <Stack spacing={2}>{error && <Alert severity="error">{error}</Alert>}
      <Box><ProgramChoice title="Program *" endpoint={`${root}/programs`} api={lookup} value={program} onChange={pickProgram} disabled={busy} />{tried && errors.program && <Typography variant="caption" color="error">{errors.program}</Typography>}</Box>
      <Stack direction={{ xs: 'column', sm: 'row' }} gap={2}><TextField size="small" type="number" label="Step number *" value={draft.level} onChange={e => set({ level: e.target.value })} inputProps={{ min: 1, step: 1 }} error={!!errors.level && (tried || draft.level !== '')} helperText={(tried || draft.level !== '') && errors.level} sx={{ width: { sm: 190 } }} />
        <TextField size="small" fullWidth label="Title *" placeholder="Reception" value={draft.title} onChange={e => set({ title: e.target.value })} inputProps={{ maxLength: 150 }} error={tried && !!errors.title} helperText={tried && errors.title} /></Stack>
      <TextField size="small" label="Description" multiline minRows={2} value={draft.description} onChange={e => set({ description: e.target.value })} inputProps={{ maxLength: 2000 }} />
      <FormControlLabel control={<Switch checked={draft.active === 'Yes'} onChange={e => set({ active: e.target.checked ? 'Yes' : 'No' })} />} label="Active: visitors go through this step" />
    </Stack>
  </Popup>;
}
function CounsellorEditor({ record, onClose, onSaved }) {
  const [person, setPerson] = useState(record.campuscounselorid ? { _id: record.campuscounselorid, name: record.campuscounselor, email: record.campuscounseloremail } : null);
  const { busy, error, run } = useSave(() => ep1.post(`${root}/levels/${record._id}/counsellor`, { userid: person?._id || null }, auth()), onSaved), changed = String(person?._id || '') !== String(record.campuscounselorid || '');
  return <Popup title="Counsellor for this step" note={`${record.program} · Step ${record.level}: ${record.title}`} icon={HeadsetMicOutlined} color={JOURNEY} busy={busy} onClose={onClose} actions={<SaveActions busy={busy} disabled={!changed} onClose={onClose} onSave={run} label="Save counsellor" color={JOURNEY} />}>
    <Stack spacing={2}>{error && <Alert severity="error">{error}</Alert>}
      <ProgramChoice title="Campus counsellor" endpoint={`${root}/counsellors`} api={lookup} value={person} onChange={setPerson} disabled={busy} />
      {person ? <Stack direction="row" alignItems="center" gap={1.5} sx={{ p: 1.75, borderRadius: '16px', bgcolor: alpha(JOURNEY, 0.06) }}><Person name={person.name} size={44} color={JOURNEY} /><Box sx={{ flex: 1, minWidth: 0 }}><Heading size={15}>{person.name}</Heading><Typography variant="body2" color="text.secondary" noWrap>{person.email}</Typography></Box><Button color="error" size="small" disabled={busy} onClick={() => setPerson(null)}>Remove</Button></Stack>
        : <Alert severity="warning">Without a counsellor, no one can call visitors at this step.</Alert>}
    </Stack>
  </Popup>;
}
const Journey = memo(function Journey({ group, all, onEdit, onAssign, onAdd }) {
  const active = all.filter(r => r.active === 'Yes'), gaps = active.filter(r => !r.campuscounselorid).length;
  return <Box sx={{ ...surface, p: 2.5 }}>
    <Stack direction="row" alignItems="center" gap={1.25} flexWrap="wrap" sx={{ mb: 2 }}><Avatar variant="rounded" sx={{ borderRadius: '13px', bgcolor: alpha(JOURNEY, 0.12), color: JOURNEY }}><SchemaOutlined /></Avatar>
      <Box sx={{ flex: 1, minWidth: 180 }}><Heading>{group.program}</Heading><Typography variant="caption" color="text.secondary">{group.programcode} · {plural(active.length, 'active step')}</Typography></Box>
      {gaps > 0 ? <Pill color={WARN} icon={<WarningAmberRounded />} label={`${gaps} without a counsellor`} /> : active.length > 0 && <Pill color={OK} icon={<CheckCircleOutline />} label="Ready" />}
      <Button size="small" startIcon={<Add />} aria-label={`Add step to ${group.program}`} onClick={() => onAdd(group)} sx={{ borderRadius: '10px' }}>Add step</Button></Stack>
    <Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(auto-fill, minmax(230px, 1fr))' }, gap: 2 }}>{group.rows.map(r => { const off = r.active !== 'Yes', color = off ? MUTED : JOURNEY;
      return <Box component="li" key={r._id} sx={{ p: 1.75, borderRadius: '18px', bgcolor: off ? '#f8fafc' : alpha(color, 0.045), border: '1px solid', borderColor: alpha(color, 0.18), display: 'flex', flexDirection: 'column', gap: 1.25, minWidth: 0 }}>
        <Stack direction="row" alignItems="center" gap={1}><Box sx={{ width: 34, height: 34, borderRadius: '50%', display: 'grid', placeItems: 'center', color: '#fff', fontWeight: 800, background: off ? '#94a3b8' : 'linear-gradient(135deg, #4f46e5, #7c3aed)', flexShrink: 0 }}>{r.level}</Box><Heading size={15} sx={{ flex: 1 }}>{r.title}</Heading>
          <Tooltip title="Edit step"><IconButton size="small" aria-label={`Edit ${group.program} step ${r.level}`} onClick={() => onEdit(r)}><EditOutlined fontSize="small" /></IconButton></Tooltip></Stack>
        <Typography variant="body2" color="text.secondary" sx={{ flex: 1, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{r.description || 'No description'}</Typography>
        {off && <Box><Pill color={MUTED} label="Inactive" /></Box>}
        <ButtonBase aria-label={`${r.campuscounselorid ? 'Change' : 'Assign'} counsellor for ${group.program} step ${r.level}`} onClick={() => onAssign(r)} sx={{ justifyContent: 'flex-start', gap: 1, p: 1, borderRadius: '13px', textAlign: 'left', bgcolor: '#fff', border: r.campuscounselorid ? '1px solid #e6eaf2' : `1px dashed ${WARN}`, '&:hover': { borderColor: JOURNEY } }}>
          {r.campuscounselorid ? <><Person name={r.campuscounselor} color={color} /><Box sx={{ minWidth: 0 }}><Typography variant="body2" noWrap sx={{ fontWeight: 700 }}>{r.campuscounselor}</Typography><Typography variant="caption" color="text.secondary" noWrap component="div">{r.campuscounseloremail}</Typography></Box></> : <><PersonAddAlt1Outlined sx={{ color: WARN }} /><Typography variant="body2" sx={{ fontWeight: 700, color: WARN }}>Assign counsellor</Typography></>}
        </ButtonBase></Box>; })}</Box>
  </Box>;
});
export function Levels() {
  const [revision, setRevision] = useState(0), [q, setQ] = useState(''), [show, setShow] = useState(''), [editing, setEditing] = useState(null), [assigning, setAssigning] = useState(null), [toast, setToast] = useState('');
  const { data, error, loading } = useLoad(`${root}/levels`, {}, revision), rows = useMemo(() => data?.data || [], [data]), reload = () => setRevision(v => v + 1);
  const count = f => rows.filter(f).length, filters = useMemo(() => ({ '': () => true, gap: r => r.active === 'Yes' && !r.campuscounselorid, on: r => r.active === 'Yes', off: r => r.active !== 'Yes' }), []);
  const groups = useMemo(() => byProgram(rows.filter(r => filters[show](r) && has(q, r.program, r.programcode, r.title, r.campuscounselor, r.campuscounseloremail))), [rows, show, q, filters]), everything = useMemo(() => new Map(byProgram(rows).map(g => [g.programcode, g.rows])), [rows]);
  const add = useCallback(g => setEditing(g ? { program: g.program, programcode: g.programcode, level: Math.max(0, ...rows.filter(r => r.programcode === g.programcode).map(r => r.level)) + 1 } : {}), [rows]);
  const done = text => { setEditing(null); setAssigning(null); reload(); setToast(text); }, button = <Button variant="contained" startIcon={<Add />} disabled={!data} onClick={() => add()} sx={primary(JOURNEY)}>Add step</Button>;
  return <Stack spacing={2.5}><Failed error={error} retry={reload} />{loading && !data && <Loading />}
    {data && !rows.length && <Empty icon={SchemaOutlined} color={JOURNEY} title="No steps yet" text="Add the steps a visitor goes through, for example Reception, then Counselling." action={button} />}
    {rows.length > 0 && <><Tiles value={show} onChange={setShow} items={[['', 'All steps', rows.length, JOURNEY], ['on', 'Active', count(filters.on), OK], ['gap', 'Need a counsellor', count(filters.gap), WARN], ['off', 'Inactive', count(filters.off), MUTED]]} />
      <Toolbar><SearchBox label="Search program, step or counsellor" onSearch={setQ} /><Box sx={{ flex: 1 }} /><RefreshButton loading={loading} onClick={reload} />{button}</Toolbar>
      {groups.map(g => <Journey key={g.programcode} group={g} all={everything.get(g.programcode)} onEdit={setEditing} onAssign={setAssigning} onAdd={add} />)}{!groups.length && <Empty icon={Search} color={MUTED} title="Nothing matches" text="Change the search or the filter above." />}</>}
    {editing && <LevelEditor record={editing} rows={rows} onClose={() => setEditing(null)} onSaved={() => done('Step saved')} />}
    {assigning && <CounsellorEditor record={assigning} onClose={() => setAssigning(null)} onSaved={() => done('Counsellor saved')} />}
    <Toast text={toast} clear={() => setToast('')} /></Stack>;
}

/* ---------- counters ---------- */
const DESK = '#0891b2';
const levelName = l => `${l.program} (${l.programcode}) · Step ${l.level}: ${l.title}`;
function CounterEditor({ record, levels, counters, onClose, onSaved }) {
  const [level, setLevel] = useState(levels.find(l => l._id === record.levelid) || null), [draft, setDraft] = useState({ number: record.number || '', building: record.building || '', floor: record.floor || '', active: record.active || 'Yes' }), [tried, setTried] = useState(false);
  const set = patch => setDraft(d => ({ ...d, ...patch })), number = draft.number.trim(), known = k => [...new Set(counters.map(c => c[k]).filter(Boolean))].sort();
  const errors = { level: level ? '' : 'Choose a step', number: !number ? 'Enter the counter number' : counters.some(c => c._id !== record._id && c.levelid === level?._id && String(c.number).trim().toLowerCase() === number.toLowerCase()) ? 'This step already has a counter with this number' : '' };
  const { busy, error, run } = useSave(() => ep1.post(`${root}/counter-master`, { id: record._id, levelid: level._id, ...draft, number }, auth()), onSaved);
  const save = () => { setTried(true); if (!Object.values(errors).some(Boolean)) run(); };
  const free = (key, label, max) => <Autocomplete freeSolo fullWidth options={known(key)} inputValue={draft[key]} onInputChange={(_, v) => set({ [key]: v.slice(0, max) })} renderInput={p => <TextField {...p} size="small" label={label} />} />;
  return <Popup title={record._id ? `Edit counter ${record.number}` : 'Add counter'} note="A desk where the counsellor of this step meets visitors." icon={StorefrontOutlined} color={DESK} busy={busy} onClose={onClose} actions={<SaveActions busy={busy} onClose={onClose} onSave={save} label="Save counter" color={DESK} />}>
    <Stack spacing={2}>{error && <Alert severity="error">{error}</Alert>}
      <Autocomplete options={levels} value={level} disabled={busy || !!record._id} onChange={(_, v) => setLevel(v)} getOptionLabel={levelName} isOptionEqualToValue={(a, b) => a._id === b._id} renderInput={p => <TextField {...p} size="small" label="Program and step *" error={tried && !!errors.level} helperText={tried && errors.level} />} />
      <TextField size="small" label="Counter number *" placeholder="A1" value={draft.number} onChange={e => set({ number: e.target.value })} inputProps={{ maxLength: 30 }} error={!!errors.number && (tried || !!number)} helperText={(tried || number) && errors.number} />
      <Stack direction={{ xs: 'column', sm: 'row' }} gap={2}>{free('building', 'Building', 150)}{free('floor', 'Floor', 50)}</Stack>
      <FormControlLabel control={<Switch checked={draft.active === 'Yes'} onChange={e => set({ active: e.target.checked ? 'Yes' : 'No' })} />} label="Active: counsellors can book it" />
    </Stack>
  </Popup>;
}
const DeskGroup = memo(function DeskGroup({ group, onEdit, onAdd }) {
  return <Box sx={{ ...surface, p: 2.5 }}><Stack direction="row" alignItems="center" gap={1.25} sx={{ mb: 1 }}><Avatar variant="rounded" sx={{ borderRadius: '13px', bgcolor: alpha(DESK, 0.12), color: DESK }}><StorefrontOutlined /></Avatar><Box sx={{ minWidth: 0 }}><Heading>{group.program}</Heading><Typography variant="caption" color="text.secondary">{group.programcode}</Typography></Box></Stack>
    {group.rows.map(l => <Box key={l._id} sx={{ py: 1.75, borderTop: '1px solid #eef2f7' }}>
      <Stack direction="row" alignItems="center" gap={1} flexWrap="wrap" sx={{ mb: 1.25 }}><Typography sx={{ fontWeight: 700 }}>Step {l.level}: {l.title}</Typography>{l.active !== 'Yes' && <Pill color={MUTED} label="Inactive step" />}{l.active === 'Yes' && !l.live && <Pill color={WARN} icon={<WarningAmberRounded />} label="No active counter" />}</Stack>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 1.5 }}>{l.counters.map(c => { const on = c.active === 'Yes', color = on ? DESK : MUTED;
        return <ButtonBase key={c._id} aria-label={`Edit counter ${c.number}, ${group.program} step ${l.level}`} onClick={() => onEdit(c)} sx={{ display: 'block', textAlign: 'left', p: 1.75, borderRadius: '18px', border: '1px solid', borderColor: alpha(color, 0.25), background: on ? `linear-gradient(150deg, ${alpha(color, 0.12)}, #fff 70%)` : '#f8fafc', transition: 'all .15s', '&:hover': { borderColor: color, transform: 'translateY(-2px)', boxShadow: `0 10px 22px ${alpha(color, 0.18)}` } }}>
          <Stack direction="row" alignItems="center" gap={1}><Typography component="div" noWrap sx={{ flex: 1, fontSize: '24px !important', fontWeight: 900, color }}>{c.number}</Typography><Tooltip title={on ? 'Active' : 'Inactive'}><Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: on ? '#10b981' : '#cbd5e1' }} /></Tooltip></Stack>
          <Typography variant="caption" color="text.secondary" component="div" noWrap>{place(c) || 'No location set'}</Typography>{!on && <Typography variant="caption" sx={{ fontWeight: 700, color: MUTED }}>Inactive</Typography>}</ButtonBase>; })}
        <ButtonBase aria-label={`Add counter to ${group.program} step ${l.level}`} onClick={() => onAdd(l)} sx={{ minHeight: 76, gap: 0.75, borderRadius: '18px', border: `2px dashed ${alpha(DESK, 0.35)}`, color: DESK, fontWeight: 700, fontSize: 14, '&:hover': { bgcolor: alpha(DESK, 0.06) } }}><Add fontSize="small" />Add counter</ButtonBase></Box></Box>)}
  </Box>;
});
export function Counters() {
  const [revision, setRevision] = useState(0), [q, setQ] = useState(''), [show, setShow] = useState(''), [editing, setEditing] = useState(null), [toast, setToast] = useState('');
  const { data, error, loading } = useLoad(`${root}/counter-master`, {}, revision), reload = () => setRevision(v => v + 1);
  const levels = useMemo(() => (data?.levels || []).map(l => { const counters = data.counters.filter(c => c.levelid === l._id); return { ...l, counters, live: counters.filter(c => c.active === 'Yes').length }; }), [data]), counters = data?.counters || [], on = counters.filter(c => c.active === 'Yes').length, missing = l => l.active === 'Yes' && !l.live;
  const groups = useMemo(() => byProgram(levels.map(l => { const whole = has(q, l.program, l.programcode, l.title); return { ...l, counters: l.counters.filter(c => (!show || show === 'gap' || (c.active === 'Yes') === (show === 'on')) && (whole || has(q, c.number, c.building, c.floor))), whole }; }).filter(l => (show === 'gap' ? l.active === 'Yes' && !l.live && l.whole : l.counters.length || (!show && l.whole)))), [levels, q, show]);
  const add = useCallback(l => setEditing(l ? { levelid: l._id } : {}), []);
  return <Stack spacing={2.5}><Failed error={error} retry={reload} />{loading && !data && <Loading />}
    {data && !levels.length && <Empty icon={StorefrontOutlined} color={DESK} title="Add the program steps first" text="Counters belong to a step. Create the steps in Queue levels and counsellors." />}
    {levels.length > 0 && <><Tiles value={show} onChange={setShow} items={[['', 'All counters', counters.length, DESK], ['on', 'Active', on, OK], ['off', 'Inactive', counters.length - on, MUTED], ['gap', 'Steps without a counter', levels.filter(missing).length, WARN]]} />
      <Toolbar><SearchBox label="Search program, counter or building" onSearch={setQ} /><Box sx={{ flex: 1 }} /><RefreshButton loading={loading} onClick={reload} /><Button variant="contained" startIcon={<Add />} onClick={() => add()} sx={primary(DESK)}>Add counter</Button></Toolbar>
      {groups.map(g => <DeskGroup key={g.programcode} group={g} onEdit={setEditing} onAdd={add} />)}{!groups.length && <Empty icon={Search} color={MUTED} title={show === 'gap' && !q ? 'Every active step has a counter' : 'Nothing matches'} text={show === 'gap' && !q ? 'Nothing left to set up here.' : 'Change the search or the filter above.'} />}</>}
    {editing && <CounterEditor record={editing} levels={levels} counters={counters} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); setToast('Counter saved'); }} />}
    <Toast text={toast} clear={() => setToast('')} /></Stack>;
}

/* ---------- who sits where ---------- */
const SEAT = '#d97706';
const shift = (day, n) => { const d = new Date(`${day}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export function Bookings({ today }) {
  const [day, setDay] = useState(today), [revision, setRevision] = useState(0), [q, setQ] = useState(''), [show, setShow] = useState('');
  const { data, error, loading } = useLoad(`${root}/counter-admin`, { day }, revision), reload = () => setRevision(v => v + 1), booked = useMemo(() => data?.data || [], [data]), missing = useMemo(() => data?.missing || [], [data]);
  const groups = useMemo(() => byProgram([...(show === 'gap' ? [] : booked.map(b => ({ ...b, booked: true }))), ...(show === 'on' ? [] : missing)].map(r => ({ ...r, program: r.program || 'Deleted step', programcode: r.programcode || '-' })).filter(r => has(q, r.program, r.programcode, r.title, r.user, r.email, r.counter, r.building)).sort((a, b) => a.program.localeCompare(b.program) || (a.level || 0) - (b.level || 0))), [booked, missing, show, q]);
  const title = day === today ? 'Today' : new Date(`${day}T00:00:00Z`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  return <Stack spacing={2.5}>
    <Toolbar><Stack direction="row" alignItems="center"><IconButton aria-label="Previous day" onClick={() => setDay(d => shift(d, -1))}><ChevronLeft /></IconButton><TextField size="small" type="date" label="Booking date" value={day} onChange={e => e.target.value && setDay(e.target.value)} InputLabelProps={{ shrink: true }} /><IconButton aria-label="Next day" onClick={() => setDay(d => shift(d, 1))}><ChevronRight /></IconButton></Stack>
      <Heading size={16}>{title}</Heading>{day !== today && <Button size="small" onClick={() => setDay(today)}>Go to today</Button>}<SearchBox label="Search counsellor, program or counter" onSearch={setQ} /><Box sx={{ flex: 1 }} /><RefreshButton loading={loading} onClick={reload} />
      <Button startIcon={<DownloadOutlined />} disabled={!booked.length || loading} onClick={() => exportExcel(`counter-bookings-${day}`, booked.map(b => ({ Date: day, Program: b.program, 'Program code': b.programcode, Level: b.level, Step: b.title, Counter: b.counter, Building: b.building, Floor: b.floor, Counsellor: b.user, Email: b.email })))}>Excel</Button></Toolbar>
    <Failed error={error} retry={reload} />{loading && !data && <Loading />}
    {data && !error && <><Tiles value={show} onChange={setShow} items={[['', 'Steps', booked.length + missing.length, SEAT], ['on', 'Counter booked', booked.length, OK], ['gap', 'Not booked', missing.length, WARN]]} />
      <Box sx={{ opacity: loading ? 0.55 : 1, transition: 'opacity .15s' }}><Stack spacing={2.5}>{groups.map(g => <Box key={g.programcode} sx={{ ...surface, p: 2.5 }}><Heading sx={{ mb: 1.5 }}>{g.program} <Box component="span" sx={{ color: MUTED, fontWeight: 500, fontSize: 14 }}>({g.programcode})</Box></Heading>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(auto-fill, minmax(290px, 1fr))' }, gap: 1.5 }}>{g.rows.map(r => <Stack key={r._id} direction="row" gap={1.5} alignItems="center" sx={{ p: 1.5, borderRadius: '18px', border: r.booked ? '1px solid #e6eaf2' : `1px dashed ${alpha(WARN, 0.6)}`, bgcolor: r.booked ? '#fff' : '#fffbeb' }}>
          <Box sx={{ minWidth: 74, maxWidth: 110, px: 1, py: 1.25, textAlign: 'center', borderRadius: '14px', color: '#fff', background: r.booked ? 'linear-gradient(135deg, #f59e0b, #ea580c)' : '#cbd5e1' }}><Typography variant="caption" sx={{ opacity: 0.9 }}>Counter</Typography><Typography component="div" noWrap sx={{ fontSize: '22px !important', fontWeight: 900, lineHeight: 1.1 }}>{r.booked ? r.counter || '?' : '–'}</Typography></Box>
          <Box sx={{ minWidth: 0, flex: 1 }}><Typography variant="caption" color="text.secondary">Step {r.level}: {r.title}</Typography><Stack direction="row" alignItems="center" gap={1} sx={{ my: 0.25 }}><Person name={r.user} size={26} color={r.booked ? SEAT : MUTED} /><Typography noWrap sx={{ fontWeight: 700 }} title={r.email}>{r.user || 'No counsellor'}</Typography></Stack>
            <Typography variant="caption" sx={{ color: r.booked ? MUTED : WARN, fontWeight: r.booked ? 400 : 700 }}>{r.booked ? <><ApartmentOutlined sx={{ fontSize: 14, verticalAlign: '-2px' }} /> {place(r) || 'No location set'}</> : r.user ? 'No counter booked' : 'Assign a counsellor first'}</Typography></Box></Stack>)}</Box></Box>)}
        {!groups.length && <Empty icon={EventAvailableOutlined} color={SEAT} title={q || show ? 'Nothing matches' : 'No active steps'} text={q || show ? 'Change the search or the filter above.' : 'Add steps in Queue levels and counsellors first.'} />}</Stack></Box></>}
  </Stack>;
}

/* ---------- TV display ---------- */
const TV = '#475569';
export function Display({ programs }) {
  const [program, setProgram] = useState(null), [link, setLink] = useState(null), [board, setBoard] = useState(null), [toast, setToast] = useState('');
  const { busy, error, run } = useSaveKeep(() => ep1.post(`${root}/display-link`, { programcode: program.programcode }, auth()), d => setLink({ ...d, url: `${window.location.origin}/crm2-campus-queue-screen?${new URLSearchParams(d)}` }));
  const qr = useQr(link?.url || '', 300), choose = p => { setProgram(p); setLink(null); setBoard(null); };
  useEffect(() => {
    if (!link) return undefined; const c = new AbortController(); let timer;
    const load = async () => { try { const r = await ep1.get(`${root}/public-display`, { params: { colid: link.colid, programcode: link.programcode }, headers: { Authorization: `Bearer ${link.permission}` }, signal: c.signal }); if (!c.signal.aborted) setBoard({ rows: r.data.data || [] }); } catch (e) { if (!c.signal.aborted) setBoard({ rows: [], error: msg(e) }); } if (!c.signal.aborted) timer = setTimeout(load, 15000); };
    load(); return () => { c.abort(); clearTimeout(timer); };
  }, [link]);
  return <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'minmax(320px, 420px) minmax(0, 1fr)' }, gap: 2.5, alignItems: 'start' }}>
    <Stack spacing={2} sx={{ ...surface, p: 2.5 }}>
      <Heading>Create a display link</Heading><Typography variant="body2" color="text.secondary">Choose a program, then open the link on the TV or screen in the waiting area. No login is needed there.</Typography>
      <ProgramChoice title="Program" endpoint={`${root}/programs`} api={lookup} value={program} onChange={choose} disabled={busy} />
      {programs?.length > 0 && <Box><Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>In the queue on this day</Typography><Stack direction="row" gap={0.75} flexWrap="wrap" sx={{ mt: 0.5 }}>{programs.slice(0, 8).map(p => { const on = p.programcode === program?.programcode; return <Chip key={p.programcode} label={p.program} aria-pressed={on} onClick={() => choose({ program: p.program, programcode: p.programcode })} sx={{ fontWeight: 600, bgcolor: on ? TV : alpha(TV, 0.08), color: on ? '#fff' : TV, '&:hover': { bgcolor: on ? TV : alpha(TV, 0.16) } }} />; })}</Stack></Box>}
      {error && <Alert severity="error">{error}</Alert>}
      {!link && <Button variant="contained" startIcon={busy ? <CircularProgress size={16} color="inherit" /> : <TvOutlined />} disabled={!program || busy} onClick={run} sx={primary(TV)}>Generate display link</Button>}
      {link && <Stack spacing={1.5} sx={{ p: 2, borderRadius: '18px', bgcolor: alpha(TV, 0.05) }}>
        <TextField size="small" fullWidth label="Display link" value={link.url} InputProps={{ readOnly: true }} onFocus={e => e.target.select()} /><Stack direction="row" gap={1} flexWrap="wrap"><Button variant="contained" component="a" href={link.url} target="_blank" rel="noreferrer" startIcon={<OpenInNew />} sx={primary(TV)}>Open display</Button><Button variant="outlined" startIcon={<ContentCopy />} onClick={() => copyText(link.url, setToast)} sx={{ borderRadius: '12px' }}>Copy link</Button></Stack>
        {qr && <Stack direction="row" gap={1.5} alignItems="center"><Box component="img" src={qr} alt="QR code of the display link" sx={{ width: 110, height: 110, borderRadius: '12px', bgcolor: '#fff', p: 0.75 }} /><Typography variant="caption" color="text.secondary">Scan to open the display on another device. The link works for 30 days. Anyone who has it can see token numbers, but no names.</Typography></Stack>}
      </Stack>}
    </Stack>
    <Box><Box sx={{ p: 1.5, borderRadius: '26px', bgcolor: '#0b1120', boxShadow: '0 24px 60px rgba(15,23,42,.3)' }}><Box sx={{ minHeight: 330, borderRadius: '16px', p: 2.5, background: BOARD_BACKGROUND }}>
      <Heading size={20} sx={{ color: '#fff', mb: 2 }}>{program?.program || 'Display preview'}</Heading>
      {!link ? <Typography sx={{ color: 'rgba(255,255,255,.7)' }}>{program ? 'Generate the link to see the live board here.' : 'Choose a program to begin.'}</Typography> : !board ? <CircularProgress sx={{ color: '#fff' }} /> : board.error ? <Alert severity="error">{board.error}</Alert> : <QueueBoard rows={board.rows} compact />}
    </Box></Box><Box sx={{ width: 120, height: 14, mx: 'auto', bgcolor: '#1e293b', borderRadius: '0 0 10px 10px' }} /><Typography variant="caption" color="text.secondary" component="div" sx={{ textAlign: 'center', mt: 1 }}>Live preview of today&apos;s queue</Typography></Box>
    <Toast text={toast} clear={() => setToast('')} />
  </Box>;
}
// Like useSave, for a screen that stays open afterwards.
function useSaveKeep(request, onDone) {
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const run = async () => { setBusy(true); setError(''); try { onDone((await request()).data); } catch (e) { setError(msg(e)); } setBusy(false); };
  return { busy, error, run };
}

// Shared with Walk-in leads (Crm2WalkinLeads.jsx), Lead forms and Email templates (Crm2LeadFormCenter.jsx).
export { REQUIRED, SearchBox, copyText, fieldLabel, formLink, useQr, Empty, Failed, Heading, Loading, Person, Pill, Popup, RefreshButton, SaveActions, Tiles, Toast, Toolbar, exportExcel, lookup, plural, primary, surface, useLoad, useSave };
