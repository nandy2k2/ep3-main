// Lead document approval dashboard (/crm2-lead-doc-approval): approval workflows for documents uploaded by CRM 2 leads.
// Workflows (cards) -> a workflow: two cards, "Workflow & steps" (opens the step / approver editor popup) and
// "Assigned programs" (assign the workflow to academic years x programs). The same flow is embedded in CRM 2 Admin
// Dashboard 2 (DocApprovalFlow). Data: /api/v2/crm2-doc-approval (colid scoped, staff login, menu access).
import React, { memo, useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Alert, Autocomplete, Avatar, Box, Breadcrumbs, Button, Card, CardActionArea, Checkbox, Chip, CircularProgress, Dialog, DialogActions, DialogContent,
  Divider, FormControlLabel, IconButton, InputAdornment, LinearProgress, Link, Snackbar, Stack, Switch, TextField, ToggleButton, ToggleButtonGroup, Tooltip, Typography
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import {
  AccountTree, Add, ArrowDownward, ArrowForward, ArrowUpward, CalendarMonth, CheckCircle, Close, DeleteOutline, Description, Groups, HowToReg,
  HourglassTop, MoveToInboxOutlined, PersonOutline, Refresh, RuleFolderOutlined, Save, School, Search, Timer, WarningAmber
} from '@mui/icons-material';
import ep1 from '../api/ep1';
import global1 from './global1';
import MenuPageShell from './MenuPageShell';

const root = '/api/v2/crm2-doc-approval';
const scope = () => ({ colid: global1.colid, token: global1.token, user: global1.user || global1.email });
const msg = (e, fallback) => e?.response?.data?.message || e?.message || fallback;
const fmt = n => Number(n || 0).toLocaleString('en-IN');
const plural = (n, word) => `${fmt(n)} ${word}${n === 1 ? '' : 's'}`;
const PALETTE = ['#4f46e5', '#0d9488', '#db2777', '#d97706', '#2563eb', '#7c3aed', '#059669', '#dc2626'];
const colorOf = name => PALETTE[[...String(name || '')].reduce((s, c) => s + c.charCodeAt(0), 0) % PALETTE.length];
const initials = name => String(name || '?').split(/[\s@.]+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');
const card = color => ({ borderRadius: '20px', border: '1px solid', borderColor: alpha(color, 0.2), boxShadow: `0 12px 32px ${alpha(color, 0.08)}`, overflow: 'hidden', transition: 'transform .15s, box-shadow .15s', '&:hover': { transform: 'translateY(-2px)', boxShadow: `0 18px 40px ${alpha(color, 0.16)}` } });
const GridBox = ({ children, min = 300 }) => <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: `repeat(auto-fill, minmax(${min}px, 1fr))` }, gap: 2.5 }}>{children}</Box>;
const Big = ({ children, color }) => <Typography component="div" sx={{ fontSize: '30px !important', fontWeight: 800, lineHeight: 1.1, color }}>{children}</Typography>;

function useOptions() {
  const [options, setOptions] = useState({ years: [], programs: [], users: [], roles: [], documenttypes: [], loaded: false, error: '' });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const c = new AbortController();
    ep1.get(`${root}/options`, { params: scope(), signal: c.signal }).then(r => setOptions({ years: [], programs: [], users: [], roles: [], documenttypes: [], ...r.data, loaded: true, error: '' }))
      .catch(e => { if (!c.signal.aborted) setOptions(o => ({ ...o, loaded: true, error: msg(e, 'Unable to load programs and approvers') })); });
    return () => c.abort();
  }, [attempt]);
  return useMemo(() => ({ ...options, retry: () => setAttempt(v => v + 1) }), [options]);
}

const OptionsAlert = ({ options }) => (options.error ? <Alert severity="error" sx={{ borderRadius: '12px' }} action={<Button color="inherit" onClick={options.retry}>Retry</Button>}>
  {options.error}. Programs, academic years, approvers and document types come from Program master, staff users and the CRM 2 Document master.</Alert> : null);

/* ---------- step chain preview ---------- */
function StepChain({ steps, max = 5 }) {
  if (!steps?.length) return <Typography variant="body2" color="text.secondary">No steps yet</Typography>;
  return <Stack direction="row" alignItems="center" gap={0.5} flexWrap="wrap">
    {steps.slice(0, max).map((s, i) => <React.Fragment key={s._id || i}>
      {i > 0 && <ArrowForward sx={{ fontSize: 14, color: '#94a3b8' }} />}
      <Tooltip title={`${s.name} · ${s.approvertype === 'Role' ? `anyone with role ${s.approver}` : s.approvername || s.approver}`}>
        <Avatar sx={{ width: 28, height: 28, fontSize: 12, fontWeight: 800, bgcolor: alpha(colorOf(s.approver), 0.14), color: colorOf(s.approver) }}>{s.approvertype === 'Role' ? <Groups sx={{ fontSize: 16 }} /> : initials(s.approvername || s.approver)}</Avatar>
      </Tooltip>
    </React.Fragment>)}
    {steps.length > max && <Chip size="small" label={`+${steps.length - max}`} />}
  </Stack>;
}

