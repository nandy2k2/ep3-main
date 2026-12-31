import React from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import ep1 from '../api/ep1';
import { ReadyForms } from './Crm2ReadyForms';
import Crm2ReadyFormPage from './Crm2ReadyFormPage';
import { FormSetupFlow } from './Crm2FormSetup';
import { DESIGNS, SHEET, blankPerson, formErrors, personErrors, readRows, sampleRows, settle } from './readyFormRules';
import { FORM_ORIGINAL, FORM_SCHEMES, formColourErrors, pageColours, toSave } from './readyFormColours';
import { emailErrors } from './Crm2FormEmails';
import { moved } from './ReadyFormSections';

jest.mock('../api/ep1', () => { const fn = jest.fn(); fn.get = jest.fn(); fn.post = jest.fn(); return fn; });
jest.mock('./global1', () => ({ colid: 30, token: 't', user: 'admin@x' }));
jest.mock('qrcode', () => ({ toDataURL: jest.fn(async () => 'data:image/png;base64,x') }));
const fields = Object.fromEntries(['name', 'email', 'phone', 'program', 'programcode', 'level', 'type', 'academicyear', 'country', 'state', 'district', 'city', 'form', 'institution', 'username', 'password', 'loginlink'].map(k => [k, `The ${k}`]));
const start = { on: true, mailtype: '', configid: '', subject: 'Hello {{name}}', html: '<p>Dear {{name}}</p>', header: true, showlogin: true, showcredentials: true, colours: null, files: [] };
const F = { _id: 'f1', key: 'a'.repeat(32), title: 'Enquiry', source: 'Web', utmsource: 'Ad', academicyear: '2027-28', active: true, email: { ...start, files: [{ token: 'b1', name: 'Brochure.pdf', size: 2048 }] }, sender: 'auto@x.in', programs: 3, responses: 2, newleads: 1, sent: 1, notsent: 1 };
const setup = { fields, start, sources: ['Web'], utmsources: ['Ad'], years: [{ year: '2027-28', programs: 3, incomplete: 1 }], senders: [{ type: 'smtp', id: 'c1', username: 'crm@x.in' }], automatic: 'auto@x.in', places: 2, forms: [F, { ...F, _id: 'f2', key: 'c'.repeat(32), title: 'Old one', active: false, responses: 0, email: { ...start, on: false } }] };
const programs = [['BCA', 'UG', 'Degree'], ['DCA', 'UG', 'Diploma'], ['MCA', 'PG', 'Degree']].map(([programcode, level, type]) => ({ programcode, program: `${programcode} program`, level, type }));
const view = { title: 'Enquiry', heading: 'Ask us', academicyear: '2027-28', institution: { institutionname: 'My College' }, programs, places: [{ country: 'India', state: 'Gujarat', district: 'Anand' }], captcha: { id: 'x1', question: '10 + 2' } };
beforeEach(() => {
  jest.clearAllMocks(); require('qrcode').toDataURL.mockImplementation(async () => 'data:image/png;base64,x');
  ep1.get.mockImplementation(async url => ({ data: url.endsWith('/captcha') ? { id: 'x2', question: '20 + 3' } : url.includes('/ready/public/') ? view : url.endsWith('/ready/setup') ? setup : url.endsWith('/responses') ? { rows: [{ _id: 'r1', name: 'Asha', email: 'a@x.in', phone: '98', program: 'BCA program', programcode: 'BCA', result: 'New' }, { _id: 'r2', name: 'Ravi', email: 'r@x.in', phone: '97', program: 'MCA program', programcode: 'MCA', result: 'Existing' }] } : url.endsWith('/emails') ? { rows: [{ _id: 'e1', leadname: 'Asha', to: 'a@x.in', status: 'Failed', error: 'SMTP down' }] } : url.endsWith('/forms') ? { rows: [], summary: { forms: 0 } } : { forms: [], templates: [], access: {} } }));
  ep1.post.mockResolvedValue({ data: { message: 'Form saved' } });
});
const staff = async () => { render(<MemoryRouter><ReadyForms crumbs={[['Form setup', jest.fn()]]} /></MemoryRouter>); return within(await screen.findByTestId('ready-form-Enquiry')); };
const last = () => ep1.post.mock.calls.at(-1);

