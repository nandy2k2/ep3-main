// Fees dashboard admin > Fees date setup: payment window (start, last date) and late-fine ranges
// per academic year, program and semester. Used by Fees from ledger to add the late fine.
import React, { memo, useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import {
  Alert, Autocomplete, Box, Button, Card, CardActionArea, Checkbox, Chip, Dialog, DialogActions, DialogContent, DialogTitle, IconButton,
  InputAdornment, LinearProgress, Link, Stack, TextField, ToggleButton, ToggleButtonGroup, Tooltip, Typography
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { Add, Close, DeleteOutline, EventAvailable, EventRepeat, Gavel, Search } from '@mui/icons-material';
import { FieldTheme, inputScope } from './crm2FieldTheme';
import { get, post, msg, fmt, inr, sortSem, todayIndia, niceDate } from './feesDashboardApi';
import { Badge, Empty, Grid, cardSx, paper } from './feesDashboardUi';
import FeesDueDateApply from './FeesDueDateApply';

const COLOR = '#b45309';
const STATUS = { Open: '#16a34a', Upcoming: '#0369a1', 'Fine applies': '#dc2626', Closed: '#64748b' };
const DAY = 86400000;
const addDays = (d, n) => new Date(new Date(`${d}T00:00:00Z`).getTime() + n * DAY).toISOString().slice(0, 10);
const daysBetween = (a, b) => Math.round((new Date(`${b}T00:00:00Z`) - new Date(`${a}T00:00:00Z`)) / DAY);

// Same rule as the server (services/feesCollection.computeFine), for the "try a date" preview.
export function fineFor(d, payday) {
  if (!d.startdate || !d.enddate || !payday) return null;
  if (payday < d.startdate) return { amount: 0, text: `Before the window opens (${niceDate(d.startdate)})` };
  if (payday <= d.enddate) return { amount: 0, text: 'Within the payment window: no fine' };
  const late = daysBetween(d.enddate, payday);
  const sorted = [...(d.fines || [])].filter(f => f.from && f.to).sort((a, b) => a.from.localeCompare(b.from));
  // Each range charges its own days and the ranges add up. The first counts from the last date to pay; the last one continues.
  const reached = sorted.filter(f => f.from <= payday);
  if (!reached.length) return { amount: 0, text: `${late} day(s) late, no fine range yet` };
  const parts = reached.map((f, i) => {
    const from = i ? f.from : addDays(d.enddate, 1), to = reached[i + 1] ? addDays(reached[i + 1].from, -1) : payday, days = daysBetween(from, to) + 1;
    return { from, to, days, type: f.type, rate: Number(f.amount), amount: Math.round((f.type === 'Per day' ? Number(f.amount) * days : Number(f.amount)) * 100) / 100 };
  });
  return { amount: Math.round(parts.reduce((t, x) => t + x.amount, 0) * 100) / 100, parts, text: `${late} day(s) late` };
}

function Timeline({ d }) {
  const fines = (d.fines || []).filter(f => f.from && f.to);
  if (!d.startdate || !d.enddate) return null;
  const end = fines.length ? fines[fines.length - 1].to : d.enddate, span = Math.max(1, daysBetween(d.startdate, end) + 1);
  const seg = (from, to) => ({ left: `${(daysBetween(d.startdate, from) / span) * 100}%`, width: `${Math.max(1.5, ((daysBetween(from, to) + 1) / span) * 100)}%` });
  return (
    <Box>
      <Box sx={{ position: 'relative', height: 14, borderRadius: 7, bgcolor: '#eef2f7', overflow: 'hidden' }}>
        <Tooltip title={`Pay without fine: ${niceDate(d.startdate)} – ${niceDate(d.enddate)}`}><Box sx={{ position: 'absolute', top: 0, bottom: 0, bgcolor: '#22c55e', ...seg(d.startdate, d.enddate) }} /></Tooltip>
        {fines.map((f, i) => <Tooltip key={i} title={`${niceDate(f.from)} – ${niceDate(f.to)}: ${f.type === 'Per day' ? `${inr(f.amount)} per day late` : `${inr(f.amount)} flat`}`}>
          <Box sx={{ position: 'absolute', top: 0, bottom: 0, bgcolor: alpha('#dc2626', 0.45 + 0.5 * ((i + 1) / fines.length)), borderLeft: '2px solid #fff', ...seg(f.from, f.to) }} /></Tooltip>)}
      </Box>
      <Stack direction="row" justifyContent="space-between" sx={{ mt: 0.5 }}><Typography component="div" variant="caption" color="text.secondary">{niceDate(d.startdate)}</Typography><Typography component="div" variant="caption" color="text.secondary">{niceDate(end)}</Typography></Stack>
    </Box>
  );
}

/* ---------- editor: draft lives here ---------- */
const blankFine = (after) => ({ from: after ? addDays(after, 1) : '', to: after ? addDays(after, 15) : '', amount: '', type: 'Flat' });
export function DateEditor({ open, row, options, year, existing, onClose, onSaved, onApply }) {
  const [d, setD] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState(''), [tryDay, setTryDay] = useState(todayIndia());
  useEffect(() => {
    if (!open) return;
    setError('');
    setD(row ? { id: row._id, academicyear: row.academicyear, programs: [], semesters: [row.semester], startdate: row.startdate, enddate: row.enddate, fines: row.fines.map(f => ({ ...f, amount: String(f.amount) })) }
      : { academicyear: year, programs: [], semesters: [], startdate: '', enddate: '', fines: [] });
  }, [open, row, year]);
  const programs = useMemo(() => (options.programs || []).filter(p => p.year === d?.academicyear), [options.programs, d?.academicyear]);
  const semesterChoices = useMemo(() => {
    if (!d || !d.programs.length) return [];
    const configured = (options.semesters || []).filter(s => s.academicyear === d.academicyear && d.programs.some(p => String(p._id) === String(s.programid))).map(s => s.semester);
    return sortSem(configured.length ? configured : options.semesterOptions || []);
  }, [options, d]);
  if (!d) return null;
  const set = patch => setD(x => ({ ...x, ...patch }));
  const setFine = (i, patch) => setD(x => ({ ...x, fines: x.fines.map((f, k) => (k === i ? { ...f, ...patch } : f)) }));
  const sorted = [...d.fines].sort((a, b) => (a.from || '').localeCompare(b.from || ''));
  const problems = [
    !row && !d.programs.length && 'Choose programs', !row && !d.semesters.length && 'Choose semesters',
    !d.startdate && 'Choose the payment start date', !d.enddate && 'Choose the last date to pay without fine',
    d.startdate && d.enddate && d.enddate < d.startdate && 'Last date is before the start date',
    ...d.fines.map((f, i) => (!f.from || !f.to ? `Fine range ${i + 1}: choose dates` : f.to < f.from ? `Fine range ${i + 1}: end is before start` : d.enddate && f.from <= d.enddate ? `Fine range ${i + 1}: must start after ${niceDate(d.enddate)}` : !(Number(f.amount) > 0) ? `Fine range ${i + 1}: enter an amount` : '')),
    ...sorted.map((f, i) => (i && f.from && sorted[i - 1].to && f.from <= sorted[i - 1].to ? 'Fine ranges overlap' : ''))
  ].filter(Boolean);
  const replacing = row ? 0 : existing.filter(e => e.academicyear === d.academicyear && d.programs.some(p => p.programcode.toLowerCase() === e.programcode.toLowerCase()) && d.semesters.includes(e.semester)).length;
  const clean = f => `${f.from}|${f.to}|${Number(f.amount)}|${f.type}`;
  const changed = !!row && (d.startdate !== row.startdate || d.enddate !== row.enddate || d.fines.map(clean).join() !== row.fines.map(clean).join());
  const save = async (then = onSaved) => {
    setBusy(true); setError('');
    try {
      const body = { startdate: d.startdate, enddate: d.enddate, fines: d.fines.map(f => ({ ...f, amount: Number(f.amount) })) };
      const r = await post('/dates/save', row ? { ...body, id: row._id } : { ...body, academicyear: d.academicyear, programids: d.programs.map(p => p._id), semesters: d.semesters });
      then(r.data);
    } catch (e) { setError(msg(e, 'Unable to save')); } finally { setBusy(false); }
  };
  const remove = async () => {
    if (!window.confirm('Delete this fees date setup? Fees from ledger will stop adding a late fine for it.')) return;
    setBusy(true);
    try { await post('/dates/delete', { ids: [row._id] }); onSaved({ removed: 1 }); } catch (e) { setError(msg(e, 'Unable to delete')); setBusy(false); }
  };
  const preview = fineFor({ ...d, fines: d.fines.map(f => ({ ...f, amount: Number(f.amount) || 0 })) }, tryDay);
  const allPicked = programs.length > 0 && d.programs.length === programs.length;
  return (
    <Dialog open={open} onClose={busy ? undefined : onClose} sx={{ '& .MuiDialog-container': { pt: '64px' } }} fullWidth maxWidth="lg" PaperProps={paper}>
      <FieldTheme><Box sx={{ ...inputScope, display: 'flex', flexDirection: 'column', minHeight: 0, maxHeight: 'calc(100vh - 128px)' }}>
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1.5, pb: 1 }}>
          <Badge icon={EventAvailable} color={COLOR} size={42} />
          <Box sx={{ flex: 1 }}><Typography component="div" sx={{ fontWeight: 800, fontSize: '20px !important' }}>{row ? `${row.program} · Semester ${row.semester}` : 'New fees date setup'}</Typography>
            <Typography component="div" variant="body2" color="text.secondary">{row ? `${row.programcode} · ${row.academicyear}` : 'Payment window and late fines for programs and semesters of an academic year.'}</Typography></Box>
          <IconButton onClick={onClose} disabled={busy} aria-label="Close"><Close /></IconButton>
        </DialogTitle>
        <DialogContent dividers sx={{ bgcolor: '#f8fafc' }}>
          <Stack spacing={2.5}>
            {!row && <Box sx={{ p: 2, borderRadius: '16px', bgcolor: '#fff', border: '1px solid #e6eaf2' }}>
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '220px 1fr' }, gap: 2 }}>
                <Autocomplete disableClearable options={options.years || []} value={d.academicyear || null} onChange={(_, v) => set({ academicyear: v, programs: [], semesters: [] })}
                  renderInput={p => <TextField {...p} label="Academic year" required inputProps={{ ...p.inputProps, 'aria-label': 'Date setup academic year' }} />} />
                <Stack direction="row" gap={1} alignItems="flex-start">
                  <Autocomplete multiple disableCloseOnSelect sx={{ flex: 1 }} options={programs} value={d.programs} onChange={(_, v) => set({ programs: v })} limitTags={4}
                    getOptionLabel={p => `${p.program} (${p.programcode})`} isOptionEqualToValue={(a, b) => String(a._id) === String(b._id)}
                    noOptionsText={d.academicyear ? 'No programs for this academic year' : 'Choose the academic year first'}
                    renderOption={(props, p, { selected }) => <li {...props} key={p._id}><Checkbox size="small" checked={selected} sx={{ mr: 1 }} /><Box><Typography component="div" fontWeight={600}>{p.program}</Typography><Typography component="div" variant="caption" color="text.secondary">{p.programcode}</Typography></Box></li>}
                    renderInput={p => <TextField {...p} label="Programs" required inputProps={{ ...p.inputProps, 'aria-label': 'Date setup programs' }} />} />
                  <Button sx={{ mt: 1 }} onClick={() => set({ programs: allPicked ? [] : programs })} disabled={!programs.length}>{allPicked ? 'Clear' : `All ${programs.length}`}</Button>
                </Stack>
              </Box>
              {d.programs.length > 0 && <Typography component="div" variant="caption" color="text.secondary" sx={{ mt: 1 }}>Program codes: {d.programs.map(p => p.programcode).join(', ')}</Typography>}
              <Box sx={{ mt: 2 }}>
                <Stack direction="row" alignItems="center" gap={1}><Typography component="div" fontWeight={700}>Semesters *</Typography>
                  {semesterChoices.length > 0 && <Link component="button" onClick={() => set({ semesters: d.semesters.length === semesterChoices.length ? [] : semesterChoices })}>{d.semesters.length === semesterChoices.length ? 'Clear' : 'Select all'}</Link>}</Stack>
                <Stack direction="row" gap={1} flexWrap="wrap" sx={{ mt: 1 }}>
                  {semesterChoices.length ? semesterChoices.map(s => { const on = d.semesters.includes(s); return <Chip key={s} label={`Semester ${s}`} clickable color={on ? 'primary' : 'default'} variant={on ? 'filled' : 'outlined'} aria-pressed={on} onClick={() => set({ semesters: on ? d.semesters.filter(x => x !== s) : sortSem([...d.semesters, s]) })} />; })
                    : <Typography component="div" variant="body2" color="text.secondary">Choose programs to see their semesters.</Typography>}
                </Stack>
              </Box>
            </Box>}
            <Box sx={{ p: 2, borderRadius: '16px', bgcolor: '#fff', border: '1px solid #e6eaf2' }}>
              <Typography component="div" fontWeight={800} sx={{ mb: 1.5 }}>Payment window</Typography>
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>
                <TextField type="date" label="Payment starts" required InputLabelProps={{ shrink: true }} value={d.startdate} onChange={e => set({ startdate: e.target.value })} inputProps={{ 'aria-label': 'Payment starts' }} />
                <TextField type="date" label="Last date to pay without fine" required InputLabelProps={{ shrink: true }} value={d.enddate} onChange={e => set({ enddate: e.target.value })} inputProps={{ 'aria-label': 'Last date to pay', min: d.startdate || undefined }} />
              </Box>
            </Box>
            <Box sx={{ p: 2, borderRadius: '16px', bgcolor: '#fff', border: '1px solid #e6eaf2' }}>
              <Stack direction="row" alignItems="center" sx={{ mb: 1.5 }}>
                <Box sx={{ flex: 1 }}><Typography component="div" fontWeight={800}>Late fine ranges <Chip size="small" label={d.fines.length} sx={{ ml: 0.5 }} /></Typography>
                  <Typography component="div" variant="caption" color="text.secondary">Each range charges its own days and the ranges add up. Flat is added once; Per day = amount × days in that range. The last range continues until the payment date.</Typography></Box>
                <Button startIcon={<Add />} onClick={() => set({ fines: [...d.fines, blankFine(sorted.length ? sorted[sorted.length - 1].to : d.enddate)] })}>Add fine range</Button>
              </Stack>
              {!d.fines.length && <Typography component="div" variant="body2" color="text.secondary">No fines: students can pay after the last date without a late fee.</Typography>}
              <Stack spacing={1.25}>
                {d.fines.map((f, i) => (
                  <Box key={i} sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr 170px 190px 40px' }, gap: 1.25, alignItems: 'center' }}>
                    <TextField type="date" label="From" InputLabelProps={{ shrink: true }} value={f.from} onChange={e => setFine(i, { from: e.target.value })} inputProps={{ 'aria-label': `Fine ${i + 1} from` }} />
                    <TextField type="date" label="To" InputLabelProps={{ shrink: true }} value={f.to} onChange={e => setFine(i, { to: e.target.value })} inputProps={{ 'aria-label': `Fine ${i + 1} to` }} />
                    <TextField type="number" label={f.type === 'Per day' ? 'Fine per day' : 'Fine amount'} value={f.amount} onChange={e => setFine(i, { amount: e.target.value })} inputProps={{ min: 0, step: '0.01', 'aria-label': `Fine ${i + 1} amount` }} InputProps={{ startAdornment: <InputAdornment position="start">₹</InputAdornment> }} />
                    <ToggleButtonGroup exclusive size="small" value={f.type} onChange={(_, v) => v && setFine(i, { type: v })} aria-label={`Fine ${i + 1} type`}>
                      <ToggleButton value="Flat" sx={{ px: 2 }}>Flat</ToggleButton><ToggleButton value="Per day" sx={{ px: 2 }}>Per day</ToggleButton>
                    </ToggleButtonGroup>
                    <IconButton onClick={() => set({ fines: d.fines.filter((_, k) => k !== i) })} aria-label={`Remove fine ${i + 1}`}><DeleteOutline /></IconButton>
                  </Box>
                ))}
              </Stack>
            </Box>
            {d.startdate && d.enddate && <Box sx={{ p: 2, borderRadius: '16px', bgcolor: '#fff', border: '1px solid #e6eaf2' }}>
              <Timeline d={d} />
              <Stack direction={{ xs: 'column', sm: 'row' }} gap={1.5} alignItems={{ sm: 'center' }} sx={{ mt: 1.5 }}>
                <TextField size="small" type="date" label="Try a payment date" InputLabelProps={{ shrink: true }} value={tryDay} onChange={e => setTryDay(e.target.value)} inputProps={{ 'aria-label': 'Try a payment date' }} />
                {preview && <Typography component="div" sx={{ fontWeight: 700, color: preview.amount ? '#dc2626' : '#16a34a' }}>{preview.amount ? `Fine ${inr(preview.amount)}` : 'No fine'} <Typography component="span" variant="body2" color="text.secondary">· {preview.text}</Typography></Typography>}
              </Stack>
              {preview?.parts && <Stack gap={0.75} sx={{ mt: 1.5 }} aria-label="How the fine is worked out">
                {preview.parts.map((x, i) => <Stack key={i} direction="row" gap={1} flexWrap="wrap" justifyContent="space-between" sx={{ px: 1.5, py: 0.75, borderRadius: '10px', bgcolor: alpha('#dc2626', 0.05) }}>
                  <Typography component="div" variant="body2">Slab {i + 1}: {niceDate(x.from)} – {niceDate(x.to)}</Typography>
                  <Typography component="div" variant="body2" fontWeight={700}>{x.type === 'Per day' ? `${inr(x.rate)} × ${x.days} day${x.days === 1 ? '' : 's'} = ${inr(x.amount)}` : `Flat ${inr(x.amount)}`}</Typography></Stack>)}
              </Stack>}
            </Box>}
            {row && <Stack direction={{ xs: 'column', sm: 'row' }} gap={2} alignItems={{ sm: 'center' }} sx={{ p: 2, borderRadius: '16px', bgcolor: alpha(COLOR, 0.06), border: '1px solid', borderColor: alpha(COLOR, 0.25) }}>
              <Badge icon={EventRepeat} color={COLOR} size={42} />
              <Box sx={{ flex: 1 }}><Typography component="div" fontWeight={800}>Existing students</Typography>
                <Typography component="div" variant="body2" color="text.secondary">Give the last date to pay{d.enddate ? ` (${niceDate(d.enddate)})` : ''} as the due date to unpaid entries already in the student ledger. You see the students first.</Typography>
                {row.applied && <Typography component="div" variant="caption" color="text.secondary">Last applied on {niceDate(row.applied.at)}: {fmt(row.applied.entries)} {row.applied.entries === 1 ? 'entry' : 'entries'} set to {niceDate(row.applied.duedate)}</Typography>}</Box>
              <Button variant="outlined" disabled={busy || problems.length > 0} onClick={() => (changed ? save(x => onApply(x.data[0], true)) : onApply(row, false))} sx={{ borderRadius: '10px', flexShrink: 0 }}>{changed ? 'Save and apply to existing students' : 'Apply to existing students'}</Button>
            </Stack>}
            {replacing > 0 && <Alert severity="warning">{replacing} of the chosen program-semesters already have a date setup. Saving replaces it.</Alert>}
            {error && <Alert severity="error">{error}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          {row && <Button color="error" startIcon={<DeleteOutline />} onClick={remove} disabled={busy} sx={{ mr: 'auto' }}>Delete</Button>}
          {problems.length > 0 && <Typography component="div" variant="body2" color="warning.main" sx={{ flex: 1 }}>{problems[0]}</Typography>}
          <Button onClick={onClose} disabled={busy}>Cancel</Button>
          <Button variant="contained" onClick={() => save()} disabled={busy || problems.length > 0} sx={{ borderRadius: '10px', px: 3 }}>{busy ? 'Saving…' : row ? 'Save' : `Save for ${fmt(d.programs.length * d.semesters.length)} program-semester${d.programs.length * d.semesters.length === 1 ? '' : 's'}`}</Button>
        </DialogActions>
      </Box></FieldTheme>
    </Dialog>
  );
}