/* ---------- level 1: workflow cards ---------- */
const WorkflowCard = memo(function WorkflowCard({ workflow, onOpen }) {
  const color = workflow.status === 'Active' ? colorOf(workflow.name) : '#64748b';
  return <Card elevation={0} sx={card(color)}>
    <CardActionArea onClick={() => onOpen(workflow._id)} sx={{ p: 2.5, height: '100%', alignItems: 'stretch' }} aria-label={`Open workflow ${workflow.name}`}>
      <Stack spacing={2} sx={{ height: '100%' }}>
        <Stack direction="row" alignItems="flex-start" gap={1.5}>
          <Avatar variant="rounded" sx={{ width: 46, height: 46, borderRadius: '14px', bgcolor: alpha(color, 0.12), color }}><AccountTree /></Avatar>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={{ fontWeight: 800, fontSize: 17 }} noWrap>{workflow.name}</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{workflow.description || (workflow.documenttypes?.length ? workflow.documenttypes.join(', ') : 'All lead documents')}</Typography>
          </Box>
          <Chip size="small" label={workflow.status} sx={{ fontWeight: 700, bgcolor: alpha(color, 0.1), color }} />
        </Stack>
        <Stack direction="row" gap={1.5}>
          <Box sx={{ flex: 1, p: 1.5, borderRadius: '14px', bgcolor: alpha('#4f46e5', 0.06) }}>
            <Big color="#4f46e5">{fmt(workflow.stepcount)}</Big>
            <Typography variant="caption" color="text.secondary">approval step{workflow.stepcount === 1 ? '' : 's'}</Typography>
          </Box>
          <Box sx={{ flex: 1, p: 1.5, borderRadius: '14px', bgcolor: alpha('#0d9488', 0.07) }}>
            <Big color="#0d9488">{fmt(workflow.programs)}</Big>
            <Typography variant="caption" color="text.secondary">program{workflow.programs === 1 ? '' : 's'} assigned</Typography>
          </Box>
        </Stack>
        <StepChain steps={workflow.steps} />
        <Stack direction="row" gap={0.75} flexWrap="wrap" sx={{ mt: 'auto' }}>
          {workflow.years?.length ? workflow.years.slice(0, 4).map(y => <Chip key={y} size="small" icon={<CalendarMonth />} label={y} variant="outlined" />) : <Chip size="small" label="Not assigned yet" color="warning" variant="outlined" />}
          {workflow.years?.length > 4 && <Chip size="small" label={`+${workflow.years.length - 4}`} />}
          {workflow.pending > 0 && <Chip size="small" icon={<HourglassTop />} label={`${fmt(workflow.pending)} pending${workflow.overdue ? ` · ${fmt(workflow.overdue)} overdue` : ''}`} color={workflow.overdue ? 'error' : 'warning'} sx={{ ml: 'auto', fontWeight: 700 }} />}
        </Stack>
      </Stack>
    </CardActionArea>
  </Card>;
});

const WorkflowSearch = memo(function WorkflowSearch({ onChange }) {
  const [value, setValue] = useState('');
  const deferred = useDeferredValue(value);
  useEffect(() => { onChange(deferred); }, [deferred, onChange]);
  return <TextField size="small" placeholder="Search workflows or approvers" value={value} onChange={e => setValue(e.target.value)} sx={{ minWidth: { sm: 280 }, '& .MuiOutlinedInput-root': { borderRadius: '12px', bgcolor: '#fff' } }}
    InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment> }} inputProps={{ 'aria-label': 'Search workflows' }} />;
});

/* ---------- workflow editor popup ---------- */
const blankStep = () => ({ key: Math.random().toString(36).slice(2), name: '', approvertype: 'User', approver: '', approvername: '', days: 2, mandatory: true });
function StepEditor({ step, index, count, options, onChange, onMove, onRemove }) {
  const color = colorOf(step.approver || String(index));
  const userValue = step.approvertype === 'User' ? options.users.find(u => u.email === step.approver) || (step.approver ? { email: step.approver, name: step.approvername || step.approver, role: '' } : null) : null;
  return <Stack direction="row" gap={2}>
    <Stack alignItems="center" sx={{ pt: 1 }}>
      <Avatar sx={{ width: 38, height: 38, fontWeight: 800, bgcolor: color, color: '#fff', boxShadow: `0 6px 16px ${alpha(color, 0.4)}` }}>{index + 1}</Avatar>
      {index < count - 1 && <Box sx={{ flex: 1, width: 2, mt: 1, background: `linear-gradient(${color}, ${alpha(color, 0.15)})` }} />}
    </Stack>
    <Box sx={{ flex: 1, mb: index < count - 1 ? 2 : 0, p: 2, borderRadius: '16px', border: '1px solid #e6eaf2', bgcolor: '#fff', boxShadow: '0 4px 14px rgba(15,23,42,.04)' }} data-testid="step-editor">
      <Stack direction={{ xs: 'column', sm: 'row' }} gap={1.5} alignItems={{ sm: 'center' }}>
        <TextField size="small" label={`Step ${index + 1} name`} value={step.name} onChange={e => onChange({ name: e.target.value })} placeholder="e.g. Counsellor verification" sx={{ flex: 1 }} />
        <ToggleButtonGroup size="small" exclusive value={step.approvertype} onChange={(_, v) => v && onChange({ approvertype: v, approver: '', approvername: '' })} aria-label={`Step ${index + 1} approver type`}>
          <ToggleButton value="User" sx={{ textTransform: 'none', px: 1.5 }}><PersonOutline fontSize="small" sx={{ mr: 0.5 }} />Person</ToggleButton>
          <ToggleButton value="Role" sx={{ textTransform: 'none', px: 1.5 }}><Groups fontSize="small" sx={{ mr: 0.5 }} />Role</ToggleButton>
        </ToggleButtonGroup>
        <Stack direction="row">
          <Tooltip title="Move up"><span><IconButton size="small" disabled={index === 0} onClick={() => onMove(-1)} aria-label={`Move step ${index + 1} up`}><ArrowUpward fontSize="small" /></IconButton></span></Tooltip>
          <Tooltip title="Move down"><span><IconButton size="small" disabled={index === count - 1} onClick={() => onMove(1)} aria-label={`Move step ${index + 1} down`}><ArrowDownward fontSize="small" /></IconButton></span></Tooltip>
          <Tooltip title="Remove step"><span><IconButton size="small" color="error" disabled={count === 1} onClick={onRemove} aria-label={`Remove step ${index + 1}`}><DeleteOutline fontSize="small" /></IconButton></span></Tooltip>
        </Stack>
      </Stack>
      <Stack direction={{ xs: 'column', sm: 'row' }} gap={1.5} sx={{ mt: 1.5 }} alignItems={{ sm: 'center' }}>
        {step.approvertype === 'User'
          ? <Autocomplete size="small" sx={{ flex: 1 }} options={options.users} value={userValue} isOptionEqualToValue={(a, b) => a.email === b.email}
            getOptionLabel={u => u.name ? `${u.name} (${u.email})` : u.email} onChange={(_, u) => onChange({ approver: u?.email || '', approvername: u?.name || '' })}
            renderOption={(props, u) => <li {...props} key={u.email}><Stack direction="row" gap={1.25} alignItems="center"><Avatar sx={{ width: 28, height: 28, fontSize: 12, bgcolor: alpha(colorOf(u.email), 0.15), color: colorOf(u.email) }}>{initials(u.name)}</Avatar>
              <Box><Typography variant="body2" sx={{ fontWeight: 700 }}>{u.name}</Typography><Typography variant="caption" color="text.secondary">{[u.email, u.role, u.department].filter(Boolean).join(' · ')}</Typography></Box></Stack></li>}
            renderInput={p => <TextField {...p} label="Approver" placeholder="Search staff by name or email" />} />
          : <Autocomplete size="small" sx={{ flex: 1 }} freeSolo options={options.roles} value={step.approver || null} onChange={(_, v) => onChange({ approver: v || '', approvername: v || '' })} onInputChange={(_, v, reason) => reason === 'input' && onChange({ approver: v, approvername: v })}
            renderInput={p => <TextField {...p} label="Approver role" placeholder="Anyone with this role can approve" />} />}
        <TextField size="small" type="number" label="Days to approve" value={step.days} onChange={e => onChange({ days: e.target.value === '' ? '' : Number(e.target.value) })} sx={{ width: { sm: 150 } }}
          inputProps={{ min: 0, max: 365 }} InputProps={{ startAdornment: <InputAdornment position="start"><Timer fontSize="small" /></InputAdornment> }} />
        <FormControlLabel control={<Switch checked={step.mandatory !== false} onChange={e => onChange({ mandatory: e.target.checked })} />} label="Mandatory" sx={{ mr: 0 }} />
      </Stack>
    </Box>
  </Stack>;
}

