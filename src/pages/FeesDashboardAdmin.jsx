// Fees dashboard admin: Fees setup -> Structurewise / Programwise -> structure (structure card + assigned programs card).
// API: /api/v2/fee-structure-dashboard (colid scoped). Assigning a structure writes ordinary fee rows (Models/fees).
import React, { memo, useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Alert, Autocomplete, Avatar, Box, Breadcrumbs, Button, Card, CardActionArea, Checkbox, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
  FormControlLabel, IconButton, InputAdornment, LinearProgress, Link, Snackbar, Stack, Switch, Table, TableBody, TableCell, TableHead, TableRow,
  TextField, Tooltip, Typography
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import {
  AccountBalanceWallet, AccountTree, Add, Assessment, Close, CurrencyExchange, DeleteOutline, EventAvailable, EventNote, Extension, Inventory2Outlined, LibraryAddCheck, PointOfSale, ReceiptLong, Refresh, School, Search, Settings, Savings, Storefront, SwapHoriz, Tune, Warning, EmojiEvents } from '@mui/icons-material';
import { get, post, msg, fmt, inr, sortSem } from './feesDashboardApi';
import { C, cardSx, tableFix, paper, Grid, Badge, Stat, Go, BigBox, Empty } from './feesDashboardUi';
import { REPORTS } from './feesReportsConfig';
import global1 from './global1';
import MenuPageShell from './MenuPageShell';
import FeesDateSetup from './FeesDateSetup';
import FeesFromLedger from './FeesFromLedger';
import CreditLedger, { CREDIT, creditCrumbs } from './CreditLedger';
import MiscFees, { MISC, miscCrumbs } from './MiscFees';
import RefundDesk, { REFUND, refundCrumbs } from './RefundDesk';
import FeeAwardsDesk, { AWARDS, awardCrumbs } from './FeeAwardsDesk';
import ProgramTransferDesk, { TRANSFER, transferCrumbs } from './ProgramTransferDesk';
import ChequeDesk, { CHEQUES, ChequePrompt, chequeCrumbs } from './ChequeDesk';
import PdcDesk, { PDC, PdcPrompt, pdcCrumbs } from './PdcDesk';
import AdmissionFeesDesk, { ADMISSION_FEES, AdmissionFeeBoxes, admissionFeeCrumbs } from './AdmissionFeesDesk';
import AssignStructureAdvanced, { ASSIGN_ADVANCED, AdvancedBox, advancedCrumbs } from './AssignStructureAdvanced';
import FeeDropdowns, { AddButton, AddNames, FEE_LISTS, ListsBox, listCrumbs } from './FeeDropdowns';
import FeeLedgerMapping, { LEDGER_MAP, LedgerMapBox, ledgerCrumbs } from './FeeLedgerMapping';
import FeeReceiptSettingsPage from './FeeReceiptSettingsPage';
import FeesReports, { isReportView, reportCrumbs } from './FeesReports';
import { FieldTheme, inputScope } from './crm2FieldTheme';

export const CATEGORIES = ['General', 'SC', 'ST', 'OBC'];
export const itemsTotal = items => Math.round((items || []).reduce((t, r) => t + (Number(r.amount) || 0), 0) * 100) / 100;

/* ---------- structure editor (draft lives here, so typing does not re-render the dashboard) ---------- */
const blankRow = () => ({ feecategory: '', feeitem: '', amount: '' });
export function StructureEditor({ open, structure, options, onClose, onSaved }) {
  const [draft, setDraft] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState('');
  useEffect(() => {
    if (!open) return;
    setError('');
    setDraft(structure ? { id: structure._id, name: structure.name, description: structure.description || '', active: structure.active || 'Yes', items: structure.items.map(i => ({ ...i, amount: String(i.amount) })) }
      : { name: '', description: '', active: 'Yes', items: [blankRow()] });
  }, [open, structure]);
  if (!draft) return null;
  const set = patch => setDraft(d => ({ ...d, ...patch }));
  const setRow = (i, patch) => setDraft(d => ({ ...d, items: d.items.map((r, k) => (k === i ? { ...r, ...patch } : r)) }));
  const rowError = r => (!r.feecategory.trim() ? 'Choose a fee category' : !r.feeitem.trim() ? 'Choose a fee item' : r.amount === '' || !Number.isFinite(Number(r.amount)) || Number(r.amount) < 0 ? 'Enter an amount' : '');
  const dupes = draft.items.map((r, i) => draft.items.findIndex(x => x.feecategory.trim().toLowerCase() === r.feecategory.trim().toLowerCase() && x.feeitem.trim().toLowerCase() === r.feeitem.trim().toLowerCase()) !== i);
  const problems = [!draft.name.trim() && 'Enter a structure name', !draft.items.length && 'Add at least one fee item', ...draft.items.map((r, i) => (rowError(r) ? `Row ${i + 1}: ${rowError(r)}` : dupes[i] ? `Row ${i + 1}: this fee item is already in the structure` : ''))].filter(Boolean);
  const save = async () => {
    setBusy(true); setError('');
    try {
      const r = await post('/structures/save', { ...draft, items: draft.items.map(x => ({ ...x, amount: Number(x.amount) })) });
      onSaved(r.data.data, r.data.synced);
    } catch (e) { setError(msg(e, 'Unable to save the structure')); } finally { setBusy(false); }
  };
  const total = itemsTotal(draft.items);
  const byCategory = Object.entries(draft.items.reduce((m, r) => { if (r.feecategory.trim()) m[r.feecategory.trim()] = (m[r.feecategory.trim()] || 0) + (Number(r.amount) || 0); return m; }, {}));
  return (
    <Dialog open={open} onClose={busy ? undefined : onClose} fullWidth maxWidth="lg" PaperProps={paper}>
      <FieldTheme><Box sx={inputScope}>
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1.5, pb: 1 }}>
          <Badge icon={ReceiptLong} color={C.structure} size={42} />
          <Box sx={{ flex: 1 }}><Typography component="div" sx={{ fontWeight: 800, fontSize: '20px !important' }}>{structure ? 'Edit fee structure' : 'New fee structure'}</Typography>
            <Typography component="div" variant="body2" color="text.secondary">Add each fee item with its fee category and amount.{structure ? ' Saving updates the fees of every program it is assigned to.' : ''}</Typography></Box>
          <IconButton onClick={onClose} disabled={busy} aria-label="Close"><Close /></IconButton>
        </DialogTitle>
        <DialogContent dividers sx={{ bgcolor: '#f8fafc' }}>
          <Stack spacing={2.5}>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '2fr 3fr auto' }, gap: 2, alignItems: 'center', p: 2, borderRadius: '16px', bgcolor: '#fff', border: '1px solid #e6eaf2' }}>
              <TextField label="Structure name" required value={draft.name} onChange={e => set({ name: e.target.value })} placeholder="e.g. UG regular 2026" />
              <TextField label="Description" value={draft.description} onChange={e => set({ description: e.target.value })} />
              <FormControlLabel control={<Switch checked={draft.active === 'Yes'} onChange={e => set({ active: e.target.checked ? 'Yes' : 'No' })} />} label={draft.active === 'Yes' ? 'Active' : 'Inactive'} />
            </Box>
            <Box sx={{ p: 2, borderRadius: '16px', bgcolor: '#fff', border: '1px solid #e6eaf2' }}>
              <Stack direction="row" alignItems="center" sx={{ mb: 1.5 }}>
                <Typography component="div" sx={{ fontWeight: 800, flex: 1 }}>Fee items <Chip size="small" label={draft.items.length} sx={{ ml: 0.5 }} /></Typography>
                <Button startIcon={<Add />} onClick={() => set({ items: [...draft.items, blankRow()] })}>Add fee item</Button>
              </Stack>
              <Stack spacing={1.25}>
                {draft.items.map((r, i) => (
                  <Box key={i} sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '28px 1fr 1fr 180px 40px' }, gap: 1.25, alignItems: 'center' }}>
                    <Typography component="div" color="text.secondary" fontWeight={700} sx={{ display: { xs: 'none', md: 'block' } }}>{i + 1}</Typography>
                    <Autocomplete freeSolo options={options.feecategories || []} inputValue={r.feecategory} onInputChange={(_, v) => setRow(i, { feecategory: v })}
                      renderInput={p => <TextField {...p} label="Fee category" required inputProps={{ ...p.inputProps, 'aria-label': `Fee category row ${i + 1}` }} />} />
                    <Autocomplete freeSolo options={options.feeitems || []} inputValue={r.feeitem} onInputChange={(_, v) => setRow(i, { feeitem: v })}
                      renderInput={p => <TextField {...p} label="Fee item" required error={dupes[i]} helperText={dupes[i] ? 'Already in this structure' : ''} inputProps={{ ...p.inputProps, 'aria-label': `Fee item row ${i + 1}` }} />} />
                    <TextField label="Amount" required type="number" value={r.amount} onChange={e => setRow(i, { amount: e.target.value })} inputProps={{ min: 0, step: '0.01', 'aria-label': `Amount row ${i + 1}` }}
                      InputProps={{ startAdornment: <InputAdornment position="start">₹</InputAdornment> }} />
                    <Tooltip title="Remove"><span><IconButton onClick={() => set({ items: draft.items.filter((_, k) => k !== i) })} disabled={draft.items.length === 1} aria-label={`Remove row ${i + 1}`}><DeleteOutline /></IconButton></span></Tooltip>
                  </Box>
                ))}
              </Stack>
              <Typography component="div" variant="caption" color="text.secondary" sx={{ mt: 1.5 }}>Fee categories and items are suggested from Fee category master and Fee item master; you can also type a new one.</Typography>
            </Box>
            <Box sx={{ display: 'flex', gap: 1.25, flexWrap: 'wrap', alignItems: 'center', p: 2, borderRadius: '16px', color: '#fff', background: `linear-gradient(120deg, ${C.structure}, #7c3aed)` }}>
              <Box sx={{ flex: 1, minWidth: 180 }}><Typography component="div" variant="caption" sx={{ opacity: 0.85 }}>Structure total</Typography><Typography component="div" sx={{ fontSize: '28px !important', fontWeight: 800 }}>{inr(total)}</Typography></Box>
              {byCategory.map(([k, v]) => <Box key={k} sx={{ px: 1.5, py: 0.75, borderRadius: '12px', bgcolor: 'rgba(255,255,255,.15)' }}><Typography component="div" variant="caption" sx={{ opacity: 0.85 }}>{k}</Typography><Typography component="div" fontWeight={800}>{inr(v)}</Typography></Box>)}
            </Box>
            {error && <Alert severity="error">{error}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          {problems.length > 0 && <Typography component="div" variant="body2" color="warning.main" sx={{ flex: 1 }}><Warning sx={{ fontSize: 16, verticalAlign: 'text-bottom', mr: 0.5 }} />{problems[0]}{problems.length > 1 ? ` (+${problems.length - 1} more)` : ''}</Typography>}
          <Button onClick={onClose} disabled={busy}>Cancel</Button>
          <Button variant="contained" onClick={save} disabled={busy || problems.length > 0} sx={{ borderRadius: '10px', px: 3 }}>{busy ? 'Saving…' : 'Save structure'}</Button>
        </DialogActions>
      </Box></FieldTheme>
    </Dialog>
  );
}

