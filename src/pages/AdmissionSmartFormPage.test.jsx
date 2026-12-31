import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import ep1 from '../api/ep1';
import AdmissionSmartFormPage from './AdmissionSmartFormPage';
import * as parts from './AdmissionSmartParts';

jest.mock('../api/ep1', () => ({ get: jest.fn(), post: jest.fn() }));
jest.mock('./AdmissionSmartParts', () => {
  const React = require('react'), actual = jest.requireActual('./AdmissionSmartParts'), counts = { rail: 0, hero: 0 };
  return { ...actual, counts, StepRail: React.memo(props => { counts.rail += 1; return React.createElement(actual.StepRail, props); }), FormHero: React.memo(props => { counts.hero += 1; return React.createElement(actual.FormHero, props); }) };
});

const fields = [{ _id: 'f1', fieldname: 'father_name', label: "Father's name", type: 'text', page: 'Family', section: 'Parents', isrequired: 'Yes', isactive: 'Yes' }];
let aiMode;
const saved = body => ({ ...body, _id: 'app1', applicationid: 'app1', applicationnumber: 'APP-0001' });
beforeAll(() => { window.scrollTo = jest.fn(); Element.prototype.scrollIntoView = jest.fn(); });
beforeEach(() => {
  jest.clearAllMocks(); aiMode = 'pass';
  ep1.get.mockImplementation(async (url, opts) => {
    if (url.startsWith('/vins')) return { data: { institutionname: 'Demo College' } };
    if (url.startsWith('/admission-dynamic/form?')) return { data: { title: 'UG admission 2026', formid: 'ug' } };
    if (url.startsWith('/admission-dynamic/fields?')) return { data: fields };
    if (url.includes('validation-criteria')) return { data: [{ formid: 'ug', mandatorycriteria: 'Class 12 aggregate must be at least 50%' }] };
    if (url.includes('program-types')) return { data: ['Undergraduate'] };
    if (url.includes('/admission-dynamic/programs')) return { data: [{ program: 'BBA', programcode: 'BBA' }, { program: 'BCA', programcode: 'BCA' }] };
    if (url.includes('/api/v2/crm2/applications/application')) return { data: { _id: 'app9', formid: 'ug', name: 'Ravi Kumar', email: 'ravi@x.in', phone: '9876543210', academicyear: '2026-27', programapplied: 'BCA', programcode: 'BCA', applicationstatus: 'Draft', extraFields: { father_name: 'Mr Kumar' } } };
    return { data: [] };
  });
  ep1.post.mockImplementation(async (url, body) => {
    if (url.endsWith('/applicant-fee/options')) return { data: { fees: [{ kind: 'Application', amount: 500, status: 'Pending' }], gateways: [{ key: 'easebuzz', name: 'Easebuzz' }] } };
    if (url.includes('validate-application-ai')) return { data: aiMode === 'fail' && body.validationscope?.tab === 'Family' ? { validationstatus: 'Fail', criteriaissues: [{ criteriaType: 'Mandatory', tab: 'Family', field: "Father's name", status: 'Fail', comment: 'Enter the full name' }] } : { validationstatus: 'Pass', criteriaissues: [] } };
    if (url.includes('draft-save')) return { data: { ...saved(body), applicationstatus: 'Draft' } };
    if (url.includes('draft-submit')) return { data: { ...saved(body), applicationstatus: 'Applied' } };
    if (url.includes('credential-retrieve')) return { data: { _id: 'app1', name: 'Asha Rao', email: 'asha@x.in', phone: '9876543210', password: 'secret1', academicyear: '2026-27', programapplied: 'BBA', programcode: 'BBA', applicationstatus: 'Draft' } };
    if (url.includes('/api/v2/crm2/applications/save')) return { data: { ...body, _id: 'app9', applicationstatus: 'Draft' } };
    return { data: {} };
  });
});
const renderPublic = () => render(<MemoryRouter initialEntries={['/admission-apply-smart?colid=30&formid=ug']}><AdmissionSmartFormPage /></MemoryRouter>);
const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const next = () => fireEvent.click(screen.getByRole('button', { name: 'Next' }));

