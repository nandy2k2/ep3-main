// Shared pieces of the Onboarding pages: page frame, group cards, Excel upload popup, duplicate email popup and "add to
// list" popup. Everything that is typed into lives in its own popup, so typing never redraws the page behind it.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Avatar, Box, Button, ButtonBase, Chip, CircularProgress, Dialog, DialogContent, IconButton, LinearProgress, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { CheckCircleOutline, Close, CloudUploadOutlined, DownloadOutlined, ErrorOutline, MarkEmailReadOutlined, TableViewOutlined, UploadFileOutlined } from '@mui/icons-material';
import ep1 from '../api/ep1';
import global1 from './global1';
import MenuPageShell from './MenuPageShell';
import templates from './onboardingTemplates.json';
import { FieldTheme, inputScope } from './crm2FieldTheme';
import { Heading, Pill, Popup, fmt, plural, primary, surface } from './Crm2CampusVisitScreens';

export const API = '/api/v2/onboarding', OK = '#059669', WARN = '#d97706', BAD = '#dc2626', MUTED = '#64748b';
export const post = async (path, data) => (await ep1.post(`${API}${path}`, data, { headers: { Authorization: `Bearer ${global1.token}` } })).data;
export const fetchData = async (path, params) => (await ep1.get(`${API}${path}`, { params, headers: { Authorization: `Bearer ${global1.token}` } })).data;
export const problem = e => ({ ...(e?.response?.data || {}), message: e?.response?.status === 404 && !e.response.data?.message ? 'This is not available on the server yet. Restart or deploy the backend.' : e?.response?.data?.message || e?.message || 'Something went wrong' });
export function useDebounced(value, wait = 300) { const [v, setV] = useState(value); useEffect(() => { const t = setTimeout(() => setV(value), wait); return () => clearTimeout(t); }, [value, wait]); return v; }

export function Page({ title, subtitle, hero, icon: Icon, actions, children, group = 'Onboarding' }) {
  return <MenuPageShell title={title}><FieldTheme><Box sx={{ ...inputScope, p: { xs: 1.5, md: 3 }, minHeight: '100%', background: 'linear-gradient(180deg, #eef4ff, #f8fafc 320px)' }}>
    <Box sx={{ position: 'relative', overflow: 'hidden', borderRadius: '24px', p: { xs: 2.5, md: 3.5 }, mb: 2.5, color: '#fff', background: hero, boxShadow: '0 18px 40px rgba(30,41,99,.22)' }}>
      <Box sx={{ position: 'absolute', right: -60, top: -90, width: 260, height: 260, borderRadius: '50%', bgcolor: 'rgba(255,255,255,.09)' }} />
      <Stack direction={{ xs: 'column', md: 'row' }} alignItems={{ md: 'center' }} gap={2} sx={{ position: 'relative' }}>
        <Avatar variant="rounded" sx={{ width: 60, height: 60, borderRadius: '18px', bgcolor: 'rgba(255,255,255,.18)' }}><Icon sx={{ fontSize: 32 }} /></Avatar>
        <Box sx={{ flex: 1, minWidth: 0 }}><Typography sx={{ opacity: 0.85, fontSize: 13, fontWeight: 600 }}>{group}</Typography><Heading size={27} sx={{ color: '#fff' }}>{title}</Heading><Typography sx={{ opacity: 0.9, fontSize: 14.5 }}>{subtitle}</Typography></Box>
        <Stack direction="row" gap={1.25} flexWrap="wrap">{actions}</Stack>
      </Stack>
    </Box>
    <Stack spacing={2.25}>{children}</Stack>
  </Box></FieldTheme></MenuPageShell>;
}
export const HeroButton = ({ solid, color, ...props }) => <Button {...props} sx={{ borderRadius: '14px', px: 2.25, py: 1.1, fontWeight: 700, whiteSpace: 'nowrap', ...(solid ? { bgcolor: '#fff', color, '&:hover': { bgcolor: '#f1f5f9' } } : { color: '#fff', border: '1px solid rgba(255,255,255,.55)', '&:hover': { bgcolor: 'rgba(255,255,255,.14)' } }), '&.Mui-disabled': solid ? { bgcolor: 'rgba(255,255,255,.55)', color } : { color: 'rgba(255,255,255,.6)', bgcolor: 'transparent', borderColor: 'rgba(255,255,255,.3)' } }} />;

