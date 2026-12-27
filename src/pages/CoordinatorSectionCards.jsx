// Student search, Student promotion, Teaching scheme, Assessment schemes and Online examination on the first screen of Academic
// coordinator dashboard 2: one card each, with its figures. A card opens its section.
import React, { memo, useCallback, useId, useMemo, useState } from 'react';
import { Avatar, Box, Button, ButtonBase, Skeleton, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { ArrowForward, ComputerOutlined, EventNoteOutlined, FactCheckOutlined, PersonSearchOutlined, TrendingUpRounded } from '@mui/icons-material';
import { Heading, Pill, fmt, plural, surface, useLoad } from './Crm2CampusVisitScreens';
import { ROOT, semesterName, showDate, showTime } from './academicCoordinatorModel';
import { progressOf, treeOf } from './assessmentSchemesModel';

const BLUE = '#2563eb', TEAL = '#0f766e', INDIGO = '#4f46e5', GREEN = '#059669', AMBER = '#b45309', RED = '#dc2626', MUTED = '#64748b';
const share = (n, of) => (of ? Math.round((n / of) * 100) : 0);

export function SectionCard({ label, title, note, icon: I, color, loading, view, action, onOpen }) {
  const id = useId();
  return <ButtonBase onClick={onOpen} aria-label={label || title} aria-describedby={id} sx={{ ...surface, display: 'flex', flexDirection: 'column', alignItems: 'stretch', justifyContent: 'flex-start', width: '100%', height: '100%', textAlign: 'left', p: 2.25, fontFamily: 'inherit', borderTop: `4px solid ${color}`, position: 'relative', overflow: 'hidden', transition: 'transform .16s, box-shadow .16s', '&::after': { content: '""', position: 'absolute', right: -40, top: -40, width: 130, height: 130, borderRadius: '50%', bgcolor: alpha(color, 0.07) }, '&:hover': { transform: 'translateY(-3px)', boxShadow: '0 16px 34px rgba(30,41,99,.14)' }, '&:focus-visible': { outline: `3px solid ${alpha(color, 0.45)}` } }}>
    <Stack direction="row" gap={1.5} alignItems="center"><Avatar variant="rounded" sx={{ width: 46, height: 46, borderRadius: '15px', color: '#fff', background: `linear-gradient(135deg, ${color}, ${alpha(color, 0.7)})`, boxShadow: `0 8px 18px ${alpha(color, 0.3)}` }}><I /></Avatar><Box sx={{ flex: 1, minWidth: 0 }}><Heading size={17}>{title}</Heading><Typography variant="body2" color="text.secondary">{note}</Typography></Box></Stack>
    <Box id={id} sx={{ flex: 1, width: '100%', mt: 2 }}>{loading ? <Box aria-hidden><Skeleton width="45%" height={44} /><Skeleton height={12} /><Skeleton variant="rounded" height={58} sx={{ mt: 1.5, borderRadius: '12px' }} /></Box> : view ? <>
      <Stack direction="row" alignItems="baseline" gap={1}><Typography component="div" sx={{ fontSize: '30px !important', fontWeight: 800, lineHeight: 1.1, color }}>{fmt(view.figure)}</Typography><Typography sx={{ fontWeight: 600, fontSize: 14, color: '#334155' }}>{view.unit}</Typography></Stack>
      {view.meter && <Box sx={{ mt: 1.25 }}><Box sx={{ height: 7, borderRadius: 4, bgcolor: alpha(color, 0.14) }}><Box sx={{ height: 7, borderRadius: 4, bgcolor: color, width: `${view.meter[0]}%` }} /></Box><Typography sx={{ fontSize: 12.5, color: MUTED, mt: 0.5 }}>{view.meter[1]}</Typography></Box>}
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1, mt: 1.5 }}>{view.stats.map(([l, n, c]) => <Box key={l} sx={{ p: 1, borderRadius: '12px', bgcolor: alpha(c, 0.07) }}><Typography component="div" sx={{ fontSize: '18px !important', fontWeight: 800, color: c, lineHeight: 1.2 }}>{fmt(n)}</Typography><Typography sx={{ fontSize: 12, color: '#475569', lineHeight: 1.3 }}>{l}</Typography></Box>)}</Box>
      {view.chips.length > 0 && <Stack direction="row" gap={0.75} flexWrap="wrap" sx={{ mt: 1.5 }}>{view.chips.map(x => <Pill key={x} color={color} label={x} />)}</Stack>}
      <Typography sx={{ fontSize: 13, color: '#475569', mt: 1.5 }}>{view.line}</Typography></> : <Typography variant="body2" color="text.secondary">The figures could not be loaded. You can still open this section.</Typography>}</Box>
    <Stack direction="row" alignItems="center" gap={0.5} sx={{ mt: 1.75, pt: 1.25, borderTop: '1px solid #eef1f6', color, fontWeight: 700, fontSize: 13.5 }}>{action}<ArrowForward sx={{ fontSize: 17 }} /></Stack>
  </ButtonBase>;
}

