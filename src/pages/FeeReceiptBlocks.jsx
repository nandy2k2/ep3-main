// Parts shared by the receipts drawn on the screen: the fee table and the terms, following Fees receipt settings.
import React, { useEffect, useState } from 'react';
import { Box, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import { UiText } from '../localization/Localized';
import ep1 from '../api/ep1';
import global1 from './global1';
import { cell, isNumber, totalAt, widths } from './feeReceiptLayout';

// Without settings (or if they cannot be read) a receipt keeps its original look.
export function useReceiptSettings() {
  const [settings, setSettings] = useState(null);
  useEffect(() => {
    let live = true;
    (async () => { try { const r = await ep1.get('/api/v2/fee-receipt-settings/view', { headers: { Authorization: `Bearer ${global1.token}` } }); if (live && r?.data && (r.data.counter || r.data.terms)) setSettings(r.data); } catch { /* original look */ } })();
    return () => { live = false; };
  }, []);
  return settings;
}
export function ReceiptItems({ cols, items, paid, total, empty = 'NA' }) {
  const w = widths(cols), at = totalAt(cols, paid), sum = Number(total || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), side = (align, total) => ({ '&&&': { textAlign: `${align} !important`, fontWeight: `${total ? 900 : 500} !important` } }), left = side('left'), right = side('right'), bold = side('right', true);
  return <>
    <TableHead><TableRow>{cols.map((c, i) => <TableCell key={c.key} align={isNumber(c) ? 'right' : 'left'} sx={{ width: w[i] }}><UiText text={c.label} /></TableCell>)}</TableRow></TableHead>
    <TableBody>
      {items.map((item, i) => <TableRow key={`${item._id || item.ledgerid || ''}-${i}`}>{cols.map(c => <TableCell key={c.key} sx={isNumber(c) ? right : left}>{cell(c, item, i) || empty}</TableCell>)}</TableRow>)}
      <TableRow>{at ? <><TableCell colSpan={at.before} sx={bold}><UiText text="Total Paid" /></TableCell><TableCell sx={bold}>{sum}</TableCell>{at.after > 0 && <TableCell colSpan={at.after} />}</> : <TableCell colSpan={cols.length} sx={bold}><UiText text="Total Paid" />: {sum}</TableCell>}</TableRow>
    </TableBody>
  </>;
}
export const ReceiptTerms = ({ settings }) => (settings?.terms?.text ? <Box sx={{ mt: 3, pt: 1, borderTop: '1px solid var(--campus-receipt-border, #cbd5e1)' }}>
  {settings.terms.title && <Typography variant="body2" fontWeight={900}>{settings.terms.title}</Typography>}
  <Typography component="div" sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', fontSize: '11.5px !important', lineHeight: 1.5 }}>{settings.terms.text}</Typography>
</Box> : null);