test('public flow: each Next checks the step, criteria block a step, then submit leads to payment', async () => {
  renderPublic();
  expect(await screen.findByText('Choose your program')).toBeInTheDocument();
  next();
  expect(await screen.findByText('Choose the program you are applying for')).toBeInTheDocument();
  expect(screen.getByText('Enter your full name')).toBeInTheDocument();
  expect(ep1.post).not.toHaveBeenCalled();

  fireEvent.click(await screen.findByRole('radio', { name: /BBA/ }));
  type('Full name (as on marksheet)', 'Asha Rao'); type('Email', 'asha@x.in'); type('Mobile number', '98765 43210'); type('Password', 'secret1'); type('Confirm password', 'secret1');
  next();
  expect(await screen.findByText('Personal details')).toBeInTheDocument();
  const ai = ep1.post.mock.calls.find(c => c[0].includes('validate-application-ai'));
  expect(ai[1].validationscope).toEqual(expect.objectContaining({ tab: 'Program & account', fields: expect.arrayContaining(['Program', 'Email']) }));
  const save = ep1.post.mock.calls.find(c => c[0].includes('draft-save'));
  expect(save[1]).toEqual(expect.objectContaining({ username: 'asha@x.in', password: 'secret1', programcode: 'BBA', applicationstatus: 'Draft' }));
  expect(save[1]).not.toHaveProperty('confirmpassword');

  for (const gone of ['Address', 'Subjects and marks', 'PIN code']) expect(screen.queryByText(gone)).not.toBeInTheDocument();
  next(); expect(await screen.findByText('Enter your date of birth')).toBeInTheDocument(); expect(screen.getByText('Personal details')).toBeInTheDocument();
  type('Date of birth', `${new Date().getFullYear() - 10}-01-01`); next();
  expect(await screen.findByText('You must be at least 16 years old to apply')).toBeInTheDocument(); expect(screen.getByText('Personal details')).toBeInTheDocument();
  type('Date of birth', '2000-01-01');
  next();
  expect(await screen.findByText('Parents')).toBeInTheDocument();
  next();
  expect(await screen.findByText("Father's name is required")).toBeInTheDocument();
  aiMode = 'fail';
  type("Father's name", 'M');
  next();
  expect(await screen.findByText('Must be fixed before you continue')).toBeInTheDocument();
  expect(screen.getByText('Parents')).toBeInTheDocument(); // still on the step
  aiMode = 'pass';
  type("Father's name", 'Mohan Rao');
  next();
  expect(await screen.findByText('Upload your documents')).toBeInTheDocument();
  next();
  expect(await screen.findByText('Admission criteria')).toBeInTheDocument();
  await waitFor(() => expect(screen.getByRole('button', { name: 'Submit application' })).toBeEnabled());
  fireEvent.click(screen.getByRole('button', { name: 'Submit application' }));
  await waitFor(() => expect(screen.getAllByRole('alert').map(a => a.textContent).join('|')).toMatch(/declaration/));
  fireEvent.click(screen.getByRole('checkbox'));
  fireEvent.click(screen.getByRole('button', { name: 'Submit application' }));
  expect(await screen.findByText('Application submitted!')).toBeInTheDocument();
  const submit = ep1.post.mock.calls.find(c => c[0].includes('draft-submit'));
  expect(submit[1]).toEqual(expect.objectContaining({ id: 'app1', applicationstatus: 'Applied', validationstatus: 'Pass', extraFields: { father_name: 'Mohan Rao' } }));
  const fullCheck = ep1.post.mock.calls.filter(c => c[0].includes('validate-application-ai')).pop();
  expect(fullCheck[1].validationscope).toBeUndefined();
  expect(await screen.findByText('₹500')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Pay ₹500' })).toBeEnabled();
});

test('a repeated email or mobile keeps the applicant on the first step, from Next, Save and the step list', async () => {
  const pass = ep1.post.getMockImplementation(); let taken = ['phone'];
  ep1.post.mockImplementation(async (url, body) => { if (url.includes('draft-save') && taken.length) throw Object.assign(new Error('400'), { response: { status: 400, data: { code: 'DUPLICATE_APPLICANT', fields: taken, msg: 'Already used' } } }); return pass(url, body); });
  renderPublic();
  const rail = () => fireEvent.click(screen.getByRole('button', { name: /Step 3: Family/ })), saves = () => ep1.post.mock.calls.filter(c => c[0].includes('draft-save')).length;
  fireEvent.click(await screen.findByRole('radio', { name: /BBA/ }));
  rail(); expect(await screen.findByText('Enter your full name')).toBeInTheDocument(); expect(saves()).toBe(0); expect(screen.getByText('Choose your program')).toBeInTheDocument();
  type('Full name (as on marksheet)', 'Asha Rao'); type('Email', 'asha@x.in'); type('Mobile number', '9876543210'); type('Password', 'secret1'); type('Confirm password', 'secret1');
  const settled = async n => { await waitFor(() => expect(saves()).toBe(n)); await waitFor(() => expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled()); expect(screen.getByText('Choose your program')).toBeInTheDocument(); };
  next(); await settled(1); expect(screen.getByText(/This mobile number is already used/)).toBeInTheDocument(); expect(screen.queryByText(/This email is already used/)).not.toBeInTheDocument(); expect(screen.getByLabelText('Mobile number')).toHaveAttribute('aria-invalid', 'true');
  rail(); await settled(2); taken = ['email']; type('Mobile number', '9123456780'); expect(screen.queryByText(/This mobile number is already used/)).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Save as draft' })); await settled(3); expect(screen.getByText(/This email is already used/)).toBeInTheDocument();
  taken = []; type('Email', 'new@x.in'); next(); expect(await screen.findByText('Personal details')).toBeInTheDocument();
});

test('Address block 2: both addresses, copy checkbox, checks and saved columns', async () => {
  const get = ep1.get.getMockImplementation(), row = (state, district, country = 'India') => ({ country, state, district });
  ep1.get.mockImplementation(async (url, opts) => (url.startsWith('/admission-dynamic/fields?') ? { data: [{ _id: 'a2', fieldname: 'address_panel_2', label: 'Address block 2', type: 'addresspanel2', page: 'Address', section: 'Your addresses', isrequired: 'Yes', isactive: 'Yes' }] } : url === '/admission-address-configuration' ? { data: [row('Maharashtra', 'Pune'), row('Goa', 'North Goa')] } : get(url, opts)));
  renderPublic(); fireEvent.click(await screen.findByRole('radio', { name: /BBA/ }));
  type('Full name (as on marksheet)', 'Asha Rao'); type('Email', 'asha@x.in'); type('Mobile number', '9876543210'); type('Password', 'secret1'); type('Confirm password', 'secret1'); next();
  await screen.findByText('Personal details'); type('Date of birth', '2000-01-01'); next(); await screen.findByText('Same as permanent address');
  next(); expect(await screen.findAllByText('Enter the address')).toHaveLength(2);
  const choose = async (label, option) => { fireEvent.mouseDown(within(document.querySelector(`[aria-label="${label}"]`).closest('.MuiFormControl-root')).getByRole('combobox')); fireEvent.click(await screen.findByRole('option', { name: option })); await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument()); };
  type('Permanent address', '12 MG Road'); await choose('Permanent address: Country', 'India'); await choose('Permanent address: State', 'Maharashtra'); await choose('Permanent address: District', 'Pune'); type('Permanent address: PIN code', '4110');
  fireEvent.click(screen.getByRole('checkbox', { name: 'Same as permanent address' })); expect(screen.getByLabelText('Correspondence address')).toHaveValue('12 MG Road'); expect(screen.getByLabelText('Correspondence address')).toBeDisabled(); expect(screen.queryByText('Enter the address')).not.toBeInTheDocument();
  next(); expect(await screen.findByText('Enter a 6-digit PIN code')).toBeInTheDocument();
  type('Permanent address: PIN code', '411001'); expect(screen.getByLabelText('Correspondence address: PIN code')).toHaveValue('411001'); // stays in step while ticked
  next(); expect(await screen.findByText('Upload your documents')).toBeInTheDocument();
  const body = ep1.post.mock.calls.filter(c => c[0].includes('draft-save')).pop()[1]; expect(body).toMatchObject({ permanent_state: 'Maharashtra', correspondence_same: 'Yes', correspondence_address: '12 MG Road', correspondence_district: 'Pune', correspondence_pin: '411001' });
  next(); expect(await screen.findAllByText('12 MG Road, India, Maharashtra, Pune, 411001')).toHaveLength(2);
}, 30000);

