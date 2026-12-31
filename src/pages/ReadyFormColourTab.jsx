// The Colours tab of a predesigned form: ready sets, own colours and a small picture of the form that changes at once.
import React, { memo, useCallback, useDeferredValue, useMemo } from 'react';
import { Box, Button, ButtonBase, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { ArrowForward, CheckCircle, LocationOnOutlined, PersonOutline, RestartAlt, SchoolOutlined } from '@mui/icons-material';
import { Swatch } from './Crm2PdfColours';
import { SECTIONS, sectionsOf } from './readyFormRules';
import { COLOUR_GROUPS, FORM_ORIGINAL, FORM_SCHEMES, bandOf, sameColours, usable } from './readyFormColours';

const COLOR = '#0f766e';
const T = ({ children, sx }) => <Typography component="div" sx={{ fontSize: '12.5px !important', lineHeight: '1.4 !important', color: 'inherit', ...sx }}>{children}</Typography>;
const Sample = memo(function Sample({ c, title, heading, sections }) {
  const mix = n => `color-mix(in srgb, ${c.text} ${n}%, ${c.card})`, field = (l, v) => <Box sx={{ border: `1.5px solid ${mix(22)}`, borderRadius: '9px', px: 1.25, py: 0.75, bgcolor: mix(3) }}><T sx={{ fontSize: '10px !important', color: mix(72) }}>{l}</T><T sx={{ fontWeight: 600 }}>{v}</T></Box>;
  const head = (Icon, l) => <Stack direction="row" gap={1} alignItems="center" sx={{ mb: 1.25 }}><Box sx={{ width: 28, height: 28, borderRadius: '9px', display: 'grid', placeItems: 'center', color: c.button, bgcolor: alpha(c.button, 0.14) }}><Icon sx={{ fontSize: 17 }} /></Box><T sx={{ fontWeight: 800, fontSize: '14px !important' }}>{l}</T></Stack>, card = { bgcolor: c.card, color: c.text, borderRadius: '14px', p: 1.75, border: `1px solid ${mix(12)}` };
  const body = {
    details: [PersonOutline, <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>{field('Full name', 'Asha Rao')}{field('Mobile number', '98765 43210')}</Box>],
    program: [SchoolOutlined, <Stack direction="row" gap={1}>{['UG', 'PG', 'Diploma'].map((x, i) => <Box key={x} sx={{ px: 1.5, py: 0.6, borderRadius: '9px', border: `1.5px solid ${i ? mix(22) : c.button}`, bgcolor: i ? mix(3) : c.button, color: i ? c.text : c.buttontext }}><T sx={{ fontWeight: 700 }}>{x}</T></Box>)}</Stack>],
    place: [LocationOnOutlined, <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>{field('State', 'Gujarat')}{field('City', 'Anand')}</Box>]
  };
  return <Box data-testid="form-sample" sx={{ bgcolor: c.page, borderRadius: '18px', p: 1.75, border: '1px solid #e2e8f0' }}><Stack gap={1.25}>
    <Box sx={{ background: bandOf(c), color: c.headingtext, borderRadius: '14px', px: 2, py: 2 }}><T sx={{ opacity: 0.88, fontSize: '11px !important' }}>Your institution</T><T sx={{ fontWeight: 800, fontSize: '18px !important' }}>{title || 'Admission enquiry'}</T>{heading && <T sx={{ opacity: 0.92 }}>{heading.slice(0, 90)}</T>}</Box>
    {sectionsOf(sections).map((k, i) => <Box key={k} sx={card}>{head(body[k][0], `${i + 1}. ${SECTIONS.find(s => s[0] === k)[1]}`)}{body[k][1]}</Box>)}
    <Stack direction="row" alignItems="center" gap={0.75} sx={{ alignSelf: 'flex-end', bgcolor: c.button, color: c.buttontext, borderRadius: '11px', px: 2, py: 1 }}><T sx={{ fontWeight: 800 }}>Submit enquiry</T><ArrowForward sx={{ fontSize: 16 }} /></Stack></Stack></Box>;
});
export default function ReadyFormColours({ value, errors, title, heading, sections, onChange }) {
  const d = value || FORM_ORIGINAL, change = useCallback((k, v) => onChange({ ...d, [k]: v }), [d, onChange]), shown = useDeferredValue(JSON.stringify(usable(d))), c = useMemo(() => JSON.parse(shown), [shown]);
  return <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1.15fr) minmax(0, 1fr)' }, gap: 3, alignItems: 'start' }}><Stack gap={2.25} sx={{ minWidth: 0 }}>
    <Box><Stack direction="row" alignItems="center" sx={{ mb: 1 }}><Typography sx={{ fontWeight: 800, flex: 1 }}>Ready colours</Typography><Button size="small" startIcon={<RestartAlt />} disabled={sameColours(d, FORM_ORIGINAL)} onClick={() => onChange(null)} sx={{ textTransform: 'none' }}>Original colours</Button></Stack>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(104px, 1fr))', gap: 1 }}>{FORM_SCHEMES.map(([name, s]) => { const on = sameColours(s, d); return <ButtonBase key={name} aria-pressed={on} onClick={() => onChange(s)} sx={{ p: 1, display: 'block', textAlign: 'left', borderRadius: '14px', border: '2px solid', borderColor: on ? COLOR : '#e6eaf2', bgcolor: on ? alpha(COLOR, 0.05) : '#fff' }}><Box sx={{ p: 0.6, borderRadius: '8px', bgcolor: s.page, border: '1px solid rgba(15,23,42,.08)' }}><Box sx={{ height: 16, borderRadius: '5px', background: bandOf(s) }} /><Stack direction="row" justifyContent="flex-end" sx={{ mt: 0.5, p: 0.5, borderRadius: '5px', bgcolor: s.card }}><Box sx={{ width: 26, height: 8, borderRadius: '3px', bgcolor: s.button }} /></Stack></Box><Stack direction="row" alignItems="center" sx={{ mt: 0.75 }}><Typography component="div" sx={{ flex: 1, fontSize: '12.5px !important', fontWeight: 700 }}>{name}</Typography>{on && <CheckCircle sx={{ fontSize: 16, color: COLOR }} />}</Stack></ButtonBase>; })}</Box></Box>
    {COLOUR_GROUPS.map(([label, list]) => <Box key={label}><Typography sx={{ fontWeight: 800, mb: 1 }}>{label}</Typography><Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.25 }}>{list.map(([k, name]) => <Swatch key={k} id={k} name={name} value={d[k]} error={errors[k]} onChange={change} />)}</Box></Box>)}</Stack>
    <Box sx={{ position: { md: 'sticky' }, top: 0, minWidth: 0 }}><Typography sx={{ fontWeight: 800, mb: 1 }}>Preview</Typography><Sample c={c} title={title} heading={heading} sections={sections} /><Typography variant="body2" color="text.secondary" sx={{ mt: 1.25 }}>These colours are for the form page. The email has its own colours in the Email tab.</Typography></Box></Box>;
}
