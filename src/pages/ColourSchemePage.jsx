// Settings > Colour scheme: a card for each part of the software. Click a card to change its colours beside a live preview.
import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Box, Button, ButtonBase, Chip, CircularProgress, LinearProgress, Snackbar, Stack, Switch, TextField } from '@mui/material';
import { AssignmentOutlined, AutoFixHighOutlined, CheckRounded, ColorLensOutlined, LoginOutlined, PaletteOutlined, PrintOutlined, ReceiptLongOutlined, RestartAltRounded, SaveOutlined, SpaceDashboardOutlined, TableChartOutlined, ViewDayOutlined } from '@mui/icons-material';
import ep1 from '../api/ep1';
import global1 from './global1';
import { Page, HeroButton, problem } from './OnboardingKit';
import { Popup, T } from './FeesReportParts';
import { defaultColourScheme, getStoredColourScheme, persistColourScheme } from '../utils/colourScheme';
import { SECTIONS, contrast, isColour, sectionErrors } from '../utils/colourSkin';

const BASE = { key: 'base', title: 'App and menu', note: 'Top bar, left menu, page background, cards and buttons', pairs: [], fields: [
  ['appBarStart', 'Top bar colour 1'], ['appBarEnd', 'Top bar colour 2'], ['appBarText', 'Top bar text'], ['drawerBg', 'Left menu background'], ['drawerText', 'Left menu text'], ['drawerActive', 'Left menu icons'],
  ['pageBgStart', 'Page background, top'], ['pageBgEnd', 'Page background, bottom'], ['cardBg', 'Card background'], ['primary', 'Main button'], ['buttonText', 'Button text'], ['secondary', 'Second colour'], ['accent', 'Accent colour'],
  ['border', 'Borders'], ['text', 'Text'], ['mutedText', 'Light text']
].map(([k, l]) => [k, l, defaultColourScheme[k]]) };
export const PARTS = [BASE, ...SECTIONS];
const ICON = { base: SpaceDashboardOutlined, banner: ViewDayOutlined, table: TableChartOutlined, form: AssignmentOutlined, lead: LoginOutlined, receipt: ReceiptLongOutlined, print: PrintOutlined };
const mix = (a, b, w) => `#${[1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - w) + parseInt(b.slice(i, i + 2), 16) * w).toString(16).padStart(2, '0')).join('')}`;
// Darkens a colour until white text on it is easy to read.
const strong = c => { let out = c; for (let i = 0; i < 12 && contrast(out, '#ffffff') < 4.5; i++) out = mix(out, '#000000', 0.12); return out; };
// A whole scheme from two colours, used by the ready schemes and by "Make a scheme from two colours".
export function schemeFrom(name, one, two) {
  const a = strong(one), b = strong(two), deep = mix(a, '#0b1020', 0.45), soft = mix(a, '#ffffff', 0.9), pale = mix(a, '#ffffff', 0.96), line = mix(a, '#ffffff', 0.78);
  const skin = k => ({ [`${k}On`]: true, [`${k}BannerStart`]: deep, [`${k}BannerEnd`]: b, [`${k}BannerText`]: '#ffffff', [`${k}Main`]: a, [`${k}Button`]: a, [`${k}ButtonText`]: '#ffffff', [`${k}Page`]: pale, [`${k}Card`]: '#ffffff', [`${k}Field`]: mix(a, '#ffffff', 0.97), [`${k}FieldBorder`]: line, [`${k}Label`]: '#475569', [`${k}Text`]: '#0f172a' });
  const paper = (k, solid) => ({ [`${k}On`]: true, [`${k}Main`]: a, [`${k}HeadBg`]: solid ? a : soft, [`${k}HeadText`]: solid ? '#ffffff' : deep, [`${k}Box`]: pale, [`${k}Border`]: line, [`${k}Text`]: '#0f172a' });
  return { name, appBarStart: soft, appBarEnd: '#ffffff', appBarText: '#1f2a44', drawerBg: pale, drawerText: '#1f2a44', drawerActive: a, pageBgStart: pale, pageBgEnd: '#ffffff', cardBg: '#ffffff', primary: a, secondary: b, accent: '#ff7a45', border: line, text: '#263044', mutedText: '#64748b', buttonText: '#ffffff',
    bannerOn: true, bannerStart: deep, bannerEnd: b, bannerText: '#ffffff', tableOn: true, tableHeadBg: soft, tableHeadText: deep, tableStripe: pale, tableHover: mix(a, '#ffffff', 0.92), tableBorder: line, ...skin('form'), ...skin('lead'), ...paper('receipt', true), ...paper('print', false) };
}
const READY = [['Royal blue', '#1d4ed8', '#4f46e5'], ['Emerald', '#047857', '#0d9488'], ['Maroon', '#9f1239', '#be123c'], ['Violet', '#6d28d9', '#a21caf'], ['Ocean', '#0e7490', '#0369a1'], ['Saffron', '#c2410c', '#b45309'], ['Slate', '#334155', '#475569']];
const pick = (part, scheme) => Object.fromEntries([...(part.on ? [part.on] : []), ...part.fields.map(f => f[0])].map(k => [k, scheme[k]]));

