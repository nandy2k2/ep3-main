// Field checks for the Smart admission form. Pure functions: (form, fields) -> { key: message }.
// Keys: core fields use their name (e.g. "email"), custom fields "x:<fieldname>", panel parts their stored field.
export const EDUCATION_PANELS = {
  educationpanel10th: { level: '10th', result: 'result_status_10th', inst: 'board_10th', type: 'marks_type_10th', marks: 'marks_10', cgpa: 'cgpa_10', title: 'Class 10', instLabel: 'Board' },
  educationpanel12th: { level: '12th', result: 'result_status_12th', inst: 'board_12th', type: 'marks_type_12th', marks: 'marks_12', cgpa: 'cgpa_12', title: 'Class 12', instLabel: 'Board' },
  educationpanelug: { level: 'UG', result: 'result_status_UG', inst: 'University_UG', type: 'marks_type_UG', marks: 'marks_UG', cgpa: 'cgpa_UG', title: 'UG degree', instLabel: 'University' },
  educationpanelpg: { level: 'PG', result: 'result_status_PG', inst: 'University_PG', type: 'marks_type_PG', marks: 'marks_PG', cgpa: 'cgpa_PG', title: 'PG degree', instLabel: 'University' }
};
// Address block 2: two addresses with the same inputs, saved in their own columns.
const addressKeys = p => ({ address: `${p}_address`, country: `${p}_country`, state: `${p}_state`, district: `${p}_district`, pin: `${p}_pin` });
export const SAME_ADDRESS = 'correspondence_same';
export const ADDRESS_PARTS = { permanent: { title: 'Permanent address', ...addressKeys('permanent') }, correspondence: { title: 'Correspondence address', ...addressKeys('correspondence') } };
const ADDRESS_INPUTS = ['address', 'country', 'state', 'district', 'pin'];
export const ADDRESS_COLUMNS = Object.values(ADDRESS_PARTS).flatMap(c => ADDRESS_INPUTS.map(k => c[k]));
export const copyPermanent = form => (form[SAME_ADDRESS] === 'Yes' ? { ...form, ...Object.fromEntries(ADDRESS_INPUTS.map(k => [ADDRESS_PARTS.correspondence[k], form[ADDRESS_PARTS.permanent[k]] ?? ''])) } : form);
export const addressText = (form, part) => ADDRESS_INPUTS.map(k => form[ADDRESS_PARTS[part][k]]).filter(Boolean).join(', ');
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
function validateAddresses(form, required) {
  const e = {}, ask = { address: 'Enter the address', country: 'Choose the country', state: 'Choose the state', district: 'Choose the district', pin: 'Enter the PIN code' };
  for (const [part, c] of Object.entries(ADDRESS_PARTS)) {
    if (part === 'correspondence' && form[SAME_ADDRESS] === 'Yes') continue;
    if (!required && ADDRESS_INPUTS.every(k => blank(form[c[k]]))) continue;
    for (const k of ADDRESS_INPUTS) if (blank(form[c[k]])) e[c[k]] = ask[k];
    const india = blank(form[c.country]) || /^india$/i.test(String(form[c.country]).trim());
    if (!e[c.pin] && !(india ? isPin(form[c.pin]) : /^[A-Za-z0-9][A-Za-z0-9 -]{1,9}$/.test(String(form[c.pin]).trim()))) e[c.pin] = india ? 'Enter a 6-digit PIN code' : 'Enter a valid postal code';
    if (String(form[c.address] || '').length > 500) e[c.address] = 'Keep this under 500 characters';
  }
  return e;
}

export function validatePanel(field, form) {
  const e = {}, required = field.isrequired === 'Yes';
  if (field.type === 'addresspanel2') return validateAddresses(form, required);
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
    if (f.type === 'addresspanel' || f.type === 'addresspanel2' || EDUCATION_PANELS[f.type]) Object.assign(e, validatePanel(f, form));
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

// Labels of the inputs on a step, sent to the AI check so it judges only this step.
export function stepLabels(step) {
  if (step.kind === 'core') return ['Academic year', 'Program', 'Name', 'Email', 'Phone'];
  if (step.kind === 'personal') return ['Gender', 'Category', 'EWS', 'PH', 'Minority', 'Date of birth', 'Age'];
  if (step.kind === 'documents') return ['Documents'];
  if (step.kind === 'page') return step.sections.flatMap(s => s.fields.flatMap(f => (EDUCATION_PANELS[f.type] ? [`${EDUCATION_PANELS[f.type].title} result status`, `${EDUCATION_PANELS[f.type].title} marks`, f.label] : f.type === 'addresspanel2' ? ['Permanent address', 'Correspondence address', f.label] : f.type === 'addresspanel' ? ['Country', 'State', 'District', f.label] : [f.label])));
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
