// The form builder's draft. It has the same shape as the exam form builder (tabs, fields, documents), plus where each answer
// is saved, file types and sizes, and the validation criteria. Rules must match services/recruitRules.js.
import { TYPES, dropField, newDocument, newField, newSection, uid } from './examFormModel';
export const FILE_TYPES = ['pdf', 'jpg', 'png', 'docx'];
export const SAVE_TO = { fathername: "Father's name", mothername: "Mother's name", dob: 'Date of birth', gender: 'Gender', category: 'Category', nationality: 'Nationality', address: 'Address', permanentaddress: 'Permanent address', city: 'City', district: 'District', state: 'State', country: 'Country', pincode: 'PIN code', contact: 'Second phone', pan: 'PAN', aadhar: 'Aadhaar number', skills: 'Skills', specialization1: 'Specialisation' };
export const UGC = { 'ugc.grad': ['Graduation %', 'Number'], 'ugc.pg': ["Master's degree %", 'Number'], 'ugc.mphil': ['M.Phil. %', 'Number'], 'ugc.phd': ['Ph.D. awarded', 'Yes/No'], 'ugc.net': ['NET / JRF / SET', 'Dropdown'], 'ugc.publications': ['Research publications', 'Number'], 'ugc.experience': ['Teaching experience in years', 'Number'], 'ugc.award': ['Highest award', 'Dropdown'], 'ugc.pwd': ['Person with disability', 'Yes/No'], 'ugc.research': ['Research score', 'Number'] };
export const OPS = { Number: { min: 'is at least', max: 'is at most' }, Date: { minage: 'age is at least', maxage: 'age is at most', after: 'is on or after', before: 'is on or before' }, Dropdown: { oneof: 'is one of', notoneof: 'is none of' }, 'Yes/No': { oneof: 'is' }, Text: { contains: 'mentions' }, Textarea: { contains: 'mentions' } };
const f = (label, fieldtype, required, mapto = '', options = [], help = '') => ({ label, fieldtype, required, mapto, options, help });
export const READY = {
  personal: [f('Date of birth', 'Date', true, 'dob'), f('Gender', 'Dropdown', true, 'gender', ['Female', 'Male', 'Other']), f('Category', 'Dropdown', true, 'category', ['General', 'EWS', 'OBC (Non-creamy layer)', 'OBC (Creamy layer)', 'SC', 'ST']), f("Father's name", 'Text', false, 'fathername'), f('Address', 'Textarea', true, 'address'), f('City', 'Text', true, 'city'), f('State', 'Text', true, 'state'), f('PIN code', 'Text', false, 'pincode')],
  work: [f('Highest qualification', 'Text', true), f('Total experience in years', 'Number', true), f('Present employer', 'Text', false), f('Present monthly salary', 'Number', false), f('Expected monthly salary', 'Number', false), f('Notice period in days', 'Number', false), f('Skills', 'Textarea', false, 'skills')],
  ugc: [f('Graduation %', 'Number', true, 'ugc.grad'), f("Master's degree %", 'Number', true, 'ugc.pg'), f("Subject of master's degree", 'Text', true, 'specialization1'), f('M.Phil. %', 'Number', false, 'ugc.mphil', [], 'Leave empty if you do not have it'), f('Ph.D. awarded', 'Yes/No', true, 'ugc.phd'), f('NET / JRF / SET', 'Dropdown', true, 'ugc.net', ['NET with JRF', 'NET', 'SET / SLET', 'None'], 'SET counts only in its own state'), f('Research publications', 'Number', true, 'ugc.publications', [], 'In peer-reviewed or UGC-listed journals'), f('Teaching experience in years', 'Number', true, 'ugc.experience', [], 'Teaching or post-doctoral, for example 2.5'), f('Research score', 'Number', false, 'ugc.research', [], 'For Associate Professor and above'), f('Highest award', 'Dropdown', false, 'ugc.award', ['International or national', 'State', 'None']), f('Person with disability', 'Yes/No', true, 'ugc.pwd')]
};
const make = list => list.map(x => newField(x.fieldtype, { help: '', mapto: '', ...x, options: [...x.options] }));
export const doc = (documenttype = '', required = false, types = ['pdf'], maxmb = 5, extra = {}) => ({ ...newDocument(documenttype), required, types, maxmb, help: '', ...extra });
const docs = () => [doc('Photo', true, ['jpg', 'png'], 1), doc('Resume', true, ['pdf', 'docx'], 5)];
const base = (formname, tabs, documents) => ({ formname, status: 'Active', instructions: '', tabs, documents, criteria: [] });
export function readyForm(kind) {
  if (kind === 'blank') return base('', [newSection('Personal details')], [doc('Photo', true, ['jpg', 'png'], 1), doc('Resume', true, ['pdf', 'docx'], 5)]);
  const personal = newSection('Personal details', make(READY.personal)), d = base(kind === 'ugc' ? 'Teaching post (UGC)' : 'General application', kind === 'ugc' ? [personal, newSection('Academic record (UGC)', make(READY.ugc)), newSection('Present work', make(READY.work.slice(2, 6)))] : [personal, newSection('Education and work', make(READY.work))], docs());
  if (kind === 'ugc') d.documents.push(doc('Degree certificates', true, ['pdf'], 10), doc('NET / Ph.D. certificate', false), doc('Experience letters', false, ['pdf'], 10), doc('List of publications', false, ['pdf', 'docx']));
  d.criteria = [{ uid: uid('c'), field: personal.fields[0].uid, op: 'minage', value: kind === 'ugc' ? '21' : '18', action: 'Block', message: '' }]; return d;
}
export function fromForm(form, copy) {
  const ids = {}, tabs = form.sections.map(s => newSection(s.title, s.fields.map(x => { const n = newField(x.type, { label: x.label, required: x.required, options: [...(x.options || [])], help: x.help || '', mapto: x.mapto || '', saved: !copy, key: copy ? '' : x.key }); ids[x.key] = n.uid; return n; })));
  return { formname: copy ? `${form.name} (copy)` : form.name, status: form.status, instructions: form.instructions || '', tabs, documents: (form.documents || []).map(d => doc(d.name, d.required, [...d.types], d.maxmb, { help: d.help || '' })), criteria: (form.criteria || []).map(c => ({ uid: uid('c'), field: ids[c.field] || '', op: c.op, value: c.value, action: c.action, message: c.message || '' })) };
}
export const toPayload = d => ({ name: d.formname.trim(), status: d.status, instructions: d.instructions, sections: d.tabs.map(t => ({ title: t.title, fields: t.fields.map(x => ({ key: x.key || '', uid: x.uid, label: x.label, type: x.fieldtype, required: x.required, options: x.options, help: x.help || '', mapto: x.mapto || '' })) })), documents: d.documents.map(x => ({ name: x.documenttype, required: x.required, types: x.types, maxmb: Number(x.maxmb), help: x.help || '' })), criteria: d.criteria.map(({ field, op, value, action, message }) => ({ field, op, value, action, message })) });
export const allFields = d => d.tabs.flatMap(t => t.fields);
export const removeField = (d, id) => ({ ...dropField(d, id), criteria: d.criteria.filter(c => c.field !== id) });
const low = v => String(v || '').trim().toLowerCase().replace(/\s+/g, ' '), ALWAYS = ['name', 'full name', 'email', 'mobile'];
export function check(d) {
  const e = {}, titles = new Set(), labels = new Set(), maps = new Set(), names = new Set(), seen = new Map(), put = (k, m) => { if (!e[k]) e[k] = m; };
  if (!d.formname.trim()) put('formname', 'Enter the form name');
  for (const t of d.tabs) { const k = low(t.title); if (!k) put(t.uid, 'Enter the section name'); else if (titles.has(k)) put(t.uid, 'Another section has this name'); titles.add(k); }
  for (const x of allFields(d)) {
    const k = low(x.label); if (!k) put(x.uid, 'Enter the question'); else if (ALWAYS.includes(k)) put(x.uid, 'Name, email and mobile are always asked, so this is not needed'); else if (labels.has(k)) put(x.uid, 'This question is already in the form'); labels.add(k);
    if (!TYPES.includes(x.fieldtype)) put(x.uid, 'Choose the type'); if (x.fieldtype === 'Dropdown' && x.options.length < 2) put(x.uid, 'Add at least two options');
    if (x.mapto) { if (maps.has(x.mapto)) put(x.uid, 'Another question is already saved to this detail'); maps.add(x.mapto); if (UGC[x.mapto] && UGC[x.mapto][1] !== x.fieldtype) put(x.uid, `${UGC[x.mapto][0]} must be of type ${UGC[x.mapto][1]}`); if (x.mapto === 'dob' && x.fieldtype !== 'Date') put(x.uid, 'Date of birth must be of type Date'); }
  }
  if (!allFields(d).length) put('form', 'Add at least one question');
  for (const x of d.documents) { const k = low(x.documenttype); if (!k) put(x.uid, 'Enter the document name'); else if (names.has(k)) put(x.uid, 'This document is already in the list'); names.add(k); if (!x.types.length) put(x.uid, 'Choose at least one file type'); if (!(Number(x.maxmb) >= 1 && Number(x.maxmb) <= 10)) put(x.uid, 'Largest size must be 1 to 10 MB'); if (/^photo(graph)?$/.test(k) && x.types.some(t => !['jpg', 'png'].includes(t))) put(x.uid, 'A photo can only be JPG or PNG'); }
  for (const c of d.criteria) {
    const x = allFields(d).find(y => y.uid === c.field), v = String(c.value ?? '').trim(); if (!x) { put(c.uid, 'Choose the question'); continue; } if (!OPS[x.fieldtype]?.[c.op]) { put(c.uid, 'Choose the condition'); continue; }
    if (['min', 'max'].includes(c.op) && (v === '' || !Number.isFinite(Number(v)))) put(c.uid, 'Enter a number'); else if (['minage', 'maxage'].includes(c.op) && !(Number(v) >= 1 && Number(v) <= 120 && Number.isInteger(Number(v)))) put(c.uid, 'Enter an age from 1 to 120'); else if (['after', 'before'].includes(c.op) && !/^\d{4}-\d\d-\d\d$/.test(v)) put(c.uid, 'Enter a date'); else if (!v) put(c.uid, ['oneof', 'notoneof'].includes(c.op) ? 'Choose at least one answer' : 'Enter the word to look for');
    if (x.fieldtype === 'Dropdown' && v && v.split('|').some(o => !x.options.includes(o))) put(c.uid, 'An option was renamed or removed. Choose again.'); if (['oneof', 'notoneof'].includes(c.op) && v && v.split('|').length >= (x.fieldtype === 'Yes/No' ? 2 : x.options.length)) put(c.uid, 'This allows or refuses every answer');
    const k = `${c.field}|${c.op}`; if (seen.has(k)) put(c.uid, 'This condition is already added for the question'); seen.set(k, v); const pair = (a, b) => [a, b].includes(c.op) && seen.get(`${c.field}|${a}`) !== undefined && seen.get(`${c.field}|${b}`) !== undefined && [seen.get(`${c.field}|${a}`), seen.get(`${c.field}|${b}`)];
    for (const [a, b] of [['min', 'max'], ['minage', 'maxage']]) { const p = pair(a, b); if (p && Number(p[0]) > Number(p[1])) put(c.uid, 'The minimum is more than the maximum'); } const p = pair('after', 'before'); if (p && p[0] > p[1]) put(c.uid, 'No date can satisfy both conditions');
  }
  return e;
}
export function serverIssues(d, errors = {}) { const out = {}; for (const [k, m] of Object.entries(errors)) { const p = k.split('.'), hit = p[0] === 'sections' ? (p[2] === 'fields' ? d.tabs[p[1]]?.fields[p[3]] : d.tabs[p[1]]) : ['documents', 'criteria'].includes(p[0]) ? d[p[0]][p[1]] : null; out[hit?.uid || (k === 'name' ? 'formname' : k)] = m; } return out; }
export { newSection, uid };