test('Address block 3 asks for the city in both addresses; Gender offers Male and Female only', async () => {
  const get = ep1.get.getMockImplementation();
  ep1.get.mockImplementation(async (url, opts) => (url.startsWith('/admission-dynamic/fields?') ? { data: [{ _id: 'a3', fieldname: 'address_panel_3', label: 'Address block 3', type: 'addresspanel3', page: 'Address', section: 'Your addresses', isrequired: 'Yes', isactive: 'Yes' }] } : url === '/admission-address-configuration' ? { data: [] } : get(url, opts)));
  renderPublic(); fireEvent.click(await screen.findByRole('radio', { name: /BBA/ }));
  type('Full name (as on marksheet)', 'Asha Rao'); type('Email', 'asha@x.in'); type('Mobile number', '9876543210'); type('Password', 'secret1'); type('Confirm password', 'secret1'); next();
  await screen.findByText('Personal details'); fireEvent.mouseDown(within(document.querySelector('[aria-label="Gender"]').closest('.MuiFormControl-root')).getByRole('combobox')); expect((await screen.findAllByRole('option')).map(o => o.textContent)).toEqual(['Male', 'Female']); fireEvent.click(screen.getByRole('option', { name: 'Female' }));
  type('Date of birth', '2000-01-01'); next(); await screen.findByText('Same as permanent address'); next(); expect(await screen.findAllByText('Enter the city')).toHaveLength(2);
  for (const [l, v] of [['Permanent address', '12 MG Road'], ['Permanent address: Country', 'India'], ['Permanent address: State', 'Maharashtra'], ['Permanent address: District', 'Pune'], ['Permanent address: City', 'Baramati'], ['Permanent address: PIN code', '413102']]) type(l, v);
  fireEvent.click(screen.getByRole('checkbox', { name: 'Same as permanent address' })); expect(screen.getByLabelText('Correspondence address: City')).toHaveValue('Baramati'); expect(screen.getByLabelText('Correspondence address: City')).toBeDisabled();
  next(); expect(await screen.findByText('Upload your documents')).toBeInTheDocument();
  expect(ep1.post.mock.calls.filter(c => c[0].includes('draft-save')).pop()[1]).toMatchObject({ gender: 'Female', permanent_city: 'Baramati', correspondence_city: 'Baramati' });
  next(); expect(await screen.findAllByText('12 MG Road, India, Maharashtra, Pune, Baramati, 413102')).toHaveLength(2);
}, 30000);

