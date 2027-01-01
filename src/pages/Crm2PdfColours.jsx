// CRM 2 Admin Dashboard 2 > Form setup > Application forms > Form and receipt design: the colours of the filled application form
// and of the fees receipt that go with emails as PDFs. One set of each for the institution. Also opened from the Attachments of an email. Rules are the same as
// services/applicationPdfColours.js; the sample PDF is made on the server, exactly like the attachment. Colours are kept apart for the two PDFs: 'form' and 'receipt'.
import React, { memo, useDeferredValue, useState } from 'react';
import { Alert, Avatar, Box, Button, ButtonBase, Card, CardActionArea, CircularProgress, FormControlLabel, InputBase, Skeleton, Stack, Switch, Tab, Tabs, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { ArrowForward, CheckCircle, DescriptionOutlined, FormatAlignCenter, FormatAlignLeft, FormatAlignRight, PaletteOutlined, PictureAsPdfOutlined, ReceiptLongOutlined, RestartAlt } from '@mui/icons-material';
import ep1 from '../api/ep1';
import { Failed, Pill, Popup, SaveActions, auth, msg, useLoad } from './Crm2CampusVisitScreens';

const URL = '/api/v2/crm2-form-setup/pdf-colours', COLOR = '#7c3aed';
const FORM_GROUPS = [['Headings', [['institution', 'Institution name'], ['accent', 'Form title and top line']]], ['Sections', [['section', 'Section heading'], ['sectiontext', 'Text on section heading']]], ['Tables', [['table', 'Table heading'], ['tabletext', 'Text on table heading']]], ['Answers', [['label', 'Labels'], ['value', 'Answers']]]];
const RECEIPT_GROUPS = [['Headings', [['institution', 'Institution name'], ['accent', 'Receipt heading and top line']]], ['Table of fees', [['table', 'Table heading'], ['tabletext', 'Text on table heading']]], ['Details', [['total', 'Total paid'], ['label', 'Labels and notes'], ['value', 'Details']]]];
const PAIRS = [['institution'], ['accent'], ['sectiontext', 'section'], ['tabletext', 'table'], ['total'], ['label'], ['value']];
const ink = { institution: '#0f172a', sectiontext: '#ffffff', tabletext: '#ffffff', label: '#64748b', value: '#0f172a' };
export const SCHEMES = [['Indigo', { ...ink, accent: '#4338ca', section: '#4338ca', table: '#64748b' }], ['Ocean', { ...ink, institution: '#0c4a6e', accent: '#0369a1', section: '#0369a1', table: '#475569' }], ['Emerald', { ...ink, institution: '#064e3b', accent: '#047857', section: '#047857', table: '#4b5563' }], ['Maroon', { ...ink, institution: '#7f1d1d', accent: '#9f1239', section: '#9f1239', table: '#78716c' }], ['Purple', { ...ink, institution: '#3b0764', accent: '#7e22ce', section: '#7e22ce', table: '#6b7280' }], ['Saffron', { ...ink, institution: '#7c2d12', accent: '#c2410c', section: '#c2410c', table: '#78716c' }], ['Soft blue', { ...ink, institution: '#1e3a8a', accent: '#1d4ed8', section: '#dbeafe', sectiontext: '#1e3a8a', table: '#eff6ff', tabletext: '#1e40af' }], ['Black and white', { ...ink, institution: '#000000', accent: '#000000', section: '#e5e7eb', sectiontext: '#000000', table: '#f3f4f6', tabletext: '#000000', label: '#4b5563', value: '#000000' }]];
const paper = { institution: '#0f172a', tabletext: '#ffffff', total: '#0f172a', label: '#64748b', value: '#0f172a' }, deep = (institution, color, more) => ({ ...paper, institution, accent: color, table: color, total: color, ...more });
export const RECEIPT_SCHEMES = [['Teal', { ...paper, accent: '#0f766e', table: '#0f766e' }], ['Indigo', deep('#0f172a', '#4338ca')], ['Ocean', deep('#0c4a6e', '#0369a1')], ['Emerald', deep('#064e3b', '#047857')], ['Maroon', deep('#7f1d1d', '#9f1239')], ['Purple', deep('#3b0764', '#7e22ce')], ['Saffron', deep('#7c2d12', '#c2410c')], ['Black and white', deep('#000000', '#000000', { table: '#e5e7eb', tabletext: '#000000', label: '#4b5563', value: '#000000' })]];
const kindOf = (groups, more) => { const names = Object.fromEntries(groups.flatMap(g => g[1])); return { groups, names, keys: Object.keys(names), ...more }; };
const KINDS = {
  form: kindOf(FORM_GROUPS, { tab: 'Application form', icon: DescriptionOutlined, schemes: SCHEMES, bars: c => [c.section, c.accent, c.table], note: 'The filled application form attached to emails, for all application forms.' }),
  receipt: kindOf(RECEIPT_GROUPS, { tab: 'Fees receipt', icon: ReceiptLongOutlined, schemes: RECEIPT_SCHEMES, bars: c => [c.table, c.accent, c.label], note: 'The receipt attached to application fee, provisional fee and entrance fee emails. Its columns, heading and terms come from Fees receipt settings.' })
};
export const hexOf = v => { const m = /^#?([\da-f]{3}|[\da-f]{6})$/i.exec(String(v || '').trim()); return m ? `#${(m[1].length === 3 ? [...m[1]].map(x => x + x).join('') : m[1]).toLowerCase()}` : ''; };
export const light = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((t, c, i) => t + c * [0.2126, 0.7152, 0.0722][i], 0);
export function colourErrors(d, kind = 'form') {
  const { names, keys } = KINDS[kind], e = {}; keys.forEach(k => { if (!hexOf(d[k])) e[k] = String(d[k] || '').trim() ? 'Enter a code such as #4338ca' : 'Choose a colour'; });
  PAIRS.filter(([k]) => names[k]).forEach(([k, back]) => { if (e[k] || (back && e[back])) return; const [x, y] = [light(hexOf(d[k])), back ? light(hexOf(d[back])) : 1].sort((p, q) => q - p); if ((x + 0.05) / (y + 0.05) < 3) e[k] = back ? `Hard to read on the ${names[back].toLowerCase()} colour` : 'Too light to read on white paper'; });
  return e;
}
// Logo, header and footer of the receipt.
export const LAYOUT = { logo: 'institution', logolink: '', position: 'left', size: 'medium', showname: true, header: '', footer: '' };
const BLOCKS = [['header', 'Header', 300], ['footer', 'Footer', 400]], linkOk = v => { try { const u = new window.URL(v); return u.protocol === 'https:' && u.hostname.includes('.'); } catch { return false; } };
export function layoutErrors(l) {
  const e = {}, link = l.logolink.trim(); if (l.logo === 'link' && !link) e.logolink = 'Enter the logo link'; else if (l.logo === 'link' && !linkOk(link)) e.logolink = 'Enter a full link that starts with https://';
  BLOCKS.forEach(([k, label, most]) => { const s = l[k].trim(); if (s.length > most) e[k] = `${label}: use at most ${most} letters`; else if (s.split('\n').length > 4) e[k] = `${label}: use at most 4 lines`; else if (/[^\n\r\t\x20-\x7e\u00a0-\u00ff\u2013\u2014\u2018\u2019\u201c\u201d\u2022\u2026₹]/.test(s)) e[k] = `${label}: only English letters can be printed on the PDF`; });
  return e;
}
const sameLayout = (a, b) => Object.keys(LAYOUT).every(k => a[k] === b[k]);
const same = (kind, a, b) => KINDS[kind].keys.every(k => hexOf(a[k]) === hexOf(b[k]));
const nameOf = (kind, c, original) => (same(kind, c, original) ? 'Original' : KINDS[kind].schemes.find(s => same(kind, s[1], c))?.[0] || 'My colours');
const savedOf = (data, kind) => (kind === 'receipt' ? data.receipt : data);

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
const ReceiptSheet = memo(function ReceiptSheet({ c, name, address, logo, layout: l = LAYOUT }) {
  const [broken, setBroken] = useState(''), src = l.logo === 'none' ? '' : l.logo === 'link' ? (linkOk(l.logolink.trim()) ? l.logolink.trim() : '') : logo, mid = l.position === 'center', shown = !!src && broken !== src, [mw, mh] = { small: [46, 28], medium: [70, 40], large: [116, 66] }[l.size];
  const facts = list => <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', columnGap: 2, rowGap: 0.75, my: 1.25 }}>{list.map(([l, v]) => <Box key={l} sx={{ minWidth: 0 }}><P sx={{ color: c.label, fontSize: '9.5px !important' }}>{l}</P><P sx={{ color: c.value, fontWeight: 700, overflowWrap: 'anywhere' }}>{v}</P></Box>)}</Box>;
  const row = (cells, head) => <Box key={cells[0]} sx={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', px: 0.75, py: 0.5, bgcolor: head ? c.table : 'transparent', borderBottom: '1px solid #cbd5e1' }}>{cells.map((x, i) => <P key={i} sx={{ color: head ? c.tabletext : c.value, fontWeight: head ? 700 : 400, textAlign: i ? 'right' : 'left' }}>{x}</P>)}</Box>;
  return <Box data-testid="receipt-sheet" sx={{ bgcolor: '#fff', borderRadius: '6px', boxShadow: '0 18px 40px rgba(15,23,42,.18)', p: { xs: 2, sm: 3 } }}>
    <Box data-testid="receipt-head" data-position={l.position} sx={{ display: 'flex', gap: 1.25, flexDirection: mid ? 'column' : l.position === 'right' ? 'row-reverse' : 'row', alignItems: mid ? 'center' : 'flex-start', textAlign: mid ? 'center' : 'left' }}>
      {shown && <Box component="img" src={src} alt="Logo" onError={() => setBroken(src)} sx={{ maxWidth: mw, maxHeight: mh, objectFit: 'contain', flexShrink: 0 }} />}
      <Box sx={{ flex: mid ? 'none' : 1, minWidth: 0 }}>{(l.showname || !shown) && <><P sx={{ color: c.institution, fontWeight: 700, fontSize: '17px !important' }}>{name || 'Your institution'}</P>{address && <P sx={{ color: c.label, fontSize: '10px !important' }}>{address}</P>}</>}{l.header.trim() && <P sx={{ color: c.value, fontSize: '10px !important', whiteSpace: 'pre-line', overflowWrap: 'anywhere', mt: 0.4 }}>{l.header.trim()}</P>}</Box></Box>
    <Box sx={{ height: '3px', bgcolor: c.accent, my: 1.25 }} /><P sx={{ color: c.accent, fontWeight: 700, fontSize: '15px !important' }}>APPLICATION FEE RECEIPT</P>
    {facts([['Receipt number', 'APF-APP-1024'], ['Date', '15/06/2027'], ['Applicant', 'Asha Rao'], ['Program', 'Bachelor of Commerce']])}
    {row(['Fee item', 'Amount (₹)', 'Paid (₹)'], true)}{row(['Application Fee', '500.00', '500.00'])}
    <P sx={{ color: c.total, fontWeight: 700, fontSize: '13px !important', textAlign: 'right', mt: 1.5 }}>Total paid: Rs. 500.00</P>
    {facts([['Payment mode', 'Online'], ['Reference number', 'PAY-4471']])}<P sx={{ color: c.label, fontSize: '9.5px !important', mt: 2 }}>Computer generated receipt</P>
    {l.footer.trim() && <P sx={{ color: c.label, fontSize: '9.5px !important', whiteSpace: 'pre-line', overflowWrap: 'anywhere', textAlign: 'center', borderTop: '1px solid #cbd5e1', pt: 0.75, mt: 3 }}>{l.footer.trim()}</P>}
  </Box>;
});
const Pick = ({ label, value, options, onChange }) => <Box><Typography component="div" sx={{ fontSize: '12.5px !important', fontWeight: 700, color: '#475569', mb: 0.5 }}>{label}</Typography><ToggleButtonGroup exclusive size="small" aria-label={label} value={value} onChange={(_, v) => { if (v) onChange(v); }} sx={{ flexWrap: 'wrap', '& .MuiToggleButton-root': { textTransform: 'none', fontWeight: 700, px: 1.5, gap: 0.75 }, '& .Mui-selected': { color: `${COLOR} !important`, bgcolor: `${alpha(COLOR, 0.1)} !important` } }}>{options.map(([v, l, Icon]) => <ToggleButton key={v} value={v}>{Icon && <Icon fontSize="small" />}{l}</ToggleButton>)}</ToggleButtonGroup></Box>;
export const LayoutBox = memo(function LayoutBox({ value: l, errors, logo, onChange }) {
  return <Box sx={{ p: 2, borderRadius: '18px', border: `1px solid ${alpha(COLOR, 0.18)}`, bgcolor: alpha(COLOR, 0.03) }}><Typography sx={{ fontWeight: 800, mb: 1.5 }}>Logo, header and footer</Typography><Stack gap={1.75}>
    <Pick label="Logo" value={l.logo} options={[['institution', 'Institution logo'], ['link', 'Logo link'], ['none', 'No logo']]} onChange={v => onChange({ logo: v })} />
    {l.logo === 'institution' && !logo && <Alert severity="info">No logo is saved for the institution. Choose Logo link to add one here.</Alert>}
    {l.logo === 'link' && <TextField size="small" label="Logo link *" placeholder="https://" value={l.logolink} onChange={e => onChange({ logolink: e.target.value })} error={!!errors.logolink} helperText={errors.logolink || 'Direct link of a PNG or JPG picture that anyone can open, at most 2 MB'} />}
    {l.logo !== 'none' && <Stack direction="row" gap={2} flexWrap="wrap"><Pick label="Logo position" value={l.position} options={[['left', 'Left', FormatAlignLeft], ['center', 'Centre', FormatAlignCenter], ['right', 'Right', FormatAlignRight]]} onChange={v => onChange({ position: v })} /><Pick label="Logo size" value={l.size} options={[['small', 'Small'], ['medium', 'Medium'], ['large', 'Large']]} onChange={v => onChange({ size: v })} /></Stack>}
    {l.logo !== 'none' && <FormControlLabel control={<Switch checked={l.showname} onChange={e => onChange({ showname: e.target.checked })} />} label="Show the institution name and address" />}
    <TextField size="small" label="Header text" multiline minRows={2} value={l.header} onChange={e => onChange({ header: e.target.value })} error={!!errors.header} helperText={errors.header || 'Under the name. Example: phone, website, GST number'} />
    <TextField size="small" label="Footer text" multiline minRows={2} value={l.footer} onChange={e => onChange({ footer: e.target.value })} error={!!errors.footer} helperText={errors.footer || 'At the bottom of every page'} />
  </Stack></Box>;
});
// A colour box (opens the colour picker of the browser) and its code.
export const Swatch = memo(function Swatch({ id, value, error, onChange, name }) {
  const hex = hexOf(value);
  return <Box><Stack direction="row" alignItems="center" gap={1.25} sx={{ p: 1, borderRadius: '14px', border: '1px solid', borderColor: error ? '#dc2626' : '#e6eaf2', bgcolor: '#fff' }}>
    <Box sx={{ position: 'relative', width: 38, height: 38, flexShrink: 0, borderRadius: '11px', bgcolor: hex || '#fff', border: '1px solid rgba(15,23,42,.15)', '&:focus-within': { outline: `2px solid ${COLOR}`, outlineOffset: 2 } }}><Box component="input" type="color" aria-label={`${name} colour`} value={hex || '#000000'} onChange={e => onChange(id, e.target.value)} sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer' }} /></Box>
    <Box sx={{ flex: 1, minWidth: 0 }}><Typography component="div" sx={{ fontSize: '13.5px !important', fontWeight: 700 }}>{name}</Typography><InputBase fullWidth value={value} onChange={e => onChange(id, e.target.value)} inputProps={{ 'aria-label': `${name} code`, 'aria-invalid': !!error, maxLength: 7, spellCheck: false }} sx={{ fontSize: 13, fontFamily: 'monospace', color: '#475569', '& input': { p: '0 !important', height: '20px !important', border: '0 !important', background: 'transparent !important' } }} /></Box>
  </Stack>{error && <Typography component="div" role="alert" sx={{ color: '#dc2626', fontSize: '12px !important', mt: 0.5, px: 0.5 }}>{error}</Typography>}</Box>;
});
const showPdf = f => { const url = window.URL.createObjectURL(new Blob([Uint8Array.from(atob(f.data), c => c.charCodeAt(0))], { type: 'application/pdf' })), a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => window.URL.revokeObjectURL(url), 60000); };

function Editor({ data, start = 'form', onSaved, onClose }) {
  const [kind, setKind] = useState(data.receipt ? start : 'form'), [drafts, setDrafts] = useState({ form: data.colours, receipt: data.receipt?.colours }), before = data.receipt?.layout, [layout, setLayout] = useState({ ...LAYOUT, ...before }), [refused, setRefused] = useState({}), kinds = data.receipt ? ['form', 'receipt'] : ['form'];
  const K = KINDS[kind], d = drafts[kind], original = savedOf(data, kind).original, setD = v => setDrafts(x => ({ ...x, [kind]: v })), [busy, setBusy] = useState(''), [failed, setFailed] = useState(''), errors = colourErrors(d, kind), bad = Object.keys(errors).length > 0, badLayout = layoutErrors(layout), layoutBad = Object.keys(badLayout).length > 0, wrong = kinds.filter(k => Object.keys(colourErrors(drafts[k], k)).length > 0 || (k === 'receipt' && layoutBad)), colours = Object.fromEntries(K.keys.map(k => [k, hexOf(d[k]) || original[k]]));
  const key = JSON.stringify(colours), shown = useDeferredValue(key), sheet = React.useMemo(() => JSON.parse(shown), [shown]), change = React.useCallback((k, v) => { setFailed(''); setDrafts(x => ({ ...x, [kind]: { ...x[kind], [k]: v } })); }, [kind]), changeLayout = React.useCallback(patch => { setFailed(''); setRefused({}); setLayout(x => ({ ...x, ...patch })); }, []);
  const run = async (what, call) => { setBusy(what); setFailed(''); try { await call(); } catch (e) { setFailed(msg(e)); setRefused(e?.response?.data?.errors?.layout || {}); if (e?.response?.data?.errors?.layout) setKind('receipt'); } setBusy(''); };
  // What was changed is saved, in both tabs; without a change the open tab is saved.
  const changed = kinds.filter(k => !same(k, drafts[k], savedOf(data, k).colours)), moved = !!before && !sameLayout(layout, { ...LAYOUT, ...before }), toSave = changed.length || moved ? changed : [kind], clean = k => Object.fromEntries(KINDS[k].keys.map(x => [x, hexOf(drafts[k][x])]));
  const save = () => run('save', async () => { await ep1.post(URL, { ...Object.fromEntries(toSave.map(k => [k === 'form' ? 'colours' : 'receipt', clean(k)])), ...(moved ? { layout } : {}) }, auth()); onSaved(toSave.includes('form') ? (moved || toSave.length > 1 ? 'Form and receipt design saved' : 'Form PDF colours saved') : 'Fees receipt design saved'); }), sample = () => run('sample', async () => showPdf((await ep1.post(`${URL}/preview`, { kind, colours, ...(kind === 'receipt' && before ? { layout } : {}) }, auth())).data.data));
  const Page = kind === 'receipt' ? ReceiptSheet : Sheet;
  return <Popup maxWidth="lg" title="Form and receipt design" note="The PDFs attached to emails" icon={PaletteOutlined} color={COLOR} busy={busy === 'save'} onClose={onClose} actions={<><Button disabled={!!busy || same(kind, d, original)} startIcon={<RestartAlt />} onClick={() => { setFailed(''); setD(original); }} sx={{ mr: 'auto', textTransform: 'none' }}>Original colours</Button><SaveActions busy={busy === 'save'} disabled={wrong.length > 0 || !!busy} onClose={onClose} onSave={save} label={data.receipt ? 'Save design' : 'Save colours'} color={COLOR} /></>}>
    {kinds.length > 1 && <Tabs value={kind} onChange={(_, k) => { setFailed(''); setKind(k); }} aria-label="Which PDF" sx={{ mb: 1.5, borderBottom: '1px solid #e6eaf2', '& .MuiTab-root': { textTransform: 'none', fontWeight: 700, minHeight: 48 } }}>{kinds.map(k => { const Icon = KINDS[k].icon; return <Tab key={k} value={k} disabled={!!busy} icon={<Icon fontSize="small" />} iconPosition="start" label={wrong.includes(k) ? `${KINDS[k].tab} (needs correction)` : KINDS[k].tab} sx={{ color: wrong.includes(k) ? '#dc2626 !important' : undefined }} />; })}</Tabs>}
    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>{K.note}</Typography>
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1.1fr) minmax(0, 1fr)' }, gap: 3, alignItems: 'start' }}>
      <Stack gap={2.25} sx={{ minWidth: 0 }}>
        {failed && <Alert severity="error">{failed}</Alert>}
        {kind === 'receipt' && before && <LayoutBox value={layout} errors={{ ...refused, ...badLayout }} logo={data.institution.logo} onChange={changeLayout} />}
        <Box><Typography sx={{ fontWeight: 800, mb: 1 }}>Ready colours</Typography><Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(118px, 1fr))', gap: 1 }}>{K.schemes.map(([name, c]) => { const on = same(kind, c, d); return <ButtonBase key={name} aria-pressed={on} onClick={() => { setFailed(''); setD(c); }} sx={{ p: 1, borderRadius: '14px', border: '2px solid', borderColor: on ? COLOR : '#e6eaf2', bgcolor: on ? alpha(COLOR, 0.05) : '#fff', display: 'block', textAlign: 'left' }}><Box sx={{ height: 34, borderRadius: '8px', overflow: 'hidden', border: '1px solid rgba(15,23,42,.08)', display: 'grid', gridTemplateColumns: '2fr 1fr 1fr' }}>{K.bars(c).map((x, i) => <Box key={i} sx={{ bgcolor: x }} />)}</Box><Stack direction="row" alignItems="center" gap={0.5} sx={{ mt: 0.75 }}><Typography component="div" sx={{ fontSize: '12.5px !important', fontWeight: 700, flex: 1 }}>{name}</Typography>{on && <CheckCircle sx={{ fontSize: 16, color: COLOR }} />}</Stack></ButtonBase>; })}</Box></Box>
        {K.groups.map(([title, list]) => <Box key={title}><Typography sx={{ fontWeight: 800, mb: 1 }}>{title}</Typography><Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.25 }}>{list.map(([k, name]) => <Swatch key={`${kind}-${k}`} id={k} name={name} value={d[k]} error={errors[k]} onChange={change} />)}</Box></Box>)}
      </Stack>
      <Box sx={{ position: { md: 'sticky' }, top: 0, p: { xs: 1.5, sm: 2.5 }, borderRadius: '20px', background: 'linear-gradient(160deg, #eef2ff, #f8fafc)', border: '1px solid #e6eaf2', minWidth: 0 }}><Stack direction="row" alignItems="center" justifyContent="space-between" gap={1} sx={{ mb: 1.5 }}><Typography sx={{ fontWeight: 800 }}>Preview</Typography><Button size="small" variant="outlined" disabled={bad || (kind === 'receipt' && layoutBad) || !!busy} startIcon={busy === 'sample' ? <CircularProgress size={15} /> : <PictureAsPdfOutlined />} onClick={sample} sx={{ textTransform: 'none', borderRadius: '10px', bgcolor: '#fff' }}>Open sample PDF</Button></Stack><Page c={sheet} name={data.institution.name} address={data.institution.address} {...(kind === 'receipt' ? { logo: data.institution.logo, layout } : {})} /></Box>
    </Box>
  </Popup>;
}
export function PdfColoursPopup({ kind, onSaved, onClose }) {
  const [turn, setTurn] = useState(0), { data: r, error } = useLoad(URL, {}, turn);
  if (r?.data) return <Editor data={r.data} start={kind} onSaved={onSaved} onClose={onClose} />;
  return <Popup maxWidth="lg" title="Form and receipt design" icon={PaletteOutlined} color={COLOR} onClose={onClose}>{error ? <Failed error={error} retry={() => setTurn(t => t + 1)} /> : <Skeleton variant="rounded" height={380} />}</Popup>;
}
export default function PdfColoursCard({ onSaved }) {
  const [turn, setTurn] = useState(0), [open, setOpen] = useState(false), { data: r, error } = useLoad(URL, {}, turn), data = r?.data;
  if (!data) return error ? <Failed error={error} retry={() => setTurn(t => t + 1)} /> : <Skeleton variant="rounded" sx={{ borderRadius: '20px', minHeight: 200, height: '100%' }} />;
  return <><Card elevation={0} sx={{ borderRadius: '20px', border: '1px solid', borderColor: alpha(COLOR, 0.25), background: `linear-gradient(160deg, ${alpha(COLOR, 0.07)}, #fff 60%)`, boxShadow: `0 12px 32px ${alpha(COLOR, 0.08)}` }}><CardActionArea onClick={() => setOpen(true)} aria-label="Set the form and receipt design" sx={{ p: 2.5, height: '100%', minHeight: 200, display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: 1.25 }}>
    <Stack direction="row" gap={1.5} alignItems="center"><Avatar variant="rounded" sx={{ bgcolor: alpha(COLOR, 0.12), color: COLOR, borderRadius: '14px', width: 48, height: 48 }}><PaletteOutlined /></Avatar><Box sx={{ flex: 1 }}><Typography sx={{ fontWeight: 800, fontSize: 17 }}>Form and receipt design</Typography><Typography variant="caption" color="text.secondary">For all application forms</Typography></Box></Stack>
    <Box sx={{ flex: 1 }}><Stack gap={1}>{(data.receipt ? ['form', 'receipt'] : ['form']).map(k => { const { colours: c, original } = savedOf(data, k); return <Stack key={k} direction="row" alignItems="center" gap={1}><Typography noWrap component="div" sx={{ width: 108, flexShrink: 0, fontWeight: 700, fontSize: '13px !important' }}>{KINDS[k].tab}</Typography><Stack direction="row" gap={0.5} sx={{ flex: 1 }}>{KINDS[k].bars(c).map((x, i) => <Box key={i} sx={{ flex: 1, height: 22, borderRadius: '7px', bgcolor: x, border: '1px solid rgba(15,23,42,.1)' }} />)}</Stack><Pill color={COLOR} label={nameOf(k, c, original)} /></Stack>; })}</Stack><Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>Colours of both PDFs, and the logo, header and footer of the receipt.</Typography></Box>
    <Stack direction="row" alignItems="center" gap={0.5} sx={{ color: COLOR, fontWeight: 700, fontSize: 14 }}>Change the design<ArrowForward fontSize="small" /></Stack>
  </CardActionArea></Card>
    {open && <Editor data={data} onClose={() => setOpen(false)} onSaved={t => { setOpen(false); setTurn(x => x + 1); onSaved?.(t); }} />}</>;
}
