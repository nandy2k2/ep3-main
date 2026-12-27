import React, { memo, useMemo, useState } from 'react';
import { Alert, Autocomplete, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, MenuItem, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { Add, CalendarMonthOutlined, CheckCircle, Close, DeleteOutline, Download, ErrorOutline, FilterAltOutlined, PlayArrowRounded, Save, Tune, UploadFile } from '@mui/icons-material';
import * as XLSX from 'xlsx';
import ep1 from '../api/ep1';
import global1 from './global1';

// Shared controls for Financial Accounting & Statements, Budgeting & Budgetary Control and Cost Accounting & Cost Centres.
export const api = async (module, view, path, data, signal) => (await ep1({ url: `/api/v2/fin-ledger/${module}/${view}${path}`, method: data === undefined ? 'get' : 'post', data, signal, headers: { Authorization: 'Bearer ' + global1.token } })).data;
export const money = value => Number(value || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const errorText = err => err?.response?.data?.message || err?.message || 'Something went wrong';
const defaultTheme = { hero: 'linear-gradient(120deg, #1d4ed8, #4338ca 55%, #9333ea)', from: '#1d4ed8', to: '#4338ca', main: '#2563eb', soft: alpha('#2563eb', 0.08) };
export const inputSx = { '& .MuiOutlinedInput-root': { borderRadius: '10px', bgcolor: 'background.paper', transition: 'box-shadow .15s', '&.Mui-focused': { boxShadow: '0 0 0 3px rgba(37,99,235,0.14)' } }, '& .MuiInputLabel-root': { fontWeight: 600 } };
const ghostSx = theme => ({ fontWeight: 700, borderRadius: '10px', px: 1.75, color: theme.main, border: '1px solid', borderColor: alpha(theme.main, 0.35), bgcolor: 'background.paper', '&:hover': { bgcolor: alpha(theme.main, 0.06), borderColor: theme.main } });
const solidSx = theme => ({ fontWeight: 700, borderRadius: '10px', px: 2.5, bgcolor: theme.main, boxShadow: 'none', '&:hover': { bgcolor: theme.from, boxShadow: `0 6px 16px ${alpha(theme.main, 0.25)}` }, '&.Mui-disabled': { bgcolor: alpha(theme.main, 0.25), color: '#fff' } });
// Mirrors fieldError() in backend-main/services/finLedgerValidation.js; the rules arrive with each field from /meta.
export function fieldError(field, value) {
  const empty = value === '' || value === undefined || value === null;
  if (empty) return field.required ? `${field.label.replace(/ \(.*\)$/, '')} is required` : '';
  if (field.type === 'number') {
    const n = Number(value);
    if (!Number.isFinite(n)) return 'Must be a number';
    if (!field.signed && n < 0) return 'Cannot be negative';
    if (field.integer && !Number.isInteger(n)) return 'Must be a whole number';
    if (field.min !== undefined && n < field.min && !(n === 0 && !field.required)) return `Must be at least ${field.min}`;
    if (field.max !== undefined && n > field.max) return `Must be at most ${field.max}`;
    if (field.signed && field.required && n === 0) return 'Cannot be zero';
    return '';
  }
  const text = String(value).trim();
  if (field.minLength && text.length < field.minLength) return `At least ${field.minLength} characters`;
  if (field.maxLength && text.length > field.maxLength) return `At most ${field.maxLength} characters`;
  if (field.pattern && !new RegExp(field.pattern).test(field.upper ? text.toUpperCase() : text)) return field.message || 'Invalid format';
  if (field.fy) { const m = /^(\d{4})-(\d{2})$/.exec(text); if (!m || (Number(m[1]) + 1) % 100 !== Number(m[2])) return 'Must cover two consecutive years, e.g. 2026-27'; }
  if (field.type === 'date' && (!/^\d{4}-\d{2}-\d{2}$/.test(text) || Number.isNaN(Date.parse(text + 'T00:00:00Z')))) return 'Enter a valid date';
  return '';
}
const fyBounds = fy => { const m = /^(\d{4})-(\d{2})$/.exec(fy || ''); return m && (Number(m[1]) + 1) % 100 === Number(m[2]) ? { from: `${m[1]}-04-01`, to: `${Number(m[1]) + 1}-03-31` } : null; };
// Cross-field checks the page can make before the server's duplicate and overlap checks.
export function recordErrors(fields, draft, lines) {
  const errors = {};
  for (const f of fields) { const e = fieldError(f, draft[f.key]); if (e) errors[f.key] = e; }
  const has = key => fields.some(f => f.key === key);
  if (has('settled') && Number(draft.settled || 0) > Number(draft.amount || 0)) errors.settled = 'Cannot exceed the PO amount';
  if (has('podate') && draft.podate && !errors.financialyear) { const b = fyBounds(draft.financialyear); if (b && (draft.podate < b.from || draft.podate > b.to)) errors.podate = `Must be inside ${draft.financialyear} (${b.from} to ${b.to})`; }
  if (has('targets') && draft.targets && !errors.targets) {
    const parts = String(draft.targets).split(',').map(x => x.trim()).filter(Boolean).map(x => x.split(':').map(y => y.trim()));
    const codes = parts.map(([c]) => (c || '').toLowerCase());
    if (parts.some(([c, pct]) => !c || !(Number(pct) > 0))) errors.targets = 'Use CODE:percent, e.g. CC01:40, CC02:60';
    else if (new Set(codes).size !== codes.length) errors.targets = 'A target cost centre is listed twice';
    else if (draft.source && codes.includes(String(draft.source).toLowerCase())) errors.targets = 'A target cannot be the source cost centre';
    else { const total = parts.reduce((t, [, pct]) => t + Number(pct), 0); if (Math.abs(total - 100) > 0.01) errors.targets = `Percentages add up to ${Math.round(total * 100) / 100}, not 100`; }
  }
  if (has('phasing') && draft.phasing && !/^even$/i.test(draft.phasing)) { const n = String(draft.phasing).split(',').map(Number); if (n.length !== 12 || n.some(x => !(x >= 0))) errors.phasing = 'Even, or 12 percentages April to March'; else if (Math.abs(n.reduce((a, b) => a + b, 0) - 100) > 0.01) errors.phasing = `Percentages add up to ${n.reduce((a, b) => a + b, 0)}, not 100`; }
  if (has('opening') && Number(draft.opening || 0) > 0 && ['Income', 'Expenditure'].includes(draft.nature)) errors.opening = 'Income and expenditure accounts start at zero each year';
  const subNature = { Cash: 'Asset', Bank: 'Asset', 'Fixed Asset': 'Asset', Investment: 'Asset', 'Current Asset': 'Asset', 'Current Liability': 'Liability', Loan: 'Liability', Salary: 'Expenditure', Depreciation: 'Expenditure' };
  if (has('subtype') && subNature[draft.subtype] && draft.nature && subNature[draft.subtype] !== draft.nature) errors.subtype = `${draft.subtype} needs nature ${subNature[draft.subtype]}`;
  const heads = { 'Sales / direct income': ['Income'], Purchases: ['Expenditure'], 'Direct expense': ['Expenditure'], Stock: ['Asset'], 'Stock adjustment': ['Income', 'Expenditure'] }[draft.trading];
  if (has('trading') && heads && draft.nature && !heads.includes(draft.nature)) errors.trading = `${draft.trading} needs nature ${heads.join(' or ')}`;
  if (has('withdrawal') && !errors.deposit && !errors.withdrawal && (Number(draft.deposit || 0) > 0) === (Number(draft.withdrawal || 0) > 0)) errors.deposit = 'Enter a deposit or a withdrawal, not both';
  if (has('receivable')) { const seen = {}; for (const k of ['receivable', 'income', 'collection', 'concession']) { const v = String(draft[k] || '').toLowerCase(); if (v && seen[v]) errors[k] = 'Use a different account for each'; seen[v] = true; } }
  if (lines) lines.forEach((l, i) => {
    const d = Number(l.debit || 0), c = Number(l.credit || 0), used = l.account || d || c;
    if (!used && i >= 2) return;
    if (!l.account) errors[`line${i}account`] = 'Choose an account';
    if (d < 0 || c < 0) errors[`line${i}amount`] = 'No negative amounts';
    else if ((d > 0) === (c > 0)) errors[`line${i}amount`] = 'Enter a debit or a credit';
  });
  return errors;
}
const currentFY = () => { const d = new Date(), y = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1; return `${y}-${String((y + 1) % 100).padStart(2, '0')}`; };

export function Modal({ title, subtitle, children, onClose, actions, maxWidth = 'md', theme = defaultTheme }) {
  return <Dialog open fullWidth maxWidth={maxWidth} onClose={onClose} transitionDuration={0} PaperProps={{ sx: { borderRadius: '18px', overflow: 'hidden' } }}>
    <DialogTitle component="div" sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, px: 3, pt: 3, pb: 2, borderBottom: '1px solid', borderColor: 'divider', background: `linear-gradient(135deg, ${alpha(theme.main, 0.12)}, transparent 70%)` }}>
      <Box sx={{ minWidth: 0 }}>{subtitle && <Typography sx={{ fontSize: 11, fontWeight: 800, letterSpacing: '.12em', textTransform: 'uppercase', color: theme.main }}>{subtitle}</Typography>}<Typography component="div" role="heading" aria-level={2} sx={{ fontWeight: 900, fontSize: 20, lineHeight: 1.25, fontFamily: 'inherit', m: 0 }}>{title}</Typography></Box>
      <IconButton aria-label="Close dialog" onClick={onClose} sx={{ color: 'text.secondary' }}><Close /></IconButton>
    </DialogTitle>
    <DialogContent sx={{ pt: '24px !important' }}>{children}</DialogContent>{actions && <DialogActions sx={{ px: 3, py: 2, borderTop: '1px solid #eef0f4' }}>{actions}</DialogActions>}
  </Dialog>;
}

