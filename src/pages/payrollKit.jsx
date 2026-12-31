// Shared pieces of Payroll dashboard 2: requests, salary arithmetic (same as the server), table, charts, print and uploads.
import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Box, Button, ButtonBase, Checkbox, Chip, IconButton, MenuItem, Pagination, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TableSortLabel, TextField, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { CloudUploadOutlined, DownloadOutlined, PrintOutlined } from '@mui/icons-material';
import ep1 from '../api/ep1';
import global1 from './global1';
import templates from './onboardingTemplates.json';
import { BulkUpload, problem, readUpload, saveTemplate } from './OnboardingKit';
import { Heading, Popup, exportExcel, fmt, primary, surface } from './Crm2CampusVisitScreens';
import { printColours } from '../utils/colourSkin';

export const ROOT = '/api/v2/payroll-dashboard-2';
export const C = { blue: '#2563eb', violet: '#7c3aed', teal: '#0f766e', green: '#059669', amber: '#b45309', red: '#dc2626', pink: '#be185d', slate: '#64748b' };
const auth = () => ({ headers: { Authorization: `Bearer ${global1.token}` } });
export const get = async (path, params) => (await ep1.get(`${ROOT}${path}`, { ...auth(), params })).data;
export const post = async (path, body) => (await ep1.post(`${ROOT}${path}`, body, auth())).data;
export const money = n => `${Number(n || 0) < 0 ? '-' : ''}₹${Math.abs(Number(n || 0)).toLocaleString('en-IN', { minimumFractionDigits: Number.isInteger(Number(n || 0)) ? 0 : 2, maximumFractionDigits: 2 })}`;
export const short = n => { const a = Math.abs(n || 0), s = n < 0 ? '-' : ''; return a >= 1e7 ? `${s}₹${(a / 1e7).toFixed(2)} Cr` : a >= 1e5 ? `${s}₹${(a / 1e5).toFixed(2)} L` : money(Math.round(n || 0)); };
export const round = n => Math.round((Number(n) + Number.EPSILON) * 100) / 100 || 0;
export const day = v => (/^\d{4}-\d{2}-\d{2}/.test(v || '') ? `${v.slice(8, 10)}/${v.slice(5, 7)}/${v.slice(0, 4)}` : '');
export const todayIndia = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
export const monthLabel = p => (/^\d{4}-\d{2}$/.test(p || '') ? new Date(`${p}-01T00:00:00`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) : '');
export const plainKey = v => String(v || '').trim().toLowerCase();
export const has = (q, ...v) => !q || v.some(x => String(x ?? '').toLowerCase().includes(q));

// Loads once per key; keeps the old data on screen while it reloads.
export function useData(path, params, revision) {
  const key = JSON.stringify([path, params]), [state, setState] = useState({ data: null, error: '', loading: true, key: '' });
  useEffect(() => { let on = true; const [p, q] = JSON.parse(key); setState(s => ({ ...s, data: s.key === key ? s.data : null, error: '', loading: true })); get(p, q).then(data => on && setState({ data, error: '', loading: false, key })).catch(e => on && setState(s => ({ ...s, key, error: problem(e).message, loading: false }))); return () => { on = false; }; }, [key, revision]);
  return state;
}
// One save: errors by field come back from the server in the same shape as the checks in the form.
export function useAction(done) {
  const [busy, setBusy] = useState(false), [error, setError] = useState(null), live = useRef(true); useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);
  const run = async fn => { setBusy(true); setError(null); try { const r = await fn(); if (live.current) setBusy(false); done(r); return r; } catch (e) { if (live.current) { setError(problem(e)); setBusy(false); } return null; } };
  return { busy, error, run, clear: () => setError(null) };
}