// Cards of groups (departments, programs) with their share; clicking one filters the page.
export function Groups({ title, items, value, onChange, color, limit = 8 }) {
  const [all, setAll] = useState(false), max = Math.max(1, ...items.map(i => i.n)); if (!items.length) return null;
  return <Box sx={{ ...surface, p: 2.25 }}><Stack direction="row" alignItems="center" sx={{ mb: 1.5 }}><Heading size={16} sx={{ flex: 1 }}>{title}</Heading>{items.length > limit && <Button size="small" onClick={() => setAll(v => !v)}>{all ? 'Show less' : `Show all ${items.length}`}</Button>}</Stack>
    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 1.25 }}>{(all ? items : items.slice(0, limit)).map(i => { const on = value === i.key;
      return <ButtonBase key={i.key} aria-pressed={on} aria-label={`${i.name} (${fmt(i.n)})`} onClick={() => onChange(on ? '' : i.key)} sx={{ display: 'block', textAlign: 'left', p: 1.5, borderRadius: '16px', border: '1px solid', borderColor: on ? color : '#e6eaf2', bgcolor: on ? alpha(color, 0.09) : '#fff', transition: 'all .15s', '&:hover': { borderColor: color, transform: 'translateY(-2px)' } }}>
        <Stack direction="row" gap={1} alignItems="flex-start"><Box sx={{ flex: 1, minWidth: 0 }}><Typography sx={{ fontWeight: 700, fontSize: 14, color: '#0f172a', overflowWrap: 'anywhere' }}>{i.name}</Typography>{i.note && <Typography variant="caption" color="text.secondary">{i.note}</Typography>}</Box><Typography component="div" sx={{ fontSize: '19px !important', fontWeight: 800, color }}>{fmt(i.n)}</Typography></Stack>
        <Box sx={{ mt: 1, height: 5, borderRadius: 3, bgcolor: alpha(color, 0.12) }}><Box sx={{ height: 5, borderRadius: 3, bgcolor: color, width: `${Math.max(4, (i.n / max) * 100)}%` }} /></Box>
      </ButtonBase>; })}</Box></Box>;
}

// Opens a master page in a popup (no menu), as required for "add to list" actions; the lists reload when it closes.
export function MasterFrame({ page, onClose }) {
  return page ? <Dialog open fullWidth maxWidth="xl" onClose={onClose} PaperProps={{ sx: { borderRadius: '20px' } }}><Stack direction="row" alignItems="center" sx={{ px: 3, py: 1.5, borderBottom: '1px solid #e6eaf2' }}><Heading sx={{ flex: 1 }}>{page.title}</Heading><IconButton aria-label="Close list" onClick={onClose}><Close /></IconButton></Stack>
    <DialogContent sx={{ p: 0, height: '78vh' }}><iframe title={page.title} src={`${page.path}${page.path.includes('?') ? '&' : '?'}embedded=1`} style={{ width: '100%', height: '100%', border: 0 }} /></DialogContent></Dialog> : null;
}
export function DuplicateEmail({ info, onClose }) {
  if (!info) return null;
  const list = info.list || [{ email: info.email, text: info.owner ? `Registered to ${info.owner.name} (${info.owner.role})` : 'Registered to another account' }];
  return <Popup title={list.length > 1 ? `${list.length} duplicate emails` : 'This email is already registered'} note={info.list ? 'These rows will not be saved' : 'Nothing was saved'} icon={MarkEmailReadOutlined} color={BAD} onClose={onClose} actions={<Button variant="contained" onClick={onClose} sx={primary(BAD)}>{info.list ? 'OK' : 'Change the email'}</Button>}>
    <Stack spacing={1}>{list.slice(0, 100).map((r, i) => <Box key={i} sx={{ p: 1.5, borderRadius: '14px', bgcolor: alpha(BAD, 0.06), border: `1px solid ${alpha(BAD, 0.2)}` }}><Typography sx={{ fontWeight: 800, overflowWrap: 'anywhere' }}>{r.email}</Typography><Typography variant="body2" color="text.secondary">{r.text}</Typography></Box>)}</Stack>
  </Popup>;
}