/* ---------- assign dialog ---------- */
export function AssignDialog({ open, structure, options, year, onClose, onChanged, onLists }) {
  const [adding, setAdding] = useState(''), categoryList = options.categories || CATEGORIES;
  const closeAdd = useCallback(() => setAdding(''), []);
  // A new quota or category is added to the list and chosen at once.
  const added = useCallback(d => {
    const has = v => d.added.some(a => a.toLowerCase() === v.toLowerCase());
    onLists?.(d); setAdding(''); setDone('');
    setForm(f => (adding === 'quota' ? { ...f, quota: d.quotas.find(has) || f.quota } : { ...f, categories: d.categories.filter(c => f.categories.includes(c) || has(c)) }));
  }, [adding, onLists]);
  const [form, setForm] = useState({ academicyear: year, programs: [], semesters: [], categories: [], quota: null, replace: false });
  const [preview, setPreview] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState(''), [done, setDone] = useState('');
  const [rows, setRows] = useState([]), [picked, setPicked] = useState([]), [revision, setRevision] = useState(0);
  useEffect(() => { if (open) { setForm({ academicyear: year, programs: [], semesters: [], categories: [], quota: null, replace: false }); setPreview(null); setError(''); setDone(''); setPicked([]); } }, [open, year]);
  useEffect(() => {
    if (!open || !structure) return undefined;
    const c = new AbortController();
    get('/assignments', { structureid: structure._id }, c.signal).then(r => setRows(r.data.data || [])).catch(() => {});
    return () => c.abort();
  }, [open, structure, revision]);
  const programs = useMemo(() => (options.programs || []).filter(p => p.year === form.academicyear), [options.programs, form.academicyear]);
  const semesterChoices = useMemo(() => {
    if (!form.programs.length) return [];
    const configured = (options.semesters || []).filter(s => s.academicyear === form.academicyear && form.programs.some(p => String(p._id) === String(s.programid))).map(s => s.semester);
    return sortSem(configured.length ? configured : options.semesterOptions || []);
  }, [options.semesters, options.semesterOptions, form.academicyear, form.programs]);
  const body = useMemo(() => ({ structureid: structure?._id, academicyear: form.academicyear, programids: form.programs.map(p => p._id), semesters: form.semesters, categories: form.categories, quota: form.quota || '' }), [structure, form]);
  const ready = structure && form.academicyear && form.programs.length && form.semesters.length && form.categories.length && form.quota;
  useEffect(() => {
    if (!ready) { setPreview(null); return undefined; }
    let live = true;
    const t = setTimeout(() => { post('/assign/preview', body).then(r => live && setPreview(r.data)).catch(e => live && setPreview({ error: msg(e, 'Unable to check') })); }, 350);
    return () => { live = false; clearTimeout(t); };
  }, [ready, body]);
  const set = patch => { setDone(''); setForm(f => ({ ...f, ...patch })); };
  const assign = async () => {
    setBusy(true); setError('');
    try {
      const r = await post('/assign', { ...body, replace: form.replace });
      const n = r.data.counts;
      setDone(`Assigned to ${fmt(n.total)} program-semester${n.total === 1 ? '' : 's'}${n.replace ? ` (${n.replace} moved from another structure)` : ''}.${r.data.keptfees ? ` ${r.data.keptfees} older fee row(s) were kept because student ledgers already use them.` : ''}`);
      setForm(f => ({ ...f, programs: [], semesters: [], replace: false })); setRevision(v => v + 1); onChanged();
    } catch (e) { setError(msg(e, 'Unable to assign')); } finally { setBusy(false); }
  };
  const remove = async () => {
    if (!window.confirm(`Remove ${picked.length} assignment${picked.length === 1 ? '' : 's'}? Their fee rows are deleted unless student ledgers already use them.`)) return;
    setBusy(true); setError('');
    try { const r = await post('/unassign', { ids: picked }); setDone(`Removed ${r.data.removed} assignment(s).${r.data.feeskept ? ` ${r.data.feeskept} fee row(s) kept because student ledgers use them.` : ''}`); setPicked([]); setRevision(v => v + 1); onChanged(); }
    catch (e) { setError(msg(e, 'Unable to remove')); } finally { setBusy(false); }
  };
  const grouped = useMemo(() => rows.reduce((m, r) => { (m[r.academicyear] = m[r.academicyear] || []).push(r); return m; }, {}), [rows]);
  const allProgramsPicked = programs.length > 0 && form.programs.length === programs.length;
  if (!structure) return null;
  return (
    <Dialog open={open} onClose={busy ? undefined : onClose} fullWidth maxWidth="lg" PaperProps={paper}>
      <FieldTheme><Box sx={inputScope}>
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1.5, pb: 1 }}>
          <Badge icon={AccountTree} color={C.assign} size={42} />
          <Box sx={{ flex: 1 }}><Typography component="div" sx={{ fontWeight: 800, fontSize: '20px !important' }}>Assign {structure.name}</Typography>
            <Typography component="div" variant="body2" color="text.secondary">{inr(itemsTotal(structure.items))} · {structure.items.length} fee items. Students of these programs, semesters, category and quota are charged this structure.</Typography></Box>
          <IconButton onClick={onClose} disabled={busy} aria-label="Close"><Close /></IconButton>
        </DialogTitle>
        <DialogContent dividers sx={{ bgcolor: '#f8fafc' }}>
          <Stack spacing={2.5}>
            <Box sx={{ p: 2, borderRadius: '16px', bgcolor: '#fff', border: '1px solid #e6eaf2' }}>
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '220px 1fr' }, gap: 2 }}>
                <Autocomplete disableClearable options={options.years || []} value={form.academicyear || null} onChange={(_, v) => set({ academicyear: v, programs: [], semesters: [] })}
                  renderInput={p => <TextField {...p} label="Academic year" required inputProps={{ ...p.inputProps, 'aria-label': 'Assign academic year' }} />} />
                <Stack direction="row" gap={1} alignItems="flex-start">
                  <Autocomplete multiple disableCloseOnSelect sx={{ flex: 1 }} options={programs} value={form.programs} onChange={(_, v) => set({ programs: v, semesters: form.semesters })}
                    getOptionLabel={p => `${p.program} (${p.programcode})`} isOptionEqualToValue={(a, b) => String(a._id) === String(b._id)} limitTags={4}
                    noOptionsText={form.academicyear ? 'No programs for this academic year in Program master' : 'Choose the academic year first'}
                    renderOption={(props, p, { selected }) => <li {...props} key={p._id}><Checkbox size="small" checked={selected} sx={{ mr: 1 }} /><Box><Typography component="div" fontWeight={600}>{p.program}</Typography><Typography component="div" variant="caption" color="text.secondary">{p.programcode}{p.institution ? ` · ${p.institution}` : ''}</Typography></Box></li>}
                    renderInput={p => <TextField {...p} label="Programs" required placeholder={form.programs.length ? '' : 'Search programs'} inputProps={{ ...p.inputProps, 'aria-label': 'Programs' }} />} />
                  <Button sx={{ mt: 1, whiteSpace: 'nowrap' }} onClick={() => set({ programs: allProgramsPicked ? [] : programs })} disabled={!programs.length}>{allProgramsPicked ? 'Clear' : `All ${programs.length}`}</Button>
                </Stack>
              </Box>
              {form.programs.length > 0 && <Typography component="div" variant="caption" color="text.secondary" sx={{ mt: 1 }}>Program codes: {form.programs.map(p => p.programcode).join(', ')}</Typography>}
              <Box sx={{ mt: 2.25 }}>
                <Stack direction="row" alignItems="center" gap={1}><Typography component="div" fontWeight={700}>Semesters *</Typography>
                  {semesterChoices.length > 0 && <Link component="button" onClick={() => set({ semesters: form.semesters.length === semesterChoices.length ? [] : semesterChoices })}>{form.semesters.length === semesterChoices.length ? 'Clear' : 'Select all'}</Link>}</Stack>
                <Stack direction="row" gap={1} flexWrap="wrap" sx={{ mt: 1 }}>
                  {semesterChoices.length ? semesterChoices.map(s => { const on = form.semesters.includes(s); return <Chip key={s} label={`Semester ${s}`} clickable color={on ? 'primary' : 'default'} variant={on ? 'filled' : 'outlined'} onClick={() => set({ semesters: on ? form.semesters.filter(x => x !== s) : sortSem([...form.semesters, s]) })} aria-pressed={on} />; })
                    : <Typography component="div" variant="body2" color="text.secondary">Choose programs to see their semesters (from Program semester / Semester master).</Typography>}
                </Stack>
              </Box>
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2, mt: 2.25 }}>
                <Box><Stack direction="row" alignItems="center" gap={1}><Typography component="div" fontWeight={700}>Category *</Typography><AddButton kind="category" onClick={() => setAdding('category')} /></Stack>
                  <Stack direction="row" gap={1} flexWrap="wrap" sx={{ mt: 1 }}>{categoryList.map(c => { const on = form.categories.includes(c); return <Chip key={c} label={c} clickable color={on ? 'secondary' : 'default'} variant={on ? 'filled' : 'outlined'} aria-pressed={on} onClick={() => set({ categories: on ? form.categories.filter(x => x !== c) : categoryList.filter(x => x === c || form.categories.includes(x)) })} />; })}</Stack></Box>
                <Stack direction="row" gap={1} alignItems="center"><Autocomplete sx={{ flex: 1 }} options={options.quotas || []} value={form.quota} onChange={(_, v) => set({ quota: v })} noOptionsText="No quota found. Click Add quota."
                  renderInput={p => <TextField {...p} label="Quota" required inputProps={{ ...p.inputProps, 'aria-label': 'Quota' }} />} /><AddButton kind="quota" onClick={() => setAdding('quota')} /></Stack>
              </Box>
            </Box>
            {preview && !preview.error && (
              <Box sx={{ p: 2, borderRadius: '16px', bgcolor: alpha(C.assign, 0.06), border: `1px solid ${alpha(C.assign, 0.2)}` }}>
                <Stack direction="row" gap={1} flexWrap="wrap">
                  <Stat n={fmt(preview.counts.total)} label="program-semesters" color={C.assign} />
                  <Stat n={fmt(preview.counts.add)} label="new" color="#16a34a" />
                  <Stat n={fmt(preview.counts.same)} label="already this structure" color="#64748b" />
                  <Stat n={fmt(preview.counts.replace)} label="use another structure" color="#dc2626" />
                </Stack>
                {preview.counts.replace > 0 && <>
                  <Typography component="div" variant="body2" sx={{ mt: 1.5 }}>Already using another structure: {preview.conflicts.slice(0, 6).map(c => `${c.programcode} sem ${c.semester} ${c.category} (${c.structurename})`).join(', ')}{preview.counts.replace > 6 ? '…' : ''}</Typography>
                  <FormControlLabel control={<Checkbox checked={form.replace} onChange={e => set({ replace: e.target.checked })} />} label={`Replace them with ${structure.name}`} />
                </>}
              </Box>
            )}
            {preview?.error && <Alert severity="warning">{preview.error}</Alert>}
            {error && <Alert severity="error">{error}</Alert>}
            {done && <Alert severity="success">{done}</Alert>}
            <Stack direction="row" justifyContent="flex-end"><Button variant="contained" size="large" startIcon={<LibraryAddCheck />} onClick={assign}
              disabled={busy || !ready || !preview || preview.error || (preview.counts.replace > 0 && !form.replace)} sx={{ borderRadius: '12px', px: 3 }}>{busy ? 'Working…' : 'Assign structure'}</Button></Stack>

            <Box sx={{ p: 2, borderRadius: '16px', bgcolor: '#fff', border: '1px solid #e6eaf2' }}>
              <Stack direction="row" alignItems="center" sx={{ mb: 1 }}>
                <Typography component="div" fontWeight={800} sx={{ flex: 1 }}>Currently assigned <Chip size="small" label={rows.length} sx={{ ml: 0.5 }} /></Typography>
                {picked.length > 0 && <Button color="error" startIcon={<DeleteOutline />} onClick={remove} disabled={busy}>Remove {picked.length}</Button>}
              </Stack>
              {!rows.length ? <Typography component="div" variant="body2" color="text.secondary">Not assigned to any program yet.</Typography>
                : Object.entries(grouped).map(([y, list]) => (
                  <Box key={y} sx={{ mt: 1.5 }}>
                    <Typography component="div" variant="caption" fontWeight={800} color="text.secondary">{y} · {list.length}</Typography>
                    <Table size="small"><TableHead><TableRow><TableCell padding="checkbox"><Checkbox size="small" checked={list.every(r => picked.includes(r._id))} onChange={e => setPicked(p => (e.target.checked ? [...new Set([...p, ...list.map(r => r._id)])] : p.filter(id => !list.some(r => r._id === id))))} inputProps={{ 'aria-label': `Select all ${y}` }} /></TableCell>
                      <TableCell>Program</TableCell><TableCell>Semester</TableCell><TableCell>Category</TableCell><TableCell>Quota</TableCell></TableRow></TableHead>
                      <TableBody>{list.map(r => <TableRow key={r._id} hover><TableCell padding="checkbox"><Checkbox size="small" checked={picked.includes(r._id)} onChange={e => setPicked(p => (e.target.checked ? [...p, r._id] : p.filter(x => x !== r._id)))} inputProps={{ 'aria-label': `Select ${r.programcode} semester ${r.semester} ${r.category}` }} /></TableCell>
                        <TableCell>{r.program} <Typography component="span" variant="caption" color="text.secondary">({r.programcode})</Typography></TableCell><TableCell>{r.semester}</TableCell><TableCell>{r.category}</TableCell><TableCell>{r.quota}</TableCell></TableRow>)}</TableBody></Table>
                  </Box>))}
            </Box>
          </Stack>
        </DialogContent>
      </Box></FieldTheme>
      {adding && <AddNames kind={adding} have={adding === 'quota' ? options.quotas : categoryList} onClose={closeAdd} onAdded={added} />}
    </Dialog>
  );
}

