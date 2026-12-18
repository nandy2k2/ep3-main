import React, { memo, useEffect, useState } from 'react';
import { Alert, Autocomplete, Button, IconButton, LinearProgress, Link, Stack, TextField } from '@mui/material';
import { Delete, UploadFile } from '@mui/icons-material';
import ep1 from '../api/ep1';
import global1 from './global1';
export { Choice, Multi, Table, date, useWork } from './HrManagementControls';
export const api = async (path, data, signal) => (await ep1({
  url: '/api/v2/self-workload' + path, method: data === undefined ? 'get' : 'post', data, signal,
  headers: { Authorization: 'Bearer ' + global1.token }
})).data;
export const labels = { academicyear: 'Academic year', regulation: 'Regulation', program: 'Program', programcode: 'Program code',
  type: 'Type', subject: 'Subject', semester: 'Semester', course: 'Course', coursecode: 'Course code', coursetype: 'Course type',
  hoursperweek: 'Hours per week', facultyname: 'Faculty', facultyemail: 'Faculty email', facultydepartment: 'Department', status: 'Approval status', workflowname: 'Workflow' };
export const Approver = memo(function Approver({ value, onChange }) {
  const [input, setInput] = useState(''), [open, setOpen] = useState(false), [rows, setRows] = useState([]), [error, setError] = useState('');
  useEffect(() => {
    if (!open) return undefined;
    const c = new AbortController(), timer = setTimeout(() => api('/approvers?search=' + encodeURIComponent(input), undefined, c.signal)
      .then(r => { if (!c.signal.aborted) { setRows(r); setError(''); } }).catch(e => { if (!c.signal.aborted) setError(e.response?.data?.message || e.message); }), 250);
    return () => { clearTimeout(timer); c.abort(); };
  }, [input, open]);
  return <Autocomplete fullWidth size="small" options={value && !rows.some(r => r._id === value._id) ? [value, ...rows] : rows}
    value={value || null} getOptionLabel={r => r.name + ' (' + r.email + ')'} isOptionEqualToValue={(a, b) => a._id === b._id}
    onOpen={() => setOpen(true)} onInputChange={(_, v, reason) => { if (reason === 'input' || reason === 'clear') setInput(v); }}
    onChange={(_, v) => onChange(v)} renderInput={p => <TextField {...p} label="Approver" error={!!error} helperText={error || undefined} />} />;
});
export const Files = memo(function Files({ value = [], onChange, onBusy, readOnly = false }) {
  const [link, setLink] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const upload = async e => {
    const files = [...e.target.files]; e.target.value = '';
    if (files.length + value.length > 10) { setError('Attach up to 10 documents'); return; }
    setBusy(true); onBusy?.(true); setError(''); const added = [];
    try { for (const f of files) { const body = new FormData(); body.append('file', f); added.push(await api('/upload?view=review', body)); } }
    catch (e) { setError(e.response?.data?.message || e.message); }
    finally { if (added.length) onChange([...value, ...added]); setBusy(false); onBusy?.(false); }
  };
  return <Stack spacing={1}>
    {error && <Alert severity="error">{error}</Alert>}{busy && <LinearProgress />}
    {value.map((f, i) => <Stack key={i} direction="row" gap={1} alignItems="center">
      <Link href={f.url} target="_blank" rel="noreferrer" sx={{ flex: 1, overflowWrap: 'anywhere' }}>{f.name || 'Document'}</Link>
      {!readOnly && <IconButton title="Remove document" disabled={busy} onClick={() => onChange(value.filter((_, j) => j !== i))}><Delete /></IconButton>}
    </Stack>)}
    {!readOnly && <><Stack direction={{ xs: 'column', sm: 'row' }} gap={1}>
      <TextField label="Approval document link" fullWidth size="small" value={link} onChange={e => setLink(e.target.value)} />
      <Button disabled={busy || !link.trim() || value.length >= 10} onClick={() => {
        try { const u = new URL(link); if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password || u.href.length > 2000) throw Error();
          onChange([...value, { name: 'Approval document', url: u.href }]); setLink(''); setError('');
        } catch { setError('Enter a valid HTTP/HTTPS link without credentials'); }
      }}>Add link</Button>
    </Stack><Button component="label" disabled={busy || value.length >= 10} startIcon={<UploadFile />}>Upload to AWS
      <input hidden multiple type="file" aria-label="Upload workload approval documents" accept=".pdf,.png,.jpg,.jpeg,.doc,.docx" onChange={upload} />
    </Button></>}
  </Stack>;
});
