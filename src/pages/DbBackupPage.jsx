import React, { useEffect, useRef, useState } from 'react';
import { Alert, Box, Button, Chip, Grid, LinearProgress, Snackbar, Stack, Typography } from '@mui/material';
import { BackupOutlined, CancelOutlined, DownloadOutlined, PeopleOutline, ReceiptLongOutlined, SettingsOutlined, TableChartOutlined } from '@mui/icons-material';
import api from '../api/ep1';
import global1 from './global1';
import MenuPageShell from './MenuPageShell';
const datasets = [
  ['Users', 'users.sql', PeopleOutline],
  ['Fees ledger', 'fees_ledger.sql', ReceiptLongOutlined],
  ['Fee configuration', 'fee_configuration.sql', SettingsOutlined],
  ['Examroll', 'examroll.sql', TableChartOutlined]
];
export default function DbBackupPage() {
  const [busy, setBusy] = useState(false), [received, setReceived] = useState(0), [download, setDownload] = useState(''), [notice, setNotice] = useState(null);
  const request = useRef(null), mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; request.current?.abort(); }; }, []);
  const start = async () => {
    if (request.current) return;
    const controller = new AbortController(); request.current = controller;
    setBusy(true); setReceived(0); setNotice(null); setDownload('');
    try {
      const response = await api.post('/api/v2/db-backup/download', {}, {
        headers: { Authorization: `Bearer ${global1.token}` }, responseType: 'blob', timeout: 0, signal: controller.signal,
        onDownloadProgress: event => { if (mounted.current) setReceived(event.loaded || 0); }
      });
      if (controller.signal.aborted || !mounted.current) return;
      if (!response.data?.size) throw Error('The backup download was empty');
      const disposition = response.headers?.['content-disposition'] || '';
      const filename = disposition.match(/filename="([^"]+)"/)?.[1]?.replace(/[/\\]/g, '_') || `db-backup-colid-${global1.colid}-${new Date().toISOString().replace(/[:.]/g, '-')}.zip`;
      const url = URL.createObjectURL(response.data), anchor = document.createElement('a');
      anchor.href = url; anchor.download = filename; document.body.appendChild(anchor); anchor.click(); anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setDownload(filename); setNotice({ severity: 'success', text: 'Backup ZIP downloaded' });
    } catch (error) {
      if (!mounted.current) return;
      if (controller.signal.aborted) setNotice({ severity: 'info', text: 'Backup cancelled' });
      else {
        let text = error.response?.data?.message || error.message || 'Unable to download backup';
        if (error.response?.data instanceof Blob) {
          try { text = JSON.parse(await error.response.data.text()).message || text; } catch { text = error.response.status === 403 ? 'You do not have access to DB backup.' : error.response.status === 401 ? 'Please log in again.' : 'Unable to download backup. Please check the server and try again.'; }
        }
        if (mounted.current) setNotice({ severity: 'error', text });
      }
    } finally { request.current = null; if (mounted.current) setBusy(false); }
  };
  return <MenuPageShell title="DB backup"><Stack spacing={3} sx={{ p: { xs: 2, md: 3 }, maxWidth: 1100 }}>
    <Stack direction="row" alignItems="center" gap={1}><BackupOutlined color="primary" /><Typography variant="h6">Institution data backup</Typography><Chip size="small" label={`Colid: ${global1.colid}`} /></Stack>
    <Alert severity="warning">The ZIP contains personal, financial and stored authentication data. Keep the downloaded backup confidential.</Alert>
    <Grid container spacing={2}>{datasets.map(([title, filename, Icon]) => <Grid item xs={12} sm={6} key={filename}><Box sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: '8px', display: 'flex', gap: 2, alignItems: 'center' }}><Icon color="primary" /><Box><Typography fontWeight={600}>{title}</Typography><Typography variant="body2" color="text.secondary">{filename}</Typography></Box></Box></Grid>)}</Grid>
    <Alert severity="info">SQLite-compatible SQL files preserve all source fields as MongoDB Extended JSON. The ZIP includes a manifest with row counts and checksums. It is not a native MongoDB restore file or a single point-in-time snapshot. AWS file links are included, not the files themselves.</Alert>
    <Stack direction="row" gap={1}><Button variant="contained" startIcon={<DownloadOutlined />} disabled={busy} onClick={start}>Download backup ZIP</Button>{busy && <Button color="error" startIcon={<CancelOutlined />} onClick={() => request.current?.abort()}>Cancel</Button>}</Stack>
    {busy && <Box role="status"><LinearProgress /><Typography sx={{ mt: 1 }} variant="body2">{received ? `Downloading: ${(received / 1048576).toFixed(2)} MB received` : 'Preparing institution backup…'}</Typography></Box>}
    {download && <Alert severity="success" sx={{ overflowWrap: 'anywhere' }}>{download}</Alert>}
    <Snackbar open={Boolean(notice)} autoHideDuration={8000} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }} onClose={(_, reason) => { if (reason !== 'clickaway') setNotice(null); }}><Alert variant="filled" severity={notice?.severity || 'info'} onClose={() => setNotice(null)}>{notice?.text}</Alert></Snackbar>
  </Stack></MenuPageShell>;
}
