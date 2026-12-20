// Field checks for the Smart admission form. Pure functions: (form, fields) -> { key: message }.
// Keys: core fields use their name (e.g. "email"), custom fields "x:<fieldname>", panel parts their stored field.
export const EDUCATION_PANELS = {
  educationpanel10th: { level: '10th', result: 'result_status_10th', inst: 'board_10th', type: 'marks_type_10th', marks: 'marks_10', cgpa: 'cgpa_10', title: 'Class 10', instLabel: 'Board' },
  educationpanel12th: { level: '12th', result: 'result_status_12th', inst: 'board_12th', type: 'marks_type_12th', marks: 'marks_12', cgpa: 'cgpa_12', title: 'Class 12', instLabel: 'Board' },
  educationpanelug: { level: 'UG', result: 'result_status_UG', inst: 'University_UG', type: 'marks_type_UG', marks: 'marks_UG', cgpa: 'cgpa_UG', title: 'UG degree', instLabel: 'University' },
  educationpanelpg: { level: 'PG', result: 'result_status_PG', inst: 'University_PG', type: 'marks_type_PG', marks: 'marks_PG', cgpa: 'cgpa_PG', title: 'PG degree', instLabel: 'University' }
};
export const RESULT_STATUSES = ['Declared', 'Awaited'];
export const MARKS_TYPES = ['Percentage', 'CGPA', 'Grade'];
export const GRADES = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'D', 'E1', 'E2'];

const blank = v => v === undefined || v === null || String(v).trim() === '';
const digits = v => String(v || '').replace(/[\s-]/g, '');
export const isEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || '').trim());
export const isPhone = v => /^(\+?\d{1,3})?\d{10}$/.test(digits(v));
const isPin = v => /^\d{6}$/.test(digits(v));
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

export function validatePersonal(form) {
  const e = {};
  if (!blank(form.pin) && !isPin(form.pin)) e.pin = 'Enter a 6-digit PIN code';
  if (!blank(form.dateofbirth)) {
    if (!validDate(form.dateofbirth)) e.dateofbirth = 'Enter a valid date';
    else if (new Date(form.dateofbirth) > today()) e.dateofbirth = 'Date of birth cannot be in the future';
    else if (Number(form.age) > 0 && Number(form.age) < 10) e.dateofbirth = 'Please check the date of birth';
  }
  for (const list of ['tenthsubjectmarks', 'twelvesubjectmarks']) {
    (form[list] || []).forEach((row, i) => {
      if (blank(row.subject) && blank(row.marks)) return;
      if (blank(row.subject)) e[`${list}.${i}.subject`] = 'Enter the subject';
      if (blank(row.marks)) e[`${list}.${i}.marks`] = 'Enter the marks';
      else if (Number.isNaN(Number(row.marks)) || Number(row.marks) < 0 || Number(row.marks) > 100) e[`${list}.${i}.marks`] = 'Marks must be 0–100';
    });
  }
  return e;
}

export function validatePanel(field, form) {
  const e = {}, required = field.isrequired === 'Yes';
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
    if (f.type === 'addresspanel' || EDUCATION_PANELS[f.type]) Object.assign(e, validatePanel(f, form));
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
  if (step.kind === 'personal') return ['Gender', 'Category', 'EWS', 'PH', 'Minority', 'Date of birth', 'Age', 'Address', 'Pin', 'Tenth subjects and marks', 'Twelve subjects and marks'];
  if (step.kind === 'documents') return ['Documents'];
  if (step.kind === 'page') return step.sections.flatMap(s => s.fields.flatMap(f => (EDUCATION_PANELS[f.type] ? [`${EDUCATION_PANELS[f.type].title} result status`, `${EDUCATION_PANELS[f.type].title} marks`, f.label] : f.type === 'addresspanel' ? ['Country', 'State', 'District', f.label] : [f.label])));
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
