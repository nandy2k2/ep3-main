// Lead forms and their automatic email templates, opened from CRM 2 Admin Dashboard 2 > Form setup
// (?view=forms&section=leadforms or section=emailtemplates). Same lead form records as the CRM 2 Lead form menu page.
// Cards first, everything else in popups. Previews and tests are made on the server, so they match the real email.
import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Autocomplete, Avatar, Box, Breadcrumbs, Button, Card, CardActionArea, Checkbox, Chip, CircularProgress, FormControlLabel, IconButton, Link, Skeleton, Stack, Switch, TextField, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { Add, ArrowForward, AutoAwesomeMosaicOutlined, ContactPageOutlined, ContentCopy, DeleteOutline, DownloadOutlined, EditOutlined, ForwardToInboxOutlined, HistoryOutlined, KeyOutlined, LoginOutlined, MailOutline, OpenInNew, QrCode2, Send, VisibilityOutlined, WarningAmberRounded } from '@mui/icons-material';
import ep1 from '../api/ep1';
import EmailColoursTile from './EmailColours';
import { FieldTheme, inputScope } from './crm2FieldTheme';
import { Empty, Failed, Figure, Heading, Loading, Pill, Popup, REQUIRED, RefreshButton, SaveActions, SearchBox, Tiles, Toast, Toolbar, auth, copyText, fieldLabel, fmt, formLink, plural, primary, surface, useLoad, useQr, useSave } from './Crm2CampusVisitScreens';