/* ---------- structurewise ---------- */
const StructureCard = memo(function StructureCard({ s, onOpen }) {
  return (
    <Card elevation={0} sx={{ ...cardSx(C.structure), opacity: s.active === 'Yes' ? 1 : 0.7 }}>
      <CardActionArea onClick={() => onOpen(s._id)} sx={{ p: 2.5, height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }} aria-label={`Open ${s.name}`}>
        <Stack direction="row" gap={1.25} alignItems="flex-start">
          <Badge icon={ReceiptLong} color={C.structure} size={42} />
          <Box sx={{ flex: 1, minWidth: 0 }}><Typography component="div" fontWeight={800} noWrap>{s.name}</Typography>
            <Typography component="div" sx={{ fontSize: '22px !important', fontWeight: 800, color: C.structure }}>{inr(s.total)}</Typography></Box>
          {s.active !== 'Yes' && <Chip size="small" label="Inactive" />}
        </Stack>
        <Stack direction="row" gap={0.75} flexWrap="wrap" sx={{ mt: 1 }}>{s.categories.slice(0, 4).map(c => <Chip key={c} size="small" label={c} variant="outlined" />)}{s.categories.length > 4 && <Chip size="small" label={`+${s.categories.length - 4}`} />}</Stack>
        <Stack direction="row" gap={1} sx={{ mt: 1.75 }}>
          <Stat n={s.itemcount} label="fee items" color={C.structure} />
          <Stat n={s.programs} label="programs" color={C.program} />
          <Stat n={s.programsemesters} label="prog-semesters" color={C.assign} />
        </Stack>
        <Typography component="div" variant="caption" color="text.secondary" sx={{ mt: 1 }}>{s.years.length ? `Academic years: ${s.years.join(', ')}` : 'Not assigned yet'}</Typography>
      </CardActionArea>
    </Card>
  );
});
const StructureSearch = memo(function StructureSearch({ onChange }) {
  const [q, setQ] = useState(''); const d = useDeferredValue(q);
  useEffect(() => { onChange(d); }, [d, onChange]);
  return <TextField size="small" value={q} onChange={e => setQ(e.target.value)} placeholder="Search structures, categories or items" sx={{ width: { xs: '100%', sm: 320 } }}
    InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment>, sx: { borderRadius: '10px', bgcolor: '#fff' } }} inputProps={{ 'aria-label': 'Search structures' }} />;
});

