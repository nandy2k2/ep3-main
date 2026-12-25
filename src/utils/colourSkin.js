// Puts the colours of Settings > Colour scheme on banners, tables, application forms, the lead login, receipts and printed
// documents. A section that is off adds nothing, so every page then keeps its own colours.
import SECTIONS from './colourSections.json';

export { SECTIONS };
export const sectionDefaults = Object.fromEntries(SECTIONS.flatMap(s => [[s.on, false], ...s.fields.map(f => [f[0], f[2]])]));
const HEX = /^#[0-9a-f]{6}$/i, dash = k => k.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`);
export const isColour = v => HEX.test(String(v || ''));
const light = hex => { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
// The same rules as the server: real colours, and text that can be read on its background.
export function sectionErrors(section, values) {
  const errors = {};
  for (const [k] of section.fields) if (!isColour(values[k])) errors[k] = 'Write the colour like #1d4ed8';
  if (values[section.on]) for (const [front, back] of section.pairs) {
    const b = back[0] === '#' ? back : values[back];
    if (!errors[front] && isColour(b) && isColour(values[front]) && contrast(values[front], b) < 3) errors[front] = `Hard to read on ${back[0] === '#' ? 'white paper' : section.fields.find(f => f[0] === back)[1].toLowerCase()}`;
  }
  return errors;
}

/* ---------- where we are ---------- */
const FORM = /^\/(admission-apply[^/]*|admission-ai-ph(-documents)?|admission-ai-agent-documents|admission-application-lookup|crm2-lead-form|crm2-campus-visit-form)\/?$/i, LEAD = /^\/(lead-login|crm2-lead-pay)\/?$/i;
export const areaOf = path => (FORM.test(path) ? 'form' : LEAD.test(path) ? 'lead' : 'app');
// Barcodes, OMR, question papers, hall tickets, identity cards and code pages must keep their exact format.
const FIXED = /barcode|\bomr|question.?paper|submit.?paper|paper.?select|paper.?setter|enter-marks|hall.?ticket|admit.?card|id.?card|identity.?card|code.?editor|coding|html/i;

/* ---------- finding banners and page backgrounds as their styles are made ---------- */
const hexes = text => [...text.matchAll(/#([0-9a-f]{6}|[0-9a-f]{3})\b/gi)].map(m => (m[1].length === 3 ? `#${[...m[1]].map(c => c + c).join('')}` : m[0]));
const own = styles => { let out = '', depth = 0; for (const c of styles) { if (c === '{') depth++; else if (c === '}') { depth--; out += ';'; } else if (!depth) out += c; } return out; };
export function kindOf(styles) {
  if (!/gradient|100vh/.test(styles)) return '';
  const css = own(styles), background = [...css.matchAll(/(?:^|;)\s*background(?:-image)?\s*:([^;]*)/g)].map(m => m[1]).pop() || '';
  if (/(?:^|;)\s*min-height\s*:\s*100vh/.test(css) && (background || /background-color/.test(css))) return 'page';
  if (!/linear-gradient/.test(background) || /cursor\s*:\s*pointer|(?:^|;)\s*width\s*:\s*\d+px/.test(css)) return '';
  if (!/(?:^|;)\s*color\s*:\s*(#fff(?:fff)?|white|rgb\(255, ?255, ?255\))\s*(!important)?\s*(;|$)/i.test(css) || !/(?:^|[;{])\s*padding/.test(styles)) return '';
  const colours = hexes(background.slice(background.lastIndexOf('linear-gradient')));
  return colours.length > 1 && colours.every(c => contrast(c, '#ffffff') >= 1.9) ? 'banner' : '';
}
const sheet = id => { let el = document.getElementById(id); if (!el) { el = document.createElement('style'); el.id = id; document.head.appendChild(el); } return el; };
const bannerRule = c => `html[data-campus-banner] ${c}{background:linear-gradient(120deg,var(--campus-banner-start),var(--campus-banner-end))!important;color:var(--campus-banner-text)!important}
html[data-campus-banner] ${c} .MuiTypography-root:not(.MuiButton-root *){color:var(--campus-banner-text)!important}
html[data-campus-banner=dark] ${c} .MuiButton-root{background:transparent!important;color:var(--campus-banner-text)!important;border:1px solid var(--campus-banner-text)}
`;
const pageRule = c => `body[data-campus-skin] ${c}{background:var(--campus-skin-page)!important}\n`;
export function observe(selector, styles) {
  const kind = selector && typeof styles === 'string' ? kindOf(styles) : '';
  if (kind) sheet('campus-colour-found').appendChild(document.createTextNode(kind === 'page' ? pageRule(selector) : bannerRule(selector)));
  return kind;
}
// Watches the app's one style cache. The original styles are not changed.
export function watchStyles(cache) {
  if (!cache || cache.campusWatched) return;
  cache.campusWatched = true; const insert = cache.insert;
  cache.insert = function watched(selector, serialized, ...rest) { try { observe(selector, serialized.styles); } catch { /* colours are never worth a broken page */ } return insert.call(this, selector, serialized, ...rest); };
}

/* ---------- styles for tables, forms and receipts on the screen ---------- */
const T = 'html[data-campus-table]', S = 'body[data-campus-skin]', NOT = ':not(.campus-receipt *)', PLAIN = ':is(main,.MuiDialog-root) table thead th';
const CSS = `
${T} .MuiTableCell-head${NOT},${T} .MuiDataGrid-columnHeaders,${T} .MuiDataGrid-columnHeader,${T} ${PLAIN}${NOT}{background:var(--campus-table-head-bg)!important;color:var(--campus-table-head-text)!important;border-color:var(--campus-table-border)!important}
${T} .MuiDataGrid-columnHeader .MuiSvgIcon-root,${T} .MuiTableCell-head .MuiTableSortLabel-root,${T} .MuiTableCell-head .MuiTableSortLabel-icon,${T} .MuiTableCell-head .MuiCheckbox-root,${T} .MuiDataGrid-columnHeader .MuiCheckbox-root{color:inherit!important}
${T} .MuiTableCell-body${NOT},${T} .MuiDataGrid-cell,${T} .MuiDataGrid-root,${T} .MuiDataGrid-footerContainer{border-color:var(--campus-table-border)!important}
:where(${T} .MuiTableBody-root .MuiTableRow-root:nth-of-type(even)${NOT},${T} .MuiDataGrid-row:is([data-rowindex$="1"],[data-rowindex$="3"],[data-rowindex$="5"],[data-rowindex$="7"],[data-rowindex$="9"])){background-color:var(--campus-table-stripe)}
${T} .MuiDataGrid-row:not(.Mui-selected):hover,${T} .MuiTableBody-root .MuiTableRow-hover:not(.Mui-selected):hover{background-color:var(--campus-table-hover)!important}
${S}{background:var(--campus-skin-page)!important;color:var(--campus-skin-text)}
${S} .MuiPaper-root:not(.MuiAlert-root):not(.MuiSnackbarContent-root):not(.MuiAppBar-root){background-color:var(--campus-skin-card)!important}
${S} .MuiButton-contained:not(.Mui-disabled):not(.MuiButton-containedError):not(.MuiButton-containedSuccess){background:var(--campus-skin-button)!important;color:var(--campus-skin-button-text)!important}
${S} .MuiButton-contained:not(.Mui-disabled):hover{filter:brightness(1.08)}
${S} .MuiButton-outlinedPrimary:not(.Mui-disabled),${S} .MuiButton-textPrimary:not(.Mui-disabled),${S} .MuiLink-root{color:var(--campus-skin-main)!important}
${S} .MuiButton-outlinedPrimary:not(.Mui-disabled){border-color:var(--campus-skin-main)!important}
${S} .MuiOutlinedInput-root:not(.Mui-disabled){background-color:var(--campus-skin-field)!important}
${S} .MuiOutlinedInput-root:not(.Mui-error):not(.Mui-focused) .MuiOutlinedInput-notchedOutline{border-color:var(--campus-skin-field-border)!important}
${S} .MuiOutlinedInput-root.Mui-focused:not(.Mui-error){box-shadow:0 0 0 4px color-mix(in srgb,var(--campus-skin-main) 16%,transparent)!important}
${S} .MuiOutlinedInput-root.Mui-focused:not(.Mui-error) .MuiOutlinedInput-notchedOutline{border-color:var(--campus-skin-main)!important}
${S} .MuiFormLabel-root:not(.Mui-error){color:var(--campus-skin-label)!important}
${S} .MuiFormLabel-root.Mui-focused:not(.Mui-error),${S} .MuiCheckbox-root.Mui-checked,${S} .MuiRadio-root.Mui-checked,${S} .MuiSwitch-switchBase.Mui-checked,${S} .MuiStepIcon-root.Mui-active,${S} .MuiStepIcon-root.Mui-completed,${S} .MuiTab-root.Mui-selected{color:var(--campus-skin-main)!important}
${S} .MuiTabs-indicator,${S} .MuiLinearProgress-bar,${S} .MuiSwitch-switchBase.Mui-checked+.MuiSwitch-track{background:var(--campus-skin-main)!important}
${S} .MuiLinearProgress-root{background-color:color-mix(in srgb,var(--campus-skin-main) 14%,transparent)!important}
${S} .MuiTypography-h1,${S} .MuiTypography-h2,${S} .MuiTypography-h3,${S} .MuiTypography-h4,${S} .MuiTypography-h5,${S} .MuiTypography-h6{color:var(--campus-skin-text)}
html[data-campus-receipt] .campus-receipt{color:var(--campus-receipt-text)!important}
html[data-campus-receipt] .campus-receipt .MuiTypography-h4,html[data-campus-receipt] .campus-receipt .MuiTypography-h5,html[data-campus-receipt] .campus-receipt .MuiTypography-h6,html[data-campus-receipt] .campus-receipt .MuiTypography-subtitle1{color:var(--campus-receipt-main)!important}
html[data-campus-receipt] .campus-receipt th{background:var(--campus-receipt-head-bg)!important;color:var(--campus-receipt-head-text)!important;border-color:var(--campus-receipt-border)!important}
html[data-campus-receipt] .campus-receipt td{color:var(--campus-receipt-text)!important;border-color:var(--campus-receipt-border)!important}
@media print{html[data-campus-receipt] .campus-receipt *,html[data-campus-print] main *{-webkit-print-color-adjust:exact;print-color-adjust:exact}
html[data-campus-print] body table thead th${NOT},html[data-campus-print] body .MuiTableCell-head${NOT}{background:var(--campus-print-head-bg)!important;color:var(--campus-print-head-text)!important;border-color:var(--campus-print-border)!important}
html[data-campus-print] body table td${NOT}{border-color:var(--campus-print-border)!important}}
`;

let current = { ...sectionDefaults }, path = '/';
const setVars = (root, prefix, section, from, on) => section.fields.forEach(([k]) => { const name = `--campus-${prefix}-${dash(k.slice(section.key.length)).replace(/^-/, '')}`; if (on) root.style.setProperty(name, from[k]); else root.style.removeProperty(name); });
const flag = (el, name, value) => { if (value) el.setAttribute(name, value === true ? 'on' : value); else el.removeAttribute(name); };
export function applySkin(scheme, where) {
  if (scheme) { current = { ...sectionDefaults }; for (const s of SECTIONS) { current[s.on] = scheme[s.on] === true; for (const [k] of s.fields) if (isColour(scheme[k])) current[k] = scheme[k]; } }
  if (where !== undefined) path = where;
  if (typeof document === 'undefined') return;
  const el = sheet('campus-colour-sections'); if (!el.textContent) el.textContent = CSS;
  const root = document.documentElement, by = k => SECTIONS.find(s => s.key === k), area = areaOf(path), skin = area === 'app' ? null : by(area), skinned = !!skin && current[skin.on];
  setVars(root, 'table', by('table'), current, current.tableOn); setVars(root, 'receipt', by('receipt'), current, current.receiptOn); setVars(root, 'print', by('print'), current, current.printOn);
  setVars(root, 'skin', skin || by('form'), current, skinned); flag(document.body, 'data-campus-skin', skinned && area);
  const [start, end, ink] = skin ? ['BannerStart', 'BannerEnd', 'BannerText'].map(k => current[area + k]) : [current.bannerStart, current.bannerEnd, current.bannerText], banner = skin ? skinned : current.bannerOn;
  [['start', start], ['end', end], ['text', ink]].forEach(([k, v]) => (banner ? root.style.setProperty(`--campus-banner-${k}`, v) : root.style.removeProperty(`--campus-banner-${k}`)));
  flag(root, 'data-campus-banner', banner && (contrast(ink, '#ffffff') > 3 ? 'dark' : 'on'));
  flag(root, 'data-campus-table', current.tableOn); flag(root, 'data-campus-receipt', current.receiptOn); flag(root, 'data-campus-print', current.printOn && !FIXED.test(path));
}

/* ---------- printed HTML ---------- */
export function printStyle(kind, scheme = current) {
  const c = k => scheme[kind + k];
  return `<style data-campus-print>body{color:${c('Text')}!important}h1,h2,h3{color:${c('Main')}!important}header,.head{border-color:${c('Main')}!important}
th{background:${c('HeadBg')}!important;color:${c('HeadText')}!important}td,th{border-color:${c('Border')}!important}tfoot td,.sum td,.total td,.who,.pay{background:${c('Box')}!important;border-color:${c('Border')}!important}
*{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}</style>`;
}
export function printKind(html) {
  if (/receipt/i.test((/<title>([^<]*)/i.exec(html) || [])[1] || '') || /<h[1-3][^>]*>[^<]*receipt/i.test(html)) return 'receipt';
  return /receipt/i.test(path) ? 'receipt' : 'print';
}
// Adds the colours to a printed page. Give the kind when the page is not a full document.
export function printColours(html, kind) {
  if (typeof html !== 'string' || !html || html.includes('data-campus-print')) return html;
  const k = kind || printKind(html), title = (/<title>([^<]*)/i.exec(html) || [])[1] || '';
  if (!current[`${k}On`] || (!kind && (FIXED.test(path) || FIXED.test(title)))) return html;
  const style = printStyle(k); return /<\/head>/i.test(html) ? html.replace(/<\/head>/i, () => `${style}</head>`) : style + html;
}
// Most print buttons write their page into a new window, so the colours are added there.
export function watchPrintWindows(win = window) {
  if (win.campusPrintWatched) return; win.campusPrintWatched = true;
  const open = win.open;
  win.open = function campusOpen(url, ...rest) {
    const w = open.call(win, url, ...rest);
    if (!w || (url && url !== 'about:blank')) return w;
    try {
      const doc = w.document, write = doc.write.bind(doc), close = doc.close.bind(doc); let all = '', done = false;
      doc.write = (...parts) => {
        const html = parts.join(''); all += html;
        if (!done && /<\/head>/i.test(html)) { const out = printColours(html, undefined); done = out !== html || html.includes('data-campus-print'); return write(out); }
        return write(html);
      };
      doc.close = () => { if (!done && all) { const out = printColours(all); if (out !== all) { done = true; write(printStyle(printKind(all))); } } return close(); };
    } catch { /* another site's window: leave it alone */ }
    return w;
  };
}