test('Form setup shows the card, and it opens the forms', async () => {
  render(<MemoryRouter initialEntries={['/x?view=forms']}><FormSetupFlow rootCrumb={['Dashboard', jest.fn()]} /></MemoryRouter>);
  const card = await screen.findByRole('button', { name: 'Predesigned forms' }); await within(card).findByText('Enquiry'); fireEvent.click(card); expect(await screen.findByTestId('ready-form-Enquiry')).toBeInTheDocument();
});
test('cards show the link, QR code and counts; a form with responses cannot be deleted', async () => {
  const card = await staff(); expect(await card.findByAltText('QR code for Enquiry')).toBeInTheDocument(); expect(card.getByRole('link', { name: 'Open' })).toHaveAttribute('href', expect.stringContaining(`/crm2-enquiry/${F.key}`)); expect(card.getByText('1 attachment')).toBeInTheDocument(); expect(within(screen.getByTestId('ready-form-Old one')).queryByText('Copy link')).toBeNull();
  fireEvent.click(card.getByRole('button', { name: 'Delete Enquiry' })); expect(screen.getByText(/cannot be deleted/)).toBeInTheDocument(); expect(screen.queryByRole('button', { name: 'Delete' })).toBeNull();
});
test('a new form is checked, typing asks the server for nothing, and it saves with the standard email', async () => {
  await staff(); fireEvent.click(screen.getByRole('button', { name: 'New predesigned form' })); expect(screen.getByLabelText(/Default academic year/)).toHaveValue('2027-28'); expect(screen.getByText(/1 program of 2027-28 has no level or type/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Save form' })); expect(screen.getByText('Enter the form title')).toBeInTheDocument(); expect(screen.getByText('Choose the source')).toBeInTheDocument(); expect(ep1.post).not.toHaveBeenCalled();
  const n = ep1.get.mock.calls.length, title = screen.getByLabelText(/Form title/); fireEvent.change(title, { target: { value: ' enquiry ' } }); expect(screen.getByText('Another predesigned form has this title')).toBeInTheDocument(); fireEvent.change(title, { target: { value: 'Fair' } }); expect(ep1.get.mock.calls.length).toBe(n);
  for (const [label, option] of [[/^Source/, 'Web'], [/^UTM source/, 'Ad']]) { fireEvent.mouseDown(screen.getByLabelText(label)); fireEvent.click(await screen.findByRole('option', { name: option })); }
  fireEvent.click(screen.getByRole('button', { name: 'Save form' })); await waitFor(() => expect(ep1.post).toHaveBeenCalled()); expect(last()[1]).toEqual(expect.objectContaining({ title: 'Fair', source: 'Web', utmsource: 'Ad', academicyear: '2027-28', active: true, email: expect.objectContaining({ on: true, showcredentials: true, showlogin: true, files: [] }) }));
});
test('the email tab sets the login options and files, and shows a server problem in the right tab', async () => {
  const card = await staff(); fireEvent.click(card.getByRole('button', { name: 'Edit Enquiry' })); fireEvent.click(screen.getByRole('tab', { name: '2. Email' })); expect(screen.getByLabelText('Email sender')).toBeInTheDocument();
  fireEvent.click(screen.getByLabelText('Add the username and password')); expect(screen.getByText('Brochure.pdf (2 KB)')).toBeInTheDocument(); fireEvent.change(screen.getByLabelText(/Subject/), { target: { value: '{{password}}' } }); fireEvent.click(screen.getByRole('button', { name: 'Save form' })); expect(screen.getByText('Do not put the password in the subject')).toBeInTheDocument(); expect(ep1.post).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText(/Subject/), { target: { value: 'Hi' } }); ep1.post.mockRejectedValueOnce({ response: { status: 400, data: { message: 'Email: A file is missing', errors: { email: { files: 'A file is missing' } } } } });
  fireEvent.click(screen.getByRole('button', { name: 'Save form' })); expect(await screen.findByText('A file is missing')).toBeInTheDocument(); expect(last()[1].email).toEqual(expect.objectContaining({ showcredentials: false, files: ['b1'], subject: 'Hi' }));
});
test('responses can be filtered, and a failed email is sent again', async () => {
  const card = await staff(); fireEvent.click(card.getByRole('button', { name: 'Responses' })); expect(await screen.findByText('Ravi')).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'New leads (1)' })); expect(screen.queryByText('Ravi')).toBeNull(); fireEvent.click(screen.getByText('Close')); await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  fireEvent.click(card.getByRole('button', { name: 'Email log' })); expect(await screen.findByText('SMTP down')).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'Send again' })); await waitFor(() => expect(last()[1]).toEqual({ id: 'e1' }));
});
test('Excel upload has a filled template and shows the wrong rows', async () => {
  const rows = sampleRows(setup); expect(Object.keys(rows[0])).toEqual(SHEET.map(([, l]) => l)); expect(readRows(rows)[0]).toEqual(expect.objectContaining({ source: 'Web', utmsource: 'Ad', academicyear: '2027-28', active: 'Yes' }));
  await staff(); fireEvent.click(screen.getByRole('button', { name: 'Upload Excel' })); expect(screen.getByRole('button', { name: 'Download template' })).toBeInTheDocument();
  const XLSX = require('xlsx'), book = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(rows), 'S'); const file = new File(['x'], 'forms.xlsx'); file.arrayBuffer = async () => XLSX.write(book, { type: 'array', bookType: 'xlsx' });
  fireEvent.change(screen.getByLabelText('Excel file'), { target: { files: [file] } }); ep1.post.mockRejectedValueOnce({ response: { status: 400, data: { message: '1 of 2 rows need correction', errors: { rows: [{ row: 3, title: 'B', problem: 'Choose the source' }] } } } }); fireEvent.click(await screen.findByRole('button', { name: 'Create 2 forms' })); expect(await screen.findByText('Row 3 (B): Choose the source')).toBeInTheDocument();
});
test('rules: one choice is chosen alone, and every field is checked', () => {
  expect(settle({ ...blankPerson, level: 'PG' }, programs)).toEqual(expect.objectContaining({ type: 'Degree', programcode: 'MCA' })); expect(settle({ ...blankPerson, level: 'UG' }, programs).type).toBe('');
  expect(Object.keys(personErrors(blankPerson))).toEqual(['name', 'email', 'phone', 'level', 'country', 'state', 'district', 'city']); expect(personErrors({ ...blankPerson, country: 'Other' }).country).toBe('Type the country name'); expect(formErrors({ title: 'A', source: 'x', utmsource: 'y', academicyear: '2030-31' }, [], setup.years).academicyear).toMatch(/no programs/);
  for (const [, , html] of DESIGNS(start.html)) expect(emailErrors({ fields }, { on: true, subject: 'x', html })).toEqual({});
});
test('the public form goes level, type, program, then place with Other, and sends once', async () => {
  render(<MemoryRouter initialEntries={[`/crm2-enquiry/${F.key}`]}><Routes><Route path="/crm2-enquiry/:key" element={<Crm2ReadyFormPage />} /></Routes></MemoryRouter>); await screen.findByText('Ask us');
  fireEvent.click(screen.getByRole('button', { name: 'Submit enquiry' })); expect(screen.getByText('Enter your name')).toBeInTheDocument(); expect(ep1.post).not.toHaveBeenCalled();
  const type = (l, value) => fireEvent.change(screen.getByLabelText(l), { target: { value } }), choose = async (l, name) => { fireEvent.mouseDown(screen.getByLabelText(l)); fireEvent.click(await screen.findByRole('option', { name })); };
  type(/Full name/, 'Asha Rao'); type(/^Email/, 'a@x.in'); type(/Mobile number/, '9876543210'); expect(screen.getByRole('combobox', { name: /^Program/ })).toBeDisabled(); fireEvent.click(screen.getByRole('radio', { name: 'UG' })); fireEvent.click(screen.getByRole('radio', { name: 'Degree' })); expect(screen.getByLabelText('Program code')).toHaveValue('BCA');
  await choose(/^Country/, 'India'); await choose(/^State/, 'Other'); type(/^State name/, 'Goa'); type(/^District/, 'North Goa'); type(/^City/, 'Panaji'); type(/What is 10 \+ 2/, '13');
  ep1.post.mockRejectedValueOnce({ response: { status: 400, data: { message: 'The answer is wrong', errors: { captcha: 'Try the new sum' } } } }); fireEvent.click(screen.getByRole('button', { name: 'Submit enquiry' })); fireEvent.change(await screen.findByLabelText(/What is 20 \+ 3/), { target: { value: '23' } });
  ep1.post.mockResolvedValueOnce({ data: { message: 'Thank you', program: 'BCA program', email: true, loginlink: '/lead-login?colid=30' } }); const go = screen.getByRole('button', { name: 'Submit enquiry' }); fireEvent.click(go); fireEvent.click(go); expect(await screen.findByText('Enquiry received')).toBeInTheDocument(); expect(ep1.post).toHaveBeenCalledTimes(2);
  expect(last()[1]).toEqual(expect.objectContaining({ level: 'UG', type: 'Degree', programcode: 'BCA', country: 'India', state: 'Goa', district: 'North Goa', city: 'Panaji', captchaid: 'x2', captchaanswer: '23' })); expect(screen.getByRole('link', { name: 'Log in' })).toHaveAttribute('href', '/lead-login?colid=30');
});
test('a closed form is explained', async () => { ep1.get.mockRejectedValue({ response: { status: 404 } }); render(<MemoryRouter initialEntries={['/crm2-enquiry/x']}><Routes><Route path="/crm2-enquiry/:key" element={<Crm2ReadyFormPage />} /></Routes></MemoryRouter>); expect(await screen.findByText(/This form is closed/)).toBeInTheDocument(); });

