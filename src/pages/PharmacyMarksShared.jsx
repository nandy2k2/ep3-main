// Shared pieces for the Pharmacy marks processing pages: API helpers, hero banner, progress ring and option hooks.
import React, { memo, useEffect, useRef, useState } from 'react';
import { Avatar, Box, Card, CardActionArea, Chip, CircularProgress, Stack, TextField, Typography } from '@mui/material';
import { Search } from '@mui/icons-material';
import { alpha, useTheme } from '@mui/material/styles';
import ep1 from '../api/ep1';
import global1 from './global1';

export const PM_ROOT = '/api/v2/pharmacy-marks';
export const PM_PAGES = {
  structures: '/pharmacy-marks-structures',
  assign: '/pharmacy-marks-entry-assignment',
  entry: '/pharmacy-marks-entry',
  progress: '/pharmacy-marks-progress',
  processing: '/pharmacy-marks-processing',
  generalStructures: '/general-marks-structures',
  generalAssign: '/general-marks-entry-assignment'
};
// Pharmacy structures use components E, M, I, V; general structures use freely named components (codes C1, C2…).
export const KIND = {
  pharmacy: { structures: '/pharmacy-marks-structures', assign: '/pharmacy-marks-entry-assignment', label: 'Pharmacy', color: '#4f46e5' },
  general: { structures: '/general-marks-structures', assign: '/general-marks-entry-assignment', label: 'General', color: '#7c3aed' }
};
export const MODES = ['Regular', 'Remedial'];
const headers = () => ({ Authorization: 'Bearer ' + global1.token });
export const pmGet = async (path, params, signal) => (await ep1({ url: PM_ROOT + path, method: 'get', params, signal, headers: headers() })).data;
export const pmSend = async (method, path, data) => (await ep1({ url: PM_ROOT + path, method, data, headers: headers() })).data;
export const errorText = (e, fallback = 'Something went wrong') => e?.response?.data?.message || (e?.response?.status === 403 ? 'You do not have access to this page' : e?.message) || fallback;

export const COMPONENT_CODES = ['E', 'M', 'I', 'V'];
export const COMPONENT_COLORS = { E: '#4f46e5', M: '#0d9488', I: '#d97706', V: '#db2777' };
const PALETTE = ['#7c3aed', '#0891b2', '#ea580c', '#16a34a', '#be123c', '#2563eb', '#a16207', '#0f766e'];
export const componentColor = code => COMPONENT_COLORS[code] || (/^C(\d+)$/.test(code || '') ? PALETTE[(Number(code.slice(1)) - 1) % PALETTE.length] : '#64748b');
export const isGeneralCode = code => /^C\d+$/.test(code || '');
// What to call a component: its name for general components, the code (with name) for E/M/I/V.
export const componentLabel = c => (isGeneralCode(c.code) ? c.name || c.code : c.name && c.name !== c.code ? `${c.code} · ${c.name}` : c.code);
// E M I V first, then C1, C2… in number order.
export const componentOrder = code => { const i = COMPONENT_CODES.indexOf(code); return i >= 0 ? i : isGeneralCode(code) ? 10 + Number(code.slice(1)) : 999; };
export const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
export const round2 = n => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
export const byNumber = (a, b) => String(a).localeCompare(String(b), undefined, { numeric: true });

// Same rules as the server (services/pharmacyMarks.structureIssues), shown live while editing.
export function structureIssues(s) {
  const issues = [], num = v => Number(v) || 0;
  const allocated = round2(s.components.reduce((t, c) => t + num(c.fullmarks), 0));
  if (allocated !== round2(num(s.fullmarks))) issues.push(`Components allocate ${allocated} of ${num(s.fullmarks)} full marks`);
  const scaledOf = subs => round2(subs.reduce((t, x) => t + num(x.scaledmarks), 0));
  for (const c of s.components) {
    const subs = c.subcomponents || [], rem = c.remedial?.subcomponents || [], l = isGeneralCode(c.code) && c.name ? c.name : c.code;
    if (num(c.fullmarks) > 0 && !subs.length) issues.push(`${l} has no sub-components`);
    if (!num(c.fullmarks) && (subs.length || rem.length)) issues.push(`${l} has sub-components but no full marks`);
    if (num(c.fullmarks) > 0 && subs.length && scaledOf(subs) !== round2(num(c.fullmarks))) issues.push(`${l} sub-components scale to ${scaledOf(subs)} of ${num(c.fullmarks)}`);
    if (num(c.fullmarks) > 0 && rem.length && scaledOf(rem) !== round2(num(c.fullmarks))) issues.push(`${l} remedial sub-components scale to ${scaledOf(rem)} of ${num(c.fullmarks)}`);
  }
  return issues;
}

