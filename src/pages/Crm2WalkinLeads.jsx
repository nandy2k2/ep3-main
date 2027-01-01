// Walk-in leads on CRM 2 Admin Dashboard 2 (?view=walkins): the visitors who came to campus. A summary card opens the
// screen: figures that filter, cards or list, and popups to add, assign, change, call back, queue, upload and delete.
import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert, Autocomplete, Box, Breadcrumbs, Button, Card, CardActionArea, Checkbox, Chip, Divider, FormControlLabel, IconButton, InputAdornment, LinearProgress, Link, MenuItem, Pagination,
  Skeleton, Stack, Switch, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, ToggleButton, ToggleButtonGroup, Tooltip, Typography
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import {
  Add, AutoFixHigh, CallOutlined, CheckCircle, ConfirmationNumberOutlined, DeleteOutline, DirectionsWalk, DownloadOutlined, EditNoteOutlined, EventOutlined, MailOutline, PersonAddAlt1Outlined, PlaceOutlined,
  Search, TuneOutlined, UploadFileOutlined, ViewAgendaOutlined, ViewModuleOutlined, WarningAmberRounded
} from '@mui/icons-material';
import ep1 from '../api/ep1';
import { ProgramChoice } from './Crm2ProgramPages';
import { Empty, Failed, Figure, Heading, Loading, Person, Pill, Popup, RefreshButton, STATUS, SaveActions, Tiles, Toast, Toolbar, auth, exportExcel, fmt, lookup, msg, plural, primary, surface, useLoad, useSave } from './Crm2CampusVisitScreens';
import { LeadEmailPopup } from './Crm2LeadEmail';

const root = '/api/v2/crm2-walkin-leads', COLOR = '#db2777', BLUE = '#2563eb', OK = '#059669', WARN = '#b45309', VIOLET = '#7c3aed', MUTED = '#64748b', RED = '#dc2626';
const date = v => (v ? new Date(v).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }) : '');
const programLabel = p => (p?.program ? `${p.program} (${p.programcode})${p.year ? ` · ${p.year}` : ''}` : '');
const personLabel = p => (p?.name ? `${p.name} (${p.email})` : p?.email || '');
const place = l => [l.city, l.state].filter(Boolean).join(', ');
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/, digits = v => String(v ?? '').replace(/\D/g, '');
const contactErrors = r => ({
  name: String(r.name ?? '').trim() ? '' : 'Enter the name',
  email: !String(r.email ?? '').trim() ? 'Enter the email' : EMAIL.test(String(r.email).trim()) ? '' : 'Enter a valid email',
  phone: !String(r.phone ?? '').trim() ? 'Enter the mobile number' : /^[+\d\s().-]+$/.test(String(r.phone).trim()) && digits(r.phone).length >= 7 && digits(r.phone).length <= 15 ? '' : 'Enter 7 to 15 digits'
});

/* ---------- dashboard card ---------- */
export const WalkinCard = memo(function WalkinCard({ onOpen, revision = 0 }) {
  const { data, error, loading } = useLoad(`${root}/summary`, {}, revision), c = data?.counts;
  return <Card elevation={0} sx={{ borderRadius: '20px', border: '1px solid', borderColor: alpha(COLOR, 0.2), boxShadow: `0 12px 32px ${alpha(COLOR, 0.08)}`, transition: 'transform .15s', '&:hover': { transform: 'translateY(-2px)' } }}>
    <CardActionArea onClick={onOpen} aria-label="Walk-in leads" sx={{ p: 2.5 }}>
      <Stack direction={{ xs: 'column', lg: 'row' }} gap={2} alignItems={{ lg: 'center' }}>
        <Box sx={{ width: 52, height: 52, flexShrink: 0, borderRadius: '16px', display: 'grid', placeItems: 'center', bgcolor: alpha(COLOR, 0.12), color: COLOR }}><DirectionsWalk /></Box>
        <Box sx={{ flex: 1, minWidth: 0 }}><Heading>Walk-in leads</Heading>
          <Typography variant="body2" color="text.secondary">Visitors who came to campus: assign a counsellor, call back and follow up.</Typography>
          {error && <Typography variant="body2" color="error">{error}</Typography>}
          {c && <Stack direction="row" gap={0.75} flexWrap="wrap" sx={{ mt: 1 }}>
            {c.unassigned > 0 ? <Pill color={WARN} icon={<WarningAmberRounded />} label={`${fmt(c.unassigned)} without a counsellor`} /> : c.all > 0 && <Pill color={OK} icon={<CheckCircle />} label="Every walk-in has a counsellor" />}
            {data.programs[0] && <Pill color={VIOLET} label={`Most asked: ${data.programs[0].program}`} />}
          </Stack>}
        </Box>
        {loading && !data ? <Skeleton variant="rounded" width={420} height={62} /> : c && <Stack direction="row" gap={1.25} flexWrap="wrap">
          <Figure value={c.all} label="walk-in leads" color={COLOR} /><Figure value={c.today} label="came today" color={BLUE} /><Figure value={data.queue.Waiting} label="waiting now" color={STATUS.Waiting} /><Figure value={c.followup} label="to follow up" color={VIOLET} /><Figure value={c.admitted} label="admitted" color={OK} />
        </Stack>}
      </Stack>
    </CardActionArea>
  </Card>;
});

/* ---------- insights ---------- */
const Bars = ({ rows, color, onPick, empty }) => { const max = rows[0]?.n || 1;
  return rows.length ? <Stack spacing={1}>{rows.slice(0, 5).map(r => <Box key={r.key} {...(r.key ? { component: 'button', type: 'button', onClick: () => onPick(r.key), 'aria-label': `Show ${r.label}` } : {})} sx={{ border: 0, bgcolor: 'transparent', p: 0.5, borderRadius: '10px', textAlign: 'left', font: 'inherit', color: 'inherit', cursor: r.key ? 'pointer' : 'default', '&:hover': r.key ? { bgcolor: alpha(color, 0.06) } : {} }}>
    <Stack direction="row" justifyContent="space-between" gap={1}><Typography variant="body2" noWrap title={r.label}>{r.label}</Typography><Typography variant="body2" sx={{ fontWeight: 800 }}>{fmt(r.n)}</Typography></Stack>
    <Box sx={{ height: 7, borderRadius: 4, bgcolor: alpha(color, 0.12), mt: 0.4 }}><Box sx={{ height: 1, borderRadius: 4, bgcolor: color, width: `${Math.max(3, (r.n / max) * 100)}%` }} /></Box></Box>)}</Stack> : <Typography variant="body2" color="text.secondary">{empty}</Typography>; };