/* ---------- small pictures of each part ---------- */
const Bar = ({ c, w = '60%', h = 6, sx }) => <Box sx={{ width: w, height: h, borderRadius: 4, bgcolor: c, ...sx }} />;
const Table = ({ head, ink, stripe, line, text = '#475569', rows = [['Asha Kumar', 'B.Sc Physics', '45,000'], ['Bharat Rao', 'B.Com', '38,500'], ['Esha Shah', 'BCA', '52,000']], small }) => <Box sx={{ border: `1px solid ${line}`, borderRadius: small ? '8px' : '12px', overflow: 'hidden', fontSize: small ? 9 : 13 }}>
  {[['Student', 'Program', 'Amount'], ...rows].map((r, i) => <Box key={r[0]} sx={{ display: 'grid', gridTemplateColumns: '1.3fr 1.2fr .8fr', px: small ? 0.9 : 1.5, py: small ? 0.45 : 1, bgcolor: i ? (i % 2 ? '#fff' : stripe) : head, color: i ? text : ink, fontWeight: i ? 500 : 800, borderTop: i ? `1px solid ${line}` : 0 }}>{r.map((c, j) => <Box key={c} sx={{ textAlign: j === 2 ? 'right' : 'left' }}>{c}</Box>)}</Box>)}
</Box>;
const Strip = ({ a, b, ink, title, sub, small }) => <Box sx={{ p: small ? 1 : 2, borderRadius: small ? '9px' : '16px', color: ink, background: `linear-gradient(120deg, ${a}, ${b})` }}><Box sx={{ fontWeight: 800, fontSize: small ? 11 : 18 }}>{title}</Box><Box sx={{ fontSize: small ? 8.5 : 13, opacity: 0.9 }}>{sub}</Box></Box>;
function Skin({ s, k, small }) {
  const v = n => s[k + n], login = k === 'lead', pad = small ? 0.9 : 2;
  const Field = ({ label, value }) => <Box sx={{ mb: small ? 0.6 : 1.5 }}><Box sx={{ fontSize: small ? 8 : 12.5, fontWeight: 600, color: v('Label'), mb: 0.25 }}>{label}</Box><Box sx={{ px: small ? 0.7 : 1.5, py: small ? 0.3 : 1, borderRadius: small ? '5px' : '10px', bgcolor: v('Field'), border: `1px solid ${v('FieldBorder')}`, fontSize: small ? 8 : 13.5, color: '#334155' }}>{value}</Box></Box>;
  return <Box sx={{ bgcolor: v('Page'), p: small ? 0.8 : 2, borderRadius: small ? '10px' : '16px' }}>
    <Strip small={small} a={v('BannerStart')} b={v('BannerEnd')} ink={v('BannerText')} title={login ? 'Welcome back' : 'Admission application'} sub={login ? 'Log in to follow your application' : 'Academic year 2027-28'} />
    <Box sx={{ mt: small ? 0.7 : 1.5, p: pad, bgcolor: v('Card'), borderRadius: small ? '9px' : '16px', boxShadow: '0 6px 18px rgba(15,23,42,.06)' }}>
      {!small && <><Stack direction="row" gap={0.75} sx={{ mb: 1.5 }}>{(login ? ['Overview', 'Documents', 'Payments'] : ['1 Program', '2 About you', '3 Documents']).map((t, i) => <Box key={t} sx={{ px: 1.25, py: 0.5, borderRadius: 9, fontSize: 12, fontWeight: 700, border: `1.5px solid ${i ? v('FieldBorder') : v('Main')}`, color: i ? v('Label') : v('Main') }}>{t}</Box>)}</Stack><Box sx={{ fontWeight: 800, fontSize: 16, color: v('Text'), mb: 1.25 }}>{login ? 'Log in' : 'About you'}</Box></>}
      <Field label={login ? 'Email' : 'Full name'} value={login ? 'asha@example.com' : 'Asha Kumar'} />{!small && <Field label={login ? 'Password' : 'Mobile'} value={login ? '••••••••' : '98765 43210'} />}
      <Box sx={{ display: 'inline-block', px: small ? 1.2 : 2.5, py: small ? 0.35 : 1, borderRadius: small ? '6px' : '12px', bgcolor: v('Button'), color: v('ButtonText'), fontWeight: 700, fontSize: small ? 8.5 : 13.5 }}>{login ? 'Log in' : 'Next'}</Box>
    </Box>
  </Box>;
}
function Paper({ s, k, small }) {
  const v = n => s[k + n], receipt = k === 'receipt';
  return <Box sx={{ bgcolor: '#e2e8f0', p: small ? 0.9 : 2, borderRadius: small ? '10px' : '16px' }}><Box sx={{ bgcolor: '#fff', color: v('Text'), p: small ? 1 : 2.5, fontSize: small ? 8.5 : 13, boxShadow: '0 4px 14px rgba(15,23,42,.12)' }}>
    <Box sx={{ borderBottom: `${small ? 2 : 3}px solid ${v('Main')}`, pb: small ? 0.5 : 1, mb: small ? 0.6 : 1.25 }}><b>Your institution</b>{!small && <Box sx={{ fontSize: 12 }}>College Road, Kolkata</Box>}</Box>
    <Box sx={{ color: v('Main'), fontWeight: 800, fontSize: small ? 9.5 : 16, mb: small ? 0.6 : 1 }}>{receipt ? 'FEE RECEIPT' : 'Student list'}</Box>
    <Table small={small} head={v('HeadBg')} ink={v('HeadText')} stripe="#fff" line={v('Border')} text={v('Text')} rows={small ? [['Asha Kumar', 'B.Sc Physics', '45,000']] : undefined} />
    <Box sx={{ mt: small ? 0.6 : 1.25, p: small ? 0.5 : 1.25, bgcolor: v('Box'), border: `1px solid ${v('Border')}`, fontWeight: 700, textAlign: 'right' }}>{receipt ? 'Total paid ₹1,35,500' : 'Total 1,35,500'}</Box>
  </Box></Box>;
}
export const Preview = memo(function Preview({ part, scheme: s, small }) {
  if (part === 'banner') return <Box sx={{ bgcolor: '#f1f5f9', p: small ? 1 : 2, borderRadius: small ? '10px' : '16px' }}><Strip small={small} a={s.bannerStart} b={s.bannerEnd} ink={s.bannerText} title="Faculty dashboard" sub="You have 3 classes today" /><Stack direction="row" gap={1} sx={{ mt: 1 }}>{[1, 2, 3].map(i => <Box key={i} sx={{ flex: 1, bgcolor: '#fff', borderRadius: small ? '7px' : '12px', p: small ? 0.8 : 1.5 }}><Bar c="#cbd5e1" /><Bar c="#e2e8f0" w="85%" sx={{ mt: 0.6 }} /></Box>)}</Stack></Box>;
  if (part === 'table') return <Box sx={{ bgcolor: '#f1f5f9', p: small ? 1 : 2, borderRadius: small ? '10px' : '16px' }}><Table small={small} head={s.tableHeadBg} ink={s.tableHeadText} stripe={s.tableStripe} line={s.tableBorder} />{!small && <Box sx={{ mt: 1, px: 1.5, py: 1, borderRadius: '10px', bgcolor: s.tableHover, fontSize: 12.5, color: '#475569' }}>A row looks like this under the mouse</Box>}</Box>;
  if (part === 'form' || part === 'lead') return <Skin s={s} k={part} small={small} />;
  if (part === 'receipt' || part === 'print') return <Paper s={s} k={part} small={small} />;
  return <Box sx={{ borderRadius: small ? '10px' : '16px', overflow: 'hidden', border: `1px solid ${s.border}`, fontSize: small ? 8.5 : 13 }}>
    <Box sx={{ px: small ? 1 : 2, py: small ? 0.6 : 1.25, background: `linear-gradient(135deg, ${s.appBarStart}, ${s.appBarEnd})`, color: s.appBarText, fontWeight: 800 }}>Top bar</Box>
    <Box sx={{ display: 'flex', background: `linear-gradient(180deg, ${s.pageBgStart}, ${s.pageBgEnd})` }}>
      <Box sx={{ width: '30%', p: small ? 0.8 : 1.5, bgcolor: s.drawerBg, color: s.drawerText }}>{['Dashboard', 'Admission', 'Fees'].map(m => <Stack key={m} direction="row" gap={0.6} alignItems="center" sx={{ py: small ? 0.25 : 0.75 }}><Box sx={{ width: small ? 6 : 10, height: small ? 6 : 10, borderRadius: '3px', bgcolor: s.drawerActive }} />{m}</Stack>)}</Box>
      <Box sx={{ flex: 1, p: small ? 0.9 : 2 }}><Box sx={{ p: small ? 0.8 : 1.75, bgcolor: s.cardBg, border: `1px solid ${s.border}`, borderRadius: small ? '7px' : '12px' }}><Box sx={{ color: s.text, fontWeight: 800 }}>Students</Box><Box sx={{ color: s.mutedText }}>1,245 this year</Box><Stack direction="row" gap={0.75} sx={{ mt: small ? 0.5 : 1.25 }}><Box sx={{ px: small ? 0.8 : 1.75, py: small ? 0.2 : 0.75, borderRadius: '8px', bgcolor: s.primary, color: s.buttonText, fontWeight: 700 }}>Save</Box><Box sx={{ width: small ? 14 : 30, borderRadius: '8px', bgcolor: s.secondary }} /><Box sx={{ width: small ? 14 : 30, borderRadius: '8px', bgcolor: s.accent }} /></Stack></Box></Box>
    </Box>
  </Box>;
});