test('Address block 3: Other in a list opens a box, and the typed place is saved', async () => {
  const get = ep1.get.getMockImplementation(), row = (country, state, district) => ({ country, state, district });
  ep1.get.mockImplementation(async (url, opts) => (url.startsWith('/admission-dynamic/fields?') ? { data: [{ _id: 'a3', fieldname: 'address_panel_3', label: 'Address block 3', type: 'addresspanel3', page: 'Address', section: 'Your addresses', isrequired: 'Yes', isactive: 'Yes' }] } : url === '/admission-address-configuration' ? { data: [row('India', 'Goa', 'North Goa'), row('Other', 'Other', 'Other')] } : get(url, opts)));
  renderPublic(); fireEvent.click(await screen.findByRole('radio', { name: /BBA/ }));
  type('Full name (as on marksheet)', 'Asha Rao'); type('Email', 'asha@x.in'); type('Mobile number', '9876543210'); type('Password', 'secret1'); type('Confirm password', 'secret1'); next();
  await screen.findByText('Personal details'); type('Date of birth', '2000-01-01'); next(); await screen.findByText('Same as permanent address');
  const box = l => within(document.querySelector(`[aria-label="${l}"]`).closest('.MuiFormControl-root')).getByRole('combobox'), P = 'Permanent address: ';
  const choose = async (label, option) => { fireEvent.mouseDown(box(P + label)); fireEvent.click(await screen.findByRole('option', { name: option })); await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument()); };
  fireEvent.mouseDown(box(`${P}Country`)); expect((await screen.findAllByRole('option')).map(o => o.textContent)).toEqual(['India', 'Other']); fireEvent.click(screen.getByRole('option', { name: 'India' })); await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument());
  await choose('State', 'Other'); for (const x of ['G', 'Goa', 'Goalpara']) type(`${P}State name`, x); expect(screen.getByLabelText(`${P}State name`)).toHaveValue('Goalpara'); expect(screen.getByLabelText(`${P}District`)).toHaveValue('');
  await choose('Country', 'Other'); expect(screen.queryByLabelText(`${P}State name`)).toBeNull(); fireEvent.click(screen.getByRole('checkbox', { name: 'Same as permanent address' })); next(); expect(await screen.findByText('Type your country')).toBeInTheDocument();
  type(`${P}Country name`, 'Other'); next(); expect(await screen.findByText('Type the country name')).toBeInTheDocument(); type(`${P}Country name`, 'Nepal');
  for (const [l, v] of [['State', 'Gandaki'], ['District', 'Kaski'], ['City', 'Pokhara'], ['PIN code', '33700']]) type(P + l, v); type('Permanent address', '5 Lake Road'); expect(screen.getByLabelText('Correspondence address: Country name')).toHaveValue('Nepal');
  next(); expect(await screen.findByText('Upload your documents')).toBeInTheDocument();
  expect(ep1.post.mock.calls.filter(c => c[0].includes('draft-save')).pop()[1]).toMatchObject({ permanent_country: 'Nepal', permanent_state: 'Gandaki', permanent_district: 'Kaski', correspondence_country: 'Nepal' });
}, 30000);

