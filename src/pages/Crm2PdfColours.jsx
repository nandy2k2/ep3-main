// CRM 2 Admin Dashboard 2 > Form setup > Application forms > Form PDF colours: the colours of the filled application form that
// goes with emails as a PDF. One set for the institution. Also opened from the Attachments of an email. Rules are the same as
// services/applicationPdfColours.js; the sample PDF is made on the server, exactly like the attachment.
import React, { memo, useDeferredValue, useState } from 'react';
import { Alert, Avatar, Box, Button, ButtonBase, Card, CardActionArea, CircularProgress, InputBase, Skeleton, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { ArrowForward, CheckCircle, PaletteOutlined, PictureAsPdfOutlined, RestartAlt } from '@mui/icons-material';
import ep1 from '../api/ep1';
import { Failed, Pill, Popup, SaveActions, auth, msg, useLoad } from './Crm2CampusVisitScreens';

const URL = '/api/v2/crm2-form-setup/pdf-colours', COLOR = '#7c3aed';
const GROUPS = [['Headings', [['institution', 'Institution name'], ['accent', 'Form title and top line']]], ['Sections', [['section', 'Section heading'], ['sectiontext', 'Text on section heading']]], ['Tables', [['table', 'Table heading'], ['tabletext', 'Text on table heading']]], ['Answers', [['label', 'Labels'], ['value', 'Answers']]]];
const NAMES = Object.fromEntries(GROUPS.flatMap(g => g[1])), KEYS = Object.keys(NAMES), PAIRS = [['institution'], ['accent'], ['sectiontext', 'section'], ['tabletext', 'table'], ['label'], ['value']];
const ink = { institution: '#0f172a', sectiontext: '#ffffff', tabletext: '#ffffff', label: '#64748b', value: '#0f172a' };
export const SCHEMES = [['Indigo', { ...ink, accent: '#4338ca', section: '#4338ca', table: '#64748b' }], ['Ocean', { ...ink, institution: '#0c4a6e', accent: '#0369a1', section: '#0369a1', table: '#475569' }], ['Emerald', { ...ink, institution: '#064e3b', accent: '#047857', section: '#047857', table: '#4b5563' }], ['Maroon', { ...ink, institution: '#7f1d1d', accent: '#9f1239', section: '#9f1239', table: '#78716c' }], ['Purple', { ...ink, institution: '#3b0764', accent: '#7e22ce', section: '#7e22ce', table: '#6b7280' }], ['Saffron', { ...ink, institution: '#7c2d12', accent: '#c2410c', section: '#c2410c', table: '#78716c' }], ['Soft blue', { ...ink, institution: '#1e3a8a', accent: '#1d4ed8', section: '#dbeafe', sectiontext: '#1e3a8a', table: '#eff6ff', tabletext: '#1e40af' }], ['Black and white', { ...ink, institution: '#000000', accent: '#000000', section: '#e5e7eb', sectiontext: '#000000', table: '#f3f4f6', tabletext: '#000000', label: '#4b5563', value: '#000000' }]];
export const hexOf = v => { const m = /^#?([\da-f]{3}|[\da-f]{6})$/i.exec(String(v || '').trim()); return m ? `#${(m[1].length === 3 ? [...m[1]].map(x => x + x).join('') : m[1]).toLowerCase()}` : ''; };
export const light = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((t, c, i) => t + c * [0.2126, 0.7152, 0.0722][i], 0);
export function colourErrors(d) {
  const e = {}; KEYS.forEach(k => { if (!hexOf(d[k])) e[k] = String(d[k] || '').trim() ? 'Enter a code such as #4338ca' : 'Choose a colour'; });
  PAIRS.forEach(([k, back]) => { if (e[k] || (back && e[back])) return; const [x, y] = [light(hexOf(d[k])), back ? light(hexOf(d[back])) : 1].sort((p, q) => q - p); if ((x + 0.05) / (y + 0.05) < 3) e[k] = back ? `Hard to read on the ${NAMES[back].toLowerCase()} colour` : 'Too light to read on white paper'; });
  return e;
}
const same = (a, b) => KEYS.every(k => hexOf(a[k]) === hexOf(b[k]));
const nameOf = c => SCHEMES.find(s => same(s[1], c))?.[0] || 'My colours';

/* ---------- the page of the PDF, drawn with the chosen colours ---------- */
const P = ({ children, sx }) => <Typography component="div" sx={{ fontFamily: 'Helvetica, Arial, sans-serif !important', fontSize: '11px !important', lineHeight: '1.35 !important', letterSpacing: 0, ...sx }}>{children}</Typography>;
const Sheet = memo(function Sheet({ c, name, address }) {
  const bar = t => <Box sx={{ bgcolor: c.section, borderRadius: '4px', px: 1, py: 0.5, mt: 1.5, mb: 1 }}><P sx={{ color: c.sectiontext, fontWeight: 700 }}>{t}</P></Box>;
  const facts = list => <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', columnGap: 2, rowGap: 0.75 }}>{list.map(([l, v]) => <Box key={l} sx={{ minWidth: 0 }}><P sx={{ color: c.label, fontSize: '9.5px !important' }}>{l}</P><P sx={{ color: c.value, fontWeight: 700, overflowWrap: 'anywhere' }}>{v}</P></Box>)}</Box>;
  const row = (cells, head) => <Box key={cells[0]} sx={{ display: 'grid', gridTemplateColumns: '3fr 1fr', px: 0.75, py: 0.5, bgcolor: head ? c.table : 'transparent', borderBottom: '1px solid #cbd5e1' }}>{cells.map((x, i) => <P key={x} sx={{ color: head ? c.tabletext : c.value, fontWeight: head ? 700 : 400, textAlign: i ? 'right' : 'left' }}>{x}</P>)}</Box>;
  return <Box data-testid="pdf-sheet" sx={{ bgcolor: '#fff', borderRadius: '6px', boxShadow: '0 18px 40px rgba(15,23,42,.18)', p: { xs: 2, sm: 3 } }}>
    <P sx={{ color: c.institution, fontWeight: 700, fontSize: '17px !important' }}>{name || 'Your institution'}</P>{address && <P sx={{ color: c.label, fontSize: '10px !important' }}>{address}</P>}
    <Box sx={{ height: '3px', bgcolor: c.accent, my: 1.25 }} /><P sx={{ color: c.accent, fontWeight: 700, fontSize: '15px !important' }}>UG admission form</P><P sx={{ color: c.value }}>Application number: APP-1024</P>
    {bar('Personal details')}{facts([['Name', 'Asha Rao'], ['Phone', '9876543210'], ['Email', 'asha@example.com'], ['Program applied', 'Bachelor of Commerce']])}
    {bar('Class 12 subject marks')}{row(['Subject', 'Marks'], true)}{row(['Accountancy', '91'])}{row(['Economics', '88'])}
    <P sx={{ color: c.label, fontSize: '9.5px !important', textAlign: 'right', mt: 2 }}>Page 1 of 1</P>
  </Box>;
});
// A colour box (opens the colour picker of the browser) and its code.
export const Swatch = memo(function Swatch({ id, value, error, onChange, name = NAMES[id] }) {
  const hex = hexOf(value);
  return <Box><Stack direction="row" alignItems="center" gap={1.25} sx={{ p: 1, borderRadius: '14px', border: '1px solid', borderColor: error ? '#dc2626' : '#e6eaf2', bgcolor: '#fff' }}>
    <Box sx={{ position: 'relative', width: 38, height: 38, flexShrink: 0, borderRadius: '11px', bgcolor: hex || '#fff', border: '1px solid rgba(15,23,42,.15)', '&:focus-within': { outline: `2px solid ${COLOR}`, outlineOffset: 2 } }}><Box component="input" type="color" aria-label={`${name} colour`} value={hex || '#000000'} onChange={e => onChange(id, e.target.value)} sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer' }} /></Box>
    <Box sx={{ flex: 1, minWidth: 0 }}><Typography component="div" sx={{ fontSize: '13.5px !important', fontWeight: 700 }}>{name}</Typography><InputBase fullWidth value={value} onChange={e => onChange(id, e.target.value)} inputProps={{ 'aria-label': `${name} code`, 'aria-invalid': !!error, maxLength: 7, spellCheck: false }} sx={{ fontSize: 13, fontFamily: 'monospace', color: '#475569', '& input': { p: '0 !important', height: '20px !important', border: '0 !important', background: 'transparent !important' } }} /></Box>
  </Stack>{error && <Typography component="div" role="alert" sx={{ color: '#dc2626', fontSize: '12px !important', mt: 0.5, px: 0.5 }}>{error}</Typography>}</Box>;
});
const showPdf = f => { const url = window.URL.createObjectURL(new Blob([Uint8Array.from(atob(f.data), c => c.charCodeAt(0))], { type: 'application/pdf' })), a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => window.URL.revokeObjectURL(url), 60000); };

function Editor({ data, onSaved, onClose }) {
  const [d, setD] = useState(data.colours), [busy, setBusy] = useState(''), [failed, setFailed] = useState(''), errors = colourErrors(d), bad = Object.keys(errors).length > 0, colours = Object.fromEntries(KEYS.map(k => [k, hexOf(d[k]) || data.original[k]]));
  const key = JSON.stringify(colours), shown = useDeferredValue(key), sheet = React.useMemo(() => JSON.parse(shown), [shown]), change = React.useCallback((k, v) => { setFailed(''); setD(x => ({ ...x, [k]: v })); }, []);
  const run = async (what, call) => { setBusy(what); setFailed(''); try { await call(); } catch (e) { setFailed(msg(e)); } setBusy(''); };
  const save = () => run('save', async () => { await ep1.post(URL, { colours }, auth()); onSaved('Form PDF colours saved'); }), sample = () => run('sample', async () => showPdf((await ep1.post(`${URL}/preview`, { colours }, auth())).data.data));
  return <Popup maxWidth="lg" title="Form PDF colours" note="The filled application form attached to emails, for all application forms" icon={PaletteOutlined} color={COLOR} busy={busy === 'save'} onClose={onClose} actions={<><Button disabled={!!busy || same(d, data.original)} startIcon={<RestartAlt />} onClick={() => { setFailed(''); setD(data.original); }} sx={{ mr: 'auto', textTransform: 'none' }}>Original colours</Button><SaveActions busy={busy === 'save'} disabled={bad || !!busy} onClose={onClose} onSave={save} label="Save colours" color={COLOR} /></>}>
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1.1fr) minmax(0, 1fr)' }, gap: 3, alignItems: 'start' }}>
      <Stack gap={2.25} sx={{ minWidth: 0 }}>
        {failed && <Alert severity="error">{failed}</Alert>}
        <Box><Typography sx={{ fontWeight: 800, mb: 1 }}>Ready colours</Typography><Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(118px, 1fr))', gap: 1 }}>{SCHEMES.map(([name, c]) => { const on = same(c, d); return <ButtonBase key={name} aria-pressed={on} onClick={() => { setFailed(''); setD(c); }} sx={{ p: 1, borderRadius: '14px', border: '2px solid', borderColor: on ? COLOR : '#e6eaf2', bgcolor: on ? alpha(COLOR, 0.05) : '#fff', display: 'block', textAlign: 'left' }}><Box sx={{ height: 34, borderRadius: '8px', overflow: 'hidden', border: '1px solid rgba(15,23,42,.08)', display: 'grid', gridTemplateColumns: '2fr 1fr 1fr' }}>{[c.section, c.accent, c.table].map((x, i) => <Box key={i} sx={{ bgcolor: x }} />)}</Box><Stack direction="row" alignItems="center" gap={0.5} sx={{ mt: 0.75 }}><Typography component="div" sx={{ fontSize: '12.5px !important', fontWeight: 700, flex: 1 }}>{name}</Typography>{on && <CheckCircle sx={{ fontSize: 16, color: COLOR }} />}</Stack></ButtonBase>; })}</Box></Box>
        {GROUPS.map(([title, list]) => <Box key={title}><Typography sx={{ fontWeight: 800, mb: 1 }}>{title}</Typography><Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.25 }}>{list.map(([k]) => <Swatch key={k} id={k} value={d[k]} error={errors[k]} onChange={change} />)}</Box></Box>)}
      </Stack>
      <Box sx={{ position: { md: 'sticky' }, top: 0, p: { xs: 1.5, sm: 2.5 }, borderRadius: '20px', background: 'linear-gradient(160deg, #eef2ff, #f8fafc)', border: '1px solid #e6eaf2', minWidth: 0 }}><Stack direction="row" alignItems="center" justifyContent="space-between" gap={1} sx={{ mb: 1.5 }}><Typography sx={{ fontWeight: 800 }}>Preview</Typography><Button size="small" variant="outlined" disabled={bad || !!busy} startIcon={busy === 'sample' ? <CircularProgress size={15} /> : <PictureAsPdfOutlined />} onClick={sample} sx={{ textTransform: 'none', borderRadius: '10px', bgcolor: '#fff' }}>Open sample PDF</Button></Stack><Sheet c={sheet} name={data.institution.name} address={data.institution.address} /></Box>
    </Box>
  </Popup>;
}
export function PdfColoursPopup({ onSaved, onClose }) {
  const [turn, setTurn] = useState(0), { data: r, error } = useLoad(URL, {}, turn);
  if (r?.data) return <Editor data={r.data} onSaved={onSaved} onClose={onClose} />;
  return <Popup maxWidth="lg" title="Form PDF colours" icon={PaletteOutlined} color={COLOR} onClose={onClose}>{error ? <Failed error={error} retry={() => setTurn(t => t + 1)} /> : <Skeleton variant="rounded" height={380} />}</Popup>;
}
export default function PdfColoursCard({ onSaved }) {
  const [turn, setTurn] = useState(0), [open, setOpen] = useState(false), { data: r, error } = useLoad(URL, {}, turn), data = r?.data;
  if (!data) return error ? <Failed error={error} retry={() => setTurn(t => t + 1)} /> : <Skeleton variant="rounded" sx={{ borderRadius: '20px', minHeight: 200, height: '100%' }} />;
  const c = data.colours;
  return <><Card elevation={0} sx={{ borderRadius: '20px', border: '1px solid', borderColor: alpha(COLOR, 0.25), background: `linear-gradient(160deg, ${alpha(COLOR, 0.07)}, #fff 60%)`, boxShadow: `0 12px 32px ${alpha(COLOR, 0.08)}` }}><CardActionArea onClick={() => setOpen(true)} aria-label="Set the form PDF colours" sx={{ p: 2.5, height: '100%', minHeight: 200, display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: 1.25 }}>
    <Stack direction="row" gap={1.5} alignItems="center"><Avatar variant="rounded" sx={{ bgcolor: alpha(COLOR, 0.12), color: COLOR, borderRadius: '14px', width: 48, height: 48 }}><PaletteOutlined /></Avatar><Box sx={{ flex: 1 }}><Typography sx={{ fontWeight: 800, fontSize: 17 }}>Form PDF colours</Typography><Typography variant="caption" color="text.secondary">For all application forms</Typography></Box><Pill color={COLOR} label={same(c, data.original) ? 'Original' : nameOf(c)} /></Stack>
    <Box sx={{ flex: 1 }}><Stack direction="row" gap={0.75} sx={{ mb: 1 }}>{['accent', 'section', 'table', 'label', 'value'].map(k => <Box key={k} title={NAMES[k]} sx={{ flex: 1, height: 26, borderRadius: '8px', bgcolor: c[k], border: '1px solid rgba(15,23,42,.1)' }} />)}</Stack><Typography variant="body2" color="text.secondary">Colours of the filled form that goes with emails as a PDF.</Typography></Box>
    <Stack direction="row" alignItems="center" gap={0.5} sx={{ color: COLOR, fontWeight: 700, fontSize: 14 }}>Change the colours<ArrowForward fontSize="small" /></Stack>
  </CardActionArea></Card>
    {open && <Editor data={data} onClose={() => setOpen(false)} onSaved={t => { setOpen(false); setTurn(x => x + 1); onSaved?.(t); }} />}</>;
}