export const searchView = d => d && ({
  figure: d.students, unit: d.students === 1 ? 'student' : 'students', meter: d.students ? [share(d.photo, d.students), `${fmt(d.photo)} of ${fmt(d.students)} have a photo (${share(d.photo, d.students)}%)`] : undefined,
  stats: [['Not cancelled', d.students - d.cancelled, GREEN], ['Cancelled', d.cancelled, d.cancelled ? RED : MUTED], ['Programs', d.programs, BLUE]],
  chips: ['Name', 'Email', 'Phone', 'Reg no'], line: 'Opens photo, details, leads, applications, marks, activities and mentoring'
});
export const promotionView = d => d && ({
  figure: d.students, unit: d.students === 1 ? 'student' : 'students',
  stats: [['Can be promoted', d.students - d.cancelled, GREEN], ['Cancelled', d.cancelled, d.cancelled ? RED : MUTED], ['Programs', d.programs, BLUE]],
  chips: [...d.semesters.slice(0, 4).map(s => `${semesterName(s.semester) || 'No semester'}: ${fmt(s.students)}`), ...(d.semesters.length > 4 ? [`+${d.semesters.length - 4} more`] : [])],
  line: d.last ? `Last promotion: ${plural(d.last.students, 'student')} to ${d.last.to.map(semesterName).join(', ')} on ${showDate(d.last.at)}${d.last.by ? ` by ${d.last.by}` : ''}` : 'No promotion made here yet'
});
export const schemeView = d => d && ({
  figure: d.active, unit: `active ${d.active === 1 ? 'scheme' : 'schemes'}`, meter: d.courses ? [share(d.applied, d.courses), `${fmt(d.applied)} of ${plural(d.courses, 'course')} have a scheme (${share(d.applied, d.courses)}%)`] : undefined,
  stats: [['Courses', d.courses, INDIGO], ['With a scheme', d.applied, GREEN], ['Without', d.courses - d.applied, d.courses - d.applied ? AMBER : MUTED]],
  chips: d.top.map(s => `${s.name} (${s.code}): ${fmt(s.courses)}`),
  line: !d.schemes ? 'Add the first scheme with L, T, P, S and credits' : d.applied ? 'The codes show L-T-P-S-C' : 'No course here has a scheme yet'
});
// Worked out from the courses the dashboard already has, so it always agrees with the cards inside.
export function assessmentView(programs, courses) {
  if (!courses) return null; const r = progressOf(courses), tree = treeOf(programs || [], courses).filter(p => p.n), open = tree.filter(p => p.done < p.n).sort((a, b) => a.percent - b.percent);
  return {
    figure: r.percent, unit: '% complete', meter: r.n ? [r.percent, `${fmt(r.done)} of ${plural(r.n, 'course')} have a complete scheme`] : undefined,
    stats: [['Theory left', r.theory.n - r.theory.done, r.theory.n - r.theory.done ? AMBER : MUTED], ['Practical left', r.practical.n - r.practical.done, r.practical.n - r.practical.done ? AMBER : MUTED], ['Programs done', tree.length - open.length, GREEN]],
    chips: [...open.slice(0, 3).map(p => `${p.programcode}: ${p.percent}%`), ...(open.length > 3 ? [`+${open.length - 3} more`] : [])],
    line: !r.n ? 'Add courses first' : r.issue ? `The marks of ${plural(r.issue, 'course')} do not add up` : open.length ? 'See it programwise, semesterwise or coursewise' : 'Every course has its scheme'
  };
}
export const examView = d => d && ({
  figure: d.exams, unit: d.exams === 1 ? 'exam' : 'exams',
  stats: [['Open now', d.live, GREEN], ['Submitted', d.submitted, INDIGO], ['To mark', d.tomark, d.tomark ? RED : MUTED]],
  chips: [['Scheduled', d.scheduled], ['Ended', d.ended], ['Draft', d.draft], ['Results visible', d.visible]].filter(([, n]) => n).map(([l, n]) => `${l}: ${fmt(n)}`),
  line: d.next ? `Next: ${d.next.examname}, ${showTime(d.next.starttime)}` : d.exams ? 'No exam is scheduled next' : 'No online exam here yet'
});

