// Select queue counter on CRM 2 Counselor Dashboard 2 (?view=counter): the counsellor's own queue levels for a day, the
// counter booked at each, and a popup to book or change it. Same bookings as the Select queue counter menu page.
import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Alert, Avatar, Box, Breadcrumbs, Button, ButtonBase, Card, CardActionArea, Chip, CircularProgress, Dialog, DialogActions, DialogContent, IconButton, LinearProgress, Link, MenuItem,
  Skeleton, Snackbar, Stack, TextField, Tooltip, Typography
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { CheckCircle, Close, EventSeatOutlined, HeadsetMicOutlined, PlaceOutlined, Refresh, Save, WarningAmberRounded } from '@mui/icons-material';
import ep1 from '../api/ep1';
import global1 from './global1';

const root = '/api/v2/crm2-campus-queue', COLOR = '#0e7490', OK = '#059669', WARN = '#d97706';
const auth = signal => ({ headers: { Authorization: `Bearer ${global1.token}` }, signal });
const msg = e => (e?.response?.status === 404 ? 'Queue counters are not available on the server yet. Restart or deploy the backend.' : e?.response?.data?.message || e?.message || 'Something went wrong');
const place = c => [c?.building, c?.floor && `Floor ${c.floor}`].filter(Boolean).join(' · ');
const isBooked = l => !!l.booked && l.booked.active !== 'No';

function useMyCounters(day, revision = 0) {
  const [state, setState] = useState({ data: null, error: '', status: 0, loading: true });
  useEffect(() => {
    const c = new AbortController();
    setState(s => ({ ...s, loading: true, error: '' }));
    ep1.get(`${root}/my-counters`, { ...auth(c.signal), params: day ? { day } : {} }).then(r => { if (!c.signal.aborted) setState({ data: r.data, error: '', status: 200, loading: false }); })
      .catch(e => { if (!c.signal.aborted) setState({ data: null, error: msg(e), status: e?.response?.status || 0, loading: false }); });
    return () => c.abort();
  }, [day, revision]);
  return state;
}
const Figure = ({ value, label, color }) => <Box sx={{ px: 1.75, py: 1, borderRadius: '14px', bgcolor: alpha(color, 0.08), minWidth: 84, textAlign: 'center' }}>
  <Typography component="div" sx={{ fontSize: '22px !important', fontWeight: 800, color, lineHeight: 1.15 }}>{value ?? '–'}</Typography><Typography variant="caption" color="text.secondary">{label}</Typography></Box>;

export const MyCounterCard = memo(function MyCounterCard({ onOpen }) {
  const { data, error, status, loading } = useMyCounters('');
  if (status === 403) return null;
  const levels = data?.data || [], booked = levels.filter(isBooked), sum = k => levels.reduce((t, l) => t + l[k], 0);
  return <Card elevation={0} sx={{ borderRadius: '20px', border: '1px solid', borderColor: alpha(COLOR, 0.2), boxShadow: `0 12px 32px ${alpha(COLOR, 0.08)}` }}>
    <CardActionArea onClick={onOpen} sx={{ p: 2.5, height: '100%' }} aria-label="Select queue counter">
      <Stack direction={{ xs: 'column', md: 'row' }} gap={2} alignItems={{ md: 'center' }}>
        <Avatar variant="rounded" sx={{ width: 52, height: 52, borderRadius: '16px', bgcolor: alpha(COLOR, 0.12), color: COLOR }}><EventSeatOutlined /></Avatar>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography sx={{ fontWeight: 800, fontSize: 17 }}>Select queue counter</Typography>
          <Typography variant="body2" color="text.secondary">Choose the campus counter you sit at, so you can call visitors.</Typography>
          {error && <Typography variant="body2" color="error">{error}</Typography>}
          {data && !levels.length && <Chip size="small" sx={{ mt: 1 }} label="No queue level is assigned to you" />}
          {data && levels.length > 0 && <Stack direction="row" gap={0.75} flexWrap="wrap" sx={{ mt: 1 }}>
            {booked.map(l => <Chip key={l._id} size="small" icon={<CheckCircle />} label={`Today: counter ${l.booked.number}${place(l.booked) ? ` · ${place(l.booked)}` : ''}`} sx={{ fontWeight: 700, bgcolor: alpha(OK, 0.1), color: OK, '& .MuiChip-icon': { color: OK } }} />)}
            {booked.length < levels.length && <Chip size="small" icon={<WarningAmberRounded />} label={`${levels.length - booked.length} level${levels.length - booked.length === 1 ? '' : 's'} without a counter today`} sx={{ fontWeight: 700, bgcolor: '#fffbeb', color: '#b45309', '& .MuiChip-icon': { color: WARN } }} />}
          </Stack>}
        </Box>
        {loading ? <Skeleton variant="rounded" width={300} height={60} /> : data && <Stack direction="row" gap={1.25} flexWrap="wrap">
          <Figure value={levels.length} label="my levels" color={COLOR} /><Figure value={booked.length} label="booked today" color={OK} /><Figure value={sum('waiting')} label="waiting" color={WARN} /><Figure value={sum('serving')} label="serving" color="#4338ca" />
        </Stack>}
      </Stack>
    </CardActionArea>
  </Card>;
});

