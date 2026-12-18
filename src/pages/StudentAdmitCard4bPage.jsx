import React, { useEffect, useState } from 'react';
import { Alert, Autocomplete, Button, LinearProgress, Stack, TextField, Typography } from '@mui/material';
import MenuPageShell from './MenuPageShell';
import AdmitCard4bPrint from './AdmitCard4bPrint';
import ep1 from '../api/ep1';
import global1 from './global1';

export function scheduledStudentAdmitCard4b(ticket) {
  if (!ticket) return null;
  return { ...ticket, rows: (ticket.rows || []).filter(row =>
    String(row.examdate ?? '').trim() && String(row.examslot ?? '').trim()
  ) };
}

export default function StudentAdmitCard4bPage() {
  const [options, setOptions] = useState({}), [year, setYear] = useState(''), [exam, setExam] = useState(null);
  const [ticket, setTicket] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    setBusy(true); setError('');
    ep1.get('/api/v2/conductexam/student-admitcard-options', { params: { colid: global1.colid, regno: global1.regno, includeAcademicYears: 'Yes', academicyear: year } })
      .then(({ data }) => { if (active) setOptions(data.options || {}); })
      .catch(err => { if (active) setError(err.response?.data?.message || 'Unable to load academic years and exams'); })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [year]);
  const load = async () => {
    setBusy(true); setError(''); setTicket(null);
    try {
      const { data } = await ep1.get('/api/v2/conductexam/hallticket-4', { params: { colid: global1.colid, regno: global1.regno, academicyear: year, examcode: exam.examcode, variant: '4a', requireControl: 'Yes' } });
      setTicket(scheduledStudentAdmitCard4b(data.data));
    } catch (err) { setError(err.response?.data?.message || 'Unable to load admit card'); }
    finally { setBusy(false); }
  };
  return <MenuPageShell title="Download admit card 4b" menuType="student"><Stack spacing={2} sx={{ p: 3 }}>
    <Typography variant="h5">Download admit card 4b</Typography>
    <Alert severity="info">Admit cards are available only for eligible exam entries enabled by the examination office. Student signature comes from Student signature upload; the Controller of Examinations signature comes from the active role coe signature.</Alert>
    {error && <Alert severity="error" onClose={() => setError('')}>{error}</Alert>}
    {busy && <LinearProgress />}
    <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
      <Autocomplete sx={{ minWidth: 240 }} disabled={busy} options={options.academicyear || []} value={year || null} onChange={(_, value) => { setYear(value || ''); setExam(null); setTicket(null); }} renderInput={params => <TextField {...params} label="Academic year" />} />
      <Autocomplete sx={{ minWidth: 320 }} disabled={busy || !year} options={options.examExamcodes || []} value={exam} isOptionEqualToValue={(a, b) => a.examcode === b.examcode} getOptionLabel={row => `${row.exam || ''} (${row.examcode || ''})`} onChange={(_, value) => { setExam(value); setTicket(null); }} renderInput={params => <TextField {...params} label="Exam" />} />
      <TextField label="Exam code" value={exam?.examcode || ''} InputProps={{ readOnly: true }} />
      <Button variant="contained" disabled={busy || !year || !exam?.examcode} onClick={load}>Load admit card</Button>
    </Stack>
    {ticket && <AdmitCard4bPrint tickets={[ticket]} />}
  </Stack></MenuPageShell>;
}