// Loads options for a cascade step; re-fetches when params change and cancels obsolete requests.
export function useOptions(path, params, enabled = true) {
  const key = JSON.stringify(params || {});
  const [state, setState] = useState({ data: null, loading: false, error: '' });
  useEffect(() => {
    if (!enabled) { setState({ data: null, loading: false, error: '' }); return undefined; }
    const c = new AbortController();
    setState(s => ({ ...s, loading: true, error: '' }));
    pmGet(path, JSON.parse(key), c.signal)
      .then(data => { if (!c.signal.aborted) setState({ data, loading: false, error: '' }); })
      .catch(e => { if (!c.signal.aborted) setState({ data: null, loading: false, error: errorText(e) }); });
    return () => c.abort();
  }, [path, key, enabled]);
  return state;
}

export const Hero = memo(function Hero({ icon: Icon, title, subtitle, stats = [], color = '#4f46e5', children }) {
  return (
    <Box sx={{ position: 'relative', overflow: 'hidden', borderRadius: '20px', p: { xs: 2.5, md: 3.5 }, color: '#fff', background: `linear-gradient(135deg, ${color} 0%, ${alpha(color, 0.75)} 55%, #0f172a 140%)`, boxShadow: `0 18px 40px -18px ${alpha(color, 0.7)}` }}>
      <Box sx={{ position: 'absolute', right: -60, top: -60, width: 220, height: 220, borderRadius: '50%', bgcolor: alpha('#fff', 0.08) }} />
      <Box sx={{ position: 'absolute', right: 80, bottom: -90, width: 180, height: 180, borderRadius: '50%', bgcolor: alpha('#fff', 0.06) }} />
      <Stack direction={{ xs: 'column', md: 'row' }} gap={2.5} alignItems={{ md: 'center' }} sx={{ position: 'relative' }}>
        <Stack direction="row" gap={2} alignItems="center" sx={{ flex: 1, minWidth: 0 }}>
          {Icon && <Avatar sx={{ width: 56, height: 56, bgcolor: alpha('#fff', 0.18), backdropFilter: 'blur(6px)' }}><Icon /></Avatar>}
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="h5" fontWeight={800} sx={{ letterSpacing: '-0.02em' }}>{title}</Typography>
            {subtitle && <Typography sx={{ opacity: 0.85, mt: 0.5 }}>{subtitle}</Typography>}
          </Box>
        </Stack>
        {!!stats.length && (
          <Stack direction="row" gap={1.5} flexWrap="wrap">
            {stats.map(s => (
              <Box key={s.label} sx={{ px: 2, py: 1.25, borderRadius: '14px', bgcolor: alpha('#fff', 0.14), minWidth: 96 }}>
                <Typography variant="h6" fontWeight={800} lineHeight={1.1}>{s.value}</Typography>
                <Typography variant="caption" sx={{ opacity: 0.85 }}>{s.label}</Typography>
              </Box>
            ))}
          </Stack>
        )}
      </Stack>
      {children}
    </Box>
  );
});

// Circular percentage with the number in the middle.
export const Ring = memo(function Ring({ value = 0, size = 72, thickness = 5, color }) {
  const theme = useTheme(), c = color || (value >= 100 ? theme.palette.success.main : value > 0 ? theme.palette.primary.main : theme.palette.grey[400]);
  return (
    <Box sx={{ position: 'relative', width: size, height: size, flex: 'none' }}>
      <CircularProgress variant="determinate" value={100} size={size} thickness={thickness} sx={{ color: alpha(c, 0.14), position: 'absolute' }} />
      <CircularProgress variant="determinate" value={Math.min(100, value)} size={size} thickness={thickness} sx={{ color: c, '& circle': { strokeLinecap: 'round' } }} />
      <Box sx={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}>
        <Typography fontWeight={800} fontSize={size > 64 ? 16 : 13} color={c}>{Math.round(value)}%</Typography>
      </Box>
    </Box>
  );
});