const Swatch = memo(function Swatch({ name, label, value, error, disabled, onChange }) {
  return <Stack direction="row" gap={1.25} alignItems="flex-start">
    <Box component="label" sx={{ position: 'relative', width: 40, height: 40, borderRadius: '12px', flexShrink: 0, bgcolor: isColour(value) ? value : '#fff', border: '2px solid #fff', boxShadow: `0 0 0 1.5px ${error ? '#dc2626' : '#cbd5e1'}`, cursor: disabled ? 'default' : 'pointer', opacity: disabled ? 0.5 : 1 }}>
      <Box component="input" type="color" aria-label={`${label} picker`} disabled={disabled} value={isColour(value) ? value : '#ffffff'} onChange={e => onChange(name, e.target.value)} sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, cursor: 'inherit' }} />
    </Box>
    <TextField fullWidth size="small" label={label} value={value} disabled={disabled} error={!!error} helperText={error} onChange={e => onChange(name, e.target.value.trim())} inputProps={{ maxLength: 7, spellCheck: false, 'aria-label': label }} />
  </Stack>;
});

export function PartPopup({ part, scheme, onClose, onSave }) {
  const [draft, setDraft] = useState(() => ({ ...pick(part, scheme), ...(part.on && !scheme[part.on] ? { [part.on]: true } : {}) })), [busy, setBusy] = useState(false), [failed, setFailed] = useState(null);
  const change = useCallback((k, v) => { setFailed(null); setDraft(d => ({ ...d, [k]: v })); }, []), errors = useMemo(() => ({ ...(failed?.errors || {}), ...sectionErrors(part, draft) }), [part, draft, failed]);
  // The preview keeps the last real colour while a code is being typed.
  const [shown, setShown] = useState({ ...scheme, ...draft }); useEffect(() => { setShown(s => ({ ...s, ...Object.fromEntries(Object.entries(draft).filter(([, v]) => typeof v === 'boolean' || isColour(v))) })); }, [draft]);
  const off = part.on && !draft[part.on], bad = Object.keys(errors).length > 0;
  const save = async () => { setBusy(true); setFailed(null); try { await onSave(draft, `${part.title} colours saved`); onClose(); } catch (e) { setFailed(problem(e)); setBusy(false); } };
  return <Popup open onClose={busy ? undefined : onClose} width="lg" icon={ICON[part.key]} color="#4f46e5" title={part.title} subtitle={part.note} actions={<>
    <Button startIcon={<RestartAltRounded />} disabled={busy} onClick={() => setDraft(d => ({ ...d, ...Object.fromEntries(part.fields.map(f => [f[0], f[2]])) }))} sx={{ mr: 'auto' }}>Starting colours</Button>
    <Button onClick={onClose} disabled={busy}>Cancel</Button><Button variant="contained" startIcon={busy ? <CircularProgress size={16} color="inherit" /> : <SaveOutlined />} disabled={busy || bad} onClick={save}>Save and apply</Button></>}>
    <Stack spacing={2}>
      {failed && <Alert severity="error">{failed.message}</Alert>}
      {part.on && <Box component="label" sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 1.25, borderRadius: '14px', bgcolor: off ? '#f1f5f9' : '#ecfdf5', cursor: 'pointer' }}><Switch checked={!off} color="success" onChange={e => change(part.on, e.target.checked)} inputProps={{ 'aria-label': `Use my colours for ${part.title.toLowerCase()}` }} /><Box><T bold size={14.5}>{off ? 'Off: every page keeps its own colours' : 'On: these colours are used everywhere'}</T>{off && <T muted size={12.5}>Switch it on to choose colours.</T>}</Box></Box>}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1.15fr) minmax(0, 1fr)' }, gap: 2.5 }}>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.75, alignContent: 'start', pt: 0.75 }}>{part.fields.map(([k, label]) => <Swatch key={k} name={k} label={label} value={draft[k]} error={errors[k]} disabled={off || busy} onChange={change} />)}</Box>
        <Box sx={{ opacity: off ? 0.45 : 1, position: { md: 'sticky' }, top: 0, alignSelf: 'start' }}><T muted size={12.5} bold sx={{ mb: 1 }}>Live preview</T><Preview part={part.key} scheme={shown} /></Box>
      </Box>
    </Stack>
  </Popup>;
}

