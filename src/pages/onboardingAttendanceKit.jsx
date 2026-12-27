// Shared by Admin attendance and Admin attendance report (menu Onboarding).
import React, { useMemo, useState } from 'react';
import { Box, Button, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { EditOutlined, HowToRegOutlined } from '@mui/icons-material';
import { Failed, Loading, Pill, Popup, SearchBox, Tiles, fmt } from './Crm2CampusVisitScreens';
import { Grid, has } from './payrollKit';
import { Export, showDay, useRead } from './onboardingDeskKit';

export const CYAN = '#0e7490', GREEN = '#059669', RED = '#dc2626', GREY = '#64748b', AMBER = '#b45309', BLUE = '#2563eb', VIOLET = '#7c3aed';
export const TYPE_COLOR = { Theory: BLUE, Practical: '#0f766e', 'Experiential Learning': VIOLET, Tutorial: CYAN, 'Non lecture': GREY, 'Modular Assessment': AMBER, Synopsis: '#be185d', Dissertation: '#4338ca' };
export const percentOf = (present, total) => (total ? Math.round(present / total * 1000) / 10 : 0), shade = (p, limit = 75) => (p >= limit ? GREEN : p >= limit - 15 ? AMBER : RED);
export const plain = (key, label, more) => ({ key, label, ...more }), dayCol = { key: 'date', label: 'Date', render: r => showDay(r.date), text: r => showDay(r.date) };
// Numbers in the grid are counts, not money.
export const count = (key, label) => ({ key, label, num: true, render: r => fmt(r[key]), text: r => fmt(r[key]) }), percent = limit => ({ key: 'percent', label: 'Attendance %', num: true, render: r => <b style={{ color: shade(r.percent, limit) }}>{r.percent}%</b>, text: r => `${r.percent}%` });
export const SESSION = [dayCol, plain('timeslot', 'Time slot'), plain('type', 'Type', { render: r => <Pill color={TYPE_COLOR[r.type] || GREY} label={r.type} /> }), plain('academicyear', 'Academic year'), plain('program', 'Program', { wide: 170 }), plain('programcode', 'Program code'), plain('semester', 'Semester'), plain('section', 'Section'), plain('batch', 'Batch'), plain('course', 'Course', { wide: 180 }), plain('coursecode', 'Course code'), plain('chapter', 'Chapter', { wide: 180 }), plain('faculty', 'Faculty', { wide: 140 }), count('total', 'Students'), count('present', 'Present'), count('absent', 'Absent'), percent(), plain('work', 'Work', { wide: 200 }), plain('username', 'Saved by')];
export const Meter = ({ value, color, height = 8 }) => <Box role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} aria-label="Attendance" sx={{ height, borderRadius: 9, bgcolor: '#e8edf5', overflow: 'hidden' }}><Box sx={{ width: `${Math.min(100, value)}%`, height: '100%', borderRadius: 9, bgcolor: color }} /></Box>;
const STUDENTS = [plain('name', 'Student', { wide: 180 }), plain('regno', 'Reg no'), plain('rollno', 'Roll no'), { key: 'state', label: 'Attendance', render: r => <Pill color={r.present ? GREEN : RED} label={r.state} /> }], idOf = r => r.id;
export function SessionDetail({ id, options, onClose, onEdit }) {
  const { data: d, error } = useRead(`/attendance/one/${id}`), [show, setShow] = useState(''), [q, setQ] = useState(''), rows = useMemo(() => (d?.students || []).map(s => ({ ...s, state: s.present ? 'Present' : 'Absent' })).filter(s => (!show || s.state === show) && has(q, s.name, s.regno, s.rollno)), [d, show, q]);
  const facts = d ? [['Program', `${d.program} (${d.programcode})`], ['Class', `${d.academicyear}, semester ${d.semester}${d.section ? `, section ${d.section}` : ''}${d.batch ? `, ${d.batch}` : ''}`], ['Course', `${d.course} (${d.coursecode})`], ['Chapter', d.chapter], ['Faculty', d.faculty], ['Work', d.work], ['Saved by', d.username]].filter(f => f[1]) : [];
  return <Popup title={d ? d.course : 'Attendance'} note={d && `${showDay(d.date)}, ${d.timeslot}, ${d.type}`} icon={HowToRegOutlined} color={CYAN} maxWidth="md" onClose={onClose} actions={<>{onEdit && d && <Button startIcon={<EditOutlined />} onClick={() => onEdit(d)}>Edit</Button>}<Button onClick={onClose}>Close</Button></>}>{error ? <Failed error={error} /> : !d ? <Loading /> : <Stack spacing={2}>
    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: 1.5 }}>{facts.map(([l, v]) => <Box key={l} sx={{ p: 1.5, borderRadius: '14px', bgcolor: alpha(CYAN, 0.05) }}><Typography variant="caption" color="text.secondary">{l}</Typography><Typography sx={{ fontWeight: 650, overflowWrap: 'anywhere', whiteSpace: 'pre-wrap' }}>{v}</Typography></Box>)}</Box>
    <Tiles value={show} onChange={x => setShow(s => (s === x ? '' : x))} items={[['', `Students, ${percentOf(d.present, d.total)}% present`, d.total, CYAN], ['Present', 'Present', d.present, GREEN], ['Absent', 'Absent', d.absent, RED]]} />
    <Stack direction="row" alignItems="center" gap={1}><SearchBox label="Search student" onSearch={setQ} /><Box sx={{ flex: 1 }} /><Export name="attendance_class" title={`Attendance: ${d.course}, ${showDay(d.date)}, ${d.timeslot}`} columns={STUDENTS} rows={rows} options={options} /></Stack><Grid rows={rows} columns={STUDENTS} idOf={idOf} size={50} /></Stack>}</Popup>;
}
