// Lead 360 view for CRM 2 admins: profile, login, journey, programs and applications, activity and documents.
// Used as a popup in CRM 2 Admin Dashboard 2 and as a full page at /crm2-lead-view?id=...
// Edit lead opens the new editor (/crm2-lead-edit-2); payments come from the lead admin API.
// Data: GET /api/v2/crm2-admin/dashboard2/lead/:id; password revealed on demand via POST .../credentials.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Alert, Avatar, Box, Button, Chip, CircularProgress, Dialog, DialogContent, Divider, IconButton, Stack, Tab, Tabs, Tooltip, Typography
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import {
  Close, ContentCopy, Edit, Email, EventNote, Key, OpenInFull, Phone, School, Visibility, VisibilityOff, WhatsApp, Person, Timeline
} from '@mui/icons-material';
import ep1 from '../api/ep1';
import global1 from './global1';
import MenuPageShell from './MenuPageShell';
import { FeeAdjustPanel, FeePaymentsPanel, LeadEditor, PaymentsPanel } from './Crm2LeadEdit2';
import { LeadDocumentApprovals } from './Crm2DocApprovalInbox';
import { LeadEmailPopup, LeadEmails } from './Crm2LeadEmail';
import { Toast } from './Crm2CampusVisitScreens';

const root = '/api/v2/crm2-admin/dashboard2';
// mode 'my' = counselor view (CRM 2 Counselor Dashboard 2): the server only returns leads assigned to the signed-in user.
const scope = (mode = '') => ({ colid: global1.colid, token: global1.token, user: global1.user || global1.email, ...(mode === 'my' ? { leadmode: 'my' } : {}) });
const text = v => String(v ?? '').trim();
const date = v => (v ? new Date(v).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '');
const dateTime = v => (v ? new Date(v).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '');
const initials = name => text(name).split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase()).join('') || '?';
const isPaid = a => /^(paid|success|successful)$/i.test(text(a.paymentstatus)) || (!/^(failed|failure|pending|initiated|cancelled|not required)$/i.test(text(a.paymentstatus)) && Number(a.paidamount) > 0);
const isSubmitted = a => /^(applied|submitted|admitted|approved|accepted|enrolled)$/i.test(text(a.applicationstatus)) || isPaid(a) || /^enrolled$/i.test(text(a.enrollmentstatus));
const copy = value => navigator.clipboard?.writeText(String(value || '')).catch(() => {});

export function journeyOf(lead, applications) {
  return [
    ['Lead created', true, lead.dateadded || lead.createdAt],
    ['Application started', applications.length > 0],
    ['Submitted', applications.some(isSubmitted)],
    ['Paid', applications.some(isPaid)],
    ['Enrolled', applications.some(a => /^enrolled$/i.test(text(a.enrollmentstatus)))],
    ['Admitted', lead.admitted === 'Yes']
  ].map(([label, done, when]) => ({ label, done, when }));
}

