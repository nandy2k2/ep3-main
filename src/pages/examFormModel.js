// Draft model and checks for the exam form builder. The server repeats every check (services/examFormDesign.js).
export const TYPES = ['Text', 'Number', 'Date', 'Dropdown', 'Textarea', 'Yes/No'];
export const TYPE_NAMES = { Text: 'Short text', Number: 'Number', Date: 'Date', Dropdown: 'Dropdown', Textarea: 'Long text', 'Yes/No': 'Yes / No' };
let counter = 0;
export const uid = prefix => `${prefix}${Date.now().toString(36)}${(counter += 1)}`;
const text = v => String(v ?? '').trim(), yes = v => /^(yes|true)$/i.test(text(v));
const byOrder = (a, b) => Number(a.order || 0) - Number(b.order || 0);
export const splitOptions = v => [...new Set(String(v || '').split(',').map(text).filter(Boolean))];
export const newField = (fieldtype, extra = {}) => ({ uid: uid('f'), fieldname: '', label: '', fieldtype, required: false, options: [], saved: false, ...extra });
export const newSection = (title = '', fields = []) => ({ uid: uid('s'), title, fields });
export const newDocument = (documenttype = '') => ({ uid: uid('d'), documenttype, required: false, saved: false });
export const READY_FIELDS = [
  { label: "Father's name", fieldtype: 'Text' }, { label: "Mother's name", fieldtype: 'Text' }, { label: 'ABC ID', fieldtype: 'Text' }, { label: 'Address for communication', fieldtype: 'Textarea' },
  { label: 'Medium of examination', fieldtype: 'Dropdown', options: ['English', 'Hindi'] }, { label: 'Previous seat number', fieldtype: 'Text' }, { label: 'Scribe needed', fieldtype: 'Yes/No' }, { label: 'Any fee concession', fieldtype: 'Yes/No' }
];
export const blank = formname => ({ formname, status: 'Active', instructions: '', tabs: [newSection('Form details')], documents: [] });
export const readyMade = formname => {
  const ready = (...labels) => READY_FIELDS.filter(f => labels.includes(f.label)).map(f => newField(f.fieldtype, f));
  return { formname, status: 'Active', instructions: 'Check every detail before you submit. The form can be submitted only once.',
    tabs: [newSection('Personal details', ready("Father's name", "Mother's name", 'ABC ID', 'Address for communication')), newSection('Examination details', ready('Medium of examination', 'Previous seat number', 'Scribe needed')), newSection('Declaration', [newField('Yes/No', { label: 'I confirm that the details given are correct', required: true })])],
    documents: [{ ...newDocument('Photograph'), required: true }, { ...newDocument('Signature'), required: true }] };
};
export function fromForm(form, copy = false) {
  return { formname: text(form.formname), status: form.status === 'Inactive' ? 'Inactive' : 'Active', instructions: form.instructions || '',
    tabs: [...(form.tabs || [])].sort(byOrder).map(t => ({ uid: uid('s'), title: t.title || '', fields: [...(t.fields || [])].sort(byOrder).map(f => ({ uid: uid('f'), fieldname: f.fieldname, label: f.label || '', fieldtype: TYPES.includes(f.fieldtype) ? f.fieldtype : 'Text', required: yes(f.required), options: splitOptions(f.options), saved: !copy })) })),
    documents: [...(form.documents || [])].sort(byOrder).map(d => ({ uid: uid('d'), documenttype: d.documenttype || '', required: yes(d.required), saved: !copy })) };
}
export const toPayload = d => ({ formname: text(d.formname), status: d.status, instructions: text(d.instructions),
  tabs: d.tabs.map(t => ({ title: text(t.title), fields: t.fields.map(f => ({ fieldname: f.fieldname, label: text(f.label), fieldtype: f.fieldtype, required: f.required ? 'Yes' : 'No', options: f.fieldtype === 'Dropdown' ? f.options : [] })) })),
  documents: d.documents.map(x => ({ documenttype: text(x.documenttype), required: x.required ? 'Yes' : 'No' })) });
