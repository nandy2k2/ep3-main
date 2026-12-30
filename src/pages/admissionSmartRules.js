// Field checks for the Smart admission form. Pure functions: (form, fields) -> { key: message }.
// Keys: core fields use their name (e.g. "email"), custom fields "x:<fieldname>", panel parts their stored field.
export const EDUCATION_PANELS = {
  educationpanel10th: { level: '10th', result: 'result_status_10th', inst: 'board_10th', type: 'marks_type_10th', marks: 'marks_10', cgpa: 'cgpa_10', title: 'Class 10', instLabel: 'Board' },
  educationpanel12th: { level: '12th', result: 'result_status_12th', inst: 'board_12th', type: 'marks_type_12th', marks: 'marks_12', cgpa: 'cgpa_12', title: 'Class 12', instLabel: 'Board' },
  educationpanelug: { level: 'UG', result: 'result_status_UG', inst: 'University_UG', type: 'marks_type_UG', marks: 'marks_UG', cgpa: 'cgpa_UG', title: 'UG degree', instLabel: 'University' },
  educationpanelpg: { level: 'PG', result: 'result_status_PG', inst: 'University_PG', type: 'marks_type_PG', marks: 'marks_PG', cgpa: 'cgpa_PG', title: 'PG degree', instLabel: 'University' }
};
// Address block 2 and 3: a permanent and a correspondence address, saved in the same columns. Block 3 also asks for
// the city, so a form shows only one of the two blocks.
const addressKeys = p => ({ address: `${p}_address`, country: `${p}_country`, state: `${p}_state`, district: `${p}_district`, city: `${p}_city`, pin: `${p}_pin` });
export const SAME_ADDRESS = 'correspondence_same';
export const ADDRESS_PARTS = { permanent: { title: 'Permanent address', ...addressKeys('permanent') }, correspondence: { title: 'Correspondence address', ...addressKeys('correspondence') } };
const ADDRESS_INPUTS = ['address', 'country', 'state', 'district', 'city', 'pin'];
export const ADDRESS_LABELS = { address: 'Address', country: 'Country', state: 'State', district: 'District', city: 'City', pin: 'PIN code' };
export const isOther = v => /^others?$/i.test(String(v ?? '').trim());
export const isAddressBlock = type => type === 'addresspanel2' || type === 'addresspanel3';
export const addressInputs = type => ADDRESS_INPUTS.filter(k => k !== 'city' || type === 'addresspanel3');
export const ADDRESS_COLUMNS = Object.values(ADDRESS_PARTS).flatMap(c => ADDRESS_INPUTS.map(k => c[k]));
export const copyPermanent = form => (form[SAME_ADDRESS] === 'Yes' ? { ...form, ...Object.fromEntries(ADDRESS_INPUTS.map(k => [ADDRESS_PARTS.correspondence[k], form[ADDRESS_PARTS.permanent[k]] ?? ''])) } : form);
export const addressText = (form, part, type) => addressInputs(type).map(k => form[ADDRESS_PARTS[part][k]]).filter(Boolean).join(', ');
// Diploma block (type diplomapanel). The server checks the same rules (backend-main/utils/admissionDiplomaBlock.js).
export const DIPLOMA = 'diplomapanel';
export const DIPLOMA_LABELS = { diploma_program: 'Diploma program name', diploma_university: 'Name of university', diploma_college: 'Diploma college name', diploma_year: 'Year of passing', diploma_medium: 'Diploma medium', diploma_result_status: 'Status of diploma result', diploma_score_type: 'Diploma score type', diploma_score: 'Diploma score' };
export const DIPLOMA_COLUMNS = Object.keys(DIPLOMA_LABELS);
export const DIPLOMA_MEDIUMS = ['English', 'Hindi', 'Gujarati', 'Assamese', 'Bengali', 'Bodo', 'Dogri', 'Kannada', 'Kashmiri', 'Konkani', 'Maithili', 'Malayalam', 'Manipuri', 'Marathi', 'Nepali', 'Odia', 'Punjabi', 'Sanskrit', 'Santali', 'Sindhi', 'Tamil', 'Telugu', 'Urdu'];
// This year and the 15 years before it; next year too until the result is declared, for applicants in their final year.
export const diplomaYears = (status, saved, now = new Date()) => {
  const last = now.getFullYear() + (status === 'Declared' ? 0 : 1), list = Array.from({ length: last - now.getFullYear() + 16 }, (_, i) => String(last - i));
  return /^\d{4}$/.test(saved || '') && Number(saved) < Number(list[list.length - 1]) ? [...list, String(saved)] : list;
};
export const afterDiploma = (form, name, now = new Date()) => {
  if (name === 'diploma_score_type') return { ...form, diploma_score: '' };
  if (name !== 'diploma_result_status') return form;
  return form.diploma_result_status === 'Declared' ? { ...form, diploma_year: Number(form.diploma_year) > now.getFullYear() ? '' : form.diploma_year } : { ...form, diploma_score_type: '', diploma_score: '' };
};
export const RESULT_STATUSES = ['Declared', 'Awaited'];
export const MARKS_TYPES = ['Percentage', 'CGPA', 'Grade'];
export const GRADES = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'D', 'E1', 'E2'];

