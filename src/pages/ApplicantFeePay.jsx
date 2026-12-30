// After the Smart admission form is submitted: pay the application fee, entrance test fee and provisional admission fee by Cashfree, Easebuzz or ICICI.
// Amounts, payment options and paid status come from the server (/api/v2/public/applicant-fee); "paid" shows only after the gateway confirms.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Avatar, Box, Button, ButtonBase, Chip, CircularProgress, Skeleton, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { AccountBalance, CheckCircle, CreditCard, HourglassTop, Lock, Payments, ReceiptLong, Refresh, VerifiedUser } from '@mui/icons-material';
import ep1 from '../api/ep1';
import { loadCashfree } from './PublicCrm2LeadPayPage';
import { ReceiptActions } from './FeeReceiptPopup';

const ROOT = '/api/v2/public/applicant-fee', TONE = { cashfree: '#6d28d9', easebuzz: '#0369a1', icici: '#c2410c' }, HOW = 'UPI, cards and net banking';
const inr = n => `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`, wrong = (e, m) => (e?.response?.status === 404 && !e.response.data?.message ? 'Online payment is not available on the server yet.' : e?.response?.data?.message || e?.message || m);
const Text = ({ size = 14, bold, muted, sx, ...p }) => <Typography component="div" sx={{ fontSize: `${size}px !important`, fontWeight: bold ? 800 : 500, color: muted ? '#64748b' : 'inherit', lineHeight: 1.4, ...sx }} {...p} />;
const TITLE = { Application: 'Application fee', Entrance: 'Entrance test fee', Provisional: 'Provisional admission fee' }, LOOK = { Paid: ['#059669', CheckCircle, 'Paid'], Checking: ['#b45309', HourglassTop, 'Being checked'], Pending: ['#4f46e5', Payments, 'To pay'] };

