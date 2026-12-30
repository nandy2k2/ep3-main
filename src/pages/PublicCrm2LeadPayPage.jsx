// Public page a lead opens from a payment link or QR (/crm2-lead-pay?token=...). No login needed.
// Shows what the payment is for and the amount, opens Cashfree checkout, and confirms the payment on return.
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Avatar, Box, Button, CircularProgress, Divider, Paper, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { CheckCircle, Lock, ReceiptLong, Schedule } from '@mui/icons-material';
import ep1 from '../api/ep1';
import ApplicantFeePay from './ApplicantFeePay';
import { ReceiptActions } from './FeeReceiptPopup';

const root = '/api/v2/public/crm2-lead-pay';
const inr = v => `₹${Number(v || 0).toLocaleString('en-IN', { minimumFractionDigits: Number(v) % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
const when = v => (v ? new Date(v).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '');
let sdkPromise;
export function loadCashfree() {
  if (window.Cashfree) return Promise.resolve();
  if (!sdkPromise) sdkPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://sdk.cashfree.com/js/v3/cashfree.js';
    script.onload = resolve;
    script.onerror = () => { sdkPromise = null; reject(new Error('Unable to load the secure checkout. Check your internet connection and try again.')); };
    document.head.appendChild(script);
  });
  return sdkPromise;
}

export default function PublicCrm2LeadPayPage() {
  const token = new URLSearchParams(window.location.search).get('token') || '';
  const [data, setData] = useState(null), [busy, setBusy] = useState(true), [error, setError] = useState('');
  const verify = useCallback(async () => {
    setBusy(true); setError('');
    try { const r = await ep1.post(`${root}/${encodeURIComponent(token)}/verify`, {}); setData(r.data.data); }
    catch (e) { setError(e?.response?.data?.message || 'Unable to open this payment link'); }
    finally { setBusy(false); }
  }, [token]);
  useEffect(() => { if (token) verify(); else { setBusy(false); setError('This payment link is incomplete.'); } }, [token, verify]);
  const pay = async () => {
    setBusy(true); setError('');
    try {
      const r = await ep1.post(`${root}/${encodeURIComponent(token)}/start`, { origin: window.location.origin });
      if (!r.data.sessionid) { setData(r.data.data); return; }
      await loadCashfree();
      await window.Cashfree({ mode: r.data.mode === 'production' ? 'production' : 'sandbox' }).checkout({ paymentSessionId: r.data.sessionid, redirectTarget: '_self' });
    } catch (e) { setError(e?.response?.data?.message || e.message || 'Unable to start the payment'); }
    finally { setBusy(false); }
  };
  // Application and provisional fee links offer every active gateway; the paid status is the same one the application has.
  const [receipt, setReceipt] = useState(null), fee = !!data?.feekind && ['Pending', 'Paid'].includes(data.status), status = data?.status;
  const onFees = useCallback(list => { if (status !== 'Paid' && list[0]?.status === 'Paid') verify(); }, [status, verify]);
  const getReceipt = async () => { setBusy(true); setError(''); try { setReceipt((await ep1.post(`${root}/${encodeURIComponent(token)}/receipt`, {})).data.data); } catch (e) { setError(e?.response?.data?.message || 'Unable to open the receipt'); } setBusy(false); };
  const paid = data?.status === 'Paid', closed = data && ['Expired', 'Cancelled', 'Failed'].includes(data.status);
  const accent = paid ? '#059669' : '#4f46e5';
  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', p: 2, background: `radial-gradient(circle at 20% 10%, ${alpha('#6366f1', 0.18)}, transparent 45%), radial-gradient(circle at 90% 90%, ${alpha('#06b6d4', 0.16)}, transparent 40%), #f8fafc` }}>
      <Paper elevation={0} sx={{ width: '100%', maxWidth: fee ? 620 : 440, borderRadius: '24px', overflow: 'hidden', border: '1px solid', borderColor: alpha('#0f172a', 0.08), boxShadow: '0 24px 60px rgba(15,23,42,.12)' }}>
        <Box sx={{ p: 3, color: '#fff', background: `linear-gradient(135deg, ${accent}, ${paid ? '#10b981' : '#7c3aed'})` }}>
          <Stack direction="row" gap={1.5} alignItems="center">
            {data?.logo ? <Avatar src={data.logo} sx={{ width: 44, height: 44, bgcolor: '#fff' }} /> : <Avatar sx={{ width: 44, height: 44, bgcolor: alpha('#fff', 0.2), fontWeight: 800 }}>{(data?.institution || 'P')[0]}</Avatar>}
            <Box><Typography sx={{ fontWeight: 800, lineHeight: 1.2 }}>{data?.institution || 'Secure payment'}</Typography><Typography variant="caption" sx={{ opacity: 0.85 }}>Admissions payment</Typography></Box>
          </Stack>
          {data && <Box sx={{ mt: 3 }}>
            <Typography variant="body2" sx={{ opacity: 0.9 }}>{paid ? 'Amount paid' : 'Amount to pay'}</Typography>
            <Typography sx={{ fontSize: '40px !important', fontWeight: 800, lineHeight: 1.1 }} data-testid="pay-amount">{inr(data.amount)}</Typography>
          </Box>}
        </Box>
        <Box sx={{ p: 3 }}>
          {busy && !data && <Stack alignItems="center" sx={{ py: 4 }}><CircularProgress /></Stack>}
          {data && <Stack spacing={1.5}>
            {data.name && <Typography sx={{ fontWeight: 700 }}>Hi {String(data.name).split(' ')[0]},</Typography>}
            <Stack spacing={1} sx={{ p: 2, borderRadius: '14px', bgcolor: alpha('#4f46e5', 0.05) }}>
              <Row label="Payment for" value={data.purpose} />
              {data.program && <Row label="Program" value={data.program} />}
              {data.items?.length > 0 && <Stack spacing={0.5} sx={{ pt: 1, borderTop: '1px dashed', borderColor: alpha('#4f46e5', 0.2) }}>
                {data.items.map((item, index) => <Row key={`${item.feeitem}-${index}`} label={[item.semester && `Sem ${item.semester}`, item.feeitem].filter(Boolean).join(' · ')} value={inr(item.amount)} />)}
              </Stack>}
              {data.creditamount > 0 && <Row label="Paid from your credit" value={`- ${inr(data.creditamount)}`} />}
              {!paid && data.expiresAt && <Row label="Link valid till" value={when(data.expiresAt)} />}
              {paid && <><Row label="Receipt no" value={data.receiptno} /><Row label="Paid on" value={when(data.paiddate)} /></>}
            </Stack>
            {paid && <Alert icon={<CheckCircle />} severity="success">Payment received. Thank you! Keep the receipt number for your records.</Alert>}
            {closed && <Alert icon={<Schedule />} severity="warning">This payment link is {data.status.toLowerCase()}. Please contact the institution for a new link.</Alert>}
            {error && <Alert severity="error">{error}</Alert>}
            {fee && <ApplicantFeePay token={token} onFees={onFees} />}
            {!fee && !paid && !closed && <Button size="large" variant="contained" onClick={pay} disabled={busy} startIcon={busy ? <CircularProgress size={18} color="inherit" /> : <Lock />}
              sx={{ py: 1.4, borderRadius: '14px', fontWeight: 800, fontSize: 16, background: 'linear-gradient(135deg,#4f46e5,#7c3aed)', boxShadow: '0 10px 24px rgba(79,70,229,.35)' }}>Pay {inr(data.amount)} securely</Button>}
            {!fee && !paid && !closed && <Button onClick={verify} disabled={busy}>I have paid – check status</Button>}
            {paid && !fee && (receipt ? <ReceiptActions data={receipt} options={{ group: false, semester: false, address: false }} fullWidth /> : <Button variant="outlined" color="success" startIcon={<ReceiptLong />} disabled={busy} onClick={getReceipt} sx={{ borderRadius: '12px', fontWeight: 700 }}>Get receipt</Button>)}
            <Divider />
            <Typography variant="caption" color="text.secondary" textAlign="center">UPI, cards and net banking accepted · {fee ? 'Payments are processed on the secure page of the gateway' : 'Payments are processed securely by Cashfree'}</Typography>
            <Button href="/lead-login" size="small" sx={{ alignSelf: 'center', textTransform: 'none' }}>Go to your lead portal</Button>
          </Stack>}
          {!data && !busy && error && <Alert severity="error">{error}</Alert>}
        </Box>
      </Paper>
    </Box>
  );
}
const Row = ({ label, value }) => <Stack direction="row" justifyContent="space-between" gap={2}><Typography variant="body2" color="text.secondary">{label}</Typography><Typography variant="body2" sx={{ fontWeight: 700, textAlign: 'right' }}>{value}</Typography></Stack>;