function CodeChoice({ label, value, options = [], onChange, required = false, freeSolo = true, id, error, helperText, onBlur, FormHelperTextProps }) {
  const list = useMemo(() => options.filter(o => typeof o === 'string' || o.active !== 'No').map(o => (typeof o === 'string' ? { code: o, name: '' } : o)), [options]);
  const selected = list.find(o => o.code === value) || (value ? { code: value, name: '' } : null);
  return <Autocomplete size="small" freeSolo={freeSolo} options={list} value={selected} id={id}
    getOptionLabel={o => (typeof o === 'string' ? o : o.name ? `${o.code} - ${o.name}` : o.code)} isOptionEqualToValue={(a, b) => a.code === b.code}
    onChange={(_, v) => onChange(typeof v === 'string' ? v : v?.code || '')} onInputChange={(_, v, reason) => { if (freeSolo && reason === 'input') onChange(v.split(' - ')[0]); }}
    onBlur={onBlur} renderInput={params => <TextField {...params} label={label} required={required} error={error} helperText={helperText} FormHelperTextProps={FormHelperTextProps} />} sx={{ minWidth: 180, ...inputSx }} />;
}

const filterLabels = { account: 'Account', party: 'Party', method: 'Cash flow method', period: 'Frequency', threshold: 'Variance threshold %', department: 'Department', costcentre: 'Cost centre', project: 'Project', campus: 'Campus', program: 'Programme' };
// Report filters keep their own draft state; the page only hears about them on Load.
export const ReportFilters = memo(function ReportFilters({ filters = [], options = {}, busy, onLoad, theme = defaultTheme }) {
  const [draft, setDraft] = useState(() => ({ financialyear: options.financialyears?.[0] || currentFY(), from: '', to: '', method: 'Direct', period: 'Monthly', threshold: '10' }));
  const set = (key, value) => setDraft(old => ({ ...old, [key]: value }));
  const errors = useMemo(() => {
    const e = {}, b = fyBounds(draft.financialyear);
    if (draft.financialyear && !b) e.financialyear = 'Use consecutive years, e.g. 2026-27';
    if (b && draft.from && (draft.from < b.from || draft.from > b.to)) e.from = `Must be inside ${draft.financialyear}`;
    if (b && draft.to && (draft.to < b.from || draft.to > b.to)) e.to = `Must be inside ${draft.financialyear}`;
    if (draft.from && draft.to && draft.from > draft.to) e.to = 'Must be on or after From date';
    if (filters.includes('threshold') && (draft.threshold === '' || !(Number(draft.threshold) >= 0) || Number(draft.threshold) > 1000)) e.threshold = 'Enter 0 to 1000';
    return e;
  }, [draft, filters]);
  const invalid = Object.keys(errors).length > 0, help = key => ({ error: Boolean(errors[key]), helperText: errors[key] || undefined });
  const field = key => {
    if (key === 'method') return <TextField select size="small" label={filterLabels[key]} value={draft.method} onChange={e => set('method', e.target.value)} sx={{ minWidth: 170, ...inputSx }}>{['Direct', 'Indirect'].map(o => <MenuItem key={o} value={o}>{o} method</MenuItem>)}</TextField>;
    if (key === 'period') return <TextField select size="small" label={filterLabels[key]} value={draft.period} onChange={e => set('period', e.target.value)} sx={{ minWidth: 150, ...inputSx }}>{['Monthly', 'Quarterly', 'Annual'].map(o => <MenuItem key={o} value={o}>{o}</MenuItem>)}</TextField>;
    if (key === 'threshold') return <TextField size="small" type="number" label={filterLabels[key]} value={draft.threshold} onChange={e => set('threshold', e.target.value)} inputProps={{ min: 0, max: 1000 }} {...help('threshold')} sx={{ width: 170, ...inputSx }} />;
    const list = key === 'account' ? options.accounts : key === 'party' ? options.parties : key === 'costcentre' ? options.costcentres : options[key];
    return <CodeChoice label={filterLabels[key]} value={draft[key] || ''} options={list || []} onChange={v => set(key, v)} />;
  };
  const active = ['from', 'to', ...filters.filter(k => !['method', 'period', 'threshold'].includes(k))].filter(k => draft[k]).length;
  return <Box component="form" noValidate onSubmit={e => { e.preventDefault(); if (!invalid) onLoad(draft); }} sx={{ p: { xs: 2, md: 2.5 }, borderRadius: '16px', bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider', boxShadow: '0 1px 2px rgba(16,24,40,.06)' }}>
    <Stack direction="row" alignItems="center" gap={1} sx={{ mb: 2 }}>
      <Box sx={{ width: 34, height: 34, borderRadius: '10px', display: 'grid', placeItems: 'center', bgcolor: alpha(theme.main, 0.12), color: theme.main }}><FilterAltOutlined fontSize="small" /></Box>
      <Typography sx={{ fontWeight: 900 }}>Filters</Typography>
      {active > 0 && <Chip size="small" label={`${active} active`} sx={{ fontWeight: 700, bgcolor: theme.soft, color: theme.main }} />}
      <Box sx={{ flex: 1 }} />
      <Stack direction="row" alignItems="center" gap={0.5} sx={{ color: 'text.secondary', display: { xs: 'none', md: 'flex' } }}><CalendarMonthOutlined sx={{ fontSize: 16 }} /><Typography variant="caption">Blank dates = whole financial year (1 April to 31 March)</Typography></Stack>
    </Stack>
    <Stack direction="row" gap={1.5} flexWrap="wrap" alignItems="center">
      <Autocomplete size="small" freeSolo options={options.financialyears || []} value={draft.financialyear} onInputChange={(_, v) => set('financialyear', v)} renderInput={p => <TextField {...p} label="Financial year" {...help('financialyear')} InputLabelProps={{ ...p.InputLabelProps, shrink: true }} />} sx={{ width: 160, ...inputSx }} />
      <TextField size="small" type="date" label="From date" InputLabelProps={{ shrink: true }} value={draft.from} onChange={e => set('from', e.target.value)} {...help('from')} inputProps={{ min: fyBounds(draft.financialyear)?.from, max: fyBounds(draft.financialyear)?.to }} sx={inputSx} />
      <TextField size="small" type="date" label="To date" InputLabelProps={{ shrink: true }} value={draft.to} onChange={e => set('to', e.target.value)} {...help('to')} inputProps={{ min: draft.from || fyBounds(draft.financialyear)?.from, max: fyBounds(draft.financialyear)?.to }} sx={inputSx} />
      {filters.map(key => <Box key={key}>{field(key)}</Box>)}
      <Box sx={{ flex: 1 }} />
      <Button type="submit" variant="contained" disabled={busy || invalid} startIcon={<PlayArrowRounded />} sx={solidSx(theme)}>Load</Button>
    </Stack>
  </Box>;
});

const blank = (fields, row) => Object.fromEntries(fields.map(f => [f.key, row?.[f.key] ?? (f.type === 'number' ? '' : f.type === 'select' ? f.options[0] : '')]));
const blankLine = () => ({ account: '', debit: '', credit: '', party: '', department: '', costcentre: '', project: '', campus: '', activity: '', program: '', course: '', costcategory: '', costnature: '', behaviour: '', unit: '' });

function FieldInput({ field, value, onChange, options, error, onBlur }) {
  const id = `fl-${field.key}`, label = field.label + (field.required ? ' *' : ''), err = { error: Boolean(error), helperText: error || ' ', onBlur, FormHelperTextProps: { sx: { mx: 0.5, minHeight: 18 } } };
  if (field.key === 'budget') return <TextField select fullWidth size="small" id={id} label={label} value={value || ''} onChange={e => onChange(e.target.value)} sx={inputSx} {...err}>{(options.budgets || []).map(b => <MenuItem key={b.id} value={b.id}>{b.label}</MenuItem>)}</TextField>;
  if (['account', 'receivable', 'income', 'collection', 'concession', 'refundaccount'].includes(field.key)) return <CodeChoice id={id} label={label} value={value} options={options.accounts || []} onChange={onChange} freeSolo={false} {...err} />;
  if (['costcentre', 'source'].includes(field.key)) return <CodeChoice id={id} label={label} value={value} options={options.costcentres || []} onChange={onChange} {...err} />;
  if (['department', 'project', 'campus', 'program', 'feecategory', 'feeitem', 'paymode'].includes(field.key)) return <CodeChoice id={id} label={label} value={value} options={options[field.key] || []} onChange={onChange} {...err} />;
  if (field.type === 'select') return <TextField select fullWidth size="small" id={id} label={label} value={value || ''} onChange={e => onChange(e.target.value)} sx={inputSx} {...err}>{field.options.map(o => <MenuItem key={o || 'blank'} value={o}>{o || 'Not set'}</MenuItem>)}</TextField>;
  return <TextField fullWidth size="small" id={id} label={label} value={value ?? ''} onChange={e => onChange(e.target.value)} type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text'} InputLabelProps={{ shrink: true }} inputProps={field.type === 'number' ? { step: field.integer ? '1' : '0.01', min: field.signed ? undefined : 0 } : { maxLength: field.maxLength || 1000 }} sx={inputSx} {...err} />;
}

// Isolated editor: typing only re-renders this form, never the page shell or the result grid.
export const RecordEditor = memo(function RecordEditor({ fields, lineFields = [], row, options, busy, onSave, theme = defaultTheme }) {
  const voucher = lineFields.length > 0;
  const [draft, setDraft] = useState(() => blank(fields, row));
  const [lines, setLines] = useState(() => (row?.lines?.length ? row.lines.map(l => ({ ...blankLine(), ...l, debit: l.debit || '', credit: l.credit || '' })) : [blankLine(), blankLine()]));
  const [more, setMore] = useState(false), [touched, setTouched] = useState({}), [submitted, setSubmitted] = useState(false);
  const errors = useMemo(() => recordErrors(fields, draft, voucher ? lines : null), [fields, draft, lines, voucher]);
  const errorCount = Object.keys(errors).length, show = key => (submitted || touched[key] ? errors[key] : '');
  const touch = key => () => setTouched(old => (old[key] ? old : { ...old, [key]: true }));
  const set = (key, value) => setDraft(old => ({ ...old, [key]: value }));
  const setLine = (index, key, value) => setLines(old => old.map((l, i) => (i === index ? { ...l, [key]: value } : l)));
  const debit = lines.reduce((t, l) => t + Number(l.debit || 0), 0), credit = lines.reduce((t, l) => t + Number(l.credit || 0), 0), diff = Math.round((debit - credit) * 100) / 100;
  const extra = lineFields.filter(f => !['account', 'debit', 'credit', 'party', 'costcentre', 'department'].includes(f.key));
  return <Box component="form" noValidate onSubmit={e => { e.preventDefault(); setSubmitted(true); if (!errorCount) onSave(voucher ? { ...draft, lines } : draft); }}>
    <Typography sx={{ fontSize: 11, fontWeight: 900, letterSpacing: '.12em', textTransform: 'uppercase', color: theme.main, mb: 1 }}>{voucher ? 'Voucher details' : 'Details'}</Typography>
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: voucher ? 'repeat(4, minmax(0, 1fr))' : 'repeat(2, minmax(0, 1fr))' }, gap: 2, py: 1 }}>
      {fields.map(f => <FieldInput key={f.key} field={f} value={draft[f.key]} options={options} onChange={v => set(f.key, v)} error={show(f.key)} onBlur={touch(f.key)} />)}
    </Box>
    {voucher && <Box sx={{ mt: 3, borderRadius: '16px', border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', overflow: 'hidden' }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ px: 2, py: 1.5, borderBottom: '1px solid #eef0f4' }}><Typography sx={{ fontSize: 11, fontWeight: 900, letterSpacing: '.12em', textTransform: 'uppercase', color: theme.main }}>Voucher lines</Typography><Button size="small" startIcon={<Tune />} sx={ghostSx(theme)} onClick={() => setMore(v => !v)}>{more ? 'Hide' : 'Show'} cost and budget dimensions</Button></Stack>
      <Box sx={{ overflowX: 'auto' }}><Table size="small" sx={{ '& td, & th': { borderColor: '#f1f5f9' }, '& th': { fontWeight: 800, fontSize: 11.5, textTransform: 'uppercase', letterSpacing: '.05em', color: '#475569', bgcolor: '#f8fafc', whiteSpace: 'nowrap' } }}>
        <TableHead><TableRow><TableCell sx={{ width: 36 }}>#</TableCell><TableCell sx={{ minWidth: 240 }}>Account *</TableCell><TableCell>Debit</TableCell><TableCell>Credit</TableCell><TableCell sx={{ minWidth: 170 }}>Party</TableCell><TableCell sx={{ minWidth: 170 }}>Cost centre</TableCell><TableCell sx={{ minWidth: 150 }}>Department</TableCell>{more && extra.map(f => <TableCell key={f.key} sx={{ minWidth: 140 }}>{f.label}</TableCell>)}<TableCell /></TableRow></TableHead>
        <TableBody>{lines.map((l, i) => <TableRow key={i} sx={{ '&:hover': { bgcolor: alpha(theme.main, 0.03) } }}>
          <TableCell sx={{ color: 'text.secondary', fontWeight: 700 }}>{i + 1}</TableCell>
          <TableCell><CodeChoice label={`Line ${i + 1} account`} value={l.account} options={options.accounts || []} onChange={v => setLine(i, 'account', v)} freeSolo={false} error={Boolean(show(`line${i}account`))} helperText={show(`line${i}account`) || undefined} onBlur={touch(`line${i}account`)} /></TableCell>
          <TableCell><TextField size="small" type="number" inputProps={{ min: 0, step: '0.01', 'aria-label': `Line ${i + 1} debit` }} value={l.debit} onChange={e => setLine(i, 'debit', e.target.value)} onBlur={touch(`line${i}amount`)} error={Boolean(show(`line${i}amount`))} helperText={show(`line${i}amount`) || undefined} sx={{ width: 140, ...inputSx }} /></TableCell>
          <TableCell><TextField size="small" type="number" inputProps={{ min: 0, step: '0.01', 'aria-label': `Line ${i + 1} credit` }} value={l.credit} onChange={e => setLine(i, 'credit', e.target.value)} onBlur={touch(`line${i}amount`)} error={Boolean(show(`line${i}amount`))} sx={{ width: 140, ...inputSx }} /></TableCell>
          <TableCell><CodeChoice label="Party" value={l.party} options={options.parties || []} onChange={v => setLine(i, 'party', v)} /></TableCell>
          <TableCell><CodeChoice label="Cost centre" value={l.costcentre} options={options.costcentres || []} onChange={v => setLine(i, 'costcentre', v)} /></TableCell>
          <TableCell><CodeChoice label="Department" value={l.department} options={options.department || []} onChange={v => setLine(i, 'department', v)} /></TableCell>
          {more && extra.map(f => <TableCell key={f.key}>{f.type === 'select' ? <TextField select size="small" value={l[f.key] || ''} onChange={e => setLine(i, f.key, e.target.value)} sx={{ width: 130 }} inputProps={{ 'aria-label': `Line ${i + 1} ${f.label}` }}>{f.options.map(o => <MenuItem key={o || 'blank'} value={o}>{o || 'Not set'}</MenuItem>)}</TextField> : <TextField size="small" value={l[f.key] || ''} onChange={e => setLine(i, f.key, e.target.value)} inputProps={{ 'aria-label': `Line ${i + 1} ${f.label}` }} sx={{ width: 140 }} />}</TableCell>)}
          <TableCell><Tooltip title="Remove line"><span><IconButton aria-label={`Remove line ${i + 1}`} disabled={lines.length <= 2} onClick={() => setLines(old => old.filter((_, x) => x !== i))}><DeleteOutline /></IconButton></span></Tooltip></TableCell>
        </TableRow>)}</TableBody>
      </Table></Box>
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} gap={1.5} sx={{ px: 2, py: 1.5, borderTop: '1px solid', borderColor: 'divider', bgcolor: alpha(theme.main, 0.03) }}>
        <Button startIcon={<Add />} sx={ghostSx(theme)} onClick={() => setLines(old => [...old, blankLine()])}>Add line</Button>
        <Stack direction="row" gap={1} flexWrap="wrap" alignItems="center">
          <Chip label={`Debit ₹ ${money(debit)}`} sx={{ fontWeight: 800, bgcolor: '#f1f5f9' }} />
          <Chip label={`Credit ₹ ${money(credit)}`} sx={{ fontWeight: 800, bgcolor: '#f1f5f9' }} />
          <Chip icon={diff ? <ErrorOutline /> : <CheckCircle />} label={diff ? `Difference ${money(diff)}` : 'Balanced'} sx={{ fontWeight: 800, bgcolor: diff ? '#ffe4e6' : '#dcfce7', color: diff ? '#be123c' : '#15803d', '& .MuiChip-icon': { color: 'inherit' } }} />
        </Stack>
      </Stack>
    </Box>}
    <Stack direction="row" justifyContent="space-between" sx={{ position: 'sticky', bottom: -24, bgcolor: 'background.paper', pt: 2, pb: 1, mt: 2, borderTop: '1px solid #eef0f4', zIndex: 2 }}>
      <Button sx={{ fontWeight: 700, borderRadius: '10px', color: '#475569' }} onClick={() => { setTouched({}); setSubmitted(false); setDraft(blank(fields, row)); setLines(row?.lines?.length ? row.lines.map(l => ({ ...blankLine(), ...l })) : [blankLine(), blankLine()]); }}>Reset</Button>
      <Stack direction="row" gap={1.5} alignItems="center">
        {submitted && errorCount > 0 && <Chip icon={<ErrorOutline />} label={`Fix ${errorCount} ${errorCount === 1 ? 'field' : 'fields'} to save`} sx={{ fontWeight: 800, bgcolor: '#ffe4e6', color: '#be123c', '& .MuiChip-icon': { color: 'inherit' } }} />}
        <Button type="submit" variant="contained" startIcon={<Save />} disabled={busy || (voucher && Boolean(diff)) || (submitted && errorCount > 0)} sx={solidSx(theme)}>Save</Button>
      </Stack>
    </Stack>
  </Box>;
});

