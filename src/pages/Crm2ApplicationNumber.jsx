// CRM 2 Admin Dashboard 2 > Form setup > Application forms > Application number: the card and its settings popup.
// One format for the institution, used by every application form. Rules are the same as services/applicationNumber.js.
import React, { useRef, useState } from 'react';
import { Alert, Avatar, Box, Card, CardActionArea, Chip, MenuItem, Skeleton, Stack, Switch, TextField, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { ArrowForward, NumbersRounded } from '@mui/icons-material';
import ep1 from '../api/ep1';
import { Failed, Pill, Popup, SaveActions, auth, msg, useLoad } from './Crm2CampusVisitScreens';

const URL = '/api/v2/crm2-form-setup/application-number', COLOR = '#c2410c';
export const RESETS = [['ay', 'Every academic year'], ['year', 'Every calendar year (1 January)'], ['month', 'Every month'], ['never', 'Never']];
const TOKENS = [['NO', 'Running number'], ['AY', 'Academic year'], ['AYS', 'Academic year, short'], ['YYYY', 'Year'], ['YY', 'Year, short'], ['MM', 'Month'], ['PROGRAM', 'Program code'], ['FORM', 'Form ID']];
const READY = [['APP/{AY}/{NO}', 'ay'], ['{PROGRAM}/{AYS}/{NO}', 'ay'], ['ADM-{YYYY}-{NO}', 'year'], ['{YY}{MM}-{NO}', 'month'], ['APP-{NO}', 'never']];
const two = n => String(n % 100).padStart(2, '0');
export const example = (d, no, year = '2027-28', date = new Date()) => { const v = { AY: year, AYS: `${year.slice(2, 4)}-${year.slice(5)}`, YYYY: String(date.getFullYear()), YY: two(date.getFullYear()), MM: two(date.getMonth() + 1), PROGRAM: 'BCOM', FORM: 'ug_form' }; return d.format.replace(/\{([^{}]*)\}/g, (all, k) => (k === 'NO' ? String(no).padStart(Number(d.digits) || 1, '0') : v[k] ?? all)); };
export function numberErrors(d) {
  const e = {}, f = d.format.trim(), t = [...f.matchAll(/\{([^{}]*)\}/g)].map(m => m[1]), has = (...x) => x.some(k => t.includes(k)), bad = t.find(k => !TOKENS.some(x => x[0] === k));
  if (!f) e.format = 'Enter the format'; else if (f.length > 60) e.format = 'Use at most 60 letters'; else if (bad !== undefined) e.format = `{${bad}} is not known`;
  else if (!/^[A-Za-z0-9/_.\-# ]*$/.test(f.replace(/\{[^{}]*\}/g, ''))) e.format = 'Use only letters, numbers, spaces and / - _ . #';
  else if (t.filter(k => k === 'NO').length !== 1) e.format = 'Add the running number {NO} once';
  else if (/[}\d]\{NO\}|\{NO\}[{\d]/.test(f)) e.format = 'Put a letter or a sign such as - or / beside the running number {NO}';
  else if (d.reset === 'ay' && !has('AY', 'AYS')) e.format = 'Add the academic year, because the number starts again every academic year';
  else if (d.reset === 'year' && !has('YYYY', 'YY')) e.format = 'Add the year, because the number starts again every year';
  else if (d.reset === 'month' && !(has('MM') && has('YYYY', 'YY'))) e.format = 'Add the month and the year, because the number starts again every month';
  if (!/^\d+$/.test(String(d.next)) || Number(d.next) < 1 || Number(d.next) >= 1e8) e.next = 'Enter a whole number from 1';
  return e;
}
const nextOf = (data, reset, year) => String((reset === 'ay' ? data.next.ay[year] : data.next[reset]) || 1);

function NumberPopup({ data, onSaved, onClose }) {
  const [d, setD] = useState(() => { const reset = data.format ? data.reset : 'ay'; return { on: data.on || !data.format, format: data.format || READY[0][0], digits: data.digits || 5, reset, year: data.year, next: nextOf(data, reset, data.year) }; });
  const [edited, setEdited] = useState(false), [busy, setBusy] = useState(false), [failed, setFailed] = useState(null), field = useRef(null), at = useRef(null);
  const errors = numberErrors(d), err = k => (d.on && (errors[k] || failed?.errors?.[k])) || '', bad = d.on && Object.keys(errors).length > 0;
  const set = patch => { setFailed(null); setD(x => ({ ...x, ...patch })); }, period = patch => { setEdited(false); const n = { ...d, ...patch }; set({ ...patch, next: nextOf(data, n.reset, n.year) }); };
  const mark = e => { at.current = [e.target.selectionStart, e.target.selectionEnd]; };
  const insert = token => { const [a, b] = at.current || [d.format.length, d.format.length], tag = `{${token}}`; at.current = [a + tag.length, a + tag.length]; set({ format: d.format.slice(0, a) + tag + d.format.slice(b) }); requestAnimationFrame(() => { field.current?.focus(); field.current?.setSelectionRange(a + tag.length, a + tag.length); }); };
  const save = async () => {
    setBusy(true); setFailed(null); const whole = { on: d.on, format: d.format, digits: Number(d.digits), reset: d.reset };
    try { await ep1.post(URL, d.on ? { ...whole, ...(edited ? { next: Number(d.next), academicyear: d.year } : {}) } : errors.format ? { on: false } : whole, auth()); onSaved(d.on ? 'Application number format saved' : 'The application number format is off'); }
    catch (e) { setFailed({ message: msg(e), errors: e?.response?.data?.errors }); setBusy(false); }
  };
  return <Popup maxWidth="md" title="Application number" note="Used by every application form of your institution" icon={NumbersRounded} color={COLOR} busy={busy} onClose={onClose} actions={<SaveActions busy={busy} disabled={bad} onClose={onClose} onSave={bad ? () => {} : save} label="Save" color={COLOR} />}>
    <Stack gap={2.25}>
      {failed && <Alert severity="error">{failed.message}</Alert>}
      <Stack direction="row" alignItems="center" gap={1} sx={{ p: 1.5, borderRadius: '14px', bgcolor: d.on ? '#ecfdf5' : '#f8fafc', border: '1px solid', borderColor: d.on ? '#a7f3d0' : '#e2e8f0' }}><Box sx={{ flex: 1 }}><Typography sx={{ fontWeight: 800 }}>Use my own application number</Typography><Typography variant="body2" color="text.secondary">{d.on ? 'Every new application gets the next number' : 'New applications get a long ID as their number'}</Typography></Box><Switch checked={d.on} onChange={e => set({ on: e.target.checked })} inputProps={{ 'aria-label': 'Use my own application number' }} /></Stack>
      {d.on && <>
        <Box sx={{ p: 2.5, borderRadius: '18px', color: '#fff', background: 'linear-gradient(120deg, #9a3412, #ea580c)' }}><Typography component="div" sx={{ fontSize: '12.5px !important', opacity: 0.9 }}>Next application{d.reset === 'ay' ? ` for ${d.year}` : ''}</Typography><Typography component="div" data-testid="next-number" sx={{ fontSize: '26px !important', fontWeight: 800, overflowWrap: 'anywhere' }}>{errors.format || errors.next ? '—' : example(d, Number(d.next), d.year)}</Typography>{!errors.format && !errors.next && <Typography component="div" sx={{ fontSize: '13px !important', opacity: 0.9 }}>Then {example(d, Number(d.next) + 1, d.year)}</Typography>}</Box>
        <Box><Typography sx={{ fontWeight: 800, fontSize: 13, mb: 1 }}>Start from a ready format</Typography><Stack direction="row" gap={1} flexWrap="wrap">{READY.map(([f, r]) => <Chip key={f} label={example({ format: f, digits: d.digits }, 1, d.year)} onClick={() => period({ format: f, reset: r })} color={d.format === f ? 'warning' : 'default'} variant={d.format === f ? 'filled' : 'outlined'} />)}</Stack></Box>
        <TextField label="Format" value={d.format} inputRef={field} onSelect={mark} onChange={e => { mark(e); set({ format: e.target.value }); }} error={!!err('format')} helperText={err('format') || 'Type your own letters, then click below to add a changing part'} />
        <Stack direction="row" gap={1} flexWrap="wrap">{TOKENS.map(([k, l]) => <Chip key={k} size="small" label={`${l} {${k}}`} onMouseDown={e => e.preventDefault()} onClick={() => insert(k)} sx={{ bgcolor: '#fff7ed', color: '#9a3412', fontWeight: 600 }} />)}</Stack>
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: d.reset === 'ay' ? '1.5fr 1fr 1fr 1fr' : '1.6fr 1fr 1fr' } }}>
          <TextField select label="Start again from 1" value={d.reset} onChange={e => period({ reset: e.target.value })}>{RESETS.map(([v, l]) => <MenuItem key={v} value={v}>{l}</MenuItem>)}</TextField>
          <TextField select label="Digits" value={d.digits} onChange={e => set({ digits: Number(e.target.value) })}>{[1, 2, 3, 4, 5, 6, 7, 8].map(v => <MenuItem key={v} value={v}>{'1'.padStart(v, '0')}</MenuItem>)}</TextField>
          {d.reset === 'ay' && <TextField select label="Academic year" value={d.year} onChange={e => period({ year: e.target.value })}>{data.years.map(y => <MenuItem key={y} value={y}>{y}</MenuItem>)}</TextField>}
          <TextField label="Next number" value={d.next} onChange={e => { setEdited(true); set({ next: e.target.value }); }} error={!!err('next')} helperText={err('next')} inputProps={{ inputMode: 'numeric' }} />
        </Box>
        <Alert severity="info" sx={{ borderRadius: '14px' }}>The number is given when the applicant first saves the form, and it never changes. Drafts use a number too, so submitted applications can have gaps. Applications already saved keep the number they have.</Alert>
      </>}
    </Stack>
  </Popup>;
}
export default function ApplicationNumberCard({ onSaved }) {
  const [turn, setTurn] = useState(0), [open, setOpen] = useState(false), { data: r, error } = useLoad(URL, {}, turn), data = r?.data;
  if (!data) return error ? <Failed error={error} retry={() => setTurn(t => t + 1)} /> : <Skeleton variant="rounded" sx={{ borderRadius: '20px', minHeight: 200, height: '100%' }} />;
  return <><Card elevation={0} sx={{ borderRadius: '20px', border: '1px solid', borderColor: alpha(COLOR, 0.25), background: `linear-gradient(160deg, ${alpha(COLOR, 0.07)}, #fff 60%)`, boxShadow: `0 12px 32px ${alpha(COLOR, 0.08)}` }}><CardActionArea onClick={() => setOpen(true)} aria-label="Set the application number" sx={{ p: 2.5, height: '100%', minHeight: 200, display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: 1.25 }}>
    <Stack direction="row" gap={1.5} alignItems="center"><Avatar variant="rounded" sx={{ bgcolor: alpha(COLOR, 0.12), color: COLOR, borderRadius: '14px', width: 48, height: 48 }}><NumbersRounded /></Avatar><Box sx={{ flex: 1 }}><Typography sx={{ fontWeight: 800, fontSize: 17 }}>Application number</Typography><Typography variant="caption" color="text.secondary">For all application forms</Typography></Box><Pill color={data.on ? '#059669' : '#64748b'} label={data.on ? 'On' : 'Off'} /></Stack>
    <Box sx={{ flex: 1 }}>{data.on ? <><Typography variant="caption" color="text.secondary">Next application{data.reset === 'ay' ? ` for ${data.year}` : ''}</Typography><Typography component="div" sx={{ fontSize: '21px !important', fontWeight: 800, color: COLOR, overflowWrap: 'anywhere' }}>{example(data, Number(nextOf(data, data.reset, data.year)), data.year)}</Typography><Typography variant="body2" color="text.secondary">Starts again: {RESETS.find(x => x[0] === data.reset)?.[1].toLowerCase()}</Typography></> : <Typography variant="body2" color="text.secondary">New applications get a long ID as their number. Set your own format, such as APP/{data.year}/00001.</Typography>}</Box>
    <Stack direction="row" alignItems="center" gap={0.5} sx={{ color: COLOR, fontWeight: 700, fontSize: 14 }}>{data.on ? 'Change the format' : 'Set the format'}<ArrowForward fontSize="small" /></Stack>
  </CardActionArea></Card>
    {open && <NumberPopup data={data} onClose={() => setOpen(false)} onSaved={t => { setOpen(false); setTurn(x => x + 1); onSaved?.(t); }} />}</>;
}