/* ---------- salary arithmetic, the same as services/payrollRules.js ---------- */
export const isBasic = n => /^basic\b/i.test(String(n || '').trim());
export const amountOf = v => { const t = String(v ?? '').replace(/,/g, '').trim(); return t === '' ? NaN : Number(t); };
export const totals = list => { const add = t => round(list.filter(c => c.type === t).reduce((s, c) => s + (Number(c.amount) || 0), 0)), gross = add('Earning'), deductions = add('Deduction'); return { gross, deductions, net: round(gross - deductions) }; };
// Employer contributions: part of CTC, not paid in hand and not deducted.
export const shareTotal = e => (Array.isArray(e) ? round(e.reduce((s, c) => s + (Number(c.amount) || 0), 0)) : Number(e) || 0);
export const ctcOf = list => { const employer = shareTotal(list.filter(c => c.type === 'Employer')); return { employer, ctc: round(totals(list).gross + employer) }; };
export const sharesFor = (fixed, unpaiddays, days) => fixed.filter(c => c.type === 'Employer' && c.amount > 0).map(c => ({ item: c.item, amount: c.percent && unpaiddays > 0 ? round(c.amount * (days - unpaiddays) / days) : c.amount }));
export function withBasic(list, basic) { const own = list.find(c => isBasic(c.item)), base = basic === undefined || basic === '' ? Number(own?.amount) || 0 : Number(basic) || 0; return list.map(c => ({ ...c, amount: c === own ? round(base) : Number(c.percent) ? round(base * c.percent / 100) : Number(c.amount) || 0 })); }
export function compute(fixed, variable, unpaiddays, days) {
  const earn = totals(fixed).gross, lossofpay = unpaiddays > 0 ? round(earn * unpaiddays / days) : 0, lines = [...fixed.filter(c => c.amount > 0 && c.type !== 'Employer'), ...(lossofpay ? [{ item: 'Loss of pay', type: 'Deduction', amount: lossofpay }] : []), ...variable.map(v => ({ ...v, amount: amountOf(v.amount) || 0 }))];
  const t = totals(lines), employer = sharesFor(fixed, unpaiddays, days); return { ...t, lossofpay, employer, ctc: round(t.gross - lossofpay + shareTotal(employer)) };
}
// Professional tax, the same as services/professionalTax.js. s: the saved settings, who: { gender, exempt, period }.
export const isPt = v => /prof(ession(al)?)? ?tax|\bp ?tax\b|^pt$/.test(plainKey(v).replace(/[._]/g, ''));
export const ptSlab = s => !!s?.pt && s.ptmode !== 'Typed';
export function ptFor(wage, s, { gender, exempt, period } = {}) {
  if (!ptSlab(s) || exempt || !(wage > 0)) return 0; const who = /^(f|w)/i.test(gender || '') ? 'Women' : 'Men', n = Math.ceil(round(wage)), slab = (s.ptslabs || []).filter(r => (r.who === 'All' || r.who === who) && r.from <= n).sort((a, b) => b.from - a.from)[0]; if (!slab) return 0;
  return s.ptmonth && String(period || '').slice(5) === s.ptmonth && slab.special !== '' && slab.special !== undefined ? slab.special : slab.amount;
}
export function withPt(list, s, who) { if (!ptSlab(s)) return list; const rest = list.filter(c => !(c.type === 'Deduction' && isPt(c.item))), amount = ptFor(rest.reduce((t, c) => t + (c.type === 'Earning' && c.group !== 'Reimbursements' ? Number(c.amount) || 0 : 0), 0), s, who); return amount > 0 ? [...rest, { item: 'Professional tax', type: 'Deduction', group: 'Statutory deductions', amount, auto: true }] : rest; }
export const ptIn = lines => round((lines || []).filter(l => l.type === 'Deduction' && isPt(l.item)).reduce((t, l) => t + (Number(l.amount) || 0), 0));
const MAX = 99999999;
export function componentErrors(rows, pt, who) {
  const e = {}, seen = new Set(); if (!rows.length) e.components = 'Add at least one salary component';
  rows.forEach((r, i) => { const k = plainKey(r.item), n = amountOf(r.amount), p = amountOf(r.percent); if (!k) e[`${i}.item`] = 'Enter the component'; else if (seen.has(k)) e[`${i}.item`] = 'Already in the list'; seen.add(k);
    if (r.basis === 'percent') { if (isBasic(r.item)) e[`${i}.percent`] = 'Basic needs an amount'; else if (!(p > 0 && p <= 200)) e[`${i}.percent`] = 'Enter 0.01 to 200'; } else if (!(n >= 0 && n <= MAX)) e[`${i}.amount`] = 'Enter the amount'; if (isBasic(r.item) && r.type !== 'Earning') e[`${i}.type`] = 'Basic is an earning'; });
  const list = withBasic(rows.map(r => ({ ...r, percent: r.basis === 'percent' ? amountOf(r.percent) : 0, amount: amountOf(r.amount) || 0 }))), t = totals(withPt(list, pt, who));
  if (!e.components) { if (rows.some(r => r.basis === 'percent') && !list.some(c => isBasic(c.item) && c.amount > 0)) e.components = 'Add a Basic component with an amount first'; else if (rows.filter(r => isBasic(r.item)).length > 1) e.components = 'Only one Basic component is allowed'; else if (!Object.keys(e).length && !(t.gross > 0)) e.components = 'The earnings must be more than zero'; else if (t.net < 0) e.components = 'The deductions are more than the earnings'; }
  return { errors: e, totals: { ...t, ...ctcOf(list) }, list };
}
export function variableErrors(rows, fixed) { const e = {}, used = new Set(fixed.filter(c => c.amount > 0 && c.type !== 'Employer').map(c => plainKey(c.item))), seen = new Set(); rows.forEach((r, i) => { const k = plainKey(r.item), n = amountOf(r.amount); if (!k) e[`${i}.item`] = 'Enter the item'; else if (used.has(k)) e[`${i}.item`] = 'Already in the fixed salary'; else if (seen.has(k)) e[`${i}.item`] = 'Already added'; else if (k === 'loss of pay') e[`${i}.item`] = 'Use Unpaid days'; seen.add(k); if (!(n > 0 && n <= MAX)) e[`${i}.amount`] = 'Enter an amount above 0'; }); return e; }
export function accountErrors(v) { const e = {}, n = String(v.accountnumber || '').replace(/[\s-]/g, ''); if (!String(v.accountholdername || '').trim()) e.accountholdername = 'Enter the name on the account'; if (!String(v.bankname || '').trim()) e.bankname = 'Enter the bank name'; if (!/^[A-Za-z0-9]{6,20}$/.test(n) || !/\d{4}/.test(n) || /^0+$/.test(n)) e.accountnumber = 'Enter 6 to 20 digits'; if (!/^[A-Za-z]{4}0[A-Za-z0-9]{6}$/.test(String(v.ifsccode || '').replace(/\s/g, ''))) e.ifsccode = 'IFSC has 11 characters, like HDFC0001234'; return e; }

