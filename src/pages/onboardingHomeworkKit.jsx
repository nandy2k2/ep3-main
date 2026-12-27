// Shared by the homework, question paper and question bank pages (menu Onboarding) and the student's My homework page.
import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Autocomplete, Box, Button, Chip, CircularProgress, Stack, TextField, Typography } from '@mui/material';
import { AttachFileOutlined, DownloadOutlined, InsertDriveFileOutlined } from '@mui/icons-material';
import ep1 from '../api/ep1';
import global1 from './global1';
import { Popup, primary } from './Crm2CampusVisitScreens';
import { problem } from './OnboardingKit';
import { ROOT, ScopeFields, ready, same, scopeOf, semKey, showDay, uniq, useRead } from './onboardingDeskKit';

export const STUDENT_ROOT = '/api/v2/student-homework', EXAMS = ['Internal exam', 'University exam'], MARKS = [1, 2, 3, 4, 5, 7, 10, 15].map(n => `${n} mark${n === 1 ? '' : 's'}`);
export const TONE = { Submitted: '#047857', Late: '#b45309', Pending: '#2563eb', Overdue: '#dc2626', Checked: '#7c3aed', 'Submit again': '#c2410c' }, MB = 1024 * 1024;
export const sizeOf = n => (n >= MB ? `${(n / MB).toFixed(1)} MB` : `${Math.max(1, Math.round((n || 0) / 1024))} KB`), extOf = n => (String(n).match(/\.([a-z0-9]+)$/i)?.[1] || '').toUpperCase(), ACCEPT = '.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.jpg,.jpeg,.png,.txt,.zip,.mp4';
export const fileError = (f, limit = 40) => (!ACCEPT.split(',').includes(`.${extOf(f.name).toLowerCase()}`) ? 'This file type cannot be uploaded' : f.size > limit * MB ? `Larger than ${limit} MB` : !f.size ? 'The file is empty' : '');
export const moment = v => (v ? `${showDay(new Date(new Date(v).getTime() + 330 * 60000).toISOString().slice(0, 10))}, ${new Date(v).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' })}` : '');
export async function fetchFile(path, root = ROOT) {
  try { return (await ep1.get(`${root}${path}`, { headers: { Authorization: `Bearer ${global1.token}` }, responseType: 'blob' })).data; } catch (e) { let text = ''; try { text = JSON.parse(await e.response.data.text()).message; } catch { /* not a message from our server */ } throw text ? Error(text) : e; }
}
const saveAs = (url, name) => { const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); };
export async function downloadFile(path, name, root) { const url = URL.createObjectURL(await fetchFile(path, root)); saveAs(url, name); setTimeout(() => URL.revokeObjectURL(url), 4000); }
// Shows a PDF or picture inside the page; other files can only be downloaded. file: { path, filename, mime, root }
export function FileView({ file, color = '#2563eb', onClose }) {
  const [url, setUrl] = useState(''), [error, setError] = useState(''), kind = /^image\//.test(file.mime) ? 'image' : /pdf/.test(file.mime) ? 'pdf' : /^video\//.test(file.mime) ? 'video' : '';
  useEffect(() => { let on = true, made = ''; fetchFile(file.path, file.root).then(d => { if (!on) return; made = URL.createObjectURL(new Blob([d], { type: file.mime })); setUrl(made); }).catch(e => on && setError(problem(e).message)); return () => { on = false; if (made) URL.revokeObjectURL(made); }; }, [file.path, file.root, file.mime]);
  return <Popup title={file.filename} note={file.note} icon={InsertDriveFileOutlined} color={color} maxWidth="lg" onClose={onClose} actions={<><Button onClick={onClose}>Close</Button><Button variant="contained" disabled={!url} startIcon={<DownloadOutlined />} onClick={() => saveAs(url, file.filename)} sx={primary(color)}>Download</Button></>}>{error ? <Alert severity="error" sx={{ borderRadius: '14px' }}>{error}</Alert> : !url ? <Box sx={{ textAlign: 'center', py: 8 }}><CircularProgress /></Box> : kind === 'image' ? <Box component="img" src={url} alt={file.filename} sx={{ display: 'block', maxWidth: '100%', mx: 'auto', borderRadius: '14px' }} /> : kind === 'pdf' ? <Box component="iframe" title={file.filename} src={url} sx={{ width: '100%', height: '66vh', border: '1px solid #e6eaf2', borderRadius: '14px' }} /> : kind === 'video' ? <Box component="video" controls src={url} sx={{ width: '100%', borderRadius: '14px' }} /> : <Typography sx={{ py: 5, textAlign: 'center' }}>This kind of file opens in its own program. Click Download.</Typography>}</Popup>;
}
export const FileChips = memo(function FileChips({ files, onOpen, onRemove, disabled }) { return <Stack direction="row" gap={0.75} flexWrap="wrap">{files.map(f => <Chip key={f._id} size="small" icon={<AttachFileOutlined />} label={f.filename} onClick={e => { e.stopPropagation(); onOpen(f); }} onDelete={onRemove && !disabled ? () => onRemove(f) : undefined} sx={{ maxWidth: 240, fontWeight: 600 }} />)}</Stack>; });
// A long text box that keeps what is typed to itself. live always has the latest text; onCommit gets it after a short pause.
export function LongText({ value, live, onCommit, ...props }) {
  const [text, setText] = useState(value), timer = useRef(null), last = useRef(value); useEffect(() => { if (value !== last.current) { last.current = value; setText(value); } }, [value]); useEffect(() => () => clearTimeout(timer.current), []);
  const give = v => { clearTimeout(timer.current); if (v !== value) onCommit?.(v); };
  return <TextField size="small" multiline fullWidth InputLabelProps={{ shrink: true }} {...props} value={text} onClick={e => e.stopPropagation()} onChange={e => { const v = e.target.value; last.current = v; if (live) live.current = v; setText(v); clearTimeout(timer.current); timer.current = setTimeout(() => give(v), 350); }} onBlur={() => give(last.current)} />;
}
// One multi-line cell of a grid. The grid is drawn again only when the user leaves the cell.
export function TaskCell({ value, onEdit, onLeave, error, label, placeholder, max, minWidth = 280 }) {
  const [text, setText] = useState(value), last = useRef(value); useEffect(() => { if (value !== last.current) { last.current = value; setText(value); } }, [value]);
  return <TextField size="small" multiline maxRows={6} value={text} placeholder={placeholder} error={!!error} helperText={error || undefined} onClick={e => e.stopPropagation()} onKeyDown={e => e.stopPropagation()} onChange={e => { last.current = e.target.value; setText(e.target.value); onEdit(e.target.value); }} onBlur={onLeave} inputProps={{ 'aria-label': label, maxLength: max }} sx={{ width: '100%', minWidth, '& .MuiInputBase-root': { bgcolor: '#fff' }, '& .MuiFormHelperText-root': { whiteSpace: 'normal', mx: 0.5 } }} />;
}
export const Fixed = ({ label, value, placeholder = 'Automatic' }) => <TextField size="small" label={label} value={value || ''} placeholder={placeholder} InputLabelProps={{ shrink: true }} InputProps={{ readOnly: true }} sx={{ '& .MuiInputBase-root': { bgcolor: '#f1f5f9' } }} />;
export const CourseBox = ({ label = 'Course *', list, value, onChange, error, helper, empty, placeholder = 'Select', ...p }) => <Autocomplete size="small" options={list} value={value} onChange={(_, x) => onChange(x)} getOptionLabel={c => c.course} isOptionEqualToValue={(a, b) => same(a.coursecode, b.coursecode)} noOptionsText={empty} renderOption={(q, c) => <li {...q} key={c.coursecode}>{c.course} ({c.coursecode})</li>} {...p} renderInput={q => <TextField {...q} label={label} placeholder={placeholder} InputLabelProps={{ ...q.InputLabelProps, shrink: true }} error={!!error} helperText={error || helper || undefined} />} />;
// Courses of the chosen class with a clear reason when there are none. path: the server list for this page.
export function useClass(path, scope, rev) {
  const lists = useRead(ready(scope) ? path : '', scopeOf(scope), rev), d = lists.data, code = scope.program?.programcode, none = `${code} has no courses in semester ${scope.semester}. ${d?.elsewhere?.length ? `It has courses in semester ${d.elsewhere.join(', ')}.` : 'Add them in Regulation Course Map.'}`;
  return { lists, courses: d?.courses || [], none, hint: !ready(scope) ? 'Choose the academic year, program and semester first' : d && !d.courses.length ? none : d?.from ? `No courses are set for ${scope.academicyear}, so these are from ${d.from}` : '' };
}
export function ClassCourse({ options, scope, onScope, course, onCourse, cls, errors, disabled }) {
  const terms = useMemo(() => uniq([...options.semesters, ...options.years.map(y => y.semester)].filter(Boolean), semKey).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })), [options]);
  return <><ScopeFields rows={options.years} semesters={terms} yearHint="Add the academic year in Program master or the regulation course map" value={scope} disabled={disabled} errors={errors} onChange={onScope} /><CourseBox list={cls.courses} value={course} onChange={onCourse} loading={cls.lists.loading} disabled={disabled || !ready(scope)} error={errors.course} helper={disabled ? '' : cls.hint} empty={cls.none} /><Fixed label="Course code" value={course?.coursecode} /></>;
}