test('Class 12 board shows above the block, the year inside it, and long questions are not cut', async () => {
  const get = ep1.get.getMockImplementation(), long = 'How did you first come to know about our college?', at = { page: 'Education', section: 'Class 12 details', isactive: 'Yes', isrequired: 'Yes' };
  ep1.get.mockImplementation(async (url, opts) => (url.startsWith('/admission-dynamic/fields?') ? { data: [{ _id: 'y', fieldname: '12th_year_of_passing', label: '12th Year of passing', type: 'number', ...at }, { _id: 'p', fieldname: 'c12', label: 'Class 12', type: 'educationpanel12th', ...at }, { _id: 'd', fieldname: 'how', label: long, type: 'dropdown', options: ['Friend'], ...at }] } : get(url, opts)));
  renderPublic(); fireEvent.click(await screen.findByRole('radio', { name: /BBA/ }));
  type('Full name (as on marksheet)', 'Asha Rao'); type('Email', 'asha@x.in'); type('Mobile number', '9876543210'); type('Password', 'secret1'); type('Confirm password', 'secret1'); next();
  await screen.findByText('Personal details'); type('Date of birth', '2000-01-01'); next();
  const year = await screen.findByLabelText('12th Year of passing'), board = document.querySelector('[name="board_12th"]'), result = document.querySelector('[name="result_status_12th"]');
  expect(board.compareDocumentPosition(result) & 4).toBeTruthy(); expect(result.compareDocumentPosition(year) & 4).toBeTruthy(); expect(screen.getAllByLabelText('12th Year of passing')).toHaveLength(1);
  expect(screen.getByText(long).tagName).toBe('DIV'); // written above the box, not in the cut label
  fireEvent.change(year, { target: { value: '2022' } }); next(); expect(await screen.findByText('Choose the result status')).toBeInTheDocument();
}, 30000);

