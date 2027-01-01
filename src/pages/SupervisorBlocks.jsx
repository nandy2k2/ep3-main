// Rooms without a block number on the supervisor sheets: type it here, it is saved in the exam roll of these students.
import React, { useState } from 'react';
import { Alert, Box, Button, CircularProgress, Paper, Stack, TextField, Typography } from '@mui/material';
import { SaveOutlined } from '@mui/icons-material';
import ep1 from '../api/ep1';

export default function SupervisorBlocks({ rooms, colid, academicyear, examcode, onSaved }) {
  const [values, setValues] = useState({}), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const given = rooms.map(r => [r, (values[r.id] || '').trim()]).filter(([, v]) => v), wrong = v => (v || '').trim().length > 100;
  const save = async () => {
    setBusy(true); setError(''); const done = new Map();
    try {
      for (const [room, blockno] of given) {
        const programs = [...new Map(room.rows.map(r => [`${r.program}|${r.programcode}`, { program: r.program, programcode: r.programcode }])).values()];
        const { data } = await ep1.post('/api/v2/conductexam/block-assignment/assign', { colid, academicyear, examcode, programs, ids: room.rows.map(r => r._id), blockno });
        if (data.skipped) throw new Error(`${data.skipped} students of ${room.room} have changed. Click Load sheet and try again.`);
        for (const r of room.rows) done.set(r._id, blockno);
      }
    } catch (e) { setError(e.response?.data?.message || e.message); }
    setBusy(false); if (done.size) onSaved(done);
  };
  return <Paper variant="outlined" sx={{ p: 2, borderRadius: '14px', borderLeft: '4px solid #f59e0b' }}><Stack spacing={1.5}>
    <Box><Typography sx={{ fontWeight: 800 }}>Block number is not given for {rooms.length === 1 ? 'this room' : `${rooms.length} rooms`}</Typography><Typography variant="body2" color="text.secondary">Type it here to print it on the sheet. It is saved in the exam roll for these students. To fill it automatically for every exam, add it to the room in Exam rooms.</Typography></Box>
    {error && <Alert severity="error">{error}</Alert>}
    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: 1.5 }}>{rooms.map(r => <TextField key={r.id} size="small" label={`Block no. of ${r.room}`} value={values[r.id] || ''} disabled={busy} error={wrong(values[r.id])} helperText={wrong(values[r.id]) ? 'Use at most 100 characters' : `${[r.building, `${r.rows.length} ${r.rows.length === 1 ? 'student' : 'students'}`].filter(Boolean).join(', ')}`} onChange={e => setValues(v => ({ ...v, [r.id]: e.target.value }))} />)}</Box>
    <Box><Button variant="contained" startIcon={busy ? <CircularProgress size={16} color="inherit" /> : <SaveOutlined />} disabled={busy || !given.length || given.some(([, v]) => wrong(v))} onClick={save}>Save block numbers</Button></Box>
  </Stack></Paper>;
}