// Reason / remarks / date prompts for delete, reverse, approve and reject.
export function ActionDialog({ action, busy, onClose, onConfirm, theme = defaultTheme }) {
  const [reason, setReason] = useState(''), [date, setDate] = useState('');
  const needsReason = action.reasonRequired, minDate = action.withDate ? action.row?.date : '';
  const reasonError = needsReason && reason.trim().length > 0 && reason.trim().length < 5 ? 'Give a reason of at least 5 characters' : '';
  const dateError = date && minDate && date < minDate ? `Cannot be before the voucher date ${minDate}` : '';
  const ready = !busy && !(needsReason && reason.trim().length < 5) && !dateError;
  const danger = action.color === 'error', dialogTheme = danger ? { from: '#9f1239', to: '#e11d48', main: '#e11d48', soft: '#ffe4e6' } : theme;
  return <Modal title={action.title} theme={dialogTheme} onClose={onClose} maxWidth="sm" actions={<><Button sx={{ fontWeight: 700, borderRadius: '10px', color: '#475569' }} onClick={onClose}>Cancel</Button><Button variant="contained" disabled={!ready} sx={solidSx(dialogTheme)} onClick={() => onConfirm({ reason: reason.trim(), date })}>{action.confirm}</Button></>}>
    <Stack spacing={2}>
      <Typography color="#334155">{action.message}</Typography>
      {action.withDate && <TextField size="small" type="date" label="Reversal date (blank = original date)" InputLabelProps={{ shrink: true }} value={date} onChange={e => setDate(e.target.value)} inputProps={{ min: minDate }} error={Boolean(dateError)} helperText={dateError || undefined} sx={inputSx} />}
      <TextField size="small" multiline minRows={3} label={action.reasonLabel || 'Reason'} required={needsReason} value={reason} onChange={e => setReason(e.target.value)} error={Boolean(reasonError)} helperText={reasonError || `${reason.trim().length}/500`} inputProps={{ maxLength: 500 }} sx={inputSx} />
    </Stack>
  </Modal>;
}