export function WorkflowEditor({ workflow, options, onClose, onSaved }) {
  const [draft, setDraft] = useState(() => ({
    _id: workflow?._id, name: workflow?.name || '', description: workflow?.description || '', status: workflow?.status || 'Active', documenttypes: workflow?.documenttypes || [],
    notifyapprovers: workflow?.notifyapprovers !== false, notifylead: workflow?.notifylead !== false, remindoverdue: workflow?.remindoverdue !== false,
    steps: workflow?.steps?.length ? workflow.steps.map(s => ({ ...s, key: s._id || Math.random().toString(36).slice(2) })) : [blankStep()]
  }));
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const set = patch => setDraft(d => ({ ...d, ...patch }));
  const setStep = (i, patch) => setDraft(d => ({ ...d, steps: d.steps.map((s, j) => (j === i ? { ...s, ...patch } : s)) }));
  const move = (i, by) => setDraft(d => { const steps = [...d.steps]; [steps[i], steps[i + by]] = [steps[i + by], steps[i]]; return { ...d, steps }; });
  const problem = draft.name.trim().length < 3 ? 'Enter a workflow name (at least 3 characters)'
    : draft.steps.findIndex(s => !s.name.trim() || !String(s.approver).trim()) >= 0 ? `Step ${draft.steps.findIndex(s => !s.name.trim() || !String(s.approver).trim()) + 1}: enter the step name and choose the approver` : '';
  const totalDays = draft.steps.reduce((t, s) => t + (Number(s.days) || 0), 0);
  const save = async () => {
    setBusy(true); setError('');
    try {
      const r = await ep1.post(`${root}/workflows/save`, { ...scope(), ...draft, steps: draft.steps.map(({ name, approvertype, approver, approvername, days, mandatory }) => ({ name, approvertype, approver, approvername, days, mandatory })) });
      onSaved(r.data.data, r.data.message);
    } catch (e) { setError(msg(e, 'Unable to save the workflow')); }
    finally { setBusy(false); }
  };
  return <Dialog open onClose={busy ? undefined : onClose} fullWidth maxWidth="md" PaperProps={{ sx: { borderRadius: '22px', overflow: 'hidden' } }}>
    <Box sx={{ px: 3, py: 2.5, color: '#fff', background: 'linear-gradient(120deg, #312e81, #4f46e5 55%, #0d9488)' }}>
      <Stack direction="row" alignItems="center" gap={1.5}>
        <Avatar sx={{ bgcolor: 'rgba(255,255,255,.18)', color: '#fff' }}><AccountTree /></Avatar>
        <Box sx={{ flex: 1 }}>
          <Typography component="div" sx={{ fontSize: '21px !important', fontWeight: 800 }}>{draft._id ? 'Edit approval workflow' : 'New approval workflow'}</Typography>
          <Typography variant="body2" sx={{ opacity: 0.85 }}>Documents a lead uploads go through these steps in order. Each approver approves or sends back.</Typography>
        </Box>
        <IconButton onClick={onClose} disabled={busy} sx={{ color: '#fff' }} aria-label="Close"><Close /></IconButton>
      </Stack>
    </Box>
    <DialogContent sx={{ bgcolor: '#f8fafc', p: { xs: 2, md: 3 } }}>
      <Stack spacing={2.5}>
        <OptionsAlert options={options} />
        <Box sx={{ p: 2, borderRadius: '16px', bgcolor: '#fff', border: '1px solid #e6eaf2' }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} gap={1.5}>
            <TextField label="Workflow name" required value={draft.name} onChange={e => set({ name: e.target.value })} sx={{ flex: 1 }} autoFocus={!draft._id} />
            <FormControlLabel control={<Switch checked={draft.status === 'Active'} onChange={e => set({ status: e.target.checked ? 'Active' : 'Inactive' })} />} label={draft.status} />
          </Stack>
          <TextField label="Description" value={draft.description} onChange={e => set({ description: e.target.value })} fullWidth multiline minRows={2} sx={{ mt: 1.5 }} placeholder="What this workflow is for, e.g. UG admission documents" />
          <Autocomplete multiple freeSolo options={options.documenttypes} value={draft.documenttypes} onChange={(_, v) => set({ documenttypes: v })} sx={{ mt: 1.5 }}
            renderTags={(value, getTagProps) => value.map((v, i) => <Chip {...getTagProps({ index: i })} key={v} size="small" icon={<Description />} label={v} />)}
            renderInput={p => <TextField {...p} label="Document types" placeholder={draft.documenttypes.length ? '' : 'Leave empty for all lead documents'} helperText="From the CRM 2 Document master. Leave empty to apply to every document." />} />
          <Stack direction={{ xs: 'column', sm: 'row' }} flexWrap="wrap" gap={{ xs: 0.5, sm: 3 }} sx={{ mt: 1.5, px: 1.5, py: 1, borderRadius: '12px', bgcolor: alpha('#4f46e5', 0.04), border: '1px dashed', borderColor: alpha('#4f46e5', 0.25) }}>
            <FormControlLabel control={<Switch checked={draft.notifyapprovers} onChange={e => set({ notifyapprovers: e.target.checked })} />} label={<Typography variant="body2">Email approvers when a document reaches their step</Typography>} />
            <FormControlLabel control={<Switch checked={draft.notifylead} onChange={e => set({ notifylead: e.target.checked })} />} label={<Typography variant="body2">Email the lead when approved or sent back</Typography>} />
            <FormControlLabel control={<Switch checked={draft.notifyapprovers && draft.remindoverdue} disabled={!draft.notifyapprovers} onChange={e => set({ remindoverdue: e.target.checked })} />} label={<Typography variant="body2">Daily reminder for overdue steps</Typography>} />
          </Stack>
        </Box>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Box>
            <Typography sx={{ fontWeight: 800, fontSize: 16 }}>Approval steps</Typography>
            <Typography variant="body2" color="text.secondary">{plural(draft.steps.length, 'step')} · about {plural(totalDays, 'day')} end to end</Typography>
          </Box>
          <Button startIcon={<Add />} variant="outlined" onClick={() => set({ steps: [...draft.steps, blankStep()] })} disabled={draft.steps.length >= 20} sx={{ borderRadius: '10px' }}>Add step</Button>
        </Stack>
        <Box>{draft.steps.map((s, i) => <StepEditor key={s.key} step={s} index={i} count={draft.steps.length} options={options}
          onChange={patch => setStep(i, patch)} onMove={by => move(i, by)} onRemove={() => set({ steps: draft.steps.filter((_, j) => j !== i) })} />)}</Box>
        <Box sx={{ p: 2, borderRadius: '16px', bgcolor: alpha('#4f46e5', 0.05), border: `1px dashed ${alpha('#4f46e5', 0.3)}` }}>
          <Typography variant="caption" sx={{ fontWeight: 700, color: '#4f46e5' }}>FLOW PREVIEW</Typography>
          <Stack direction="row" alignItems="center" gap={0.75} flexWrap="wrap" sx={{ mt: 0.75 }}>
            <Chip size="small" icon={<Description />} label="Lead uploads document" />
            {draft.steps.map((s, i) => <React.Fragment key={s.key}><ArrowForward sx={{ fontSize: 16, color: '#94a3b8' }} />
              <Chip size="small" label={`${i + 1}. ${s.name || 'Step'}${s.approver ? ` · ${s.approvername || s.approver}` : ''}`} sx={{ bgcolor: alpha(colorOf(s.approver || String(i)), 0.12), fontWeight: 600 }} /></React.Fragment>)}
            <ArrowForward sx={{ fontSize: 16, color: '#94a3b8' }} /><Chip size="small" color="success" icon={<CheckCircle />} label="Approved" />
          </Stack>
        </Box>
        {error && <Alert severity="error">{error}</Alert>}
      </Stack>
    </DialogContent>
    <DialogActions sx={{ px: 3, py: 2, borderTop: '1px solid #e6eaf2' }}>
      {problem && <Typography variant="body2" color="text.secondary" sx={{ flex: 1 }}>{problem}</Typography>}
      <Button onClick={onClose} disabled={busy}>Cancel</Button>
      <Button variant="contained" onClick={save} disabled={busy || !!problem} startIcon={busy ? <CircularProgress size={16} color="inherit" /> : <Save />} sx={{ borderRadius: '10px', px: 3, background: 'linear-gradient(120deg,#4f46e5,#0d9488)' }}>Save workflow</Button>
    </DialogActions>
  </Dialog>;
}