const Insights = memo(function Insights({ data, onProgram, onSource }) {
  const max = Math.max(1, ...data.daily.map(d => d.n)), total = data.daily.reduce((n, d) => n + d.n, 0), panel = { ...surface, p: 2.25 };
  return <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1.3fr 1fr 1fr' }, gap: 2 }}>
    <Box sx={panel}><Stack direction="row" alignItems="baseline" gap={1} sx={{ mb: 1.5 }}><Heading size={15} sx={{ flex: 1 }}>New walk-ins, last 14 days</Heading><Typography variant="body2" color="text.secondary">{fmt(total)} in all</Typography></Stack>
      <Stack direction="row" alignItems="flex-end" gap={0.75} sx={{ height: 132 }}>{data.daily.map((d, i) => { const now = d.day === data.today;
        return <Tooltip key={d.day} title={`${date(d.day)}: ${plural(d.n, 'walk-in')}`}><Stack role="img" aria-label={`${date(d.day)}: ${d.n}`} justifyContent="flex-end" alignItems="center" sx={{ flex: 1, height: 1, minWidth: 0 }}>
          <Typography variant="caption" sx={{ fontWeight: 700, color: d.n ? '#0f172a' : 'transparent', lineHeight: 1.4 }}>{d.n}</Typography>
          <Box sx={{ width: 1, maxWidth: 26, height: d.n ? `${Math.max(6, (d.n / max) * 84)}px` : '3px', borderRadius: '5px 5px 0 0', bgcolor: d.n ? (now ? COLOR : alpha(COLOR, 0.45)) : '#e6eaf2' }} />
          <Typography variant="caption" color="text.secondary" sx={{ fontSize: 10.5, fontWeight: now ? 800 : 400, visibility: i % 2 && !now ? { xs: 'hidden', sm: 'visible' } : 'visible' }}>{Number(d.day.slice(8))}</Typography></Stack></Tooltip>; })}</Stack></Box>
    <Box sx={panel}><Heading size={15} sx={{ mb: 1.25 }}>Programs they asked about</Heading><Bars rows={data.programs.map(p => ({ key: p.programcode, label: p.program, n: p.n }))} color={VIOLET} onPick={onProgram} empty="No program recorded yet" /></Box>
    <Box sx={panel}><Heading size={15} sx={{ mb: 1.25 }}>Where they came from</Heading><Bars rows={data.sources.map(s => ({ key: s.name, label: s.name || 'No source', n: s.n }))} color="#0891b2" onPick={onSource} empty="No source recorded yet" /></Box>
  </Box>;
});

