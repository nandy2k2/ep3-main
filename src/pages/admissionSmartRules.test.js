import { smartRule, stepLabels, validateCore, validateField, validatePanel, validatePersonal, validateSections } from './admissionSmartRules';

test('core step needs a program, a valid name, email, mobile and (for new applicants) a password', () => {
  expect(validateCore({ academicyear: '2026-27' }, { needPassword: true })).toEqual({ programcode: 'Choose the program you are applying for', name: 'Enter your full name', email: 'Enter your email', phone: 'Enter your mobile number', password: 'Choose a password of at least 6 characters' });
  expect(validateCore({ academicyear: '2026-27', programcode: 'BBA', name: 'Asha Rao', email: 'asha@x', phone: '12345', password: 'secret1', confirmpassword: 'secret2' }, { needPassword: true }))
    .toEqual({ email: 'Enter a valid email address', phone: 'Enter a valid 10-digit mobile number', confirmpassword: 'Passwords do not match' });
  expect(validateCore({ name: 'Asha Rao', email: 'asha@x.in', phone: '+91 98765 43210' }, { crm: true })).toEqual({});
});

test('personal step checks PIN, date of birth and subject marks rows', () => {
  const e = validatePersonal({ pin: '1234', dateofbirth: '2999-01-01', tenthsubjectmarks: [{ subject: 'Maths', marks: '120' }, { subject: '', marks: '' }], twelvesubjectmarks: [{ subject: '', marks: '80' }] });
  expect(e).toEqual({ pin: 'Enter a 6-digit PIN code', dateofbirth: 'Date of birth cannot be in the future', 'tenthsubjectmarks.0.marks': 'Marks must be 0–100', 'twelvesubjectmarks.0.subject': 'Enter the subject' });
});

test('custom fields: required, type, options and formats guessed from the name', () => {
  expect(validateField({ label: 'Father name', isrequired: 'Yes', type: 'text' }, '')).toBe('Father name is required');
  expect(validateField({ label: 'Income', type: 'number' }, 'ten')).toBe('Enter a number');
  expect(validateField({ label: 'Board', type: 'dropdown', options: ['CBSE'] }, 'ICSE')).toBe('Choose one of the options');
  expect(validateField({ label: 'Aadhaar number', fieldname: 'aadhaar', type: 'text' }, '1234')).toBe('Enter the 12-digit Aadhaar number');
  expect(validateField({ label: 'PAN', fieldname: 'pan_no', type: 'text' }, 'ABCDE1234F')).toBe('');
  expect(validateField({ label: 'Guardian mobile', fieldname: 'guardian_mobile', type: 'text' }, '98765 43210')).toBe('');
  expect(validateField({ label: 'Optional note', type: 'text' }, '')).toBe('');
  expect(smartRule({ label: 'Hobby' })).toBeNull();
});

test('education and address blocks follow result status and marks type', () => {
  const p12 = { type: 'educationpanel12th', isrequired: 'Yes' };
  expect(validatePanel(p12, {})).toEqual({ result_status_12th: 'Choose the result status' });
  expect(validatePanel(p12, { result_status_12th: 'Awaited' })).toEqual({});
  expect(validatePanel(p12, { result_status_12th: 'Declared', board_12th: 'CBSE', marks_type_12th: 'Percentage', marks_12: '105' })).toEqual({ marks_12: 'Enter a percentage between 0 and 100' });
  expect(validatePanel(p12, { result_status_12th: 'Declared', board_12th: 'CBSE', marks_type_12th: 'CGPA', cgpa_12: '8.4' })).toEqual({});
  expect(validatePanel({ type: 'educationpanelug' }, {})).toEqual({}); // optional and untouched
  expect(validatePanel({ type: 'addresspanel' }, { country_form: 'India' })).toEqual({ state_form: 'Choose the state', district_form: 'Choose the district' });
  const sections = [{ section: 'S', fields: [{ fieldname: 'father', label: 'Father', type: 'text', isrequired: 'Yes' }, p12] }];
  expect(Object.keys(validateSections(sections, { extraFields: {} }))).toEqual(['x:father', 'result_status_12th']);
  expect(stepLabels({ kind: 'page', sections })).toEqual(['Father', 'Class 12 result status', 'Class 12 marks', undefined]);
});
