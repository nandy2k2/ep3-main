// CRM 2 Admin Dashboard 2: lead funnel -> stage -> programwise / counselorwise / sourcewise / publisherwise boxes -> detail popup.
// Everything is shown as counts and percentages. Data: GET /api/v2/crm2-admin/dashboard2 (colid scoped, staff login).
import React, { createContext, memo, useCallback, useContext, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Alert, Autocomplete, Avatar, Box, Breadcrumbs, Button, Card, CardActionArea, Chip, Dialog, DialogContent, IconButton, InputAdornment,
  LinearProgress, Link, MenuItem, Stack, Tab, Tabs, TextField, Tooltip, Typography
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import {
  Add, ArrowForward, Campaign, Close, Download, Visibility, VisibilityOff, EmojiEvents, FilterAlt, HowToReg, Paid, Public, Refresh, School, Search, SupportAgent, TaskAlt, Description
} from '@mui/icons-material';
import { DataGrid, GridToolbar } from '@mui/x-data-grid';
import * as XLSX from 'xlsx';
import ep1 from '../api/ep1';
import global1 from './global1';
import MenuPageShell from './MenuPageShell';
import { LeadViewDialog } from './Crm2LeadView';
import { LeadEditor } from './Crm2LeadEdit2';
import { DocApprovalCard, DocApprovalFlow } from './Crm2LeadDocApproval';
import { FormSetupCard, FormSetupFlow } from './Crm2FormSetup';
import { MyDocsCard, MyDocsFlow } from './Crm2CounselorDocs';
import { MyCounterCard, MyCounterFlow } from './Crm2MyCounter';
import { SettingsCard, SettingsFlow } from './Crm2Settings';
import { EnrollmentCard, EnrollmentFlow } from './Crm2Enrollment';
import { CampaignFlow, NotStartedFlow, OutreachCards } from './Crm2Outreach';
import { WalkinCard, WalkinFlow } from './Crm2WalkinLeads';
import { AiAgentsCard, AiAgentsFlow } from './Crm2AiAgents';

const root = '/api/v2/crm2-admin';
// mode 'my' = CRM 2 Counselor Dashboard 2: every call adds leadmode=my and the server returns only the counselor's own leads.
const scope = (mode = '') => ({ colid: global1.colid, token: global1.token, user: global1.user || global1.email, ...(mode === 'my' ? { leadmode: 'my' } : {}) });
const ModeContext = createContext('');
const msg = (e, fallback) => e?.response?.data?.message || e?.message || fallback;

export const STAGE_STYLE = {
  leads: { color: '#2563eb', icon: FilterAlt }, started: { color: '#0891b2', icon: Description }, submitted: { color: '#7c3aed', icon: TaskAlt },
  paid: { color: '#d97706', icon: Paid }, enrolled: { color: '#059669', icon: HowToReg }, admitted: { color: '#db2777', icon: EmojiEvents }
};
export const DIMENSIONS = [
  { key: 'program', label: 'Programwise', icon: School, color: '#2563eb', of: 'programs' },
  { key: 'counselor', label: 'Counselorwise', icon: SupportAgent, color: '#7c3aed', of: 'counselors' },
  { key: 'source', label: 'Sourcewise', icon: Campaign, color: '#0891b2', of: 'sources' },
  { key: 'publisher', label: 'Publisherwise', icon: Public, color: '#d97706', of: 'publishers' }
];
const FLOW = ['leads', 'started', 'submitted', 'paid', 'enrolled'];

export const pct = (n, d) => (d ? Math.round((n / d) * 1000) / 10 : 0);
export function funnelNote(funnel, i) {
  const s = funnel[i];
  if (s.key === 'leads') return 'Every lead for the academic year';
  if (s.key === 'admitted') return 'Leads marked admitted in CRM';
  const prev = funnel[i - 1];
  return `${pct(s.value, prev.value)}% of ${prev.label.toLowerCase()}`;
}
const fmt = n => Number(n || 0).toLocaleString('en-IN');

// Stage membership; with a program code the lead's application for that program decides it.
export function inStage(lead, stage, code) {
  if (!code) return !!lead.stages[stage];
  if (stage === 'leads') return lead.codes.includes(code);
  if (stage === 'admitted') return lead.admittedcodes.includes(code);
  if (stage === 'started') return !!lead.apps[code];
  return !!lead.apps[code]?.[stage];
}
// Total / pending (application started, not paid) / converted (paid) / admitted, plus every stage.
export function metrics(leads, code) {
  const m = { total: 0, pending: 0, converted: 0, admitted: 0, started: 0, submitted: 0, paid: 0, enrolled: 0, leads: 0 };
  for (const l of leads) {
    if (code && !l.codes.includes(code)) continue;
    m.total++; m.leads++;
    for (const s of ['started', 'submitted', 'paid', 'enrolled', 'admitted']) if (inStage(l, s, code)) m[s]++;
    if (inStage(l, 'started', code) && !inStage(l, 'paid', code)) m.pending++;
  }
  m.converted = m.paid;
  return m;
}
const keyOf = (dim, l) => (dim === 'counselor' ? l.counsellorname || l.counselloremail || 'Not assigned'
  : dim === 'source' ? l.source || 'Not recorded' : dim === 'publisher' ? l.publisher || 'No publisher' : '');

// Boxes for one dimension at one stage: only groups that have leads at that stage.
export function groupsFor(dim, data, stage) {
  if (dim === 'program') {
    return data.programs.map(p => {
      const all = data.leads.filter(l => l.codes.includes(p.programcode));
      const atStage = all.filter(l => inStage(l, stage, p.programcode));
      const m = metrics(all, p.programcode);
      return { key: p.programcode, label: p.program, sub: p.programcode, capacity: p.capacity, atStage: atStage.length, leads: atStage, all, m };
    }).filter(g => g.atStage > 0);
  }
  const map = new Map();
  for (const l of data.leads) { const k = keyOf(dim, l); if (!map.has(k)) map.set(k, []); map.get(k).push(l); }
  return [...map.entries()].map(([k, all]) => {
    const atStage = all.filter(l => inStage(l, stage));
    return { key: k, label: k, sub: dim === 'counselor' ? all[0]?.counselloremail || '' : '', atStage: atStage.length, leads: atStage, all, m: metrics(all) };
  }).filter(g => g.atStage > 0);
}

/* ---------- visual pieces ---------- */
const cardSx = accent => ({
  height: '100%', borderRadius: '16px', border: '1px solid', borderColor: 'divider', boxShadow: '0 1px 2px rgba(16,24,40,.06)', position: 'relative', overflow: 'hidden',
  transition: 'transform .18s ease, box-shadow .18s ease, border-color .18s ease',
  '&:before': { content: '""', position: 'absolute', inset: '0 0 auto 0', height: 4, background: `linear-gradient(90deg, ${accent}, ${alpha(accent, 0.35)})` },
  '&:hover': { transform: 'translateY(-3px)', boxShadow: `0 12px 28px ${alpha(accent, 0.18)}`, borderColor: alpha(accent, 0.45) }
});
const GridBox = ({ children, min = 290 }) => <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: `repeat(auto-fill, minmax(${min}px, 1fr))` }, gap: 2.5 }}>{children}</Box>;
const Badge = ({ icon: Icon, color, size = 42 }) => <Avatar variant="rounded" sx={{ width: size, height: size, borderRadius: '12px', bgcolor: alpha(color, 0.12), color }}><Icon /></Avatar>;
const Open = ({ color, children = 'Open' }) => <Stack direction="row" alignItems="center" gap={0.5} sx={{ color, fontWeight: 600, fontSize: 14, mt: 'auto', pt: 1.5 }}>{children}<ArrowForward sx={{ fontSize: 18 }} /></Stack>;
const Bar = ({ value, color, height = 8 }) => <Box sx={{ height, borderRadius: height, bgcolor: alpha(color, 0.12), overflow: 'hidden' }}><Box sx={{ width: `${Math.min(100, value)}%`, height: '100%', borderRadius: height, bgcolor: color, transition: 'width .4s ease' }} /></Box>;
function Ring({ value, color, size = 64, label }) {
  const r = (size - 8) / 2, c = 2 * Math.PI * r, v = Math.min(100, Math.max(0, value));
  return (
    <Box sx={{ position: 'relative', width: size, height: size, flex: 'none' }}>
      <svg width={size} height={size}><circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={alpha(color, 0.14)} strokeWidth="7" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth="7" strokeLinecap="round" strokeDasharray={`${(v / 100) * c} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} /></svg>
      <Box sx={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', textAlign: 'center' }}>
        <Typography sx={{ fontWeight: 800, fontSize: '14px !important', lineHeight: 1 }}>{value}%</Typography>
        {label && <Typography sx={{ fontSize: '9px !important', color: 'text.secondary', mt: -1.5 }}>{label}</Typography>}
      </Box>
    </Box>
  );
}
const Tile = ({ label, value, sub, color }) => (
  <Box sx={{ p: 1.25, borderRadius: '12px', bgcolor: alpha(color, 0.07), border: `1px solid ${alpha(color, 0.16)}`, minWidth: 0 }}>
    <Typography sx={{ fontSize: '20px !important', fontWeight: 800, color, lineHeight: 1.15 }}>{value}</Typography>
    <Typography variant="caption" sx={{ fontWeight: 600, display: 'block' }}>{label}</Typography>
    {sub !== undefined && <Typography variant="caption" color="text.secondary">{sub}</Typography>}
  </Box>
);
const SectionTitle = ({ title, subtitle, children }) => (
  <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'flex-end' }} gap={1.5}>
    <Box><Typography sx={{ fontSize: '20px !important', fontWeight: 800 }}>{title}</Typography>{subtitle && <Typography color="text.secondary">{subtitle}</Typography>}</Box>
    {children}
  </Stack>
);
const Empty = ({ title, text }) => (
  <Box sx={{ py: 7, textAlign: 'center', border: '1px dashed', borderColor: 'divider', borderRadius: '16px' }}>
    <Typography fontWeight={800}>{title}</Typography><Typography color="text.secondary" sx={{ maxWidth: 560, mx: 'auto', mt: 0.5 }}>{text}</Typography>
  </Box>
);

/* ---------- level 1: funnel ---------- */
const FunnelCard = memo(function FunnelCard({ stage, total, note, onOpen }) {
  const st = STAGE_STYLE[stage.key], share = pct(stage.value, total);
  return (
    <Card elevation={0} sx={cardSx(st.color)}>
      <CardActionArea onClick={() => onOpen(stage.key)} sx={{ p: 2.25, height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }} aria-label={`Open ${stage.label}`}>
        <Stack direction="row" gap={1.5} alignItems="center"><Badge icon={st.icon} color={st.color} /><Typography fontWeight={700} sx={{ flex: 1 }}>{stage.label}</Typography></Stack>
        <Stack direction="row" alignItems="baseline" gap={1} sx={{ mt: 1.5 }}>
          <Typography sx={{ fontSize: '30px !important', fontWeight: 800, lineHeight: 1 }}>{fmt(stage.value)}</Typography>
          <Typography sx={{ fontWeight: 700, color: st.color }}>{share}%</Typography>
          <Typography variant="caption" color="text.secondary">of all leads</Typography>
        </Stack>
        <Box sx={{ mt: 1.25 }}><Bar value={share} color={st.color} /></Box>
        <Typography variant="caption" color="text.secondary" sx={{ mt: 1 }}>{note}</Typography>
        <Open color={st.color}>Programs, counselors, sources, publishers</Open>
      </CardActionArea>
    </Card>
  );
});

function FunnelGraphic({ funnel, total, onOpen }) {
  const flow = funnel.filter(s => FLOW.includes(s.key));
  return (
    <Box sx={{ p: { xs: 2, md: 2.5 }, borderRadius: '16px', border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper' }}>
      <Stack spacing={0.9}>
        {flow.map(s => {
          const w = Math.max(6, pct(s.value, total)), c = STAGE_STYLE[s.key].color;
          return (
            <Stack key={s.key} direction="row" alignItems="center" gap={1.5} component="button" type="button" onClick={() => onOpen(s.key)} aria-label={`Open ${s.label} from funnel`}
              sx={{ border: 0, bgcolor: 'transparent', p: 0.5, mx: -0.5, borderRadius: '10px', cursor: 'pointer', font: 'inherit', color: 'inherit', textAlign: 'left', transition: 'background .15s', '&:hover': { bgcolor: alpha(c, 0.08) }, '&:hover .funnel-bar': { filter: 'brightness(1.08)', boxShadow: `0 6px 16px ${alpha(c, 0.35)}` }, '&:focus-visible': { outline: `2px solid ${c}` } }}>
              <Typography variant="body2" sx={{ width: { xs: 120, sm: 170 }, fontWeight: 600, flex: 'none' }} noWrap>{s.label}</Typography>
              <Box sx={{ flex: 1, display: 'flex', justifyContent: 'center' }}>
                <Box className="funnel-bar" sx={{ width: `${w}%`, height: 26, borderRadius: '8px', background: `linear-gradient(90deg, ${alpha(c, 0.75)}, ${c})`, color: '#fff', display: 'grid', placeItems: 'center', fontSize: 12, fontWeight: 800, transition: 'width .5s ease', minWidth: 44 }}>{fmt(s.value)}</Box>
              </Box>
              <Typography variant="body2" sx={{ width: 54, textAlign: 'right', fontWeight: 700, color: c, flex: 'none' }}>{pct(s.value, total)}%</Typography>
              <ArrowForward sx={{ fontSize: 16, color: c, flex: 'none' }} />
            </Stack>
          );
        })}
      </Stack>
    </Box>
  );
}

/* ---------- level 2: dimension cards ---------- */
const DimensionCard = memo(function DimensionCard({ dim, groups, stageLabel, onOpen }) {
  const top = [...groups].sort((a, b) => b.atStage - a.atStage).slice(0, 3), max = top[0]?.atStage || 1;
  return (
    <Card elevation={0} sx={cardSx(dim.color)}>
      <CardActionArea onClick={() => onOpen(dim.key)} sx={{ p: 2.25, height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }} aria-label={`Open ${dim.label}`}>
        <Stack direction="row" gap={1.5} alignItems="center"><Badge icon={dim.icon} color={dim.color} />
          <Box><Typography fontWeight={800}>{dim.label}</Typography><Typography variant="caption" color="text.secondary">{groups.length} {dim.of} with {stageLabel.toLowerCase()}</Typography></Box></Stack>
        <Stack spacing={1} sx={{ mt: 2 }}>
          {top.length ? top.map(g => (
            <Box key={g.key}><Stack direction="row" justifyContent="space-between"><Typography variant="body2" noWrap sx={{ maxWidth: '75%' }}>{g.label}</Typography><Typography variant="body2" fontWeight={700}>{fmt(g.atStage)}</Typography></Stack>
              <Bar value={(g.atStage / max) * 100} color={dim.color} height={6} /></Box>
          )) : <Typography variant="body2" color="text.secondary">No leads at this stage</Typography>}
        </Stack>
        <Open color={dim.color}>View {dim.of}</Open>
      </CardActionArea>
    </Card>
  );
});

/* ---------- level 3: group boxes ---------- */
const GroupCard = memo(function GroupCard({ group, dim, stage, stageLabel, onOpen }) {
  const { m } = group, color = dim.color, isProgram = dim.key === 'program';
  const fill = isProgram && group.capacity ? pct(m.admitted, group.capacity) : null;
  return (
    <Card elevation={0} sx={cardSx(color)}>
      <CardActionArea onClick={() => onOpen(group.key)} sx={{ p: 2.25, height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }} aria-label={`Open ${group.label}`}>
        <Stack direction="row" gap={1.5} alignItems="flex-start">
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography fontWeight={800} sx={{ lineHeight: 1.25 }}>{group.label}</Typography>
            {group.sub && <Typography variant="caption" color="text.secondary" noWrap component="div">{group.sub}</Typography>}
            <Chip size="small" sx={{ mt: 0.75, bgcolor: alpha(STAGE_STYLE[stage].color, 0.12), color: STAGE_STYLE[stage].color, fontWeight: 700 }} label={`${fmt(group.atStage)} ${stageLabel.toLowerCase()} · ${pct(group.atStage, m.total)}%`} />
          </Box>
          {isProgram
            ? <Tooltip title={group.capacity ? `${m.admitted} of ${group.capacity} seats filled` : 'No seat capacity set'}><Box><Ring value={fill ?? 0} color={fill === null ? '#94a3b8' : fill >= 100 ? '#059669' : color} label={fill === null ? 'no seats' : 'seats'} /></Box></Tooltip>
            : <Ring value={pct(m.admitted, m.total)} color={STAGE_STYLE.admitted.color} label="admitted" />}
        </Stack>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1, mt: 1.75 }}>
          <Tile label="Total leads" value={fmt(m.total)} color="#2563eb" />
          <Tile label="Pending" value={fmt(m.pending)} sub={`${pct(m.pending, m.total)}%`} color="#d97706" />
          <Tile label="Converted" value={fmt(m.converted)} sub={`${pct(m.converted, m.total)}%`} color="#059669" />
          <Tile label="Admitted" value={fmt(m.admitted)} sub={`${pct(m.admitted, m.total)}%`} color={STAGE_STYLE.admitted.color} />
          {isProgram ? <>
            <Tile label="Seat capacity" value={group.capacity === null ? '—' : fmt(group.capacity)} color="#475569" />
            <Tile label="Seats left" value={group.capacity === null ? '—' : fmt(Math.max(0, group.capacity - m.admitted))} color="#475569" />
          </> : <>
            <Tile label="Submitted" value={fmt(m.submitted)} sub={`${pct(m.submitted, m.total)}%`} color={STAGE_STYLE.submitted.color} />
            <Tile label="Enrolled" value={fmt(m.enrolled)} sub={`${pct(m.enrolled, m.total)}%`} color={STAGE_STYLE.enrolled.color} />
          </>}
        </Box>
        <Open color={color}>Details</Open>
      </CardActionArea>
    </Card>
  );
});

// Search and sort live here, so typing re-renders only this section (never the page shell or the funnel).
const SORTS = {
  stage: (a, b) => b.atStage - a.atStage, conversion: (a, b) => pct(b.m.converted, b.m.total) - pct(a.m.converted, a.m.total),
  admitted: (a, b) => b.m.admitted - a.m.admitted, name: (a, b) => a.label.localeCompare(b.label)
};
const GroupsSection = memo(function GroupsSection({ groups, dim, stage, stageLabel, onOpen }) {
  const [q, setQ] = useState(''), [sort, setSort] = useState('stage');
  const dq = useDeferredValue(q);
  const shown = useMemo(() => {
    const term = dq.trim().toLowerCase();
    return groups.filter(g => !term || `${g.label} ${g.sub}`.toLowerCase().includes(term)).sort(SORTS[sort]);
  }, [groups, dq, sort]);
  return <>
    <SectionTitle title={`${stageLabel} · ${dim.label}`} subtitle={`${groups.length} ${dim.of} · click a box for leads, stagewise and ${dim.key === 'program' ? 'counselorwise' : 'programwise'} details`}>
      <Stack direction="row" gap={1.5} sx={{ minWidth: { sm: 420 } }}>
        <TextField size="small" fullWidth placeholder="Search" value={q} onChange={e => setQ(e.target.value)} InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment> }} />
        <TextField size="small" select label="Sort" value={sort} onChange={e => setSort(e.target.value)} sx={{ minWidth: 170 }}>
          <MenuItem value="stage">Most at this stage</MenuItem><MenuItem value="conversion">Best conversion %</MenuItem><MenuItem value="admitted">Most admitted</MenuItem><MenuItem value="name">Name</MenuItem>
        </TextField>
      </Stack>
    </SectionTitle>
    {shown.length ? <GridBox min={320}>{shown.map(g => <GroupCard key={g.key} group={g} dim={dim} stage={stage} stageLabel={stageLabel} onOpen={onOpen} />)}</GridBox>
      : <Empty title="Nothing to show" text={q ? 'No box matches your search.' : `No ${dim.of} have leads at this stage.`} />}
  </>;
});

/* ---------- details popup ---------- */
// Password is masked in the grid and fetched for one lead only when the eye is clicked.
const PasswordCell = memo(function PasswordCell({ lead }) {
  const mode = useContext(ModeContext);
  const [shown, setShown] = useState(null), [busy, setBusy] = useState(false);
  if (lead.password !== 'Set') return <Typography variant="body2" color="text.secondary">{lead.password === 'Encrypted' ? 'Encrypted' : 'Not set'}</Typography>;
  const toggle = async e => {
    e.stopPropagation();
    if (shown !== null) { setShown(null); return; }
    setBusy(true);
    try { const r = await ep1.post(`${root}/dashboard2/lead/${lead._id}/credentials`, scope(mode)); setShown(r.data?.password ?? ''); } catch { setShown(null); } finally { setBusy(false); }
  };
  return (
    <Stack direction="row" alignItems="center" gap={0.5} sx={{ width: '100%' }}>
      <Typography variant="body2" sx={{ flex: 1, fontFamily: shown !== null ? 'monospace' : undefined, letterSpacing: shown !== null ? 0 : 2 }} noWrap>{shown !== null ? shown : '••••••'}</Typography>
      <IconButton size="small" onClick={toggle} disabled={busy} aria-label={shown !== null ? `Hide password for ${lead.name}` : `Show password for ${lead.name}`}>{shown !== null ? <VisibilityOff fontSize="inherit" /> : <Visibility fontSize="inherit" />}</IconButton>
    </Stack>
  );
});
const leadColumns = onOpen => [
  { field: 'open', headerName: '', width: 80, sortable: false, filterable: false, renderCell: ({ row }) => <Button size="small" onClick={() => onOpen(row)}>Open</Button> },
  { field: 'name', headerName: 'Lead', minWidth: 170, flex: 1, renderCell: ({ row }) => <Link component="button" underline="hover" fontWeight={700} onClick={() => onOpen(row)} sx={{ textAlign: 'left' }}>{row.name || 'Unnamed lead'}</Link> },
  { field: 'email', headerName: 'Email', minWidth: 190, flex: 1 }, { field: 'phone', headerName: 'Phone', width: 130 },
  { field: 'username', headerName: 'Username', minWidth: 190, flex: 1 },
  { field: 'password', headerName: 'Password', width: 160, sortable: false, filterable: false, disableExport: true, renderCell: ({ row }) => <PasswordCell lead={row} /> },
  { field: 'programs', headerName: 'Programs', minWidth: 150, flex: 1, valueGetter: ({ row }) => row.codes.join(', ') },
  { field: 'counsellorname', headerName: 'Counselor', width: 150 }, { field: 'source', headerName: 'Source', width: 130 }, { field: 'publisher', headerName: 'Publisher', width: 130 },
  { field: 'pipeline', headerName: 'Pipeline', width: 130 },
  { field: 'status', headerName: 'Furthest stage', width: 160, valueGetter: ({ row }) => [...FLOW].reverse().find(s => row.stages[s]) },
  { field: 'admitted', headerName: 'Admitted', width: 100, valueGetter: ({ row }) => (row.stages.admitted ? 'Yes' : 'No') },
  { field: 'dateadded', headerName: 'Date added', width: 120, valueGetter: ({ row }) => (row.dateadded ? new Date(row.dateadded).toLocaleDateString('en-IN') : '') }
];
const LeadsGrid = memo(function LeadsGrid({ rows, onOpen }) {
  const columns = useMemo(() => leadColumns(onOpen), [onOpen]);
  return <Box sx={{ height: 440 }}><DataGrid rows={rows} columns={columns} getRowId={r => r._id} density="compact" disableRowSelectionOnClick slots={{ toolbar: GridToolbar }} slotProps={{ toolbar: { showQuickFilter: true } }} initialState={{ pagination: { paginationModel: { pageSize: 25 } } }} pageSizeOptions={[25, 50, 100]} sx={{ border: 0 }} /></Box>;
});
function BreakdownTable({ rows, first }) {
  return (
    <Stack spacing={1.25}>
      {rows.map(r => (
        <Box key={r.label} sx={{ p: 1.5, borderRadius: '12px', border: '1px solid', borderColor: 'divider' }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" gap={1}>
            <Typography fontWeight={700}>{r.label}</Typography>
            <Stack direction="row" gap={1} flexWrap="wrap">
              {[[first, r.total, '#2563eb'], ['Pending', r.pending, '#d97706'], ['Converted', r.converted, '#059669'], ['Admitted', r.admitted, STAGE_STYLE.admitted.color]].map(([l, v, c]) => (
                <Chip key={l} size="small" label={`${l} ${fmt(v)}${l === first ? '' : ` · ${pct(v, r.total)}%`}`} sx={{ bgcolor: alpha(c, 0.1), color: c, fontWeight: 700 }} />
              ))}
            </Stack>
          </Stack>
          <Box sx={{ mt: 1 }}><Bar value={pct(r.converted, r.total)} color="#059669" height={6} /></Box>
        </Box>
      ))}
      {!rows.length && <Typography color="text.secondary">Nothing to show.</Typography>}
    </Stack>
  );
}
function GroupDialog({ group, dim, stageLabel, data, onClose, onAdd, onOpen }) {
  const [tab, setTab] = useState(0);
  const code = dim.key === 'program' ? group.key : undefined, m = group.m;
  const stagewise = useMemo(() => data.stages.map(s => ({ ...s, value: group.all.filter(l => inStage(l, s.key, code)).length })), [data.stages, group, code]);
  const breakdown = useMemo(() => {
    if (dim.key === 'program') {
      const map = new Map();
      for (const l of group.all) { const k = l.counsellorname || l.counselloremail || 'Not assigned'; if (!map.has(k)) map.set(k, []); map.get(k).push(l); }
      return [...map.entries()].map(([label, ls]) => ({ label, ...metrics(ls, code) })).sort((a, b) => b.total - a.total);
    }
    return data.programs.map(p => ({ label: `${p.program} (${p.programcode})`, ...metrics(group.all, p.programcode) })).filter(r => r.total).sort((a, b) => b.total - a.total);
  }, [dim.key, group, data.programs, code]);
  const exportAll = () => {
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(group.leads.map(l => ({ name: l.name, email: l.email, phone: l.phone, username: l.username, programs: l.codes.join(', '), counselor: l.counsellorname, source: l.source, publisher: l.publisher, pipeline: l.pipeline, admitted: l.stages.admitted ? 'Yes' : 'No' }))), 'Leads');
    XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(stagewise.map(s => ({ stage: s.label, leads: s.value, percent: pct(s.value, m.total) }))), 'Stagewise');
    XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(breakdown.map(r => ({ [dim.key === 'program' ? 'counselor' : 'program']: r.label, leads: r.total, pending: r.pending, converted: r.converted, admitted: r.admitted, conversionpercent: pct(r.converted, r.total) }))), dim.key === 'program' ? 'Counselorwise' : 'Programwise');
    XLSX.writeFile(book, `${group.label} - ${stageLabel}.xlsx`.replace(/[\\/:*?"<>|]/g, '_'));
  };
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="lg" PaperProps={{ sx: { borderRadius: '18px' } }}>
      <Box sx={{ px: 3, pt: 3, pb: 2, background: `linear-gradient(135deg, ${alpha(dim.color, 0.12)}, transparent 70%)` }}>
        <Stack direction="row" alignItems="flex-start" gap={1.5}>
          <Badge icon={dim.icon} color={dim.color} />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={{ fontSize: '20px !important', fontWeight: 800 }}>{group.label}</Typography>
            <Typography color="text.secondary">{dim.label.replace('wise', '')} · {fmt(group.atStage)} {stageLabel.toLowerCase()} ({pct(group.atStage, m.total)}% of its leads)</Typography>
          </Box>
          <Button variant="contained" startIcon={<Add />} onClick={onAdd} sx={{ borderRadius: '10px' }}>Add lead</Button>
          <Tooltip title="Export to Excel"><IconButton onClick={exportAll}><Download /></IconButton></Tooltip>
          <IconButton onClick={onClose} aria-label="Close"><Close /></IconButton>
        </Stack>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2,1fr)', md: `repeat(${dim.key === 'program' ? 6 : 5}, 1fr)` }, gap: 1, mt: 2 }}>
          <Tile label="Total leads" value={fmt(m.total)} color="#2563eb" />
          <Tile label="Pending applications" value={fmt(m.pending)} sub={`${pct(m.pending, m.total)}%`} color="#d97706" />
          <Tile label="Converted (paid)" value={fmt(m.converted)} sub={`${pct(m.converted, m.total)}%`} color="#059669" />
          <Tile label="Enrolled" value={fmt(m.enrolled)} sub={`${pct(m.enrolled, m.total)}%`} color={STAGE_STYLE.enrolled.color} />
          <Tile label="Admitted" value={fmt(m.admitted)} sub={`${pct(m.admitted, m.total)}%`} color={STAGE_STYLE.admitted.color} />
          {dim.key === 'program' && <Tile label="Seat capacity" value={group.capacity === null ? '—' : fmt(group.capacity)} sub={group.capacity ? `${pct(m.admitted, group.capacity)}% filled` : 'not set'} color="#475569" />}
        </Box>
      </Box>
      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ px: 2, borderBottom: 1, borderColor: 'divider' }}>
        <Tab label={`${stageLabel} (${fmt(group.leads.length)})`} /><Tab label="Stagewise" /><Tab label={dim.key === 'program' ? 'Counselorwise' : 'Programwise'} />
      </Tabs>
      <DialogContent sx={{ minHeight: 300 }}>
        {tab === 0 && <LeadsGrid rows={group.leads} onOpen={onOpen} />}
        {tab === 1 && (
          <Stack spacing={1.5}>
            {stagewise.map(s => (
              <Box key={s.key}>
                <Stack direction="row" justifyContent="space-between"><Typography fontWeight={600}>{s.label}</Typography><Typography fontWeight={700} sx={{ color: STAGE_STYLE[s.key].color }}>{fmt(s.value)} · {pct(s.value, m.total)}%</Typography></Stack>
                <Bar value={pct(s.value, m.total)} color={STAGE_STYLE[s.key].color} />
              </Box>
            ))}
          </Stack>
        )}
        {tab === 2 && <BreakdownTable rows={breakdown} first="Leads" />}
      </DialogContent>
    </Dialog>
  );
}

// Quick search by name, email or phone across all years; picking a lead opens its details. Typing stays local, the request is debounced.
const QuickSearch = memo(function QuickSearch({ onOpen }) {
  const mode = useContext(ModeContext);
  const [input, setInput] = useState(''), [options, setOptions] = useState([]), [loading, setLoading] = useState(false);
  useEffect(() => {
    const q = input.trim();
    if (q.length < 2) { setOptions([]); return undefined; }
    const c = new AbortController(), t = setTimeout(() => {
      setLoading(true);
      ep1.get(`${root}/dashboard2/search`, { params: { ...scope(mode), q }, signal: c.signal })
        .then(r => setOptions(r.data?.data || [])).catch(() => {}).finally(() => { if (!c.signal.aborted) setLoading(false); });
    }, 300);
    return () => { clearTimeout(t); c.abort(); };
  }, [input, mode]);
  return (
    <Autocomplete size="small" sx={{ width: { xs: '100%', sm: 340 } }} options={options} loading={loading} filterOptions={x => x} value={null} inputValue={input}
      onInputChange={(_, v, reason) => { if (reason !== 'reset') setInput(v); }} onChange={(_, v) => { if (v) { onOpen(v); setInput(''); setOptions([]); } }}
      getOptionLabel={o => o.name || o.email || ''} isOptionEqualToValue={(a, b) => a._id === b._id} noOptionsText={input.trim().length < 2 ? 'Type at least 2 letters' : 'No matching lead'}
      renderOption={(props, o) => (
        <li {...props} key={o._id}>
          <Stack direction="row" gap={1.25} alignItems="center" sx={{ minWidth: 0 }}>
            <Avatar sx={{ width: 30, height: 30, fontSize: 13, bgcolor: alpha('#2563eb', 0.12), color: '#1d4ed8', fontWeight: 800 }}>{(o.name || '?')[0].toUpperCase()}</Avatar>
            <Box sx={{ minWidth: 0 }}><Typography fontWeight={700} noWrap>{o.name}</Typography>
              <Typography variant="caption" color="text.secondary" noWrap component="div">{[o.email, o.phone, o.academicyear, o.pipeline].filter(Boolean).join(' · ')}</Typography></Box>
          </Stack>
        </li>
      )}
      renderInput={p => <TextField {...p} placeholder="Quick search: name, email or phone" InputProps={{ ...p.InputProps, startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment>, sx: { borderRadius: '10px' } }} inputProps={{ ...p.inputProps, 'aria-label': 'Quick lead search' }} />} />
  );
});

/* ---------- page ---------- */
export default function Crm2AdminDashboard2({ counselor = false }) {
  const mode = counselor ? 'my' : '';
  const [params, setParams] = useSearchParams();
  const year = params.get('year') || '', stage = params.get('stage') || '', dimKey = params.get('dim') || '', groupKey = params.get('group'), view = params.get('view') || '';
  const special = view === 'docapproval' || (!counselor && ['forms', 'walkins', 'agents', 'settings', 'enrollment', 'campaigns', 'notstarted'].includes(view)) || (counselor && view === 'counter');
  const [years, setYears] = useState([]), [data, setData] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState(''), [revision, setRevision] = useState(0);
  const [adding, setAdding] = useState(false);

  const go = useCallback(next => {
    const p = new URLSearchParams(); const all = { year, ...next };
    for (const k of ['year', 'stage', 'dim', 'group', 'view', 'embedded']) { const v = k === 'embedded' ? params.get('embedded') : all[k]; if (v) p.set(k, v); }
    setParams(p);
  }, [params, setParams, year]);

  useEffect(() => {
    const c = new AbortController();
    ep1.get(`${root}/options`, { params: scope(), signal: c.signal }).then(r => {
      const list = r.data?.years || []; setYears(list);
      if (!year && list.length) setParams(p => { const n = new URLSearchParams(p); n.set('year', list[0]); return n; }, { replace: true });
    }).catch(e => { if (!c.signal.aborted) setError(msg(e, 'Unable to load academic years')); });
    return () => c.abort();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!year) return undefined;
    const c = new AbortController();
    setBusy(true); setError('');
    ep1.get(`${root}/dashboard2`, { params: { ...scope(mode), academicyear: year }, signal: c.signal })
      .then(r => setData(r.data))
      .catch(e => { if (!c.signal.aborted) { setError(msg(e, 'Unable to load the dashboard')); setData(null); } })
      .finally(() => { if (!c.signal.aborted) setBusy(false); });
    return () => c.abort();
  }, [year, revision, mode]);

  const total = data?.funnel?.[0]?.value || 0;
  const stageInfo = data?.stages.find(s => s.key === stage), dim = DIMENSIONS.find(d => d.key === dimKey);
  const byDim = useMemo(() => (data && stageInfo ? Object.fromEntries(DIMENSIONS.map(d => [d.key, groupsFor(d.key, data, stage)])) : null), [data, stageInfo, stage]);
  const group = dim && groupKey !== null ? byDim?.[dim.key].find(g => g.key === groupKey) : null;
  const totals = data ? metrics(data.leads) : null;

  const openStage = useCallback(key => go({ stage: key }), [go]);
  const openDim = useCallback(key => go({ stage, dim: key }), [go, stage]);
  const openGroup = useCallback(key => go({ stage, dim: dimKey, group: key }), [go, stage, dimKey]);
  const [leadView, setLeadView] = useState(null);
  const onOpen = useCallback(lead => setLeadView(String(lead._id)), []);
  const onLeadChanged = useCallback(() => setRevision(v => v + 1), []);
  const onAdd = useCallback(() => setAdding(true), []);
  const closeAdd = () => { setAdding(false); setRevision(v => v + 1); };

  const crumbs = [['Lead funnel', {}], stageInfo && [stageInfo.label, { stage }], stageInfo && dim && [dim.label, { stage, dim: dimKey }]].filter(Boolean);

  return (
    <ModeContext.Provider value={mode}>
    <MenuPageShell title={counselor ? 'CRM 2 Counselor Dashboard 2' : 'CRM 2 Admin Dashboard 2'}>
      <Stack spacing={3} sx={{ p: { xs: 2, md: 3 }, minWidth: 0 }}>
        <Box sx={{ borderRadius: '20px', p: { xs: 2.5, md: 3.5 }, color: '#fff', position: 'relative', overflow: 'hidden', background: counselor ? 'linear-gradient(120deg, #0f766e, #0e7490 55%, #4338ca)' : 'linear-gradient(120deg, #1d4ed8, #4338ca 55%, #9333ea)' }}>
          <Box sx={{ position: 'absolute', right: -60, top: -60, width: 220, height: 220, borderRadius: '50%', bgcolor: 'rgba(255,255,255,.08)' }} />
          <Stack direction={{ xs: 'column', lg: 'row' }} justifyContent="space-between" gap={2} sx={{ position: 'relative' }}>
            <Box>
              <Typography sx={{ opacity: 0.85 }}>Welcome back{global1.name ? `, ${global1.name}` : ''}</Typography>
              <Typography sx={{ fontSize: { xs: '24px !important', md: '30px !important' }, fontWeight: 800, lineHeight: 1.2 }}>{counselor ? 'My leads dashboard' : 'CRM 2 admin dashboard'}</Typography>
              <Typography sx={{ opacity: 0.85, mt: 0.5 }}>{counselor ? 'Your assigned leads — funnel, conversion and admissions by program, source and publisher.' : 'Lead funnel, conversion and admissions — by program, counselor, source and publisher.'}</Typography>
              <Autocomplete sx={{ mt: 2, maxWidth: 260, '& .MuiOutlinedInput-root': { bgcolor: 'rgba(255,255,255,.95)', borderRadius: '12px' } }} size="small" disableClearable options={years} value={year || null} onChange={(_, v) => go({ year: v })}
                renderInput={p => <TextField {...p} placeholder="Academic year" inputProps={{ ...p.inputProps, 'aria-label': 'Academic year' }} />} />
            </Box>
            {totals && (
              <Stack direction="row" gap={1.25} flexWrap="wrap" alignSelf={{ lg: 'center' }}>
                {[['Total leads', totals.total, null], ['Pending', totals.pending, pct(totals.pending, totals.total)], ['Converted', totals.converted, pct(totals.converted, totals.total)], ['Admitted', totals.admitted, pct(totals.admitted, totals.total)]].map(([label, n, p]) => (
                  <Box key={label} sx={{ px: 2, py: 1.25, borderRadius: '14px', bgcolor: 'rgba(255,255,255,.14)', backdropFilter: 'blur(6px)', minWidth: 104 }}>
                    <Typography sx={{ fontSize: '26px !important', fontWeight: 800, lineHeight: 1.1 }}>{fmt(n)}</Typography>
                    <Typography variant="caption" sx={{ opacity: 0.92 }}>{label}{p !== null ? ` · ${p}%` : ''}</Typography>
                  </Box>
                ))}
              </Stack>
            )}
          </Stack>
        </Box>

        {view === 'docapproval' && (counselor ? <MyDocsFlow rootCrumb={['Lead funnel', () => go({})]} onOpenLead={onOpen} /> : <DocApprovalFlow rootCrumb={['Lead funnel', () => go({})]} />)}
        {counselor && view === 'counter' && <MyCounterFlow rootCrumb={['Lead funnel', () => go({})]} />}
        {!counselor && view === 'forms' && <FormSetupFlow rootCrumb={['Lead funnel', () => go({})]} />}
        {!counselor && view === 'walkins' && <WalkinFlow rootCrumb={['Lead funnel', () => go({})]} onOpenLead={onOpen} revision={revision} />}
        {!counselor && view === 'agents' && <AiAgentsFlow rootCrumb={['Lead funnel', () => go({})]} />}
        {!counselor && view === 'settings' && <SettingsFlow rootCrumb={['Lead funnel', () => go({})]} />}
        {!counselor && view === 'enrollment' && <EnrollmentFlow rootCrumb={['Lead funnel', () => go({})]} />}
        {!counselor && view === 'campaigns' && <CampaignFlow rootCrumb={['Lead funnel', () => go({})]} onOpenLead={onOpen} />}
        {!counselor && view === 'notstarted' && <NotStartedFlow rootCrumb={['Lead funnel', () => go({})]} onOpenLead={onOpen} onCampaign={id => setParams(p => { const n = new URLSearchParams(p); n.set('view', 'campaigns'); n.set('section', 'list'); n.set('campaign', id); return n; })} />}
        {!special && <Stack direction="row" alignItems="center" gap={1} flexWrap="wrap">
          <Breadcrumbs sx={{ flex: 1 }}>
            {crumbs.map(([label, next], i) => (i < crumbs.length - 1
              ? <Link key={label} component="button" underline="hover" onClick={() => go(next)} sx={{ fontWeight: 600 }}>{label}</Link>
              : <Typography key={label} fontWeight={700} color="text.primary">{label}</Typography>))}
          </Breadcrumbs>
          <QuickSearch onOpen={onOpen} />
          <Button startIcon={<Add />} variant="outlined" onClick={onAdd} sx={{ borderRadius: '10px' }}>Add lead</Button>
          <Tooltip title="Refresh"><span><IconButton disabled={busy || !year} onClick={() => setRevision(v => v + 1)}><Refresh /></IconButton></span></Tooltip>
        </Stack>}
        {busy && <LinearProgress sx={{ borderRadius: 2 }} />}
        {error && <Alert severity="error" action={<Button onClick={() => setRevision(v => v + 1)}>Retry</Button>}>{error}</Alert>}
        {!special && !year && !busy && !error && years.length === 0 && <Empty title="No academic years yet" text="Academic years come from Program master. Add programs for an academic year first." />}

        {!special && data && !stageInfo && (counselor
          ? <MyDocsCard onOpen={() => go({ view: 'docapproval' })} />
          : <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', xl: '1fr 1fr' }, gap: 2 }}><DocApprovalCard onOpen={() => go({ view: 'docapproval' })} /><FormSetupCard onOpen={() => go({ view: 'forms' })} /></Box>)}
        {/* Walk-in leads and counters do not depend on the academic year, so these cards show even before a year is loaded. */}
        {!special && !counselor && !stageInfo && <OutreachCards revision={revision} onOpen={v => go({ view: v })} />}
        {!special && !counselor && !stageInfo && <WalkinCard revision={revision} onOpen={() => go({ view: 'walkins' })} />}
        {!special && !counselor && !stageInfo && <EnrollmentCard revision={revision} onOpen={() => go({ view: 'enrollment' })} />}
        {!special && !counselor && !stageInfo && <AiAgentsCard revision={revision} onOpen={() => go({ view: 'agents' })} />}
        {!special && !counselor && !stageInfo && <SettingsCard revision={revision} onOpen={() => go({ view: 'settings' })} />}
        {!special && counselor && !stageInfo && <MyCounterCard onOpen={() => go({ view: 'counter' })} />}
        {!special && data && !stageInfo && (total ? <>
          <SectionTitle title="Lead funnel" subtitle={`${data.year} · click a stage to see it programwise, counselorwise, sourcewise or publisherwise`} />
          <FunnelGraphic funnel={data.funnel} total={total} onOpen={openStage} />
          <GridBox min={260}>{data.funnel.map((s, i) => <FunnelCard key={s.key} stage={s} total={total} note={funnelNote(data.funnel, i)} onOpen={openStage} />)}</GridBox>
          {data.unmatchedApplications > 0 && <Alert severity="info">{fmt(data.unmatchedApplications)} application{data.unmatchedApplications === 1 ? '' : 's'} for {data.year} could not be linked to a lead (no CRM lead id and no unique matching email), so they are not in the funnel.</Alert>}
        </> : <Empty title={`No leads for ${data.year}`} text={counselor ? 'Leads assigned to you appear here when their academic year, a program interested in, or a program assignment is for this academic year. Use Add lead, or ask your admin to assign leads to you.' : 'Leads appear here when their academic year, a program interested in, or a program assignment is for this academic year. Use Add lead or import leads in CRM 2.'} />)}

        {!special && data && stageInfo && !dim && <>
          <SectionTitle title={stageInfo.label} subtitle={`${fmt(data.funnel.find(s => s.key === stage)?.value)} leads · ${pct(data.funnel.find(s => s.key === stage)?.value, total)}% of all leads. Choose how to break it down.`} />
          <GridBox min={260}>{DIMENSIONS.map(d => <DimensionCard key={d.key} dim={d} groups={byDim[d.key]} stageLabel={stageInfo.label} onOpen={openDim} />)}</GridBox>
        </>}

        {!special && data && stageInfo && dim && <GroupsSection key={`${stage}:${dimKey}`} groups={byDim[dim.key]} dim={dim} stage={stage} stageLabel={stageInfo.label} onOpen={openGroup} />}

        {group && <GroupDialog key={`${dimKey}:${group.key}:${stage}`} group={group} dim={dim} stageLabel={stageInfo.label} data={data} onClose={() => go({ stage, dim: dimKey })} onAdd={onAdd} onOpen={onOpen} />}
        <LeadViewDialog leadId={leadView} mode={mode} onClose={() => setLeadView(null)} onChanged={onLeadChanged} />
        <Dialog open={adding} onClose={closeAdd} fullWidth maxWidth="xl" PaperProps={{ sx: { borderRadius: '18px', overflow: 'hidden' } }}>
          <DialogContent sx={{ p: 0 }}>{adding && <LeadEditor embedded mode={mode} onClose={closeAdd} onSaved={() => setRevision(v => v + 1)} />}</DialogContent>
        </Dialog>
      </Stack>
    </MenuPageShell>
    </ModeContext.Provider>
  );
}

// CRM 2 Counselor Dashboard 2: the same drill-down for the leads assigned to the signed-in counselor, without Form setup.
export function Crm2CounselorDashboard2() {
  return <Crm2AdminDashboard2 counselor />;
}