// The receipt is read from the server when it is first asked for, then printed or saved as PDF.
function PaidReceipt({ who, kind }) {
  const [data, setData] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const open = async () => { setBusy(true); setError(''); try { setData((await ep1.post(`${ROOT}/receipt`, { ...who, kind })).data.data); } catch (e) { setError(wrong(e, 'Unable to open the receipt')); } setBusy(false); };
  return <Box sx={{ mt: 'auto', pt: 1.75 }}>{error && <Alert severity="error" sx={{ mb: 1, borderRadius: '12px' }}>{error}</Alert>}
    {data ? <ReceiptActions data={data} options={{ group: false, semester: false, address: false }} fullWidth /> : <Button fullWidth variant="outlined" color="success" disabled={busy} startIcon={busy ? <CircularProgress size={16} color="inherit" /> : <ReceiptLong />} onClick={open} aria-label={`${TITLE[kind]} receipt`} sx={{ borderRadius: '12px', fontWeight: 700 }}>{busy ? 'Opening…' : 'Get receipt'}</Button>}</Box>;
}
// `heading` names the application when a page shows more than one. `token` = the QR / link made in Edit lead: only its own fee is shown.
export default function ApplicantFeePay({ colid, applicationid, token, onFees, later, heading, note }) {
  const [data, setData] = useState(null), [error, setError] = useState(''), [loadError, setLoadError] = useState(''), [gateway, setGateway] = useState(''), [paying, setPaying] = useState(''), [checking, setChecking] = useState(false), tries = useRef(0);
  const who = useMemo(() => (token ? { token } : { colid, applicationid }), [token, colid, applicationid]);
  const back = new URLSearchParams(window.location.search).get('status');
  const load = useCallback(async () => {
    setChecking(true);
    try { const r = (await ep1.post(`${ROOT}/options`, who)).data; setData({ fees: r.fees || [], gateways: r.gateways || [] }); setGateway(g => ((r.gateways || []).some(x => x.key === g) ? g : r.gateways?.[0]?.key || '')); setLoadError(''); onFees?.(r.fees || []); }
    catch (e) { setLoadError(wrong(e, 'Unable to load the fees')); }
    setChecking(false);
  }, [who, onFees]);
  useEffect(() => { load(); }, [load]);
  // After coming back from the payment page, looks again by itself for a few minutes.
  const waiting = !!data?.fees.some(f => f.status === 'Pending' && f.tried);
  useEffect(() => { if (!waiting || paying || tries.current >= 30) return undefined; const t = setTimeout(() => { tries.current += 1; load(); }, 6000); return () => clearTimeout(t); }, [waiting, paying, data, load]);
  const pay = async kind => {
    setPaying(kind); setError('');
    try {
      const page = new URL(window.location.href); if (page.pathname.includes('lead-login')) { page.searchParams.set('colid', colid); page.searchParams.set('tab', 'Payments'); } if (page.pathname.includes('admission-apply')) page.searchParams.set('applicationid', applicationid);
      const r = (await ep1.post(`${ROOT}/start`, { ...who, kind, gateway, returnurl: page.href })).data;
      if (r.settled) { await load(); setPaying(''); return; }
      if (r.paymenturl) { window.location.assign(r.paymenturl); return; }
      if (!r.sessionid) throw new Error('The payment page did not open. Please try again.');
      await loadCashfree(); const done = await window.Cashfree({ mode: r.mode === 'production' ? 'production' : 'sandbox' }).checkout({ paymentSessionId: r.sessionid, redirectTarget: '_self' });
      if (done?.error) throw new Error(done.error.message || 'The payment page did not open. Please try again.');
    } catch (e) { setError(wrong(e, 'Unable to start the payment. Please try again.')); }
    setPaying('');
  };
  if (!data) return loadError ? <Alert severity="error" sx={{ mb: 2.5, borderRadius: '14px' }} action={<Button color="inherit" onClick={load}>Try again</Button>}>{loadError}</Alert> : <Skeleton variant="rounded" height={190} sx={{ mb: 2.5, borderRadius: '20px' }} />;
  if (!data.fees.length) return null;
  const due = data.fees.filter(f => f.status === 'Pending'), chosen = data.gateways.find(g => g.key === gateway);
  return <Box sx={{ mb: 2.5, p: { xs: 2, md: 3 }, borderRadius: '22px', border: '1px solid #e2e8f0', bgcolor: '#fff', boxShadow: '0 16px 40px rgba(15,23,42,.06)' }}>
    <Stack direction="row" gap={1.5} alignItems="center" sx={{ mb: 2 }}><Avatar variant="rounded" sx={{ borderRadius: '14px', bgcolor: alpha('#4f46e5', 0.1), color: '#4f46e5' }}><Payments /></Avatar><Box sx={{ flex: 1 }}><Text bold size={18}>{heading || (due.length ? 'Pay your fees' : 'Your fees')}</Text><Text muted size={13}>{note ? `${note} · ` : ''}{due.length ? 'Choose how to pay, then pay each fee.' : 'Nothing is left to pay here.'}</Text></Box></Stack>
    <Stack gap={1.5}>
      {error && <Alert severity="error" onClose={() => setError('')} sx={{ borderRadius: '14px' }}>{error}</Alert>}{loadError && <Alert severity="error" sx={{ borderRadius: '14px' }}>{loadError}</Alert>}
      {waiting && !paying && <Alert severity={back && back !== 'SUCCESS' ? 'warning' : 'info'} sx={{ borderRadius: '14px' }} action={<Button color="inherit" size="small" disabled={checking} startIcon={checking ? <CircularProgress size={14} color="inherit" /> : <Refresh />} onClick={load}>Check</Button>}>{back && back !== 'SUCCESS' ? 'The last payment did not go through. You can try again.' : 'If you have already paid, wait here. This page updates by itself once the payment is confirmed.'}</Alert>}
      {due.length > 0 && (data.gateways.length ? <Box><Text bold size={13.5} sx={{ mb: 1 }}>Pay with</Text>
        <Box role="radiogroup" aria-label="Pay with" sx={{ display: 'grid', gap: 1.25, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 190px), 1fr))' }}>{data.gateways.map(g => { const on = g.key === gateway, color = TONE[g.key] || '#0f766e', Icon = g.key === 'icici' ? AccountBalance : CreditCard;
          return <ButtonBase key={g.key} role="radio" aria-checked={on} aria-label={g.name} disabled={!!paying} onClick={() => setGateway(g.key)} sx={{ p: 1.75, borderRadius: '16px', border: '2px solid', borderColor: on ? color : '#e2e8f0', bgcolor: on ? alpha(color, 0.06) : '#fff', justifyContent: 'flex-start', gap: 1.25, textAlign: 'left', transition: 'all .15s', '&:hover': { borderColor: color } }}>
            <Avatar sx={{ width: 38, height: 38, bgcolor: alpha(color, 0.12), color }}><Icon fontSize="small" /></Avatar><Box sx={{ flex: 1, minWidth: 0 }}><Text bold size={14.5}>{g.name}</Text><Text muted size={12}>{g.test ? 'Test mode' : g.key.startsWith('link:') ? 'Opens its own page' : HOW}</Text></Box>{on && <CheckCircle sx={{ color, fontSize: 20 }} />}</ButtonBase>; })}</Box></Box>
        : <Alert severity="warning" sx={{ borderRadius: '14px' }}>Online payment is not set up yet. Please contact the admissions office to pay.</Alert>)}
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', mt: 0.5 }}>{data.fees.map(f => { const [color, Icon, label] = LOOK[f.status];
        return <Box key={f.kind} sx={{ p: 2.5, borderRadius: '18px', border: '1px solid', borderColor: alpha(color, 0.3), background: `linear-gradient(160deg, ${alpha(color, 0.07)}, #fff 60%)`, display: 'flex', flexDirection: 'column' }}>
          <Stack direction="row" gap={1} alignItems="center"><Text bold size={15} sx={{ flex: 1 }}>{TITLE[f.kind]}</Text><Chip size="small" icon={<Icon style={{ color }} />} label={label} sx={{ fontWeight: 700, color, bgcolor: alpha(color, 0.1) }} /></Stack>
          <Text bold size={32} sx={{ my: 1 }}>{inr(f.amount)}</Text>{f.description && <Text muted size={12.5} sx={{ mb: 1.25 }}>{f.description}</Text>}
          {f.status === 'Paid' && <Text size={13} sx={{ color, overflowWrap: 'anywhere' }}>Received{f.paidon ? ` on ${new Date(f.paidon).toLocaleDateString('en-IN', { dateStyle: 'medium' })}` : ''}{f.gateway ? ` through ${f.gateway}` : ''}{f.ref ? ` · ref ${f.ref}` : ''}</Text>}
          {f.status === 'Paid' && <PaidReceipt who={who} kind={f.kind} />}
          {f.status === 'Checking' && <Text size={13} sx={{ color }}>Your payment is received and the admissions office is checking it. Please do not pay again.</Text>}
          {f.status === 'Pending' && <Button fullWidth size="large" variant="contained" disabled={!!paying || !chosen} onClick={() => pay(f.kind)} startIcon={paying === f.kind ? <CircularProgress size={18} color="inherit" /> : <Lock />} sx={{ mt: 'auto', borderRadius: '14px', py: 1.2, fontWeight: 800, background: paying || !chosen ? undefined : 'linear-gradient(135deg, #4f46e5, #0f766e)' }}>{paying === f.kind ? 'Opening…' : `Pay ${inr(f.amount)}`}</Button>}
        </Box>; })}</Box>
      {due.length > 0 && data.gateways.length > 0 && <Stack direction="row" gap={0.75} alignItems="center" justifyContent="center" sx={{ color: '#64748b' }}><VerifiedUser sx={{ fontSize: 16 }} /><Text size={12.5}>Payment opens on the secure page of {chosen?.name || 'the gateway'}.</Text></Stack>}
      {due.length > 0 && later && <Text muted size={12.5} sx={{ textAlign: 'center' }}>{later}</Text>}
    </Stack></Box>;
}