/* ---------- level 3: assign to academic years and programs ---------- */
function AssignScreen({ workflow, options, onChanged, toast }) {
  const [state, setState] = useState({ loading: true, data: [], others: [], error: '' });
  const [years, setYears] = useState([]), [programs, setPrograms] = useState([]), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const load = useCallback(() => {
    setState(s => ({ ...s, loading: true }));
    ep1.get(`${root}/workflows/${workflow._id}/assignments`, { params: scope() })
      .then(r => setState({ loading: false, data: r.data.data || [], others: r.data.others || [], error: '' }))
      .catch(e => setState(s => ({ ...s, loading: false, error: msg(e, 'Unable to load assignments') })));
  }, [workflow._id]);
  useEffect(() => { load(); }, [load]);
  const yearOptions = useMemo(() => [...new Set([...options.years, ...state.data.map(a => a.academicyear)])].sort().reverse(), [options.years, state.data]);
  const programOptions = useMemo(() => (years.length ? options.programs.filter(p => !p.years?.length || p.years.some(y => years.includes(y))) : options.programs), [options.programs, years]);
  const moving = useMemo(() => state.others.filter(o => years.includes(o.academicyear) && programs.some(p => p.programcode.toLowerCase() === String(o.programcode).toLowerCase())), [state.others, years, programs]);
  const already = useMemo(() => new Set(state.data.map(a => `${a.academicyear}|${String(a.programcode).toLowerCase()}`)), [state.data]);
  const newCount = years.reduce((t, y) => t + programs.filter(p => !already.has(`${y}|${p.programcode.toLowerCase()}`)).length, 0);
  const grouped = useMemo(() => { const m = new Map(); for (const a of state.data) { if (!m.has(a.academicyear)) m.set(a.academicyear, []); m.get(a.academicyear).push(a); } return [...m.entries()]; }, [state.data]);
  const assign = async () => {
    setBusy(true); setError('');
    try {
      const r = await ep1.post(`${root}/workflows/${workflow._id}/assign`, { ...scope(), academicyears: years, programs: programs.map(p => ({ programcode: p.programcode, program: p.program })) });
      toast(r.data.message); setPrograms([]); load(); onChanged();
    } catch (e) { setError(msg(e, 'Unable to assign')); }
    finally { setBusy(false); }
  };
  const remove = async ids => {
    if (!window.confirm(`Remove ${plural(ids.length, 'assignment')}? Documents for ${ids.length === 1 ? 'that program' : 'those programs'} will no longer use this workflow.`)) return;
    try { const r = await ep1.post(`${root}/assignments/delete`, { ...scope(), ids }); toast(r.data.message); load(); onChanged(); }
    catch (e) { setError(msg(e, 'Unable to remove')); }
  };
  const allShown = programOptions.length > 0 && programOptions.every(p => programs.some(q => q.programcode === p.programcode));
  return <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '420px 1fr' }, gap: 2.5, alignItems: 'start' }}>
    <Box sx={{ p: 2.5, borderRadius: '20px', bgcolor: '#fff', border: '1px solid', borderColor: alpha('#0d9488', 0.25), boxShadow: `0 12px 32px ${alpha('#0d9488', 0.08)}`, position: { lg: 'sticky' }, top: { lg: 16 } }}>
      <Stack direction="row" gap={1.5} alignItems="center" sx={{ mb: 2 }}>
        <Avatar sx={{ bgcolor: alpha('#0d9488', 0.12), color: '#0d9488' }}><Add /></Avatar>
        <Box><Typography sx={{ fontWeight: 800, fontSize: 16 }}>Assign to programs</Typography><Typography variant="body2" color="text.secondary">Choose academic years and programs</Typography></Box>
      </Stack>
      <Stack spacing={2}>
        <OptionsAlert options={options} />
        {options.loaded && !options.error && !options.programs.length && <Alert severity="info" sx={{ borderRadius: '12px' }}>No programs in Program master yet. Add programs first.</Alert>}
        <Autocomplete multiple options={yearOptions} value={years} onChange={(_, v) => setYears(v)} disableCloseOnSelect
          renderOption={(props, y, { selected }) => <li {...props} key={y}><Checkbox size="small" checked={selected} sx={{ mr: 1 }} />{y}</li>}
          renderInput={p => <TextField {...p} label="Academic years" placeholder={years.length ? '' : 'Choose one or more'} />} />
        <Autocomplete multiple options={programOptions} value={programs} onChange={(_, v) => setPrograms(v)} disableCloseOnSelect isOptionEqualToValue={(a, b) => a.programcode === b.programcode}
          getOptionLabel={p => `${p.program} (${p.programcode})`} limitTags={4}
          renderOption={(props, p, { selected }) => <li {...props} key={p.programcode}><Checkbox size="small" checked={selected} sx={{ mr: 1 }} /><Box><Typography variant="body2" sx={{ fontWeight: 700 }}>{p.program}</Typography><Typography variant="caption" color="text.secondary">Code {p.programcode}</Typography></Box></li>}
          renderInput={p => <TextField {...p} label="Programs" placeholder={programs.length ? '' : 'Search programs'} helperText={programs.length ? `Program codes: ${programs.map(x => x.programcode).join(', ')}` : 'Program code is picked automatically'} />} />
        {programOptions.length > 0 && <Button size="small" onClick={() => setPrograms(allShown ? [] : programOptions)} sx={{ alignSelf: 'flex-start' }}>{allShown ? 'Clear programs' : `Select all ${programOptions.length} programs`}</Button>}
        {years.length > 0 && programs.length > 0 && <Alert severity={moving.length ? 'warning' : 'info'} sx={{ borderRadius: '12px' }}>
          {fmt(years.length * programs.length)} combination{years.length * programs.length === 1 ? '' : 's'}: {fmt(newCount)} new
          {moving.length > 0 && <> · {fmt(moving.length)} will move here from {[...new Set(moving.map(m => m.workflowname))].join(', ')}</>}
        </Alert>}
        {error && <Alert severity="error">{error}</Alert>}
        <Button variant="contained" size="large" disabled={busy || !years.length || !programs.length} onClick={assign} startIcon={busy ? <CircularProgress size={18} color="inherit" /> : <CheckCircle />}
          sx={{ borderRadius: '12px', background: 'linear-gradient(120deg,#0d9488,#4f46e5)' }}>Assign workflow</Button>
      </Stack>
    </Box>
    <Box>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1.5 }}>
        <Box><Typography sx={{ fontWeight: 800, fontSize: 16 }}>Currently assigned</Typography><Typography variant="body2" color="text.secondary">{plural(state.data.length, 'program-year')} use {workflow.name}</Typography></Box>
        <Tooltip title="Refresh"><IconButton onClick={load}><Refresh /></IconButton></Tooltip>
      </Stack>
      {state.loading && <LinearProgress sx={{ mb: 2 }} />}
      {state.error && <Alert severity="error">{state.error}</Alert>}
      {!state.loading && !state.data.length && !state.error && <Box sx={{ p: 4, textAlign: 'center', borderRadius: '20px', border: '2px dashed #e2e8f0', bgcolor: '#fff' }}>
        <School sx={{ fontSize: 42, color: '#cbd5e1' }} /><Typography sx={{ fontWeight: 700, mt: 1 }}>Not assigned to any program yet</Typography>
        <Typography variant="body2" color="text.secondary">Choose academic years and programs on the left and press Assign workflow.</Typography></Box>}
      <Stack spacing={2}>{grouped.map(([year, rows]) => <Box key={year} sx={{ p: 2, borderRadius: '18px', bgcolor: '#fff', border: '1px solid #e6eaf2' }}>
        <Stack direction="row" alignItems="center" gap={1} sx={{ mb: 1.25 }}>
          <CalendarMonth sx={{ color: '#4f46e5' }} /><Typography sx={{ fontWeight: 800, flex: 1 }}>{year}</Typography>
          <Chip size="small" label={plural(rows.length, 'program')} />
          <Button size="small" color="error" onClick={() => remove(rows.map(r => r._id))}>Remove all</Button>
        </Stack>
        <Stack direction="row" gap={1} flexWrap="wrap">{rows.map(a => <Chip key={a._id} label={`${a.program || a.programcode} · ${a.programcode}`} onDelete={() => remove([a._id])} deleteIcon={<Tooltip title="Remove"><Close /></Tooltip>}
          sx={{ fontWeight: 600, bgcolor: alpha('#0d9488', 0.08), '& .MuiChip-deleteIcon': { color: alpha('#0d9488', 0.6) } }} />)}</Stack>
      </Box>)}</Stack>
    </Box>
  </Box>;
}

