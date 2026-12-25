// Campus visit form and campus queue, opened from CRM 2 Admin Dashboard 2 > Form setup (?view=forms&section=campus).
// Dashboard cards for the day, then ?screen=... for each screen (Crm2CampusVisitScreens.jsx). Campus walk-in leads, Queue
// counsellor and Select queue counter are deliberately not here: they stay in the menu.
import React, { memo, useCallback, useEffect, useState } from 'react';
import { Alert, Avatar, Box, Breadcrumbs, Button, Card, CardActionArea, Chip, IconButton, LinearProgress, Link, Skeleton, Stack, TextField, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { ArrowForward, ConfirmationNumberOutlined, EventAvailableOutlined, LockOutlined, PlaceOutlined, QrCode2, Refresh, SchemaOutlined, StorefrontOutlined, TvOutlined, WarningAmberRounded } from '@mui/icons-material';
import ep1 from '../api/ep1';
import { FieldTheme, inputScope } from './crm2FieldTheme';
import { Bookings, COLOR, Counters, Display, Figure, Levels, STATUS, Tokens, VisitForms, auth, fmt, msg } from './Crm2CampusVisitScreens';

const cardSx = color => ({ borderRadius: '20px', border: '1px solid', borderColor: alpha(color, 0.2), boxShadow: `0 12px 32px ${alpha(color, 0.08)}`, transition: 'transform .15s, box-shadow .15s', '&:hover': { transform: 'translateY(-2px)', boxShadow: `0 16px 36px ${alpha(color, 0.16)}` } });
const panel = { borderRadius: '20px', bgcolor: '#fff', border: '1px solid #e6eaf2', p: { xs: 1.5, md: 2.5 }, minWidth: 0 };

export const SCREENS = {
  forms: { title: 'Campus visit forms', icon: QrCode2, color: '#7c3aed', note: 'Public form with link and QR. Each visitor becomes a lead and gets a queue token.', stats: d => [[d.forms?.active, 'active'], [d.forms?.inactive, 'inactive']], warn: d => d.forms?.active === 0 && 'No active campus visit form' },
  tokens: { title: 'Campus queue', icon: ConfirmationNumberOutlined, color: '#2563eb', note: 'All tokens of the day, and new tokens for leads at reception.', stats: d => [[d.queue?.issued, 'issued'], [d.queue?.Waiting, 'waiting'], [d.queue?.Completed, 'completed']] },
  levels: { title: 'Queue levels and counsellors', icon: SchemaOutlined, color: '#4f46e5', note: 'Steps a visitor goes through for each program, and who handles each step.', stats: d => [[d.levels?.active, 'active levels'], [d.levels?.programs, 'programs']], warn: d => d.levels?.unassigned > 0 && `${fmt(d.levels.unassigned)} without a counsellor` },
  counters: { title: 'Queue counter master', icon: StorefrontOutlined, color: '#0891b2', note: 'Counters for each level, with building and floor.', stats: d => [[d.counters?.active, 'active'], [d.counters?.inactive, 'inactive']], warn: d => d.counters?.levelsWithout > 0 && `${fmt(d.counters.levelsWithout)} active level${d.counters.levelsWithout === 1 ? '' : 's'} without a counter` },
  bookings: { title: 'Queue counter admin', icon: EventAvailableOutlined, color: '#d97706', note: 'Which counsellor sits at which counter on a date.', stats: d => [[d.bookings?.booked, 'levels booked'], [d.bookings?.notBooked, 'not booked']] },
  display: { title: 'Campus queue display', icon: TvOutlined, color: '#475569', note: 'Link for a TV or screen that shows the running queue of a program.', stats: d => [[d.queue?.Serving, 'being served'], [d.queue?.Waiting, 'waiting']] }
};

// Loads again when a screen is opened or closed (poll changes), so the cards show the latest figures.
function useDashboard(day, revision, poll) {
  const [state, setState] = useState({ data: null, error: '', loading: true });
  useEffect(() => {
    const c = new AbortController(); let timer;
    const load = async quiet => {
      if (!quiet) setState(s => ({ ...s, loading: true, error: '' }));
      try { const r = await ep1.get('/api/v2/crm2-campus-queue/dashboard', { ...auth(c.signal), params: day ? { day } : {} }); if (!c.signal.aborted) setState({ data: r.data, error: '', loading: false }); }
      catch (e) { if (!c.signal.aborted) setState(s => ({ ...s, error: msg(e), loading: false })); }
      if (poll && !c.signal.aborted) timer = setTimeout(() => load(true), 30000);
    };
    load(false);
    return () => { c.abort(); clearTimeout(timer); };
  }, [day, revision, poll]);
  return state;
}
/* ---------- card next to Application forms ---------- */
export const CampusVisitCard = memo(function CampusVisitCard({ onOpen }) {
  const { data, error, loading } = useDashboard('', 0, false), q = data?.queue;
  return <Card elevation={0} sx={cardSx(COLOR)}>
    <CardActionArea onClick={onOpen} sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch', justifyContent: 'flex-start' }} aria-label="Campus visit form">
      <Stack spacing={2}>
        <Stack direction="row" alignItems="center" gap={1.5}><Avatar variant="rounded" sx={{ width: 52, height: 52, borderRadius: '16px', bgcolor: alpha(COLOR, 0.12), color: COLOR }}><PlaceOutlined /></Avatar>
          <Typography sx={{ fontWeight: 800, fontSize: 19, flex: 1 }}>Campus visit form</Typography><ArrowForward sx={{ color: COLOR }} /></Stack>
        <Typography variant="body2" color="text.secondary">Visitor form with QR, and the campus queue: steps and counsellors, counters, tokens and the display screen.</Typography>
        {loading ? <Skeleton variant="rounded" height={62} /> : error ? <Typography variant="body2" color="error">{error}</Typography>
          : <Stack direction="row" gap={1.25} flexWrap="wrap">{[[data.forms?.active, 'visit forms'], [q?.issued, 'tokens today'], [q?.Waiting, 'waiting'], [q?.Serving, 'being served'], [q?.Completed, 'completed']].map(([n, l]) => <Figure key={l} value={n} label={l} color={COLOR} />)}</Stack>}
        <Typography sx={{ color: COLOR, fontWeight: 700 }}>Open campus visit dashboard</Typography>
      </Stack>
    </CardActionArea>
  </Card>;
});

const ScreenCard = memo(function ScreenCard({ id, data, onOpen }) {
  const s = SCREENS[id], Icon = s.icon, allowed = !data || data.access[id], warn = data && allowed && s.warn?.(data);
  return <Card elevation={0} sx={{ ...cardSx(s.color), ...(allowed ? {} : { opacity: 0.6 }) }}>
    <CardActionArea disabled={!allowed} onClick={() => onOpen(id)} aria-label={s.title} sx={{ p: 2.5, height: '100%' }}>
      <Stack spacing={1.5} sx={{ height: '100%' }}>
        <Stack direction="row" alignItems="center" gap={1.25}><Avatar variant="rounded" sx={{ width: 44, height: 44, borderRadius: '14px', bgcolor: alpha(s.color, 0.12), color: s.color }}><Icon /></Avatar>
          <Typography sx={{ fontWeight: 800, fontSize: 16, flex: 1 }}>{s.title}</Typography>{allowed ? <ArrowForward fontSize="small" sx={{ color: s.color }} /> : <LockOutlined fontSize="small" color="disabled" />}</Stack>
        <Typography variant="body2" color="text.secondary" sx={{ flex: 1 }}>{s.note}</Typography>
        {!data ? <Skeleton variant="rounded" height={54} /> : allowed ? <Stack direction="row" gap={1} flexWrap="wrap">{s.stats(data).map(([n, l]) => <Figure key={l} value={n} label={l} color={s.color} />)}</Stack> : <Typography variant="caption" color="text.secondary">No access. Ask an admin to allow this page in Menu access.</Typography>}
        {warn && <Chip size="small" icon={<WarningAmberRounded />} label={warn} sx={{ alignSelf: 'flex-start', fontWeight: 700, bgcolor: '#fffbeb', color: '#b45309', '& .MuiChip-icon': { color: '#d97706' } }} />}
      </Stack>
    </CardActionArea>
  </Card>;
});

const LiveQueue = memo(function LiveQueue({ queue }) {
  return <Box sx={panel}>
    <Stack direction="row" alignItems="center" gap={1.5} flexWrap="wrap" sx={{ mb: 1.5 }}><Typography sx={{ fontWeight: 800, fontSize: 17, flex: 1 }}>Queue by program</Typography>
      {Object.entries(STATUS).map(([k, c]) => <Stack key={k} direction="row" alignItems="center" gap={0.75}><Box sx={{ width: 10, height: 10, borderRadius: '3px', bgcolor: c }} /><Typography variant="caption">{k}</Typography></Stack>)}</Stack>
    {!queue.programs.length && <Typography color="text.secondary" sx={{ py: 2 }}>No tokens on this day. They appear when a visitor submits the campus visit form or reception generates one.</Typography>}
    <Stack spacing={1.5}>{queue.programs.map(p => { const total = p.Waiting + p.Serving + p.Completed;
      return <Box key={p.programcode}><Stack direction="row" justifyContent="space-between" gap={1}><Typography variant="body2" sx={{ fontWeight: 700 }}>{p.program} <Box component="span" sx={{ color: 'text.secondary', fontWeight: 500 }}>({p.programcode})</Box></Typography><Typography variant="body2" sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{fmt(total)} token{total === 1 ? '' : 's'}</Typography></Stack>
        <Stack direction="row" sx={{ mt: 0.5, height: 12, borderRadius: 6, overflow: 'hidden', bgcolor: '#f1f5f9', gap: '2px' }}>{Object.entries(STATUS).map(([k, c]) => p[k] > 0 && <Tooltip key={k} title={`${k}: ${fmt(p[k])}`}><Box aria-label={`${p.program} ${k} ${p[k]}`} sx={{ width: `${(p[k] / total) * 100}%`, bgcolor: c }} /></Tooltip>)}</Stack></Box>; })}</Stack>
  </Box>;
});

/* ---------- dashboard and screens ---------- */
export function CampusVisitDashboard({ crumbs, screen, onScreen }) {
  const [day, setDay] = useState(''), [revision, setRevision] = useState(0), current = SCREENS[screen];
  const { data, error, loading } = useDashboard(day, revision, !current || screen === 'tokens');
  const refresh = useCallback(() => setRevision(v => v + 1), []), open = useCallback(id => onScreen(id), [onScreen]);
  const trail = [...crumbs, ['Campus visit form', () => onScreen('')], ...(current ? [[current.title]] : [])], shownDay = day || data?.day || '', denied = current && data && !data.access[screen];
  const Icon = current?.icon || PlaceOutlined, color = current?.color || COLOR;
  return <Stack spacing={2.5}>
    <Breadcrumbs>{trail.map(([label, go], i) => (i < trail.length - 1 ? <Link key={label} component="button" underline="hover" onClick={go} sx={{ fontWeight: 600 }}>{label}</Link> : <Typography key={label} fontWeight={700} color="text.primary">{label}</Typography>))}</Breadcrumbs>
    <Stack direction="row" alignItems="center" gap={2} flexWrap="wrap">
      <Avatar variant="rounded" sx={{ width: 56, height: 56, borderRadius: '16px', bgcolor: alpha(color, 0.12), color }}><Icon /></Avatar>
      <Box sx={{ flex: 1, minWidth: 200 }}><Typography component="div" sx={{ fontSize: '24px !important', fontWeight: 800 }}>{current?.title || 'Campus visit dashboard'}</Typography><Typography variant="body2" color="text.secondary">{current?.note || 'Visitor forms and the campus queue. Figures refresh every 30 seconds.'}</Typography></Box>
      {(!current || screen === 'tokens') && <TextField size="small" type="date" label="Day" value={shownDay} onChange={e => setDay(e.target.value)} InputLabelProps={{ shrink: true }} inputProps={{ max: data?.today }} />}
      {(!current || screen === 'tokens') && <Tooltip title="Refresh"><span><IconButton aria-label="Refresh" disabled={loading} onClick={refresh}><Refresh /></IconButton></span></Tooltip>}
    </Stack>
    {loading && !current && <LinearProgress sx={{ borderRadius: 2 }} />}
    {error && <Alert severity="error" action={<Button onClick={refresh}>Retry</Button>}>{error}</Alert>}
    {!current && (data || loading) && <>
      {data?.queue && <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' }, gap: 1.5 }}>{[[data.queue.issued, 'Tokens issued', COLOR], [data.queue.Waiting, 'Waiting', STATUS.Waiting], [data.queue.Serving, 'Being served', STATUS.Serving], [data.queue.Completed, 'Completed', STATUS.Completed]].map(([n, l, c]) => <Box key={l} sx={{ p: 2, borderRadius: '16px', bgcolor: '#fff', border: '1px solid', borderColor: alpha(c, 0.2), borderTop: `4px solid ${c}` }}><Typography component="div" sx={{ fontSize: '28px !important', fontWeight: 800, color: c }}>{fmt(n)}</Typography><Typography variant="caption" color="text.secondary">{l}</Typography></Box>)}</Box>}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(auto-fill, minmax(300px, 1fr))' }, gap: 2 }}>{Object.keys(SCREENS).map(id => <ScreenCard key={id} id={id} data={data} onOpen={open} />)}</Box>
      {data?.queue && <LiveQueue queue={data.queue} />}
    </>}
    {denied && <Alert severity="warning">You do not have access to this page. Ask an admin to allow it in Menu access.</Alert>}
    {current && !denied && <FieldTheme><Box sx={inputScope}>
      {screen === 'forms' && <VisitForms />}
      {screen === 'tokens' && <Tokens data={data} onChanged={refresh} />}
      {screen === 'levels' && <Levels />}
      {screen === 'counters' && <Counters />}
      {screen === 'bookings' && data && <Bookings today={data.today} />}
      {screen === 'display' && <Display programs={data?.queue?.programs} />}
    </Box></FieldTheme>}
  </Stack>;
}
