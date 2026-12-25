import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Autocomplete, Box, Button, Checkbox, Chip, FormControlLabel, IconButton, MenuItem, Skeleton, Stack, TextField, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { ArrowBack, ErrorOutline, FileDownloadOutlined, HelpOutline, MailOutline, MarkEmailReadOutlined, VisibilityOutlined, WhatsApp } from '@mui/icons-material';
import { Cancel, colors, Empty, errorText, fmtDate, ghostSx, inputSx, Modal, Pill, safeName, saveWorkbook, solidSx, theme, Tiles } from './AyurvedaExamUi';
import { gridSx, papi } from './PreExamAyurvedaUi';

// Popups of Invite practical examiner and Invite theory examiner: message log, WhatsApp through Ping, and cancelling an invite.
const round = { mb: 2, borderRadius: '12px' };
export const whatsappGreen = '#128c4b';
const sentColor = { Sent: colors.green, Failed: colors.red, Unconfirmed: colors.amber }, kindColor = { Invitation: colors.blue, Order: colors.violet, Cancellation: colors.slate };
export const fmtTime = v => (v ? new Date(v).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }) : '');
const Channel = ({ channel }) => <Pill icon={channel === 'WhatsApp' ? <WhatsApp sx={{ fontSize: 15 }} /> : <MailOutline sx={{ fontSize: 15 }} />} label={channel} color={channel === 'WhatsApp' ? whatsappGreen : colors.blue} />;

