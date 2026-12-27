// Theory and Practical tabs above a list of courses.
import React from 'react';
import { Box, ButtonBase, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { MenuBookOutlined, ScienceOutlined } from '@mui/icons-material';
import { inTab } from './assessmentSchemesModel';

const TABS = [['theory', 'Theory', MenuBookOutlined, '#4f46e5'], ['practical', 'Practical', ScienceOutlined, '#0d9488']];
export default function CourseTypeTabs({ value, onChange, courses, note }) {
  const move = e => { if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return; const next = value === 'theory' ? 'practical' : 'theory'; onChange(next); e.currentTarget.querySelector(`[data-tab="${next}"]`)?.focus(); };
  return <Box role="tablist" aria-label="Course type" onKeyDown={move} sx={{ display: 'inline-flex', alignSelf: 'flex-start', gap: 0.75, p: 0.75, borderRadius: '18px', bgcolor: '#e9eef7', maxWidth: '100%' }}>{TABS.map(([k, l, I, color]) => { const on = value === k, list = inTab(courses, k); return <ButtonBase key={k} role="tab" data-tab={k} aria-selected={on} tabIndex={on ? 0 : -1} onClick={() => onChange(k)} sx={{ px: { xs: 1.75, sm: 3 }, py: 1.1, gap: 1.25, borderRadius: '14px', fontFamily: 'inherit', color: on ? color : '#475569', bgcolor: on ? '#fff' : 'transparent', boxShadow: on ? '0 6px 16px rgba(30,41,99,.12)' : 'none', transition: 'background .16s, box-shadow .16s', '&:focus-visible': { outline: `3px solid ${alpha(color, 0.45)}` } }}><I sx={{ fontSize: 21 }} /><Typography component="span" sx={{ fontWeight: 700, fontSize: 15 }}>{l}</Typography><Box component="span" sx={{ px: 1, minWidth: 26, borderRadius: 9, fontSize: 12.5, fontWeight: 800, bgcolor: alpha(on ? color : '#64748b', 0.13) }}>{note ? note(list) : list.length}</Box></ButtonBase>; })}</Box>;
}
