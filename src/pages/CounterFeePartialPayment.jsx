import {UiText} from '../localization/Localized';
import React, { useEffect, useState } from 'react';
import { Button, Stack, TextField } from '@mui/material';

export function allocatePartialPayment(rows, amount) {
  let remaining = Math.round(Number(amount) * 100);
  const balances = rows.map(row => Math.max(0, Math.round(Number(row.balance || 0) * 100)));
  const total = balances.reduce((sum, value) => sum + value, 0);
  if (!Number.isFinite(remaining) || remaining <= 0 || remaining > total) throw new Error('Enter an amount greater than zero and not exceeding the selected balance');
  return Object.fromEntries(rows.map((row, index) => {
    const paid = Math.min(remaining, balances[index]); remaining -= paid;
    return [row._id, paid / 100];
  }));
}

export default function CounterFeePartialPayment({ balance, amount, disabled, onApply }) {
  const [value, setValue] = useState(String(amount)), [error, setError] = useState('');
  useEffect(() => { setValue(String(amount)); }, [amount]);
  return <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
    <TextField size="small" label={<UiText text="Amount to pay now"/>}  type="number" value={value} onChange={event => { setValue(event.target.value); setError(''); }} inputProps={{ min: 0.01, max: balance, step: 0.01 }} error={!!error} helperText={error} />
    <Button disabled={disabled} onClick={() => {
      const number = Number(value);
      if (!Number.isFinite(number) || number <= 0 || number > balance) { setError('Enter an amount greater than zero and within the selected balance'); return; }
      onApply(number);
    }}><UiText text="Apply payment amount"/></Button>
  </Stack>;
}