/* ---------- Excel ---------- */
const plain = v => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const ALIAS = { hrmonthly: Object.fromEntries(Array.from({ length: 31 }, (_, n) => [String(n + 1), `d${n + 1}`])), 'bank-statement': { valuedate: 'date', transactiondate: 'date', txndate: 'date', postingdate: 'date', trandate: 'date', chequenumber: 'chequenumber', chqno: 'chequenumber', chequeno: 'chequenumber', chqrefno: 'chequenumber', refnochequeno: 'chequenumber', instrumentno: 'chequenumber', instrumentnumber: 'chequenumber', bankname: 'bankname', credit: 'amount', creditamount: 'amount', creditamt: 'amount', creditinr: 'amount', deposit: 'amount', deposits: 'amount', depositamt: 'amount', depositamount: 'amount', narration: 'description', particulars: 'description', remarks: 'description', transactionremarks: 'description', refno: 'reference', transactionref: 'reference', referenceno: 'reference', utr: 'reference' }, payemployees: { subdepartment: 'subdepartment', employeeid: 'regno', employeecode: 'regno', empid: 'regno', name: 'name', phoneno: 'phone', emailid: 'email', login: 'email', loginid: 'email', aadhaarno: 'aadhar', aadhaarnumber: 'aadhar', pincode: 'pincode', bankaccountno: 'bankaccountno', bankacno: 'bankaccountno', payrollapplicable: 'payrollapplicable' }, employees: { pincode: 'pin', mobileno: 'mobile', mobilenumber: 'mobile', phoneno: 'phone', emailid: 'email' }, teachers: { facultyemail: 'facultyemail', module: 'modules', hours: 'hoursperweek' } };
export async function saveTemplate(kind, name, samples, lists = {}) {
  const XLSX = await import('xlsx'), book = XLSX.utils.book_new(), header = Object.keys(templates[kind].headers);
  const add = (title, rows, head) => { const ws = XLSX.utils.json_to_sheet(rows, head ? { header: head } : undefined); ws['!cols'] = (head || Object.keys(rows[0] || {})).map(h => ({ wch: Math.max(14, Math.min(34, h.length + 4)) })); XLSX.utils.book_append_sheet(book, ws, title); };
  add('Upload', samples, header);
  for (const [title, rows] of Object.entries(lists)) if (rows.length) add(title, rows);
  XLSX.writeFile(book, `${name}.xlsx`);
}
export async function readUpload(kind, file, limit = 2000) {
  if (!/\.(xlsx|xls|csv)$/i.test(file.name)) throw Error('Choose an Excel file (.xlsx, .xls or .csv)');
  if (file.size > 10 * 1024 * 1024) throw Error('The file is larger than 10 MB');
  const XLSX = await import('xlsx'), csv = /\.csv$/i.test(file.name), // CSV cells stay as typed: otherwise 10/01/2027 is read the American way, as 1 October
    book = XLSX.read(new Uint8Array(await file.arrayBuffer()), { type: 'array', raw: csv }), rows = XLSX.utils.sheet_to_json(book.Sheets[book.SheetNames[0]], { defval: '', blankrows: true });
  const { headers, required } = templates[kind], map = { ...ALIAS[kind], ...Object.fromEntries(Object.entries(headers).map(([h, f]) => [plain(h), f])) }, seen = new Set();
  const out = rows.map((r, i) => { const o = { rowNumber: i + 2 }; for (const [h, v] of Object.entries(r)) { const f = map[plain(h)]; if (f) { seen.add(f); o[f] = String(v ?? '').trim(); } } return o; }).filter(o => Object.entries(o).some(([k, v]) => k !== 'rowNumber' && v));
  if (!out.length) throw Error('The first sheet has no rows');
  const missing = required.filter(h => !seen.has(headers[h])); if (missing.length) throw Error(`These columns are missing: ${missing.join(', ')}. Use the template.`);
  if (out.length > limit) throw Error(`Upload at most ${limit.toLocaleString('en-IN')} rows at a time`);
  return out;
}
export async function inChunks(rows, size, send, onProgress) { const out = []; for (let i = 0; i < rows.length; i += size) { out.push(...await send(rows.slice(i, i + size))); onProgress(Math.round((Math.min(i + size, rows.length) / rows.length) * 100)); } return out; }