/* ---------- pieces ---------- */
export const Money = ({ value, color, size = 14, bold = true }) => <Typography component="span" sx={{ fontSize: `${size}px !important`, fontWeight: bold ? 750 : 500, color: color || (value < 0 ? C.red : '#0f172a'), whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>{money(value)}</Typography>;
export function Kpis({ items }) {
  return <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: `repeat(${items.length}, 1fr)` }, gap: 1.5 }}>{items.map(([label, value, color, note]) => <Box key={label} sx={{ ...surface, p: 2, position: 'relative', overflow: 'hidden' }}><Box sx={{ position: 'absolute', inset: '0 auto 0 0', width: 5, bgcolor: color }} /><Typography variant="body2" sx={{ color: C.slate, fontWeight: 600 }}>{label}</Typography><Typography component="div" sx={{ fontSize: '22px !important', fontWeight: 800, color: '#0f172a', lineHeight: 1.25, overflowWrap: 'anywhere' }}>{value}</Typography>{note && <Typography variant="caption" color="text.secondary">{note}</Typography>}</Box>)}</Box>;
}
// CTC, what the institution pays, what is earned, what is cut, and what is paid in hand.
export function NetBox({ t, label = 'In hand', yearly }) {
  const ctc = t.ctc !== undefined && t.ctc !== null, parts = [...(ctc ? [['CTC', t.ctc, yearly ? `${money(round(t.ctc * 12))} a year` : ''], ['Employer contributions', shareTotal(t.employer), 'not paid in hand']] : []), ['Earnings', t.gross, ''], ['Deductions', t.deductions, '']];
  return <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ sm: 'center' }} gap={2} sx={{ p: 2, borderRadius: '18px', color: '#fff', background: 'linear-gradient(120deg, #1e3a8a, #2563eb 60%, #0891b2)' }}>
    {parts.map(([l, v, note]) => <Box key={l} sx={{ flex: 1 }}><Typography sx={{ fontSize: 12.5, opacity: 0.85 }}>{l}</Typography><Typography component="div" sx={{ fontSize: '18px !important', fontWeight: 700 }}>{money(v)}</Typography>{note && <Typography component="div" sx={{ fontSize: '11.5px !important', opacity: 0.85 }}>{note}</Typography>}</Box>)}
    <Box sx={{ textAlign: { sm: 'right' } }}><Typography sx={{ fontSize: 12.5, opacity: 0.85 }}>{label}</Typography><Typography component="div" data-testid="net" sx={{ fontSize: '26px !important', fontWeight: 800, lineHeight: 1.1 }}>{money(t.net)}</Typography></Box></Stack>;
}
// The app's own table style centres cells and draws dark lines, so both are set here.
export const save = async (rows, name) => { const XLSX = await import('xlsx'), book = XLSX.utils.book_new(); for (const [title, list] of rows) XLSX.utils.book_append_sheet(book, Array.isArray(list[0]) ? XLSX.utils.aoa_to_sheet(list) : XLSX.utils.json_to_sheet(list), title.slice(0, 31)); XLSX.writeFile(book, name); };
const cell = { fontSize: '13.5px !important', color: '#1e293b !important', border: '0 !important', borderBottom: '1px solid #eef1f6 !important', py: 1.1, fontWeight: '500 !important' };
// Searchable screens pass filtered rows in. columns: { key, label, num, render, value, wide }.
export const Grid = memo(function Grid({ rows, columns, idOf = r => r._id, selected, onSelect, selectable = () => true, onOpen, openLabel, empty = 'Nothing to show', size = 25, foot, minWidth }) {
  const [page, setPage] = useState(1), [sort, setSort] = useState({ key: '', dir: 'asc' }), pick = useMemo(() => new Set(selected || []), [selected]); useEffect(() => setPage(1), [rows]);
  const sorted = useMemo(() => { const c = columns.find(x => x.key === sort.key); if (!c) return rows; const v = c.value || (r => r[c.key]), s = sort.dir === 'asc' ? 1 : -1; return [...rows].sort((a, b) => s * (c.num ? (Number(v(a)) || 0) - (Number(v(b)) || 0) : String(v(a) ?? '').localeCompare(String(v(b) ?? ''), undefined, { numeric: true }))); }, [rows, columns, sort]);
  const pages = Math.ceil(rows.length / size), shown = sorted.slice((page - 1) * size, page * size), can = useMemo(() => (onSelect ? rows.filter(selectable).map(idOf) : []), [rows, onSelect, selectable, idOf]), all = can.length > 0 && can.every(i => pick.has(i));
  return <Box sx={{ ...surface, overflow: 'hidden' }}><TableContainer sx={{ maxHeight: 640 }}><Table size="small" stickyHeader sx={{ minWidth }}><TableHead><TableRow>{onSelect && <TableCell padding="checkbox" sx={{ bgcolor: '#f8fafc', border: '0 !important', borderBottom: '1px solid #eef1f6 !important' }}><Checkbox inputProps={{ 'aria-label': 'Select all' }} disabled={!can.length} checked={all} indeterminate={!all && can.some(i => pick.has(i))} onChange={() => onSelect(all ? [] : can)} /></TableCell>}
    {columns.map(c => <TableCell key={c.key} align={c.num ? 'right' : 'left'} sx={{ ...cell, textAlign: `${c.num ? 'right' : 'left'} !important`, fontWeight: '700 !important', color: '#475569 !important', bgcolor: '#f8fafc', whiteSpace: 'nowrap' }}>{c.label && !c.plain ? <TableSortLabel active={sort.key === c.key} direction={sort.key === c.key ? sort.dir : 'asc'} onClick={() => setSort(s => ({ key: c.key, dir: s.key === c.key && s.dir === 'asc' ? 'desc' : 'asc' }))}>{c.label}</TableSortLabel> : c.label}</TableCell>)}</TableRow></TableHead>
    <TableBody>{shown.map(r => { const id = idOf(r), ok = selectable(r); return <TableRow key={id} hover selected={pick.has(id)} onClick={onOpen ? () => onOpen(r) : undefined} sx={{ cursor: onOpen ? 'pointer' : 'default' }}>{onSelect && <TableCell padding="checkbox" sx={{ border: '0 !important', borderBottom: '1px solid #eef1f6 !important' }} onClick={e => e.stopPropagation()}><Checkbox inputProps={{ 'aria-label': `Select ${openLabel ? openLabel(r) : id}` }} disabled={!ok} checked={pick.has(id)} onChange={() => onSelect(pick.has(id) ? [...pick].filter(x => x !== id) : [...pick, id])} /></TableCell>}
      {columns.map(c => <TableCell key={c.key} align={c.num ? 'right' : 'left'} sx={{ ...cell, textAlign: `${c.num ? 'right' : 'left'} !important`, ...(c.wide ? { minWidth: c.wide } : { whiteSpace: 'nowrap' }) }}>{c.render ? c.render(r) : c.num ? <Money value={r[c.key]} bold={false} /> : r[c.key]}</TableCell>)}</TableRow>; })}
      {!rows.length && <TableRow><TableCell colSpan={columns.length + 1} sx={{ ...cell, py: 6, textAlign: 'center !important', color: `${C.slate} !important` }}>{empty}</TableCell></TableRow>}
      {foot && rows.length > 0 && <TableRow sx={{ '& td': { position: 'sticky', bottom: 0, bgcolor: '#eff6ff', borderTop: '2px solid #bfdbfe' } }}>{onSelect && <TableCell />}{columns.map((c, i) => <TableCell key={c.key} align={c.num ? 'right' : 'left'} sx={{ ...cell, textAlign: `${c.num ? 'right' : 'left'} !important`, borderTop: '2px solid #bfdbfe !important', fontWeight: '800 !important' }}>{i === 0 ? 'Total' : c.num && foot[c.key] !== undefined ? <Money value={foot[c.key]} /> : ''}</TableCell>)}</TableRow>}</TableBody></Table></TableContainer>
    <Stack direction="row" alignItems="center" gap={1} flexWrap="wrap" sx={{ px: 2, py: 1.25, borderTop: '1px solid #eef1f6' }}><Typography variant="body2" color="text.secondary" sx={{ flex: 1 }}>{fmt(rows.length)} {rows.length === 1 ? 'row' : 'rows'}{onSelect && pick.size > 0 ? `, ${fmt(pick.size)} selected` : ''}</Typography>{pages > 1 && <Pagination size="small" count={pages} page={Math.min(page, pages)} onChange={(_, p) => setPage(p)} />}</Stack></Box>;
});
const STATUS = { Approved: C.green, Submitted: C.blue, 'Sent back': C.red, 'Not started': C.slate, 'To deposit': C.amber, Deposited: C.green, 'Nothing due': C.slate, Filed: C.green, Late: C.red, 'To file': C.blue, Draft: C.amber, 'To pay': C.blue, 'Part paid': C.violet, Paid: C.green, 'In NEFT file': C.teal, Processing: C.slate, Open: C.blue, Overdue: C.red, Cancelled: C.slate, Returned: C.red, 'Cannot process': C.red };
export const Status = ({ value, title }) => { const chip = <Chip size="small" label={value} sx={{ fontWeight: 700, bgcolor: alpha(STATUS[value] || C.slate, 0.1), color: STATUS[value] || C.slate }} />; return title ? <Tooltip title={title}><span>{chip}</span></Tooltip> : chip; };
export const payState = s => (s.status === 'Processing' ? 'Processing' : s.status !== 'Processed' ? 'Draft' : s.net - s.paid <= 0.004 ? 'Paid' : s.batchid ? 'In NEFT file' : s.paid > 0 ? 'Part paid' : 'To pay');
export const Failures = ({ items, title = 'Not done' }) => (items?.length ? <Alert severity="warning" sx={{ borderRadius: '14px' }}><b>{title}: {items.length}</b>{items.slice(0, 50).map((f, i) => <div key={i}>{typeof f === 'string' ? f : `${f.employee}: ${f.reason}`}</div>)}{items.length > 50 && <div>and {items.length - 50} more</div>}</Alert> : null);
export const Pick = ({ label, value, onChange, options, all, error, sx, ...p }) => <TextField select size="small" label={label} value={value} onChange={e => onChange(e.target.value)} error={!!error} helperText={error || undefined} InputLabelProps={{ shrink: true }} SelectProps={{ displayEmpty: true }} sx={{ minWidth: 170, ...sx }} {...p}>{all !== undefined && <MenuItem value="">{all}</MenuItem>}{options.map(o => (Array.isArray(o) ? <MenuItem key={o[0]} value={o[0]}>{o[1]}</MenuItem> : <MenuItem key={o} value={o}>{o}</MenuItem>))}</TextField>;
export const DateField = ({ label, value, onChange, error, sx, ...p }) => <TextField size="small" type="date" label={label} value={value} onChange={e => onChange(e.target.value)} error={!!error} helperText={error || undefined} InputLabelProps={{ shrink: true }} sx={{ minWidth: 160, ...sx }} {...p} />;
export const SelectionBar = ({ n, children, onClear }) => (n ? <Stack direction="row" gap={1.25} alignItems="center" flexWrap="wrap" sx={{ p: 1.5, borderRadius: '18px', bgcolor: '#0f172a', color: '#fff', position: 'sticky', top: 8, zIndex: 5, boxShadow: '0 14px 30px rgba(15,23,42,.3)' }}><Typography sx={{ fontWeight: 700, px: 1, flex: 1 }}>{fmt(n)} selected</Typography>{children}<Button size="small" onClick={onClear} sx={{ color: '#cbd5e1' }}>Clear</Button></Stack> : null);