const DateCard = memo(function DateCard({ r, onOpen }) {
  const color = STATUS[r.status] || COLOR;
  return (
    <Card elevation={0} sx={cardSx(COLOR)}>
      <CardActionArea onClick={() => onOpen(r)} sx={{ p: 2.5, height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }} aria-label={`Open ${r.programcode} semester ${r.semester}`}>
        <Stack direction="row" gap={1.25} alignItems="flex-start">
          <Badge icon={EventAvailable} color={COLOR} size={42} />
          <Box sx={{ flex: 1, minWidth: 0 }}><Typography component="div" fontWeight={800} sx={{ lineHeight: 1.25 }}>{r.program || r.programcode}</Typography>
            <Typography component="div" variant="caption" color="text.secondary">{r.programcode} · Semester {r.semester}</Typography></Box>
          <Chip size="small" label={r.status} sx={{ bgcolor: alpha(color, 0.12), color, fontWeight: 700 }} />
        </Stack>
        <Typography component="div" variant="body2" sx={{ mt: 1.5 }}>Pay <b>{niceDate(r.startdate)}</b> – <b>{niceDate(r.enddate)}</b></Typography>
        <Box sx={{ mt: 1.25 }}><Timeline d={r} /></Box>
        <Stack direction="row" gap={0.75} flexWrap="wrap" sx={{ mt: 1 }}>
          {r.fines.length ? r.fines.map((f, i) => <Chip key={i} size="small" icon={<Gavel sx={{ fontSize: 14 }} />} variant="outlined" label={f.type === 'Per day' ? `${inr(f.amount)}/day` : inr(f.amount)} />) : <Typography component="div" variant="caption" color="text.secondary">No late fine</Typography>}
        </Stack>
      </CardActionArea>
    </Card>
  );
});