// Sample rows of the templates of the Financial Accounting Dashboard. Replace them with your own rows.
export const SAMPLES = {
  feemaps: [{ feecategory: '', feeitem: '', receivable: 'FEEREC', income: 'FEEINC', collection: 'BANK01', concession: 'FEECON', refundaccount: '', costcentre: '', active: 'Yes' }, { feecategory: 'Hostel', feeitem: 'Hostel fee', receivable: 'FEEREC', income: 'HOSTINC', collection: 'BANK01', concession: 'FEECON', refundaccount: '', costcentre: '', active: 'Yes' }],
  feemodes: [{ paymode: 'Cash', account: 'CASH' }, { paymode: 'UPI', account: 'BANK01' }],
  bankstatement: [{ account: 'BANK01', date: '2026-04-02', description: 'UPI collection', reference: 'UPI123456', withdrawal: '', deposit: 25000 }, { account: 'BANK01', date: '2026-04-05', description: 'Cheque paid', reference: '000123', withdrawal: 8000, deposit: '' }]
};
export function templateWorkbook(fields, title, samples = []) {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([fields.map(f => f.key), ...samples.map(r => fields.map(f => r[f.key] ?? ''))]), 'Data');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(fields.map(f => ({ column: f.key, label: f.label, required: f.required ? 'Yes' : 'No', allowed: f.options ? f.options.filter(Boolean).join(' / ') : f.type, example: f.options?.[0] ?? (f.type === 'number' ? 1000 : f.type === 'date' ? '2026-04-01' : f.key === 'financialyear' ? '2026-27' : f.key === 'targets' ? 'CC01:60, CC02:40' : '') }))), 'Field guide');
  wb.Props = { Title: title };
  return wb;
}
export function parseWorkbook(buffer, fields) {
  const wb = XLSX.read(buffer, { type: 'array' });
  if (!wb.Sheets.Data) throw Error('Use the Data sheet from the downloadable template');
  const headers = XLSX.utils.sheet_to_json(wb.Sheets.Data, { header: 1 })[0] || [];
  for (const f of fields.filter(x => x.required)) if (!headers.includes(f.key)) throw Error('Missing required column: ' + f.key);
  const rows = XLSX.utils.sheet_to_json(wb.Sheets.Data, { defval: '', raw: true });
  if (!rows.length) throw Error('No rows found in the Data sheet');
  return rows.map(r => Object.fromEntries(fields.map(f => {
    let value = r[f.key];
    if (f.type === 'date' && typeof value === 'number') { const d = XLSX.SSF.parse_date_code(value); value = `${d.y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}`; }
    return [f.key, value ?? ''];
  })));
}
export const Importer = memo(function Importer({ module, view, fields, title, onDone, theme = defaultTheme }) {
  const [state, setState] = useState(null);
  const upload = async event => {
    const file = event.target.files?.[0]; event.target.value = ''; if (!file) return;
    try {
      const rows = parseWorkbook(await file.arrayBuffer(), fields); let saved = 0, skipped = 0; const errors = [];
      for (let start = 0; start < rows.length; start += 200) {
        setState({ progress: Math.round(start / rows.length * 100) });
        const r = await api(module, view, '/import', { rows: rows.slice(start, start + 200) });
        saved += r.saved; skipped += r.skipped; errors.push(...r.errors.map(e => ({ ...e, row: e.row + start + 1 })));
      }
      setState({ saved, skipped, errors }); onDone();
    } catch (err) { setState({ error: errorText(err) }); }
  };
  return <Stack spacing={1}>
    <Stack direction="row" gap={1} flexWrap="wrap" alignItems="center">
      <Typography sx={{ fontWeight: 800, color: '#334155', mr: 1 }}>Bulk upload</Typography>
      <Button startIcon={<Download />} sx={ghostSx(theme)} onClick={() => XLSX.writeFile(templateWorkbook(fields, title, SAMPLES[view]), `${view}-template.xlsx`)}>Download Excel template</Button>
      <Button component="label" startIcon={<UploadFile />} sx={ghostSx(theme)} disabled={state?.progress !== undefined}>Import Excel<input hidden type="file" accept=".xlsx,.xls" onChange={upload} /></Button>
      {state?.progress !== undefined && <Typography sx={{ alignSelf: 'center' }}>{state.progress}% processed</Typography>}
    </Stack>
    {state?.error && <Alert severity="error" sx={{ borderRadius: 3 }}>{state.error}</Alert>}
    {state?.saved !== undefined && <Alert sx={{ borderRadius: 3 }} severity={state.errors.length ? 'warning' : 'success'}>{state.saved} saved, {state.skipped} already existed, {state.errors.length} failed.{state.errors.slice(0, 5).map(e => ` Row ${e.row}: ${e.message}.`).join('')}</Alert>}
  </Stack>;
});
