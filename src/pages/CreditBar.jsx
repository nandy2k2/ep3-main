// Counter fee with credit: what the student has in the credit ledger and how much of it to use now.
// Keeps its own draft; the page only hears about it on Enter or when the field is left.
import React, { memo, useEffect, useState } from 'react';
import { Avatar, Box, Button, Collapse, InputAdornment, Stack, TextField } from '@mui/material';
import { ExpandMore, Savings } from '@mui/icons-material';
import { inr } from './feesDashboardApi';
import { showDay } from './feesReportsConfig';
import { T } from './FeesReportParts';

export default memo(function CreditBar({ wallet, usable, value, total, onChange }) {
  const [draft, setDraft] = useState(String(value)), [more, setMore] = useState(false);
  useEffect(() => { setDraft(String(value)); }, [value]);
  const rows = wallet.rows.filter(r => r.free > 0), n = Number(draft), wrong = draft === '' || !(n >= 0) ? 'Enter 0 or more' : n > wallet.available ? `Only ${inr(wallet.available)} is available` : n > total ? 'More than the fees selected' : Math.abs(n * 100 - Math.round(n * 100)) > 1e-6 ? 'Use at most 2 decimals' : '';
  const commit = () => { if (!wrong) onChange(n >= usable ? null : n); };
  if (!wallet.available) return <Stack direction="row" gap={1.5} alignItems="center" sx={{ p: 2, borderRadius: '18px', border: '1px dashed #cbd5e1', bgcolor: '#f8fafc' }}><Savings sx={{ color: '#94a3b8' }} /><T muted>No credit available for this student. The full amount has to be collected.</T></Stack>;
  return <Box sx={{ p: 2.25, borderRadius: '18px', color: '#fff', background: 'linear-gradient(120deg, #4c1d95, #7c3aed 55%, #4f46e5)', boxShadow: '0 14px 34px rgba(124,58,237,.25)' }}>
    <Stack direction={{ xs: 'column', md: 'row' }} gap={2} alignItems={{ md: 'center' }}>
      <Avatar variant="rounded" sx={{ width: 50, height: 50, borderRadius: '14px', bgcolor: 'rgba(255,255,255,.18)' }}><Savings /></Avatar>
      <Box sx={{ flex: 1 }}><T size={13} sx={{ opacity: 0.85 }}>Credit available</T><T bold size={26}>{inr(wallet.available)}</T></Box>
      <Box sx={{ width: { xs: '100%', md: 230 } }}>
        <T size={12.5} sx={{ opacity: 0.85, mb: 0.5 }}>Use for this payment</T>
        <TextField size="small" fullWidth type="number" value={draft} onChange={e => setDraft(e.target.value)} onBlur={commit} onKeyDown={e => { if (e.key === 'Enter') commit(); }} error={!!wrong}
          InputProps={{ startAdornment: <InputAdornment position="start">₹</InputAdornment> }} inputProps={{ min: 0, step: '0.01', 'aria-label': 'Credit to use' }} sx={{ '& .MuiOutlinedInput-root': { bgcolor: '#fff', borderRadius: '10px' }, '& .MuiInputAdornment-root, & .MuiInputAdornment-root p': { color: '#475569 !important' } }} />
        {wrong && <T size={12.5} bold sx={{ mt: 0.5, color: '#fecaca' }} role="alert">{wrong}</T>}
      </Box>
      <Stack direction="row" gap={1}>{[['Use all', null, value < usable], ['Use none', 0, value > 0]].map(([l, v, on]) => <Button key={l} size="small" disabled={!on} onClick={() => onChange(v)} sx={{ color: '#fff', border: '1px solid rgba(255,255,255,.5)', borderRadius: '10px', px: 1.5, '&.Mui-disabled': { color: 'rgba(255,255,255,.45)' } }}>{l}</Button>)}</Stack>
    </Stack>
    <Button size="small" onClick={() => setMore(v => !v)} endIcon={<ExpandMore sx={{ transform: more ? 'rotate(180deg)' : 'none' }} />} sx={{ color: '#fff', mt: 1, ml: -0.5 }}>{rows.length} credit{rows.length === 1 ? '' : 's'}</Button>
    <Collapse in={more}><Stack gap={0.75} sx={{ mt: 0.5 }}>{rows.map(r => <Stack key={r._id} direction="row" gap={2} sx={{ px: 1.5, py: 1, borderRadius: '10px', bgcolor: 'rgba(255,255,255,.12)' }}><T size={13.5} sx={{ flex: 1 }}>{r.feeitem} · {showDay(r.datepaid)}</T><T size={13.5} sx={{ opacity: 0.85 }}>paid {inr(r.amount)}</T><T bold size={13.5}>{inr(r.free)} left</T></Stack>)}</Stack></Collapse>
  </Box>;
});