test('Diploma block: the score shows only when the result is declared, and everything is saved and reviewed', async () => {
  const get = ep1.get.getMockImplementation();
  ep1.get.mockImplementation(async (url, opts) => (url.startsWith('/admission-dynamic/fields?') ? { data: [{ _id: 'd1', fieldname: 'diploma_details', label: 'Diploma', type: 'diplomapanel', page: 'Education', section: 'Diploma details', isrequired: 'Yes', isactive: 'Yes' }] } : get(url, opts)));
  renderPublic(); fireEvent.click(await screen.findByRole('radio', { name: /BBA/ }));
  type('Full name (as on marksheet)', 'Asha Rao'); type('Email', 'asha@x.in'); type('Mobile number', '9876543210'); type('Password', 'secret1'); type('Confirm password', 'secret1'); next();
  await screen.findByText('Personal details'); type('Date of birth', '2000-01-01'); next(); await screen.findByLabelText('Diploma program name');
  const box = l => within(document.querySelector(`[aria-label="${l}"]`).closest('.MuiFormControl-root')).getByRole('combobox');
  const choose = async (label, option) => { fireEvent.mouseDown(box(label)); fireEvent.click(await screen.findByRole('option', { name: option })); await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument()); };
  next(); expect(await screen.findByText('Enter the diploma program name')).toBeInTheDocument(); expect(screen.queryByLabelText('Diploma score')).toBeNull();
  type('Diploma program name', 'Civil Engineering'); type('Name of university', 'GTU'); type('Diploma college name', 'Government Polytechnic'); const year = String(new Date().getFullYear() - 3);
  await choose('Year of passing', year); fireEvent.mouseDown(box('Diploma medium')); expect((await screen.findAllByRole('option')).slice(0, 3).map(o => o.textContent)).toEqual(['English', 'Hindi', 'Gujarati']); fireEvent.click(screen.getByRole('option', { name: 'Gujarati' })); await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument());
  await choose('Status of diploma result', 'Declared'); await choose('Diploma score type', 'CGPA'); type('Diploma score', '84'); next(); expect(await screen.findByText(/CGPA between 0 and 10/)).toBeInTheDocument();
  await choose('Status of diploma result', 'Awaited'); expect(screen.queryByLabelText('Diploma score')).toBeNull(); expect(document.querySelector('[aria-label="Diploma score type"]')).toBeNull();
  await choose('Status of diploma result', 'Declared'); await choose('Diploma score type', 'CGPA'); expect(screen.getByLabelText('Diploma score')).toHaveValue(''); type('Diploma score', '8.4'); next();
  expect(await screen.findByText('Upload your documents')).toBeInTheDocument();
  expect(ep1.post.mock.calls.filter(c => c[0].includes('draft-save')).pop()[1]).toMatchObject({ diploma_program: 'Civil Engineering', diploma_university: 'GTU', diploma_college: 'Government Polytechnic', diploma_year: year, diploma_medium: 'Gujarati', diploma_result_status: 'Declared', diploma_score_type: 'CGPA', diploma_score: '8.4' });
  next(); expect(await screen.findByText('Government Polytechnic')).toBeInTheDocument(); expect(screen.getByText('8.4')).toBeInTheDocument();
}, 40000);

test('log in to continue loads the saved draft', async () => {
  renderPublic();
  fireEvent.click(await screen.findByRole('button', { name: 'Already started? Log in' }));
  const dialog = await screen.findByRole('dialog');
  fireEvent.change(within(dialog).getByLabelText('Email, mobile or username'), { target: { value: 'asha@x.in' } });
  fireEvent.change(within(dialog).getByLabelText('Password'), { target: { value: 'secret1' } });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Log in' }));
  expect(await screen.findByDisplayValue('Asha Rao')).toBeInTheDocument();
  expect(ep1.post).toHaveBeenCalledWith('/admission-dynamic/application-credential-retrieve', { colid: '30', formid: 'ug', username: 'asha@x.in', password: 'secret1' });
  expect(screen.queryByLabelText('Confirm password')).not.toBeInTheDocument();
});

