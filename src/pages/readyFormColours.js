// Colours of a predesigned lead form page. null = the original look. Same rules as services/readyFormColours.js.
import { hexOf, light } from './Crm2PdfColours';

export const COLOUR_GROUPS = [['Banner', [['heading', 'Banner, left side'], ['headingend', 'Banner, right side'], ['headingtext', 'Banner text']]], ['Page', [['page', 'Page background'], ['card', 'Box background'], ['text', 'Text']]], ['Buttons', [['button', 'Buttons and icons'], ['buttontext', 'Button text']]]];
const NAMES = Object.fromEntries(COLOUR_GROUPS.flatMap(g => g[1])), KEYS = Object.keys(NAMES), PAIRS = [['headingtext', 'heading', 3], ['headingtext', 'headingend', 3], ['text', 'card', 4.5], ['buttontext', 'button', 3], ['button', 'card', 3]];
const base = { headingtext: '#ffffff', card: '#ffffff', text: '#0f172a', buttontext: '#ffffff' };
export const FORM_ORIGINAL = { ...base, heading: '#1e1b4b', headingend: '#7c3aed', page: '#f4f6fb', button: '#4f46e5' };
export const FORM_SCHEMES = [['Original', FORM_ORIGINAL], ['Ocean', { ...base, heading: '#0c4a6e', headingend: '#0e7490', page: '#f0f9ff', button: '#0369a1' }], ['Emerald', { ...base, heading: '#064e3b', headingend: '#0f766e', page: '#ecfdf5', button: '#047857' }], ['Maroon', { ...base, heading: '#7f1d1d', headingend: '#9f1239', page: '#fdf2f4', button: '#9f1239' }], ['Purple', { ...base, heading: '#581c87', headingend: '#a21caf', page: '#faf5ff', button: '#7e22ce' }], ['Saffron', { ...base, heading: '#9a3412', headingend: '#b45309', page: '#fff7ed', button: '#c2410c' }], ['Soft blue', { ...base, heading: '#dbeafe', headingend: '#e0e7ff', headingtext: '#1e3a8a', page: '#f8fafc', button: '#1d4ed8' }], ['Dark', { heading: '#1e1b4b', headingend: '#4338ca', headingtext: '#ffffff', page: '#0f172a', card: '#1e293b', text: '#f1f5f9', button: '#a5b4fc', buttontext: '#0f172a' }]];
export function formColourErrors(d) {
  const e = {}; if (!d) return e; KEYS.forEach(k => { if (!hexOf(d[k])) e[k] = String(d[k] || '').trim() ? 'Enter a code such as #4338ca' : 'Choose a colour'; });
  PAIRS.forEach(([k, back, least]) => { if (e[k] || e[back]) return; const [x, y] = [light(hexOf(d[k])), light(hexOf(d[back]))].sort((p, q) => q - p); if ((x + 0.05) / (y + 0.05) < least) e[k] = `Hard to see on: ${NAMES[back].toLowerCase()}`; });
  return e;
}
export const sameColours = (a, b) => KEYS.every(k => hexOf(a[k]) === hexOf(b[k]));
export const usable = d => Object.fromEntries(KEYS.map(k => [k, hexOf(d?.[k]) || FORM_ORIGINAL[k]]));
export const toSave = d => (!d || sameColours(d, FORM_ORIGINAL) ? null : usable(d));
export const bandOf = c => `linear-gradient(120deg, ${c.heading}, ${c.headingend})`;
// Styles for the root of the page. The page's own colours come first, then the college's colour scheme, then the original.
export function pageColours(saved) {
  if (!saved || Object.keys(formColourErrors(saved)).length) return null;
  const c = usable(saved), mix = n => `color-mix(in srgb, ${c.text} ${n}%, ${c.card})`, red = light(c.card) < 0.2 ? '#fca5a5' : '#dc2626';
  return { c, sx: {
    '--campus-skin-main': c.button, '--campus-skin-page': c.page, '--campus-skin-card': c.card, '--enquiry-on': c.buttontext, '--enquiry-text': c.text, '--enquiry-soft': mix(76), '--enquiry-line': mix(18), '--enquiry-field': mix(3), '--enquiry-red': red,
    '& [data-box]': { color: c.text }, '& [data-box] .MuiOutlinedInput-root, & [data-box] .MuiOutlinedInput-root:hover, & [data-box] .MuiOutlinedInput-root.Mui-focused': { bgcolor: mix(3), color: c.text },
    '& [data-box] .MuiOutlinedInput-root.Mui-focused': { boxShadow: `0 0 0 4px color-mix(in srgb, ${c.button} 18%, transparent)` }, '& [data-box] .MuiOutlinedInput-root:not(.Mui-error) .MuiOutlinedInput-notchedOutline': { borderColor: mix(22) }, '& [data-box] .MuiOutlinedInput-root.Mui-focused:not(.Mui-error) .MuiOutlinedInput-notchedOutline': { borderColor: c.button },
    '& [data-box] input': { color: c.text }, '& [data-box] input.Mui-disabled': { WebkitTextFillColor: mix(65) }, '& [data-box] input:-webkit-autofill': { WebkitBoxShadow: `0 0 0 100px ${c.card} inset`, WebkitTextFillColor: c.text },
    '& [data-box] .MuiInputLabel-root:not(.Mui-error), & [data-box] .MuiFormHelperText-root:not(.Mui-error)': { color: mix(72) }, '& [data-box] .MuiInputLabel-root.Mui-focused:not(.Mui-error)': { color: c.button }, '& [data-box] .Mui-error:not(.MuiOutlinedInput-root), & [data-box] .MuiFormLabel-asterisk': { color: red }, '& [data-box] .MuiAutocomplete-endAdornment .MuiSvgIcon-root': { color: mix(60) }
  } };
}