// Horizontal bar showing how full marks are split across E, M, I and V.
export const AllocationBar = memo(function AllocationBar({ components = [], total, height = 10 }) {
  const sum = components.reduce((t, c) => t + (Number(c.fullmarks) || 0), 0), base = Math.max(Number(total) || 0, sum, 1);
  return (
    <Box>
      <Box sx={{ display: 'flex', height, borderRadius: height, overflow: 'hidden', bgcolor: 'action.hover' }}>
        {components.filter(c => Number(c.fullmarks) > 0).map(c => <Box key={c.code} title={`${componentLabel(c)}: ${c.fullmarks}`} sx={{ width: `${(Number(c.fullmarks) / base) * 100}%`, bgcolor: componentColor(c.code) }} />)}
      </Box>
      <Stack direction="row" gap={1.5} mt={1} flexWrap="wrap">
        {components.map(c => (
          <Stack key={c.code} direction="row" gap={0.5} alignItems="center">
            <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: componentColor(c.code), opacity: Number(c.fullmarks) > 0 ? 1 : 0.3 }} />
            <Typography variant="caption" color="text.secondary"><b>{isGeneralCode(c.code) ? c.name || c.code : c.code}</b> {Number(c.fullmarks) || 0}</Typography>
          </Stack>
        ))}
      </Stack>
    </Box>
  );
});

// Big navigation card used on hubs.
export const ActionCard = memo(function ActionCard({ icon: Icon, title, value, caption, color = '#4f46e5', onClick, children, disabled }) {
  return (
    <Card elevation={0} sx={{ borderRadius: '18px', border: '1px solid', borderColor: 'divider', height: '100%', transition: 'all .2s', opacity: disabled ? 0.6 : 1, '&:hover': disabled ? {} : { transform: 'translateY(-3px)', boxShadow: `0 16px 30px -18px ${alpha(color, 0.8)}`, borderColor: alpha(color, 0.5) } }}>
      <CardActionArea disabled={disabled} onClick={onClick} sx={{ p: 2.5, height: '100%', alignItems: 'stretch', display: 'flex', flexDirection: 'column', justifyContent: 'flex-start' }}>
        <Stack direction="row" alignItems="center" gap={1.5} sx={{ width: '100%' }}>
          {Icon && <Avatar variant="rounded" sx={{ bgcolor: alpha(color, 0.12), color, borderRadius: '12px', width: 46, height: 46 }}><Icon /></Avatar>}
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography fontWeight={700} noWrap>{title}</Typography>
            {caption && <Typography variant="body2" color="text.secondary">{caption}</Typography>}
          </Box>
          {value != null && <Typography variant="h4" fontWeight={800} sx={{ color }}>{value}</Typography>}
        </Stack>
        {children && <Box sx={{ width: '100%', mt: 2 }}>{children}</Box>}
      </CardActionArea>
    </Card>
  );
});

export const WindowChip = memo(function WindowChip({ window: state, startdate, enddate }) {
  const color = state === 'Open' ? 'success' : state === 'Upcoming' ? 'info' : 'default';
  const label = state === 'Open' ? `Open till ${enddate}` : state === 'Upcoming' ? `Opens ${startdate}` : `Closed ${enddate}`;
  return <Chip size="small" color={color} variant={state === 'Open' ? 'filled' : 'outlined'} label={label} />;
});

export const ComponentChip = ({ code, name }) => (
  <Chip size="small" label={componentLabel({ code, name })} sx={{ fontWeight: 700, bgcolor: alpha(componentColor(code), 0.12), color: componentColor(code) }} />
);
// Regular / Remedial badge; Regular is shown quietly, Remedial stands out.
export const ModeChip = ({ mode }) => (mode === 'Remedial'
  ? <Chip size="small" label="Remedial" sx={{ fontWeight: 700, bgcolor: alpha('#e11d48', 0.12), color: '#e11d48' }} />
  : <Chip size="small" variant="outlined" label="Regular" />);

export const EmptyState = ({ icon: Icon, title, text }) => (
  <Stack alignItems="center" gap={1} sx={{ py: 8, color: 'text.secondary', textAlign: 'center' }}>
    {Icon && <Icon sx={{ fontSize: 48, opacity: 0.4 }} />}
    <Typography fontWeight={700} color="text.primary">{title}</Typography>
    {text && <Typography variant="body2">{text}</Typography>}
  </Stack>
);

export const cardGrid = min => ({ display: 'grid', gap: 2, gridTemplateColumns: `repeat(auto-fill, minmax(${min}px, 1fr))` });

// Text shows immediately; filtering waits for a short pause.
export function useDeferredSearch(value, delay = 250) {
  const [v, setV] = useState(value), first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return undefined; } const t = setTimeout(() => setV(value), delay); return () => clearTimeout(t); }, [value, delay]);
  return v;
}
export const SearchField = memo(function SearchField({ value, onChange, placeholder = 'Search' }) {
  return <TextField size="small" value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} InputProps={{ startAdornment: <Search color="action" sx={{ mr: 1 }} /> }} sx={{ minWidth: 260 }} />;
});