/* ---------- the flow (page and dashboard) ---------- */
export function DocApprovalFlow({ rootCrumb }) {
  const [params, setParams] = useSearchParams();
  const wf = params.get('wf') || '', panel = params.get('panel') || '';
  const nav = useCallback(next => {
    const p = new URLSearchParams(params); p.delete('wf'); p.delete('panel');
    for (const [k, v] of Object.entries(next)) if (v) p.set(k, v);
    setParams(p);
  }, [params, setParams]);
  const options = useOptions();
  const navigate = useNavigate();
  const [state, setState] = useState({ loading: true, data: [], summary: null, error: '' });
  const [revision, setRevision] = useState(0), [editing, setEditing] = useState(null), [toast, setToast] = useState(''), [query, setQuery] = useState('');
  useEffect(() => {
    const c = new AbortController();
    setState(s => ({ ...s, loading: true, error: '' }));
    ep1.get(`${root}/workflows`, { params: scope(), signal: c.signal })
      .then(r => setState({ loading: false, data: r.data.data || [], summary: r.data.summary, error: '' }))
      .catch(e => { if (!c.signal.aborted) setState(s => ({ ...s, loading: false, error: msg(e, 'Unable to load workflows') })); });
    return () => c.abort();
  }, [revision]);
  const reload = useCallback(() => setRevision(v => v + 1), []);
  const open = useCallback(id => nav({ wf: id }), [nav]);
  const workflow = state.data.find(w => w._id === wf);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? state.data.filter(w => [w.name, w.description, ...(w.documenttypes || []), ...(w.steps || []).flatMap(s => [s.name, s.approver, s.approvername])].some(v => String(v || '').toLowerCase().includes(q))) : state.data;
  }, [state.data, query]);
  const onSaved = (saved, message) => { setEditing(null); setToast(message); reload(); if (!wf && saved?._id) nav({ wf: saved._id }); };
  const del = async () => {
    if (!window.confirm(`Delete the workflow "${workflow.name}"? This cannot be undone.`)) return;
    try { await ep1.post(`${root}/workflows/${workflow._id}/delete`, scope()); setToast('Workflow deleted'); nav({}); reload(); }
    catch (e) { setToast(msg(e, 'Unable to delete')); }
  };
  const s = state.summary;
  const crumbs = [rootCrumb, ['Lead document approval', () => nav({})], workflow && [workflow.name, () => nav({ wf })], workflow && panel === 'assign' && ['Assign to programs', null]].filter(Boolean);
  const totalDays = workflow ? workflow.steps.reduce((t, x) => t + (Number(x.days) || 0), 0) : 0;

  return <Stack spacing={2.5}>
    <Stack direction="row" alignItems="center" gap={1} flexWrap="wrap">
      <Breadcrumbs sx={{ flex: 1 }}>{crumbs.map(([label, go], i) => (i < crumbs.length - 1 && go
        ? <Link key={label} component="button" underline="hover" onClick={go} sx={{ fontWeight: 600 }}>{label}</Link>
        : <Typography key={label} fontWeight={700} color="text.primary">{label}</Typography>))}</Breadcrumbs>
      {!wf && <WorkflowSearch onChange={setQuery} />}
      <Tooltip title="Refresh"><span><IconButton onClick={reload} disabled={state.loading}><Refresh /></IconButton></span></Tooltip>
    </Stack>
    {state.loading && <LinearProgress sx={{ borderRadius: 2 }} />}
    {state.error && <Alert severity="error" action={<Button onClick={reload}>Retry</Button>}>{state.error}</Alert>}

    {!wf && s && <>
      <GridBox min={190}>{[['Workflows', s.workflows, '#4f46e5', AccountTree], ['Active', s.active, '#059669', CheckCircle], ['Programs covered', s.programs, '#0d9488', School], ['Program-year assignments', s.assignments, '#d97706', CalendarMonth]].map(([label, n, color, Icon]) => (
        <Stack key={label} direction="row" gap={1.5} alignItems="center" sx={{ p: 2, borderRadius: '18px', bgcolor: '#fff', border: '1px solid', borderColor: alpha(color, 0.2) }}>
          <Avatar variant="rounded" sx={{ borderRadius: '12px', bgcolor: alpha(color, 0.12), color }}><Icon /></Avatar>
          <Box><Big color={color}>{fmt(n)}</Big><Typography variant="caption" color="text.secondary">{label}</Typography></Box>
        </Stack>))}</GridBox>
      <Card elevation={0} sx={card('#d97706')}>
        <CardActionArea onClick={() => navigate('/crm2-doc-approvals?box=all&status=Pending')} sx={{ p: 2.25 }} aria-label="Open document approvals">
          <Stack direction={{ xs: 'column', sm: 'row' }} gap={2} alignItems={{ sm: 'center' }}>
            <Avatar variant="rounded" sx={{ width: 48, height: 48, borderRadius: '14px', bgcolor: alpha('#d97706', 0.12), color: '#d97706' }}><MoveToInboxOutlined /></Avatar>
            <Box sx={{ flex: 1 }}><Typography sx={{ fontWeight: 800, fontSize: 17 }}>Document approvals</Typography><Typography variant="body2" color="text.secondary">Lead documents going through these workflows. Open the inbox to review, approve or send back.</Typography></Box>
            <Stack direction="row" gap={1.25}>{[[s.pending, 'pending', '#d97706', HourglassTop], [s.overdue, 'overdue', '#dc2626', WarningAmber], [s.mine, 'waiting for me', '#4f46e5', MoveToInboxOutlined]].map(([n, label, color]) => (
              <Box key={label} sx={{ px: 1.75, py: 1, borderRadius: '14px', bgcolor: alpha(color, 0.08), minWidth: 92, textAlign: 'center' }}>
                <Typography component="div" sx={{ fontSize: '22px !important', fontWeight: 800, color }}>{fmt(n)}</Typography><Typography variant="caption" color="text.secondary">{label}</Typography></Box>))}</Stack>
            <ArrowForward sx={{ color: '#d97706', display: { xs: 'none', sm: 'block' } }} />
          </Stack>
        </CardActionArea>
      </Card>
      <GridBox>
        {shown.map(w => <WorkflowCard key={w._id} workflow={w} onOpen={open} />)}
        {!query && <Card elevation={0} sx={{ borderRadius: '20px', border: '2px dashed', borderColor: alpha('#4f46e5', 0.3), bgcolor: alpha('#4f46e5', 0.02) }}>
          <CardActionArea onClick={() => setEditing({})} sx={{ p: 3, height: '100%', minHeight: 230, display: 'grid', placeItems: 'center' }}>
            <Stack alignItems="center" spacing={1}><Avatar sx={{ width: 56, height: 56, bgcolor: alpha('#4f46e5', 0.1), color: '#4f46e5' }}><Add fontSize="large" /></Avatar>
              <Typography sx={{ fontWeight: 800, color: '#4f46e5' }}>New workflow</Typography><Typography variant="body2" color="text.secondary" textAlign="center">Add approval steps and approvers</Typography></Stack>
          </CardActionArea>
        </Card>}
      </GridBox>
      {query && !shown.length && <Alert severity="info">No workflow matches "{query}".</Alert>}
    </>}

    {wf && !workflow && !state.loading && !state.error && <Alert severity="warning" action={<Button onClick={() => nav({})}>All workflows</Button>}>This workflow was not found. It may have been deleted.</Alert>}

    {workflow && panel !== 'assign' && <>
      <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ sm: 'center' }} gap={1.5}>
        <Avatar variant="rounded" sx={{ width: 52, height: 52, borderRadius: '16px', bgcolor: alpha(colorOf(workflow.name), 0.12), color: colorOf(workflow.name) }}><AccountTree /></Avatar>
        <Box sx={{ flex: 1 }}>
          <Typography component="div" sx={{ fontSize: '22px !important', fontWeight: 800 }}>{workflow.name}</Typography>
          <Typography variant="body2" color="text.secondary">{workflow.description || 'Approval workflow for lead documents'} · {workflow.status}</Typography>
        </Box>
        <Button color="error" startIcon={<DeleteOutline />} onClick={del}>Delete</Button>
      </Stack>
      <GridBox min={340}>
        <Card elevation={0} sx={card('#4f46e5')}>
          <CardActionArea onClick={() => setEditing(workflow)} sx={{ p: 3, height: '100%', alignItems: 'stretch' }} aria-label="Workflow and steps">
            <Stack spacing={2}>
              <Stack direction="row" gap={1.5} alignItems="center">
                <Avatar variant="rounded" sx={{ width: 48, height: 48, borderRadius: '14px', bgcolor: alpha('#4f46e5', 0.12), color: '#4f46e5' }}><HowToReg /></Avatar>
                <Box sx={{ flex: 1 }}><Typography sx={{ fontWeight: 800, fontSize: 18 }}>Workflow & steps</Typography><Typography variant="body2" color="text.secondary">Click to add or change steps and approvers</Typography></Box>
                <ArrowForward sx={{ color: '#4f46e5' }} />
              </Stack>
              <Stack direction="row" gap={1.5}>
                {[[workflow.stepcount, 'steps', '#4f46e5'], [new Set(workflow.steps.map(x => x.approver)).size, 'approvers', '#db2777'], [totalDays, 'days end to end', '#d97706']].map(([n, label, color]) => (
                  <Box key={label} sx={{ flex: 1, p: 1.5, borderRadius: '14px', bgcolor: alpha(color, 0.07) }}><Big color={color}>{fmt(n)}</Big><Typography variant="caption" color="text.secondary">{label}</Typography></Box>))}
              </Stack>
              <Divider />
              <Stack spacing={1}>{workflow.steps.map((x, i) => <Stack key={x._id || i} direction="row" gap={1.25} alignItems="center">
                <Avatar sx={{ width: 26, height: 26, fontSize: 12, fontWeight: 800, bgcolor: colorOf(x.approver), color: '#fff' }}>{i + 1}</Avatar>
                <Typography variant="body2" sx={{ fontWeight: 700, flex: 1 }} noWrap>{x.name}</Typography>
                <Chip size="small" icon={x.approvertype === 'Role' ? <Groups /> : <PersonOutline />} label={x.approvertype === 'Role' ? x.approver : x.approvername || x.approver} sx={{ maxWidth: 200 }} />
                <Typography variant="caption" color="text.secondary" sx={{ minWidth: 44, textAlign: 'right' }}>{x.days}d</Typography>
              </Stack>)}</Stack>
              <Stack direction="row" gap={0.75} flexWrap="wrap">{workflow.documenttypes?.length ? workflow.documenttypes.map(d => <Chip key={d} size="small" icon={<Description />} label={d} variant="outlined" />) : <Chip size="small" icon={<Description />} label="All lead documents" variant="outlined" />}</Stack>
            </Stack>
          </CardActionArea>
        </Card>
        <Card elevation={0} sx={card('#0d9488')}>
          <CardActionArea onClick={() => nav({ wf, panel: 'assign' })} sx={{ p: 3, height: '100%', alignItems: 'stretch' }} aria-label="Assigned programs">
            <Stack spacing={2}>
              <Stack direction="row" gap={1.5} alignItems="center">
                <Avatar variant="rounded" sx={{ width: 48, height: 48, borderRadius: '14px', bgcolor: alpha('#0d9488', 0.12), color: '#0d9488' }}><School /></Avatar>
                <Box sx={{ flex: 1 }}><Typography sx={{ fontWeight: 800, fontSize: 18 }}>Assigned programs</Typography><Typography variant="body2" color="text.secondary">Click to assign academic years and programs</Typography></Box>
                <ArrowForward sx={{ color: '#0d9488' }} />
              </Stack>
              <Stack direction="row" gap={1.5}>
                {[[workflow.programs, 'programs', '#0d9488'], [workflow.years?.length || 0, 'academic years', '#2563eb'], [workflow.assignments, 'program-years', '#7c3aed']].map(([n, label, color]) => (
                  <Box key={label} sx={{ flex: 1, p: 1.5, borderRadius: '14px', bgcolor: alpha(color, 0.07) }}><Big color={color}>{fmt(n)}</Big><Typography variant="caption" color="text.secondary">{label}</Typography></Box>))}
              </Stack>
              <Divider />
              <Stack direction="row" gap={0.75} flexWrap="wrap">{workflow.years?.length ? workflow.years.map(y => <Chip key={y} size="small" icon={<CalendarMonth />} label={y} />) : <Typography variant="body2" color="text.secondary">Not assigned yet. Lead documents of a program use this workflow only after it is assigned.</Typography>}</Stack>
              {workflow.status !== 'Active' && <Alert severity="warning" sx={{ borderRadius: '12px' }}>This workflow is Inactive. Turn it on in Workflow & steps to use it.</Alert>}
            </Stack>
          </CardActionArea>
        </Card>
      </GridBox>
    </>}

    {workflow && panel === 'assign' && <AssignScreen workflow={workflow} options={options} onChanged={reload} toast={setToast} />}

    {editing && <WorkflowEditor workflow={editing._id ? editing : null} options={options} onClose={() => setEditing(null)} onSaved={onSaved} />}
    <Snackbar open={!!toast} autoHideDuration={4500} onClose={() => setToast('')} message={toast} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }} />
  </Stack>;
}

