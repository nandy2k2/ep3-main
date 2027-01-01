// Checks of the entry forms in the student profile. The field list comes from the server (services/studentProfileForms.js),
// which checks everything again together with duplicates and overlapping dates.
import { showDate } from './academicCoordinatorModel';

const t = v => String(v ?? '').trim(), num = v => Number(t(v).replace(/,/g, ''));
export const today = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
export const MAXFILES = 5, MAXSIZE = 15 * 1024 * 1024, ACCEPT = '.pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx,.ppt,.pptx';
export function fieldProblem(f, raw) {
  const v = t(raw); if (!v) return f.need ? `${f.options || f.list ? 'Choose' : 'Enter'} the ${f.label.toLowerCase()}` : '';
  if (f.type === 'number') return !/^\d+(\.\d+)?$/.test(v.replace(/,/g, '')) || num(v) < f.min || num(v) > f.max || (f.whole && !Number.isInteger(num(v))) ? `Enter a ${f.whole ? 'whole ' : ''}number from ${f.min} to ${f.max}` : '';
  if (f.type === 'date') return !/^\d{4}-\d{2}-\d{2}$/.test(v) || v < '1950-01-01' || v > '2100-12-31' ? 'This is not a valid date' : f.past && v > today() ? `${f.label} cannot be in the future` : '';
  if (f.type === 'year') return /^(19[5-9]\d|20\d\d)$/.test(v) && Number(v) <= Number(today().slice(0, 4)) + 1 ? '' : 'Enter a year such as 2026';
  if (f.type === 'phone') return /^\d{10,13}$/.test(v.replace(/[\s()+.-]/g, '')) ? '' : 'Enter a phone number with 10 to 13 digits';
  if (f.type === 'email') return /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(v) ? '' : 'Enter a valid email';
  if (f.type === 'url') return /^(https?:\/\/)?[^\s/:]+\.[a-z]{2,}([/:?#].*)?$/i.test(v) ? '' : 'Enter a web link such as https://example.com';
  if (f.type === 'issn') return /^(\d{7}[\dX]|\d{9}[\dX]|\d{13})$/i.test(v.replace(/[\s-]/g, '')) ? '' : 'Enter 8 digits for ISSN, or 10 or 13 for ISBN';
  const max = f.max || (f.type === 'long' ? 1000 : 200); return !f.options && !f.list && v.length > max ? `Use at most ${max} letters` : '';
}
const PAIRS = [['obtained', 'total'], ['theoryobtained', 'theorymarks'], ['practicalmarks', 'practicaltotal'], ['vivaobtained', 'vivatotal']];
export function formErrors(fields, v) {
  const e = {}, has = new Set(fields.map(f => f.key)); for (const f of fields) { const m = fieldProblem(f, v[f.key]); if (m) e[f.key] = m; }
  if (t(v.startdate) && t(v.enddate) && !e.startdate && !e.enddate && v.enddate < v.startdate) e.enddate = 'This is before the start date';
  for (const [a, b] of PAIRS) if (has.has(b) && !e[a] && !e[b]) { if (t(v[a]) && !t(v[b])) e[b] = 'Enter the total too'; else if (!t(v[a]) && t(v[b])) e[a] = 'Enter the marks obtained too'; else if (t(v[a]) && num(v[a]) > num(v[b])) e[a] = `This is more than ${t(v[b])}`; }
  return e;
}
export function addFiles(old, list) {
  const files = [...old]; for (const f of list) {
    if (!ACCEPT.split(',').some(x => f.name.toLowerCase().endsWith(x))) return { files, error: `${f.name}: use PDF, JPG, PNG, Word, Excel or PowerPoint` };
    if (!f.size) return { files, error: `${f.name} is empty` }; if (f.size > MAXSIZE) return { files, error: `${f.name} is larger than 15 MB` };
    if (files.some(x => x.name.toLowerCase() === f.name.toLowerCase())) return { files, error: `${f.name} is already chosen` }; if (files.length >= MAXFILES) return { files, error: `Add at most ${MAXFILES} files at a time` }; files.push(f);
  } return { files, error: '' };
}
export const size = n => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
export const say = (f, v) => (v === null || v === undefined || v === '' ? '' : f.type === 'date' ? showDate(v) : String(v));
export const titleOf = (k, r) => say(k.fields.find(f => f.key === k.name) || {}, r[k.name]) || k.title;