function BookDialog({ level, day, onClose, onSaved }) {
  const [building, setBuilding] = useState(''), [floor, setFloor] = useState(''), [picked, setPicked] = useState(isBooked(level) ? level.booked._id : ''), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const uniq = (rows, k) => [...new Set(rows.map(c => c[k]).filter(Boolean))].sort();
  const inBuilding = level.counters.filter(c => !building || c.building === building), list = inBuilding.filter(c => !floor || c.floor === floor);
  const buildings = uniq(level.counters, 'building'), floors = uniq(inBuilding, 'floor'), changed = picked && picked !== level.booked?._id;
  const save = async () => {
    setBusy(true); setError('');
    try { await ep1.post(`${root}/book-counter`, { levelid: level._id, day, counterid: picked }, auth()); onSaved(level.counters.find(c => c._id === picked)); }
    catch (e) { setError(msg(e)); setBusy(false); }
  };
  return <Dialog open fullWidth maxWidth="sm" onClose={busy ? undefined : onClose} PaperProps={{ sx: { borderRadius: '20px' } }}>
    <Stack direction="row" alignItems="center" gap={1.5} sx={{ px: 3, py: 2, bgcolor: alpha(COLOR, 0.06), borderBottom: '1px solid', borderColor: alpha(COLOR, 0.15) }}>
      <Avatar variant="rounded" sx={{ borderRadius: '12px', bgcolor: alpha(COLOR, 0.14), color: COLOR }}><EventSeatOutlined /></Avatar>
      <Box sx={{ flex: 1 }}><Typography component="div" sx={{ fontWeight: 800, fontSize: '18px !important' }}>{isBooked(level) ? 'Change counter' : 'Select counter'}</Typography><Typography variant="caption" color="text.secondary">{level.program} · Level {level.level}: {level.title} · {day}</Typography></Box>
      <IconButton aria-label="Close" disabled={busy} onClick={onClose}><Close /></IconButton>
    </Stack>
    <DialogContent><Stack spacing={2}>
      {error && <Alert severity="error">{error}</Alert>}
      {(buildings.length > 1 || floors.length > 1) && <Stack direction="row" gap={1.5}>
        <TextField select fullWidth size="small" label="Building" value={building} onChange={e => { setBuilding(e.target.value); setFloor(''); }}><MenuItem value="">All buildings</MenuItem>{buildings.map(b => <MenuItem key={b} value={b}>{b}</MenuItem>)}</TextField>
        <TextField select fullWidth size="small" label="Floor" value={floor} onChange={e => setFloor(e.target.value)}><MenuItem value="">All floors</MenuItem>{floors.map(f => <MenuItem key={f} value={f}>{f}</MenuItem>)}</TextField>
      </Stack>}
      {!list.length && <Alert severity="info">No active counter here. Ask an admin to add one in Queue counter master.</Alert>}
      <Box role="radiogroup" aria-label="Counters" sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 1.25, maxHeight: 360, overflow: 'auto', p: 0.25 }}>{list.map(c => { const on = picked === c._id;
        return <ButtonBase key={c._id} role="radio" aria-checked={on} aria-label={`Counter ${c.number}`} disabled={busy} onClick={() => setPicked(c._id)} sx={{ p: 1.5, borderRadius: '14px', border: '2px solid', borderColor: on ? COLOR : '#e2e8f0', bgcolor: on ? alpha(COLOR, 0.07) : '#fff', display: 'block', textAlign: 'left', '&:hover': { borderColor: COLOR } }}>
          <Stack direction="row" alignItems="center" gap={0.5}><Typography sx={{ fontWeight: 800, fontSize: 17, flex: 1, overflowWrap: 'anywhere' }}>{c.number}</Typography>{on && <CheckCircle fontSize="small" sx={{ color: COLOR }} />}</Stack>
          <Typography variant="caption" color="text.secondary">{place(c) || 'No location set'}</Typography>{c._id === level.booked?._id && <Typography variant="caption" component="div" sx={{ color: OK, fontWeight: 700 }}>Booked now</Typography>}
        </ButtonBase>; })}</Box>
    </Stack></DialogContent>
    <DialogActions sx={{ px: 3, pb: 2.5 }}><Button disabled={busy} onClick={onClose}>Cancel</Button><Button variant="contained" disabled={busy || !changed} startIcon={busy ? <CircularProgress size={16} color="inherit" /> : <Save />} onClick={save} sx={{ borderRadius: '12px', bgcolor: COLOR, '&:hover': { bgcolor: '#155e75' } }}>Save counter</Button></DialogActions>
  </Dialog>;
}