// Compact card for CRM 2 Admin Dashboard 2: totals from the same API; opens the flow inside the dashboard.
export const DocApprovalCard = memo(function DocApprovalCard({ onOpen }) {
  const [summary, setSummary] = useState(null), [denied, setDenied] = useState(false);
  useEffect(() => {
    const c = new AbortController();
    ep1.get(`${root}/workflows`, { params: scope(), signal: c.signal }).then(r => setSummary({ ...r.data.summary, steps: (r.data.data || []).reduce((t, w) => t + w.stepcount, 0) }))
      .catch(e => { if (!c.signal.aborted && e?.response?.status === 403) setDenied(true); });
    return () => c.abort();
  }, []);
  if (denied) return null;
  return <Card elevation={0} sx={card('#7c3aed')}>
    <CardActionArea onClick={onOpen} sx={{ p: 2.5 }} aria-label="Lead document approval">
      <Stack direction={{ xs: 'column', sm: 'row' }} gap={2} alignItems={{ sm: 'center' }}>
        <Avatar variant="rounded" sx={{ width: 52, height: 52, borderRadius: '16px', bgcolor: alpha('#7c3aed', 0.12), color: '#7c3aed' }}><RuleFolderOutlined /></Avatar>
        <Box sx={{ flex: 1 }}>
          <Typography sx={{ fontWeight: 800, fontSize: 17 }}>Lead document approval</Typography>
          <Typography variant="body2" color="text.secondary">Approval workflows for lead documents, the programs they apply to, and documents waiting for approval.</Typography>
        </Box>
        <Stack direction="row" gap={1.25}>
          {[[summary?.workflows, 'workflows', '#7c3aed'], [summary?.programs, 'programs', '#0d9488'], [summary?.pending, 'pending', '#d97706'], [summary?.overdue, 'overdue', '#dc2626']].map(([n, label, color]) => (
            <Box key={label} sx={{ px: 1.75, py: 1, borderRadius: '14px', bgcolor: alpha(color, 0.08), minWidth: 84, textAlign: 'center' }}>
              <Typography component="div" sx={{ fontSize: '22px !important', fontWeight: 800, color }}>{summary ? fmt(n) : '–'}</Typography>
              <Typography variant="caption" color="text.secondary">{label}</Typography>
            </Box>))}
        </Stack>
        <ArrowForward sx={{ color: '#7c3aed', display: { xs: 'none', sm: 'block' } }} />
      </Stack>
    </CardActionArea>
  </Card>;
});

