import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Autocomplete, Avatar, Box, Stack, TextField, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import ep1 from '../api/ep1';
import global1 from './global1';
import { card, colors, errorText, fmtDate, inputSx, Pill, tableSx, theme } from './AyurvedaExamUi';

// Shared pieces for the Pre Exam Ayurveda group (/pre-exam-ayurveda/*). colid comes from the login token on the server.
export const papi = async (page, path, data) => (await ep1({ url: `/api/v2/pre-exam-ayurveda/${page}${path}`, method: data === undefined ? 'get' : 'post', data, headers: { Authorization: 'Bearer ' + global1.token } })).data;
export const types = ['Paper 1', 'Paper 2', 'Paper 3', 'Paper 4', 'Practical'];
export const typeColor = t => (t === 'Practical' ? colors.pink : [colors.blue, colors.violet, colors.cyan, colors.amber][Number(String(t).slice(-1)) - 1] || colors.slate);
export const time12 = t => { const m = /^(\d{2}):(\d{2})$/.exec(t || ''); if (!m) return t || ''; const h = Number(m[1]); return `${((h + 11) % 12) + 1}:${m[2]} ${h < 12 ? 'AM' : 'PM'}`; };
export const initials = name => String(name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
export const validYear = y => { const m = /^(\d{4})-(\d{2})$/.exec(String(y || '')); return !!m && (Number(m[1]) + 1) % 100 === Number(m[2]); };

export function StudentAvatar({ student, size = 40 }) {
  const [broken, setBroken] = useState(false);
  return <Avatar src={!broken && student.photo ? student.photo : undefined} imgProps={{ onError: () => setBroken(true) }} alt={student.name} sx={{ width: size, height: size, fontSize: size * 0.36, fontWeight: 800, bgcolor: alpha(theme.main, 0.14), color: theme.main, borderRadius: size > 60 ? '16px' : '50%' }}>{initials(student.name)}</Avatar>;
}

// Academic year, then a searchable exam list. The choice is kept in the URL (?ay=&exam=) so the page can be refreshed or shared.
export function useExamChoice(page, client = papi) {
  const [params, setParams] = useSearchParams();
  const ay = params.get('ay') || '', examId = params.get('exam') || '';
  const [options, setOptions] = useState(null), [exams, setExams] = useState(null), [error, setError] = useState('');
  useEffect(() => { client(page, '/options').then(setOptions).catch(err => setError(err?.response?.data?.message || err.message)); }, [page, client]);
  useEffect(() => { if (!ay) { setExams(null); return; } client(page, `/exams?academicyear=${encodeURIComponent(ay)}`).then(d => setExams(d.exams)).catch(err => setError(err?.response?.data?.message || err.message)); }, [page, ay, client]);
  const exam = useMemo(() => exams?.find(e => e._id === examId) || null, [exams, examId]);
  const setAy = v => setParams(v ? { ay: v } : {});
  const setExam = e => setParams(e ? { ay, exam: e._id } : { ay });
  return { ay, examId, exam, exams, options, error, setAy, setExam };
}
export function ExamChooser({ choice }) {
  const { ay, exam, exams, options, setAy, setExam } = choice;
  const years = options?.academicyears || [];
  return <Box sx={{ ...card(theme.main, false), p: 2.5, mb: 3 }}>
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '0.7fr 2fr 0.8fr' }, gap: 2 }}>
      <Autocomplete size="small" freeSolo options={years} value={ay || null} onChange={(_, v) => setAy(v || '')} onInputChange={(_, v, reason) => { if (reason === 'input' && validYear(v)) setAy(v); if (reason === 'clear') setAy(''); }}
        renderInput={p => <TextField {...p} size="small" label="Academic year *" placeholder="2025-26" sx={inputSx} helperText={ay ? ' ' : 'Choose the academic year first'} />} />
      <Autocomplete size="small" options={exams || []} value={exam} disabled={!ay} loading={!!ay && !exams} onChange={(_, v) => setExam(v)} getOptionLabel={e => `${e.examname} · ${e.programcode} Sem ${e.semester}`} isOptionEqualToValue={(a, b) => a._id === b._id}
        filterOptions={(list, { inputValue }) => { const q = inputValue.trim().toLowerCase(); if (exam && q === `${exam.examname} · ${exam.programcode} Sem ${exam.semester}`.toLowerCase()) return list; return list.filter(e => !q || `${e.examname} ${e.examcode || ''} ${e.program} ${e.programcode} ${e.semester}`.toLowerCase().includes(q)); }}
        noOptionsText={ay ? 'No exams for this academic year. Create one on Create exam.' : 'Choose the academic year first'}
        renderOption={(p, e) => <li {...p} key={e._id}><Stack direction="row" gap={1.25} alignItems="center" sx={{ width: '100%' }}><Box sx={{ flex: 1, minWidth: 0 }}><Typography sx={{ fontSize: 14, fontWeight: 700 }}>{e.examname}</Typography><Typography variant="caption" color="text.secondary">{e.program} · Semester {e.semester} · {fmtDate(e.startdate)} – {fmtDate(e.enddate)}</Typography></Box><Pill label={e.programcode} color={theme.main} /></Stack></li>}
        renderInput={p => <TextField {...p} size="small" label="Exam *" placeholder="Search exam, program or semester" sx={inputSx} helperText=" " />} />
      <TextField size="small" label="Exam code" value={exam?.examcode || ''} sx={inputSx} InputProps={{ readOnly: true }} helperText="Filled from the exam" />
    </Box>
    {exam && <Stack direction="row" gap={1} flexWrap="wrap"><Pill label={`${exam.program} (${exam.programcode})`} color={colors.blue} /><Pill label={`Semester ${exam.semester}`} color={colors.violet} /><Pill label={`${fmtDate(exam.startdate)} – ${fmtDate(exam.enddate)}`} color={theme.main} />{exam.minattendance !== undefined && <Pill label={`Minimum attendance ${exam.minattendance}%`} color={colors.amber} />}</Stack>}
  </Box>;
}

