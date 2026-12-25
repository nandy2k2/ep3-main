// Fees from ledger: create a payment gateway QR code, watch it until it is paid, and the list of QR payments.
import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Autocomplete, Box, Button, Chip, CircularProgress, IconButton, LinearProgress, Skeleton, Stack, TextField, ToggleButton, ToggleButtonGroup, Tooltip } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { Cancel, CheckCircle, ContentCopy, ErrorOutline, HourglassTop, Print, QrCode2, QrCodeScanner, ReceiptLong, Refresh, TimerOff } from '@mui/icons-material';
import QRCode from 'qrcode';
import { get, post, msg, inr } from './feesDashboardApi';
import { Popup, T } from './FeesReportParts';
import { Empty } from './feesDashboardUi';
import { printHtml } from './AyurvedaExamPrint';

const COLOR = '#4f46e5';
const LOOK = { Waiting: ['Waiting for payment', '#b45309', HourglassTop], Paid: ['Paid, receipt pending', '#0369a1', HourglassTop], Posted: ['Paid', '#15803d', CheckCircle], Review: ['Needs checking', '#be123c', ErrorOutline], Expired: ['Expired', '#64748b', TimerOff], Cancelled: ['Cancelled', '#64748b', Cancel], Closed: ['Closed', '#64748b', CheckCircle] };
const VALID = [[15, '15 min'], [30, '30 min'], [60, '1 hour'], [1440, '1 day']];
const when = v => (v ? new Date(v).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '');
const Status = ({ s }) => <Chip size="small" label={LOOK[s][0]} sx={{ fontWeight: 700, color: LOOK[s][1], bgcolor: alpha(LOOK[s][1], 0.1) }} />;
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* Shown in the payment panel when "QR code" is the mode. */
export const QrSetup = memo(function QrSetup({ programcode, busy, disabled, total, onCreate }) {
  const [list, setList] = useState(null), [gateway, setGateway] = useState(null), [minutes, setMinutes] = useState(30), [error, setError] = useState('');
  useEffect(() => {
    const c = new AbortController(); setError('');
    get('/qr/gateways', { programcode }, c.signal).then(r => { setList(r.data.gateways); setGateway(r.data.gateways[0] || null); }).catch(e => { if (!c.signal.aborted) { setList([]); setError(msg(e, 'Unable to load the payment gateways')); } });
    return () => c.abort();
  }, [programcode]);
  if (!list) return <Skeleton variant="rounded" height={96} sx={{ mt: 2 }} />;
  return <Stack gap={1.75} sx={{ mt: 2 }}>
    {error && <Alert severity="error">{error}</Alert>}
    {!error && !list.length && <Alert severity="warning">No payment gateway is active. Set up Cashfree (Client), Easebuzz or ICICI first.</Alert>}
    {list.length > 0 && <>
      <Autocomplete size="small" disableClearable options={list} value={gateway} getOptionLabel={g => `${g.name}${g.test ? ' (test mode)' : ''}`} isOptionEqualToValue={(a, b) => a.key === b.key} onChange={(_, v) => setGateway(v)} renderInput={p => <TextField {...p} label="Payment gateway" />} />
      <Box><T muted size={12.5} sx={{ mb: 0.75 }}>QR code is valid for</T><ToggleButtonGroup size="small" exclusive fullWidth value={minutes} onChange={(_, v) => v && setMinutes(v)} aria-label="QR code validity">{VALID.map(([v, l]) => <ToggleButton key={v} value={v} sx={{ textTransform: 'none', fontWeight: 700 }}>{l}</ToggleButton>)}</ToggleButtonGroup></Box>
      {gateway?.test && <Alert severity="info">{gateway.name} is in test mode, so no real money is received.</Alert>}
      <Button fullWidth size="large" variant="contained" startIcon={busy ? <CircularProgress size={18} color="inherit" /> : <QrCode2 />} disabled={busy || disabled || total < 1} onClick={() => onCreate({ gateway: gateway.key, minutes })}
        sx={{ py: 1.4, borderRadius: '14px', fontWeight: 800, fontSize: 16, background: busy || disabled || total < 1 ? undefined : `linear-gradient(120deg, #0f766e, ${COLOR})` }}>{busy ? 'Creating…' : `Create QR code for ${inr(total)}`}</Button>
      {total > 0 && total < 1 && <T muted size={12.5}>The smallest amount is ₹1.</T>}
    </>}
  </Stack>;
});