export function check(d) {
  const issues = {}, put = (id, message) => { if (!issues[id]) issues[id] = message; }, names = new Set();
  if (!text(d.formname)) put('formname', 'Enter the form name'); else if (text(d.formname).length > 120) put('formname', 'Keep the form name within 120 characters');
  if (text(d.instructions).length > 2000) put('instructions', 'Keep the instructions within 2,000 characters');
  d.tabs.forEach(t => {
    const title = text(t.title), labels = new Set();
    if (!title) put(t.uid, 'Enter the section name'); else if (title.length > 80) put(t.uid, 'Keep the section name within 80 characters'); else if (names.has(title.toLowerCase())) put(t.uid, 'Another section has this name');
    names.add(title.toLowerCase());
    t.fields.forEach(f => {
      const label = text(f.label);
      if (!label) put(f.uid, 'Enter the question'); else if (label.length > 200) put(f.uid, 'Keep the question within 200 characters'); else if (labels.has(label.toLowerCase())) put(f.uid, 'This question is already in the section');
      labels.add(label.toLowerCase());
      if (f.fieldtype === 'Dropdown') { if (f.options.length < 2) put(f.uid, 'Add at least two options'); else if (new Set(f.options.map(o => o.toLowerCase())).size !== f.options.length) put(f.uid, 'An option is repeated'); }
    });
  });
  const docs = new Set();
  d.documents.forEach(x => { const n = text(x.documenttype); if (!n) put(x.uid, 'Enter the document name'); else if (n.length > 100) put(x.uid, 'Keep the document name within 100 characters'); else if (docs.has(n.toLowerCase())) put(x.uid, 'This document is already in the list'); docs.add(n.toLowerCase()); });
  if (d.status === 'Active' && !d.tabs.some(t => t.fields.length) && !d.documents.length) put('form', 'Add at least one field or document, or make the form Inactive');
  return issues;
}
// Turns the server's position keys (tabs.0.fields.2) into the ids used on screen.
export function serverIssues(d, errors = {}) {
  return Object.fromEntries(Object.entries(errors).map(([key, message]) => {
    const [kind, t, , f] = key.split('.');
    return [kind === 'tabs' ? (f === undefined ? d.tabs[t]?.uid : d.tabs[t]?.fields[f]?.uid) : kind === 'documents' ? d.documents[t]?.uid : key, message];
  }));
}
const mapFields = (d, fn) => ({ ...d, tabs: d.tabs.map(t => ({ ...t, fields: fn(t.fields, t) })) });
export const patchField = (d, id, patch) => mapFields(d, fields => (fields.some(f => f.uid === id) ? fields.map(f => (f.uid === id ? { ...f, ...patch } : f)) : fields));
export const dropField = (d, id) => mapFields(d, fields => (fields.some(f => f.uid === id) ? fields.filter(f => f.uid !== id) : fields));
export const insertField = (d, section, field, at) => ({ ...d, tabs: d.tabs.map(t => (t.uid !== section ? t : { ...t, fields: at === undefined || at < 0 ? [...t.fields, field] : [...t.fields.slice(0, at), field, ...t.fields.slice(at)] })) });
export function moveField(d, id, section, at) { const field = d.tabs.flatMap(t => t.fields).find(f => f.uid === id); return field ? insertField(dropField(d, id), section, field, at) : d; }

export const IMPORT_SAMPLE = [
  { Section: 'Personal details', Question: "Father's name", Type: 'Short text', Required: 'Yes', Options: '' }, { Section: 'Personal details', Question: 'Date of birth', Type: 'Date', Required: 'Yes', Options: '' },
  { Section: 'Examination details', Question: 'Medium of examination', Type: 'Dropdown', Required: 'Yes', Options: 'English, Hindi' }, { Section: 'Examination details', Question: 'Scribe needed', Type: 'Yes / No', Required: 'No', Options: '' }, { Section: 'Examination details', Question: 'Remarks', Type: 'Long text', Required: 'No', Options: '' }
];
const plain = v => text(v).toLowerCase().replace(/[^a-z]/g, '');
const TYPE_BY_NAME = Object.fromEntries(TYPES.flatMap(t => [[plain(t), t], [plain(TYPE_NAMES[t]), t]]));
export function readRows(rows, draft) {
  const seen = new Set(draft.tabs.flatMap(t => t.fields.map(f => `${text(t.title).toLowerCase()}|${text(f.label).toLowerCase()}`)));
  return rows.map((raw, i) => {
    const row = Object.fromEntries(Object.entries(raw).map(([k, v]) => [plain(k), text(v)])), section = row.section, label = row.question || row.label, fieldtype = TYPE_BY_NAME[plain(row.type || 'Text')], options = splitOptions(row.options), key = `${text(section).toLowerCase()}|${text(label).toLowerCase()}`;
    if (!section && !label) return null;
    const error = !section ? 'Section is empty' : section.length > 80 ? 'Section name is too long' : !label ? 'Question is empty' : label.length > 200 ? 'Question is too long' : !fieldtype ? `Type must be one of: ${Object.values(TYPE_NAMES).join(', ')}` : row.required && !/^(yes|no)$/i.test(row.required) ? 'Required must be Yes or No' : fieldtype === 'Dropdown' && options.length < 2 ? 'A dropdown needs at least two options' : seen.has(key) ? 'This question is already in the section' : '';
    seen.add(key);
    return { rowNumber: i + 2, section, label, fieldtype, required: yes(row.required), options: fieldtype === 'Dropdown' ? options : [], error };
  }).filter(Boolean);
}
export function addRows(draft, rows) {
  const tabs = draft.tabs.map(t => ({ ...t, fields: [...t.fields] }));
  rows.forEach(r => { let t = tabs.find(x => text(x.title).toLowerCase() === r.section.toLowerCase()); if (!t) { t = newSection(r.section); tabs.push(t); } t.fields.push(newField(r.fieldtype, { label: r.label, required: r.required, options: r.options })); });
  return { ...draft, tabs };
}
