// Page the counter QR code opens on the payer's phone (/counter-fee-pay?token=...). No login: the token is the key.
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Avatar, Box, Button, CircularProgress, Paper, Stack } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { CheckCircle, Lock, TimerOff } from '@mui/icons-material';
import ep1 from '../api/ep1';
import { loadCashfree } from './PublicCrm2LeadPayPage';
import { ReceiptActions } from './FeeReceiptPopup';
import { T } from './FeesReportParts';
import { inr } from './feesDashboardApi';

const root = '/api/v2/public/counter-fee-pay', wrong = (e, m) => e?.response?.data?.message || e?.message || m;
const Row = ({ label, value, bold }) => <Stack direction="row" justifyContent="space-between" gap={2}><T muted size={14}>{label}</T><T bold={bold} size={14} sx={{ textAlign: 'right' }}>{value}</T></Stack>;
export default function PublicCounterFeePayPage() {
  const query = new URLSearchParams(window.location.search), token = query.get('token') || '', back = !!query.get('status');
  const [data, setData] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState(token ? '' : 'This payment link is incomplete.');
  const path = `${root}/${encodeURIComponent(token)}`;
  const verify = useCallback(async () => { try { const r = await ep1.post(`${path}/verify`, {}); setData(r.data.data); setError(''); } catch (e) { setError(wrong(e, 'Unable to open this payment link')); } }, [path]);
  useEffect(() => { if (token) verify(); }, [token, verify]);
  const status = data?.status, live = status === 'Waiting' || status === 'Received';
  // Keeps itself up to date, so the receipt appears by itself after paying.
  useEffect(() => { if (!live || busy) return undefined; const t = setTimeout(verify, 6000); return () => clearTimeout(t); }, [live, busy, data, error, verify]);
  const pay = async () => {
    setBusy(true); setError('');
    try {
      const { data: r } = await ep1.post(`${path}/start`, {});
      if (r.paymenturl) { window.location.assign(r.paymenturl); return; }
      if (!r.sessionid) { setData(r.data); setBusy(false); return; }
      await loadCashfree(); await window.Cashfree({ mode: r.mode === 'production' ? 'production' : 'sandbox' }).checkout({ paymentSessionId: r.sessionid, redirectTarget: '_self' });
    } catch (e) { setError(wrong(e, 'Unable to open the payment')); }
    setBusy(false);
  };
  const paid = status === 'Posted', closed = ['Expired', 'Cancelled'].includes(status), color = paid ? '#059669' : closed ? '#64748b' : '#4f46e5', ins = data?.institution || {};
  return <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', p: 2, background: `radial-gradient(circle at 15% 10%, ${alpha('#6366f1', 0.2)}, transparent 45%), radial-gradient(circle at 90% 90%, ${alpha('#14b8a6', 0.18)}, transparent 42%), #f8fafc` }}>
    <Paper elevation={0} sx={{ width: '100%', maxWidth: 440, borderRadius: '26px', overflow: 'hidden', boxShadow: '0 24px 60px rgba(15,23,42,.14)' }}>
      <Box sx={{ p: 3, color: '#fff', background: `linear-gradient(135deg, ${color}, ${paid ? '#0d9488' : closed ? '#334155' : '#0f766e'})` }}>
        <Stack direction="row" gap={1.5} alignItems="center"><Avatar src={ins.logolink || undefined} sx={{ bgcolor: ins.logolink ? '#fff' : alpha('#fff', 0.2), fontWeight: 800 }}>{(ins.institutionname || 'F')[0]}</Avatar><Box><T bold size={16}>{ins.institutionname || 'Fee payment'}</T><T size={12.5} sx={{ opacity: 0.85 }}>Fee payment</T></Box></Stack>
        {data && <Box sx={{ mt: 3 }}><T size={13.5} sx={{ opacity: 0.9 }}>{paid || status === 'Received' ? 'Amount paid' : 'Amount to pay'}</T><T bold size={40}>{inr(data.amount)}</T></Box>}
      </Box>
      <Stack gap={2} sx={{ p: 3 }}>
        {!data && !error && <Box sx={{ textAlign: 'center', py: 4 }}><CircularProgress /></Box>}
        {data && <Stack gap={1} sx={{ p: 2, borderRadius: '16px', bgcolor: alpha(color, 0.06) }}><Row label="Student" value={data.student} bold /><Row label="Reg no" value={data.regno} />{data.items.map((i, k) => <Row key={k} label={i.feeitem} value={inr(i.amount)} />)}{data.creditamount > 0 && <Row label="Paid from credit" value={`- ${inr(data.creditamount)}`} />}{paid && <Row label="Receipt no" value={data.receipt.receiptno || data.receipt.transactionid} bold />}</Stack>}
        {error && <Alert severity="error">{error}</Alert>}
        {status === 'Waiting' && back && query.get('status') !== 'SUCCESS' && <Alert severity="warning">The last payment did not go through. You can try again.</Alert>}
        {status === 'Waiting' && <><Button size="large" variant="contained" disabled={busy} onClick={pay} startIcon={busy ? <CircularProgress size={18} color="inherit" /> : <Lock />} sx={{ py: 1.5, borderRadius: '16px', fontWeight: 800, fontSize: 17, background: 'linear-gradient(135deg,#4f46e5,#0f766e)' }}>{busy ? 'Opening…' : `Pay ${inr(data.amount)}`}</Button>
          <T muted size={12.5} sx={{ textAlign: 'center' }}>Payment opens on {data.gateway}. If you have already paid, wait here: the receipt appears by itself.</T></>}
        {status === 'Received' && <Alert icon={<CheckCircle />} severity="success">Your payment is received. The institution is preparing the receipt; please check with the fee counter.</Alert>}
        {closed && <Alert icon={<TimerOff />} severity="warning">This QR code is {status.toLowerCase()}. Ask the fee counter for a new one.</Alert>}
        {paid && <><Alert icon={<CheckCircle />} severity="success">Payment successful. Thank you!</Alert><ReceiptActions data={data} fullWidth /></>}
      </Stack>
    </Paper>
  </Box>;
}