export default function Crm2LeadDocApproval() {
  return <MenuPageShell title="Lead document approval dashboard">
    <Stack spacing={3} sx={{ p: { xs: 2, md: 3 }, minWidth: 0 }}>
      <Box sx={{ borderRadius: '22px', p: { xs: 2.5, md: 3.5 }, color: '#fff', position: 'relative', overflow: 'hidden', background: 'linear-gradient(120deg, #312e81, #6d28d9 50%, #0d9488)' }}>
        <Box sx={{ position: 'absolute', right: -50, top: -70, width: 240, height: 240, borderRadius: '50%', bgcolor: 'rgba(255,255,255,.08)' }} />
        <Stack direction="row" gap={2} alignItems="center" sx={{ position: 'relative' }}>
          <Avatar sx={{ width: 56, height: 56, bgcolor: 'rgba(255,255,255,.16)', color: '#fff' }}><RuleFolderOutlined fontSize="large" /></Avatar>
          <Box>
            <Typography sx={{ opacity: 0.85 }}>Welcome{global1.name ? `, ${global1.name}` : ''}</Typography>
            <Typography component="div" sx={{ fontSize: { xs: '24px !important', md: '30px !important' }, fontWeight: 800, lineHeight: 1.2 }}>Lead document approval</Typography>
            <Typography sx={{ opacity: 0.85, mt: 0.5 }}>Build approval workflows and assign them to academic years and programs.</Typography>
          </Box>
        </Stack>
      </Box>
      <DocApprovalFlow rootCrumb={null} />
    </Stack>
  </MenuPageShell>;
}
