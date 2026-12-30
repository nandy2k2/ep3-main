// Fees > Fees receipt settings: the columns and headings of a receipt, the terms printed at its end, and the receipt number format.
// The receipts of the application, entrance test and provisional admission fee follow these settings, or get their own.
// Click a card to change it beside a live preview. The drafts live in the popups, so typing does not re-render the page.
import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Box, Button, ButtonBase, Chip, CircularProgress, IconButton, LinearProgress, MenuItem, Skeleton, Snackbar, Stack, Switch, TextField } from '@mui/material';
import { ArrowBackRounded, ArrowDownwardRounded, ArrowUpwardRounded, AssignmentTurnedInOutlined, CheckCircleRounded, EventAvailableOutlined, GavelOutlined, HowToRegOutlined, LinkRounded, NumbersRounded, QuizOutlined, RadioButtonUncheckedRounded, ReceiptLongOutlined, RestartAltRounded, SaveOutlined, SchoolOutlined, TableRowsOutlined, TitleRounded, TuneRounded } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import ep1 from '../api/ep1';
import global1 from './global1';
import { HeroButton, Page, problem } from './OnboardingKit';
import { Popup, T } from './FeesReportParts';
import { COLUMNS, columnsOf, itemsHtml, termsHtml } from './feeReceiptLayout';
import { esc, receiptHtml } from './feeReceiptPrint';

const URL = '/api/v2/fee-receipt-settings', auth = () => ({ headers: { Authorization: `Bearer ${global1.token}` } });
const KIND = { counter: ['Counter fee receipt', 'Receipts made at the fee counter or by QR payment'], ledger: ['Fees Receipt page', 'Receipts printed for students from the fees ledger'] };
// The three admission receipts: name, icon, colour, letters of the ready number format and sample amount.
export const FEES = { application: ['Application fee', AssignmentTurnedInOutlined, '#4f46e5', 'APP', 500], entrance: ['Entrance test fee', QuizOutlined, '#c2410c', 'ENT', 1000], provisional: ['Provisional admission fee', HowToRegOutlined, '#0f766e', 'PRO', 10000] };
export const RESETS = [['fy', 'Every financial year (1 April)'], ['year', 'Every calendar year (1 January)'], ['month', 'Every month'], ['never', 'Never']];
const TOKENS = [['NO', 'Running number'], ['FY', 'Financial year'], ['FYS', 'Financial year, short'], ['YYYY', 'Year'], ['YY', 'Year, short'], ['MM', 'Month'], ['AY', 'Academic year of the fee'], ['PROGRAM', 'Program code']];
const READY = [['RCPT/{FY}/{NO}', 'fy'], ['FEE-{YYYY}-{NO}', 'year'], ['{YY}{MM}-{NO}', 'month'], ['R{NO}', 'never']];