const Left = ({ until, onEnd }) => {
  const [now, setNow] = useState(Date.now()), end = +new Date(until), ended = useRef(false);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const s = Math.max(0, Math.round((end - now) / 1000));
  useEffect(() => { if (!s && !ended.current) { ended.current = true; onEnd(); } }, [s, onEnd]);
  const h = Math.floor(s / 3600), pad = n => String(n).padStart(2, '0');
  return <T bold size={15} sx={{ color: s < 120 ? '#be123c' : '#334155', fontVariantNumeric: 'tabular-nums' }}>{h ? `${h}:` : ''}{pad(Math.floor(s / 60) % 60)}:{pad(s % 60)} left</T>;
};

/* One QR code. onPaid(transactionid) runs once, when the receipt exists. */
export function QrPopup({ row: first, onClose, onPaid, onChange }) {
  const [row, setRow] = useState(first), [image, setImage] = useState(''), [busy, setBusy] = useState(''), [error, setError] = useState(''), [copied, setCopied] = useState(false), [sure, setSure] = useState(false), [note, setNote] = useState('');
  const told = useRef(false), id = first?._id;
  useEffect(() => { setRow(first); setError(''); setSure(false); setNote(''); setCopied(false); told.current = false; }, [first]);
  const url = row?.url, status = row?.status, waiting = status === 'Waiting';
  useEffect(() => { let live = true; setImage(''); if (url) QRCode.toDataURL(url, { width: 560, margin: 1, errorCorrectionLevel: 'M' }).then(d => { if (live) setImage(d); }).catch(() => { if (live) setError('The QR image could not be drawn. Copy the link instead.'); }); return () => { live = false; }; }, [url]);
  const take = useCallback(d => { setRow(d); onChange?.(d); if (d.status === 'Posted' && !told.current) { told.current = true; onPaid(d.transactionid); } }, [onChange, onPaid]);
  // Asks every 5 seconds, one request at a time, while the code can still be paid.
  useEffect(() => {
    if (!id || !(waiting || status === 'Paid')) return undefined;
    const c = new AbortController(); let timer;
    const ask = () => { timer = setTimeout(async () => { try { const r = await get(`/qr/${id}`, {}, c.signal); if (!c.signal.aborted) { setError(''); take(r.data.data); } } catch (e) { if (!c.signal.aborted) setError(msg(e, 'Unable to check the payment. Trying again.')); } if (!c.signal.aborted) ask(); }, 5000); };
    ask(); return () => { c.abort(); clearTimeout(timer); };
  }, [id, waiting, status, take]);
  const act = useCallback(async (what, body = {}) => { setBusy(what); setError(''); try { take((await post(`/qr/${id}/${what}`, body)).data.data); setSure(false); } catch (e) { setError(msg(e, 'That did not work. Please try again.')); } finally { setBusy(''); } }, [id, take]);
  const ended = useCallback(() => act('check'), [act]);
  if (!row) return null;
  const [label, color, Icon] = LOOK[status];
  const copy = async () => { try { await navigator.clipboard.writeText(url); setCopied(true); } catch { setError('The link could not be copied.'); } };
  const print = () => printHtml(`<!doctype html><html><head><title>Payment QR</title><style>@page{size:A5;margin:12mm}body{font-family:Arial,sans-serif;text-align:center;color:#0f172a}img{width:85mm}h1{font-size:22px;margin:6px 0}p{margin:5px 0;color:#475569}</style></head><body><p>Scan to pay fees</p><h1>${esc(inr(row.amount))}</h1><img src="${image}"><h1>${esc(row.student)}</h1><p>${esc(row.regno)}</p><p>Valid till ${esc(when(row.expiresAt))}</p></body></html>`);
  return <Popup open onClose={onClose} width="sm" color={color} icon={QrCodeScanner} title={waiting ? 'Scan to pay' : label} subtitle={`${row.student} · ${row.regno}`}
    actions={<>{waiting && !sure && <Button color="error" disabled={!!busy} onClick={() => setSure(true)}>Cancel QR code</Button>}{waiting && <Button disabled={!image} startIcon={<Print />} onClick={print}>Print</Button>}<Button variant="contained" onClick={onClose} sx={{ ml: 'auto !important' }}>{waiting ? 'Keep waiting in background' : 'Close'}</Button></>}>
    <Stack gap={2} alignItems="center">
      {row.local && waiting && <Alert severity="warning" sx={{ width: '100%' }}>This app is open on localhost, so a phone cannot open this QR code. Open the app on its live address to take real payments.</Alert>}
      {error && <Alert severity="error" sx={{ width: '100%' }}>{error}</Alert>}
      {row.problem && <Alert severity="warning" sx={{ width: '100%' }}>{row.problem}</Alert>}
      <T bold size={34} sx={{ color }}>{inr(row.amount)}</T>
      {waiting ? <>
        <Box sx={{ p: 1.5, borderRadius: '24px', border: `2px solid ${alpha(COLOR, 0.25)}`, boxShadow: `0 16px 40px ${alpha(COLOR, 0.14)}`, bgcolor: '#fff' }}>{image ? <Box component="img" src={image} alt={`QR code to pay ${inr(row.amount)}`} sx={{ width: 264, height: 264, display: 'block' }} /> : <Skeleton variant="rounded" width={264} height={264} />}</Box>
        <Stack direction="row" gap={1.25} alignItems="center"><CircularProgress size={16} /><T size={14}>{row.opened ? 'Payment page opened, waiting for payment' : 'Waiting for the student to scan'}</T><Left until={row.expiresAt} onEnd={ended} /></Stack>
        <Stack direction="row" gap={1} flexWrap="wrap" justifyContent="center"><Button size="small" startIcon={<ContentCopy />} onClick={copy}>{copied ? 'Link copied' : 'Copy payment link'}</Button><Button size="small" startIcon={<Refresh />} disabled={!!busy} onClick={() => act('check')}>{busy === 'check' ? 'Checking…' : 'Check now'}</Button></Stack>
        {sure && <Alert severity="warning" sx={{ width: '100%' }} action={<Stack direction="row"><Button color="inherit" onClick={() => setSure(false)}>No</Button><Button color="error" disabled={!!busy} onClick={() => act('cancel')}>Yes, cancel</Button></Stack>}>Cancel this QR code? The student will not be able to use it.</Alert>}
      </> : <Box sx={{ width: 84, height: 84, borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: alpha(color, 0.12), color }}><Icon sx={{ fontSize: 46 }} /></Box>}
      <Box sx={{ width: '100%', p: 1.75, borderRadius: '14px', bgcolor: '#f8fafc' }}>{row.items.map(i => <Stack key={i.ledgerid} direction="row" justifyContent="space-between" gap={2} sx={{ py: 0.4 }}><T size={13.5}>{i.feeitem}</T><T bold size={13.5}>{inr(i.amount)}</T></Stack>)}{row.creditamount > 0 && <Stack direction="row" justifyContent="space-between" sx={{ py: 0.4, color: '#7c3aed' }}><T size={13.5}>Paid from credit</T><T bold size={13.5}>- {inr(row.creditamount)}</T></Stack>}{row.kind === 'Credit' && <T muted size={12.5}>Goes to the credit ledger, not to the fees ledger.</T>}
        <T muted size={12.5} sx={{ mt: 0.75 }}>{[row.gateway, row.gatewayref && `Ref ${row.gatewayref}`, row.paidAt && `Paid ${when(row.paidAt)}`, row.note].filter(Boolean).join(' · ')}</T></Box>
      {status === 'Posted' && <Button variant="contained" startIcon={<ReceiptLong />} onClick={() => onPaid(row.transactionid)}>Open receipt</Button>}
      {['Expired', 'Cancelled'].includes(status) && <Button disabled={!!busy} startIcon={<Refresh />} onClick={() => act('check')}>{busy ? 'Checking…' : 'Check if it was paid'}</Button>}
      {['Paid', 'Review'].includes(status) && <Stack gap={1.5} sx={{ width: '100%' }}><Button variant="contained" disabled={!!busy} onClick={() => act('retry')}>{busy === 'retry' ? 'Trying…' : 'Try to make the receipt again'}</Button>
        {status === 'Review' && <Stack direction="row" gap={1}><TextField fullWidth size="small" label="What was done (for example refunded)" value={note} onChange={e => setNote(e.target.value)} inputProps={{ maxLength: 300 }} /><Button variant="outlined" disabled={!!busy || note.trim().length < 5} onClick={() => act('close', { note })}>Close</Button></Stack>}</Stack>}
    </Stack>
  </Popup>;
}