const Step = ({ n, title, text, done, color, children }) => <Box sx={{ flex: '1 1 230px', p: 2, borderRadius: '18px', border: '1px solid', borderColor: done ? alpha(OK, 0.4) : '#e6eaf2', bgcolor: done ? alpha(OK, 0.05) : '#fff' }}><Stack direction="row" gap={1.25} alignItems="center"><Avatar sx={{ width: 30, height: 30, fontSize: 14, fontWeight: 800, bgcolor: done ? OK : color }}>{n}</Avatar><Heading size={15}>{title}</Heading></Stack><Typography variant="body2" color="text.secondary" sx={{ my: 1.25 }}>{text}</Typography>{children}</Box>;
const cell = { fontSize: '13px !important', fontWeight: '400 !important', color: '#1e293b !important', borderColor: '#eef1f6', py: 1, whiteSpace: 'nowrap', maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis' };
export function SimpleTable({ head, rows, height = 380 }) {
  return <TableContainer sx={{ maxHeight: height, border: '1px solid #e6eaf2', borderRadius: '16px' }}><Table size="small" stickyHeader><TableHead><TableRow>{head.map((h, i) => <TableCell key={i} sx={{ ...cell, fontWeight: '700 !important', color: '#475569 !important', bgcolor: '#f8fafc' }}>{h}</TableCell>)}</TableRow></TableHead>
    <TableBody>{rows.map((r, i) => <TableRow key={r.key ?? i} hover>{r.cells.map((c, j) => <TableCell key={j} sx={{ ...cell, ...(r.wrap === j ? { whiteSpace: 'normal', minWidth: 230, maxWidth: 420 } : {}) }}>{c}</TableCell>)}</TableRow>)}</TableBody></Table></TableContainer>;
}
// One upload flow for the three pages: template, choose file, check every row, save the good rows, show the result.
export function BulkUpload({ title, note, color, icon, columns, settings, blocked, onTemplate, accept = '.xlsx,.xls,.csv', check, send, onClose, onDone, resultColumns = [['name', 'Name'], ['email', 'Email']] }) {
  const [file, setFile] = useState(null), [rows, setRows] = useState(null), [warnings, setWarnings] = useState([]), [results, setResults] = useState(null), [view, setView] = useState('all'), [busy, setBusy] = useState(''), [progress, setProgress] = useState(0), [error, setError] = useState(''), [dup, setDup] = useState(null);
  const good = useMemo(() => (rows || []).filter(r => !r.error), [rows]), bad = (rows || []).length - good.length;
  const attempt = async (label, fn) => { setBusy(label); setError(''); try { await fn(); } catch (e) { setError(problem(e).message); } setBusy(''); };
  const choose = e => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; setFile(f); setRows(null); setResults(null); setWarnings([]);
    attempt('Checking the rows', async () => { const r = await check(f); setRows(r.rows); setWarnings(r.warnings || []); setView(r.rows.some(x => x.error) ? 'bad' : 'all'); const d = r.rows.filter(x => x.duplicate); if (d.length) setDup({ list: d.map(x => ({ email: x.email, text: `Row ${x.rowNumber}: ${x.errors?.email || x.error}` })) }); }); };
  const upload = () => attempt('Saving', async () => { setProgress(0); const out = await send(good, setProgress); setResults(out); onDone(); });
  const count = s => results.filter(r => r.status === s).length, saved = results ? count('Saved') + count('Updated') : 0;
  const download = async () => { const XLSX = await import('xlsx'), book = XLSX.utils.book_new(), hasPw = results.some(r => r.password), left = rows.filter(r => r.error).map(r => ({ ...r, status: 'Not uploaded' }));
    XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet([...results, ...left].map(r => ({ 'Excel row': r.rowNumber, ...Object.fromEntries(resultColumns.map(([k, l]) => [l, r[k] || ''])), Result: r.status, Note: r.error || '', ...(hasPw ? { Password: r.password || '' } : {}) }))), 'Result'); XLSX.writeFile(book, 'upload_result.xlsx'); };
  const shown = (rows || []).filter(r => (view === 'all' ? true : view === 'bad' ? r.error : !r.error)).slice(0, 300);
  return <Popup title={title} note={note} icon={icon || CloudUploadOutlined} color={color} busy={!!busy} onClose={onClose} maxWidth="lg" actions={results ? <><Button startIcon={<DownloadOutlined />} onClick={download}>Download result</Button><Button variant="contained" onClick={onClose} sx={primary(color)}>Done</Button></> : <><Button disabled={!!busy} onClick={onClose}>Cancel</Button><Button variant="contained" disabled={!!busy || !good.length || !!blocked} startIcon={busy === 'Saving' ? <CircularProgress size={16} color="inherit" /> : <UploadFileOutlined />} onClick={upload} sx={primary(color)}>{good.length ? `Upload ${plural(good.length, 'row')}` : 'Upload'}</Button></>}>
    <Stack spacing={2}>
      {results ? <>
        <Alert severity={saved === results.length ? 'success' : saved ? 'warning' : 'error'} sx={{ borderRadius: '14px' }}>{fmt(saved)} saved, {fmt(results.length - saved)} not saved{bad ? `, ${fmt(bad)} left out because of errors` : ''}.{results.some(r => r.password) ? ' Download the result now: the generated passwords are shown only once.' : ''}</Alert>
        <SimpleTable head={['Row', ...resultColumns.map(c => c[1]), 'Result', 'Note', ...(results.some(r => r.password) ? ['Password'] : [])]} rows={results.slice(0, 500).map(r => ({ wrap: resultColumns.length + 2, cells: [r.rowNumber, ...resultColumns.map(([k]) => r[k]), <Pill color={/Saved|Updated/.test(r.status) ? OK : r.status === 'Skipped' ? WARN : BAD} label={r.status} />, r.error || '', ...(results.some(x => x.password) ? [r.password || ''] : [])] }))} />
      </> : <>
        <Stack direction="row" gap={1.5} flexWrap="wrap">
          <Step n={1} title="Get the template" color={color} text="It has the right columns, sample rows and the allowed values."><Button size="small" variant="outlined" startIcon={<TableViewOutlined />} onClick={onTemplate} sx={{ borderRadius: '12px' }}>Download template</Button></Step>
          <Step n={2} title="Choose your file" color={color} done={!!rows} text={file ? file.name : 'Replace the sample rows with your data, save and choose the file.'}><Button size="small" component="label" variant="outlined" disabled={!!busy} startIcon={<UploadFileOutlined />} sx={{ borderRadius: '12px' }}>{file ? 'Choose another file' : 'Choose file'}<input hidden type="file" aria-label="Excel file" accept={accept} onChange={choose} /></Button></Step>
          <Step n={3} title="Check and upload" color={color} text="Every row is checked first. Rows with errors are left out." >{rows && <Stack direction="row" gap={0.75}><Pill color={OK} icon={<CheckCircleOutline />} label={`${fmt(good.length)} ready`} />{bad > 0 && <Pill color={BAD} icon={<ErrorOutline />} label={`${fmt(bad)} with errors`} />}</Stack>}</Step>
        </Stack>
        {settings}
        {blocked && rows && <Alert severity="info" sx={{ borderRadius: '14px' }}>{blocked}</Alert>}
        {warnings.map((w, i) => <Alert key={i} severity="warning" sx={{ borderRadius: '14px' }}>{w}</Alert>)}
      </>}
      {error && <Alert severity="error" sx={{ borderRadius: '14px' }}>{error}</Alert>}
      {busy && <Box><Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>{busy}{busy === 'Saving' ? `: ${progress}%` : ''}</Typography><LinearProgress variant={busy === 'Saving' ? 'determinate' : 'indeterminate'} value={progress} sx={{ height: 8, borderRadius: 4 }} /></Box>}
      {rows && !results && <><Stack direction="row" gap={1}>{[['all', `All (${rows.length})`], ['good', `Ready (${good.length})`], ['bad', `With errors (${bad})`]].map(([k, l]) => <Chip key={k} label={l} onClick={() => setView(k)} sx={{ fontWeight: 700, ...(view === k ? { bgcolor: color, color: '#fff', '&:hover': { bgcolor: color } } : {}) }} />)}</Stack>
        <SimpleTable head={['Row', 'Check', ...columns.map(c => c[1])]} rows={shown.map(r => ({ wrap: 1, cells: [r.rowNumber, <Typography component="span" sx={{ fontSize: 13, fontWeight: 600, color: r.error ? BAD : r.warning ? WARN : OK }}>{r.error || r.warning || 'Ready'}</Typography>, ...columns.map(([k]) => (Array.isArray(r[k]) ? r[k].join(', ') : r[k] instanceof Object ? '' : r[k]))] }))} />
        {rows.length > 300 && <Typography variant="caption" color="text.secondary">The first 300 rows are shown. All rows are checked and uploaded.</Typography>}</>}
    </Stack>
    <DuplicateEmail info={dup} onClose={() => setDup(null)} />
  </Popup>;
}
export function ConfirmDelete({ title, text, onClose, action, onDone }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const go = async () => { setBusy(true); setError(''); try { onDone((await action()).message); } catch (e) { setError(problem(e).message); setBusy(false); } };
  return <Popup title={title} note="This cannot be undone" icon={ErrorOutline} color={BAD} busy={busy} onClose={onClose} actions={<><Button disabled={busy} onClick={onClose}>Cancel</Button><Button variant="contained" disabled={busy} onClick={go} sx={primary(BAD)}>Delete</Button></>}><Stack spacing={2}>{error && <Alert severity="error">{error}</Alert>}<Typography>{text}</Typography></Stack></Popup>;
}
export function useSelection() { const [ids, setIds] = useState([]); const toggle = useCallback(id => setIds(l => (l.includes(id) ? l.filter(x => x !== id) : [...l, id])), []); return { ids, setIds, toggle, clear: useCallback(() => setIds([]), []) }; }
