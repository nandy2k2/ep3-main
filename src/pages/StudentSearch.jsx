// Student search of Academic coordinator dashboard 2: find a student by name, email, phone or reg no, then open the profile.
import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Box, Button, ButtonBase, CircularProgress, IconButton, InputAdornment, Stack, TextField, Typography } from '@mui/material';
import { ArrowBack, ChevronRight, Close, DownloadOutlined, EmailOutlined, PersonSearchOutlined, PhoneOutlined, Search } from '@mui/icons-material';
import { Empty, Heading, Loading, Pill, exportExcel, fmt, plural, surface } from './Crm2CampusVisitScreens';
import { HeroButton, problem } from './OnboardingKit';
import { ROOT, semesterName } from './academicCoordinatorModel';
import { SetupShell } from './AcademicSetup';
import ep1 from '../api/ep1';
import global1 from './global1';
import StudentProfile, { Photo, StatePill } from './StudentProfile';

const HERO = 'linear-gradient(120deg, #312e81, #4f46e5 50%, #0891b2)', INDIGO = '#4f46e5', MUTED = '#64748b', NONE = { q: '', rows: null, total: 0, error: '', loading: false };
// Typing stays inside this box; the list below hears of it only after a short pause.
const SearchField = memo(function SearchFieldBox({ start, loading, onSearch }) {
  const [text, setText] = useState(start), first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return undefined; } const t = setTimeout(() => onSearch(text.trim()), 350); return () => clearTimeout(t); }, [text, onSearch]);
  return <TextField fullWidth autoFocus value={text} onChange={e => setText(e.target.value.slice(0, 80))} placeholder="Name, email, phone or reg no" inputProps={{ 'aria-label': 'Search student' }} helperText={text.trim().length === 1 ? 'Type at least 2 letters or numbers' : ' '} InputProps={{ sx: { borderRadius: '16px', fontSize: 18, bgcolor: '#fff', '& input': { py: 1.9 } }, startAdornment: <InputAdornment position="start"><Search sx={{ color: INDIGO }} /></InputAdornment>, endAdornment: <InputAdornment position="end">{loading ? <CircularProgress size={22} /> : text ? <IconButton aria-label="Clear search" onClick={() => setText('')}><Close /></IconButton> : null}</InputAdornment> }} />;
});
const StudentCard = memo(function StudentCard({ s, onOpen }) {
  const line = (I, v) => v && <Stack direction="row" gap={0.75} alignItems="center" sx={{ color: MUTED }}><I sx={{ fontSize: 16 }} /><Typography noWrap sx={{ fontSize: 13.5 }}>{v}</Typography></Stack>;
  return <ButtonBase onClick={() => onOpen(s._id)} aria-label={`Open ${s.name}${s.regno ? `, reg no ${s.regno}` : ''}`} sx={{ ...surface, display: 'flex', alignItems: 'center', justifyContent: 'flex-start', gap: 2, p: 2, textAlign: 'left', fontFamily: 'inherit', transition: 'transform .15s, box-shadow .15s', '&:hover': { transform: 'translateY(-2px)', boxShadow: '0 16px 34px rgba(79,70,229,.18)' } }}><Photo s={s} size={76} />
    <Box sx={{ flex: 1, minWidth: 0 }}><Heading size={16.5}>{s.name}</Heading><Typography noWrap sx={{ fontSize: 13.5, color: '#334155', fontWeight: 600 }}>{[s.programcode || s.program, s.semester && semesterName(s.semester), s.academicyear].filter(Boolean).join(' · ') || 'No program'}</Typography>{line(EmailOutlined, s.email)}{line(PhoneOutlined, s.phone)}<Stack direction="row" gap={0.75} flexWrap="wrap" sx={{ mt: 0.75 }}>{s.regno && <Pill color={INDIGO} label={s.regno} />}{s.state !== 'Active' && <StatePill state={s.state} />}</Stack></Box><ChevronRight sx={{ color: MUTED }} /></ButtonBase>;
});
export default function StudentSearch({ id, part, go, onClose }) {
  const [found, setFound] = useState(NONE), last = useRef(null);
  const search = useCallback(async q => {
    last.current?.abort(); if (q.length < 2) { setFound({ ...NONE, q }); return; } const c = new AbortController(); last.current = c; setFound(o => ({ ...o, q, error: '', loading: true }));
    try { const { data } = await ep1.post(`${ROOT}/students/search`, { q }, { headers: { Authorization: `Bearer ${global1.token}` }, signal: c.signal }); if (!c.signal.aborted) setFound({ q, rows: data.rows, total: data.total, error: '', loading: false }); } catch (e) { if (!c.signal.aborted) setFound({ ...NONE, q, error: problem(e).message }); }
  }, []);
  useEffect(() => () => last.current?.abort(), []);
  const open = useCallback(s => go({ student: s, part: '' }), [go]), setPart = useCallback(p => go({ part: p }), [go]), back = useCallback(() => go({ student: '', part: '' }), [go]), { rows, total, q, error, loading } = found;
  const excel = () => exportExcel('students_found', rows.map(s => ({ Name: s.name, 'Reg no': s.regno, 'Roll no': s.rollno, Email: s.email, Phone: s.phone, Program: s.program, 'Program code': s.programcode, Semester: s.semester, Section: s.section, 'Academic year': s.academicyear, Status: s.state })));
  return <SetupShell title={id ? 'Student profile' : 'Student search'} note={id ? 'Details, leads, applications, marks, activities and mentoring in one place.' : 'Find any student by name, email, phone or reg no.'} icon={PersonSearchOutlined} hero={HERO} onClose={onClose} actions={id && <HeroButton startIcon={<ArrowBack />} onClick={back}>Back to search</HeroButton>}>
    {id ? <StudentProfile key={id} id={id} part={part} onPart={setPart} onBack={back} /> : <>
      <Box sx={{ ...surface, p: { xs: 2, md: 3 }, pb: '8px !important', background: 'linear-gradient(120deg, #eef2ff, #ecfeff)' }}><SearchField start={q} loading={loading} onSearch={search} /></Box>
      {error && <Alert severity="error" sx={{ borderRadius: '14px' }} action={<Button onClick={() => search(q)}>Retry</Button>}>{error}</Alert>}
      {rows ? (rows.length ? <><Stack direction="row" alignItems="center" gap={2} flexWrap="wrap"><Typography role="status" sx={{ fontWeight: 700, flex: 1 }}>{total > rows.length ? `Showing ${fmt(rows.length)} of ${plural(total, 'student')}. Type more to narrow the list.` : `${plural(total, 'student')} found`}</Typography><Button startIcon={<DownloadOutlined />} onClick={excel}>Excel</Button></Stack><Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 340px), 1fr))', gap: 2, opacity: loading ? 0.6 : 1 }}>{rows.map(s => <StudentCard key={s._id} s={s} onOpen={open} />)}</Box></> : !loading && <Empty icon={PersonSearchOutlined} color={INDIGO} title="No student found" text={`Nothing matches "${q}". Check the spelling, or try the reg no or phone.`} />) : loading ? <Loading /> : !error && <Empty icon={PersonSearchOutlined} color={INDIGO} title="Who are you looking for?" text="Matching students appear here as you type. Part of a name, number or email is enough." />}
    </>}
  </SetupShell>;
}