// The dashboard gives it a key for each place, so the figures of one program are never shown for another.
export default memo(function CoordinatorSectionCards({ year, program, semester, programs, courses, revision, onOpen }) {
  const [again, setAgain] = useState(0), params = useMemo(() => ({ academicyear: year, ...(program ? { programcode: program.programcode, regulation: program.regulation } : {}), ...(semester ? { semester } : {}) }), [year, program, semester]);
  const s = useLoad(`${ROOT}/sections`, params, `${revision}.${again}`), d = s.data;
  const loading = !d && !s.error, place = semester ? semesterName(semester) : program ? program.program : 'All programs', failed = !!s.error || (d && ['promotion', 'schemes', 'exams', 'students'].some(k => !d[k]));
  const promote = useCallback(() => onOpen('promotion'), [onOpen]), scheme = useCallback(() => onOpen('schemes'), [onOpen]), exam = useCallback(() => onOpen('exams'), [onOpen]), find = useCallback(() => onOpen('students'), [onOpen]), assess = useCallback(() => onOpen('assessment'), [onOpen]), marks = useMemo(() => assessmentView(programs, courses), [programs, courses]);
  return <Box><Box role="group" aria-label="Sections" aria-busy={s.loading} sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 270px), 1fr))', gap: 2 }}>
    <SectionCard title="Student search" note="All years and programs you can see" icon={PersonSearchOutlined} color="#0891b2" loading={loading} view={searchView(d?.students)} action="Find a student" onOpen={find} />
    <SectionCard title="Student promotion" note={`${place}, ${year}`} icon={TrendingUpRounded} color={BLUE} loading={loading} view={promotionView(d?.promotion)} action="Promote students" onOpen={promote} />
    <SectionCard label="Teaching scheme: set and apply" title="Teaching scheme" note={`${place}, ${year}`} icon={EventNoteOutlined} color={TEAL} loading={loading} view={schemeView(d?.schemes)} action="Set and apply schemes" onOpen={scheme} />
    <SectionCard title="Assessment schemes" note={`${place}, ${year}`} icon={FactCheckOutlined} color="#7c3aed" loading={false} view={marks} action="See progress and add schemes" onOpen={assess} />
    <SectionCard title="Online examination" note={`${place}, ${year}`} icon={ComputerOutlined} color={INDIGO} loading={loading} view={examView(d?.exams)} action="Exams, results and attainment" onOpen={exam} />
  </Box>{failed && !s.loading && <Button size="small" onClick={() => setAgain(n => n + 1)} sx={{ mt: 1 }}>Load the figures again</Button>}</Box>;
});