/* ---------- programwise ---------- */
const ProgramCard = memo(function ProgramCard({ p, onOpen }) {
  const none = !p.assignments;
  return (
    <Card elevation={0} sx={cardSx(none ? '#94a3b8' : C.program)}>
      <CardActionArea onClick={() => onOpen(p.programcode)} sx={{ p: 2.5, height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }} aria-label={`Open ${p.program}`}>
        <Stack direction="row" gap={1.25}><Badge icon={School} color={none ? '#94a3b8' : C.program} size={42} />
          <Box sx={{ minWidth: 0 }}><Typography component="div" fontWeight={800} sx={{ lineHeight: 1.25 }}>{p.program}</Typography><Typography component="div" variant="caption" color="text.secondary">{p.programcode}{p.institution ? ` · ${p.institution}` : ''}</Typography></Box></Stack>
        {none ? <Alert severity="warning" icon={<Warning fontSize="small" />} sx={{ mt: 1.75, py: 0 }}>No fee structure assigned</Alert> : <>
          <Stack direction="row" gap={1} sx={{ mt: 1.75 }}><Stat n={p.semesters.length} label="semesters" color={C.program} /><Stat n={p.structures.length} label="structures" color={C.structure} /><Stat n={p.assignments} label="assignments" color={C.assign} /></Stack>
          <Typography component="div" variant="caption" color="text.secondary" sx={{ mt: 1 }}>Semesters {p.semesters.join(', ')} · {p.categories.join(', ')}</Typography></>}
      </CardActionArea>
    </Card>
  );
});
function ProgramDialog({ program, onClose, onOpenStructure, onChanged }) {
  const [picked, setPicked] = useState([]), [busy, setBusy] = useState(false), [error, setError] = useState('');
  useEffect(() => { setPicked([]); setError(''); }, [program]);
  if (!program) return null;
  const remove = async () => {
    if (!window.confirm(`Remove ${picked.length} assignment${picked.length === 1 ? '' : 's'}? Their fee rows are deleted unless student ledgers already use them.`)) return;
    setBusy(true); setError('');
    try { await post('/unassign', { ids: picked }); setPicked([]); onChanged(); } catch (e) { setError(msg(e, 'Unable to remove')); } finally { setBusy(false); }
  };
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="md" PaperProps={paper}>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}><Badge icon={School} color={C.program} size={42} />
        <Box sx={{ flex: 1 }}><Typography component="div" sx={{ fontWeight: 800, fontSize: '19px !important' }}>{program.program}</Typography><Typography component="div" variant="body2" color="text.secondary">{program.programcode} · fee structures by semester, category and quota</Typography></Box>
        <IconButton onClick={onClose} aria-label="Close"><Close /></IconButton></DialogTitle>
      <DialogContent dividers>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {!program.rows.length ? <Empty title="No fee structure assigned" text="Open Structurewise, choose a structure and use Assigned programs to assign it to this program." />
          : <Table size="small"><TableHead><TableRow><TableCell padding="checkbox" /><TableCell>Semester</TableCell><TableCell>Category</TableCell><TableCell>Quota</TableCell><TableCell>Structure</TableCell><TableCell align="right">Total</TableCell></TableRow></TableHead>
            <TableBody>{program.rows.map(r => <TableRow key={r._id} hover>
              <TableCell padding="checkbox"><Checkbox size="small" checked={picked.includes(r._id)} onChange={e => setPicked(p => (e.target.checked ? [...p, r._id] : p.filter(x => x !== r._id)))} inputProps={{ 'aria-label': `Select semester ${r.semester} ${r.category} ${r.quota}` }} /></TableCell>
              <TableCell>{r.semester}</TableCell><TableCell>{r.category}</TableCell><TableCell>{r.quota}</TableCell>
              <TableCell><Link component="button" onClick={() => onOpenStructure(r.structureid)} fontWeight={700}>{r.structurename}</Link></TableCell><TableCell align="right">{inr(r.total)}</TableCell></TableRow>)}</TableBody></Table>}
      </DialogContent>
      <DialogActions>{picked.length > 0 && <Button color="error" startIcon={<DeleteOutline />} disabled={busy} onClick={remove}>Remove {picked.length}</Button>}<Button onClick={onClose}>Close</Button></DialogActions>
    </Dialog>
  );
}