const two = n => String(n % 100).padStart(2, '0');
export function numberParts(date = new Date()) { const y = date.getFullYear(), m = date.getMonth() + 1, s = m > 3 ? y : y - 1; return { FY: `${s}-${two(s + 1)}`, FYS: `${two(s)}-${two(s + 1)}`, YYYY: String(y), YY: two(y), MM: two(m) }; }
export const example = (d, no, date) => { const p = numberParts(date), v = { ...p, AY: p.FY, PROGRAM: 'BCOM' }; return d.format.replace(/\{([^{}]*)\}/g, (all, k) => (k === 'NO' ? String(no).padStart(Number(d.digits) || 1, '0') : v[k] ?? all)); };
// The same rules as services/feeReceiptSettings.js on the server.
export function numberErrors(d) {
  const e = {}, t = [...d.format.matchAll(/\{([^{}]*)\}/g)].map(m => m[1]), has = (...x) => x.some(k => t.includes(k)), bad = t.find(k => !TOKENS.some(x => x[0] === k));
  if (!d.format.trim()) e.format = 'Enter the format'; else if (d.format.trim().length > 60) e.format = 'Use at most 60 letters'; else if (bad !== undefined) e.format = `{${bad}} is not known`;
  else if (!/^[A-Za-z0-9/_.\-# ]*$/.test(d.format.replace(/\{[^{}]*\}/g, ''))) e.format = 'Use only letters, numbers, spaces and / - _ . #';
  else if (t.filter(k => k === 'NO').length !== 1) e.format = 'Add the running number {NO} once';
  else if (d.reset === 'fy' && !has('FY', 'FYS')) e.format = 'Add the financial year, because the number starts again every financial year';
  else if (d.reset === 'year' && !has('YYYY', 'YY')) e.format = 'Add the year, because the number starts again every year';
  else if (d.reset === 'month' && !(has('MM') && has('YYYY', 'YY', 'FY', 'FYS'))) e.format = 'Add the month and the year, because the number starts again every month';
  if (!/^\d+$/.test(String(d.next)) || Number(d.next) < 1 || Number(d.next) >= 1e8) e.next = 'Enter a whole number from 1';
  return e;
}
export function columnErrors(list) {
  const e = {}, seen = new Set();
  for (const c of list) { const l = c.label.trim().replace(/\s+/g, ' '), k = l.toLowerCase(); if (c.show && !l) e[c.key] = 'Enter a heading'; else if (l.length > 40) e[c.key] = 'Use at most 40 letters'; else if (c.show && seen.has(k)) e[c.key] = 'Another column has this heading'; if (c.show) seen.add(k); }
  if (!list.some(c => c.show)) e.columns = 'Show at least one column';
  return e;
}
const starting = kind => COLUMNS[kind].map(([key, label, , show]) => ({ key, label, show }));

/* ---------- live preview with made-up figures ---------- */
const ITEMS = [{ feegroup: 'Tuition', feeitem: 'Tuition fee', feecategory: 'General', feetype: 'Regular', feebook: 'Main', academicyear: '2026-27', semester: '1', noofitems: 1, unitamount: 40000, amount: 40000, previouspaid: 10000, previousbalance: 30000, paidamount: 20000, newpaid: 30000, newbalance: 10000, concession: 0, paid: 30000, balance: 10000, paymode: 'UPI', paydetails: 'Ref 4471', paiddate: '2026-07-14' },
  { feegroup: 'Library', feeitem: 'Library fee', feecategory: 'General', feetype: 'Regular', feebook: 'Main', academicyear: '2026-27', semester: '1', noofitems: 1, unitamount: 1500, amount: 1500, previouspaid: 0, previousbalance: 1500, paidamount: 1500, newpaid: 1500, newbalance: 0, concession: 0, paid: 1500, balance: 0, paymode: 'Cash', paydetails: '', paiddate: '2026-07-14' }];
const SAMPLE = { admissionyear: '2025-26', student: 'Asha Kumar', regno: 'S-101', program: 'Bachelor of Commerce', programcode: 'BCOM', academicyear: '2026-27', semester: '1', section: 'A', paymode: 'UPI', referenceNumber: '4471', paiddate: '2026-07-14', totalpaid: 21500, items: ITEMS };
const LEDGER_COLUMNS = [['feegroup', 'Fee Group'], ['feeitem', 'Fee Item'], ['paid', 'Paid'], ['paymode', 'Pay Mode'], ['paydetails', 'Pay Details'], ['paiddate', 'Pay Date']];
const ledgerHtml = s => `<!doctype html><title>Receipt</title><style>body{font-family:Arial;font-size:12px;color:#0f172a;margin:14px}h2{text-align:center;font-size:17px;margin:4px}table{width:100%;border-collapse:collapse;margin-top:14px}th,td{border:1px solid #cbd5e1;padding:6px;text-align:left;overflow-wrap:anywhere}th,tfoot td{background:#eef3f7;font-weight:700}.n{text-align:right}</style><h2>Your institution</h2><h2>Fees Receipt</h2><p>Name: <b>Asha Kumar</b> &nbsp; Reg no: <b>S-101</b>${s.admissionyear ? ` &nbsp; ${esc(s.admissionyear)}: <b>2025-26</b>` : ''}</p>${itemsHtml(columnsOf(s, 'ledger', LEDGER_COLUMNS), ITEMS, 'paid', 31500)}${termsHtml(s)}`;
export const previewHtml = (kind, settings, number) => (kind === 'ledger' ? ledgerHtml(settings) : receiptHtml({ receipt: { ...SAMPLE, transactionid: number || 'CF2-1-1784000000000' }, institution: { institutionname: 'Your institution', address: 'Your address' }, note: '', settings }, { group: true, address: false, semester: true }));
// An admission receipt with its own heading and one line.
export const feePreview = (scope, settings, number) => { const [name, , , , amount] = FEES[scope], item = { feegroup: 'Admission', feeitem: name, feecategory: 'Admission', academicyear: '2027-28', noofitems: 1, unitamount: amount, amount, previouspaid: 0, previousbalance: amount, paidamount: amount, newpaid: amount, newbalance: 0 }; return receiptHtml({ receipt: { ...SAMPLE, regno: '', section: '', semester: '', applicationno: 'APP/2027-28/0001', academicyear: '2027-28', admissionyear: '2027-28', heading: settings.heading?.trim() || `${name} receipt`, totalpaid: amount, items: [item], receiptno: number || `${FEES[scope][3]}-1024` }, institution: { institutionname: 'Your institution', address: 'Your address' }, note: '', settings }, { group: false, address: false, semester: false }); };
const htmlOf = (scope, kind, settings) => (scope ? feePreview(scope, settings) : previewHtml(kind, settings));
const Preview = memo(function Preview({ html }) {
  const [shown, setShown] = useState(html), box = useRef(null), [scale, setScale] = useState(0.6);
  useEffect(() => { const t = setTimeout(() => setShown(html), 250); return () => clearTimeout(t); }, [html]);
  useEffect(() => { const fit = () => box.current?.clientWidth && setScale(Math.min(1, box.current.clientWidth / 760)); fit(); window.addEventListener('resize', fit); const seen = typeof ResizeObserver === 'function' && box.current ? new ResizeObserver(fit) : null; seen?.observe(box.current); return () => { window.removeEventListener('resize', fit); seen?.disconnect(); }; }, []);
  return <Box sx={{ minWidth: 0, position: { lg: 'sticky' }, top: 0 }}><T bold size={13} muted sx={{ mb: 1 }}>Preview</T><Box sx={{ borderRadius: '16px', border: '1px solid #e2e8f0', p: 1.5, bgcolor: '#fff' }}><Box ref={box} sx={{ overflow: 'hidden', height: 780 * scale }}>
    <iframe title="Receipt preview" sandbox="" srcDoc={shown} style={{ width: 760, height: 780, border: 0, transform: `scale(${scale})`, transformOrigin: '0 0', background: '#fff' }} /></Box></Box></Box>;
});

/* ---------- popups ---------- */
function useSaver(part, onSaved, onClose, scope) {
  const [busy, setBusy] = useState(false), [failed, setFailed] = useState(null);
  const save = async (value, text) => { setBusy(true); setFailed(null); try { const r = await ep1.post(`${URL}/save`, { part, value, ...(scope ? { scope } : {}) }, auth()); onSaved(r.data.data, text); onClose(); } catch (e) { setFailed(problem(e)); } setBusy(false); };
  return { busy, failed, save };
}
const Actions = ({ busy, bad, onClose, onSave, extra }) => <>{extra}<Box sx={{ flex: 1 }} /><Button onClick={onClose} disabled={busy}>Cancel</Button><Button variant="contained" startIcon={busy ? <CircularProgress size={16} color="inherit" /> : <SaveOutlined />} disabled={busy || bad} onClick={onSave}>Save</Button></>;
const Sides = ({ children }) => <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1fr) minmax(0, 1.1fr)' }, alignItems: 'start' }}>{children}</Box>;
const Failed = ({ failed }) => (failed ? <Alert severity="error" sx={{ mb: 2 }}>{failed.message}</Alert> : null);
const Flag = ({ on, onChange, label, note }) => <Stack direction="row" alignItems="center" gap={1} sx={{ p: 1.5, borderRadius: '14px', bgcolor: on ? '#ecfdf5' : '#f8fafc', border: '1px solid', borderColor: on ? '#a7f3d0' : '#e2e8f0' }}><Box sx={{ flex: 1 }}><T bold>{label}</T><T muted size={12.5}>{note}</T></Box><Switch checked={on} onChange={e => onChange(e.target.checked)} inputProps={{ 'aria-label': label }} /></Stack>;

const ColumnRow = memo(function ColumnRow({ col, error, first, last, onSet, onMove }) {
  const name = COLUMNS_NAME[col.key] || col.key;
  return <Stack direction="row" alignItems="flex-start" gap={0.75} sx={{ p: 1, borderRadius: '14px', border: '1px solid', borderColor: col.show ? '#c7d2fe' : '#e2e8f0', bgcolor: col.show ? '#fff' : '#f8fafc' }}>
    <Switch checked={col.show} onChange={e => onSet(col.key, { show: e.target.checked })} inputProps={{ 'aria-label': `Show ${name}` }} />
    <TextField size="small" fullWidth label={name} value={col.label} onChange={e => onSet(col.key, { label: e.target.value })} disabled={!col.show} error={!!error} helperText={error} inputProps={{ 'aria-label': `Heading for ${name}` }} />
    <IconButton size="small" aria-label={`Move ${name} up`} disabled={first} onClick={() => onMove(col.key, -1)}><ArrowUpwardRounded fontSize="small" /></IconButton>
    <IconButton size="small" aria-label={`Move ${name} down`} disabled={last} onClick={() => onMove(col.key, 1)}><ArrowDownwardRounded fontSize="small" /></IconButton>
  </Stack>;
});
const COLUMNS_NAME = Object.fromEntries([...COLUMNS.ledger, ...COLUMNS.counter].map(([k, l]) => [k, k === 'sl' ? 'Serial number' : l]));
function ColumnsPopup({ kind, data, scope, onSaved, onClose }) {
  const [list, setList] = useState(() => (data[kind].length ? data[kind].map(c => ({ ...c, label: c.label || '' })) : starting(kind))), { busy, failed, save } = useSaver(kind, onSaved, onClose, scope), errors = columnErrors(list), bad = Object.keys(errors).length > 0;
  const set = useCallback((key, patch) => setList(l => l.map(c => (c.key === key ? { ...c, ...patch } : c))), []);
  const move = useCallback((key, by) => setList(l => { const i = l.findIndex(c => c.key === key), j = i + by; if (j < 0 || j >= l.length) return l; const n = [...l]; [n[i], n[j]] = [n[j], n[i]]; return n; }), []);
  const html = useMemo(() => htmlOf(scope, kind, { ...shown(data), terms: data.terms.on ? data.terms : null, [kind]: list }), [kind, data, list, scope]);
  return <Popup open onClose={busy ? undefined : onClose} width="lg" icon={TableRowsOutlined} color="#4f46e5" title={`${scope ? `${FEES[scope][0]} receipt` : KIND[kind][0]}: columns`} subtitle="Switch a column on or off, type its heading and move it" actions={<Actions busy={busy} bad={bad} onClose={onClose} onSave={() => save(list, 'Columns saved')} extra={data[kind].length > 0 && <Button color="warning" startIcon={<RestartAltRounded />} disabled={busy} onClick={() => save(null, 'The original columns are back')}>Original columns</Button>} />}>
    <Failed failed={failed} />{errors.columns && <Alert severity="warning" sx={{ mb: 2 }}>{errors.columns}</Alert>}
    <Sides><Stack gap={1}>{list.map((c, i) => <ColumnRow key={c.key} col={c} error={errors[c.key] || failed?.errors?.[c.key]} first={!i} last={i === list.length - 1} onSet={set} onMove={move} />)}</Stack><Preview html={html} /></Sides>
  </Popup>;
}
function TermsPopup({ data, scope, onSaved, onClose }) {
  const [d, setD] = useState(() => ({ on: data.terms.on || !data.terms.text, title: data.terms.title || '', text: data.terms.text || '' })), { busy, failed, save } = useSaver('terms', onSaved, onClose, scope), [tried, setTried] = useState(false);
  const errors = { ...(d.on && !d.text.trim() ? { text: 'Enter the terms and conditions' } : d.text.length > 4000 ? { text: 'Use at most 4000 letters' } : {}), ...(d.title.trim().length > 80 ? { title: 'Use at most 80 letters' } : {}) };
  const html = useMemo(() => htmlOf(scope, 'counter', { ...shown(data), terms: d.on ? d : null }), [data, d, scope]);
  return <Popup open onClose={busy ? undefined : onClose} width="lg" icon={GavelOutlined} color="#0f766e" title="Terms and conditions" subtitle={`Printed at the end of every ${scope ? FEES[scope][0].toLowerCase() : 'fees'} receipt`} actions={<Actions busy={busy} onClose={onClose} onSave={() => { setTried(true); if (!Object.keys(errors).length) save(d, 'Terms and conditions saved'); }} />}>
    <Failed failed={failed} /><Sides><Stack gap={2}>
      <Flag on={d.on} onChange={on => setD(x => ({ ...x, on }))} label="Print on receipts" note={d.on ? 'New and old receipts show these terms' : 'The terms are kept but not printed'} />
      <TextField label="Heading" value={d.title} onChange={e => setD(x => ({ ...x, title: e.target.value }))} error={!!errors.title} helperText={errors.title || 'Leave empty for no heading'} />
      <TextField label="Terms and conditions" multiline minRows={9} maxRows={18} value={d.text} onChange={e => setD(x => ({ ...x, text: e.target.value }))} placeholder={'1. Fees once paid are not refunded.\n2. Keep this receipt safely.'} error={!!errors.text && (tried || d.text.length > 4000)} helperText={((tried || d.text.length > 4000) && errors.text) || `${d.text.length} of 4000 letters. Write each point on a new line.`} />
    </Stack><Preview html={html} /></Sides>
  </Popup>;
}
// What a preview needs from the saved settings.
const shown = data => ({ ...data, admissionyear: data.student?.admissionyear ? data.student.label : '' });
function StudentPopup({ data, scope, onSaved, onClose }) {
  const [d, setD] = useState(() => ({ admissionyear: !!data.student?.admissionyear, label: data.student?.label || 'Admission year' })), { busy, failed, save } = useSaver('student', onSaved, onClose, scope);
  const error = d.admissionyear && !d.label.trim() ? 'Enter a heading' : d.label.trim().length > 40 ? 'Use at most 40 letters' : '';
  const html = useMemo(() => htmlOf(scope, 'counter', { ...data, terms: data.terms.on ? data.terms : null, admissionyear: d.admissionyear ? d.label.trim() : '' }), [data, d, scope]);
  return <Popup open onClose={busy ? undefined : onClose} width="lg" icon={EventAvailableOutlined} color="#7c3aed" title="Admission year on receipts" subtitle={`Printed beside the student details of every ${scope ? FEES[scope][0].toLowerCase() : 'fees'} receipt`} actions={<Actions busy={busy} bad={!!error} onClose={onClose} onSave={() => save(d, d.admissionyear ? 'The admission year is now printed' : 'The admission year is no longer printed')} />}>
    <Failed failed={failed} /><Sides><Stack gap={2}>
      <Flag on={d.admissionyear} onChange={admissionyear => setD(x => ({ ...x, admissionyear }))} label="Print the admission year" note={d.admissionyear ? 'New and old receipts show it' : 'Receipts show only the academic year of the fee'} />
      <TextField label="Heading" value={d.label} disabled={!d.admissionyear} onChange={e => setD(x => ({ ...x, label: e.target.value }))} error={!!error} helperText={error || 'For example Admission year or Batch'} />
      <Alert severity="info">{scope ? 'It is the academic year the applicant applied for.' : 'It comes from the admission year saved for the student. If a student has none, the line is left out. On admission fee receipts it is the year applied for.'}</Alert>
    </Stack><Preview html={html} /></Sides>
  </Popup>;
}
function NumberPopup({ data, scope, onSaved, onClose }) {
  const ready = scope ? [[`${FEES[scope][3]}/{FY}/{NO}`, 'fy'], [`${FEES[scope][3]}-{YYYY}-{NO}`, 'year'], [`${FEES[scope][3]}{YY}{MM}-{NO}`, 'month'], [`${FEES[scope][3]}{NO}`, 'never']] : READY;
  const n = data.number, [d, setD] = useState(() => ({ on: n.on || !n.format, format: n.format || ready[0][0], digits: n.digits || 5, reset: n.format ? n.reset : 'fy', next: String(data.next[n.format ? n.reset : 'fy']) })), [edited, setEdited] = useState(false), field = useRef(null);
  const { busy, failed, save } = useSaver('number', onSaved, onClose, scope), errors = numberErrors(d), bad = d.on && Object.keys(errors).length > 0, set = patch => setD(x => ({ ...x, ...patch }));
  const reset = value => { setEdited(false); set({ reset: value, next: String(data.next[value]) }); };
  const insert = token => { const el = field.current, at = el?.selectionStart ?? d.format.length, end = el?.selectionEnd ?? at; set({ format: `${d.format.slice(0, at)}{${token}}${d.format.slice(end)}` }); };
  const submit = () => save(d.on ? { on: true, format: d.format, digits: Number(d.digits), reset: d.reset, ...(edited ? { next: Number(d.next) } : {}) } : errors.format ? { on: false } : { on: false, format: d.format, digits: Number(d.digits), reset: d.reset }, d.on ? 'Receipt number format saved' : 'The receipt number format is off');
  const err = k => (d.on && (errors[k] || failed?.errors?.[k])) || '';
  return <Popup open onClose={busy ? undefined : onClose} width="md" icon={NumbersRounded} color="#c2410c" title="Receipt number format" subtitle={`Used for new ${scope ? FEES[scope][0].toLowerCase() : 'counter fee'} receipts. Receipts already made keep their number.`} actions={<Actions busy={busy} bad={bad} onClose={onClose} onSave={submit} />}>
    <Failed failed={failed} /><Stack gap={2.25}>
      <Flag on={d.on} onChange={on => set({ on })} label="Use my own receipt number" note={d.on ? 'Every new receipt gets the next number' : scope ? 'The older kind of number is printed, such as APF-1024' : 'The transaction ID is printed as the receipt number'} />
      {d.on && <>
        <Box sx={{ p: 2.5, borderRadius: '18px', color: '#fff', background: 'linear-gradient(120deg, #9a3412, #ea580c)' }}><T size={12.5} sx={{ opacity: 0.9 }}>Next receipt</T><T bold size={25} sx={{ overflowWrap: 'anywhere' }}>{errors.format || errors.next ? '—' : example(d, Number(d.next))}</T>{!errors.format && !errors.next && <T size={13} sx={{ opacity: 0.9 }}>Then {example(d, Number(d.next) + 1)}</T>}</Box>
        <Box><T bold size={13} sx={{ mb: 1 }}>Start from a ready format</T><Stack direction="row" gap={1} flexWrap="wrap">{ready.map(([f, r]) => <Chip key={f} label={example({ format: f, digits: d.digits }, 1)} onClick={() => { setEdited(false); set({ format: f, reset: r, next: String(data.next[r]) }); }} color={d.format === f ? 'warning' : 'default'} variant={d.format === f ? 'filled' : 'outlined'} />)}</Stack></Box>
        <TextField label="Format" value={d.format} inputRef={field} onChange={e => set({ format: e.target.value })} error={!!err('format')} helperText={err('format') || 'Type your own letters, then click below to add a changing part'} />
        <Stack direction="row" gap={1} flexWrap="wrap">{TOKENS.map(([k, l]) => <Chip key={k} size="small" label={`${l} {${k}}`} onClick={() => insert(k)} sx={{ bgcolor: '#fff7ed', color: '#9a3412', fontWeight: 600 }} />)}</Stack>
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1.6fr 1fr 1fr' } }}>
          <TextField select label="Start again from 1" value={d.reset} onChange={e => reset(e.target.value)}>{RESETS.map(([v, l]) => <MenuItem key={v} value={v}>{l}</MenuItem>)}</TextField>
          <TextField select label="Digits" value={d.digits} onChange={e => set({ digits: Number(e.target.value) })}>{[1, 2, 3, 4, 5, 6, 7, 8].map(v => <MenuItem key={v} value={v}>{'1'.padStart(v, '0')}</MenuItem>)}</TextField>
          <TextField label="Next number" value={d.next} onChange={e => { setEdited(true); set({ next: e.target.value }); }} error={!!err('next')} helperText={err('next')} inputProps={{ inputMode: 'numeric' }} />
        </Box>
        <T muted size={12.5}>The year and month come from the payment date. All programs share one running number.</T>
      </>}
    </Stack>
  </Popup>;
}

/* ---------- receipts of the admission fees ---------- */
const Choice = ({ on, color, title, note, icon: Icon, disabled, onClick }) => <ButtonBase onClick={onClick} disabled={disabled} role="radio" aria-checked={on} aria-label={title} sx={{ p: 2, borderRadius: '18px', textAlign: 'left', justifyContent: 'flex-start', gap: 1.5, border: '2px solid', borderColor: on ? color : '#e2e8f0', bgcolor: on ? `${color}0d` : '#fff', transition: 'all .15s', '&:hover': { borderColor: color } }}><Icon sx={{ color: on ? color : '#94a3b8' }} /><Box sx={{ flex: 1 }}><T bold size={15}>{title}</T><T muted size={12.5}>{note}</T></Box>{on ? <CheckCircleRounded sx={{ color }} /> : <RadioButtonUncheckedRounded sx={{ color: '#cbd5e1' }} />}</ButtonBase>;
const Row = ({ icon: Icon, title, text, color, onClick }) => <ButtonBase onClick={onClick} aria-label={`Change ${title.toLowerCase()}`} sx={{ width: '100%', p: 1.5, gap: 1.5, borderRadius: '16px', textAlign: 'left', border: '1px solid #e6eaf2', bgcolor: '#fff', '&:hover': { borderColor: color, bgcolor: `${color}08` } }}><Box sx={{ width: 38, height: 38, borderRadius: '12px', display: 'grid', placeItems: 'center', bgcolor: `${color}1a`, color, flexShrink: 0 }}><Icon fontSize="small" /></Box><Box sx={{ flex: 1, minWidth: 0 }}><T bold size={14.5}>{title}</T><T muted size={12.5} sx={{ overflowWrap: 'anywhere' }}>{text}</T></Box><T bold size={13} sx={{ color }}>Change</T></ButtonBase>;
function HeadingField({ scope, value, color, onSaved }) {
  const [text, setText] = useState(value), { busy, failed, save } = useSaver('heading', onSaved, () => {}, scope), long = text.trim().length > 60, same = text.trim() === value;
  useEffect(() => { setText(value); }, [value]);
  const go = async () => { await save(text.trim(), 'Heading saved'); };
  return <Stack direction="row" gap={1.5} alignItems="flex-start" sx={{ p: 1.5, borderRadius: '16px', border: '1px solid #e6eaf2' }}><Box sx={{ width: 38, height: 38, borderRadius: '12px', display: 'grid', placeItems: 'center', bgcolor: `${color}1a`, color, flexShrink: 0 }}><TitleRounded fontSize="small" /></Box><TextField size="small" fullWidth label="Heading of the receipt" placeholder={`${FEES[scope][0]} receipt`} value={text} onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !same && !long) go(); }} error={long || !!failed} helperText={long ? 'Use at most 60 letters' : failed?.message || `Leave empty for “${FEES[scope][0]} receipt”`} InputLabelProps={{ shrink: true }} /><Button disabled={busy || same || long} onClick={go} sx={{ color, mt: 0.25 }}>{busy ? <CircularProgress size={18} /> : 'Save'}</Button></Stack>;
}
const numberText = n => (n.number.on ? `Next receipt ${example(n.number, n.next[n.number.reset])}` : 'Off');
function FeePopup({ scope, data, onSaved, onClose }) {
  const [name, Icon, color] = FEES[scope], fee = data.fees[scope], used = fee.own ? fee : data, [open, setOpen] = useState(''), close = useCallback(() => setOpen(''), []), { busy, failed, save } = useSaver('own', onSaved, () => {}, scope);
  const choose = async own => { if (own === fee.own || busy) return; await save(own, own ? `The ${name.toLowerCase()} receipt now has its own settings` : `The ${name.toLowerCase()} receipt now follows the Fees receipt settings`); };
  const html = useMemo(() => feePreview(scope, { ...shown(used), heading: fee.own ? fee.heading : '', terms: used.terms.on ? used.terms : null }, used.number.on ? example(used.number, used.next[used.number.reset]) : ''), [scope, used, fee]);
  const columns = fee.counter.length ? fee.counter.filter(c => c.show).map(c => c.label).join(', ') : 'Original columns', props = { data: fee, scope, onSaved, onClose: close };
  return <Popup open onClose={onClose} width="lg" icon={Icon} color={color} title={`${name} receipt`} subtitle="Choose what this receipt shows. Changes are saved at once." actions={<><Box sx={{ flex: 1 }} /><Button variant="contained" onClick={onClose} sx={{ bgcolor: color, '&:hover': { bgcolor: color, filter: 'brightness(.92)' } }}>Done</Button></>}>
    <Failed failed={failed} /><Sides><Stack gap={1.5}>
      <Stack gap={1.25} role="radiogroup" aria-label="Settings of this receipt"><Choice on={!fee.own} color={color} icon={LinkRounded} title="Use the Fees receipt settings" note="Same columns, terms, admission year and running number as the fees receipt" disabled={busy} onClick={() => choose(false)} /><Choice on={fee.own} color={color} icon={TuneRounded} title="Own settings" note="Its own heading, columns, terms and running number" disabled={busy} onClick={() => choose(true)} /></Stack>
      {busy && <LinearProgress sx={{ borderRadius: 2 }} />}
      {fee.own ? <>
        <HeadingField scope={scope} value={fee.heading} color={color} onSaved={onSaved} />
        <Row icon={TableRowsOutlined} color={color} title="Columns" text={columns} onClick={() => setOpen('counter')} />
        <Row icon={GavelOutlined} color={color} title="Terms and conditions" text={fee.terms.on ? fee.terms.text.split('\n')[0].slice(0, 90) : 'Off'} onClick={() => setOpen('terms')} />
        <Row icon={EventAvailableOutlined} color={color} title="Admission year" text={fee.student.admissionyear ? `Shown as “${fee.student.label}”` : 'Off'} onClick={() => setOpen('student')} />
        <Row icon={NumbersRounded} color={color} title="Receipt number" text={numberText(fee)} onClick={() => setOpen('number')} />
      </> : <Alert severity="info" sx={{ borderRadius: '14px' }}>To change this receipt, change the Fees receipt settings, or choose Own settings. Own settings start as a copy.</Alert>}
    </Stack><Preview html={html} /></Sides>
    {open === 'counter' && <ColumnsPopup kind="counter" {...props} />}{open === 'terms' && <TermsPopup {...props} />}{open === 'student' && <StudentPopup {...props} />}{open === 'number' && <NumberPopup {...props} />}
  </Popup>;
}