test('form colours: ready sets are readable, the preview changes, bad colours stop the save', async () => {
  for (const [name, c] of FORM_SCHEMES) { expect([name, formColourErrors(c)]).toEqual([name, {}]); } expect(toSave(FORM_ORIGINAL)).toBeNull(); expect(pageColours({ ...FORM_ORIGINAL, text: '#ffffff' })).toBeNull();
  const card = await staff(); fireEvent.click(card.getByRole('button', { name: 'Edit Enquiry' })); fireEvent.click(screen.getByRole('tab', { name: '3. Colours' })); fireEvent.click(screen.getByRole('button', { name: 'Maroon' })); await waitFor(() => expect(screen.getByTestId('form-sample')).toHaveStyle('background-color: #fdf2f4'));
  fireEvent.change(screen.getByLabelText('Text code'), { target: { value: '#eeeeee' } }); expect(screen.getByText('Hard to see on: box background')).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'Save form' })); expect(ep1.post).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Ocean' })); fireEvent.click(screen.getByRole('button', { name: 'Save form' })); await waitFor(() => expect(ep1.post).toHaveBeenCalled()); expect(last()[1].colours).toEqual(FORM_SCHEMES[1][1]);
});
test('the public page uses the colours of the form', async () => {
  ep1.get.mockResolvedValue({ data: { ...view, colours: FORM_SCHEMES[3][1] } }); const { container } = render(<MemoryRouter initialEntries={['/crm2-enquiry/x']}><Routes><Route path="/crm2-enquiry/:key" element={<Crm2ReadyFormPage />} /></Routes></MemoryRouter>); await screen.findByText('Ask us');
  // eslint-disable-next-line testing-library/no-container, testing-library/no-node-access
  expect(getComputedStyle(container.querySelector('[data-enquiry]')).getPropertyValue('--campus-skin-main')).toBe('#9f1239');
});
test('staff change the order of the sections; the sample follows and it is saved', async () => {
  const card = await staff(); fireEvent.click(card.getByRole('button', { name: 'Edit Enquiry' })); expect(screen.getByRole('button', { name: 'Usual order' })).toBeDisabled(); expect(screen.getByRole('button', { name: 'Drag section Program' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Move section Program up' })); expect(screen.getAllByTestId(/^section-/).map(x => x.dataset.testid)).toEqual(['section-program', 'section-details', 'section-place']);
  fireEvent.click(screen.getByRole('tab', { name: '3. Colours' })); expect(screen.getByTestId('form-sample')).toHaveTextContent(/1\. Program.*2\. Your details.*3\. Where you live/); fireEvent.click(screen.getByRole('button', { name: 'Save form' })); await waitFor(() => expect(ep1.post).toHaveBeenCalled()); expect(last()[1].sections).toEqual(['program', 'details', 'place']);
  expect(moved(['a', 'b', 'c'], 2, 0)).toEqual(['c', 'a', 'b']); const same = ['a', 'b']; expect(moved(same, 0, -1)).toBe(same);
});
test('the public page shows the sections in the order of the form', async () => {
  ep1.get.mockResolvedValue({ data: { ...view, sections: ['place', 'program', 'details'] } }); render(<MemoryRouter initialEntries={['/crm2-enquiry/x']}><Routes><Route path="/crm2-enquiry/:key" element={<Crm2ReadyFormPage />} /></Routes></MemoryRouter>); await screen.findByText('Ask us');
  expect(screen.getAllByRole('heading', { level: 2 }).map(h => h.textContent)).toEqual(['1. Where you live', '2. Program', '3. Your details']); fireEvent.click(screen.getByRole('button', { name: 'Submit enquiry' })); expect(screen.getByText('Enter your name')).toBeInTheDocument();
});