export function MyCounterFlow({ rootCrumb }) {
  const [day, setDay] = useState(''), [revision, setRevision] = useState(0), [editing, setEditing] = useState(null), [toast, setToast] = useState('');
  const { data, error, loading } = useMyCounters(day, revision), refresh = useCallback(() => setRevision(v => v + 1), []);
  const levels = useMemo(() => data?.data || [], [data]), shownDay = data?.day || day, past = data && shownDay < data.today, booked = levels.filter(isBooked).length;
  return <Stack spacing={2.5}>
    <Breadcrumbs><Link component="button" underline="hover" onClick={rootCrumb[1]} sx={{ fontWeight: 600 }}>{rootCrumb[0]}</Link><Typography fontWeight={700} color="text.primary">Select queue counter</Typography></Breadcrumbs>
    <Stack direction="row" alignItems="center" gap={2} flexWrap="wrap">
      <Avatar variant="rounded" sx={{ width: 56, height: 56, borderRadius: '16px', bgcolor: alpha(COLOR, 0.12), color: COLOR }}><EventSeatOutlined /></Avatar>
      <Box sx={{ flex: 1, minWidth: 200 }}><Typography component="div" sx={{ fontSize: '24px !important', fontWeight: 800 }}>Select queue counter</Typography><Typography variant="body2" color="text.secondary">One counter for each of your levels, for each day. You can book ahead.</Typography></Box>
      <TextField size="small" type="date" label="Day" value={day || data?.day || ''} onChange={e => setDay(e.target.value)} InputLabelProps={{ shrink: true }} />
      <Tooltip title="Refresh"><span><IconButton aria-label="Refresh counters" disabled={loading} onClick={refresh}><Refresh /></IconButton></span></Tooltip>
      <Button component={RouterLink} to="/crm2-queue-counsellor" variant="outlined" startIcon={<HeadsetMicOutlined />} sx={{ borderRadius: '10px' }}>Open my tokens</Button>
    </Stack>
    {loading && <LinearProgress sx={{ borderRadius: 2 }} />}
    {error && <Alert severity="error" action={<Button onClick={refresh}>Retry</Button>}>{error}</Alert>}
    {past && <Alert severity="info">This day is over, so counters can only be viewed.</Alert>}
    {data && !levels.length && <Alert severity="info">No active queue level is assigned to you. Ask an admin to add you in Campus Queue Management.</Alert>}
    {levels.length > 0 && <>
      <Stack direction="row" gap={1.25} flexWrap="wrap"><Figure value={levels.length} label="my levels" color={COLOR} /><Figure value={booked} label="booked" color={OK} /><Figure value={levels.length - booked} label="not booked" color={WARN} /></Stack>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(auto-fill, minmax(320px, 1fr))' }, gap: 2 }}>{levels.map(l => { const on = isBooked(l), c = on ? OK : WARN, off = l.booked && !on;
        return <Card key={l._id} elevation={0} sx={{ p: 2.5, borderRadius: '20px', border: '1px solid', borderColor: alpha(c, 0.25), borderTop: `4px solid ${c}`, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          <Box><Typography sx={{ fontWeight: 800, fontSize: 16 }}>{l.program} <Box component="span" sx={{ color: 'text.secondary', fontWeight: 500 }}>({l.programcode})</Box></Typography><Typography variant="body2" color="text.secondary">Level {l.level}: {l.title}</Typography></Box>
          <Box sx={{ p: 1.5, borderRadius: '14px', bgcolor: alpha(c, 0.07), flex: 1 }}>
            <Typography component="div" sx={{ fontWeight: 800, fontSize: '20px !important', color: c }}>{on ? `Counter ${l.booked.number}` : 'No counter selected'}</Typography>
            <Typography variant="body2" color="text.secondary">{on ? <><PlaceOutlined sx={{ fontSize: 16, verticalAlign: 'text-bottom' }} /> {place(l.booked) || 'No location set'}</> : off ? `Counter ${l.booked.number} was switched off. Choose another.` : 'You need one before you can claim tokens.'}</Typography>
          </Box>
          <Stack direction="row" gap={1.25}><Figure value={l.waiting} label="waiting" color={WARN} /><Figure value={l.serving} label="serving" color="#4338ca" /><Figure value={l.counters.length} label="counters" color={COLOR} /></Stack>
          {!past && <Button variant={on ? 'outlined' : 'contained'} disabled={loading} aria-label={`${on ? 'Change' : 'Select'} counter for ${l.program} level ${l.level}`} onClick={() => setEditing(l)} sx={{ borderRadius: '12px' }}>{on ? 'Change counter' : 'Select counter'}</Button>}
        </Card>; })}</Box>
    </>}
    {editing && <BookDialog level={editing} day={shownDay} onClose={() => setEditing(null)} onSaved={c => { setEditing(null); setToast(`Counter ${c.number} saved for ${shownDay}`); refresh(); }} />}
    <Snackbar open={!!toast} autoHideDuration={4500} onClose={() => setToast('')} message={toast} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }} />
  </Stack>;
}