// ---------- Message log ----------
export function MessageLogDialog({ page = 'invite-examiner', exam, invite, onClose }) {
  const [rows, setRows] = useState(null), [error, setError] = useState(''), [filter, setFilter] = useState('All'), [q, setQ] = useState(''), [open, setOpen] = useState(null);
  useEffect(() => { let live = true; papi(page, `/exam/${exam._id}/message-log`).then(d => live && setRows(d.messages)).catch(err => live && setError(errorText(err))); return () => { live = false; }; }, [page, exam._id]);
  const all = useMemo(() => (rows || []).filter(m => !invite || m.inviteid === invite._id), [rows, invite]), count = f => all.filter(f).length;
  const filters = { All: () => true, Email: m => m.channel === 'Email', WhatsApp: m => m.channel === 'WhatsApp', 'Not sent': m => m.status !== 'Sent' };
  const t = q.trim().toLowerCase(), shown = all.filter(m => filters[filter](m) && (!t || `${m.name} ${m.to} ${m.course} ${m.coursecode} ${m.subject} ${m.kind} ${m.createdBy || ''}`.toLowerCase().includes(t)));
  const view = async m => { setError(''); try { setOpen((await papi(page, `/message/${m._id}`)).message); } catch (err) { setError(errorText(err)); } };
  const excel = () => saveWorkbook([{ name: 'Message log', rows: [['Date and time', 'Channel', 'Message', 'Name', 'Sent to', 'Course', 'Course code', 'Subject / template', 'Status', 'Error', 'Sent by'], ...shown.map(m => [fmtTime(m.createdAt), m.channel, m.kind, m.name, m.to, m.course, m.coursecode, m.subject, m.status, m.error || '', m.createdBy || ''])], widths: [22, 12, 14, 24, 28, 28, 14, 44, 14, 40, 28] }], `${safeName(exam.examname)}_message_log.xlsx`);
  const actions = open ? <Button sx={ghostSx} startIcon={<ArrowBack />} onClick={() => setOpen(null)}>Back to the log</Button> : <><Button sx={ghostSx} startIcon={<FileDownloadOutlined />} disabled={!shown.length} onClick={excel}>Excel</Button><Button variant="contained" sx={solidSx} onClick={onClose}>Close</Button></>;
  return <Modal title={open ? open.subject || open.kind : 'Message log'} subtitle={invite ? `${invite.name} · ${invite.coursecode}` : exam.examname} maxWidth="lg" onClose={onClose} actions={actions}>
    {error && <Alert severity="error" sx={round}>{error}</Alert>}
    {open ? <>
      <Stack direction="row" gap={1} flexWrap="wrap" sx={{ mb: 2 }}><Channel channel={open.channel} /><Pill label={open.kind} color={kindColor[open.kind]} /><Pill label={open.status} color={sentColor[open.status]} /><Typography variant="body2" color="text.secondary">To {open.name} ({open.to}) · {fmtTime(open.createdAt)} · by {open.createdBy || '—'}</Typography></Stack>
      {open.error && <Alert severity={open.status === 'Unconfirmed' ? 'warning' : 'error'} sx={round}>{open.error}</Alert>}
      {open.channel === 'Email' ? <Box component="iframe" title="Email text" sandbox="" srcDoc={open.body} sx={{ width: '100%', height: 480, border: '1px solid', borderColor: 'divider', borderRadius: '12px' }} />
        : <Box sx={{ p: 2, borderRadius: '14px', bgcolor: alpha(whatsappGreen, 0.07), whiteSpace: 'pre-line' }}><Typography sx={{ fontWeight: 800, mb: 0.5 }}>Template: {open.subject}</Typography><Typography sx={{ fontSize: 14 }}>{open.body || 'This template has no values.'}</Typography></Box>}
    </> : !rows ? !error && <Skeleton variant="rounded" height={260} sx={{ borderRadius: '16px' }} /> : <>
      <Tiles tiles={[{ label: 'Emails sent', value: count(m => m.channel === 'Email' && m.status === 'Sent'), icon: MarkEmailReadOutlined, color: colors.blue }, { label: 'WhatsApp sent', value: count(m => m.channel === 'WhatsApp' && m.status === 'Sent'), icon: WhatsApp, color: whatsappGreen }, { label: 'Failed', value: count(m => m.status === 'Failed'), icon: ErrorOutline, color: colors.red }, { label: 'Not confirmed', value: count(m => m.status === 'Unconfirmed'), icon: HelpOutline, color: colors.amber }]} />
      <Stack direction={{ xs: 'column', md: 'row' }} gap={1.25} alignItems={{ md: 'center' }} sx={{ mb: 2 }}><Stack direction="row" gap={1} flexWrap="wrap" sx={{ flex: 1 }}>{Object.entries(filters).map(([k, fn]) => <Chip key={k} label={`${k} · ${count(fn)}`} onClick={() => setFilter(k)} sx={{ fontWeight: 700, borderRadius: '10px', ...(filter === k ? { bgcolor: theme.main, color: '#fff', '&:hover': { bgcolor: theme.dark } } : { bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider' }) }} />)}</Stack><TextField size="small" placeholder="Search name, course or subject" value={q} onChange={e => setQ(e.target.value)} sx={{ ...inputSx, width: { md: 280 } }} /></Stack>
      {!shown.length ? <Empty icon={MailOutline} title={all.length ? 'Nothing matches' : 'No messages yet'} text={all.length ? 'Change the filter or the search.' : 'Every email and WhatsApp message to an examiner is listed here, including the ones that failed.'} />
        : <Box sx={{ ...gridSx, maxHeight: '48vh' }}><table><thead><tr>{['Date and time', 'Channel', 'Message', 'Sent to', 'Course', 'Status', 'Sent by', ''].map(h => <th key={h || 'view'}>{h}</th>)}</tr></thead><tbody>{shown.map(m => <tr key={m._id}>
          <td style={{ whiteSpace: 'nowrap' }}>{fmtTime(m.createdAt)}</td><td><Channel channel={m.channel} /></td><td><Pill label={m.kind} color={kindColor[m.kind]} /></td>
          <td><b>{m.name}</b><br /><span style={{ fontSize: 12, color: '#64748b' }}>{m.to}</span></td><td>{m.coursecode}</td>
          <td><Tooltip title={m.error || ''}><span><Pill label={m.status} color={sentColor[m.status]} /></span></Tooltip>{m.error && <Typography sx={{ fontSize: 12, color: colors.red, maxWidth: 260, mx: 'auto' }}>{m.error}</Typography>}</td><td style={{ fontSize: 12 }}>{m.createdBy || '—'}</td>
          <td>{m.earlier ? <Tooltip title="Sent before this log was added, so only the date is known"><span><Pill label="Earlier" /></span></Tooltip> : <IconButton size="small" aria-label={`View ${m.channel} to ${m.name}`} onClick={() => view(m)}><VisibilityOutlined fontSize="small" /></IconButton>}</td>
        </tr>)}</tbody></table></Box>}
    </>}
  </Modal>;
}

// ---------- WhatsApp through Ping ----------
// Fills a template value from its name, for example "Course code" or "Examiner name". The user can change every value.
export function suggestValue(label, invite, exam) {
  const l = String(label || '').toLowerCase(), has = re => re.test(l);
  if (has(/(course|subject) ?code/)) return invite.coursecode;
  if (has(/course|subject/)) return invite.course;
  if (has(/examiner|faculty|setter|teacher/)) return invite.name;
  if (has(/program ?code/)) return exam.programcode; if (has(/program/)) return exam.program; if (has(/semester/)) return exam.semester;
  if (has(/exam ?code/)) return exam.examcode; if (has(/reason/)) return invite.reason || '';
  if (has(/from|start/)) return fmtDate(invite.fromdate); if (has(/\bto\b|end|last|due/)) return fmtDate(invite.todate);
  if (has(/date|period/)) return `${fmtDate(invite.fromdate)} to ${fmtDate(invite.todate)}`;
  if (has(/exam/)) return exam.examname; if (has(/type/)) return invite.type; if (has(/status/)) return invite.status;
  return has(/name/) ? invite.name : '';
}
const labelsOf = t => Array.from({ length: Number(t?.noofvariables || 0) }, (_, i) => String(t.variablenames || '').split(',')[i]?.trim() || `Value ${i + 1}`);
export function whatsappErrors(f) {
  const out = {}, phone = f.phone.replace(/[\s()+-]/g, '');
  if (!f.config) out.config = 'Choose the Ping configuration';
  if (!f.template) out.template = 'Choose a template';
  if (!/^[1-9]\d{9,14}$/.test(phone)) out.phone = phone ? 'Enter 10 digits, or the number with country code' : 'WhatsApp number is required';
  if (!/^[a-z]{2,3}(_[A-Za-z]{2,4})?$/.test(f.language.trim())) out.language = 'Like en or en_US';
  f.values.forEach((v, i) => { if (!v.trim()) out[`v${i}`] = 'Fill this value'; else if (/[\n\t]| {5,}/.test(v.trim())) out[`v${i}`] = 'No line breaks or long gaps'; });
  return out;
}
export function WhatsappDialog({ page = 'invite-examiner', exam, invite, onClose, onSent }) {
  const [data, setData] = useState(null), [error, setError] = useState(''), [busy, setBusy] = useState(false), [tried, setTried] = useState(false), [locked, setLocked] = useState(false);
  const [f, setF] = useState({ config: null, template: null, phone: '', language: 'en', values: [] });
  useEffect(() => {
    let live = true;
    papi(page, `/exam/${exam._id}/invites/${invite._id}/whatsapp`).then(d => { if (!live) return; setData(d); setF(x => ({ ...x, config: d.configs[0] || null, phone: d.phone })); }).catch(err => live && setError(errorText(err)));
    return () => { live = false; };
  }, [page, exam._id, invite._id]);
  const errors = whatsappErrors(f), show = k => (tried && errors[k]) || '', set = (k, v) => setF(x => ({ ...x, [k]: v })), labels = labelsOf(f.template);
  const send = async () => {
    setTried(true); if (Object.keys(errors).length) return;
    setBusy(true); setError('');
    try {
      const r = await papi(page, `/exam/${exam._id}/invites/${invite._id}/whatsapp`, { configid: f.config._id, templateid: f.template._id, language: f.language.trim(), phone: f.phone, values: f.values.map(v => v.trim()) });
      if (r.status === 'Sent') onSent(`WhatsApp sent to ${r.to}. ${r.balance} credits left.`); else onSent(`Ping did not confirm the WhatsApp to ${r.to}. Check it in Ping before sending again.`, 'warning');
    } catch (err) {
      // No answer from the server: the message may have gone out, so sending again needs a fresh look at the log.
      if (!err.response) { setLocked(true); setError('The connection was lost while sending, so the message may have gone out. Check the message log before sending again.'); } else setError(errorText(err));
      setBusy(false);
    }
  };
  const missing = data && (!data.configs.length ? 'No active Ping configuration. Add one on Ping WhatsApp configuration.' : !data.templates.length ? 'No active Ping template. Add one on WhatsApp templates with provider Ping.' : data.balance < 1 ? 'No WhatsApp credits are left.' : '');
  return <Modal title={invite.status === 'Cancelled' ? 'WhatsApp the cancellation' : 'Send WhatsApp'} subtitle={`${invite.name} · ${invite.coursecode}`} maxWidth="md" onClose={onClose} actions={<><Cancel onClick={onClose} /><Button variant="contained" startIcon={<WhatsApp />} sx={{ ...solidSx, bgcolor: whatsappGreen, '&:hover': { bgcolor: '#0c6b38' } }} disabled={busy || locked || !data || !!missing} onClick={send}>{busy ? 'Sending…' : 'Send WhatsApp'}</Button></>}>
    {error && <Alert severity="error" sx={round}>{error}</Alert>}
    {!data ? !error && <Skeleton variant="rounded" height={240} sx={{ borderRadius: '16px' }} /> : <>
      {missing && <Alert severity="warning" sx={round}>{missing}</Alert>}
      <Stack direction="row" gap={1} flexWrap="wrap" sx={{ mb: 2.5 }}><Pill icon={<WhatsApp sx={{ fontSize: 15 }} />} label={`${data.balance} WhatsApp credits`} color={whatsappGreen} />{data.last && <Pill label={`Last WhatsApp: ${data.last.status}, ${fmtTime(data.last.createdAt)}`} color={sentColor[data.last.status]} />}</Stack>
      {invite.status === 'Cancelled' && <Alert severity="info" sx={round}>This invite is cancelled. Choose a template that tells the examiner about the cancellation.</Alert>}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, columnGap: 2, rowGap: 1.25 }}>
        <TextField select size="small" label="Ping configuration *" value={f.config?._id || ''} onChange={e => set('config', data.configs.find(c => c._id === e.target.value))} error={!!show('config')} helperText={show('config') || 'Phone ID that sends the message'} sx={inputSx}>{data.configs.map(c => <MenuItem key={c._id} value={c._id}>{c.phoneid}</MenuItem>)}</TextField>
        <TextField size="small" label="WhatsApp number *" value={f.phone} onChange={e => set('phone', e.target.value)} error={!!show('phone')} helperText={show('phone') || 'From the user record; change it if needed'} sx={inputSx} />
        <Autocomplete size="small" options={data.templates} value={f.template} getOptionLabel={t => t.templatename} isOptionEqualToValue={(a, b) => a._id === b._id} onChange={(_, t) => setF(x => ({ ...x, template: t, values: labelsOf(t).map(l => suggestValue(l, invite, exam)) }))} renderOption={(p, t) => <li {...p} key={t._id}><Box><Typography sx={{ fontSize: 14, fontWeight: 600 }}>{t.templatename}</Typography><Typography variant="caption" color="text.secondary">{t.templatecode} · {t.noofvariables || 0} value(s)</Typography></Box></li>} renderInput={p => <TextField {...p} size="small" label="Ping template *" placeholder="Search template" error={!!show('template')} helperText={show('template') || ' '} sx={inputSx} />} />
        <TextField size="small" label="Language code *" value={f.language} onChange={e => set('language', e.target.value)} error={!!show('language')} helperText={show('language') || 'As approved for the template'} sx={inputSx} />
      </Box>
      {labels.length > 0 && <><Typography sx={{ fontWeight: 800, mt: 1 }}>Template values</Typography><Typography variant="body2" color="text.secondary" sx={{ mb: 1.75 }}>Filled from the invite where the name is known. Check them before sending.</Typography>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, columnGap: 2, rowGap: 1.25 }}>{labels.map((l, i) => <TextField key={`${f.template._id}${i}`} size="small" label={`${i + 1}. ${l} *`} value={f.values[i]} onChange={e => { const v = e.target.value; setF(x => ({ ...x, values: x.values.map((o, n) => (n === i ? v : o)) })); }} error={!!show(`v${i}`)} helperText={show(`v${i}`) || ' '} inputProps={{ maxLength: 1000 }} sx={inputSx} />)}</Box></>}
    </>}
  </Modal>;
}

// ---------- Cancel an invite ----------
export function CancelInviteDialog({ page = 'invite-examiner', exam, invite, onClose, onCancelled }) {
  const [reason, setReason] = useState(''), [touched, setTouched] = useState(false), [email, setEmail] = useState(invite.status === 'Approved'), [whatsapp, setWhatsapp] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState(''), bad = reason.trim().length < 5;
  const go = async () => {
    setTouched(true); if (bad) return; setBusy(true); setError('');
    try { const r = await papi(page, `/exam/${exam._id}/invites/${invite._id}/cancel`, { reason: reason.trim(), revision: invite.revision, email }); onCancelled(r, whatsapp); } catch (err) { setError(errorText(err)); setBusy(false); }
  };
  const box = (on, change, label) => <FormControlLabel control={<Checkbox checked={on} onChange={e => change(e.target.checked)} sx={{ '&.Mui-checked': { color: theme.main } }} />} label={label} />;
  return <Modal title="Cancel invite" subtitle={exam.examname} onClose={onClose} actions={<><Button onClick={onClose} sx={{ textTransform: 'none', fontWeight: 700, color: 'text.secondary' }}>Keep invite</Button><Button variant="contained" sx={{ ...solidSx, bgcolor: colors.red, '&:hover': { bgcolor: '#b91c1c' } }} disabled={busy} onClick={go}>{busy ? 'Cancelling…' : 'Cancel invite'}</Button></>}>
    {error && <Alert severity="error" sx={round}>{error}</Alert>}
    <Typography sx={{ mb: 2 }}>Cancel the invite of <b>{invite.name}</b> for {invite.course} ({invite.coursecode})? {invite.status === 'Approved' ? 'The examiner can no longer open this course on Submit paper.' : 'It will no longer wait for approval.'}</Typography>
    <TextField fullWidth multiline minRows={3} label="Reason *" value={reason} onChange={e => setReason(e.target.value)} onBlur={() => setTouched(true)} error={touched && bad} helperText={touched && bad ? 'At least 5 characters' : 'Included in the cancellation email'} inputProps={{ maxLength: 300 }} sx={inputSx} />
    <Stack sx={{ mt: 1 }}>{box(email, setEmail, `Email the cancellation to ${invite.email}`)}{box(whatsapp, setWhatsapp, 'Also send a WhatsApp (opens next)')}</Stack>
  </Modal>;
}