function Field({ label, value }) {
  if (!text(value)) return null;
  return <Box sx={{ minWidth: 0 }}><Typography variant="caption" color="text.secondary">{label}</Typography><Typography sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{value}</Typography></Box>;
}
function Section({ icon: Icon, title, children, color = '#2563eb' }) {
  return (
    <Box sx={{ p: 2, borderRadius: '14px', border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper' }}>
      <Stack direction="row" alignItems="center" gap={1} sx={{ mb: 1.5 }}><Icon sx={{ color, fontSize: 20 }} /><Typography fontWeight={800}>{title}</Typography></Stack>
      {children}
    </Box>
  );
}
const FieldGrid = ({ children }) => <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(3, 1fr)' }, gap: 1.75 }}>{children}</Box>;

// Login card: username always shown; password masked until revealed (fetched on demand, never cached in the list).
export function LoginCard({ lead, mode = '' }) {
  const [shown, setShown] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const reveal = async () => {
    if (shown) { setShown(null); return; }
    setBusy(true); setError('');
    try { const r = await ep1.post(`${root}/lead/${lead._id}/credentials`, scope(mode)); setShown(r.data); }
    catch (e) { setError(e?.response?.data?.message || 'Unable to show the password'); }
    finally { setBusy(false); }
  };
  return (
    <Section icon={Key} title="Lead portal login" color="#7c3aed">
      <Stack spacing={1.25}>
        <Stack direction="row" alignItems="center" gap={1}>
          <Box sx={{ flex: 1, minWidth: 0 }}><Typography variant="caption" color="text.secondary">Username</Typography><Typography fontWeight={700} sx={{ overflowWrap: 'anywhere' }}>{lead.username || '—'}</Typography></Box>
          {lead.username && <Tooltip title="Copy username"><IconButton size="small" onClick={() => copy(lead.username)}><ContentCopy fontSize="small" /></IconButton></Tooltip>}
        </Stack>
        <Stack direction="row" alignItems="center" gap={1}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="caption" color="text.secondary">Password</Typography>
            {lead.password === 'Set'
              ? <Typography fontWeight={700} sx={{ fontFamily: shown ? 'monospace' : undefined, letterSpacing: shown ? 0.5 : 3 }}>{shown ? shown.password : '••••••••'}</Typography>
              : <Typography fontWeight={600} color="text.secondary">{lead.password === 'Encrypted' ? 'Encrypted – cannot be shown' : 'Not set'}</Typography>}
          </Box>
          {lead.password === 'Set' && <>
            <Tooltip title={shown ? 'Hide password' : 'Show password'}><span><IconButton size="small" onClick={reveal} disabled={busy} aria-label={shown ? 'Hide password' : 'Show password'}>{busy ? <CircularProgress size={16} /> : shown ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}</IconButton></span></Tooltip>
            {shown && <Tooltip title="Copy password"><IconButton size="small" onClick={() => copy(shown.password)}><ContentCopy fontSize="small" /></IconButton></Tooltip>}
          </>}
        </Stack>
        {error && <Alert severity="error" sx={{ py: 0 }}>{error}</Alert>}
      </Stack>
    </Section>
  );
}

export function LeadView({ leadId, onEdit, onClose, onFullScreen, revision = 0, mode = '' }) {
  const [state, setState] = useState({ loading: true }), [tab, setTab] = useState(0), [writing, setWriting] = useState(false), [mailed, setMailed] = useState(0), [sentNote, setSentNote] = useState('');
  useEffect(() => {
    const c = new AbortController();
    setState(s => ({ ...s, loading: true, error: '' }));
    ep1.get(`${root}/lead/${encodeURIComponent(leadId)}`, { params: scope(mode), signal: c.signal })
      .then(r => setState({ data: r.data }))
      .catch(e => { if (!c.signal.aborted) setState({ error: e?.response?.data?.message || 'Unable to load this lead' }); });
    return () => c.abort();
  }, [leadId, revision, mode]);
  const d = state.data, lead = d?.lead;
  const journey = useMemo(() => (lead ? journeyOf(lead, d.applications) : []), [lead, d]);
  const activity = useMemo(() => {
    if (!d) return [];
    const items = [
      ...(lead.interactions || []).map(i => ({ kind: 'Interaction', when: i.interactiondate || i.createdAt, title: `${i.interactiontype || ''} ${i.mode || ''}`.trim() || 'Interaction', body: i.details, meta: [i.pipeline, i.reachable === 'No' ? 'Not reachable' : '', i.rating, i.createdby].filter(Boolean).join(' · ') })),
      ...d.tasks.map(t => ({ kind: 'Task', when: t.duedate, title: t.task, meta: `${t.status} · due ${date(t.duedate)}` })),
      ...d.notes.map(n => ({ kind: 'Note', when: n.createdAt, title: 'Note', body: n.note, meta: n.createdby }))
    ];
    return items.sort((a, b) => new Date(b.when || 0) - new Date(a.when || 0));
  }, [d, lead]);

  if (state.loading && !d) return <Stack alignItems="center" sx={{ py: 10 }}><CircularProgress /></Stack>;
  if (state.error) return <Alert severity="error" sx={{ m: 2 }} action={onClose && <Button onClick={onClose}>Close</Button>}>{state.error}</Alert>;
  const color = lead.admitted === 'Yes' ? '#db2777' : '#2563eb', phone = text(lead.phone).replace(/[^\d+]/g, '');
  const programs = (lead.programsinterested || []);
  return (
    <Box>
      <Box sx={{ px: { xs: 2, md: 3 }, pt: 3, pb: 2, background: `linear-gradient(135deg, ${alpha(color, 0.14)}, ${alpha('#7c3aed', 0.06)} 60%, transparent)` }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} gap={2} alignItems={{ sm: 'center' }}>
          <Avatar src={lead.photo || undefined} sx={{ width: 64, height: 64, bgcolor: color, fontSize: 24, fontWeight: 800 }}>{initials(lead.name)}</Avatar>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={{ fontSize: '24px !important', fontWeight: 800, lineHeight: 1.2 }}>{lead.name || 'Unnamed lead'}</Typography>
            <Stack direction="row" gap={1} flexWrap="wrap" sx={{ mt: 1 }}>
              {lead.pipeline && <Chip size="small" label={lead.pipeline} sx={{ bgcolor: alpha('#2563eb', 0.1), color: '#1d4ed8', fontWeight: 700 }} />}
              {lead.stage && <Chip size="small" label={`Stage: ${lead.stage}`} variant="outlined" />}
              <Chip size="small" label={lead.admitted === 'Yes' ? 'Admitted' : 'Not admitted'} sx={{ bgcolor: alpha(lead.admitted === 'Yes' ? '#db2777' : '#64748b', 0.12), color: lead.admitted === 'Yes' ? '#be185d' : '#475569', fontWeight: 700 }} />
              {lead.active === 'No' && <Chip size="small" color="warning" label="Inactive" />}
              {lead.leadrating && <Chip size="small" variant="outlined" label={`Rating: ${lead.leadrating}`} />}
            </Stack>
          </Box>
          <Stack direction="row" gap={1} alignItems="center">
            {lead.email && <Tooltip title={`Email ${lead.email}`}><IconButton aria-label="Write email" onClick={() => setWriting(true)} sx={{ bgcolor: 'background.paper' }}><Email /></IconButton></Tooltip>}
            {phone && <Tooltip title={`Call ${lead.phone}`}><IconButton component="a" href={`tel:${phone}`} sx={{ bgcolor: 'background.paper' }}><Phone /></IconButton></Tooltip>}
            {phone && <Tooltip title="WhatsApp"><IconButton component="a" href={`https://wa.me/${phone.replace(/^\+/, '')}`} target="_blank" rel="noopener noreferrer" sx={{ bgcolor: 'background.paper' }}><WhatsApp /></IconButton></Tooltip>}
            {onEdit && <Button variant="contained" startIcon={<Edit />} onClick={() => onEdit(lead)} sx={{ borderRadius: '10px' }}>Edit lead</Button>}
            {onFullScreen && <Tooltip title="Open full screen"><IconButton onClick={() => onFullScreen(lead)}><OpenInFull /></IconButton></Tooltip>}
            {onClose && <IconButton onClick={onClose} aria-label="Close"><Close /></IconButton>}
          </Stack>
        </Stack>
        {/* Journey */}
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(3, 1fr)', md: 'repeat(6, 1fr)' }, gap: 1, mt: 2.5 }} aria-label="Lead journey">
          {journey.map((s, i) => (
            <Box key={s.label} sx={{ textAlign: 'center' }}>
              <Box sx={{ height: 6, borderRadius: 3, bgcolor: s.done ? (i === 5 ? '#db2777' : '#059669') : alpha('#64748b', 0.18) }} />
              <Typography variant="caption" sx={{ fontWeight: s.done ? 800 : 500, color: s.done ? 'text.primary' : 'text.secondary', display: 'block', mt: 0.5 }}>{s.done ? '✓ ' : ''}{s.label}</Typography>
            </Box>
          ))}
        </Box>
      </Box>
      <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" sx={{ px: 2, borderBottom: 1, borderColor: 'divider' }}>
        <Tab label="Overview" /><Tab label={`Programs & applications (${d.applications.length})`} /><Tab label={`Activity (${activity.length})`} /><Tab label={`Documents (${(lead.documents || []).length})`} /><Tab label="Payments" /><Tab label="Fees" /><Tab label="Emails" />
      </Tabs>
      <Box sx={{ p: { xs: 2, md: 3 }, bgcolor: alpha('#f1f5f9', 0.6) }}>
        {tab === 0 && (
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '2fr 1fr' }, gap: 2 }}>
            <Stack spacing={2}>
              <Section icon={Person} title="Contact and profile">
                <FieldGrid>
                  <Field label="Email" value={lead.email} /><Field label="Phone" value={lead.phone} /><Field label="Gender" value={lead.gender} />
                  <Field label="Date of birth" value={date(lead.dob)} /><Field label="Category" value={lead.category} /><Field label="Nationality" value={lead.nationality} />
                  <Field label="City" value={lead.city} /><Field label="State" value={lead.state} /><Field label="Country" value={lead.country} />
                  <Field label="Father" value={lead.fathername} /><Field label="Mother" value={lead.mothername} /><Field label="Guardian phone" value={lead.guardianmobile} />
                </FieldGrid>
              </Section>
              <Section icon={Timeline} title="CRM details" color="#0891b2">
                <FieldGrid>
                  <Field label="Counselor" value={lead.counsellorname || lead.counselloremail} /><Field label="Telecaller" value={lead.telecallername} /><Field label="Source" value={lead.source} />
                  <Field label="UTM source" value={lead.utmsource} /><Field label="Publisher" value={lead.publisher} /><Field label="Agent" value={lead.agentname} />
                  <Field label="Lead group" value={lead.leadgroup} /><Field label="Type" value={lead.type} /><Field label="Admission office" value={lead.admissionoffice} />
                  <Field label="Next follow-up" value={date(lead.followupdate)} /><Field label="Academic year" value={lead.academicyear} /><Field label="Date added" value={date(lead.dateadded || lead.createdAt)} />
                </FieldGrid>
              </Section>
              {(lead['12thmarks'] || lead['10thmarks'] || lead['12thinstitution'] || lead['10thinstitution']) && (
                <Section icon={School} title="Education" color="#d97706">
                  <FieldGrid>
                    <Field label="12th institution" value={lead['12thinstitution']} /><Field label="12th board" value={lead['12thboard']} /><Field label="12th marks" value={lead['12thmarks']} />
                    <Field label="10th institution" value={lead['10thinstitution']} /><Field label="10th board" value={lead['10thboard']} /><Field label="10th marks" value={lead['10thmarks']} />
                  </FieldGrid>
                </Section>
              )}
            </Stack>
            <Stack spacing={2}>
              <LoginCard lead={lead} mode={mode} />
              <Section icon={School} title="Programs interested" color="#059669">
                {programs.length ? <Stack spacing={1}>{[...programs].sort((a, b) => (a.priority || 99) - (b.priority || 99)).map((p, i) => (
                  <Stack key={i} direction="row" alignItems="center" gap={1}>
                    <Avatar sx={{ width: 26, height: 26, fontSize: 12, bgcolor: alpha('#059669', 0.15), color: '#047857', fontWeight: 800 }}>{p.priority || i + 1}</Avatar>
                    <Box sx={{ minWidth: 0 }}><Typography fontWeight={700} sx={{ lineHeight: 1.2 }}>{p.program}</Typography><Typography variant="caption" color="text.secondary">{p.programcode} · {p.academicyear}</Typography></Box>
                  </Stack>
                ))}</Stack> : <Typography color="text.secondary">No programs recorded.</Typography>}
              </Section>
            </Stack>
          </Box>
        )}
        {tab === 1 && (
          <Stack spacing={2}>
            <Section icon={School} title="Program assignments" color="#059669">
              {d.assignments.length ? <Stack divider={<Divider flexItem />} spacing={1}>{d.assignments.map(a => (
                <Stack key={a._id} direction="row" justifyContent="space-between" alignItems="center" gap={1}>
                  <Box><Typography fontWeight={700}>{a.program} ({a.programcode})</Typography><Typography variant="caption" color="text.secondary">{a.academicyear}{a.counsellorname ? ` · ${a.counsellorname}` : ''}</Typography></Box>
                  <Stack direction="row" gap={0.75}>{a.active === 'No' && <Chip size="small" label="Inactive" />}<Chip size="small" label={a.admitted === 'Yes' ? 'Admitted' : 'Not admitted'} color={a.admitted === 'Yes' ? 'success' : 'default'} /></Stack>
                </Stack>
              ))}</Stack> : <Typography color="text.secondary">No program assigned yet.</Typography>}
            </Section>
            <Section icon={EventNote} title="Applications" color="#7c3aed">
              {d.applications.length ? <Stack divider={<Divider flexItem />} spacing={1}>{d.applications.map(a => (
                <Stack key={a._id} direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" gap={1}>
                  <Box><Typography fontWeight={700}>{a.programapplied || a.programcode || 'Application'}</Typography>
                    <Typography variant="caption" color="text.secondary">{[a.applicationnumber || a.applicationid, a.academicyear, date(a.createdAt)].filter(Boolean).join(' · ')}</Typography></Box>
                  <Stack direction="row" gap={0.75} flexWrap="wrap">
                    <Chip size="small" label={a.applicationstatus || 'Started'} variant="outlined" />
                    <Chip size="small" label={isPaid(a) ? `Paid${a.paidamount ? ` ₹${Number(a.paidamount).toLocaleString('en-IN')}` : ''}` : a.paymentstatus || 'Not paid'} color={isPaid(a) ? 'success' : 'default'} />
                    {/^enrolled$/i.test(text(a.enrollmentstatus)) && <Chip size="small" color="secondary" label="Enrolled" />}
                  </Stack>
                </Stack>
              ))}</Stack> : <Typography color="text.secondary">No applications yet.</Typography>}
            </Section>
          </Stack>
        )}
        {tab === 2 && (
          activity.length ? <Stack spacing={1.25}>{activity.map((a, i) => (
            <Stack key={i} direction="row" gap={1.5}>
              <Avatar sx={{ width: 34, height: 34, bgcolor: alpha(a.kind === 'Task' ? '#d97706' : a.kind === 'Note' ? '#0891b2' : '#7c3aed', 0.14), color: a.kind === 'Task' ? '#b45309' : a.kind === 'Note' ? '#0e7490' : '#6d28d9', fontSize: 12, fontWeight: 800 }}>{a.kind[0]}</Avatar>
              <Box sx={{ flex: 1, p: 1.5, borderRadius: '12px', bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider' }}>
                <Stack direction="row" justifyContent="space-between" gap={1}><Typography fontWeight={700}>{a.title}</Typography><Typography variant="caption" color="text.secondary">{dateTime(a.when)}</Typography></Stack>
                {a.body && <Typography sx={{ mt: 0.5, whiteSpace: 'pre-wrap' }}>{a.body}</Typography>}
                {a.meta && <Typography variant="caption" color="text.secondary">{a.meta}</Typography>}
              </Box>
            </Stack>
          ))}</Stack> : <Typography color="text.secondary">No interactions, tasks or notes yet.</Typography>
        )}
        {tab === 4 && <PaymentsPanel lead={lead} full />}
        {tab === 5 && <Stack spacing={2.5}><FeeAdjustPanel lead={lead} /><FeePaymentsPanel lead={lead} /></Stack>}
        {tab === 3 && <LeadDocumentApprovals lead={lead} />}
        {tab === 6 && <LeadEmails leadId={String(lead._id)} email={lead.email} revision={mailed} onWrite={() => setWriting(true)} />}
      </Box>
      {writing && <LeadEmailPopup leadId={String(lead._id)} onClose={() => setWriting(false)} onSent={m => { setWriting(false); setMailed(x => x + 1); setSentNote(m); }} />}
      <Toast text={sentNote} clear={() => setSentNote('')} />
    </Box>
  );
}

// Popup with the lead view; Edit lead opens the new lead editor (Crm2LeadEdit2) inside, then returns to the view refreshed.
export function LeadViewDialog({ leadId, onClose, onChanged, mode = '', year = '' }) {
  const [editing, setEditing] = useState(null), [revision, setRevision] = useState(0);
  const closeEditor = () => { setEditing(null); setRevision(v => v + 1); onChanged?.(); };
  const full = useCallback(lead => window.open(`/crm2-lead-view?id=${encodeURIComponent(lead._id)}${mode === 'my' ? '&mode=my' : ''}`, '_blank', 'noopener'), [mode]);
  return (
    <Dialog open={!!leadId} onClose={onClose} fullWidth maxWidth="lg" PaperProps={{ sx: { borderRadius: '18px', overflow: 'hidden' } }}>
      <DialogContent sx={{ p: 0 }}>{leadId && <LeadView leadId={leadId} mode={mode} revision={revision} onClose={onClose} onEdit={setEditing} onFullScreen={full} />}</DialogContent>
      <Dialog open={!!editing} onClose={closeEditor} fullWidth maxWidth="xl" PaperProps={{ sx: { borderRadius: '18px', overflow: 'hidden' } }}>
        <DialogContent sx={{ p: 0 }}>{editing && <LeadEditor leadId={String(editing._id)} mode={mode} year={year} embedded onClose={closeEditor} onSaved={() => onChanged?.()} />}</DialogContent>
      </Dialog>
    </Dialog>
  );
}

export default function Crm2LeadViewPage() {
  const [params] = useSearchParams(), id = params.get('id') || '', mode = params.get('mode') === 'my' ? 'my' : '';
  return (
    <MenuPageShell title="Lead details">
      <Box sx={{ p: { xs: 1.5, md: 3 } }}>
        <Box sx={{ borderRadius: '18px', overflow: 'hidden', border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', maxWidth: 1200, mx: 'auto' }}>
          {id ? <LeadView leadId={id} mode={mode} onEdit={() => window.location.assign(`/crm2-lead-edit-2?id=${encodeURIComponent(id)}${mode ? '&mode=my' : ''}`)} /> : <Alert severity="info" sx={{ m: 2 }}>Open a lead from CRM 2 Admin Dashboard 2 or its quick search.</Alert>}
        </Box>
      </Box>
    </MenuPageShell>
  );
}
