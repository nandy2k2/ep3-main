// Academic years of an application form: which ones the first step offers, and the box in the form builder that sets them.
// Same rules as backend utils/admissionYears.js.
import React, { memo, useEffect, useMemo, useState } from 'react';
import { Alert, Autocomplete, Avatar, Box, Button, ButtonBase, IconButton, Stack, TextField, Tooltip, Typography } from '@mui/material';
import { Add, CalendarMonth, Close, Star, StarBorder } from '@mui/icons-material';

export const FALLBACK_YEAR = '2027-28', MAX_YEARS = 10;
const isYear = v => { const m = /^(20\d{2})-(\d{2}|\d{4})$/.exec(v); if (!m) return false; const next = String(Number(m[1]) + 1); return m[2] === (m[2].length === 2 ? next.slice(2) : next); };
const key = v => (isYear(v) ? v.slice(0, 4) : v.toLowerCase());
export const formYears = form => { const years = (form?.academicyears || []).filter(Boolean); return years.length ? { years, defaultYear: years.includes(form.defaultacademicyear) ? form.defaultacademicyear : years[0] } : { years: [FALLBACK_YEAR], defaultYear: FALLBACK_YEAR }; };
export function yearError(value, years, known = []) {
  const v = String(value || '').trim();
  if (!v) return 'Choose or type an academic year';
  if (!isYear(v) && !known.includes(v)) return 'Write the year like 2027-28';
  if (years.some(y => key(y) === key(v))) return `${v} is already added`;
  return years.length >= MAX_YEARS ? `A form can have at most ${MAX_YEARS} academic years` : '';
}

const COLOR = '#0369a1';
export const FormYearsBox = memo(function FormYearsBox({ years, chosen, onChange, loadYears }) {
  const [known, setKnown] = useState(null), [text, setText] = useState(''), [error, setError] = useState('');
  useEffect(() => { const c = new AbortController(); loadYears(c.signal).then(setKnown).catch(() => {}); return () => c.abort(); }, [loadYears]);
  const first = years.includes(chosen) ? chosen : years[0] || '';
  const options = useMemo(() => [...new Set([...(known || []), FALLBACK_YEAR])].filter(y => !years.some(x => key(x) === key(y))).sort(), [known, years]);
  const noPrograms = known ? (years.length ? years : [FALLBACK_YEAR]).filter(y => !known.includes(y)) : [];
  const add = value => {
    const v = String(value ?? text).trim(), problem = yearError(v, years, known || []);
    if (problem) { setError(problem); return; }
    onChange({ academicyears: [...years, v].sort(), defaultacademicyear: first || v }); setText(''); setError('');
  };
  const remove = y => { const rest = years.filter(x => x !== y); onChange({ academicyears: rest, defaultacademicyear: y === first ? rest[0] || '' : first }); };
  return <Box component="section" aria-label="Academic years" sx={{ mt: 2, p: 2, borderRadius: '18px', bgcolor: '#fff', border: '1px solid #e6eaf2' }}>
    <Stack direction={{ xs: 'column', md: 'row' }} gap={2} alignItems={{ md: 'flex-start' }}>
      <Stack direction="row" gap={1.5} sx={{ flex: 1, minWidth: 0 }}>
        <Avatar variant="rounded" sx={{ borderRadius: '12px', bgcolor: '#e0f2fe', color: COLOR }}><CalendarMonth /></Avatar>
        <Box sx={{ minWidth: 0 }}><Typography component="div" sx={{ fontWeight: 800 }}>Academic years</Typography>
          <Typography variant="body2" color="text.secondary">Applicants can choose only these years in the first step. The default is already selected for them.</Typography></Box>
      </Stack>
      <Stack direction="row" gap={1} alignItems="flex-start" sx={{ width: { xs: '100%', md: 340 } }}>
        <Autocomplete freeSolo fullWidth size="small" options={options} value={null} inputValue={text} onInputChange={(_, v, why) => { if (why !== 'reset') { setText(v); setError(''); } }} onChange={(_, v) => v && add(v)}
          renderInput={p => <TextField {...p} label="Add academic year" placeholder="2027-28" error={!!error} helperText={error} />} />
        <Button variant="contained" onClick={() => add()} startIcon={<Add />} sx={{ borderRadius: '12px', height: 40, px: 2, flexShrink: 0 }}>Add</Button>
      </Stack>
    </Stack>
    <Stack direction="row" gap={1.25} flexWrap="wrap" sx={{ mt: 1.5 }}>
      {years.map(y => { const on = y === first; return <Stack key={y} direction="row" alignItems="center" sx={{ borderRadius: '14px', border: '2px solid', borderColor: on ? COLOR : '#e2e8f0', bgcolor: on ? '#f0f9ff' : '#fff', pr: 0.5 }}>
        <Tooltip title={on ? 'Selected for applicants at the start' : 'Click to make this the default'}><ButtonBase aria-pressed={on} aria-label={on ? `${y} is the default` : `Make ${y} the default`} onClick={() => !on && onChange({ academicyears: years, defaultacademicyear: y })} sx={{ pl: 1.5, pr: 1, py: 1, gap: 1, borderRadius: '12px' }}>
          {on ? <Star sx={{ color: '#d97706', fontSize: 20 }} /> : <StarBorder sx={{ color: '#94a3b8', fontSize: 20 }} />}<Typography component="span" sx={{ fontWeight: 800, fontSize: '15px !important' }}>{y}</Typography>{on && <Typography component="span" sx={{ fontSize: '12px !important', fontWeight: 700, color: COLOR }}>Default</Typography>}</ButtonBase></Tooltip>
        <IconButton size="small" aria-label={`Remove ${y}`} onClick={() => remove(y)}><Close sx={{ fontSize: 17 }} /></IconButton></Stack>; })}
      {!years.length && <Box sx={{ px: 1.75, py: 1, borderRadius: '14px', border: '2px dashed #cbd5e1', color: '#475569' }}><Typography component="span" sx={{ fontSize: '14px !important' }}>No year added. Applicants see only <b>{FALLBACK_YEAR}</b>.</Typography></Box>}
    </Stack>
    {noPrograms.length > 0 && <Alert severity="warning" sx={{ mt: 1.5, borderRadius: '12px' }}>Program master has no programs for {noPrograms.join(', ')}. Add them there, or applicants will see no programs to choose.</Alert>}
  </Box>;
});
