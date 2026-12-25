// The month calendar of My classes (Faculty dashboard 3). Every class is a coloured entry: click it to take attendance, or
// click a day to see its classes at the side.
import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { Box, Button, ButtonBase, IconButton, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { Add, ChevronLeft, ChevronRight, EventAvailableOutlined } from '@mui/icons-material';
import { Heading, fmt, plural, surface } from './Crm2CampusVisitScreens';
import { TONE, dayKey, dayLabel, monthDays, moveMonth, time12 } from './facultyDashboardModel';

const INDIGO = '#4f46e5', LINE = '#e6eaf2', DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], WORD = { taken: 'attendance taken', today: 'today', overdue: 'attendance missed', upcoming: 'upcoming' };
const short = v => time12(v).replace(':00', '').replace(' ', '').toLowerCase();

const Entry = ({ c, onOpen }) => { const color = TONE[c.state]; return <ButtonBase onClick={() => onOpen(c)} aria-label={`${time12(c.start)} ${c.course}, ${WORD[c.state]}`} sx={{ position: 'relative', zIndex: 1, width: '100%', justifyContent: 'flex-start', gap: 0.6, px: 0.75, py: 0.35, borderRadius: '8px', textAlign: 'left', bgcolor: alpha(color, 0.1), color, borderLeft: `3px solid ${color}`, fontFamily: 'inherit', transition: 'background-color .15s', '&:hover, &:focus-visible': { bgcolor: alpha(color, 0.22) } }}><Box component="span" sx={{ fontSize: 11.5, fontWeight: 800, whiteSpace: 'nowrap' }}>{short(c.start)}</Box><Box component="span" sx={{ fontSize: 12, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.course}</Box></ButtonBase>; };
const Day = memo(function Day({ date, items, inside, today, on, onPick, onOpen }) {
  const missed = items.some(c => c.state === 'overdue');
  return <Box sx={{ position: 'relative', minHeight: { xs: 58, md: 112 }, p: { xs: 0.5, md: 0.9 }, borderRight: `1px solid ${LINE}`, borderBottom: `1px solid ${LINE}`, bgcolor: on ? alpha(INDIGO, 0.06) : inside ? '#fff' : '#fafbfd', boxShadow: on ? `inset 0 0 0 2px ${INDIGO}` : 'none', '&:hover': on ? {} : { bgcolor: '#f6f7ff' } }}>
    <ButtonBase onClick={() => onPick(date)} aria-pressed={on} aria-label={`${dayLabel(date)}: ${plural(items.length, 'class', 'classes')}`} sx={{ position: 'absolute', inset: 0 }} />
    <Box sx={{ width: 27, height: 27, display: 'grid', placeItems: 'center', borderRadius: '50%', fontSize: 13, fontWeight: today || items.length ? 800 : 500, color: today ? '#fff' : inside ? (missed ? TONE.overdue : '#0f172a') : '#a3aec2', bgcolor: today ? INDIGO : 'transparent', mx: { xs: 'auto', md: 0 }, pointerEvents: 'none', position: 'relative' }}>{Number(date.slice(8))}</Box>
    <Stack spacing={0.5} sx={{ mt: 0.5, display: { xs: 'none', md: 'flex' } }}>{items.slice(0, items.length > 3 ? 2 : 3).map(c => <Entry key={c._id} c={c} onOpen={onOpen} />)}{items.length > 3 && <Typography sx={{ fontSize: 11.5, fontWeight: 700, color: '#64748b', pl: 0.75 }}>{items.length - 2} more</Typography>}</Stack>
    <Stack direction="row" justifyContent="center" gap={0.4} sx={{ mt: 0.5, display: { xs: 'flex', md: 'none' } }}>{items.slice(0, 4).map(c => <Box key={c._id} sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: TONE[c.state] }} />)}</Stack></Box>;
});
// rows are already filtered and sorted. go: { date, n } moves the calendar to a day. card draws one class at the side.
export default memo(function ClassCalendar({ rows, legend, go, card, onOpen, onAdd }) {
  const today = dayKey(new Date()), [picked, setPicked] = useState(go?.date || today), [month, setMonth] = useState((go?.date || today).slice(0, 7));
  useEffect(() => { if (go?.date) { setPicked(go.date); setMonth(go.date.slice(0, 7)); } }, [go]);
  const by = useMemo(() => { const m = new Map(); [...rows].sort((a, b) => a.start.localeCompare(b.start)).forEach(c => m.set(c.date, [...(m.get(c.date) || []), c])); return m; }, [rows]), days = useMemo(() => monthDays(month), [month]), none = useMemo(() => [], []);
  const pick = useCallback(date => { setPicked(date); setMonth(date.slice(0, 7)); }, []), items = by.get(picked) || none, dates = useMemo(() => [...by.keys()].sort(), [by]), before = dates.filter(d => d < picked).pop(), after = dates.find(d => d > picked);
  const count = dates.filter(d => d.startsWith(month)).reduce((n, d) => n + by.get(d).length, 0), step = n => setMonth(m => moveMonth(m, n)), arrow = { border: `1px solid ${LINE}`, borderRadius: '11px', width: 38, height: 38 };
  return <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) 380px' }, gap: 2, alignItems: 'start' }}>
    <Box sx={{ ...surface, overflow: 'hidden' }}>
      <Stack direction="row" alignItems="center" gap={1.25} flexWrap="wrap" sx={{ p: 2 }}><IconButton aria-label="Previous month" onClick={() => step(-1)} sx={arrow}><ChevronLeft /></IconButton><IconButton aria-label="Next month" onClick={() => step(1)} sx={arrow}><ChevronRight /></IconButton><Box><Heading size={20}>{new Date(`${month}-01T00:00:00`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</Heading><Typography variant="body2" color="text.secondary">{plural(count, 'class', 'classes')} this month</Typography></Box><Button size="small" onClick={() => pick(today)} sx={{ borderRadius: '10px', border: `1px solid ${LINE}`, fontWeight: 700 }}>Go to today</Button><Box sx={{ flex: 1 }} />{legend}</Stack>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', borderTop: `1px solid ${LINE}`, bgcolor: '#f8fafc' }}>{DAYS.map(d => <Typography key={d} sx={{ py: 1, textAlign: 'center', fontSize: 12.5, fontWeight: 700, color: '#64748b' }}>{d}</Typography>)}</Box>
      <Box role="group" aria-label="Calendar" sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', borderTop: `1px solid ${LINE}`, mr: '-1px', mb: '-1px' }}>{days.map(d => <Day key={d} date={d} items={by.get(d) || none} inside={d.startsWith(month)} today={d === today} on={d === picked} onPick={pick} onOpen={onOpen} />)}</Box></Box>
    <Box sx={{ ...surface, p: 2, position: { lg: 'sticky' }, top: { lg: 16 } }}><Stack direction="row" alignItems="center" gap={1} sx={{ mb: 1.75 }}><Box sx={{ flex: 1, minWidth: 0 }}><Heading size={17}>{dayLabel(picked)}</Heading><Typography variant="body2" color="text.secondary">{plural(items.length, 'class', 'classes')}</Typography></Box><Button size="small" startIcon={<Add />} aria-label="Add class on this day" onClick={() => onAdd(picked)} sx={{ whiteSpace: 'nowrap', fontWeight: 700 }}>Add</Button></Stack>
      {items.length ? <Stack spacing={1.5} sx={{ maxHeight: { lg: 640 }, overflowY: 'auto', p: 0.25 }}>{items.map(card)}</Stack>
        : <Stack alignItems="center" spacing={1} sx={{ py: 4, textAlign: 'center' }}><Box sx={{ width: 58, height: 58, borderRadius: '20px', display: 'grid', placeItems: 'center', bgcolor: alpha(INDIGO, 0.1), color: INDIGO }}><EventAvailableOutlined /></Box><Typography sx={{ fontWeight: 700 }}>No classes to show on this day</Typography><Typography variant="body2" color="text.secondary">{fmt(rows.length)} in the calendar</Typography></Stack>}
      {(before || after) && <Stack direction="row" justifyContent="space-between" gap={1} sx={{ mt: 1.5, pt: 1.25, borderTop: `1px solid ${LINE}` }}><Button size="small" startIcon={<ChevronLeft />} sx={{ visibility: before ? 'visible' : 'hidden' }} onClick={() => pick(before)}>Earlier class</Button><Button size="small" endIcon={<ChevronRight />} sx={{ visibility: after ? 'visible' : 'hidden' }} onClick={() => pick(after)}>Later class</Button></Stack>}</Box>
  </Box>;
});
