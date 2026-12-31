// Advanced fee collection: what was added to the accounting ledgers for the payment just received.
import React, { memo } from 'react';
import { Alert, Box, CircularProgress, Stack, Typography } from '@mui/material';
import { inr } from './feesDashboardApi';
const T = ({ children, sx }) => <Typography component="div" variant="body2" sx={sx}>{children}</Typography>;
const FeeAccountsNote = memo(function FeeAccountsNote({ books, onClose }) {
  if (!books) return null; if (books.busy) return <Alert severity="info" icon={<CircularProgress size={18} />}>Adding the payment to the accounting ledgers…</Alert>;
  const { vouchers = [], left = [], problem } = books; if (!vouchers.length && !left.length && !problem) return null;
  return <Alert severity={left.length || problem ? 'warning' : 'success'} onClose={onClose} sx={{ '& .MuiAlert-message': { flex: 1, minWidth: 0 } }}>
    {vouchers.length > 0 && <><T sx={{ fontWeight: 700 }}>Added to the accounts</T>{vouchers.map(v => <Box key={v.voucherno} sx={{ mt: 1, p: 1.25, borderRadius: '12px', bgcolor: 'rgba(255,255,255,.75)', color: '#0f172a' }}><T sx={{ fontWeight: 700, mb: 0.5 }}>{v.vouchertype} voucher {v.voucherno}</T>{v.lines.map((l, i) => <Stack key={i} direction="row" justifyContent="space-between" gap={2}><T>{l.name}</T><T sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{inr(l.debit || l.credit)} {l.debit ? 'Dr' : 'Cr'}</T></Stack>)}</Box>)}</>}
    {left.length > 0 && <><T sx={{ fontWeight: 700, mt: vouchers.length ? 1.25 : 0 }}>Not added to the accounts</T>{left.map((x, i) => <T key={i}>{x.feeitem}, {inr(x.amount)}: {x.reason}</T>)}<T sx={{ mt: 0.5 }}>The payment is saved. Map the ledgers in Ledger mapping, then use Analyse and post.</T></>}
    {problem && <T sx={{ mt: vouchers.length || left.length ? 1 : 0 }}>{problem} The payment is saved. Use Ledger mapping, Analyse and post, to add it to the accounts.</T>}</Alert>;
});
export default FeeAccountsNote;
