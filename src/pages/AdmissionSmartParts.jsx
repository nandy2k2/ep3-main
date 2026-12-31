// Presentational pieces of the Smart admission form, memoised so typing in a field never re-renders them.
import React, { memo } from 'react';
import { Avatar, Box, ButtonBase, LinearProgress, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { CheckCircle, ErrorOutline, RadioButtonUnchecked, WarningAmberRounded } from '@mui/icons-material';

// The colours of Settings > Colour scheme > Application forms; without them the form keeps its own.
export const BRAND = 'var(--campus-skin-main, #4f46e5)';
export const BRAND2 = 'var(--campus-skin-main, #7c3aed)';
export const tint = (colour, amount) => `color-mix(in srgb, ${colour} ${Math.round(amount * 100)}%, transparent)`;

export const FormHero = memo(function FormHero({ institution, form, applicationNo, status, compact, band, ink }) {
  return <Box sx={{ position: 'relative', overflow: 'hidden', borderRadius: { xs: 0, md: '26px' }, color: ink || '#fff', px: { xs: 2.5, md: 4 }, py: compact ? 2 : { xs: 3, md: 4 },
    background: band || `radial-gradient(1000px 300px at 0% 0%, ${alpha('#22d3ee', 0.35)}, transparent 60%), radial-gradient(800px 300px at 100% 0%, ${alpha('#f472b6', 0.35)}, transparent 60%), linear-gradient(120deg, #1e1b4b, #4f46e5 55%, #7c3aed)` }}>
    <Stack direction="row" gap={2} alignItems="center">
      {institution?.logolink
        ? <Box component="img" src={institution.logolink} alt="Institution logo" sx={{ width: compact ? 44 : 64, height: compact ? 44 : 64, objectFit: 'contain', borderRadius: '16px', bgcolor: '#fff', p: 0.75 }} />
        : <Avatar sx={{ width: compact ? 44 : 64, height: compact ? 44 : 64, bgcolor: 'rgba(255,255,255,.18)', fontWeight: 800 }}>{(institution?.institutionname || 'A')[0]}</Avatar>}
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography component="div" sx={{ fontSize: '13px !important', opacity: 0.85, fontWeight: 600 }} noWrap>{institution?.institutionname || 'Admissions'}</Typography>
        <Typography component="div" sx={{ fontSize: compact ? '19px !important' : { xs: '22px !important', md: '28px !important' }, fontWeight: 800, lineHeight: 1.2 }}>{form?.title || 'Admission application'}</Typography>
        {!compact && form?.description && <Typography component="div" sx={{ fontSize: '14px !important', opacity: 0.9, mt: 0.5 }}>{form.description}</Typography>}
      </Box>
      {applicationNo && <Box sx={{ textAlign: 'right', display: { xs: 'none', sm: 'block' } }}>
        <Typography component="div" sx={{ fontSize: '11px !important', opacity: 0.8, letterSpacing: 1, textTransform: 'uppercase' }}>Application</Typography>
        <Typography component="div" sx={{ fontSize: '14px !important', fontWeight: 800, fontFamily: 'monospace' }}>{String(applicationNo).slice(-10).toUpperCase()}</Typography>
        {status && <Typography component="div" sx={{ fontSize: '12px !important', opacity: 0.9 }}>{status}</Typography>}
      </Box>}
    </Stack>
  </Box>;
});

const stateIcon = { done: CheckCircle, error: ErrorOutline, warn: WarningAmberRounded, todo: RadioButtonUnchecked };
const stateColor = { done: '#059669', error: '#dc2626', warn: '#d97706', todo: '#94a3b8' };

// steps: [{ key, label, hint, state }] ; state in done|error|warn|todo
export const StepRail = memo(function StepRail({ steps, active, onPick, progress }) {
  return <Box>
    <Box sx={{ p: 2, borderRadius: '20px', bgcolor: 'var(--campus-skin-card, #fff)', border: '1px solid #e6eaf2', boxShadow: '0 10px 30px rgba(15,23,42,.05)' }}>
      <Stack direction="row" justifyContent="space-between" alignItems="baseline" sx={{ mb: 1 }}>
        <Typography component="div" sx={{ fontWeight: 800, fontSize: '14px !important' }}>Your progress</Typography>
        <Typography component="div" sx={{ fontWeight: 800, fontSize: '14px !important', color: BRAND }}>{progress}%</Typography>
      </Stack>
      <LinearProgress variant="determinate" value={progress} sx={{ height: 8, borderRadius: 8, mb: 2, bgcolor: tint(BRAND, 0.1), '& .MuiLinearProgress-bar': { borderRadius: 8, background: `linear-gradient(90deg, ${BRAND}, ${BRAND2})` } }} />
      <Stack spacing={0.5} component="nav" aria-label="Application steps" sx={{ flexDirection: { xs: 'row', md: 'column' }, overflowX: { xs: 'auto', md: 'visible' }, gap: { xs: 1, md: 0.5 } }}>
        {steps.map((s, i) => {
          const Icon = stateIcon[s.state] || RadioButtonUnchecked, on = i === active;
          return <ButtonBase key={s.key} onClick={() => onPick(i)} aria-current={on ? 'step' : undefined} aria-label={`Step ${i + 1}: ${s.label}${s.state === 'error' ? ' (needs attention)' : s.state === 'done' ? ' (complete)' : ''}`}
            sx={{ justifyContent: 'flex-start', textAlign: 'left', gap: 1.25, p: 1.1, borderRadius: '14px', minWidth: { xs: 170, md: 0 }, flexShrink: 0,
              bgcolor: on ? tint(BRAND, 0.08) : 'transparent', border: '1px solid', borderColor: on ? tint(BRAND, 0.3) : 'transparent', '&:hover': { bgcolor: tint(BRAND, 0.05) } }}>
            <Box sx={{ width: 30, height: 30, borderRadius: '10px', display: 'grid', placeItems: 'center', flexShrink: 0, fontWeight: 800, fontSize: 13,
              bgcolor: on ? BRAND : alpha(stateColor[s.state] || '#94a3b8', 0.12), color: on ? 'var(--campus-skin-card, #fff)' : stateColor[s.state] }}>
              {s.state === 'todo' || on ? i + 1 : <Icon sx={{ fontSize: 18 }} />}
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography component="div" sx={{ fontWeight: on ? 800 : 700, fontSize: '13.5px !important', color: on ? BRAND : '#0f172a' }} noWrap>{s.label}</Typography>
              {s.hint && <Typography component="div" sx={{ fontSize: '11.5px !important', color: s.state === 'error' ? '#dc2626' : '#64748b' }} noWrap>{s.hint}</Typography>}
            </Box>
          </ButtonBase>;
        })}
      </Stack>
    </Box>
  </Box>;
});