const FILTERS = [['All', () => true], ['Waiting', r => r.status === 'Waiting'], ['Needs checking', r => ['Review', 'Paid'].includes(r.status)], ['Paid', r => r.status === 'Posted'], ['Not paid', r => ['Expired', 'Cancelled', 'Closed'].includes(r.status)]];
export function QrList({ open, onClose, onOpen, refreshKey }) {
  const [rows, setRows] = useState(null), [error, setError] = useState(''), [filter, setFilter] = useState('All'), [q, setQ] = useState(''), [turn, setTurn] = useState(0);
  useEffect(() => {
    if (!open) return undefined; const c = new AbortController(); setError(''); setRows(null);
    get('/qr/list', {}, c.signal).then(r => setRows(r.data.rows)).catch(e => { if (!c.signal.aborted) { setRows([]); setError(msg(e, 'Unable to load the QR payments')); } });
    return () => c.abort();
  }, [open, turn, refreshKey]);
  const k = q.trim().toLowerCase(), shown = (rows || []).filter(FILTERS.find(f => f[0] === filter)[1]).filter(r => !k || `${r.student} ${r.regno} ${r.transactionid} ${r.gatewayref}`.toLowerCase().includes(k));
  return <Popup open={open} onClose={onClose} title="QR payments" subtitle="Last 60 days. Payments that need checking come first." icon={QrCode2} color={COLOR} actions={<Button variant="contained" onClick={onClose}>Close</Button>}>
    <Stack gap={2}>
      <Stack direction="row" gap={1} alignItems="center"><TextField fullWidth size="small" placeholder="Search name, reg no, receipt or reference" value={q} onChange={e => setQ(e.target.value)} inputProps={{ 'aria-label': 'Search QR payments' }} /><Tooltip title="Check again"><IconButton aria-label="Check again" onClick={() => setTurn(t => t + 1)}><Refresh /></IconButton></Tooltip></Stack>
      <Stack direction="row" gap={1} flexWrap="wrap">{FILTERS.map(([l, f]) => <Chip key={l} label={`${l}${rows ? ` (${rows.filter(f).length})` : ''}`} color={filter === l ? 'primary' : 'default'} variant={filter === l ? 'filled' : 'outlined'} onClick={() => setFilter(l)} />)}</Stack>
      {error && <Alert severity="error">{error}</Alert>}{!rows && <LinearProgress />}
      {rows && !shown.length && !error && <Empty title="No QR payments here" text="Choose QR code as the payment mode to create one." />}
      {shown.slice(0, 100).map(r => <Box key={r._id} component="button" type="button" onClick={() => onOpen(r)} aria-label={`Open QR payment of ${r.student}`} sx={{ all: 'unset', boxSizing: 'border-box', cursor: 'pointer', display: 'flex', gap: 2, alignItems: 'center', p: 1.75, borderRadius: '14px', border: '1px solid #e2e8f0', '&:hover': { bgcolor: '#f8fafc' }, '&:focus-visible': { outline: `2px solid ${COLOR}` } }}>
        <Box sx={{ flex: 1, minWidth: 0 }}><T bold size={15} sx={{ color: '#0f172a' }}>{r.student}</T><T muted size={12.5}>{[r.regno, when(r.createdAt), r.gateway, r.createdbyname].filter(Boolean).join(' · ')}</T></Box><T bold size={16} sx={{ color: '#0f172a' }}>{inr(r.amount)}</T><Status s={r.status} />
      </Box>)}
      {shown.length > 100 && <T muted>Showing the first 100. Search to find others.</T>}
    </Stack>
  </Popup>;
}
