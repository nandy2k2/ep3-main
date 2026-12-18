import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Box, Button, LinearProgress, Snackbar, Stack, Step, StepLabel, Stepper, TextField, Typography } from '@mui/material';
import { Add, PersonSearch, Save } from '@mui/icons-material';
import MenuPageShell from './MenuPageShell';
import ep1 from '../api/ep1';
import global1 from './global1';
const auth = signal => ({ headers: { Authorization: `Bearer ${global1.token || ''}` }, signal });
const money = amount => Number(amount).toLocaleString('en-IN', { style: 'currency', currency: 'INR' });
const Editor = memo(function Editor({ notify }) {
  const [regno, setRegno] = useState(''), [student, setStudent] = useState(null), [amount, setAmount] = useState(''), [dueDate, setDueDate] = useState(''), [busy, setBusy] = useState(false), [saved, setSaved] = useState(null), [key, setKey] = useState(() => crypto.randomUUID());
  const request = useRef(null);
  useEffect(() => () => request.current?.abort(), []);
  const load = async () => {
    request.current?.abort(); const controller = new AbortController(); request.current = controller; setBusy(true);
    try { const res = await ep1.get('/api/v2/manual-library-fine/student', { ...auth(controller.signal), params: { regno: regno.trim() } }); if (!controller.signal.aborted) { setStudent(res.data.student); setDueDate(res.data.dueDate); setAmount(''); setSaved(null); setKey(crypto.randomUUID()); } } catch (e) { if (!controller.signal.aborted) notify(e); } finally { if (!controller.signal.aborted) setBusy(false); }
  };
  const save = async () => {
    setBusy(true);
    try { const res = await ep1.post('/api/v2/manual-library-fine/save', { studentid: student._id, regno: student.regno, amount, requestkey: key }, auth()); setSaved(res.data); notify(res.data.message); } catch (e) { notify(e); } finally { setBusy(false); }
  };
  const reset = () => { setStudent(null); setRegno(''); setAmount(''); setSaved(null); setDueDate(''); setKey(crypto.randomUUID()); };
  return <Stack spacing={3}>
    <Stepper activeStep={saved ? 2 : student ? 1 : 0} sx={{ maxWidth: 650 }}><Step><StepLabel>Load student</StepLabel></Step><Step><StepLabel>Add fine</StepLabel></Step></Stepper>
    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}><TextField label="Regno / Enrollment no" value={regno} disabled={busy || !!student} onChange={e => setRegno(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && regno.trim() && !student && !busy) load(); }} sx={{ width: { xs: '100%', sm: 340 } }} />{!student ? <Button variant="contained" startIcon={<PersonSearch />} disabled={busy || !regno.trim()} onClick={load}>Load</Button> : <Button startIcon={<Add />} disabled={busy} onClick={reset}>{saved ? 'Add another fine' : 'Change student'}</Button>}</Stack>
    {busy && <LinearProgress />}
    {student && <><Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(3, 1fr)' }, gap: 2, py: 2, borderTop: '1px solid #ddd', borderBottom: '1px solid #ddd' }}>{[['Student', student.name], ['Enrollment no', student.regno], ['Academic year', student.academicyear], ['Program / code', [student.program, student.programcode].filter(Boolean).join(' / ')], ['Semester', student.semester], ['Institution', student.institution]].map(([label, value]) => <Box key={label} sx={{ overflowWrap: 'anywhere' }}><Typography color="text.secondary" variant="caption">{label}</Typography><Typography>{value || '-'}</Typography></Box>)}</Box>
      <Stack spacing={2} sx={{ maxWidth: 460 }}><Typography variant="h6">Library fine</Typography><TextField label="Amount (INR)" type="number" inputProps={{ min: '0.01', step: '0.01' }} value={amount} disabled={busy || !!saved} onChange={e => setAmount(e.target.value)} /><Typography variant="body2">Fee category: Library fine · Fee item: Library fine</Typography><Typography variant="body2">Due date: {saved?.dueDate || dueDate}</Typography><Button variant="contained" startIcon={<Save />} disabled={busy || !!saved || !(Number(amount) > 0)} onClick={save}>Add to student ledger</Button></Stack>
      {saved && <Alert severity="success">{money(saved.amount)} added. Ledger ID: {saved.ledgerid}. Fee ID: {saved.feeid}</Alert>}
    </>}
  </Stack>;
});
export default function ManualLibraryFinePage() {
  const [toast, setToast] = useState(null);
  const notify = useCallback(value => setToast(typeof value === 'string' ? { message: value, severity: 'success' } : { message: value?.response?.data?.message || value?.message || 'Unable to process library fine', severity: 'error' }), []);
  return <MenuPageShell title="Library fine"><Box sx={{ p: { xs: 2, md: 3 } }}><Typography variant="h5" sx={{ mb: 3 }}>Library fine</Typography><Editor notify={notify} /><Snackbar open={!!toast} autoHideDuration={6500} anchorOrigin={{ vertical: 'top', horizontal: 'center' }} onClose={() => setToast(null)}><Alert variant="filled" severity={toast?.severity || 'info'} onClose={() => setToast(null)} sx={{ maxWidth: '90vw', overflowWrap: 'anywhere' }}>{toast?.message}</Alert></Snackbar></Box></MenuPageShell>;
}