/* ---------- popups ---------- */
const Pick = ({ label, value, onChange, options, error, helperText, disabled }) => <Autocomplete fullWidth disabled={disabled} options={options || []} value={value || null} onChange={(_, v) => onChange(v || '')} renderInput={p => <TextField {...p} size="small" label={label} error={error} helperText={helperText} />} />;
function usePlaces(country, state) {
  const [list, setList] = useState([]);
  useEffect(() => {
    if (!country) { setList([]); return undefined; }
    const c = new AbortController(); setList([]);
    ep1.get(`${root}/places`, { ...auth(c.signal), params: { country, ...(state ? { state } : {}) } }).then(r => { if (!c.signal.aborted) setList(r.data.data || []); }).catch(() => {});
    return () => c.abort();
  }, [country, state]);
  return list;
}
function AddPopup({ options, onClose, onSaved }) {
  const [form, setForm] = useState({ name: '', email: '', phone: '', source: '', pipeline: '', country: '', state: '', city: '' }), [program, setProgram] = useState(null), [person, setPerson] = useState(null), [auto, setAuto] = useState(false), [tried, setTried] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState(''), [existing, setExisting] = useState(null);
  const set = patch => { setForm(f => ({ ...f, ...patch })); setExisting(null); setError(''); }, states = usePlaces(form.country, ''), cities = usePlaces(form.state ? form.country : '', form.state);
  const errors = { ...contactErrors(form), program: program ? '' : 'Choose the program', place: auto && !(form.country && form.state && form.city) ? 'Choose country, state and city so a counsellor can be matched' : '' }, codes = () => ({ programcode: program.programcode, academicyear: program.year });
  const send = async (path, body, done) => { setBusy(true); setError(''); try { done((await ep1.post(`${root}/${path}`, body, auth())).data); } catch (e) { setError(msg(e)); setExisting(e?.response?.data?.existing || null); setBusy(false); } };
  const save = () => { setTried(true); if (!Object.values(errors).some(Boolean)) send('save', { ...form, ...codes(), counselloremail: auto ? '' : person?.email || '', autoassign: auto }, d => onSaved(`${d.name} added${d.counsellor ? ` and assigned to ${d.counsellor}` : ''}. ${d.warning || ''}`.trim())); };
  const field = (key, label, more) => <TextField fullWidth size="small" label={label} value={form[key]} onChange={e => set({ [key]: e.target.value })} error={!!errors[key] && (tried || !!form[key])} helperText={(tried || form[key]) && errors[key]} {...more} />;
  const row = { direction: { xs: 'column', sm: 'row' }, gap: 2 };
  return <Popup title="Add walk-in lead" note="For a visitor who did not fill the campus visit form." icon={DirectionsWalk} color={COLOR} busy={busy} onClose={onClose} actions={<SaveActions busy={busy} onClose={onClose} onSave={save} label="Save lead" color={COLOR} />}>
    <Stack spacing={2}>
      {error && <Alert severity={existing ? 'warning' : 'error'}>{error}{existing && <Box sx={{ mt: 1 }}><Typography variant="body2"><b>{existing.name}</b> · {existing.phone} · {existing.email}</Typography>
        {existing.walkin ? <Typography variant="body2">They are already in Walk-in leads.</Typography> : <Button size="small" variant="contained" disabled={busy || !program} onClick={() => send('mark', { id: existing.id, ...codes() }, d => onSaved(`${d.name} is now a walk-in lead`))} sx={{ ...primary(COLOR), mt: 1 }}>Mark this lead as a walk-in</Button>}</Box>}</Alert>}
      {field('name', 'Name *', { inputProps: { maxLength: 150 } })}
      <Stack {...row}>{field('phone', 'Mobile number *', { inputProps: { inputMode: 'tel', maxLength: 25 } })}{field('email', 'Email *', { inputProps: { maxLength: 200 } })}</Stack>
      <Box><ProgramChoice title="Program *" endpoint={`${root}/programs`} api={lookup} optionLabel={programLabel} value={program} onChange={setProgram} disabled={busy} />{tried && errors.program && <Typography variant="caption" color="error">{errors.program}</Typography>}</Box>
      <Stack {...row}><Pick label="Source" value={form.source} onChange={v => set({ source: v })} options={options?.sources} /><Pick label="Pipeline stage" value={form.pipeline} onChange={v => set({ pipeline: v })} options={options?.pipelines} /></Stack>
      <Stack {...row}><Pick label="Country" value={form.country} onChange={v => set({ country: v, state: '', city: '' })} options={options?.countries} /><Pick label="State" disabled={!form.country} value={form.state} onChange={v => set({ state: v, city: '' })} options={states} /><Pick label="City" disabled={!form.state} value={form.city} onChange={v => set({ city: v })} options={cities} /></Stack>
      <Box sx={{ p: 1.75, borderRadius: '14px', bgcolor: alpha(COLOR, 0.04), border: '1px solid', borderColor: alpha(COLOR, 0.14) }}>
        <FormControlLabel control={<Switch checked={auto} onChange={e => { setAuto(e.target.checked); setPerson(null); }} />} label="Find the counsellor automatically" />
        {auto ? <Typography variant="body2" color={tried && errors.place ? 'error' : 'text.secondary'}>{errors.place || 'Uses the program and place mapping.'}</Typography> : <Box sx={{ mt: 1 }}><ProgramChoice title="Counsellor (optional)" endpoint={`${root}/people`} api={lookup} optionLabel={personLabel} value={person} onChange={setPerson} disabled={busy} /></Box>}
      </Box>
    </Stack>
  </Popup>;
}
function AssignPopup({ leads, onClose, onDone }) {
  const [person, setPerson] = useState(null), [result, setResult] = useState(null), ids = leads.map(l => l._id), taken = leads.filter(l => l.counselloremail).length, one = leads.length === 1;
  const manual = useSave(() => ep1.post(`${root}/update`, { ids, field: 'counselloremail', value: person.email }, auth()), d => onDone(`${plural(d.updated, 'lead')} assigned to ${person.name || person.email}`));
  const auto = useSave(() => ep1.post(`${root}/auto-assign`, { ids }, auth()), d => { if (d.unmatched.length) setResult(d); else onDone(`${plural(d.assigned, 'lead')} assigned automatically`); });
  const busy = !result && (manual.busy || auto.busy), error = manual.error || auto.error;
  return <Popup title={one ? `Assign ${leads[0].name}` : `Assign ${leads.length} leads`} note={one && leads[0].counselloremail ? `Now with ${leads[0].counsellorname || leads[0].counselloremail}` : 'Choose who will follow up.'} icon={PersonAddAlt1Outlined} color={BLUE} busy={busy} onClose={result ? () => onDone('') : onClose}
    actions={result ? <Button variant="contained" onClick={() => onDone('')} sx={primary(BLUE)}>Done</Button> : <SaveActions busy={busy} disabled={!person} onClose={onClose} onSave={manual.run} label="Assign" color={BLUE} />}>
    {result ? <Alert severity="warning"><b>{plural(result.assigned, 'lead')} assigned.</b> No counsellor matches the program and place of: {result.unmatched.slice(0, 20).join(', ')}{result.unmatched.length > 20 ? ` and ${result.unmatched.length - 20} more` : ''}. Assign these yourself, or add a mapping in CRM 2.</Alert> : <Stack spacing={2}>
      {error && <Alert severity="error">{error}</Alert>}
      <ProgramChoice title="Counsellor" endpoint={`${root}/people`} api={lookup} optionLabel={personLabel} value={person} onChange={setPerson} disabled={busy} />
      {taken > 0 && person && <Alert severity="info">{one ? 'This replaces the current counsellor.' : `${plural(taken, 'lead')} already ${taken === 1 ? 'has' : 'have'} a counsellor, who will be replaced.`}</Alert>}
      <Divider>or</Divider>
      <Button variant="outlined" startIcon={<AutoFixHigh />} disabled={busy || taken === leads.length} onClick={auto.run} sx={{ borderRadius: '12px' }}>Match automatically</Button>
      <Typography variant="body2" color="text.secondary">Uses each lead's program, country, state and city. Leads that already have a counsellor are not changed.</Typography>
    </Stack>}
  </Popup>;
}
const CHANGES = { pipeline: 'Pipeline stage', source: 'Source', type: 'Type', telecalleremail: 'Telecaller', active: 'Active' };
function ChangePopup({ leads, options, onClose, onDone }) {
  const [field, setField] = useState('pipeline'), [value, setValue] = useState(''), [person, setPerson] = useState(null), chosen = field === 'telecalleremail' ? person?.email : value;
  const { busy, error, run } = useSave(() => ep1.post(`${root}/update`, { ids: leads.map(l => l._id), field, value: chosen }, auth()), d => onDone(`${plural(d.updated, 'lead')} updated`));
  const list = { pipeline: options?.pipelines, source: options?.sources, type: options?.types, active: ['Yes', 'No'] }[field];
  return <Popup title={leads.length === 1 ? `Change ${leads[0].name}` : `Change ${leads.length} leads`} note="The same value is set on every selected lead." icon={TuneOutlined} color={VIOLET} busy={busy} onClose={onClose} actions={<SaveActions busy={busy} disabled={!chosen} onClose={onClose} onSave={run} label="Save change" color={VIOLET} />}>
    <Stack spacing={2}>{error && <Alert severity="error">{error}</Alert>}
      <TextField select size="small" label="What to change" value={field} onChange={e => { setField(e.target.value); setValue(''); setPerson(null); }}>{Object.entries(CHANGES).map(([k, l]) => <MenuItem key={k} value={k}>{l}</MenuItem>)}</TextField>
      {field === 'telecalleremail' ? <ProgramChoice title="Telecaller" endpoint={`${root}/people`} params={{ kind: 'telecaller' }} api={lookup} optionLabel={personLabel} value={person} onChange={setPerson} disabled={busy} /> : <Pick key={field} label="New value" value={value} onChange={setValue} options={list} />}
      {field === 'active' && value === 'No' && <Alert severity="info">Inactive leads stay here under Inactive. You can make them active again.</Alert>}
    </Stack>
  </Popup>;
}
function ContactPopup({ lead, options, today, onClose, onDone }) {
  const [form, setForm] = useState({ interactiontype: 'Outgoing', mode: 'Phone', contact: lead.phone || '', reachable: 'Yes', rating: '', pipeline: lead.pipeline || '', nextfollowupdate: '', details: '' }), [tried, setTried] = useState(false), set = patch => setForm(f => ({ ...f, ...patch }));
  const errors = { details: form.details.trim() ? '' : 'Write what was discussed', pipeline: form.pipeline ? '' : 'Choose the pipeline stage', contact: form.contact.trim() ? '' : 'Enter the number or email used', nextfollowupdate: form.nextfollowupdate && form.nextfollowupdate < today ? 'Choose today or a later date' : '' };
  const { busy, error, run } = useSave(() => ep1.post(`${root}/interaction`, { ...form, leadid: lead._id }, auth()), () => onDone(`Follow-up saved for ${lead.name}`));
  const select = (key, label, list, change) => <TextField select fullWidth size="small" label={label} value={form[key]} onChange={e => (change ? change(e.target.value) : set({ [key]: e.target.value }))}>{list.map(v => <MenuItem key={v} value={v}>{v}</MenuItem>)}</TextField>, row = { direction: { xs: 'column', sm: 'row' }, gap: 2 };
  return <Popup title={`Follow up with ${lead.name}`} note="Saved in the lead's activity. A next date also creates a follow-up task." icon={EditNoteOutlined} color={VIOLET} busy={busy} onClose={onClose} actions={<SaveActions busy={busy} onClose={onClose} onSave={() => { setTried(true); if (!Object.values(errors).some(Boolean)) run(); }} label="Save follow-up" color={VIOLET} />}>
    <Stack spacing={2}>{error && <Alert severity="error">{error}</Alert>}
      <Stack {...row}>{select('interactiontype', 'Type', ['Outgoing', 'Incoming'])}{select('mode', 'Contacted by', ['Phone', 'Whatsapp', 'SMS', 'Email', 'RCS'], mode => set({ mode, contact: (mode === 'Email' ? lead.email : lead.phone) || '' }))}{select('reachable', 'Reachable', ['Yes', 'No'])}</Stack>
      <TextField size="small" label="Number or email used *" value={form.contact} onChange={e => set({ contact: e.target.value })} error={tried && !!errors.contact} helperText={tried && errors.contact} />
      <TextField size="small" label="What was discussed *" multiline minRows={3} value={form.details} onChange={e => set({ details: e.target.value })} inputProps={{ maxLength: 2000 }} error={tried && !!errors.details} helperText={tried && errors.details} />
      <Stack {...row}><Pick label="Pipeline stage *" value={form.pipeline} onChange={v => set({ pipeline: v })} options={options?.pipelines} error={tried && !!errors.pipeline} helperText={tried && errors.pipeline} /><Pick label="Rating" value={form.rating} onChange={v => set({ rating: v })} options={options?.ratings} /></Stack>
      <TextField size="small" type="date" label="Next follow-up" value={form.nextfollowupdate} onChange={e => set({ nextfollowupdate: e.target.value })} InputLabelProps={{ shrink: true }} inputProps={{ min: today }} error={!!errors.nextfollowupdate} helperText={errors.nextfollowupdate} />
    </Stack>
  </Popup>;
}
function TokenPopup({ lead, onClose, onIssued }) {
  const programs = [...new Map((lead.programsinterested || []).map(p => [p.programcode, p])).values()], [code, setCode] = useState(programs[0]?.programcode || ''), [token, setToken] = useState(null), color = STATUS.Serving;
  const { busy, error, run } = useSave(() => ep1.post('/api/v2/crm2-campus-queue/tokens', { programcode: code, leadid: lead._id }, auth()), d => { setToken(d); onIssued(); });
  return <Popup title={`Token for ${lead.name}`} note="Puts the visitor in today's campus queue." icon={ConfirmationNumberOutlined} color={color} busy={busy && !token} onClose={onClose} actions={token ? <Button variant="contained" onClick={onClose} sx={primary(color)}>Done</Button> : <SaveActions busy={busy} disabled={!code} onClose={onClose} onSave={run} label="Generate token" color={color} />}>
    {token ? <Stack alignItems="center" sx={{ p: 3, borderRadius: '22px', border: '2px dashed', borderColor: alpha(color, 0.4), bgcolor: alpha(color, 0.06), textAlign: 'center' }}><Typography sx={{ fontWeight: 700, color }}>{token.existing ? 'Already has a token today' : 'Token generated'}</Typography><Typography component="div" sx={{ fontSize: '72px !important', fontWeight: 900, lineHeight: 1.1 }}>{token.data.number}</Typography><Typography color="text.secondary">{token.data.program}{token.data.title ? ` · ${token.data.title}` : ''}</Typography></Stack>
      : <Stack spacing={2}>{error && <Alert severity="error">{error}</Alert>}{programs.length ? <TextField select size="small" label="Program" value={code} onChange={e => setCode(e.target.value)}>{programs.map(p => <MenuItem key={p.programcode} value={p.programcode}>{p.program} ({p.programcode})</MenuItem>)}</TextField> : <Alert severity="info">This lead has no program. Open the lead and add the program first.</Alert>}</Stack>}
  </Popup>;
}
function DeletePopup({ leads, onClose, onDone }) {
  const [sure, setSure] = useState(false), [result, setResult] = useState(null);
  const { busy, error, run } = useSave(() => ep1.post(`${root}/delete`, { ids: leads.map(l => l._id) }, auth()), d => { if (d.kept.length) setResult(d); else onDone(`${plural(d.deleted, 'lead')} deleted`); });
  return <Popup title={leads.length === 1 ? `Delete ${leads[0].name}?` : `Delete ${leads.length} leads?`} note="This cannot be undone." icon={DeleteOutline} color={RED} busy={busy && !result} onClose={result ? () => onDone('') : onClose}
    actions={result ? <Button variant="contained" onClick={() => onDone('')} sx={primary(RED)}>Done</Button> : <><Button disabled={busy} onClick={onClose}>Cancel</Button><Button variant="contained" disabled={busy || !sure} startIcon={<DeleteOutline />} onClick={run} sx={primary(RED)}>Delete</Button></>}>
    {result ? <Alert severity="warning"><b>{plural(result.deleted, 'lead')} deleted, {fmt(result.kept.length)} kept:</b>{result.kept.slice(0, 20).map((k, i) => <div key={i}>{k.name}: {k.reason}</div>)}</Alert> : <Stack spacing={2}>{error && <Alert severity="error">{error}</Alert>}
      <Typography>The lead is removed from CRM 2 with its activity. Leads that are admitted, have an application or are in today's queue are kept.</Typography>
      <Alert severity="info">To only hide a lead, use Change and set Active to No.</Alert>
      <FormControlLabel control={<Checkbox checked={sure} onChange={e => setSure(e.target.checked)} />} label={`I want to delete ${leads.length === 1 ? 'this lead' : `these ${leads.length} leads`}`} /></Stack>}
  </Popup>;
}