const root = '/api/v2/crm2-lead-forms', LEAD = '#2563eb', MAIL = '#4f46e5', OK = '#059669', WARN = '#b45309', MUTED = '#64748b';
const post = (url, body) => ep1.post(root + url, body, auth());
const same = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();
const when = v => (v ? new Date(v).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }) : '');
const grid = { display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' }, gap: 2 };

/* ---------- cards on the Form setup screen ---------- */
export const HomeCard = ({ icon: Icon, color, title, note, figures, names, warn, action, state, onOpen }) => <Card elevation={0} sx={{ borderRadius: '20px', border: '1px solid', borderColor: alpha(color, 0.2), boxShadow: `0 12px 32px ${alpha(color, 0.08)}`, transition: 'transform .15s, box-shadow .15s', '&:hover': { transform: 'translateY(-2px)', boxShadow: `0 16px 36px ${alpha(color, 0.16)}` } }}>
  <CardActionArea onClick={onOpen} aria-label={title} sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch', justifyContent: 'flex-start' }}><Stack spacing={2}>
    <Stack direction="row" alignItems="center" gap={1.5}><Avatar variant="rounded" sx={{ width: 52, height: 52, borderRadius: '16px', bgcolor: alpha(color, 0.12), color }}><Icon /></Avatar><Typography sx={{ fontWeight: 800, fontSize: 19, flex: 1 }}>{title}</Typography><ArrowForward sx={{ color }} /></Stack>
    <Typography variant="body2" color="text.secondary">{note}</Typography>
    {state.loading ? <Skeleton variant="rounded" height={62} /> : state.error ? <Typography variant="body2" color="error">{state.error}</Typography> : <Stack direction="row" gap={1.25} flexWrap="wrap">{figures.map(([n, l]) => <Figure key={l} value={n} label={l} color={color} />)}</Stack>}
    {names.length > 0 && <Stack direction="row" gap={0.75} flexWrap="wrap">{names.slice(0, 4).map((n, i) => <Chip key={`${n}${i}`} size="small" label={n} sx={{ fontWeight: 600, maxWidth: 220 }} />)}{names.length > 4 && <Chip size="small" variant="outlined" label={`+${names.length - 4} more`} />}</Stack>}
    {warn && <Box><Pill color={WARN} icon={<WarningAmberRounded />} label={warn} /></Box>}
    <Typography sx={{ color, fontWeight: 700 }}>{action}</Typography>
  </Stack></CardActionArea>
</Card>;
export const LeadFormCards = memo(function LeadFormCards({ onOpen }) {
  const state = useLoad(`${root}/setup`, { campus: false }, 0), forms = state.data?.forms || [], templates = state.data?.templates || [];
  const active = forms.filter(f => f.active), silent = active.filter(f => !f.templateid).length, linked = new Set(forms.map(f => f.templateid).filter(Boolean));
  const sum = key => forms.reduce((t, f) => t + (f[key] || 0), 0);
  return <>
    <HomeCard icon={ContactPageOutlined} color={LEAD} title="Lead forms" note="Public enquiry forms with a link and QR code. Each person who submits one becomes a CRM 2 lead." state={state}
      figures={[[active.length, 'active forms'], [forms.length - active.length, 'inactive'], [active.length - silent, 'with automatic email']]} names={forms.map(f => f.title)} warn={silent > 0 && `${plural(silent, 'active form')} without an automatic email`} action="Open lead forms" onOpen={() => onOpen('leadforms')} />
    <HomeCard icon={ForwardToInboxOutlined} color={MAIL} title="Email templates" note="Emails sent automatically when a lead form is submitted, with username, password and login link if you want." state={state}
      figures={[[templates.length, 'templates'], [templates.filter(t => linked.has(t._id)).length, 'linked to a form'], [sum('sent'), 'emails sent'], [sum('notsent'), 'not sent']]} names={templates.map(t => t.name)} action="Open email templates" onOpen={() => onOpen('emailtemplates')} />
  </>;
});

/* ---------- email template editor ---------- */
export const STARTERS = {
  'Welcome with login': { name: 'Welcome with login', subject: 'Welcome to {{institution}}, {{name}}', showcredentials: true, showlogin: true, body: 'Dear {{name}},\n\nThank you for your interest in {{institution}}. We have created your applicant account. Log in with the details below to complete your profile, choose programs and track your application.\n\nOur admission team will contact you soon on {{phone}}.\n\nRegards,\nAdmission team' },
  'Thank you only': { name: 'Thank you for your enquiry', subject: 'Thank you for contacting {{institution}}', showcredentials: false, showlogin: false, body: 'Dear {{name}},\n\nThank you for filling in “{{form}}”. Our admission team will contact you soon on {{phone}}.\n\nRegards,\nAdmission team\n{{institution}}' }
};
export function templateErrors(t, others, known) {
  const e = {}, name = t.name.trim(), bad = s => [...s.matchAll(/\{\{\s*([^{}]*?)\s*\}\}/g)].map(m => m[1]).find(k => !known[k.toLowerCase()]);
  if (!name) e.name = 'Enter the template name'; else if (name.length > 100) e.name = 'Keep the name under 100 characters'; else if (others.some(o => o._id !== t._id && same(o.name, name))) e.name = 'Another template has this name';
  if (!t.subject.trim()) e.subject = 'Enter the email subject'; else if (t.subject.length > 200) e.subject = 'Keep the subject under 200 characters'; else if (/\{\{\s*password\s*\}\}/i.test(t.subject)) e.subject = 'Do not put the password in the subject'; else if (bad(t.subject) !== undefined) e.subject = `{{${bad(t.subject)}}} is not a valid placeholder`;
  if (!t.body.trim()) e.body = 'Enter the message'; else if (t.body.length > 10000) e.body = 'Keep the message under 10,000 characters'; else if (bad(t.body) !== undefined) e.body = `{{${bad(t.body)}}} is not a valid placeholder`;
  return e;
}
export const Preview = ({ data }) => <Box sx={{ borderRadius: '16px', border: '1px solid #e6eaf2', overflow: 'hidden' }}>
  <Stack direction="row" gap={1} sx={{ px: 2, py: 1.25, bgcolor: '#f8fafc', borderBottom: '1px solid #e6eaf2' }}><Typography variant="body2" color="text.secondary">Subject</Typography><Typography variant="body2" sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>{data.subject}</Typography></Stack>
  <Box component="iframe" title="Email preview" sandbox="" srcDoc={data.html} sx={{ width: '100%', height: 460, border: 0, display: 'block', bgcolor: '#f1f5f9' }} />
</Box>;
// Sender choice: an entry of Email Configuration or Email settings, or empty for the institution's default.
const SOURCES = { legacy: ['Email Configuration', '/emailconfiguration'], smtp: ['Email settings', '/email-settings'] };
export function SenderChoice({ mail, value, onChange }) {
  const { senders = [], automatic } = mail.data || {}, chosen = value.mailtype ? senders.find(s => s.type === value.mailtype && s.id === value.configid) || null : null, lost = !!value.mailtype && !!mail.data && !chosen;
  return <Box sx={{ p: 2, borderRadius: '18px', border: '1px solid', borderColor: alpha(LEAD, 0.22), bgcolor: alpha(LEAD, 0.04) }}>
    <Stack direction="row" alignItems="center" gap={1} sx={{ mb: 1.5 }}><Send sx={{ color: LEAD }} fontSize="small" /><Heading size={15} sx={{ flex: 1 }}>Send from</Heading><RefreshButton loading={mail.loading} onClick={mail.reload} /></Stack>
    <Autocomplete options={senders} value={chosen} groupBy={s => SOURCES[s.type][0]} getOptionLabel={s => s.username} isOptionEqualToValue={(a, b) => a.type === b.type && a.id === b.id} onChange={(_, s) => onChange({ mailtype: s?.type || '', configid: s?.id || '' })}
      renderOption={(p, s) => <li {...p} key={`${s.type}${s.id}`}><Box><Typography variant="body2" sx={{ fontWeight: 700 }}>{s.username}</Typography>{s.note && <Typography variant="caption" color="text.secondary">{s.note}</Typography>}</Box></li>}
      renderInput={p => <TextField {...p} size="small" label="Email sender" placeholder="Automatic" error={lost} helperText={lost ? 'The sender chosen before is inactive or deleted. Choose another one.' : chosen ? `From ${SOURCES[chosen.type][0]}${chosen.note ? `: ${chosen.note}` : ''}` : automatic ? `Automatic: ${automatic}` : 'Automatic, but no active entry was found in Email Configuration'} />} />
    <Stack direction="row" gap={2} sx={{ mt: 1 }}>{Object.values(SOURCES).map(([label, link]) => <Link key={link} href={link} target="_blank" rel="noreferrer" sx={{ fontSize: 12.5 }}>Open {label}</Link>)}</Stack>
  </Box>;
}
function TemplateEditor({ record, others, placeholders, mail, onClose, onSaved }) {
  const [t, setT] = useState(() => ({ name: '', subject: '', body: '', showcredentials: false, showlogin: false, active: true, mailtype: '', configid: '', colours: null, ...(record._id ? record : STARTERS['Welcome with login']) }));
  const [tried, setTried] = useState(false), [preview, setPreview] = useState(null), [note, setNote] = useState(''), [asking, setAsking] = useState(''), subject = useRef(null), body = useRef(null), last = useRef('body');
  const set = patch => { setT(v => ({ ...v, ...patch })); setPreview(null); setNote(''); };
  const lost = !!t.mailtype && !!mail.data && !(mail.data.senders || []).some(s => s.type === t.mailtype && s.id === t.configid);
  const errors = { ...templateErrors(t, others, placeholders), ...(lost ? { sender: 'lost' } : {}) }, blocked = Object.keys(errors).length > 0, show = k => (tried || t[k]) && errors[k];
  const draft = () => ({ id: t._id, name: t.name, subject: t.subject, body: t.body, showcredentials: t.showcredentials, showlogin: t.showlogin, active: t.active, mailtype: t.mailtype || '', configid: t.configid || '', colours: t.colours || null });
  const { busy, error, run } = useSave(() => post('/templates/save', draft()), onSaved);
  const save = () => { setTried(true); if (!blocked) run(); };
  const ask = async (kind, fn) => { setTried(true); if (blocked) return; setAsking(kind); setNote(''); try { fn((await post(`/templates/${kind}`, draft())).data); } catch (e) { setNote({ bad: true, text: e.response?.data?.message || e.message }); } setAsking(''); };
  const insert = key => {
    const field = last.current, el = (field === 'subject' ? subject : body).current, at = el?.selectionStart ?? t[field].length, end = el?.selectionEnd ?? at, add = `{{${key}}}`;
    set({ [field]: t[field].slice(0, at) + add + t[field].slice(end) }); setTimeout(() => { el?.focus(); el?.setSelectionRange(at + add.length, at + add.length); }, 0);
  };
  const option = (key, icon, title, text) => <Box sx={{ p: 1.5, borderRadius: '16px', border: '1.5px solid', borderColor: t[key] ? MAIL : '#e6eaf2', bgcolor: t[key] ? alpha(MAIL, 0.05) : '#fff' }}><FormControlLabel sx={{ m: 0, width: '100%' }} control={<Switch checked={t[key]} onChange={e => set({ [key]: e.target.checked })} inputProps={{ 'aria-label': title }} />} label={<Stack direction="row" gap={1} alignItems="center">{icon}<Box><Typography sx={{ fontWeight: 700, fontSize: 14 }}>{title}</Typography><Typography variant="caption" color="text.secondary" component="div">{text}</Typography></Box></Stack>} /></Box>;
  return <Popup maxWidth="md" title={record._id ? 'Edit email template' : 'New email template'} note="Sent automatically when a linked lead form is submitted." icon={MailOutline} color={MAIL} busy={busy} onClose={onClose} actions={<>
    <Button disabled={busy || !!asking} startIcon={asking === 'test' ? <CircularProgress size={16} /> : <Send />} onClick={() => ask('test', d => setNote({ text: d.message }))}>Send test to me</Button>
    <Button disabled={busy || !!asking} startIcon={asking === 'preview' ? <CircularProgress size={16} /> : <VisibilityOutlined />} onClick={() => (preview ? setPreview(null) : ask('preview', setPreview))}>{preview ? 'Back to editing' : 'Preview'}</Button><Box sx={{ flex: 1 }} />
    <SaveActions busy={busy} onClose={onClose} onSave={save} label="Save template" color={MAIL} /></>}>
    <Stack spacing={2}>
      {error && <Alert severity="error">{error}</Alert>}{note && <Alert severity={note.bad ? 'error' : 'success'}>{note.text}</Alert>}
      {preview ? <><Typography variant="body2" color="text.secondary">Shown with sample details. The real email uses the details of the lead.</Typography><Preview data={preview} /></> : <>
        {!record._id && <Stack direction="row" gap={1} alignItems="center" flexWrap="wrap"><Typography variant="body2" color="text.secondary">Start from</Typography>{Object.keys(STARTERS).map(k => <Chip key={k} label={k} onClick={() => set(STARTERS[k])} sx={{ fontWeight: 700 }} />)}</Stack>}
        <TextField size="small" label="Template name *" value={t.name} onChange={e => set({ name: e.target.value })} error={!!show('name')} helperText={show('name') || 'Only your team sees this name'} />
        <SenderChoice mail={mail} value={t} onChange={set} />
        <TextField size="small" label="Subject *" value={t.subject} inputRef={subject} onFocus={() => { last.current = 'subject'; }} onChange={e => set({ subject: e.target.value })} error={!!show('subject')} helperText={show('subject')} />
        <TextField size="small" label="Message *" multiline minRows={8} maxRows={16} value={t.body} inputRef={body} onFocus={() => { last.current = 'body'; }} onChange={e => set({ body: e.target.value })} error={!!show('body')} helperText={show('body')} />
        <Stack direction="row" gap={0.75} flexWrap="wrap" alignItems="center"><Typography variant="caption" color="text.secondary">Insert</Typography>{Object.entries(placeholders).map(([k, label]) => <Chip key={k} size="small" variant="outlined" label={label} onMouseDown={e => e.preventDefault()} onClick={() => insert(k)} />)}</Stack>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 1.5 }}>
          {option('showcredentials', <KeyOutlined sx={{ color: MAIL }} />, 'Include username and password', 'Added in a box under the message')}
          {option('showlogin', <LoginOutlined sx={{ color: MAIL }} />, 'Include login link', 'A Log in button to the lead portal')}
        </Box>
        {(t.showcredentials || /\{\{\s*password\s*\}\}/i.test(t.body)) && <Alert severity="info">A password is created for each new lead. Someone who already has a password sees “Use your existing password” instead.</Alert>}
        <EmailColoursTile value={t.colours} note="Saved with the template" onChange={colours => set({ colours })} />
        <FormControlLabel control={<Switch checked={t.active} onChange={e => set({ active: e.target.checked })} />} label="Active: emails are sent from this template" />
      </>}
    </Stack>
  </Popup>;
}

