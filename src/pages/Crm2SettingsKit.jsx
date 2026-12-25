// Shared pieces of CRM 2 Admin Dashboard 2 > Settings: one form popup with searchable choices, and the section header.
import React, { useState } from 'react';
import { Alert, Autocomplete, Box, FormControlLabel, InputAdornment, MenuItem, Stack, Switch, TextField, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import ep1 from '../api/ep1';
import { StaffPicker } from './UniversityRecordsPage';
import { useAction } from './payrollKit';
import { Heading, Popup, SaveActions, auth } from './Crm2CampusVisitScreens';

export const ROOT = '/api/v2/crm2-settings', C = { indigo: '#4f46e5', blue: '#2563eb', teal: '#0d9488', green: '#059669', amber: '#b45309', red: '#dc2626', violet: '#7c3aed', pink: '#be185d', slate: '#64748b', cyan: '#0e7490' };
export const post = async (path, body) => (await ep1.post(`${ROOT}${path}`, body, auth())).data;
export const grid = (min = 300) => ({ display: 'grid', gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${min}px), 1fr))`, gap: 2 });
export const when = v => (v ? new Date(v).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '');
const t = v => String(v ?? '').trim();

// fields: { f, label, kind, options, wide, help, placeholder }. kind: text, area, number, money, password, select, choose, staff, switch, date, title.
function Field({ d, v, set, error }) {
  const wide = { gridColumn: d.wide || ['area', 'switch', 'title'].includes(d.kind) ? '1 / -1' : undefined }, value = v[d.f] ?? '', base = { size: 'small', label: d.label, error: !!error, helperText: error || d.help, disabled: d.disabled };
  if (d.kind === 'title') return <Heading size={15} sx={{ ...wide, color: '#4338ca', mt: 0.5 }}>{d.label}</Heading>;
  if (d.kind === 'switch') return <FormControlLabel sx={wide} control={<Switch checked={!!v[d.f]} onChange={e => set({ [d.f]: e.target.checked })} />} label={d.label} />;
  if (d.kind === 'staff') return <Box sx={wide}><StaffPicker label={d.label} path={`${ROOT}/staff`} value={v[d.name] ? { name: v[d.name], email: v[d.f] } : ''} error={!!error} helperText={error || (v[d.f] ? v[d.f] : d.help)} onPick={p => set({ [d.f]: p.email || '', [d.name]: p.name || '' })} /></Box>;
  if (d.kind === 'choose') { const list = d.options.map(o => (Array.isArray(o) ? o : [o, o])), at = list.find(o => o[0] === value) || (value ? [value, value] : null); return <Autocomplete sx={wide} disabled={d.disabled} options={list} value={at} isOptionEqualToValue={(a, b) => a[0] === b[0]} getOptionLabel={o => String(o[1])} onChange={(_, o) => { const next = o ? o[0] : ''; set({ [d.f]: next, ...(d.reset ? Object.fromEntries(d.reset.map(x => [x, ''])) : {}) }); }} renderOption={(p, o) => <li {...p} key={o[0]}>{o[1]}</li>} renderInput={p => <TextField {...p} {...base} />} />; }
  if (d.kind === 'select') return <TextField {...base} select value={value} onChange={e => set({ [d.f]: e.target.value })} sx={wide} InputLabelProps={{ shrink: true }}>{d.options.map(o => { const [a, b] = Array.isArray(o) ? o : [o, o]; return <MenuItem key={a} value={a}>{b}</MenuItem>; })}</TextField>;
  return <TextField {...base} sx={wide} value={value} placeholder={d.placeholder} type={d.kind === 'password' ? 'password' : d.kind === 'date' ? 'date' : 'text'} multiline={d.kind === 'area'} minRows={d.kind === 'area' ? 2 : undefined} onChange={e => set({ [d.f]: e.target.value })} InputLabelProps={d.kind === 'date' || d.placeholder ? { shrink: true } : undefined} InputProps={d.kind === 'money' ? { startAdornment: <InputAdornment position="start">₹</InputAdornment> } : undefined} inputProps={{ ...(['number', 'money'].includes(d.kind) ? { inputMode: 'decimal' } : {}), ...(d.kind === 'password' ? { autoComplete: 'new-password' } : {}) }} />;
}
export function EditPopup({ title, note, icon, color, initial, fields, validate = () => ({}), save, onClose, onDone, label = 'Save', below, maxWidth = 'md' }) {
  const [v, setV] = useState(initial), [tried, setTried] = useState(false), { busy, error, run, clear } = useAction(onDone), set = p => { setV(o => ({ ...o, ...p })); clear(); }, checks = validate(v), errors = { ...Object.fromEntries(Object.entries(checks).filter(([f]) => tried || (t(v[f]) && t(v[f]) !== t(initial[f])))), ...error?.errors }, list = (typeof fields === 'function' ? fields(v) : fields).filter(Boolean);
  return <Popup title={title} note={note} icon={icon} color={color} busy={busy} maxWidth={maxWidth} onClose={onClose} actions={<SaveActions busy={busy} onClose={onClose} color={color} label={label} onSave={() => { setTried(true); if (!Object.keys(checks).length) run(() => save(v)); }} />}><Stack spacing={2}>
    {error && <Alert severity="error" sx={{ borderRadius: '14px' }}>{error.message}</Alert>}
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>{list.map(d => <Field key={d.f} d={d} v={v} set={set} error={errors[d.f]} />)}</Box>{below && below(v)}
  </Stack></Popup>;
}
export const SectionHead = ({ icon: Icon, color, title, text, children }) => <Stack direction="row" alignItems="center" gap={2} flexWrap="wrap">
  <Box sx={{ width: 56, height: 56, borderRadius: '16px', display: 'grid', placeItems: 'center', bgcolor: alpha(color, 0.12), color }}><Icon sx={{ fontSize: 30 }} /></Box>
  <Box sx={{ flex: 1, minWidth: 220 }}><Heading size={24}>{title}</Heading><Typography variant="body2" color="text.secondary">{text}</Typography></Box>{children}
</Stack>;
