// Receipt popup: preview, Download receipt (PDF) and Print. Give it `data`, or a receipt number (`id`) to load.
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Box, Button, Chip, CircularProgress, LinearProgress, Stack } from '@mui/material';
import { FileDownload, Print, ReceiptLong } from '@mui/icons-material';
import { get, msg, inr } from './feesDashboardApi';
import { Popup } from './FeesReportParts';
import { downloadPdf, printHtml } from './AyurvedaExamPrint';
import { printColours } from '../utils/colourSkin';
import { receiptFile, receiptHtml } from './feeReceiptPrint';
import { receiptNo } from './feeReceiptLayout';

export function ReceiptActions({ data, options, size = 'medium', fullWidth }) {
  const [busy, setBusy] = useState(false), [note, setNote] = useState(null);
  const save = async () => {
    setBusy(true); setNote(null);
    try { const r = await downloadPdf(receiptHtml(data, options), receiptFile(data.receipt)); if (r.missing) setNote(['info', 'The receipt is saved without the logo, because its storage does not allow copying. Print and choose Save as PDF to keep the logo.']); }
    catch { setNote(['error', 'The PDF could not be made. Use Print and choose Save as PDF.']); } finally { setBusy(false); }
  };
  return <Stack gap={1} sx={{ flex: fullWidth ? 1 : undefined }}>
    {note && <Alert severity={note[0]} onClose={() => setNote(null)}>{note[1]}</Alert>}
    <Stack direction="row" gap={1} flexWrap="wrap" justifyContent="flex-end">
      <Button size={size} variant="outlined" startIcon={<Print />} onClick={() => printHtml(receiptHtml(data, options))} sx={{ borderRadius: '10px', flex: fullWidth ? 1 : undefined }}>Print</Button>
      <Button size={size} variant="contained" disabled={busy} startIcon={busy ? <CircularProgress size={16} color="inherit" /> : <FileDownload />} onClick={save} sx={{ borderRadius: '10px', fontWeight: 700, flex: fullWidth ? 1 : undefined, bgcolor: '#0f766e', '&:hover': { bgcolor: '#115e59' } }}>{busy ? 'Preparing…' : 'Download receipt'}</Button>
    </Stack>
  </Stack>;
}
const PARTS = [['group', 'Fee group'], ['semester', 'Semester'], ['address', 'Address']];
export default function FeeReceiptPopup({ data: given, id, onClose }) {
  const [loaded, setLoaded] = useState(null), [error, setError] = useState(''), [show, setShow] = useState({ group: true, semester: true, address: true });
  useEffect(() => {
    setLoaded(null); setError(''); if (given || !id) return undefined;
    const c = new AbortController();
    get(`/receipt/${encodeURIComponent(id)}`, {}, c.signal).then(r => setLoaded(r.data)).catch(e => { if (!c.signal.aborted) setError(msg(e, 'Unable to open the receipt')); });
    return () => c.abort();
  }, [given, id]);
  const data = given || loaded, html = useMemo(() => (data ? printColours(receiptHtml(data, show), 'receipt') : ''), [data, show]), r = data?.receipt;
  return <Popup open={!!(given || id)} onClose={onClose} width="md" color={r?.cancelled ? '#b91c1c' : '#0f766e'} icon={ReceiptLong} title={r?.cancelled ? 'Cancelled receipt' : 'Receipt'} subtitle={r ? `${r.student} · ${inr(r.totalpaid)} · ${receiptNo(r)}` : id}
    actions={data && <ReceiptActions data={data} options={show} />}>
    {error && <Alert severity="error">{error}</Alert>}
    {!data && !error && <LinearProgress />}
    {data && <Stack gap={1.5}>
      <Stack direction="row" gap={1} alignItems="center" flexWrap="wrap">{PARTS.filter(([k]) => k !== 'group' || !data.settings?.counter?.length || data.settings.counter.some(c => c.key === 'feegroup' && c.show)).map(([k, l]) => <Chip key={k} label={l} color={show[k] ? 'primary' : 'default'} variant={show[k] ? 'filled' : 'outlined'} aria-pressed={show[k]} onClick={() => setShow(s => ({ ...s, [k]: !s[k] }))} />)}</Stack>
      <Box sx={{ bgcolor: '#e2e8f0', borderRadius: '14px', p: { xs: 1, sm: 2 } }}><Box component="iframe" title="Receipt preview" srcDoc={html.replace('body{margin:0;padding:0', 'body{margin:0;padding:22px')} sx={{ display: 'block', width: '100%', height: '58vh', border: 0, bgcolor: '#fff', borderRadius: '8px' }} /></Box>
    </Stack>}
  </Popup>;
}
