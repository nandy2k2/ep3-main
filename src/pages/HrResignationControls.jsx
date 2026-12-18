import React, { memo, useEffect, useState } from 'react';
import { Alert, Autocomplete, Box, Button, Checkbox, IconButton, LinearProgress, Link, Stack, TextField } from '@mui/material';
import { Add, Delete, UploadFile } from '@mui/icons-material';
import ep1 from '../api/ep1';
import global1 from './global1';
export { Choice, Multi, Table, date, useWork } from './HrManagementControls';
export const api = async (path, data, signal) => (await ep1({
  url: '/api/v2/hr-resignation' + path,
  method: data === undefined ? 'get' : 'post',
  data,
  signal,
  headers: {
    Authorization: 'Bearer ' + global1.token
  }
})).data;
export const today = () => new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit'
}).format(new Date());
export const ledgerDay = value => {
  if (!value) return '';
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const parsed = new Date(value);
  return Number.isNaN(+parsed) ? '' : new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(parsed);
};
export const labels = {
  employee: 'Employee',
  employeeemail: 'Email',
  empid: 'Employee ID',
  role: 'Role',
  institution: 'Institution',
  department: 'Department',
  designation: 'Designation',
  status: 'Status',
  stage: 'Stage',
  workflowname: 'Workflow',
  resignationdate: 'Resignation date',
  lastworkingdate: 'Last working date',
  month: 'Month',
  year: 'Year',
  paymentmode: 'Payment mode',
  paymenttype: 'Payment type',
  referencenumber: 'Reference',
  item: 'Item',
  description: 'Description',
  amount: 'Amount',
  status1: 'Ledger status',
  entrykind: 'Entry kind',
  bank: 'Bank'
};
export const money = v => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR'
}).format(Number(v) || 0);
export const Approver = memo(function Approver({
  value,
  onChange
}) {
  const [input, setInput] = useState(''),
    [open, setOpen] = useState(false),
    [rows, setRows] = useState([]),
    [error, setError] = useState('');
  useEffect(() => {
    if (!open) return undefined;
    const c = new AbortController(),
      timer = setTimeout(() => api('/approvers?search=' + encodeURIComponent(input), undefined, c.signal).then(r => {
        if (!c.signal.aborted) {
          setRows(r);
          setError('');
        }
      }).catch(e => {
        if (!c.signal.aborted) setError(e.response?.data?.message || e.message);
      }), 250);
    return () => {
      clearTimeout(timer);
      c.abort();
    };
  }, [input, open]);
  return <Autocomplete fullWidth size="small" options={value && !rows.some(r => r._id === value._id) ? [value, ...rows] : rows} value={value || null} getOptionLabel={r => r.name + ' (' + r.email + ')'} isOptionEqualToValue={(a, b) => a._id === b._id} onOpen={() => setOpen(true)} onInputChange={(_, v, r) => {
    if (r === 'input' || r === 'clear') setInput(v);
  }} onChange={(_, v) => onChange(v)} renderInput={p => <TextField {...p} label="Approver" error={!!error} helperText={error || undefined} />} />;
});
export const Files = memo(function Files({
  value = [],
  onChange,
  onBusy,
  view,
  readOnly = false
}) {
  const [link, setLink] = useState(''),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  return <Stack spacing={1}>{error && <Alert severity="error">{error}</Alert>}{busy && <LinearProgress />}{value.map((f, i) => <Stack key={i} direction="row" gap={1} alignItems="center"><Link href={f.url} target="_blank" rel="noreferrer" sx={{
        flex: 1,
        overflowWrap: 'anywhere'
      }}>{f.name || 'Document'}</Link>{!readOnly && <IconButton title="Remove document" disabled={busy} onClick={() => onChange(value.filter((_, j) => j !== i))}><Delete /></IconButton>}</Stack>)}{!readOnly && <><Stack direction={{
        xs: 'column',
        sm: 'row'
      }} gap={1}><TextField fullWidth label="Document link" size="small" value={link} onChange={e => setLink(e.target.value)} /><Button disabled={busy || !link.trim() || value.length >= 10} onClick={() => {
          try {
            const u = new URL(link);
            if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password || u.href.length > 2000) throw Error();
            onChange([...value, {
              name: 'Document',
              url: u.href
            }]);
            setLink('');
            setError('');
          } catch {
            setError('Enter a valid HTTP/HTTPS document link');
          }
        }}>Add link</Button></Stack><Button component="label" startIcon={<UploadFile />} disabled={busy || value.length >= 10}>Upload to AWS<input hidden multiple type="file" aria-label="Upload resignation documents" accept=".pdf,.png,.jpg,.jpeg,.doc,.docx" onChange={async e => {
          const files = [...e.target.files];
          e.target.value = '';
          if (files.length + value.length > 10) {
            setError('Attach up to 10 documents');
            return;
          }
          setBusy(true);
          onBusy?.(true);
          setError('');
          const added = [];
          try {
            for (const f of files) {
              const b = new FormData();
              b.append('file', f);
              added.push(await api('/upload?view=' + view, b));
            }
          } catch (e) {
            setError(e.response?.data?.message || e.message);
          } finally {
            if (added.length) onChange([...value, ...added]);
            setBusy(false);
            onBusy?.(false);
          }
        }} /></Button></>}</Stack>;
});
const RemoteValues = memo(function RemoteValues({
  field,
  value,
  onChange,
  view
}) {
  const [search, setSearch] = useState(''),
    [open, setOpen] = useState(false),
    [rows, setRows] = useState([]),
    [error, setError] = useState('');
  useEffect(() => {
    if (!open) return undefined;
    const c = new AbortController(),
      timer = setTimeout(() => api('/ledger/options?' + new URLSearchParams({
        field,
        search,
        view
      }), undefined, c.signal).then(r => {
        if (!c.signal.aborted) {
          setRows(r);
          setError('');
        }
      }).catch(e => {
        if (!c.signal.aborted) setError(e.response?.data?.message || e.message);
      }), 200);
    return () => {
      clearTimeout(timer);
      c.abort();
    };
  }, [field, search, view, open]);
  return <Autocomplete multiple disableCloseOnSelect fullWidth size="small" options={[...new Set([...value, ...rows])]} value={value} getOptionLabel={v => v || '(Blank)'} filterOptions={r => r} onOpen={() => setOpen(true)} onClose={() => setOpen(false)} onInputChange={(_, v, r) => {
    if (r === 'input' || r === 'clear') setSearch(v);
  }} onChange={(_, v) => onChange(v)} renderOption={(props, v, {
    selected
  }) => { const {key, ...rest} = props; return <li key={key} {...rest}><Checkbox checked={selected} />{v || '(Blank)'}</li>; }} renderInput={p => <TextField {...p} label="Filter values" error={!!error} helperText={error || undefined} />} />;
});
export const DynamicFilters = memo(function DynamicFilters({
  options = {},
  onLoad,
  busy,
  ledger = false,
  mine = false
}) {
  const fields = ledger ? ['employee', 'employeeemail', 'empid', 'department', 'role', 'month', 'year', 'paymentmode', 'paymenttype', 'referencenumber', 'item', 'description', 'amount', 'status1', 'entrykind', 'bank'] : ['employee', 'employeeemail', 'empid', 'role', 'institution', 'department', 'designation', 'status', 'stage', 'workflowname'];
  const [filters, setFilters] = useState([]),
    [from, setFrom] = useState(''),
    [to, setTo] = useState('');
  return <Stack spacing={2}>{filters.map((f, i) => <Box key={i} sx={{
      display: 'grid',
      gridTemplateColumns: {
        xs: '1fr',
        md: '230px minmax(0,1fr) 40px'
      },
      gap: 1
    }}><Autocomplete size="small" options={fields} value={f.field} getOptionLabel={f => labels[f]} onChange={(_, v) => setFilters(p => p.map((r, j) => i === j ? {
        field: v || fields[0],
        values: []
      } : r))} renderInput={p => <TextField {...p} label="Filter field" />} />{ledger ? <RemoteValues key={f.field} field={f.field} value={f.values} view={mine ? 'ledgerSelf' : 'ledger'} onChange={values => setFilters(p => p.map((r, j) => i === j ? {
        ...r,
        values
      } : r))} /> : <Autocomplete multiple disableCloseOnSelect size="small" options={options[f.field] || []} value={f.values} onChange={(_, values) => setFilters(p => p.map((r, j) => i === j ? {
        ...r,
        values
      } : r))} renderInput={p => <TextField {...p} label="Filter values" />} />}<IconButton title="Remove filter" onClick={() => setFilters(p => p.filter((_, j) => j !== i))}><Delete /></IconButton></Box>)}<Stack direction={{
      xs: 'column',
      sm: 'row'
    }} gap={2}><TextField label={ledger ? 'Payment date from' : 'Resignation date from'} type="date" InputLabelProps={{
        shrink: true
      }} value={from} onChange={e => setFrom(e.target.value)} /><TextField label={ledger ? 'Payment date to' : 'Resignation date to'} type="date" InputLabelProps={{
        shrink: true
      }} value={to} onChange={e => setTo(e.target.value)} /></Stack><Stack direction="row" gap={1}><Button startIcon={<Add />} onClick={() => setFilters(p => [...p, {
        field: fields[0],
        values: []
      }])}>Add filter</Button><Button variant="contained" disabled={busy} onClick={() => onLoad({
        filters: filters.filter(f => f.values.length),
        ...(ledger ? {
          fromdate: from,
          todate: to
        } : {
          from,
          to
        })
      })}>{ledger ? 'Load ledger' : 'Load resignations'}</Button><Button onClick={() => {
        setFilters([]);
        setFrom('');
        setTo('');
      }}>Reset filters</Button></Stack></Stack>;
});