/* ---------- Excel upload ---------- */
export const TEMPLATE = ['name', 'email', 'phone', 'programcode', 'academicyear', 'source', 'pipeline', 'type', 'country', 'state', 'city', 'counselloremail', 'autoassign'];
const MAX_ROWS = 1000, BATCH = 20;
export function checkRows(raw) {
  const rows = raw.map((r, i) => ({ row: i + 2, ...Object.fromEntries(Object.entries(r).map(([k, v]) => [k.trim().toLowerCase(), String(v ?? '').trim()]).filter(([k]) => TEMPLATE.includes(k))) })).filter(r => TEMPLATE.some(k => r[k]));
  const seen = new Map(), errors = [];
  for (const r of rows) {
    const found = Object.values(contactErrors(r)).filter(Boolean); if (!r.programcode) found.push('Enter the programcode');
    if (r.counselloremail && !EMAIL.test(r.counselloremail)) found.push('Enter a valid counselloremail');
    if (r.autoassign && !/^(yes|no)$/i.test(r.autoassign)) found.push('autoassign must be Yes or No');
    for (const key of [r.email && `email ${r.email.toLowerCase()}`, digits(r.phone) && `phone ${digits(r.phone)}`].filter(Boolean)) { if (seen.has(key)) found.push(`Same ${key.split(' ')[0]} as row ${seen.get(key)}`); else seen.set(key, r.row); }
    if (found.length) errors.push({ row: r.row, name: r.name || '', message: found.join('; ') });
  }
  return { rows, errors };
}
function UploadPopup({ onClose, onDone }) {
  const [file, setFile] = useState(null), [error, setError] = useState(''), [done, setDone] = useState(null), [progress, setProgress] = useState(null), busy = progress !== null && !done;
  const template = () => exportExcel('walk-in-leads-template', [Object.fromEntries(TEMPLATE.map(k => [k, { name: 'Asha Rao', email: 'asha@example.com', phone: '9876543210', programcode: 'BBA', academicyear: '2026-27', autoassign: 'No' }[k] || '']))]);
  const read = async f => {
    setError(''); setFile(null); setDone(null); setProgress(null); if (!f) return;
    try {
      const XLSX = await import('xlsx'), book = XLSX.read(await f.arrayBuffer(), { type: 'array' }), result = checkRows(XLSX.utils.sheet_to_json(book.Sheets[book.SheetNames[0]], { defval: '', raw: false }));
      if (!result.rows.length) setError('No rows found. Use the template and keep its headings.'); else if (result.rows.length > MAX_ROWS) setError(`Upload up to ${fmt(MAX_ROWS)} rows at a time. This file has ${fmt(result.rows.length)}.`); else setFile({ name: f.name, ...result });
    } catch { setError('This file could not be read. Upload an .xlsx, .xls or .csv file.'); }
  };
  const upload = async () => {
    const bad = new Set(file.errors.map(e => e.row)), good = file.rows.filter(r => !bad.has(r.row)), names = new Map(good.map(r => [r.row, r.name])), errors = [...file.errors]; let saved = 0; setProgress(0);
    for (let i = 0; i < good.length; i += BATCH) {
      const part = good.slice(i, i + BATCH);
      try { const { data } = await ep1.post(`${root}/upload`, { rows: part }, auth()); saved += data.saved; errors.push(...data.errors.map(e => ({ ...e, name: names.get(e.row) || '' }))); }
      catch (e) { errors.push(...part.map(r => ({ row: r.row, name: r.name, message: `Not confirmed: ${msg(e)}` }))); }
      setProgress(Math.round((Math.min(good.length, i + BATCH) / good.length) * 100));
    }
    setDone({ saved, errors: errors.sort((a, b) => a.row - b.row) });
  };
  const list = done?.errors || file?.errors || [], valid = file ? file.rows.length - file.errors.length : 0;
  return <Popup title="Upload walk-in leads" note={`Up to ${fmt(MAX_ROWS)} rows. Name, email, phone and programcode are required.`} icon={UploadFileOutlined} color={OK} busy={busy} onClose={done ? () => onDone('') : onClose}
    actions={done ? <Button variant="contained" onClick={() => onDone(done.saved ? `${plural(done.saved, 'lead')} added` : '')} sx={primary(OK)}>Done</Button> : <><Button disabled={busy} onClick={onClose}>Cancel</Button><Button variant="contained" disabled={busy || !valid} startIcon={<UploadFileOutlined />} onClick={upload} sx={primary(OK)}>{file ? `Upload ${plural(valid, 'lead')}` : 'Upload'}</Button></>}>
    <Stack spacing={2}>
      {!done && <Stack direction="row" gap={1.5} flexWrap="wrap"><Button variant="outlined" startIcon={<DownloadOutlined />} onClick={template} sx={{ borderRadius: '12px' }}>Download template</Button>
        <Button component="label" variant="outlined" startIcon={<UploadFileOutlined />} disabled={busy} sx={{ borderRadius: '12px' }}>Choose file<input hidden type="file" aria-label="Excel file" accept=".xlsx,.xls,.csv" onChange={e => { read(e.target.files?.[0]); e.target.value = ''; }} /></Button></Stack>}
      {error && <Alert severity="error">{error}</Alert>}
      {file && !done && <Alert severity={file.errors.length ? 'warning' : 'success'}>{file.name}: {fmt(valid)} ready{file.errors.length ? `, ${fmt(file.errors.length)} with errors that will be skipped` : ''}.</Alert>}
      {busy && <Box><LinearProgress variant="determinate" value={progress} sx={{ height: 8, borderRadius: 4 }} /><Typography variant="caption">{progress}% uploaded. Keep this window open.</Typography></Box>}
      {done && <Alert severity={done.errors.length ? 'warning' : 'success'}>{plural(done.saved, 'lead')} added{done.errors.length ? `, ${fmt(done.errors.length)} not added` : ''}.</Alert>}
      {list.length > 0 && <Box sx={{ maxHeight: 220, overflow: 'auto', border: '1px solid #e6eaf2', borderRadius: '14px', p: 1.5 }}>{list.slice(0, 100).map((e, i) => <Typography key={i} variant="body2"><b>Row {e.row}</b>{e.name ? ` (${e.name})` : ''}: {e.message}</Typography>)}</Box>}
      {list.length > 0 && <Button startIcon={<DownloadOutlined />} onClick={() => exportExcel('walk-in-leads-errors', list)}>Download errors</Button>}
    </Stack>
  </Popup>;
}