const blank = v => v === undefined || v === null || String(v).trim() === '';
const digits = v => String(v || '').replace(/[\s-]/g, '');
export const isEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || '').trim());
const isPin = v => /^\d{6}$/.test(digits(v));
export const isPhone = v => /^(\+?\d{1,3})?\d{10}$/.test(digits(v));
const validDate = v => !Number.isNaN(new Date(v).getTime());
const today = () => { const d = new Date(); d.setHours(23, 59, 59, 999); return d; };

// Format rules guessed from a field's name or label (aadhaar, pan, pin, email, phone).
export function smartRule(field) {
  const key = `${field.fieldname || ''} ${field.label || ''}`.toLowerCase();
  if (/aadh?a+r/.test(key)) return { test: v => /^\d{12}$/.test(digits(v)), msg: 'Enter the 12-digit Aadhaar number' };
  if (/\bpan\b|pan_?(no|number|card)/.test(key)) return { test: v => /^[A-Z]{5}\d{4}[A-Z]$/i.test(String(v).trim()), msg: 'Enter a valid PAN (e.g. ABCDE1234F)' };
  if (/\bpin\b|pincode|pin_?code|postal/.test(key)) return { test: isPin, msg: 'Enter a 6-digit PIN code' };
  if (/e-?mail/.test(key)) return { test: isEmail, msg: 'Enter a valid email address' };
  if (/phone|mobile|whatsapp|contact_?no/.test(key)) return { test: isPhone, msg: 'Enter a valid 10-digit mobile number' };
  return null;
}

export function validateCore(form, { crm = false, needPassword = false } = {}) {
  const e = {};
  if (!crm) {
    if (blank(form.academicyear)) e.academicyear = 'Choose the academic year';
    if (blank(form.programcode)) e.programcode = 'Choose the program you are applying for';
  }
  if (blank(form.name)) e.name = 'Enter your full name';
  else if (String(form.name).trim().length < 2) e.name = 'Name looks too short';
  if (blank(form.email)) e.email = 'Enter your email';
  else if (!isEmail(form.email)) e.email = 'Enter a valid email address';
  if (blank(form.phone)) e.phone = 'Enter your mobile number';
  else if (!isPhone(form.phone)) e.phone = 'Enter a valid 10-digit mobile number';
  if (needPassword) {
    if (blank(form.password) || String(form.password).length < 6) e.password = 'Choose a password of at least 6 characters';
    else if (form.confirmpassword !== undefined && form.confirmpassword !== form.password) e.confirmpassword = 'Passwords do not match';
  }
  return e;
}

