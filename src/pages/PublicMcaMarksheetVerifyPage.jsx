// Public (no login) copy of a blockchain-stored MCA marksheet, opened from the QR code on the printed marksheet.
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Alert, Box, Button, Chip, CircularProgress, Container, Paper, Stack, Typography } from '@mui/material';
import { Download, GppBad, Verified, History } from '@mui/icons-material';
import ep1 from '../api/ep1';
import { MarksheetDocument, PAGE_H, PAGE_W } from './McaMarksheet2Layout';
import { DEFAULT_SETTINGS } from './McaMarksheetPrint2Page';
import { makeQr, renderMarksheetPdf, saveBlob } from './McaMarksheet2Pdf';

const when = d => (d ? new Date(d).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '');

export default function PublicMcaMarksheetVerifyPage() {
  const [state, setState] = useState({ loading: true }), [qr, setQr] = useState(''), [busy, setBusy] = useState(false), [width, setWidth] = useState(PAGE_W);
  const box = useRef(null);
  const query = new URLSearchParams(window.location.search);
  const hash = query.get('hash') || '', colid = query.get('colid') || '', regno = query.get('regno') || '';

  useEffect(() => {
    if (!hash) { setState({ error: 'This link has no verification code. Scan the QR code on the marksheet again.' }); return undefined; }
    const c = new AbortController();
    ep1.get('/api/v2/public/mca-marksheet/verify', { params: { hash, colid, regno }, signal: c.signal })
      .then(res => setState({ result: res.data }))
      .catch(e => { if (!c.signal.aborted) setState({ error: e?.response?.data?.message || 'Unable to verify this marksheet right now. Please try again later.' }); });
    makeQr(window.location.href).then(setQr).catch(() => {});
    return () => c.abort();
  }, [hash, colid, regno]);

  useLayoutEffect(() => {
    const el = box.current; if (!el) return undefined;
    const measure = () => setWidth(el.clientWidth || PAGE_W);
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(el); window.addEventListener('resize', measure);
    return () => { ro?.disconnect(); window.removeEventListener('resize', measure); };
  }, [state.result]);

  const result = state.result, data = result?.data, presentation = result?.presentation || {};
  const settings = { ...DEFAULT_SETTINGS, ...(presentation.settings || {}) };
  const scheme = presentation.scheme || { grades: [], classes: [] };
  const pages = settings.showevaluation && (scheme.grades?.length || scheme.classes?.length) ? 2 : 1;
  const shownSettings = pages === 1 ? { ...settings, showevaluation: false } : settings;
  const scale = Math.min(1, width / PAGE_W);
  const student = data?.student?.name || data?.rows?.[0]?.student || '';
  const institution = data?.institution?.institutionname || data?.institution?.university || '';

  const download = async () => {
    setBusy(true);
    try { saveBlob(await renderMarksheetPdf(data, shownSettings, scheme, { qr, verifyUrl: window.location.href }), `${regno || 'marksheet'}_verified.pdf`, 'application/pdf'); }
    finally { setBusy(false); }
  };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#eef3f8', py: { xs: 2, md: 4 } }}>
      <Container maxWidth="md">
        {state.loading && <Stack alignItems="center" spacing={2} sx={{ py: 10 }}><CircularProgress /><Typography color="text.secondary">Verifying marksheet on the blockchain…</Typography></Stack>}
        {state.error && <Alert severity="error" icon={<GppBad />} sx={{ borderRadius: 2 }}>{state.error}</Alert>}
        {result && (
          <Stack spacing={2}>
            <Paper elevation={0} sx={{ p: { xs: 2, md: 2.5 }, borderRadius: 3, border: '1px solid', borderColor: result.valid ? '#86efac' : '#fca5a5', background: result.valid ? 'linear-gradient(135deg,#f0fdf4,#ecfeff)' : '#fef2f2' }}>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
                <Box sx={{ width: 52, height: 52, borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: result.valid ? '#16a34a' : '#dc2626', color: '#fff', flex: 'none' }}>
                  {result.valid ? <Verified fontSize="large" /> : <GppBad fontSize="large" />}
                </Box>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="h6" fontWeight={900}>{result.valid ? 'Verified marksheet' : 'Verification failed'}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {result.valid
                      ? `This is the copy of ${student || 'the student'}'s marksheet${institution ? ` issued by ${institution}` : ''}, recorded on the blockchain ledger on ${when(result.storedat)}. It has not been changed since.`
                      : 'The stored record does not match its blockchain hash. Do not rely on this marksheet; contact the institution.'}
                  </Typography>
                  <Stack direction="row" spacing={1} sx={{ mt: 1 }} flexWrap="wrap" useFlexGap>
                    <Chip size="small" label={`Statement No. ${result.statementno}`} />
                    <Chip size="small" variant="outlined" label={`Hash ${String(result.hash).slice(0, 12)}…`} title={result.hash} />
                  </Stack>
                </Box>
                <Button variant="contained" startIcon={busy ? <CircularProgress size={16} color="inherit" /> : <Download />} disabled={busy || !result.valid} onClick={download} sx={{ flex: 'none' }}>Download PDF</Button>
              </Stack>
            </Paper>
            {result.superseded && <Alert severity="warning" icon={<History />} sx={{ borderRadius: 2 }}>A newer version of this marksheet was issued on {when(result.supersededat)}. This copy is authentic but may be out of date; ask the student or the institution for the latest one.</Alert>}
            <Box ref={box} sx={{ width: '100%' }}>
              <Box sx={{ width: PAGE_W * scale, height: (PAGE_H + 24) * pages * scale, mx: 'auto', overflow: 'hidden' }}>
                <Box sx={{ width: PAGE_W, transform: `scale(${scale})`, transformOrigin: 'top left', '& [data-ms2-page]': { boxShadow: '0 8px 30px rgba(15,23,42,.16)', mb: 3 } }}>
                  <MarksheetDocument data={data} settings={shownSettings} scheme={scheme} qr={qr} />
                </Box>
              </Box>
            </Box>
            <Typography variant="caption" color="text.secondary" textAlign="center">Verification page generated from the institution's blockchain ledger. No login is required.</Typography>
          </Stack>
        )}
      </Container>
    </Box>
  );
}