/* ---------- list ---------- */
const TokenPills = ({ tokens }) => (tokens || []).map(t => <Pill key={t._id} color={STATUS[t.status] || MUTED} icon={<ConfirmationNumberOutlined />} label={`Token ${t.number} · ${t.status}`} />);
const Programs = ({ lead }) => { const p = lead.programsinterested || [];
  return <>{p.slice(0, 2).map((x, i) => <Pill key={i} color={VIOLET} label={x.program} />)}{p.length > 2 && <Tooltip title={p.slice(2).map(x => x.program).join(', ')}><span><Pill color={MUTED} label={`+${p.length - 2}`} /></span></Tooltip>}</>; };
const Actions = ({ lead, act }) => <Stack direction="row">{[['assign', `Assign ${lead.name}`, 'Assign counsellor', PersonAddAlt1Outlined, BLUE], ['contact', `Follow up with ${lead.name}`, 'Add follow-up', EditNoteOutlined, VIOLET], ['token', `Token for ${lead.name}`, 'Generate token', ConfirmationNumberOutlined, WARN], ['delete', `Delete ${lead.name}`, 'Delete', DeleteOutline, RED]].map(([key, label, tip, Icon, color]) => <Tooltip key={key} title={tip}><span><IconButton size="small" aria-label={label} disabled={key === 'token' && lead.active === 'No'} onClick={() => act(key, [lead])} sx={{ color, '&:hover': { bgcolor: alpha(color, 0.1) } }}><Icon fontSize="small" /></IconButton></span></Tooltip>)}</Stack>;
const due = (lead, today) => lead.followupdate && lead.admitted !== 'Yes' && lead.active !== 'No' && new Date(lead.followupdate).toLocaleDateString('sv-SE', { timeZone: 'Asia/Kolkata' }) <= today;
const LeadCard = memo(function LeadCard({ lead, today, checked, onCheck, onOpen, act }) {
  const color = lead.active === 'No' ? MUTED : lead.admitted === 'Yes' ? OK : lead.counselloremail ? BLUE : WARN;
  return <Box sx={{ ...surface, p: 2, borderTop: `4px solid ${color}`, display: 'flex', flexDirection: 'column', gap: 1.25, outline: checked ? `2px solid ${COLOR}` : 'none', transition: 'box-shadow .15s', '&:hover': { boxShadow: `0 16px 34px ${alpha(color, 0.16)}` } }}>
    <Stack direction="row" alignItems="center" gap={1.25}><Person name={lead.name} size={44} color={color} />
      <Box sx={{ flex: 1, minWidth: 0 }}><Link component="button" underline="hover" onClick={() => onOpen(lead)} sx={{ textAlign: 'left' }}><Heading size={16}>{lead.name}</Heading></Link><Typography variant="caption" color="text.secondary" component="div">Came on {date(lead.dateadded || lead.createdAt)}</Typography></Box>
      <Checkbox checked={checked} onChange={() => onCheck(lead)} inputProps={{ 'aria-label': `Select ${lead.name}` }} /></Stack>
    <Stack spacing={0.4}>
      <Link href={`tel:${lead.phone}`} underline="hover" sx={{ fontSize: 13.5, color: '#334155' }}><CallOutlined sx={{ fontSize: 15, verticalAlign: '-3px', mr: 0.75, color: MUTED }} />{lead.phone}</Link>
      <Link component="button" disabled={!lead.email} onClick={() => act('email', [lead])} aria-label={`Email ${lead.name}`} underline="hover" noWrap sx={{ fontSize: 13.5, color: '#334155', textAlign: 'left' }}><MailOutline sx={{ fontSize: 15, verticalAlign: '-3px', mr: 0.75, color: MUTED }} />{lead.email}</Link>
      {place(lead) && <Typography sx={{ fontSize: 13.5, color: '#334155' }}><PlaceOutlined sx={{ fontSize: 15, verticalAlign: '-3px', mr: 0.75, color: MUTED }} />{place(lead)}</Typography>}
    </Stack>
    <Stack direction="row" gap={0.75} flexWrap="wrap"><Programs lead={lead} />{lead.pipeline && <Pill color={BLUE} label={lead.pipeline} />}{lead.source && <Pill color="#0891b2" label={lead.source} />}{lead.admitted === 'Yes' && <Pill color={OK} label="Admitted" />}{lead.active === 'No' && <Pill color={MUTED} label="Inactive" />}<TokenPills tokens={lead.tokens} />{lead.followupdate && <Pill color={due(lead, today) ? RED : VIOLET} icon={<EventOutlined />} label={`Follow up ${date(lead.followupdate)}`} />}</Stack>
    <Box sx={{ flex: 1 }} />
    <Stack direction="row" alignItems="center" gap={1} sx={{ borderTop: '1px solid #eef1f6', pt: 1.25 }}>
      <Box sx={{ flex: 1, minWidth: 0 }}>{lead.counselloremail ? <><Typography variant="caption" color="text.secondary" component="div" sx={{ lineHeight: 1.2 }}>Counsellor</Typography><Typography variant="body2" noWrap sx={{ fontWeight: 700 }} title={lead.counselloremail}>{lead.counsellorname || lead.counselloremail}</Typography></> : <Button size="small" startIcon={<WarningAmberRounded />} onClick={() => act('assign', [lead])} sx={{ borderRadius: '10px', bgcolor: '#fffbeb', color: WARN, fontWeight: 700 }}>Assign</Button>}</Box>
      <Actions lead={lead} act={act} /></Stack>
  </Box>;
});
const LeadTable = memo(function LeadTable({ rows, today, picked, onCheck, onOpen, act }) {
  return <TableContainer sx={surface}><Table size="small" sx={{ minWidth: 1040, '& td, & th': { textAlign: 'left !important', borderBottom: '1px solid #eef1f6 !important', py: '10px !important' }, '& td': { color: '#334155 !important', fontWeight: '500 !important', fontSize: '13.5px !important' }, '& tbody tr:last-of-type td': { borderBottom: '0 !important' } }}><TableHead><TableRow sx={{ bgcolor: '#f8fafc', '& th': { fontWeight: 800, color: MUTED } }}><TableCell /><TableCell sx={{ minWidth: 150 }}>Visitor</TableCell><TableCell>Contact</TableCell><TableCell>Program</TableCell><TableCell>Counsellor</TableCell><TableCell>Stage</TableCell><TableCell sx={{ minWidth: 110 }}>Follow up</TableCell><TableCell>Actions</TableCell></TableRow></TableHead>
    <TableBody>{rows.map(l => <TableRow key={l._id} hover selected={picked.has(l._id)}><TableCell padding="checkbox"><Checkbox checked={picked.has(l._id)} onChange={() => onCheck(l)} inputProps={{ 'aria-label': `Select ${l.name}` }} /></TableCell>
      <TableCell><Link component="button" underline="hover" onClick={() => onOpen(l)} sx={{ fontWeight: 700, textAlign: 'left' }}>{l.name}</Link><Typography variant="caption" color="text.secondary" component="div">{date(l.dateadded || l.createdAt)}</Typography></TableCell>
      <TableCell>{l.phone}<Typography variant="caption" color="text.secondary" component="div">{l.email}</Typography></TableCell><TableCell><Stack direction="row" gap={0.5} flexWrap="wrap"><Programs lead={l} /><TokenPills tokens={l.tokens} /></Stack></TableCell>
      <TableCell>{l.counselloremail ? l.counsellorname || l.counselloremail : <Pill color={WARN} label="Not assigned" />}</TableCell><TableCell>{l.active === 'No' ? 'Inactive' : l.admitted === 'Yes' ? 'Admitted' : l.pipeline || '–'}</TableCell>
      <TableCell>{due(l, today) ? <Pill color={RED} label={date(l.followupdate)} /> : date(l.followupdate) || '–'}</TableCell><TableCell><Actions lead={l} act={act} /></TableCell></TableRow>)}</TableBody></Table></TableContainer>;
});
// Typing stays in this box; the list is asked for only on Enter or Search.
const SearchForm = memo(function SearchForm({ onSearch }) {
  const [text, setText] = useState('');
  return <Box component="form" role="search" onSubmit={e => { e.preventDefault(); onSearch(text.trim()); }} sx={{ flex: '1 1 260px', maxWidth: { sm: 400 } }}><TextField fullWidth size="small" label="Name, mobile or email" value={text} onChange={e => { setText(e.target.value); if (!e.target.value) onSearch(''); }} inputProps={{ maxLength: 100 }} InputProps={{ endAdornment: <InputAdornment position="end"><IconButton type="submit" edge="end" aria-label="Search leads"><Search /></IconButton></InputAdornment> }} /></Box>;
});
const NO_FILTERS = { program: '', source: '', pipeline: '', counsellor: '', from: '', to: '' };
function Filters({ value, onChange, options, programs }) {
  const [from, setFrom] = useState(value.from), [to, setTo] = useState(value.to), wrong = !!from && !!to && from > to;
  useEffect(() => { setFrom(value.from); setTo(value.to); }, [value.from, value.to]);
  const dates = next => { setFrom(next.from); setTo(next.to); if (!(next.from && next.to && next.from > next.to)) onChange(next); };
  const names = Object.fromEntries((options?.counsellors || []).map(c => [c.email, c.name])), programNames = Object.fromEntries(programs.map(p => [p.programcode, p.program]));
  const pick = (key, label, list, text = v => v) => <Autocomplete options={list || []} value={value[key] || null} getOptionLabel={text} onChange={(_, v) => onChange({ [key]: v || '' })} renderInput={p => <TextField {...p} size="small" label={label} />} />;
  return <Box sx={{ ...surface, p: 2, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(6, 1fr)' }, gap: 1.5 }}>
    {pick('program', 'Program', programs.map(p => p.programcode), c => `${programNames[c] || ''} (${c})`)}{pick('source', 'Source', options?.sources)}{pick('pipeline', 'Pipeline stage', options?.pipelines)}{pick('counsellor', 'Counsellor', (options?.counsellors || []).map(c => c.email), e => names[e] || e)}
    <TextField size="small" type="date" label="Came from" value={from} onChange={e => dates({ from: e.target.value, to })} InputLabelProps={{ shrink: true }} error={wrong} helperText={wrong && 'Must be on or before the to date'} />
    <TextField size="small" type="date" label="Came to" value={to} onChange={e => dates({ from, to: e.target.value })} InputLabelProps={{ shrink: true }} error={wrong} />
  </Box>;
}
const excelRow = l => ({ Name: l.name, Mobile: l.phone, Email: l.email, 'Came on': date(l.dateadded || l.createdAt), Programs: (l.programsinterested || []).map(p => `${p.program} (${p.programcode})`).join(', '), 'Academic year': l.academicyear, Source: l.source, 'Pipeline stage': l.pipeline, Counsellor: l.counsellorname, 'Counsellor email': l.counselloremail, Telecaller: l.telecallername, City: l.city, State: l.state, 'Follow up': date(l.followupdate), Admitted: l.admitted, Active: l.active, 'Token today': (l.tokens || []).map(t => `${t.number} ${t.status}`).join(', ') });

export function WalkinFlow({ rootCrumb, onOpenLead, revision = 0 }) {
  const [view, setView] = useState('all'), [filters, setFilters] = useState(NO_FILTERS), [open, setOpen] = useState(false), [search, setSearch] = useState(''), [page, setPage] = useState(1), [layout, setLayout] = useState('cards');
  const [own, setOwn] = useState(0), [picked, setPicked] = useState(() => new Map()), [popup, setPopup] = useState(null), [toast, setToast] = useState(''), [exporting, setExporting] = useState(false), stamp = `${revision}.${own}`;
  const query = useMemo(() => Object.fromEntries(Object.entries({ view, search, ...filters }).filter(([, v]) => v)), [view, search, filters]);
  const summary = useLoad(`${root}/summary`, {}, stamp), list = useLoad(`${root}/list`, { ...query, page }, stamp), { data: options, error: optionsError } = useLoad(`${root}/options`, {}, stamp);
  const refresh = useCallback(() => setOwn(v => v + 1), []), restart = useCallback(() => { setPage(1); setPicked(new Map()); }, []);
  const changeFilters = useCallback(patch => { setFilters(f => ({ ...f, ...patch })); restart(); }, [restart]), find = useCallback(v => { setSearch(v); restart(); }, [restart]);
  const byProgram = useCallback(program => { changeFilters({ program }); setOpen(true); }, [changeFilters]), bySource = useCallback(source => { changeFilters({ source }); setOpen(true); }, [changeFilters]);
  const check = useCallback(l => setPicked(m => { const next = new Map(m); if (next.has(l._id)) next.delete(l._id); else next.set(l._id, l); return next; }), []), act = useCallback((kind, leads) => setPopup({ kind, leads }), []), close = () => setPopup(null);
  const done = text => { setPopup(null); setPicked(new Map()); if (text) setToast(text); refresh(); };
  const rows = list.data?.data || [], counts = summary.data?.counts, total = list.data?.total || 0, pages = list.data?.pages || 1, today = list.data?.today || summary.data?.today || '', used = Object.values(filters).filter(Boolean).length, narrowed = used > 0 || !!search || view !== 'all', onPage = rows.length > 0 && rows.every(l => picked.has(l._id));
  // Deleting the last rows of the last page would otherwise leave an empty page.
  useEffect(() => { if (list.data && page > pages) setPage(pages); }, [list.data, page, pages]);
  const checkPage = () => setPicked(m => { const next = new Map(m); for (const l of rows) { if (onPage) next.delete(l._id); else next.set(l._id, l); } return next; });
  const excel = async () => { setExporting(true); try { const { data } = await ep1.get(`${root}/list`, { ...auth(), params: { ...query, all: 'Yes' } }); await exportExcel(`walk-in-leads-${data.today}`, data.data.map(excelRow)); if (data.total > data.data.length) setToast(`Exported the first ${fmt(data.data.length)} of ${fmt(data.total)} leads`); } catch (e) { setToast(msg(e)); } finally { setExporting(false); } };
  const chosen = [...picked.values()], add = <Button variant="contained" startIcon={<Add />} onClick={() => act('add')} sx={primary(COLOR)}>Add walk-in lead</Button>, bulk = { borderRadius: '10px', color: '#fff', borderColor: 'rgba(255,255,255,.4)' };
  return <Stack spacing={2.5}>
    <Breadcrumbs><Link component="button" underline="hover" onClick={rootCrumb[1]} sx={{ fontWeight: 600 }}>{rootCrumb[0]}</Link><Typography fontWeight={700} color="text.primary">Walk-in leads</Typography></Breadcrumbs>
    <Stack direction="row" alignItems="center" gap={2} flexWrap="wrap">
      <Box sx={{ width: 56, height: 56, borderRadius: '16px', display: 'grid', placeItems: 'center', bgcolor: alpha(COLOR, 0.12), color: COLOR }}><DirectionsWalk sx={{ fontSize: 30 }} /></Box>
      <Box sx={{ flex: 1, minWidth: 220 }}><Heading size={24}>Walk-in leads</Heading><Typography variant="body2" color="text.secondary">Everyone who came to campus, from the campus visit form or added here.</Typography></Box>
      {summary.data && <Stack direction="row" gap={0.75} flexWrap="wrap">{Object.entries(STATUS).map(([s, c]) => <Pill key={s} color={c} label={`${fmt(summary.data.queue[s])} ${s.toLowerCase()} today`} />)}</Stack>}
      <Button variant="outlined" startIcon={<UploadFileOutlined />} onClick={() => act('upload')} sx={{ borderRadius: '12px' }}>Upload Excel</Button>{add}
    </Stack>
    <Failed error={summary.error || list.error || optionsError} retry={refresh} />
    {counts && <Tiles value={view} onChange={v => { setView(v); restart(); }} items={[['all', 'All walk-ins', counts.all, COLOR], ['unassigned', 'To assign', counts.unassigned, WARN], ['today', 'Came today', counts.today, BLUE], ['followup', 'To follow up', counts.followup, VIOLET], ['admitted', 'Admitted', counts.admitted, OK], ['inactive', 'Inactive', counts.inactive, MUTED]]} />}
    {summary.data && counts.all > 0 && <Insights data={summary.data} onProgram={byProgram} onSource={bySource} />}
    <Toolbar><SearchForm onSearch={find} />
      <Button startIcon={<TuneOutlined />} variant={open || used ? 'contained' : 'outlined'} aria-expanded={open} onClick={() => setOpen(v => !v)} sx={open || used ? primary(VIOLET) : { borderRadius: '12px' }}>Filters{used ? ` (${used})` : ''}</Button>
      {used > 0 && <Button onClick={() => changeFilters(NO_FILTERS)}>Clear filters</Button>}<Box sx={{ flex: 1 }} />
      <Button startIcon={<DownloadOutlined />} disabled={!total || exporting} onClick={excel}>{exporting ? 'Preparing…' : 'Excel'}</Button>
      <ToggleButtonGroup exclusive size="small" value={layout} onChange={(_, v) => v && setLayout(v)} aria-label="Layout"><ToggleButton value="cards" aria-label="Cards"><ViewModuleOutlined fontSize="small" /></ToggleButton><ToggleButton value="list" aria-label="List"><ViewAgendaOutlined fontSize="small" /></ToggleButton></ToggleButtonGroup>
      <RefreshButton loading={list.loading} onClick={refresh} /></Toolbar>
    {open && <Filters value={filters} onChange={changeFilters} options={options} programs={summary.data?.programs || []} />}
    {chosen.length > 0 && <Stack role="region" aria-label="Selected leads" direction="row" alignItems="center" gap={1} flexWrap="wrap" sx={{ position: 'sticky', top: 8, zIndex: 5, p: 1.5, borderRadius: '16px', color: '#fff', background: 'linear-gradient(120deg, #1e1b4b, #4338ca)', boxShadow: '0 14px 34px rgba(30,27,75,.3)' }}>
      <Chip label={`${fmt(chosen.length)} selected`} sx={{ bgcolor: 'rgba(255,255,255,.18)', color: '#fff', fontWeight: 800 }} /><Box sx={{ flex: 1 }} />
      <Button size="small" variant="outlined" startIcon={<PersonAddAlt1Outlined />} onClick={() => act('assign', chosen)} sx={bulk}>Assign counsellor</Button><Button size="small" variant="outlined" startIcon={<TuneOutlined />} onClick={() => act('change', chosen)} sx={bulk}>Change</Button><Button size="small" variant="outlined" startIcon={<DeleteOutline />} onClick={() => act('delete', chosen)} sx={bulk}>Delete</Button><Button size="small" onClick={() => setPicked(new Map())} sx={{ color: '#fff' }}>Clear</Button></Stack>}
    {list.loading && !list.data && <Loading />}
    {list.data && !rows.length && !list.loading && (narrowed ? <Empty icon={Search} color={MUTED} title="No walk-in leads match" text="Try another figure, search or filter." /> : <Empty icon={DirectionsWalk} color={COLOR} title="No walk-in leads yet" text="Visitors appear here when they submit the campus visit form, or when you add them." action={add} />)}
    {rows.length > 0 && <Box sx={{ opacity: list.loading ? 0.6 : 1, transition: 'opacity .15s' }}>
      <Stack direction="row" alignItems="center" sx={{ mb: 1 }}><FormControlLabel control={<Checkbox size="small" checked={onPage} onChange={checkPage} />} label="Select this page" /><Box sx={{ flex: 1 }} /><Typography variant="body2" color="text.secondary">{plural(total, 'lead')}</Typography></Stack>
      {layout === 'cards' ? <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 310px), 1fr))', gap: 2 }}>{rows.map(l => <LeadCard key={l._id} lead={l} today={today} checked={picked.has(l._id)} onCheck={check} onOpen={onOpenLead} act={act} />)}</Box> : <LeadTable rows={rows} today={today} picked={picked} onCheck={check} onOpen={onOpenLead} act={act} />}
      {pages > 1 && <Stack alignItems="center" sx={{ mt: 2.5 }}><Pagination count={pages} page={Math.min(page, pages)} onChange={(_, v) => setPage(v)} color="primary" /></Stack>}</Box>}
    {popup?.kind === 'add' && <AddPopup options={options} onClose={close} onSaved={done} />}
    {popup?.kind === 'upload' && <UploadPopup onClose={close} onDone={done} />}
    {popup?.kind === 'assign' && <AssignPopup leads={popup.leads} onClose={close} onDone={done} />}
    {popup?.kind === 'change' && <ChangePopup leads={popup.leads} options={options} onClose={close} onDone={done} />}
    {popup?.kind === 'contact' && <ContactPopup lead={popup.leads[0]} options={options} today={today} onClose={close} onDone={done} />}
    {popup?.kind === 'email' && <LeadEmailPopup leadId={String(popup.leads[0]._id)} onClose={close} onSent={done} />}
    {popup?.kind === 'token' && <TokenPopup lead={popup.leads[0]} onClose={close} onIssued={refresh} />}
    {popup?.kind === 'delete' && <DeletePopup leads={popup.leads} onClose={close} onDone={done} />}
    <Toast text={toast} clear={() => setToast('')} />
  </Stack>;
}