// Applicants must be at least this old today (the server checks the same on submit).
export const MIN_AGE = 16;
export const latestBirthDate = (now = new Date()) => `${now.getFullYear() - MIN_AGE}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
export function validatePersonal(form) {
  const e = {};
  if (blank(form.dateofbirth)) e.dateofbirth = 'Enter your date of birth';
  else if (!validDate(form.dateofbirth)) e.dateofbirth = 'Enter a valid date';
  else if (new Date(form.dateofbirth) > today()) e.dateofbirth = 'Date of birth cannot be in the future';
  else if (String(form.dateofbirth).slice(0, 10) > latestBirthDate()) e.dateofbirth = `You must be at least ${MIN_AGE} years old to apply`;
  return e;
}

// An optional address may be left blank, but one that is started must be complete.
function validateAddresses(form, required, type) {
  const inputs = addressInputs(type);
  const e = {}, ask = { address: 'Enter the address', country: 'Choose the country', state: 'Choose the state', district: 'Choose the district', city: 'Enter the city', pin: 'Enter the PIN code' };
  for (const [part, c] of Object.entries(ADDRESS_PARTS)) {
    if (part === 'correspondence' && form[SAME_ADDRESS] === 'Yes') continue;
    if (!required && inputs.every(k => blank(form[c[k]]))) continue;
    for (const k of inputs) if (blank(form[c[k]])) e[c[k]] = ask[k];
    // Block 3: a place that is not in the list is typed, so “Other” itself is not an answer.
    if (type === 'addresspanel3') for (const k of ['country', 'state', 'district']) if (!e[c[k]] && (isOther(form[c[k]]) || !/\p{L}/u.test(form[c[k]]))) e[c[k]] = `Type the ${k} name`;
    const india = blank(form[c.country]) || /^india$/i.test(String(form[c.country]).trim());
    if (!e[c.pin] && !(india ? isPin(form[c.pin]) : /^[A-Za-z0-9][A-Za-z0-9 -]{1,9}$/.test(String(form[c.pin]).trim()))) e[c.pin] = india ? 'Enter a 6-digit PIN code' : 'Enter a valid postal code';
    if (String(form[c.address] || '').length > 500) e[c.address] = 'Keep this under 500 characters';
  }
  return e;
}

function validateDiploma(form, required, now = new Date()) {
  const e = {}, v = k => String(form[k] ?? '').trim();
  if (!required && DIPLOMA_COLUMNS.every(k => !v(k))) return e;
  const ask = { diploma_program: 'Enter the diploma program name', diploma_university: 'Enter the name of the university', diploma_college: 'Enter the diploma college name', diploma_year: 'Choose the year of passing', diploma_medium: 'Choose the diploma medium', diploma_result_status: 'Choose the result status' };
  for (const [k, m] of Object.entries(ask)) if (!v(k)) e[k] = m;
  for (const k of ['diploma_program', 'diploma_university', 'diploma_college']) if (v(k).length > 200) e[k] = 'Keep this under 200 characters';
  const declared = v('diploma_result_status') === 'Declared', last = now.getFullYear() + (declared ? 0 : 1);
  if (v('diploma_year') && Number(v('diploma_year')) > last) e.diploma_year = `Choose a year up to ${last}`;
  if (!declared) return e;
  const type = v('diploma_score_type'), score = v('diploma_score');
  if (!type) e.diploma_score_type = 'Choose the score type';
  else if (type === 'Grade') { if (!/^(?=.*[A-Za-z])[A-Za-z0-9+\- ]{1,20}$/.test(score)) e.diploma_score = 'Enter the grade, for example A+'; }
  else { const max = type === 'CGPA' ? 10 : 100; if (!/^\d{1,3}(\.\d{1,2})?$/.test(score) || Number(score) <= 0 || Number(score) > max) e.diploma_score = `Enter a ${type === 'CGPA' ? 'CGPA' : 'percentage'} between 0 and ${max}, with up to 2 decimals`; }
  return e;
}

export function validatePanel(field, form) {
  const e = {}, required = field.isrequired === 'Yes';
  if (field.type === DIPLOMA) return validateDiploma(form, required);
  if (isAddressBlock(field.type)) return validateAddresses(form, required, field.type);
  if (field.type === 'addresspanel') {
    const any = ['country_form', 'state_form', 'district_form'].some(k => !blank(form[k]));
    if (required || any) {
      if (blank(form.country_form)) e.country_form = 'Choose the country';
      if (blank(form.state_form)) e.state_form = 'Choose the state';
      if (blank(form.district_form)) e.district_form = 'Choose the district';
    }
    return e;
  }
  const c = EDUCATION_PANELS[field.type];
  if (!c) return e;
  const any = [c.result, c.inst, c.type].some(k => !blank(form[k])) || Number(form[c.marks]) > 0 || (!blank(form[c.cgpa]) && form[c.cgpa] !== 'NA');
  if (!required && !any) return e;
  if (blank(form[c.result])) { e[c.result] = 'Choose the result status'; return e; }
  if (form[c.result] === 'Awaited') return e;
  if (blank(form[c.inst])) e[c.inst] = `Choose the ${c.instLabel.toLowerCase()}`;
  if (blank(form[c.type])) { e[c.type] = 'Choose how marks are given'; return e; }
  if (form[c.type] === 'Percentage') {
    const m = Number(form[c.marks]);
    if (blank(form[c.marks]) || Number.isNaN(m) || m <= 0 || m > 100) e[c.marks] = 'Enter a percentage between 0 and 100';
  } else if (form[c.type] === 'CGPA') {
    const g = Number(form[c.cgpa]);
    if (blank(form[c.cgpa]) || form[c.cgpa] === 'NA' || Number.isNaN(g) || g <= 0 || g > 10) e[c.cgpa] = 'Enter a CGPA between 0 and 10';
  } else if (blank(form[c.cgpa]) || form[c.cgpa] === 'NA') e[c.cgpa] = 'Choose the grade';
  return e;
}

export function validateField(field, value) {
  const required = field.isrequired === 'Yes';
  if (blank(value)) return required ? `${field.label} is required` : '';
  const v = String(value).trim();
  if (field.type === 'number' && Number.isNaN(Number(v))) return 'Enter a number';
  if (field.type === 'date') {
    if (!validDate(v)) return 'Enter a valid date';
    if (/birth|dob/i.test(`${field.fieldname} ${field.label}`) && new Date(v) > today()) return 'Date cannot be in the future';
  }
  if (field.type === 'dropdown' && (field.options || []).length && !(field.options || []).includes(v)) return 'Choose one of the options';
  if (field.type === 'textarea' && v.length > 3000) return 'Keep this under 3000 characters';
  if (field.type === 'text' && v.length > 300) return 'Keep this under 300 characters';
  const rule = smartRule(field);
  if (rule && !rule.test(v)) return rule.msg;
  return '';
}

// All checks for one custom page (list of sections with fields).
export function validateSections(sections, form) {
  const e = {};
  for (const s of sections) for (const f of s.fields) {
    if (f.type === 'addresspanel' || f.type === DIPLOMA || isAddressBlock(f.type) || EDUCATION_PANELS[f.type]) Object.assign(e, validatePanel(f, form));
    else { const m = validateField(f, form.extraFields?.[f.fieldname]); if (m) e[`x:${f.fieldname}`] = m; }
  }
  return e;
}

export const groupPages = (fields = []) => {
  const pages = new Map();
  for (const f of fields) {
    const page = f.page || 'Page 1', section = f.section || 'Additional Details';
    if (!pages.has(page)) pages.set(page, new Map());
    const m = pages.get(page);
    if (!m.has(section)) m.set(section, []);
    m.get(section).push(f);
  }
  return [...pages.entries()].map(([page, m]) => ({ page, sections: [...m.entries()].map(([section, list]) => ({ section, fields: list })) }));
};

// Class 10 and Class 12 blocks: when the page also has a "Year of passing" field, Board is shown at the top in that
// field's place and the year goes inside the block, where Board was. Only the places change, not what is saved.
// Returns the sections with items: { field, year? } or { field, board: true } for the Board input on its own.
const LEVEL_WORDS = { '10th': /\b(10|10th|x|xth|tenth|ssc|sslc|matric\w*)\b/, '12th': /\b(12|12th|xii|xiith|twelfth|hsc|puc|intermediate)\b/ };
const yearLevel = f => {
  if (f.type && (EDUCATION_PANELS[f.type] || f.type === DIPLOMA)) return '';
  const key = `${f.fieldname || ''} ${f.label || ''}`.toLowerCase().replace(/[_-]+/g, ' ');
  if (!/year/.test(key) || !/pass/.test(key)) return '';
  return Object.keys(LEVEL_WORDS).find(l => LEVEL_WORDS[l].test(key)) || (/\b(ug|pg|iti|phd|mphil)\b|graduat|degree|diploma|bachelor|master|qualifying/.test(key) ? '' : 'any'); // another qualification's year stays where it is
};
export function placeBoards(sections = []) {
  const out = sections.map(s => ({ ...s, items: s.fields.map(field => ({ field })) }));
  for (const level of Object.keys(LEVEL_WORDS)) {
    const isPanel = i => !i.board && i.field.type === `educationpanel${level}`;
    const home = out.find(s => s.items.some(isPanel)); if (!home) continue;
    const alone = home.items.filter(i => LEVEL_WORDS[EDUCATION_PANELS[i.field.type]?.level]).length === 1; // a plain "Year of passing" belongs to the only block of its section
    const isYear = i => !i.board && yearLevel(i.field) === level;
    let from = out.find(s => s.items.some(isYear)), at = from ? from.items.findIndex(isYear) : -1;
    if (!from && alone) { from = home; at = home.items.findIndex(i => !i.board && yearLevel(i.field) === 'any'); }
    if (!from || at < 0) continue;
    const panel = home.items.find(isPanel), year = from.items[at].field, board = { field: panel.field, board: true };
    const before = from === home ? at < home.items.indexOf(panel) : out.indexOf(from) < out.indexOf(home);
    if (before) from.items[at] = board;
    else { from.items.splice(at, 1); home.items.splice(home.items.indexOf(panel), 0, board); }
    panel.year = year;
  }
  return out.filter(s => s.items.length || !s.fields.length);
}

// Labels of the inputs on a step, sent to the AI check so it judges only this step.
export function stepLabels(step) {
  if (step.kind === 'core') return ['Academic year', 'Program', 'Name', 'Email', 'Phone'];
  if (step.kind === 'personal') return ['Gender', 'Category', 'EWS', 'PH', 'Minority', 'Date of birth', 'Age'];
  if (step.kind === 'documents') return ['Documents'];
  if (step.kind === 'page') return step.sections.flatMap(s => s.fields.flatMap(f => (EDUCATION_PANELS[f.type] ? [`${EDUCATION_PANELS[f.type].title} result status`, `${EDUCATION_PANELS[f.type].title} marks`, f.label] : f.type === DIPLOMA ? [...Object.values(DIPLOMA_LABELS), f.label] : isAddressBlock(f.type) ? ['Permanent address', 'Correspondence address', f.label] : f.type === 'addresspanel' ? ['Country', 'State', 'District', f.label] : [f.label])));
  return [];
}

export const calculateAge = (dob, on) => {
  if (!dob || !on) return '';
  const b = new Date(dob), a = new Date(on);
  if (Number.isNaN(b.getTime()) || Number.isNaN(a.getTime())) return '';
  let age = a.getFullYear() - b.getFullYear();
  const m = a.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && a.getDate() < b.getDate())) age -= 1;
  return age >= 0 ? age : '';
};

// ---------- documents ----------
// Only the documents set for the form (Form setup > Documents, or the Form documents page) are asked for, plus Photo,
// which every form has. STANDARD_DOCUMENTS are just suggestions in the editor.
export const STANDARD_DOCUMENTS = ['Photo', 'Marksheet', 'ID Card', 'Admit Card', 'Address Proof', '10th Marksheet', '12th Marksheet', 'Aadhar card', 'Leaving or Transfer certificate', 'Castecertificate', 'Migration certificate'];
export const MAX_FILE_MB = 10;
export const isPhoto = name => /^(passport[\s-]*(size[\s-]*)?)?photo(graph)?$/i.test(String(name || '').trim());
export const fileTypes = v => [...new Set(String(v || '').split(/[,;\s]+/).map(t => t.replace(/^\./, '').toLowerCase()).filter(Boolean))];
export const megabytes = v => { const m = /^(\d+(?:\.\d+)?)\s*(kb|mb)?$/i.exec(String(v || '').trim()), n = m ? Number(m[1]) / (/kb/i.test(m[2] || '') ? 1024 : 1) : 0; return n > 0 ? Math.min(n, MAX_FILE_MB) : MAX_FILE_MB; };
const sameName = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();
const toDocument = d => ({ name: d.documentname, hint: d.description || '', required: d.required === 'Yes' && d.status !== 'Inactive', types: isPhoto(d.documentname) ? ['jpg', 'jpeg', 'png'] : fileTypes(d.allowedfiletypes), mb: megabytes(d.maxfilesize) });
export const documentList = rows => {
  const active = (rows || []).filter(d => d.documentname && (d.status !== 'Inactive' || isPhoto(d.documentname))).sort((a, b) => (a.displayorder || 0) - (b.displayorder || 0)).map(toDocument);
  return active.some(d => isPhoto(d.name)) ? active : [toDocument({ documentname: 'Photo', description: 'Recent passport size photo' }), ...active];
};
export const documentsFor = (form, name) => (form.documents || []).filter(d => sameName(d.documenttype, name));
export const fileProblem = (doc, file) => {
  const ext = (/\.([a-z0-9]+)$/i.exec(file.name || '') || [])[1]?.toLowerCase();
  if (doc.types.length && !doc.types.includes(ext)) return `${doc.name}: upload a ${doc.types.join(', ').toUpperCase()} file.`;
  return file.size > doc.mb * 1024 * 1024 ? `${doc.name}: the file must be ${Number(doc.mb.toFixed(2))} MB or smaller.` : '';
};
export const validateDocuments = (list, form) => Object.fromEntries(list.filter(d => d.required && !documentsFor(form, d.name).length).map(d => [`doc:${d.name}`, 'Upload this document to continue']));