/* ---------- lead forms ---------- */
function LeadFormEditor({ record, options, placeholders, mail, onClose, onSaved }) {
  const [form, setForm] = useState({ title: '', source: '', utmsource: '', fields: REQUIRED, active: true, templateid: '', ...record }), [tried, setTried] = useState(false), [making, setMaking] = useState(false), [made, setMade] = useState([]);
  const set = patch => setForm(f => ({ ...f, ...patch })), title = String(form.title || '').trim(), templates = [...options.templates, ...made], template = templates.find(t => t._id === form.templateid) || null;
  const errors = { title: !title ? 'Enter the form title' : title.length > 150 ? 'Keep the title under 150 characters' : options.forms.some(f => f._id !== record._id && same(f.title, title)) ? 'Another lead form has this title' : '', source: form.source ? '' : 'Choose a source', utmsource: form.utmsource ? '' : 'Choose a UTM source' };
  const { busy, error, run } = useSave(() => post('/save', { title, source: form.source, utmsource: form.utmsource, fields: form.fields, active: form.active, templateid: template?._id || '', id: record._id }), onSaved);
  const save = () => { setTried(true); if (!Object.values(errors).some(Boolean)) run(); };
  const pick = (key, label, list, link) => <Box><Autocomplete options={[...new Set(list.map(r => r.name))]} value={form[key] || null} onChange={(_, v) => set({ [key]: v || '' })} renderInput={p => <TextField {...p} size="small" label={`${label} *`} error={tried && !!errors[key]} helperText={tried && errors[key]} />} />
    <Link href={link} target="_blank" rel="noreferrer" sx={{ fontSize: 12.5 }}>Add a new {label.replace('Source', 'source')}</Link></Box>;
  return <><Popup title={record._id ? 'Edit lead form' : 'New lead form'} note="Name, email and phone are always required." icon={ContactPageOutlined} color={LEAD} busy={busy} onClose={onClose} actions={<SaveActions busy={busy} onClose={onClose} onSave={save} label="Save form" color={LEAD} />}>
    <Stack spacing={2}>{error && <Alert severity="error">{error}</Alert>}
      <TextField size="small" label="Form title *" value={form.title} onChange={e => set({ title: e.target.value })} error={!!errors.title && (tried || !!title)} helperText={(tried || title) && errors.title} />
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>{pick('source', 'Source', options.sources, '/crm2-source-master')}{pick('utmsource', 'UTM source', options.utmsources, '/crm2-utmsource-master')}</Box>
      <Autocomplete multiple disableCloseOnSelect options={options.fields} value={form.fields || REQUIRED} getOptionLabel={fieldLabel} onChange={(_, v) => set({ fields: [...new Set([...REQUIRED, ...v])] })} renderOption={(p, f, { selected }) => <li {...p} key={f}><Checkbox size="small" checked={selected} disabled={REQUIRED.includes(f)} />{fieldLabel(f)}</li>} renderInput={p => <TextField {...p} size="small" label="Fields on the form" />} />
      <Box sx={{ p: 2, borderRadius: '18px', border: '1px solid', borderColor: alpha(MAIL, 0.22), bgcolor: alpha(MAIL, 0.04) }}>
        <Stack direction="row" alignItems="center" gap={1} sx={{ mb: 1.5 }}><ForwardToInboxOutlined sx={{ color: MAIL }} /><Heading size={15} sx={{ flex: 1 }}>Automatic email</Heading><Button size="small" startIcon={<Add />} onClick={() => setMaking(true)}>New template</Button></Stack>
        <Autocomplete options={templates} value={template} getOptionLabel={t => t.name} isOptionEqualToValue={(a, b) => a._id === b._id} onChange={(_, v) => set({ templateid: v?._id || '' })} renderOption={(p, t) => <li {...p} key={t._id}>{t.name}{t.active ? '' : ' (inactive)'}</li>} renderInput={p => <TextField {...p} size="small" label="Email template" placeholder="No automatic email" helperText={!template ? 'Leave empty if no email should go out' : !template.active ? 'This template is inactive, so no email will be sent' : `Sent as soon as the form is submitted${template.showcredentials ? ', with username and password' : ''}${template.showlogin ? ', with login link' : ''}`} />} />
      </Box>
      <FormControlLabel control={<Switch checked={!!form.active} onChange={e => set({ active: e.target.checked })} />} label="Active: people can open the form" />
    </Stack>
  </Popup>
  {making && <TemplateEditor record={{}} others={templates} placeholders={placeholders} mail={mail} onClose={() => setMaking(false)} onSaved={t => { setMade(m => [...m, t]); set({ templateid: t._id }); setMaking(false); }} />}</>;
}
const LeadFormCard = memo(function LeadFormCard({ form, template, onEdit, onLog, notify }) {
  const href = formLink(form), qr = useQr(form.active ? href : '', 360), fields = form.fields || [], color = form.active ? LEAD : MUTED;
  return <Box data-testid={`lead-form-${form.title}`} sx={{ ...surface, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
    <Stack direction="row" alignItems="flex-start" gap={1} sx={{ p: 2.25, color: '#fff', background: form.active ? 'linear-gradient(120deg, #1d4ed8, #4f46e5 60%, #7c3aed)' : 'linear-gradient(120deg, #64748b, #94a3b8)' }}>
      <Box sx={{ flex: 1, minWidth: 0 }}><Heading size={18} sx={{ color: '#fff' }}>{form.title}</Heading><Typography variant="body2" sx={{ opacity: 0.88 }}>{form.source} · {form.utmsource}</Typography></Box>
      <Chip size="small" label={form.active ? 'Active' : 'Inactive'} sx={{ fontWeight: 700, bgcolor: 'rgba(255,255,255,.2)', color: '#fff' }} />
      <Tooltip title="Edit"><IconButton size="small" aria-label={`Edit ${form.title}`} onClick={() => onEdit(form)} sx={{ color: '#fff', bgcolor: 'rgba(255,255,255,.18)', '&:hover': { bgcolor: 'rgba(255,255,255,.3)' } }}><EditOutlined fontSize="small" /></IconButton></Tooltip>
    </Stack>
    <Stack direction={{ xs: 'column', sm: 'row' }} gap={2.5} sx={{ p: 2.25, flex: 1 }}>
      <Box sx={{ width: 164, height: 164, flexShrink: 0, alignSelf: 'center', p: 1, borderRadius: '18px', border: '1px solid', borderColor: alpha(color, 0.25), display: 'grid', placeItems: 'center' }}>{qr ? <Box component="img" src={qr} alt={`QR code for ${form.title}`} sx={{ width: '100%', height: '100%' }} /> : <QrCode2 sx={{ fontSize: 80, color: alpha(MUTED, 0.3) }} />}</Box>
      <Stack spacing={1.5} sx={{ flex: 1, minWidth: 0 }}>
        <Stack direction="row" gap={1} flexWrap="wrap"><Tooltip title="Leads from any lead form with this source and UTM source"><span><Figure value={form.leads} label="leads" color={LEAD} /></span></Tooltip><Figure value={form.sent} label="emails sent" color={OK} />{form.notsent > 0 && <Figure value={form.notsent} label="not sent" color="#dc2626" />}</Stack>
        <Stack direction="row" gap={0.75} flexWrap="wrap">{fields.slice(0, 5).map(f => <Pill key={f} color={color} label={fieldLabel(f)} />)}{fields.length > 5 && <Tooltip title={fields.slice(5).map(fieldLabel).join(', ')}><span><Pill color={MUTED} label={`+${fields.length - 5} more`} /></span></Tooltip>}</Stack>
        <Box><Pill color={!template ? MUTED : template.active ? MAIL : WARN} icon={<MailOutline />} label={!template ? 'No automatic email' : template.active ? `Email: ${template.name}` : `Email off: ${template.name} is inactive`} /></Box>
        <Box sx={{ flex: 1 }} />
        <Stack direction="row" gap={1} flexWrap="wrap">
          {form.active && <><Button size="small" variant="contained" startIcon={<ContentCopy />} onClick={() => copyText(href, notify)} sx={primary(LEAD)}>Copy link</Button>
            <Button size="small" variant="outlined" component="a" href={href} target="_blank" rel="noreferrer" startIcon={<OpenInNew />} sx={{ borderRadius: '12px' }}>Open</Button>
            {qr && <Button size="small" variant="outlined" component="a" href={qr} download={`${form.title}-qr.png`} startIcon={<DownloadOutlined />} sx={{ borderRadius: '12px' }}>QR code</Button>}</>}
          <Button size="small" startIcon={<HistoryOutlined />} onClick={() => onLog(form)} sx={{ borderRadius: '12px' }}>Email log</Button>
        </Stack>
        {!form.active && <Typography variant="body2" color="text.secondary">Turn it on in Edit to share the link and QR code.</Typography>}
      </Stack>
    </Stack>
  </Box>;
});
function EmailLogPopup({ form, onClose, onChanged }) {
  const [revision, setRevision] = useState(0), [busy, setBusy] = useState(''), [note, setNote] = useState(null), { data, error, loading } = useLoad(`${root}/emails`, form._id ? { formid: form._id } : {}, revision), rows = data?.rows || [];
  const again = async id => { setBusy(id); setNote(null); try { setNote({ text: (await post('/emails/resend', { id })).data.message }); onChanged(); } catch (e) { setNote({ bad: true, text: e.response?.data?.message || e.message }); } setBusy(''); setRevision(v => v + 1); };
  return <Popup maxWidth="md" title="Email log" note={form.title || 'All lead forms, latest 300 emails'} icon={HistoryOutlined} color={MAIL} onClose={onClose} actions={<Button onClick={onClose}>Close</Button>}>
    <Stack spacing={1.25}><Failed error={error} retry={() => setRevision(v => v + 1)} />{note && <Alert severity={note.bad ? 'error' : 'success'}>{note.text}</Alert>}{loading && !data && <Loading />}
      {data && !rows.length && <Empty icon={MailOutline} color={MAIL} title="No emails yet" text="Emails show here after someone submits a form that has a template." />}
      {rows.map(r => <Stack key={r._id} direction="row" alignItems="center" gap={1.5} flexWrap="wrap" sx={{ p: 1.5, borderRadius: '16px', border: '1px solid #e6eaf2' }}>
        <Box sx={{ flex: '1 1 260px', minWidth: 0 }}><Heading size={14.5}>{r.leadname || r.to}</Heading><Typography variant="caption" color="text.secondary" component="div" sx={{ overflowWrap: 'anywhere' }}>{r.from ? `${r.from} → ` : ''}{r.to} · {r.templatename || 'No template'}{form._id ? '' : ` · ${r.formtitle}`}</Typography>{r.error && <Typography variant="caption" color="error" component="div">{r.error}</Typography>}</Box>
        <Typography variant="caption" color="text.secondary">{when(r.createdAt)}{r.resentby ? ' · sent again by staff' : ''}</Typography><Pill color={r.status === 'Sent' ? OK : r.status === 'Failed' ? '#dc2626' : WARN} label={r.status} />
        {r.status !== 'Sent' && <Button size="small" disabled={!!busy} startIcon={busy === r._id ? <CircularProgress size={14} /> : <Send />} onClick={() => again(r._id)}>Send again</Button>}
      </Stack>)}</Stack>
  </Popup>;
}
function LeadForms({ onSection }) {
  const [revision, setRevision] = useState(0), [editing, setEditing] = useState(null), [log, setLog] = useState(null), [toast, setToast] = useState(''), [show, setShow] = useState(''), [q, setQ] = useState('');
  const { data: options, error, loading } = useLoad(`${root}/setup`, { campus: false }, revision), loaded = useLoad(`${root}/templates`, {}, revision), reload = useCallback(() => setRevision(v => v + 1), []), mail = { ...loaded, reload };
  const stuck = (mail.data?.templates || []).filter(t => t.active && !t.sender && t.forms.length);
  const forms = useMemo(() => options?.forms || [], [options]), templates = useMemo(() => new Map((options?.templates || []).map(t => [t._id, t])), [options]);
  const test = { '': () => true, on: f => f.active, off: f => !f.active, mail: f => templates.has(f.templateid), none: f => !templates.has(f.templateid) }, count = k => forms.filter(test[k]).length;
  const list = forms.filter(f => test[show](f) && (!q || [f.title, f.source, f.utmsource, templates.get(f.templateid)?.name].some(v => String(v || '').toLowerCase().includes(q))));
  const add = <Button variant="contained" startIcon={<Add />} disabled={!options} onClick={() => setEditing({})} sx={primary(LEAD)}>New lead form</Button>;
  const ready = <Button startIcon={<AutoAwesomeMosaicOutlined />} onClick={() => onSection('readyforms')}>Predesigned forms</Button>;
  return <Stack spacing={2.5}>
    <Failed error={error} retry={reload} />{loading && !options && <Loading />}
    {options && !forms.length && <Empty icon={ContactPageOutlined} color={LEAD} title="No lead form yet" text="Create one, then share its link or QR code." action={<Stack direction="row" gap={1} flexWrap="wrap" justifyContent="center">{add}{ready}</Stack>} />}
    {forms.length > 0 && <><Tiles value={show} onChange={setShow} items={[['', 'All forms', forms.length, LEAD], ['on', 'Active', count('on'), OK], ['off', 'Inactive', count('off'), MUTED], ['mail', 'With automatic email', count('mail'), MAIL], ['none', 'No automatic email', count('none'), '#d97706']]} />
      {stuck.length > 0 && <Alert severity="warning" sx={{ borderRadius: '14px' }} action={<Button onClick={() => onSection('emailtemplates')}>Choose sender</Button>}>These templates cannot send emails because they have no working sender: {stuck.map(t => t.name).join(', ')}.</Alert>}
      <Toolbar><SearchBox label="Search forms" onSearch={setQ} /><Box sx={{ flex: 1 }} /><Button startIcon={<HistoryOutlined />} onClick={() => setLog({})}>Email log</Button><Button startIcon={<MailOutline />} onClick={() => onSection('emailtemplates')}>Email templates</Button>{ready}<RefreshButton loading={loading} onClick={reload} />{add}</Toolbar>
      <Box sx={grid}>{list.map(f => <LeadFormCard key={f._id} form={f} template={templates.get(f.templateid)} onEdit={setEditing} onLog={setLog} notify={setToast} />)}</Box>
      {!list.length && <Typography color="text.secondary">No form matches.</Typography>}</>}
    {editing && <LeadFormEditor record={editing} options={options} placeholders={mail.data?.placeholders || PLACEHOLDERS} mail={mail} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); setToast('Lead form saved'); }} />}
    {log && <EmailLogPopup form={log} onClose={() => setLog(null)} onChanged={reload} />}
    <Toast text={toast} clear={() => setToast('')} />
  </Stack>;
}
// Used until the server list has loaded; the server checks again on save.
const PLACEHOLDERS = { name: 'Lead name', email: 'Lead email', phone: 'Lead phone', form: 'Form title', institution: 'Institution name', username: 'Username', password: 'Password', loginlink: 'Login link' };