function ReadyPopup({ start, onClose, onSave }) {
  const [name, setName] = useState(start?.[0] || 'My colours'), [one, setOne] = useState(start?.[1] || '#1d4ed8'), [two, setTwo] = useState(start?.[2] || '#7c3aed'), [busy, setBusy] = useState(false), [failed, setFailed] = useState(null);
  const errors = { ...(name.trim() ? {} : { name: 'Enter a name' }), ...(isColour(one) ? {} : { one: 'Write the colour like #1d4ed8' }), ...(isColour(two) ? {} : { two: 'Write the colour like #1d4ed8' }) }, bad = Object.keys(errors).length > 0;
  const scheme = useMemo(() => (isColour(one) && isColour(two) ? schemeFrom(name.trim(), one, two) : null), [name, one, two]);
  const set = useCallback((k, v) => { setFailed(null); (k === 'one' ? setOne : setTwo)(v); }, []);
  const save = async () => { setBusy(true); try { await onSave(scheme, `${name.trim()} is now used everywhere`); onClose(); } catch (e) { setFailed(problem(e)); setBusy(false); } };
  return <Popup open onClose={busy ? undefined : onClose} width="lg" icon={AutoFixHighOutlined} color="#7c3aed" title={start ? `Use ${start[0]}?` : 'Make a scheme from two colours'} subtitle="All the parts get matching colours, with text that is easy to read" actions={<><Button onClick={onClose} disabled={busy}>Cancel</Button><Button variant="contained" startIcon={busy ? <CircularProgress size={16} color="inherit" /> : <CheckRounded />} disabled={busy || bad} onClick={save}>Use everywhere</Button></>}>
    <Stack spacing={2}>
      {failed && <Alert severity="error">{failed.message}</Alert>}
      <Alert severity="warning">This replaces the colours of all the parts, for everyone in your institution. You can still change each part afterwards.</Alert>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr 1fr' }, gap: 1.75 }}><TextField size="small" label="Scheme name" value={name} error={!!errors.name} helperText={errors.name} onChange={e => setName(e.target.value)} inputProps={{ maxLength: 60, 'aria-label': 'Scheme name' }} /><Swatch name="one" label="First colour" value={one} error={errors.one} disabled={busy} onChange={set} /><Swatch name="two" label="Second colour" value={two} error={errors.two} disabled={busy} onChange={set} /></Box>
      {scheme && <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(3, 1fr)' }, gap: 1.5 }}>{['banner', 'table', 'form', 'lead', 'receipt', 'print'].map(k => <Preview key={k} part={k} scheme={scheme} small />)}</Box>}
    </Stack>
  </Popup>;
}

const PartCard = memo(function PartCard({ part, scheme, onOpen }) {
  const Icon = ICON[part.key], on = !part.on || scheme[part.on];
  return <ButtonBase onClick={() => onOpen(part)} aria-label={`${part.title}: change colours`} sx={{ display: 'flex', flexDirection: 'column', alignItems: 'stretch', textAlign: 'left', p: 2, borderRadius: '22px', bgcolor: '#fff', border: '1px solid #e6eaf2', boxShadow: '0 10px 28px rgba(15,23,42,.05)', transition: 'transform .18s, box-shadow .18s', '&:hover': { transform: 'translateY(-3px)', boxShadow: '0 18px 38px rgba(15,23,42,.12)' }, '&:focus-visible': { outline: '3px solid #6366f1' } }}>
    <Box sx={{ minHeight: 178, display: 'flex', flexDirection: 'column', justifyContent: 'center', opacity: on ? 1 : 0.5 }}><Preview part={part.key} scheme={scheme} small /></Box>
    <Stack direction="row" gap={1.25} alignItems="center" sx={{ mt: 1.75 }}><Box sx={{ width: 38, height: 38, borderRadius: '12px', display: 'grid', placeItems: 'center', bgcolor: '#eef2ff', color: '#4f46e5', flexShrink: 0 }}><Icon fontSize="small" /></Box><Box sx={{ flex: 1, minWidth: 0 }}><T bold size={15.5}>{part.title}</T><T muted size={12.5}>{part.note}</T></Box></Stack>
    <Stack direction="row" gap={0.6} alignItems="center" sx={{ mt: 1.5 }}><Chip size="small" label={on ? 'Your colours' : "Each page's own colours"} sx={{ fontWeight: 700, bgcolor: on ? '#dcfce7' : '#f1f5f9', color: on ? '#166534' : '#475569' }} /><Box sx={{ flex: 1 }} />{on && [...new Set(part.fields.map(f => scheme[f[0]]))].slice(0, 5).map(c => <Box key={c} sx={{ width: 16, height: 16, borderRadius: '50%', bgcolor: c, border: '1px solid rgba(15,23,42,.15)' }} />)}</Stack>
  </ButtonBase>;
});

export default function ColourSchemePage() {
  const [scheme, setScheme] = useState(() => getStoredColourScheme()), [loading, setLoading] = useState(true), [error, setError] = useState(''), [open, setOpen] = useState(null), [ready, setReady] = useState(null), [toast, setToast] = useState('');
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { const r = await ep1.get('/api/v2/colour-scheme', { params: { colid: global1.colid } }); if (r.data?.data) setScheme(persistColourScheme(r.data.data)); } catch (e) { setError(problem(e).message || 'Unable to load the colour scheme'); } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const save = useCallback(async (changes, message) => { const r = await ep1.post('/api/v2/colour-scheme', changes, { headers: { Authorization: `Bearer ${global1.token}` } }); setScheme(persistColourScheme(r.data.data)); setToast(message); }, []);
  const reset = useMemo(() => ['Starting colours', null, null], []), close = useCallback(() => { setOpen(null); setReady(null); }, []);
  return <><Page group="Settings" title="Colour scheme" subtitle={`${scheme.name || 'Your colours'} is in use. Click a card to change its colours.`} icon={PaletteOutlined} hero="linear-gradient(120deg, #1d4ed8, #4f46e5 48%, #7c3aed)" actions={<><HeroButton startIcon={<RestartAltRounded />} disabled={loading} onClick={() => setReady(reset)}>Starting colours</HeroButton><HeroButton solid color="#4338ca" startIcon={<AutoFixHighOutlined />} disabled={loading} onClick={() => setReady([])}>Make from two colours</HeroButton></>}>
    {loading && <LinearProgress sx={{ borderRadius: 4 }} />}
    {error && <Alert severity="error" action={<Button color="inherit" onClick={load}>Try again</Button>}>{error}</Alert>}
    <Box sx={{ p: 2, borderRadius: '22px', bgcolor: '#fff', border: '1px solid #e6eaf2' }}><Stack direction="row" gap={1} alignItems="center" sx={{ mb: 1.25 }}><ColorLensOutlined sx={{ color: '#4f46e5' }} /><T bold size={15.5}>Ready schemes</T><T muted size={13}>One click colours every part to match</T></Stack>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 1.25 }}>{READY.map(r => <ButtonBase key={r[0]} disabled={loading} onClick={() => setReady(r)} aria-label={`Use ${r[0]}`} sx={{ display: 'block', textAlign: 'left', borderRadius: '16px', overflow: 'hidden', border: '2px solid', borderColor: scheme.name === r[0] ? '#4f46e5' : '#e6eaf2', bgcolor: '#fff !important', '&:hover': { borderColor: '#a5b4fc' } }}><Box sx={{ height: 46, background: `linear-gradient(120deg, ${mix(r[1], '#0b1020', 0.45)}, ${r[2]})` }} /><Stack direction="row" alignItems="center" sx={{ px: 1.25, py: 0.9 }}><T bold size={13.5} sx={{ flex: 1 }}>{r[0]}</T>{scheme.name === r[0] && <CheckRounded sx={{ fontSize: 18, color: '#4f46e5' }} />}</Stack></ButtonBase>)}</Box></Box>
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(3, 1fr)', xl: 'repeat(4, 1fr)' }, gap: 2 }}>{PARTS.map(p => <PartCard key={p.key} part={p} scheme={scheme} onOpen={loading ? () => {} : setOpen} />)}</Box>
  </Page>
    {open && <PartPopup part={open} scheme={scheme} onClose={close} onSave={save} />}
    {ready && (ready === reset ? <ResetPopup onClose={close} onSave={save} /> : <ReadyPopup start={ready.length ? ready : null} onClose={close} onSave={save} />)}
    <Snackbar open={!!toast} autoHideDuration={4000} onClose={() => setToast('')} message={toast} /></>;
}
function ResetPopup({ onClose, onSave }) {
  const [busy, setBusy] = useState(false), [failed, setFailed] = useState('');
  const save = async () => { setBusy(true); try { await onSave(defaultColourScheme, 'The starting colours are back'); onClose(); } catch (e) { setFailed(problem(e).message); setBusy(false); } };
  return <Popup open onClose={busy ? undefined : onClose} width="sm" icon={RestartAltRounded} color="#b45309" title="Go back to the starting colours?" actions={<><Button onClick={onClose} disabled={busy}>Cancel</Button><Button variant="contained" color="warning" disabled={busy} onClick={save}>Use starting colours</Button></>}>{failed && <Alert severity="error" sx={{ mb: 1.5 }}>{failed}</Alert>}<T size={14.5}>The app and menu go back to light blue. Banners, tables, forms, lead login, receipts and printed documents go back to their own colours.</T></Popup>;
}