const SetupSearch = memo(function SetupSearch({ onChange }) {
  const [q, setQ] = useState(''); const d = useDeferredValue(q);
  useEffect(() => { onChange(d); }, [d, onChange]);
  return <TextField size="small" value={q} onChange={e => setQ(e.target.value)} placeholder="Search program or code" sx={{ width: { xs: '100%', sm: 280 } }}
    InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment>, sx: { borderRadius: '10px', bgcolor: '#fff' } }} inputProps={{ 'aria-label': 'Search date setups' }} />;
});

export default function FeesDateSetup({ options, year, onChanged, onToast }) {
  const [rows, setRows] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState(''), [revision, setRevision] = useState(0);
  const [editing, setEditing] = useState(undefined), [applying, setApplying] = useState(null), [search, setSearch] = useState(''), [status, setStatus] = useState('All');
  useEffect(() => {
    if (!year) return undefined;
    const c = new AbortController(); setBusy(true); setError('');
    get('/dates', { academicyear: year }, c.signal).then(r => setRows(r.data.data || [])).catch(e => { if (!c.signal.aborted) setError(msg(e, 'Unable to load fees date setup')); })
      .finally(() => { if (!c.signal.aborted) setBusy(false); });
    return () => c.abort();
  }, [year, revision]);
  const open = useCallback(r => setEditing(r), []);
  const shown = useMemo(() => { const q = search.trim().toLowerCase(); return (rows || []).filter(r => (status === 'All' || r.status === status) && (!q || `${r.program} ${r.programcode}`.toLowerCase().includes(q))); }, [rows, search, status]);
  const counts = useMemo(() => (rows || []).reduce((m, r) => ({ ...m, [r.status]: (m[r.status] || 0) + 1 }), {}), [rows]);
  const saved = r => { setEditing(undefined); setRevision(v => v + 1); onChanged(); onToast(r.removed ? 'Fees date setup deleted' : `Saved ${r.saved} date setup${r.saved === 1 ? '' : 's'}${r.replaced ? ` (${r.replaced} replaced)` : ''}`); };
  return (
    <>
      <Stack direction={{ xs: 'column', md: 'row' }} alignItems={{ md: 'center' }} gap={1.5}>
        <Box sx={{ flex: 1 }}><Typography component="div" sx={{ fontWeight: 800, fontSize: '22px !important' }}>Fees date setup · {year}</Typography>
          <Typography component="div" variant="body2" color="text.secondary">When each program-semester can pay, and the late fine after the last date. Click a card to edit.</Typography></Box>
        <Stack direction="row" gap={0.75} flexWrap="wrap">{['All', 'Open', 'Upcoming', 'Fine applies', 'Closed'].map(s => <Chip key={s} label={`${s}${s === 'All' ? ` · ${rows?.length || 0}` : counts[s] ? ` · ${counts[s]}` : ''}`} clickable onClick={() => setStatus(s)} color={status === s ? 'primary' : 'default'} variant={status === s ? 'filled' : 'outlined'} />)}</Stack>
        <SetupSearch onChange={setSearch} />
      </Stack>
      {busy && <LinearProgress sx={{ borderRadius: 2 }} />}
      {error && <Alert severity="error">{error}</Alert>}
      {rows && <Grid min={290}>
        <Card elevation={0} sx={{ ...cardSx(COLOR), borderStyle: 'dashed', bgcolor: alpha(COLOR, 0.03) }}>
          <CardActionArea onClick={() => setEditing(null)} sx={{ p: 3, height: '100%', minHeight: 190, display: 'flex', flexDirection: 'column', gap: 1 }} aria-label="New fees date setup">
            <Box sx={{ width: 56, height: 56, borderRadius: '50%', bgcolor: COLOR, color: '#fff', display: 'grid', placeItems: 'center' }}><Add fontSize="large" /></Box>
            <Typography component="div" fontWeight={800} color={COLOR}>New fees date setup</Typography>
            <Typography component="div" variant="body2" color="text.secondary" textAlign="center">Programs, semesters, payment window and fines</Typography>
          </CardActionArea>
        </Card>
        {shown.map(r => <DateCard key={r._id} r={r} onOpen={open} />)}
      </Grid>}
      {rows && !rows.length && <Empty title={`No fees date setup for ${year}`} text="Without one, Fees from ledger uses each fee's own date and adds no late fine." />}
      <DateEditor open={editing !== undefined} row={editing || null} options={options} year={year} existing={rows || []} onClose={() => setEditing(undefined)} onSaved={saved}
        onApply={(r, wasSaved) => { setEditing(undefined); setApplying(r); if (wasSaved) { setRevision(v => v + 1); onChanged(); } }} />
      <FeesDueDateApply row={applying} onClose={() => setApplying(null)} onDone={r => { setApplying(null); setRevision(v => v + 1); onChanged(); onToast(`Due date ${niceDate(r.duedate)} given to ${fmt(r.updated)} ledger ${r.updated === 1 ? 'entry' : 'entries'} of ${fmt(r.students)} student${r.students === 1 ? '' : 's'}`); }} />
    </>
  );
}
