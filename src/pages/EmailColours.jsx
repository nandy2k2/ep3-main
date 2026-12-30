// Colours of one email: the heading, the message and the buttons. Used in the email setup of an application form and in the
// lead form email templates. The colours are kept with that email, so they are saved when the setup or template is saved.
// Rules are the same as services/emailColours.js. null = the original look.
import React, { memo, useCallback, useDeferredValue, useMemo, useState } from 'react';
import { Box, Button, ButtonBase, Checkbox, FormControlLabel, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { CheckCircle, PaletteOutlined, RestartAlt } from '@mui/icons-material';
import { Popup, SaveActions } from './Crm2CampusVisitScreens';
import { Swatch, hexOf, light } from './Crm2PdfColours';

const COLOR = '#7c3aed';
const GROUPS = [['Heading', [['heading', 'Heading, left side'], ['headingend', 'Heading, right side'], ['headingtext', 'Heading text']]], ['Message', [['card', 'Message background'], ['text', 'Message text'], ['page', 'Around the email']]], ['Buttons', [['button', 'Log in button'], ['button2', 'Application form button'], ['buttontext', 'Button text']]]];
const NAMES = Object.fromEntries(GROUPS.flatMap(g => g[1])), KEYS = Object.keys(NAMES), PAIRS = [['headingtext', 'heading'], ['headingtext', 'headingend'], ['text', 'card'], ['buttontext', 'button'], ['buttontext', 'button2']];
const base = { headingtext: '#ffffff', page: '#f1f5f9', card: '#ffffff', text: '#0f172a', buttontext: '#ffffff' };
export const EMAIL_ORIGINAL = { ...base, heading: '#2563eb', headingend: '#7c3aed', button: '#4f46e5', button2: '#0f766e' };
export const EMAIL_SCHEMES = [['Original', EMAIL_ORIGINAL], ['Ocean', { ...base, heading: '#0369a1', headingend: '#0e7490', page: '#f0f9ff', button: '#0369a1', button2: '#475569' }], ['Emerald', { ...base, heading: '#047857', headingend: '#0f766e', page: '#ecfdf5', button: '#047857', button2: '#1d4ed8' }], ['Maroon', { ...base, heading: '#7f1d1d', headingend: '#9f1239', page: '#fdf2f4', button: '#9f1239', button2: '#57534e' }], ['Purple', { ...base, heading: '#6b21a8', headingend: '#a21caf', page: '#faf5ff', button: '#7e22ce', button2: '#475569' }], ['Saffron', { ...base, heading: '#c2410c', headingend: '#b45309', page: '#fff7ed', button: '#c2410c', button2: '#166534' }], ['Soft blue', { ...base, heading: '#dbeafe', headingend: '#e0e7ff', headingtext: '#1e3a8a', page: '#f8fafc', button: '#1d4ed8', button2: '#0f766e' }], ['Dark', { heading: '#1e1b4b', headingend: '#4338ca', headingtext: '#ffffff', page: '#0f172a', card: '#1e293b', text: '#f1f5f9', button: '#a5b4fc', button2: '#5eead4', buttontext: '#0f172a' }]];
export function emailColourErrors(d) {
  const e = {}; KEYS.forEach(k => { if (!hexOf(d[k])) e[k] = String(d[k] || '').trim() ? 'Enter a code such as #4338ca' : 'Choose a colour'; });
  PAIRS.forEach(([k, back]) => { if (e[k] || e[back]) return; const [x, y] = [light(hexOf(d[k])), light(hexOf(d[back]))].sort((p, q) => q - p); if ((x + 0.05) / (y + 0.05) < 3) e[k] = `Hard to read on: ${NAMES[back].toLowerCase()}`; });
  return e;
}
const same = (a, b) => KEYS.every(k => hexOf(a[k]) === hexOf(b[k]));
const nameOf = c => EMAIL_SCHEMES.find(s => same(s[1], c))?.[0] || 'My colours';
const band = c => `linear-gradient(120deg, ${c.heading}, ${c.headingend})`;

const T = ({ children, sx }) => <Typography component="div" sx={{ fontFamily: 'Segoe UI, Roboto, Arial, sans-serif !important', fontSize: '13px !important', lineHeight: '1.55 !important', letterSpacing: 0, ...sx }}>{children}</Typography>;
const Mail = memo(function Mail({ c, header }) {
  const button = (color, label) => <Box sx={{ bgcolor: color, color: c.buttontext, borderRadius: '9px', px: 1.75, py: 1 }}><T sx={{ fontWeight: 700, color: 'inherit' }}>{label}</T></Box>;
  return <Box data-testid="email-sheet" sx={{ bgcolor: c.page, borderRadius: '14px', p: { xs: 1.5, sm: 2.5 }, border: '1px solid #e2e8f0' }}><Box sx={{ bgcolor: c.card, borderRadius: '16px', overflow: 'hidden', boxShadow: '0 10px 26px rgba(15,23,42,.12)' }}>
    {header && <Box sx={{ background: band(c), px: 2.5, py: 2 }}><T sx={{ color: c.headingtext, fontWeight: 700, fontSize: '17px !important' }}>Your institution</T></Box>}
    <Box sx={{ px: 2.5, py: 2.25 }}><T sx={{ color: c.text }}>Dear Asha Rao,</T><T sx={{ color: c.text, mt: 1 }}>Thank you for registering for Bachelor of Commerce. Your application number is APP-1024.</T>
      <Stack direction="row" gap={1} flexWrap="wrap" sx={{ mt: 2 }}>{button(c.button, 'Log in')}{button(c.button2, 'Open application form')}</Stack></Box></Box></Box>;
});
function ColoursPopup({ value, header, all, onUse, onClose }) {
  const [d, setD] = useState(value || EMAIL_ORIGINAL), [every, setEvery] = useState(false), errors = emailColourErrors(d), bad = Object.keys(errors).length > 0;
  const colours = Object.fromEntries(KEYS.map(k => [k, hexOf(d[k]) || EMAIL_ORIGINAL[k]])), shown = useDeferredValue(JSON.stringify(colours)), sheet = useMemo(() => JSON.parse(shown), [shown]), change = useCallback((k, v) => setD(x => ({ ...x, [k]: v })), []);
  return <Popup maxWidth="lg" title="Email colours" note="Heading, message and buttons of the email" icon={PaletteOutlined} color={COLOR} onClose={onClose} actions={<><Button disabled={same(d, EMAIL_ORIGINAL)} startIcon={<RestartAlt />} onClick={() => setD(EMAIL_ORIGINAL)} sx={{ mr: 'auto', textTransform: 'none' }}>Original colours</Button><SaveActions disabled={bad} onClose={onClose} onSave={() => onUse(same(colours, EMAIL_ORIGINAL) ? null : colours, every)} label="Use these colours" color={COLOR} /></>}>
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1.2fr) minmax(0, 1fr)' }, gap: 3, alignItems: 'start' }}>
      <Stack gap={2.25} sx={{ minWidth: 0 }}>
        <Box><Typography sx={{ fontWeight: 800, mb: 1 }}>Ready colours</Typography><Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(118px, 1fr))', gap: 1 }}>{EMAIL_SCHEMES.map(([name, c]) => { const on = same(c, d); return <ButtonBase key={name} aria-pressed={on} onClick={() => setD(c)} sx={{ p: 1, borderRadius: '14px', border: '2px solid', borderColor: on ? COLOR : '#e6eaf2', bgcolor: on ? alpha(COLOR, 0.05) : '#fff', display: 'block', textAlign: 'left' }}><Box sx={{ p: 0.75, borderRadius: '8px', bgcolor: c.page, border: '1px solid rgba(15,23,42,.08)' }}><Box sx={{ borderRadius: '5px', overflow: 'hidden', bgcolor: c.card }}><Box sx={{ height: 14, background: band(c) }} /><Stack direction="row" gap={0.5} sx={{ p: 0.6 }}><Box sx={{ width: 22, height: 8, borderRadius: '3px', bgcolor: c.button }} /><Box sx={{ width: 22, height: 8, borderRadius: '3px', bgcolor: c.button2 }} /></Stack></Box></Box><Stack direction="row" alignItems="center" gap={0.5} sx={{ mt: 0.75 }}><Typography component="div" sx={{ fontSize: '12.5px !important', fontWeight: 700, flex: 1 }}>{name}</Typography>{on && <CheckCircle sx={{ fontSize: 16, color: COLOR }} />}</Stack></ButtonBase>; })}</Box></Box>
        {GROUPS.map(([title, list]) => <Box key={title}><Typography sx={{ fontWeight: 800, mb: 1 }}>{title}</Typography><Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, minmax(0, 1fr))' }, gap: 1.25 }}>{list.map(([k, name]) => <Swatch key={k} id={k} name={name} value={d[k]} error={errors[k]} onChange={change} />)}</Box></Box>)}
      </Stack>
      <Box sx={{ position: { md: 'sticky' }, top: 0, minWidth: 0 }}><Typography sx={{ fontWeight: 800, mb: 1.5 }}>Preview</Typography><Mail c={sheet} header={header} />
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>Colours you gave to words, tables or buttons inside the message stay as they are.</Typography>
        {all && <FormControlLabel sx={{ mt: 0.5 }} control={<Checkbox checked={every} onChange={e => setEvery(e.target.checked)} />} label={all} />}</Box>
    </Box>
  </Popup>;
}
export default function EmailColoursTile({ value, onChange, header = true, all, note, error }) {
  const [open, setOpen] = useState(false), c = value || EMAIL_ORIGINAL;
  return <Box><Stack direction="row" alignItems="center" gap={1.5} flexWrap="wrap" sx={{ p: 1.5, borderRadius: '16px', border: '1.5px solid', borderColor: error ? '#dc2626' : alpha(COLOR, 0.25), bgcolor: alpha(COLOR, 0.04) }}>
    <PaletteOutlined sx={{ color: COLOR }} /><Box sx={{ flex: 1, minWidth: 150 }}><Typography sx={{ fontWeight: 700, fontSize: 14 }}>Email colours: {nameOf(c)}</Typography><Typography variant="caption" color="text.secondary" component="div">{note}</Typography></Box>
    <Stack direction="row" gap={0.5} aria-hidden>{[band(c), c.card, c.button, c.button2].map((x, i) => <Box key={i} sx={{ width: i ? 24 : 48, height: 24, borderRadius: '7px', background: x, border: '1px solid rgba(15,23,42,.12)' }} />)}</Stack>
    <Button variant="outlined" size="small" onClick={() => setOpen(true)} sx={{ textTransform: 'none', borderRadius: '10px', bgcolor: '#fff' }}>Change email colours</Button></Stack>
    {error && <Typography role="alert" variant="body2" color="error" sx={{ mt: 0.5 }}>{error}</Typography>}
    {open && <ColoursPopup value={value} header={header} all={all} onClose={() => setOpen(false)} onUse={(colours, every) => { setOpen(false); onChange(colours, every); }} />}</Box>;
}