/* ---------- page ---------- */
const Card = memo(function Card({ id, icon: Icon, color, title, note, on, status, children, onOpen }) {
  return <ButtonBase onClick={() => onOpen(id)} aria-label={`Change ${title}`} sx={{ textAlign: 'left', display: 'flex', flexDirection: 'column', alignItems: 'stretch', justifyContent: 'flex-start', p: 2.5, borderRadius: '22px', bgcolor: '#fff', border: '1px solid #e6eaf2', boxShadow: '0 10px 30px rgba(15,23,42,.05)', transition: 'transform .15s, box-shadow .15s', '&:hover': { transform: 'translateY(-3px)', boxShadow: `0 18px 36px ${color}22`, borderColor: `${color}66` } }}>
    <Stack direction="row" gap={1.5} alignItems="center"><Box sx={{ width: 46, height: 46, borderRadius: '14px', display: 'grid', placeItems: 'center', bgcolor: `${color}1a`, color, flexShrink: 0 }}><Icon /></Box><Box sx={{ flex: 1, minWidth: 0 }}><T bold size={17}>{title}</T><T muted size={13}>{note}</T></Box><Chip size="small" label={status} sx={{ fontWeight: 700, bgcolor: on ? '#ecfdf5' : '#f1f5f9', color: on ? '#047857' : '#475569' }} /></Stack>
    <Box sx={{ mt: 2, minHeight: 64 }}>{children}</Box><T bold size={13.5} sx={{ color, mt: 'auto', pt: 1.5 }}>Change</T>
  </ButtonBase>;
});
const Chips = ({ list }) => <Stack direction="row" gap={0.75} flexWrap="wrap">{list.map(l => <Chip key={l} size="small" label={l} sx={{ bgcolor: '#eef2ff', color: '#3730a3', fontWeight: 600 }} />)}</Stack>;
export default function FeeReceiptSettingsPage({ embedded }) {
  const navigate = useNavigate();
  const [data, setData] = useState(null), [error, setError] = useState(''), [open, setOpen] = useState(''), [toast, setToast] = useState('');
  const load = useCallback(() => { setError(''); ep1.get(URL, auth()).then(r => setData(r.data)).catch(e => setError(problem(e).message)); }, []);
  useEffect(load, [load]);
  const saved = useCallback((next, text) => { setData(next); setToast(text); }, []), close = useCallback(() => setOpen(''), []);
  const labels = kind => (data[kind].length ? data[kind].filter(c => c.show).map(c => c.label) : COLUMNS[kind].filter(c => c[3]).map(c => c[1]));
  const body = <>
    {error && <Alert severity="error" action={<Button color="inherit" onClick={load}>Try again</Button>}>{error}</Alert>}
    {!data && !error && <><LinearProgress sx={{ borderRadius: 2 }} /><Box sx={{ display: 'grid', gap: 2.25, gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' } }}>{[1, 2, 3, 4, 5].map(i => <Skeleton key={i} variant="rounded" height={190} sx={{ borderRadius: '22px' }} />)}</Box></>}
    {data && <Box sx={{ display: 'grid', gap: 2.25, gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' } }}>
      {['counter', 'ledger'].map(k => <Card key={k} id={k} icon={k === 'counter' ? TableRowsOutlined : SchoolOutlined} color={k === 'counter' ? '#4f46e5' : '#0369a1'} title={`${KIND[k][0]}: columns`} note={KIND[k][1]} on={data[k].length > 0} status={data[k].length ? 'Your columns' : 'Original'} onOpen={setOpen}><Chips list={labels(k)} /></Card>)}
      <Card id="terms" icon={GavelOutlined} color="#0f766e" title="Terms and conditions" note="Printed at the end of every receipt" on={data.terms.on} status={data.terms.on ? 'On' : 'Off'} onOpen={setOpen}><T muted size={13.5} sx={{ whiteSpace: 'pre-wrap', maxHeight: 84, overflow: 'hidden' }}>{data.terms.text || 'No terms added yet'}</T></Card>
      <Card id="student" icon={EventAvailableOutlined} color="#7c3aed" title="Admission year" note="Printed beside the student details" on={!!data.student?.admissionyear} status={data.student?.admissionyear ? 'On' : 'Off'} onOpen={setOpen}><T muted size={13.5}>{data.student?.admissionyear ? `Receipts show “${data.student.label}” with the student’s admission year` : 'Receipts show only the academic year of the fee'}</T></Card>
      <Card id="number" icon={NumbersRounded} color="#c2410c" title="Receipt number" note="Format and running number of new receipts" on={data.number.on} status={data.number.on ? 'On' : 'Off'} onOpen={setOpen}>{data.number.on ? <><T muted size={13}>Next receipt</T><T bold size={20} sx={{ overflowWrap: 'anywhere' }}>{example(data.number, data.next[data.number.reset])}</T></> : <T muted size={13.5}>The transaction ID is printed as the receipt number</T>}</Card>
    </Box>}
    {data?.fees && <><Box sx={{ mt: 1 }}><T bold size={19}>Receipts of admission fees</T><T muted>Each one uses the settings above, or its own.</T></Box>
      <Box sx={{ display: 'grid', gap: 2.25, gridTemplateColumns: { xs: '1fr', md: '1fr 1fr', lg: '1fr 1fr 1fr' } }}>{Object.entries(FEES).map(([k, [name, icon, color]]) => { const f = data.fees[k], used = f.own ? f : data; return <Card key={k} id={`fee:${k}`} icon={icon} color={color} title={`${name} receipt`} note={f.own ? f.heading || `${name} receipt` : 'Follows the Fees receipt settings'} on={f.own} status={f.own ? 'Own settings' : 'Shared'} onOpen={setOpen}><Stack gap={0.5}>{[['Terms', used.terms.on ? 'Printed' : 'Off'], ['Admission year', used.student?.admissionyear ? 'Printed' : 'Off'], ['Receipt number', numberText(used)]].map(([l, v]) => <Stack key={l} direction="row" justifyContent="space-between" gap={2}><T muted size={13}>{l}</T><T bold size={13} sx={{ textAlign: 'right', overflowWrap: 'anywhere' }}>{v}</T></Stack>)}</Stack></Card>; })}</Box></>}
    {data?.updatedAt && <T muted size={12.5}>Last changed by {data.updatedby || 'staff'} on {new Date(data.updatedAt).toLocaleString('en-IN')}</T>}
    {open.startsWith('fee:') && <FeePopup scope={open.slice(4)} data={data} onSaved={saved} onClose={close} />}
    {(open === 'counter' || open === 'ledger') && <ColumnsPopup kind={open} data={data} onSaved={saved} onClose={close} />}{open === 'terms' && <TermsPopup data={data} onSaved={saved} onClose={close} />}{open === 'student' && <StudentPopup data={data} onSaved={saved} onClose={close} />}{open === 'number' && <NumberPopup data={data} onSaved={saved} onClose={close} />}
    <Snackbar open={!!toast} autoHideDuration={3500} onClose={() => setToast('')}><Alert severity="success" variant="filled" onClose={() => setToast('')}>{toast}</Alert></Snackbar>
  </>;
  if (embedded) return <Stack gap={2.25}><Box><T bold size={22}>Fees receipt settings</T><T muted>Choose what a fees receipt shows and how it is numbered. Click a card to change it.</T></Box>{body}</Stack>;
  return <Page group="Fees" title="Fees receipt settings" subtitle="Choose what a fees receipt shows and how it is numbered. Click a card to change it." icon={ReceiptLongOutlined} hero="linear-gradient(120deg, #0f766e, #0369a1 55%, #4f46e5)" actions={<HeroButton startIcon={<ArrowBackRounded />} onClick={() => navigate('/fees-dashboard-admin')}>Back to Fees dashboard admin</HeroButton>}>{body}</Page>;
}