test('CRM mode: program is locked, no login section, Save goes to the CRM endpoint without a password', async () => {
  const crmContext = { colid: 42, application: { _id: 'app9', formid: 'ug' }, scope: { colid: 42, leadid: 'lead1', leadmode: 'my' }, saveRef: { current: null }, endpoint: '/api/v2/crm2/applications' };
  render(<MemoryRouter><AdmissionSmartFormPage crmContext={crmContext} /></MemoryRouter>);
  expect(await screen.findByDisplayValue('Ravi Kumar')).toBeInTheDocument();
  expect(screen.getByLabelText('Program')).toBeDisabled();
  expect(screen.queryByText('Create your login')).not.toBeInTheDocument();
  type('Mobile number', '9123456780');
  fireEvent.click(screen.getByRole('button', { name: 'Save as draft' }));
  await waitFor(() => expect(ep1.post).toHaveBeenCalledWith('/api/v2/crm2/applications/save', expect.objectContaining({ id: 'app9', leadid: 'lead1', phone: '9123456780', submit: false }), undefined));
  const body = ep1.post.mock.calls.find(c => c[0] === '/api/v2/crm2/applications/save')[1];
  expect(body).not.toHaveProperty('password');
  expect(typeof crmContext.saveRef.current).toBe('function');
});

test('typing does not re-render the step rail or header, or call the server', async () => {
  renderPublic();
  await screen.findByText('Choose your program');
  await screen.findByRole('radio', { name: /BBA/ });
  const before = { ...parts.counts }, calls = ep1.get.mock.calls.length;
  for (const v of ['A', 'As', 'Ash', 'Asha', 'Asha R']) type('Full name (as on marksheet)', v);
  expect(screen.getByLabelText('Full name (as on marksheet)')).toHaveValue('Asha R');
  expect(parts.counts.rail).toBe(before.rail);
  expect(parts.counts.hero).toBe(before.hero);
  expect(ep1.get.mock.calls.length).toBe(calls);
  expect(ep1.post).not.toHaveBeenCalled();
});

