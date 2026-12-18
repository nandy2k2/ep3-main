import React, { useState } from 'react';
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Grid, MenuItem, TextField } from '@mui/material';
import { Save } from '@mui/icons-material';
import api from '../api/ep1';
import global1 from './global1';
export default function InstitutionCoordinatorContentEditor({ kind, program, course, initial, onClose, onSaved }) {
  const assessment = kind === 'assessment';
  const [draft, setDraft] = useState(() => assessment ? {
    assessmentcomponent: '', assessmentgroup: '', grouptype: '', scoretype: 'Internal', marks: '', passmarks: 0, credits: course.credit || 0, status: 'Active',
    ...initial, weightage: initial?.weightage == null ? 100 : Number(initial.weightage) * 100
  } : { unit: '', module: '', syllabus: '', referencebook: '', sourcefilelink: '', sourcefilename: '', coveragepercentage: 0, chaptercontent: '', chaptercontentslno: '', term: '', lhweightage: '', nlhweightage: '', ...initial });
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const change = field => event => setDraft(previous => ({ ...previous, [field]: event.target.value }));
  const save = async event => {
    event.preventDefault(); setBusy(true); setError('');
    try {
      await api.post(`/api/v2/institution-coordinator-dashboard/${kind}`, { ...draft, id: initial?._id, assignmentid: program._id, courseid: course._id, ...(assessment ? { weightage: Number(draft.weightage) / 100 } : {}) }, { headers: { Authorization: `Bearer ${global1.token}` } });
      await onSaved();
    } catch (failure) { setError(failure.response?.data?.message || 'Unable to save entry'); }
    finally { setBusy(false); }
  };
  const field = (name, label, options = {}) => <Grid item xs={12} sm={options.multiline ? 12 : 6} key={name}><TextField fullWidth label={label} value={draft[name] ?? ''} onChange={change(name)} {...options} /></Grid>;
  const select = (name, label, values) => <Grid item xs={12} sm={6} key={name}><TextField fullWidth select label={label} value={draft[name] || ''} onChange={change(name)}>{values.map(value => <MenuItem key={value} value={value}>{value || 'None'}</MenuItem>)}</TextField></Grid>;
  return <Dialog open onClose={busy ? undefined : onClose} fullWidth maxWidth="md"><form onSubmit={save}><DialogTitle component="div" sx={{ fontSize: 20, fontWeight: 700, lineHeight: 1.3 }}>{initial ? 'Edit' : 'Add'} {assessment ? 'assessment component' : 'syllabus'}</DialogTitle><DialogContent><Grid container spacing={2} sx={{ pt: 1, mb: 3 }}>
    {Object.entries({ 'Academic year': program.academicyear, Regulation: program.regulation, Program: program.program, 'Program code': program.programcode, 'Year/Sem': course.semester, Course: course.course, 'Course code': course.coursecode, 'Course type': course.coursetype }).map(([label, value]) => <Grid item xs={12} sm={6} md={3} key={label}><TextField size="small" fullWidth label={label} value={value || ''} InputProps={{ readOnly: true }} /></Grid>)}
  </Grid>{error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}<Grid container spacing={2}>
    {assessment ? <>
      {field('assessmentcomponent', 'Assessment component', { required: true })}{field('assessmentgroup', 'Assessment group')}
      {select('grouptype', 'Group type', ['', 'Best', 'Average'])}{select('scoretype', 'Score type', ['Internal', 'External'])}
      {field('marks', 'Maximum marks', { type: 'number', required: true, inputProps: { min: 0, step: 'any' } })}
      {field('passmarks', 'Pass marks', { type: 'number', required: true, inputProps: { min: 0, max: Number(draft.marks) || 0, step: 'any' } })}
      {field('weightage', 'Weightage (%)', { type: 'number', required: true, inputProps: { min: 0, max: 100, step: 'any' } })}
      {field('credits', 'Component credits', { type: 'number', required: true, inputProps: { min: 0, step: 'any' } })}
      {select('status', 'Status', ['Active', 'Inactive'])}
    </> : <>
      {field('unit', 'Unit')}{field('module', 'Module', { required: true })}
      {field('syllabus', 'Syllabus content', { multiline: true, minRows: 6, required: !draft.chaptercontent })}
      {field('referencebook', 'Reference book')}{field('coveragepercentage', 'Coverage (%)', { type: 'number', inputProps: { min: 0, max: 100, step: 'any' } })}
      {field('sourcefilelink', 'Document link', { type: 'url' })}{field('sourcefilename', 'Document name')}
      {field('term', 'Term', { type: 'number', inputProps: { min: 1, max: 3 } })}{field('chaptercontentslno', 'Chapter content serial number')}
      {field('lhweightage', 'LH weightage', { type: 'number', inputProps: { min: 0, step: 'any' } })}{field('nlhweightage', 'NLH weightage', { type: 'number', inputProps: { min: 0, step: 'any' } })}
      {field('chaptercontent', 'Chapter content', { multiline: true, minRows: 3 })}
    </>}
  </Grid></DialogContent><DialogActions><Button disabled={busy} onClick={onClose}>Cancel</Button><Button type="submit" variant="contained" startIcon={<Save />} disabled={busy}>{busy ? 'Saving…' : 'Save'}</Button></DialogActions></form></Dialog>;
}
