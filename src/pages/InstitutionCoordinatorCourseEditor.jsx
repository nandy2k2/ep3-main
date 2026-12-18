import React, { useState } from 'react';
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Grid, MenuItem, TextField, Typography } from '@mui/material';
import { Save } from '@mui/icons-material';
import api from '../api/ep1';
import global1 from './global1';
export default function InstitutionCoordinatorCourseEditor({ program, semester, onClose, onSaved }) {
  const [draft, setDraft] = useState({ course: '', coursecode: '', coursemastercode: '', subject: '', type: 'Major', coursetype: 'Theory', deliverytype: 'Compulsory', credit: '' });
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const change = field => event => setDraft(previous => ({ ...previous, [field]: event.target.value }));
  const save = async event => {
    event.preventDefault(); setBusy(true); setError('');
    try {
      await api.post('/api/v2/institution-coordinator-dashboard/courses', { ...draft, assignmentid: program._id, semester }, { headers: { Authorization: `Bearer ${global1.token}` } });
      await onSaved();
    } catch (failure) { setError(failure.response?.data?.message || 'Unable to save course'); }
    finally { setBusy(false); }
  };
  return <Dialog open onClose={busy ? undefined : onClose} fullWidth maxWidth="sm"><form onSubmit={save}><DialogTitle>Add course</DialogTitle><DialogContent><Typography color="text.secondary" variant="body2" sx={{ mb: 2 }}>{program.program} · {program.academicyear} · {program.regulation} · Year/Sem {semester}</Typography>{error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}<Grid container spacing={2}>
    {[['course', 'Course name'], ['coursecode', 'Course code'], ['coursemastercode', 'Master course code'], ['subject', 'Subject']].map(([field, label]) => <Grid item xs={12} sm={6} key={field}><TextField fullWidth required={field !== 'coursemastercode'} label={label} value={draft[field]} onChange={change(field)} /></Grid>)}
    {[['type', 'Type', ['Major', 'Minor', 'IDC', 'MDC', 'AEC', 'SEC', 'VAC']], ['coursetype', 'Course type', ['Theory', 'Practical']], ['deliverytype', 'Delivery type', ['Compulsory', 'Elective']]].map(([field, label, values]) => <Grid item xs={12} sm={6} key={field}><TextField fullWidth select label={label} value={draft[field]} onChange={change(field)}>{values.map(value => <MenuItem key={value} value={value}>{value}</MenuItem>)}</TextField></Grid>)}
    <Grid item xs={12} sm={6}><TextField fullWidth required type="number" label="Credits" value={draft.credit} inputProps={{ min: 0, step: 'any' }} onChange={change('credit')} /></Grid>
  </Grid></DialogContent><DialogActions><Button disabled={busy} onClick={onClose}>Cancel</Button><Button type="submit" variant="contained" disabled={busy} startIcon={<Save />}>{busy ? 'Saving…' : 'Save course'}</Button></DialogActions></form></Dialog>;
}
