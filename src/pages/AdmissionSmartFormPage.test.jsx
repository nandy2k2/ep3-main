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
    if (url.includes('mastergateway')) return { data: { data: [{ _id: 'g1', gatewayname: 'Easebuzz', default: 'Yes' }] } };
    if (url.includes('validation-criteria')) return { data: [{ formid: 'ug', mandatorycriteria: 'Class 12 aggregate must be at least 50%' }] };
    if (url.includes('program-types')) return { data: ['Undergraduate'] };
    if (url.includes('/admission-dynamic/programs')) return { data: [{ program: 'BBA', programcode: 'BBA' }, { program: 'BCA', programcode: 'BCA' }] };
    if (url.includes('applicationfee')) return { data: { data: [{ amount: 500 }] } };
    if (url.includes('/api/v2/crm2/applications/application')) return { data: { _id: 'app9', formid: 'ug', name: 'Ravi Kumar', email: 'ravi@x.in', phone: '9876543210', academicyear: '2026-27', programapplied: 'BCA', programcode: 'BCA', applicationstatus: 'Draft', extraFields: { father_name: 'Mr Kumar' } } };
    return { data: [] };
  });
  ep1.post.mockImplementation(async (url, body) => {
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
  expect(screen.getByText('₹500')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Pay now' })).toBeEnabled();
});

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
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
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