// Loads one exam's data for a page. A late answer for a previous exam or course is ignored.
export function useExamData(page, exam, path, client = papi) {
  const [state, setState] = useState({ data: null, error: '' }), [tick, setTick] = useState(0);
  const id = exam?._id;
  useEffect(() => { setState({ data: null, error: '' }); }, [id, path]);
  useEffect(() => {
    if (!id || !path) return undefined;
    let live = true;
    client(page, `/exam/${id}/${path}`).then(data => live && setState({ data, error: '' })).catch(err => live && setState(s => ({ ...s, error: errorText(err) })));
    return () => { live = false; };
  }, [page, id, path, tick, client]);
  return { ...state, reload: useCallback(() => setTick(t => t + 1), []) };
}
// Searchable course list; the course code fills itself.
export function CourseChooser({ courses, value, onChange, error, onBlur, disabled, tag, helperText }) {
  return <>
    <Autocomplete size="small" options={courses} value={value} disabled={disabled} onChange={(_, v) => onChange(v)} getOptionLabel={c => c.course} isOptionEqualToValue={(a, b) => a.coursecode === b.coursecode}
      filterOptions={(list, { inputValue }) => { const q = inputValue.trim().toLowerCase(); return !q || q === value?.course.toLowerCase() ? list : list.filter(c => `${c.course} ${c.coursecode}`.toLowerCase().includes(q)); }}
      renderOption={(p, c) => <li {...p} key={c.coursecode}><Stack direction="row" gap={1} alignItems="center" sx={{ width: '100%' }}><Typography sx={{ flex: 1, fontSize: 14, fontWeight: 600 }}>{c.course}</Typography>{tag?.(c)}<Pill label={c.coursecode} color={colors.blue} /></Stack></li>}
      renderInput={p => <TextField {...p} size="small" label="Course *" placeholder="Search course name or code" sx={inputSx} onBlur={onBlur} error={!!error} helperText={error || helperText || ' '} />} />
    <TextField size="small" label="Course code" value={value?.coursecode || ''} disabled={disabled} sx={inputSx} InputProps={{ readOnly: true }} helperText="Filled from the course" />
  </>;
}
// The app's global table styles need !important to override; tableSx handles text, these keys handle spacing and lines.
export const gridSx = { ...card(theme.main, false), '&:before': { display: 'none' }, overflow: 'auto', maxHeight: '66vh', ...tableSx, '& table': { width: '100%', borderCollapse: 'separate', borderSpacing: 0 }, '& table th, & table td': { padding: '9px 14px !important', border: '0 !important', borderBottom: '1px solid #eef2f7 !important', backgroundColor: 'background.paper' }, '& table th': { position: 'sticky', top: 0, zIndex: 1, bgcolor: '#f8fafc', whiteSpace: 'nowrap' } };
export const fileBlob = async (page, id) => (await ep1({ url: `/api/v2/pre-exam-ayurveda/${page}/file/${id}`, method: 'get', responseType: 'blob', headers: { Authorization: 'Bearer ' + global1.token } })).data;
export const readDataUrl = blob => new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(r.result); r.onerror = () => reject(new Error('The file could not be read')); r.readAsDataURL(blob); });
export async function downloadFile(page, id, name) {
  const url = URL.createObjectURL(await fileBlob(page, id)), a = document.createElement('a');
  a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 10000);
}