/* ---------- charts ---------- */
export function MonthChart({ rows, onPick }) {
  const max = Math.max(1, ...rows.map(r => r.net)); if (!rows.length) return <Typography color="text.secondary">Processed months appear here.</Typography>;
  return <Box><Stack direction="row" gap={2} sx={{ mb: 1.5 }}>{[['Paid', '#2563eb'], ['Still to pay', '#f59e0b']].map(([l, c]) => <Stack key={l} direction="row" gap={0.75} alignItems="center"><Box sx={{ width: 11, height: 11, borderRadius: '3px', bgcolor: c }} /><Typography variant="body2" color="text.secondary">{l}</Typography></Stack>)}</Stack>
    <Stack direction="row" gap={{ xs: 0.75, md: 1.5 }} alignItems="flex-end" sx={{ height: 210, borderBottom: '1px solid #cbd5e1' }}>{rows.map(r => { const left = Math.max(0, r.net - r.paid); return <Tooltip key={r.period} arrow title={<Box>{r.label}<div>Net: {money(r.net)}</div><div>Paid: {money(r.paid)}</div><div>Still to pay: {money(left)}</div><div>{fmt(r.employees)} employees</div></Box>}><ButtonBase aria-label={`${r.label}: net ${money(r.net)}`} onClick={() => onPick(r.period)} sx={{ flex: 1, maxWidth: 74, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', borderRadius: '8px', '&:hover': { bgcolor: '#f1f5f9' } }}><Typography sx={{ fontSize: '11.5px !important', fontWeight: 700, color: '#334155', mb: 0.5, whiteSpace: 'nowrap' }}>{short(r.net)}</Typography>
      {left > 0 && <Box sx={{ width: '70%', height: `${left / max * 78}%`, bgcolor: '#f59e0b', borderRadius: '4px 4px 0 0', mb: r.paid > 0 ? '2px' : 0 }} />}{r.paid > 0 && <Box sx={{ width: '70%', height: `${r.paid / max * 78}%`, bgcolor: '#2563eb', borderRadius: left > 0 ? 0 : '4px 4px 0 0' }} />}</ButtonBase></Tooltip>; })}</Stack>
    <Stack direction="row" gap={{ xs: 0.75, md: 1.5 }} sx={{ mt: 0.75 }}>{rows.map(r => <Typography key={r.period} sx={{ flex: 1, maxWidth: 74, textAlign: 'center', fontSize: '11.5px !important', color: C.slate }}>{new Date(`${r.period}-01T00:00:00`).toLocaleDateString('en-IN', { month: 'short', year: '2-digit' })}</Typography>)}</Stack></Box>;
}
export function Bars({ rows, color = '#2563eb' }) { const max = Math.max(1, ...rows.map(r => r.net)); return rows.length ? <Stack gap={1.25}>{rows.slice(0, 8).map(r => <Tooltip key={r.name} title={`${r.name}: ${money(r.net)}`}><Box><Stack direction="row" gap={1}><Typography noWrap sx={{ flex: 1, fontSize: '13.5px !important', fontWeight: 600, color: '#334155' }}>{r.name}</Typography><Typography sx={{ fontSize: '13.5px !important', fontWeight: 800 }}>{short(r.net)}</Typography></Stack><Box sx={{ mt: 0.5, height: 10, borderRadius: '4px', bgcolor: '#eef2ff' }}><Box sx={{ height: 10, borderRadius: '0 4px 4px 0', bgcolor: color, width: `${Math.max(1, r.net / max * 100)}%` }} /></Box></Box></Tooltip>)}{rows.length > 8 && <Typography variant="caption" color="text.secondary">and {rows.length - 8} more in the salary sheet</Typography>}</Stack> : <Typography color="text.secondary">Process a salary to see the departments.</Typography>; }

/* ---------- print and files ---------- */
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const letterhead = ins => `<header>${/^https?:\/\//i.test(ins?.logolink || '') ? `<img src="${esc(ins.logolink)}" alt="">` : ''}<div><h1>${esc(ins?.institutionname || '')}</h1><p>${esc(ins?.address || '')}</p></div></header>`;
export const printPage = (title, body, landscape) => `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>@page{size:A4 ${landscape ? 'landscape' : 'portrait'};margin:12mm}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}body{font:${landscape ? '10.5' : '12'}px/1.45 Inter,"Segoe UI",Arial,sans-serif;color:#0f172a;margin:0;padding:16px}@media print{body{padding:0}}header{display:flex;gap:14px;align-items:center;border-bottom:2px solid #1d4ed8;padding-bottom:10px;margin-bottom:12px}header img{height:52px;max-width:120px;object-fit:contain}h1{font-size:19px;margin:0}h2{font-size:15px;margin:10px 0 6px}p{margin:3px 0}table{width:100%;border-collapse:collapse;margin:8px 0}th{background:#eff6ff;text-align:left}th,td{border:1px solid #cbd5e1;padding:5px 7px;vertical-align:top}.n{text-align:right;white-space:nowrap}.sum td{font-weight:700;background:#f8fafc}thead{display:table-header-group}tr{break-inside:avoid}.page{break-after:page}.page:last-child{break-after:auto}.two{display:grid;grid-template-columns:1fr 1fr;gap:0 18px}.sign{display:flex;justify-content:space-between;margin-top:52px;break-inside:avoid}.sign span{border-top:1px solid #0f172a;padding-top:4px;min-width:160px;text-align:center}</style></head><body>${body}</body></html>`;
export const htmlTable = (columns, rows, foot) => `<table><thead><tr>${columns.map(c => `<th class="${c.num ? 'n' : ''}">${esc(c.label)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${columns.map(c => `<td class="${c.num ? 'n' : ''}">${esc(c.text ? c.text(r) : c.num ? money(r[c.key]) : r[c.key])}</td>`).join('')}</tr>`).join('')}${foot ? `<tr class="sum">${columns.map((c, i) => `<td class="${c.num ? 'n' : ''}">${i === 0 ? 'Total' : c.num && foot[c.key] !== undefined ? esc(money(foot[c.key])) : ''}</td>`).join('')}</tr>` : ''}</tbody></table>`;
export function PrintPreview({ doc, onClose }) {
  const frame = useRef(null); if (!doc) return null;
  return <Popup title="Print preview" note="To save a PDF, choose Save as PDF in the print window" icon={PrintOutlined} color={C.blue} maxWidth="lg" onClose={onClose} actions={<><Button onClick={onClose}>Close</Button><Button variant="contained" startIcon={<PrintOutlined />} onClick={() => { frame.current?.contentWindow?.focus(); frame.current?.contentWindow?.print(); }} sx={primary(C.blue)}>Print</Button></>}><Box sx={{ bgcolor: '#e2e8f0', p: 1.5, borderRadius: '14px' }}><Box component="iframe" ref={frame} title="Print preview" srcDoc={printColours(doc)} sx={{ width: '100%', height: '62vh', border: 0, bgcolor: '#fff', borderRadius: '8px', display: 'block' }} /></Box></Popup>;
}
const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'], TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
const words = n => (n < 20 ? ONES[n] : n < 100 ? `${TENS[Math.floor(n / 10)]} ${ONES[n % 10]}` : n < 1000 ? `${ONES[Math.floor(n / 100)]} Hundred ${words(n % 100)}` : n < 1e5 ? `${words(Math.floor(n / 1000))} Thousand ${words(n % 1000)}` : n < 1e7 ? `${words(Math.floor(n / 1e5))} Lakh ${words(n % 1e5)}` : `${words(Math.floor(n / 1e7))} Crore ${words(n % 1e7)}`).trim().replace(/\s+/g, ' ');
export function inWords(n) { const v = round(n), r = Math.floor(v), p = Math.round((v - r) * 100); return `Rupees ${r ? words(r) : 'Zero'}${p ? ` and ${words(p)} Paise` : ''} Only`; }
export async function saveBankFile(f) {
  if (f.filetype === 'xlsx') { const XLSX = await import('xlsx'), book = XLSX.utils.book_new(), ws = XLSX.utils.aoa_to_sheet(f.aoa); // Every cell stays text, so account numbers keep their zeros.
    ws['!cols'] = f.aoa[0].map((_, i) => ({ wch: Math.min(34, Math.max(12, ...f.aoa.slice(0, 50).map(r => String(r[i]).length + 2))) })); XLSX.utils.book_append_sheet(book, ws, 'Payments'); XLSX.writeFile(book, f.filename); return; }
  const url = URL.createObjectURL(new Blob([f.text], { type: 'text/plain;charset=utf-8' })), a = document.createElement('a'); a.href = url; a.download = f.filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
}
export const Output = ({ name, rows, doc, disabled }) => { const [html, setHtml] = useState(''); return <><Tooltip title="Excel"><span><IconButton aria-label="Download Excel" disabled={disabled} onClick={() => exportExcel(name, rows())}><DownloadOutlined /></IconButton></span></Tooltip><Tooltip title="Print preview"><span><IconButton aria-label="Print preview" disabled={disabled} onClick={() => setHtml(doc())}><PrintOutlined /></IconButton></span></Tooltip><PrintPreview doc={html} onClose={() => setHtml('')} /></>; };

/* ---------- Excel uploads ---------- */
const UPLOAD = {
  ledgermap: { kind: 'payledgermap', title: 'Upload ledger mapping', note: 'One row for each salary item. The template lists your items and ledgers on its other sheets. Payable ledger code is only for employer contributions.', columns: ['type', 'item', 'account', 'due'] },
  structures: { kind: 'paystructures', title: 'Upload salary structures', note: 'One row for each component. Type is Earning, Deduction or Employer contribution (part of CTC only). Rows with the same structure name make one structure.', columns: ['structure', 'component', 'type', 'amount', 'percent'] },
  components: { kind: 'paycomponents', title: 'Upload salary components of employees', note: 'One row for each employee and component. Only these components change; the rest of the salary stays. A percent of Basic needs a Basic, saved before or in this file.', columns: ['email', 'employee', 'component', 'type', 'amount', 'percent', 'effectivedate', 'net'] },
  unpaid: { kind: 'payunpaid', title: 'Upload leave without pay', note: 'One row for each employee, in full or half days. 0 removes the unpaid days.', columns: ['email', 'employee', 'days'] },
  deductions: { kind: 'paydeductions', title: 'Upload deductions', note: 'One row for each employee and deduction. If the employee already has this item, the amount is replaced.', columns: ['email', 'employee', 'item', 'amount', 'remarks'] },
  adjustments: { kind: 'payadjust', title: 'Upload salary adjustments', note: 'One row for each employee and item of the chosen month. Amount is the new amount, not the difference. An item that is not in the salary is added.', columns: ['email', 'employee', 'item', 'type', 'now', 'amount', 'net'] },
  reversals: { kind: 'payreverse', title: 'Upload reversals of paid salary', note: 'One row for each employee and paid item. Months are written as YYYY-MM, like 2026-11.', columns: ['email', 'employee', 'from', 'item', 'amount', 'to'] },
  assign: { kind: 'payassign', title: 'Upload salary assignments', note: 'Leave Basic empty to use the Basic of the structure.', columns: ['email', 'employee', 'structure', 'effectivedate', 'basic', 'net'] },
  variable: { kind: 'payvariable', title: 'Upload variable salary', note: 'One row for each employee and item. For the item Unpaid days, enter the number of days in Amount.', columns: ['email', 'employee', 'item', 'type', 'amount', 'remarks'] },
  banks: { kind: 'paybanks', title: 'Upload employee bank accounts', note: 'In Excel, keep the Account number column as text so that zeros at the start are not lost.', columns: ['email', 'employee', 'accountholdername', 'bankname', 'accountnumber', 'ifsccode'] },
  taxpeople: { kind: 'paytaxpeople', title: 'Upload employee tax details', note: 'Empty cells keep what is already saved. Paid earlier means the salary of this tax year that was not processed in Payroll dashboard 2.', columns: ['email', 'employee', 'pan', 'uan', 'esinumber', 'dob', 'openinggross', 'openingtds'] },
  ledger: { kind: 'payledger', title: 'Upload ledger entries', note: 'For amounts outside the monthly salary, such as an advance.', columns: ['email', 'employee', 'date', 'item', 'type', 'amount', 'duedate'] }
};
const NAMES = { employee: 'Employee', net: 'In hand', now: 'Amount now' };
export function Upload({ kind, body, lists, onClose, onDone }) {
  const u = UPLOAD[kind], t = templates[u.kind], columns = u.columns.map(k => [k, NAMES[k] || Object.keys(t.headers).find(h => t.headers[h] === k)]);
  const check = useCallback(async file => post(`/upload/${kind}/check`, { ...body, rows: await readUpload(u.kind, file) }), [kind, body, u.kind]);
  return <BulkUpload title={u.title} note={u.note} color={C.blue} icon={CloudUploadOutlined} columns={columns} onTemplate={() => saveTemplate(u.kind, `payroll_${kind}_template`, t.samples, lists)} check={check} send={async (rows, progress) => { const r = await post(`/upload/${kind}`, { ...body, rows }); progress(100); return r.results; }} onClose={onClose} onDone={onDone} resultColumns={[['name', 'Name'], ['item', 'Item']]} />;
}
export { Heading };