/* ---------- email templates ---------- */
function PreviewPopup({ template, onClose }) {
  const [state, setState] = useState({});
  useEffect(() => { let on = true; post('/templates/preview', template).then(r => on && setState({ data: r.data })).catch(e => on && setState({ error: e.response?.data?.message || e.message })); return () => { on = false; }; }, [template]);
  return <Popup maxWidth="md" title={template.name} note="Shown with sample details" icon={VisibilityOutlined} color={MAIL} onClose={onClose} actions={<Button onClick={onClose}>Close</Button>}>{state.error ? <Alert severity="error">{state.error}</Alert> : state.data ? <Preview data={state.data} /> : <Skeleton variant="rounded" height={460} />}</Popup>;
}
function DeletePopup({ template, onClose, onDone }) {
  const used = template.forms.length > 0, { busy, error, run } = useSave(() => post('/templates/delete', { id: template._id }), onDone);
  return <Popup title="Delete email template" icon={DeleteOutline} color="#dc2626" busy={busy} onClose={onClose} actions={<><Button disabled={busy} onClick={onClose}>{used ? 'Close' : 'Cancel'}</Button>{!used && <Button variant="contained" disabled={busy} onClick={run} sx={primary('#dc2626')}>Delete</Button>}</>}>
    <Stack spacing={2}>{error && <Alert severity="error">{error}</Alert>}{used ? <Alert severity="warning">“{template.name}” is used by {template.forms.join(', ')}. Choose another template on {template.forms.length === 1 ? 'that form' : 'those forms'} first.</Alert> : <Typography>Delete “{template.name}”? This cannot be undone. Emails already sent stay in the log.</Typography>}</Stack></Popup>;
}
const TemplateCard = memo(function TemplateCard({ template: t, onEdit, onPreview, onDelete }) {
  return <Box data-testid={`template-${t.name}`} sx={{ ...surface, p: 2.5, borderTop: `4px solid ${t.active ? MAIL : '#94a3b8'}`, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
    <Stack direction="row" gap={1.5} alignItems="center"><Avatar variant="rounded" sx={{ borderRadius: '14px', bgcolor: alpha(MAIL, 0.1), color: MAIL }}><MailOutline /></Avatar><Box sx={{ flex: 1, minWidth: 0 }}><Heading>{t.name}</Heading><Typography variant="body2" color="text.secondary" noWrap title={t.subject}>{t.subject}</Typography></Box><Pill color={t.active ? OK : MUTED} label={t.active ? 'Active' : 'Inactive'} /></Stack>
    <Box sx={{ p: 1.5, borderRadius: '14px', bgcolor: '#f8fafc' }}><Typography variant="body2" sx={{ color: '#475569', whiteSpace: 'pre-line', display: '-webkit-box', WebkitLineClamp: 4, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{t.body}</Typography></Box>
    <Stack direction="row" gap={0.75} flexWrap="wrap">{t.showcredentials && <Pill color={MAIL} icon={<KeyOutlined />} label="Username and password" />}{t.showlogin && <Pill color={LEAD} icon={<LoginOutlined />} label="Login link" />}<Pill color={t.sender ? '#0891b2' : '#dc2626'} icon={t.sender ? <Send /> : <WarningAmberRounded />} label={t.sender ? `From ${t.sender}${t.mailtype ? '' : ' (automatic)'}` : 'No working sender'} /><Pill color={OK} label={`${fmt(t.sent)} sent`} /></Stack>
    <Typography variant="body2" color="text.secondary" sx={{ flex: 1 }}>{t.forms.length ? <>Used by <b>{t.forms.join(', ')}</b></> : 'Not linked to a form yet. Choose it when you edit a lead form.'}</Typography>
    <Stack direction="row" gap={1}><Button size="small" variant="contained" startIcon={<EditOutlined />} onClick={() => onEdit(t)} sx={primary(MAIL)} aria-label={`Edit ${t.name}`}>Edit</Button><Button size="small" startIcon={<VisibilityOutlined />} onClick={() => onPreview(t)}>Preview</Button><Box sx={{ flex: 1 }} /><Tooltip title="Delete"><IconButton size="small" color="error" aria-label={`Delete ${t.name}`} onClick={() => onDelete(t)}><DeleteOutline /></IconButton></Tooltip></Stack>
  </Box>;
});
function EmailTemplates({ onSection }) {
  const [revision, setRevision] = useState(0), [popup, setPopup] = useState(null), [toast, setToast] = useState(''), [show, setShow] = useState(''), [q, setQ] = useState('');
  const { data, error, loading } = useLoad(`${root}/templates`, {}, revision), rows = data?.templates || [], reload = useCallback(() => setRevision(v => v + 1), []);
  const edit = useCallback(row => setPopup({ kind: 'edit', row }), []), preview = useCallback(row => setPopup({ kind: 'preview', row }), []), remove = useCallback(row => setPopup({ kind: 'delete', row }), []), close = () => setPopup(null), done = text => { close(); reload(); setToast(text); };
  const test = { '': () => true, used: t => t.forms.length > 0, free: t => !t.forms.length, off: t => !t.active }, count = k => rows.filter(test[k]).length;
  const list = rows.filter(t => test[show](t) && (!q || [t.name, t.subject, ...t.forms].some(v => v.toLowerCase().includes(q))));
  const add = <Button variant="contained" startIcon={<Add />} disabled={!data} onClick={() => edit({})} sx={primary(MAIL)}>New template</Button>;
  return <Stack spacing={2.5}>
    <Failed error={error} retry={reload} />{loading && !data && <Loading />}
    {data && !data.automatic && !data.senders?.length && <Alert severity="warning" sx={{ borderRadius: '14px' }}>Emails cannot be sent yet: add an active sender in Email Configuration or Email settings.</Alert>}
    {data && !rows.length && <Empty icon={ForwardToInboxOutlined} color={MAIL} title="No email template yet" text="Create one, then choose it on a lead form." action={add} />}
    {rows.length > 0 && <><Tiles value={show} onChange={setShow} items={[['', 'All templates', rows.length, MAIL], ['used', 'Linked to a form', count('used'), OK], ['free', 'Not linked', count('free'), '#d97706'], ['off', 'Inactive', count('off'), MUTED]]} />
      <Toolbar><SearchBox label="Search templates" onSearch={setQ} /><Box sx={{ flex: 1 }} /><Button startIcon={<ContactPageOutlined />} onClick={() => onSection('leadforms')}>Lead forms</Button><RefreshButton loading={loading} onClick={reload} />{add}</Toolbar>
      <Box sx={grid}>{list.map(t => <TemplateCard key={t._id} template={t} onEdit={edit} onPreview={preview} onDelete={remove} />)}</Box>{!list.length && <Typography color="text.secondary">No template matches.</Typography>}</>}
    {popup?.kind === 'edit' && <TemplateEditor record={popup.row} others={rows} placeholders={data.placeholders} mail={{ data, loading, reload }} onClose={close} onSaved={() => done('Email template saved')} />}
    {popup?.kind === 'preview' && <PreviewPopup template={popup.row} onClose={close} />}
    {popup?.kind === 'delete' && <DeletePopup template={popup.row} onClose={close} onDone={() => done('Email template deleted')} />}
    <Toast text={toast} clear={() => setToast('')} />
  </Stack>;
}

/* ---------- page ---------- */
export function LeadFormCenter({ section, crumbs, onSection }) {
  const templates = section === 'emailtemplates', title = templates ? 'Email templates' : 'Lead forms', color = templates ? MAIL : LEAD, Icon = templates ? ForwardToInboxOutlined : ContactPageOutlined;
  return <Stack spacing={2.5}>
    <Breadcrumbs>{crumbs.map(([label, go]) => <Link key={label} component="button" underline="hover" onClick={go} sx={{ fontWeight: 600 }}>{label}</Link>)}<Typography fontWeight={700} color="text.primary">{title}</Typography></Breadcrumbs>
    <Stack direction="row" alignItems="center" gap={2}><Avatar variant="rounded" sx={{ width: 56, height: 56, borderRadius: '16px', bgcolor: alpha(color, 0.12), color }}><Icon /></Avatar>
      <Box><Heading size={24}>{title}</Heading><Typography variant="body2" color="text.secondary">{templates ? 'Written once, sent automatically each time a linked lead form is submitted.' : 'Share the link or QR code. Every submission becomes a CRM 2 lead and can send an automatic email.'}</Typography></Box></Stack>
    <FieldTheme><Box sx={inputScope}>{templates ? <EmailTemplates onSection={onSection} /> : <LeadForms onSection={onSection} />}</Box></FieldTheme>
  </Stack>;
}