/* ---------- page ---------- */
export default function FeesDashboardAdmin() {
  const [params, setParams] = useSearchParams();
  const view = params.get('view') || '', id = params.get('id') || '', program = params.get('program') || '';
  const [options, setOptions] = useState({}), [year, setYear] = useState(params.get('year') || '');
  const [summary, setSummary] = useState(null), [structures, setStructures] = useState(null), [programs, setPrograms] = useState(null);
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [revision, setRevision] = useState(0), [desk, setDesk] = useState({}), [toast, setToast] = useState('');
  const [editing, setEditing] = useState(null), [assigning, setAssigning] = useState(false), [search, setSearch] = useState('');
  const go = useCallback(next => {
    const p = new URLSearchParams(); const all = { year, ...next };
    for (const k of ['year', 'view', 'id', 'program', 'report', 'embedded']) { const v = k === 'embedded' ? params.get('embedded') : all[k]; if (v) p.set(k, v); }
    setParams(p);
  }, [params, setParams, year]);
  const refresh = useCallback(() => setRevision(v => v + 1), []), [optionTurn, setOptionTurn] = useState(0);
  // After a quota or category is added, the dropdowns show it without reloading the page.
  const listsChanged = useCallback(() => { refresh(); setOptionTurn(t => t + 1); }, [refresh]), onLists = useCallback(({ quotas, categories }) => { setOptions(o => ({ ...o, quotas, categories })); refresh(); }, [refresh]);

  useEffect(() => {
    const c = new AbortController();
    get('/options', {}, c.signal).then(r => { setOptions(r.data); if (!year && r.data.years?.length) setYear(r.data.years[0]); })
      .catch(e => { if (!c.signal.aborted) setError(msg(e, 'Unable to load fee setup')); });
    return () => c.abort();
  }, [optionTurn]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const c = new AbortController(); setBusy(true); setError('');
    Promise.all([get('/summary', year ? { academicyear: year } : {}, c.signal), get('/structures', {}, c.signal), year ? get('/programwise', { academicyear: year }, c.signal) : Promise.resolve({ data: { data: [] } })])
      .then(([s, st, pw]) => { setSummary(s.data); setStructures(st.data.data || []); setPrograms(pw.data.data || []); })
      .catch(e => { if (!c.signal.aborted) setError(msg(e, 'Unable to load the fees dashboard')); })
      .finally(() => { if (!c.signal.aborted) setBusy(false); });
    return () => c.abort();
  }, [year, revision]);

  // Extra figures only: the dashboard still opens if they cannot be loaded.
  useEffect(() => { const c = new AbortController(); get('/desk/summary', {}, c.signal).then(r => setDesk(r.data || {})).catch(() => {}); return () => c.abort(); }, [revision]);
  const structure = structures?.find(s => String(s._id) === id);
  const prog = programs?.find(p => p.programcode === program);
  const shown = useMemo(() => { const q = search.trim().toLowerCase(); return (structures || []).filter(s => !q || [s.name, s.description, ...s.items.map(i => `${i.feecategory} ${i.feeitem}`)].some(v => String(v || '').toLowerCase().includes(q))); }, [structures, search]);
  const openStructure = useCallback(sid => go({ view: 'structure', id: String(sid) }), [go]);
  const openProgram = useCallback(code => go({ view: 'programs', program: code }), [go]);
  const onSaved = (s, synced) => { setEditing(null); refresh(); setToast(`Saved ${s.name}${synced?.assignments ? ` and updated fees for ${synced.assignments} assignment(s)` : ''}`); if (!id) go({ view: 'structure', id: String(s._id) }); };
  const del = async () => {
    if (!window.confirm(`Delete fee structure ${structure.name}?`)) return;
    try { await post('/structures/delete', { id: structure._id }); setToast('Structure deleted'); go({ view: 'structures' }); refresh(); } catch (e) { setError(msg(e, 'Unable to delete')); }
  };
  const COLLECT = ['collect', 'counter', 'ledger', 'ledger-credit', 'ledger-advanced', ...MISC], OWN = [...LEDGER_MAP, ...REFUND, ...PDC, ...CHEQUES, ...TRANSFER, ...AWARDS, 'receipt-settings'], credit = summary?.credit;
  const crumbs = [['Fees dashboard', {}], view && !COLLECT.includes(view) && view !== 'dates' && !CREDIT.includes(view) && !OWN.includes(view) && !isReportView(view) && ['Fees setup', { view: 'setup' }],
    view === 'dates' && ['Fees date setup', { view: 'dates' }], COLLECT.includes(view) && ['Fee collection', { view: 'collect' }],
    COLLECT.includes(view) && view !== 'collect' && ['Counter fee', { view: 'counter' }], view === 'ledger' && ['Fees from ledger', { view: 'ledger' }], view === 'ledger-credit' && ['Counter fee with credit', { view: 'ledger-credit' }], view === 'ledger-advanced' && ['Advanced fee collection', { view: 'ledger-advanced' }],
    ...creditCrumbs(view), ...miscCrumbs(view), ...refundCrumbs(view), ...pdcCrumbs(view), ...chequeCrumbs(view), ...transferCrumbs(view), ...awardCrumbs(view), ...admissionFeeCrumbs(view), ...advancedCrumbs(view), ...listCrumbs(view), ...ledgerCrumbs(view, id), view === 'receipt-settings' && ['Fees receipt settings', { view }],
    (view === 'structures' || view === 'structure') && ['Structurewise', { view: 'structures' }], view === 'structure' && structure && [structure.name, { view: 'structure', id }],
    view === 'programs' && ['Programwise', { view: 'programs' }], ...(isReportView(view) ? reportCrumbs(view, params.get('report')) : [])].filter(Boolean);
  const unassigned = programs?.filter(p => !p.assignments).length;

  return (
    <MenuPageShell title="Fees dashboard admin">
      <Stack spacing={3} sx={{ p: { xs: 2, md: 3 }, minWidth: 0, ...tableFix }}>
        <Box sx={{ borderRadius: '22px', p: { xs: 2.5, md: 3.5 }, color: '#fff', position: 'relative', overflow: 'hidden', background: 'linear-gradient(120deg, #064e3b, #0f766e 50%, #4f46e5)' }}>
          <Box sx={{ position: 'absolute', right: -70, top: -70, width: 240, height: 240, borderRadius: '50%', bgcolor: 'rgba(255,255,255,.07)' }} />
          <Stack direction={{ xs: 'column', lg: 'row' }} justifyContent="space-between" gap={2} sx={{ position: 'relative' }}>
            <Box>
              <Typography component="div" sx={{ opacity: 0.85 }}>Welcome back{global1.name ? `, ${global1.name}` : ''}</Typography>
              <Typography component="div" sx={{ fontSize: { xs: '24px !important', md: '30px !important' }, fontWeight: 800 }}>Fees dashboard</Typography>
              <Typography component="div" sx={{ opacity: 0.85 }}>Fee structures, dates, collection and reports in one place.</Typography>
              <Autocomplete sx={{ mt: 2, maxWidth: 260, '& .MuiOutlinedInput-root': { bgcolor: 'rgba(255,255,255,.95)', borderRadius: '12px' } }} size="small" disableClearable options={options.years || []} value={year || null} onChange={(_, v) => { setYear(v); go({ year: v, ...(isReportView(view) ? { view, report: params.get('report') } : {}) }); }}
                renderInput={p => <TextField {...p} placeholder="Academic year" inputProps={{ ...p.inputProps, 'aria-label': 'Academic year' }} />} />
            </Box>
            {summary && <Stack direction="row" gap={1.25} flexWrap="wrap" alignSelf={{ lg: 'center' }}>
              {[['Structures', summary.structures], ['Programs with fees', summary.programs], ['Program-semesters', summary.programsemesters], ['Programs without fees', summary.unassignedprograms ?? '–']].map(([l, n]) => (
                <Box key={l} sx={{ px: 2, py: 1.25, borderRadius: '14px', bgcolor: 'rgba(255,255,255,.14)', minWidth: 112 }}><Typography component="div" sx={{ fontSize: '26px !important', fontWeight: 800 }}>{typeof n === 'number' ? fmt(n) : n}</Typography><Typography component="div" variant="caption" sx={{ opacity: 0.9 }}>{l}{year && l !== 'Structures' ? ` · ${year}` : ''}</Typography></Box>))}
            </Stack>}
          </Stack>
        </Box>

        <Stack direction="row" alignItems="center" gap={1}>
          <Breadcrumbs sx={{ flex: 1 }}>{crumbs.map(([label, next], i) => (i < crumbs.length - 1 ? <Link key={label} component="button" underline="hover" onClick={() => go(next)} sx={{ fontWeight: 600 }}>{label}</Link> : <Typography key={label} fontWeight={700} color="text.primary">{label}</Typography>))}</Breadcrumbs>
          {!isReportView(view) && <Tooltip title="Refresh"><span><IconButton onClick={refresh} disabled={busy}><Refresh /></IconButton></span></Tooltip>}
        </Stack>
        {busy && <LinearProgress sx={{ borderRadius: 2 }} />}
        {error && <Alert severity="error" action={<Button onClick={refresh}>Retry</Button>}>{error}</Alert>}

        {!view && summary && <Grid min={340}>
          <BigBox icon={Settings} color={C.setup} title="Fees setup" text="Fee structures (fee category, fee item, amount) and where they apply, plus the application fee, entrance test fee and provisional admission fee."
            stats={[[fmt(summary.structures), 'structures'], [fmt(summary.active), 'active'], [fmt(summary.programsemesters), 'program-semesters', C.assign], [summary.unassignedprograms ?? '–', 'programs without fees', '#dc2626']]} action="Open fees setup" onClick={() => go({ view: 'setup' })} />
          <BigBox icon={EventAvailable} color="#b45309" title="Fees date setup" text={`When each program-semester of ${year || 'the year'} can pay, and the late fine after the last date.`}
            stats={[[fmt(summary.dates?.total), 'date setups'], [fmt(summary.dates?.open), 'open now', '#16a34a'], [fmt(summary.dates?.fine), 'fine applies', '#dc2626'], [fmt(summary.dates?.missing), 'assigned but no dates', '#64748b']]} action="Open fees date setup" onClick={() => go({ view: 'dates' })} />
          <BigBox icon={PointOfSale} color="#0f766e" title="Fee collection" text="Collect fees at the counter. Missing semester ledgers are created and late fines added automatically."
            stats={[[fmt(summary.collection?.receipts), 'counter receipts today'], [inr(summary.collection?.amount), 'collected today', '#16a34a']]} action="Open fee collection" onClick={() => go({ view: 'collect' })} />
          <BigBox icon={Assessment} color="#4338ca" title="Fees reports" text="Collection, dues, student ledger and fee configuration reports with charts, Excel and print."
            stats={[[REPORTS.length, 'reports from ledger'], [2, 'sections', '#0f766e'], ['New', 'receipt search', '#4f46e5']]} action="Open fees reports" onClick={() => go({ view: 'reports' })} />
          <BigBox icon={Savings} color="#7c3aed" title="Credit ledger" text="Ad hoc and advance money of students, kept apart from the fees ledger until it is used for a fee."
            stats={[[inr(credit?.available), 'credit available', '#16a34a'], [fmt(credit?.count), 'credits'], [fmt(credit?.utilized), 'utilized', '#64748b'], [fmt(credit?.onholdcount), 'on hold', '#b45309']]} action="Open credit ledger" onClick={() => go({ view: 'credit' })} />
          <BigBox icon={EmojiEvents} color="#a21caf" title="Scholarships and concessions" text="Decide who gets a scholarship or a fee concession, apply it to existing and new students, and print grant letters."
            stats={[[inr(desk.awards?.scholarship?.amount), 'scholarships', '#7c3aed'], [inr(desk.awards?.concession?.amount), 'concessions', '#0f766e'], [fmt((desk.awards?.scholarship?.rules || 0) + (desk.awards?.concession?.rules || 0)), 'active']]} action="Open scholarships and concessions" onClick={() => go({ view: 'awards' })} />
          <BigBox icon={CurrencyExchange} color="#be123c" title="Refund and cancellation" text="Refund fees through an approval workflow, cancel wrong receipts and cancel admissions."
            stats={[[fmt(desk.refunds?.waiting?.count), 'refunds waiting', '#b45309'], [inr(desk.refunds?.paid?.amount), 'refunded', '#16a34a'], [fmt(desk.refunds?.cancelled), 'receipts cancelled'], [fmt(desk.admission?.students), 'admissions cancelled']]} action="Open refund and cancellation" onClick={() => go({ view: 'refundcancel' })} />
          <BigBox icon={SwapHoriz} color="#4338ca" title="Program transfer" text="Move a student to another program: carry forward what they paid as credit, close the old fees and load the new ones."
            stats={[[fmt(desk.transfer?.count), 'transfers'], [inr(desk.transfer?.carried), 'carried forward', '#16a34a']]} action="Open program transfer" onClick={() => go({ view: 'transfer' })} />
          <BigBox icon={LibraryAddCheck} color="#0e7490" title="Cheque reconciliation" text="Cheques taken at the fee counters: deposit reminders, accept by hand, or match them with the bank statement."
            stats={[[fmt(desk.cheques?.held?.count), 'cheques held'], [inr(desk.cheques?.held?.amount), 'waiting'], [fmt((desk.cheques?.alerts || []).filter(b => ['overdue', 'today'].includes(b.key)).reduce((t, b) => t + b.count, 0)), 'to deposit now', '#dc2626']]} action="Open cheque reconciliation" onClick={() => go({ view: 'cheques' })} />
          <BigBox icon={EventNote} color="#b45309" title="PDC" text="Post-dated cheques: accept them against fees, get alerts before their date, and mark them as realised."
            stats={[[fmt(desk.pdc?.pending?.count), 'pending'], [inr(desk.pdc?.pending?.amount), 'pending amount'], [fmt((desk.pdc?.alerts || []).reduce((t, b) => t + b.count, 0)), 'need attention', '#dc2626']]} action="Open PDC" onClick={() => go({ view: 'pdc' })} />
          <LedgerMapBox revision={revision} go={go} />
          <BigBox icon={Tune} color="#c2410c" title="Fees receipt settings" text="Choose the receipt columns and their headings, add terms and conditions, and set the receipt number format."
            stats={[[4, 'settings'], [fmt(summary.collection?.receipts), 'receipts today', '#0f766e']]} action="Open receipt settings" onClick={() => go({ view: 'receipt-settings' })} />
        </Grid>}

        {isReportView(view) && <FeesReports view={view} report={params.get('report')} year={year} go={go} onToast={setToast} />}

        {view === 'dates' && <FeesDateSetup options={options} year={year} onChanged={refresh} onToast={setToast} />}

        {view === 'collect' && summary && <Grid min={340}>
          <BigBox icon={Storefront} color="#0f766e" title="Counter fee" text="Collect fees across the counter in cash, UPI, card, NEFT, RTGS or cheque, with a receipt. A cheque changes the ledger only after it is realised."
            stats={[[fmt(summary.collection?.receipts), 'receipts today'], [inr(summary.collection?.amount), 'collected today', '#16a34a']]} action="Open counter fee" onClick={() => go({ view: 'counter' })} />
        </Grid>}

        {view === 'counter' && <Grid min={340}>
          <BigBox icon={ReceiptLong} color="#4f46e5" title="Fees from ledger" text="Pick a student and semester. If the student ledger has no entries for it, the ledger is created from the fee configuration first; the late fine is added from Fees date setup."
            stats={[[fmt(summary?.dates?.withfines), 'setups with fines', '#b45309'], [fmt(summary?.structures), 'fee structures', C.structure]]} action="Open fees from ledger" onClick={() => go({ view: 'ledger' })} />
          <BigBox icon={AccountBalanceWallet} color="#7c3aed" title="Counter fee with credit" text="The same collection screen, with the student’s credit ledger balance taken off the amount to collect."
            stats={[[inr(credit?.available), 'credit available', '#16a34a'], [inr(credit?.used), 'used so far']]} action="Open counter fee with credit" onClick={() => go({ view: 'ledger-credit' })} />
          <BigBox icon={AccountTree} color="#0f766e" title="Advanced fee collection" text="Counter fee with credit, where the ledger is created from Assign structure advanced. Choose which details must match. A cheque gets a receipt at once."
            stats={[[6, 'match fields'], [inr(credit?.available), 'credit available', '#16a34a']]} action="Open advanced fee collection" onClick={() => go({ view: 'ledger-advanced' })} />
          <BigBox icon={Extension} color="#0369a1" title="Miscellaneous fees" text="ID cards, certificates, fines and other fees, from students or from people who are not in the system yet, with a report."
            stats={[[inr(desk.misc?.today), 'collected today', '#16a34a'], [fmt(desk.misc?.count), 'receipts']]} action="Open miscellaneous fees" onClick={() => go({ view: 'misc' })} />
        </Grid>}

        {MISC.includes(view) && <MiscFees view={view} go={go} options={options} stats={desk.misc} onChanged={refresh} />}
        {REFUND.includes(view) && <RefundDesk view={view} go={go} stats={desk.refunds} admission={desk.admission} onChanged={refresh} onToast={setToast} />}
        {AWARDS.includes(view) && <FeeAwardsDesk view={view} year={year} go={go} options={options} stats={desk.awards} onChanged={refresh} onToast={setToast} />}
        {TRANSFER.includes(view) && <ProgramTransferDesk view={view} go={go} options={options} stats={desk.transfer} onChanged={refresh} onToast={setToast} />}
        {CHEQUES.includes(view) && <ChequeDesk view={view} go={go} stats={desk.cheques} status={id} onChanged={refresh} />}
        {PDC.includes(view) && <PdcDesk view={view} go={go} options={options} stats={desk.pdc} status={id} onChanged={refresh} />}
        {view === 'receipt-settings' && <FeeReceiptSettingsPage embedded />}
        {!view && <ChequePrompt alerts={desk.cheques?.alerts} go={go} />}
        {!view && <PdcPrompt alerts={desk.pdc?.alerts} go={go} />}

        {view === 'ledger' && <FeesFromLedger key="plain" options={options} onPosted={refresh} />}
        {view === 'ledger-credit' && <FeesFromLedger key="credit" options={options} onPosted={refresh} withCredit />}
        {view === 'ledger-advanced' && <FeesFromLedger key="advanced" options={options} onPosted={refresh} withCredit advanced />}
        {CREDIT.includes(view) && <CreditLedger view={view} go={go} options={options} status={params.get('id') || ''} onChanged={refresh} onToast={setToast} />}

        {view === 'setup' && structures && <Grid min={340}>
          <BigBox icon={ReceiptLong} color={C.structure} title="Structurewise" text="Every fee structure with its total and where it is assigned. Add a new structure here."
            stats={[[fmt(structures.length), 'structures'], [fmt(structures.reduce((t, s) => t + s.itemcount, 0)), 'fee items'], [fmt(structures.filter(s => !s.assignments).length), 'not assigned', '#dc2626']]} action="Open structurewise" onClick={() => go({ view: 'structures' })} />
          <BigBox icon={School} color={C.program} title="Programwise" text={`Programs of ${year || 'the academic year'} with the structures assigned to each semester, category and quota.`}
            stats={[[fmt(programs?.length), 'programs'], [fmt(programs?.filter(p => p.assignments).length), 'with fees', '#16a34a'], [fmt(unassigned), 'without fees', '#dc2626']]} action="Open programwise" onClick={() => go({ view: 'programs' })} />
          <AdvancedBox revision={revision} go={go} />
          <ListsBox revision={revision} go={go} />
          <AdmissionFeeBoxes year={year} revision={revision} go={go} />
        </Grid>}
        {LEDGER_MAP.includes(view) && <FeeLedgerMapping key={view} view={view} id={id} go={go} onToast={setToast} />}
        {view === FEE_LISTS && <FeeDropdowns onChanged={listsChanged} onToast={setToast} />}
        {view === ASSIGN_ADVANCED && <AssignStructureAdvanced structureid={id} year={year} go={go} onChanged={refresh} onToast={setToast} />}
        {ADMISSION_FEES.includes(view) && <AdmissionFeesDesk key={view} view={view} year={year} onChanged={refresh} onToast={setToast} />}

        {view === 'structures' && structures && <>
          <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ sm: 'center' }} gap={1.5}>
            <Box sx={{ flex: 1 }}><Typography component="div" sx={{ fontWeight: 800, fontSize: '22px !important' }}>Fee structures</Typography><Typography component="div" variant="body2" color="text.secondary">Click a structure to edit it or assign it to programs.</Typography></Box>
            <StructureSearch onChange={setSearch} />
          </Stack>
          <Grid min={290}>
            <Card elevation={0} sx={{ ...cardSx(C.structure), borderStyle: 'dashed', bgcolor: alpha(C.structure, 0.03) }}>
              <CardActionArea onClick={() => setEditing({})} sx={{ p: 3, height: '100%', minHeight: 200, display: 'flex', flexDirection: 'column', gap: 1 }} aria-label="New fee structure">
                <Avatar sx={{ width: 56, height: 56, bgcolor: C.structure }}><Add fontSize="large" /></Avatar>
                <Typography component="div" fontWeight={800} color={C.structure}>New fee structure</Typography>
                <Typography component="div" variant="body2" color="text.secondary" textAlign="center">Fee category, fee item and amount</Typography>
              </CardActionArea>
            </Card>
            {shown.map(s => <StructureCard key={s._id} s={s} onOpen={openStructure} />)}
          </Grid>
          {!structures.length && <Empty title="No fee structures yet" text="Create the first structure with New fee structure. Fee categories and items come from Fee category master and Fee item master." />}
        </>}

        {view === 'structure' && structures && (structure ? <>
          <Stack direction="row" alignItems="center" gap={1}>
            <Box sx={{ flex: 1 }}><Typography component="div" sx={{ fontWeight: 800, fontSize: '22px !important' }}>{structure.name} {structure.active !== 'Yes' && <Chip size="small" label="Inactive" />}</Typography>
              {structure.description && <Typography component="div" variant="body2" color="text.secondary">{structure.description}</Typography>}</Box>
            <Button color="error" startIcon={<DeleteOutline />} onClick={del} disabled={structure.assignments > 0} title={structure.assignments ? 'Remove its assignments first' : ''}>Delete</Button>
          </Stack>
          <Grid min={360}>
            <Card elevation={0} sx={cardSx(C.structure)}>
              <CardActionArea onClick={() => setEditing(structure)} sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }} aria-label="Fee structure">
                <Stack direction="row" gap={1.5} alignItems="center"><Badge icon={Inventory2Outlined} color={C.structure} />
                  <Box sx={{ flex: 1 }}><Typography component="div" sx={{ fontWeight: 800, fontSize: '19px !important' }}>Fee structure</Typography><Typography component="div" variant="body2" color="text.secondary">{structure.itemcount} fee items</Typography></Box>
                  <Typography component="div" sx={{ fontSize: '24px !important', fontWeight: 800, color: C.structure }}>{inr(structure.total)}</Typography></Stack>
                <Table size="small" sx={{ mt: 2 }}><TableHead><TableRow><TableCell>Fee category</TableCell><TableCell>Fee item</TableCell><TableCell align="right">Amount</TableCell></TableRow></TableHead>
                  <TableBody>{structure.items.slice(0, 8).map((i, k) => <TableRow key={k}><TableCell>{i.feecategory}</TableCell><TableCell>{i.feeitem}</TableCell><TableCell align="right">{inr(i.amount)}</TableCell></TableRow>)}
                    {structure.items.length > 8 && <TableRow><TableCell colSpan={3}><Typography component="div" variant="caption" color="text.secondary">+{structure.items.length - 8} more</Typography></TableCell></TableRow>}</TableBody></Table>
                <Go color={C.structure}>Edit structure</Go>
              </CardActionArea>
            </Card>
            <BigBox icon={AccountTree} color={C.assign} title="Assigned programs" label="Assigned programs" text="Academic years, programs, semesters, categories and quotas that use this structure."
              stats={[[structure.programs, 'programs', C.program], [structure.programsemesters, 'program-semesters'], [structure.assignments, 'assignments'], [structure.years.length, 'academic years', '#64748b']]}
              action="Assign to programs" onClick={() => setAssigning(true)} />
            <AdvancedBox revision={revision} go={go} structure={structure} />
          </Grid>
        </> : <Empty title="Structure not found" text="It may have been deleted." action={<Button onClick={() => go({ view: 'structures' })}>Back to structures</Button>} />)}

        {view === 'programs' && programs && <>
          <Box><Typography component="div" sx={{ fontWeight: 800, fontSize: '22px !important' }}>Programs · {year}</Typography><Typography component="div" variant="body2" color="text.secondary">{fmt(unassigned)} of {fmt(programs.length)} programs have no fee structure. Click a program for its semesters.</Typography></Box>
          {programs.length ? <Grid min={290}>{programs.map(p => <ProgramCard key={p.programcode} p={p} onOpen={openProgram} />)}</Grid>
            : <Empty title={`No programs for ${year}`} text="Programs come from Program master for the selected academic year." />}
        </>}

        <StructureEditor open={editing !== null} structure={editing?._id ? editing : null} options={options} onClose={() => setEditing(null)} onSaved={onSaved} />
        <AssignDialog open={assigning} structure={structure} options={options} year={year} onClose={() => setAssigning(false)} onChanged={refresh} onLists={onLists} />
        {prog && <ProgramDialog program={prog} onClose={() => go({ view: 'programs' })} onOpenStructure={openStructure} onChanged={refresh} />}
        <Snackbar open={!!toast} autoHideDuration={4500} onClose={() => setToast('')} message={toast} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }} />
      </Stack>
    </MenuPageShell>
  );
}