test('a required document from the form list blocks Next until it is uploaded', async () => {
  const get = ep1.get.getMockImplementation(), post = ep1.post.getMockImplementation();
  ep1.get.mockImplementation(async (url, opts) => (url === '/admission-form-documents' ? { data: { data: [{ documentname: 'Migration proof', description: 'From your last college', required: 'Yes', allowedfiletypes: 'pdf', status: 'Active' }] } } : get(url, opts)));
  ep1.post.mockImplementation(async (url, body) => (url.includes('document-upload') ? { data: { documenttype: 'Migration proof', originalname: 'm.pdf', url: 'u' } } : post(url, body)));
  renderPublic();
  fireEvent.click(await screen.findByRole('radio', { name: /BBA/ }));
  type('Full name (as on marksheet)', 'Asha Rao'); type('Email', 'asha@x.in'); type('Mobile number', '9876543210'); type('Password', 'secret1'); type('Confirm password', 'secret1'); next();
  await screen.findByText('Personal details'); type(/Date of birth/, '2000-01-01'); next();
  fireEvent.change(await screen.findByLabelText(/Father's name/), { target: { value: 'Mr Rao' } }); next();
  await screen.findByText('Upload your documents'); expect(screen.queryByText('Admit Card')).toBeNull(); expect(screen.getByText(/From your last college/)).toBeInTheDocument();
  next(); expect(await screen.findByText('Upload this document to continue')).toBeInTheDocument();
  const input = screen.getByLabelText('Upload Migration proof');
  fireEvent.change(input, { target: { files: [new File(['x'], 'm.png', { type: 'image/png' })] } }); expect(await screen.findByText(/upload a PDF file/)).toBeInTheDocument();
  fireEvent.change(input, { target: { files: [new File(['x'], 'm.pdf', { type: 'application/pdf' })] } }); expect(await screen.findByText('m.pdf')).toBeInTheDocument();
  expect(screen.queryByText('Upload this document to continue')).toBeNull();
});

test('Save as draft is on every step, saves unfinished answers and skips the criteria check', async () => {
  renderPublic();
  fireEvent.click(await screen.findByRole('radio', { name: /BBA/ }));
  const draft = () => fireEvent.click(screen.getByRole('button', { name: 'Save as draft' })), saves = () => ep1.post.mock.calls.filter(c => c[0].includes('draft-save'));
  draft(); expect(await screen.findByText(/To save, first fill in your name/)).toBeInTheDocument(); expect(saves()).toHaveLength(0);
  type('Full name (as on marksheet)', 'Asha Rao'); type('Email', 'asha@x.in'); type('Mobile number', '9876543210'); type('Password', 'secret1'); type('Confirm password', 'secret1'); next();
  await screen.findByText('Personal details'); const checks = () => ep1.post.mock.calls.filter(c => c[0].includes('validate-application-ai')).length, before = checks();
  draft(); expect(await screen.findByText(/Draft saved\. .*still to fill in before you submit/)).toBeInTheDocument();
  expect(saves().at(-1)[1]).toEqual(expect.objectContaining({ applicationstatus: 'Draft', name: 'Asha Rao' })); expect(checks()).toBe(before); expect(screen.getByText('Personal details')).toBeInTheDocument();
  type(/Date of birth/, '2000-01-01'); next(); fireEvent.change(await screen.findByLabelText(/Father's name/), { target: { value: 'Mr Rao' } }); expect(screen.getByRole('button', { name: 'Save as draft' })).toBeInTheDocument(); next();
  await screen.findByText('Upload your documents'); expect(screen.getByRole('button', { name: 'Save as draft' })).toBeInTheDocument(); next();
  expect(await screen.findByRole('button', { name: 'Submit application' })).toBeInTheDocument(); expect(screen.getByRole('button', { name: 'Save as draft' })).toBeInTheDocument();
});

test('the first step offers only the years of the form, with its default selected', async () => {
  const real = ep1.get.getMockImplementation(); let years = ['2026-27', '2028-29'];
  ep1.get.mockImplementation(async (url, o) => (url.startsWith('/admission-dynamic/form?') ? { data: { title: 'UG', formid: 'ug', ...(years ? { academicyears: years, defaultacademicyear: '2028-29' } : {}) } } : real(url, o)));
  const page = () => render(<MemoryRouter initialEntries={['/admission-apply-smart?colid=30&formid=ug']}><AdmissionSmartFormPage /></MemoryRouter>), box = async () => { await screen.findByRole('radio', { name: /BBA/ }); return [...document.querySelectorAll('.MuiSelect-select')].find(b => /^20\d\d-\d\d$/.test(b.textContent)); };
  const { unmount } = page(); let b = await box(); expect(b).toHaveTextContent('2028-29'); fireEvent.mouseDown(b); expect(screen.getAllByRole('option').map(o => o.textContent)).toEqual(['2026-27', '2028-29']);
  expect(ep1.get.mock.calls.some(c => /program-types/.test(c[0]) && !/2028-29/.test(c[0]))).toBe(false); unmount();
  years = null; page(); b = await box(); expect(b).toHaveTextContent('2027-28'); fireEvent.mouseDown(b); expect(screen.getAllByRole('option').map(o => o.textContent)).toEqual(['2027-28']);
});

test('a form with only linked programs asks for them without a level, and says so when a started program is gone', async () => {
  const real = ep1.get.getMockImplementation(); let choice = 'Linked', none = false;
  ep1.get.mockImplementation(async (url, o) => (url.startsWith('/admission-dynamic/form?') ? { data: { title: 'UG', formid: 'ug', level: 'UG', programchoice: choice } } : none && /program-types/.test(url) ? { data: [] } : real(url, o)));
  const open = () => render(<MemoryRouter initialEntries={['/admission-apply-smart?colid=30&formid=ug&level=UG']}><AdmissionSmartFormPage /></MemoryRouter>), asked = () => ep1.get.mock.calls.map(c => c[0]).filter(u => /program-types|dynamic\/programs/.test(u));
  let view = open(); await screen.findByRole('radio', { name: /BBA/ }); await waitFor(() => expect(asked().at(-1)).not.toMatch(/level=/)); expect(asked().every(u => /formid=ug/.test(u))).toBe(true); view.unmount();
  none = true; view = open(); expect(await screen.findByText(/No programs are open for 2027-28/)).toBeInTheDocument(); view.unmount();
  none = false; choice = 'All'; ep1.get.mockClear(); open(); await screen.findByRole('radio', { name: /BBA/ }); expect(asked().at(-1)).toMatch(/level=UG/);
});
