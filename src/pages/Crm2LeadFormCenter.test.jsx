import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import ep1 from '../api/ep1';
import { LeadFormCenter, STARTERS, templateErrors } from './Crm2LeadFormCenter';
import { FormSetupFlow } from './Crm2FormSetup';

jest.mock('../api/ep1', () => { const fn = jest.fn(); fn.get = jest.fn(); fn.post = jest.fn(); return fn; });
jest.mock('./global1', () => ({ colid: 30, token: 't', user: 'admin@x' }));
jest.mock('qrcode', () => ({ toDataURL: jest.fn(async () => 'data:image/png;base64,x') }));
const placeholders = { name: 'Lead name', phone: 'Lead phone', form: 'Form title', institution: 'Institution name', username: 'Username', password: 'Password', loginlink: 'Login link' };
const T = { _id: 't1', name: 'Welcome', subject: 'Hi {{name}}', body: 'Dear {{name}}', showcredentials: true, showlogin: true, active: true, forms: ['Enquiry'], sent: 4 };
const setup = { fields: ['name', 'email', 'phone', 'city'], sources: [{ name: 'Web' }], utmsources: [{ name: 'Ad' }], templates: [T], forms: [
  { _id: 'f1', key: 'k1', colid: 30, title: 'Enquiry', source: 'Web', utmsource: 'Ad', fields: ['name', 'email', 'phone', 'city'], active: true, templateid: 't1', leads: 12, sent: 4, notsent: 1 },
  { _id: 'f2', key: 'k2', colid: 30, title: 'Old form', source: 'Web', utmsource: 'Ad', fields: ['name', 'email', 'phone'], active: false, leads: 12, sent: 0, notsent: 0 }] };
beforeEach(() => {
  jest.clearAllMocks(); require('qrcode').toDataURL.mockImplementation(async () => 'data:image/png;base64,x');
  ep1.get.mockImplementation(async url => {
    if (url.endsWith('/crm2-lead-forms/setup')) return { data: setup };
    if (url.endsWith('/crm2-lead-forms/templates')) return { data: { placeholders, automatic: 'auto@x.in', senders: [{ type: 'legacy', id: 'c1', username: 'office@x.in', note: 'Admission' }, { type: 'smtp', id: 'c2', username: 'crm@x.in', note: 'CRM box' }], templates: [{ ...T, sender: 'auto@x.in' }, { ...T, _id: 't2', name: 'Spare', forms: [], sent: 0, mailtype: 'smtp', configid: 'gone', sender: '' }] } };
    if (url.endsWith('/emails')) return { data: { rows: [{ _id: 'e1', leadname: 'Asha', to: 'a@x.in', templatename: 'Welcome', status: 'Failed', error: 'SMTP down' }] } };
    if (url.endsWith('/forms')) return { data: { rows: [], summary: { forms: 0 } } };
    return { data: { access: {} } };
  });
  ep1.post.mockResolvedValue({ data: { _id: 'n1', name: 'New', active: true, message: 'ok' } });
});
const open = section => render(<MemoryRouter><LeadFormCenter section={section} crumbs={[['Form setup', jest.fn()]]} onSection={jest.fn()} /></MemoryRouter>);
const last = () => ep1.post.mock.calls.at(-1);

test('Form setup shows the two cards and opens lead forms', async () => {
  render(<MemoryRouter initialEntries={['/x?view=forms']}><FormSetupFlow rootCrumb={['Dashboard', jest.fn()]} /></MemoryRouter>);
  const card = await screen.findByRole('button', { name: 'Lead forms' }); expect(screen.getByRole('button', { name: 'Email templates' })).toBeInTheDocument();
  await within(card).findByText('Enquiry'); fireEvent.click(card); expect(await screen.findByTestId('lead-form-Enquiry')).toBeInTheDocument();
});
test('lead form cards show QR, link and template; filters work; editing keeps the template', async () => {
  open('leadforms'); const card = within(await screen.findByTestId('lead-form-Enquiry'));
  expect(await card.findByAltText('QR code for Enquiry')).toBeInTheDocument(); expect(card.getByText('Email: Welcome')).toBeInTheDocument(); expect(card.getByRole('link', { name: 'Open' })).toHaveAttribute('href', expect.stringContaining('/crm2-public-lead-form/k1?colid=30'));
  expect(within(screen.getByTestId('lead-form-Old form')).queryByText('Copy link')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'No automatic email (1)' })); expect(screen.queryByTestId('lead-form-Enquiry')).toBeNull(); fireEvent.click(screen.getByRole('button', { name: 'All forms (2)' }));
  fireEvent.click(screen.getByRole('button', { name: 'Edit Enquiry' })); const title = screen.getByLabelText(/Form title/), gets = ep1.get.mock.calls.length;
  fireEvent.change(title, { target: { value: 'old FORM' } }); expect(screen.getByText('Another lead form has this title')).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'Save form' })); expect(ep1.post).not.toHaveBeenCalled();
  fireEvent.change(title, { target: { value: 'Enquiry 2027' } }); expect(ep1.get.mock.calls.length).toBe(gets); fireEvent.click(screen.getByRole('button', { name: 'Save form' }));
  await waitFor(() => expect(last()[1]).toEqual({ title: 'Enquiry 2027', source: 'Web', utmsource: 'Ad', fields: ['name', 'email', 'phone', 'city'], active: true, templateid: 't1', id: 'f1' }));
});
test('a template made inside the form editor is linked to the form', async () => {
  open('leadforms'); fireEvent.click(await screen.findByRole('button', { name: 'Edit Old form' })); fireEvent.click(screen.getByRole('button', { name: 'New template' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Save template' })); await waitFor(() => expect(last()[0]).toMatch(/templates\/save$/)); expect(last()[1]).toEqual(expect.objectContaining({ showcredentials: true, showlogin: true }));
  await waitFor(() => expect(screen.getByLabelText('Email template')).toHaveValue('New')); fireEvent.click(await screen.findByRole('button', { name: 'Save form' })); await waitFor(() => expect(last()[1].templateid).toBe('n1'));
});
test('the email log explains failures and sends again', async () => {
  open('leadforms'); fireEvent.click(within(await screen.findByTestId('lead-form-Enquiry')).getByRole('button', { name: 'Email log' }));
  expect(await screen.findByText('SMTP down')).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'Send again' })); await waitFor(() => expect(last()).toEqual([expect.stringMatching(/emails\/resend$/), { id: 'e1' }, expect.anything()]));
});
test('templates: validation, insert, preview and protected delete', async () => {
  for (const s of Object.values(STARTERS)) expect(templateErrors(s, [], placeholders)).toEqual({});
  expect(templateErrors({ name: 'welcome', subject: '{{password}}', body: '{{nmae}}' }, [T], placeholders)).toEqual({ name: 'Another template has this name', subject: 'Do not put the password in the subject', body: '{{nmae}} is not a valid placeholder' });
  open('emailtemplates'); fireEvent.click(await screen.findByRole('button', { name: 'Delete Welcome' })); expect(screen.getByText(/is used by Enquiry/)).toBeInTheDocument(); expect(screen.queryByRole('button', { name: 'Delete' })).toBeNull(); fireEvent.click(screen.getByText('Close'));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull()); fireEvent.click(screen.getByRole('button', { name: 'Edit Welcome' }));
  const body = screen.getByLabelText(/Message/); fireEvent.change(body, { target: { value: '' } }); fireEvent.click(screen.getByRole('button', { name: 'Save template' })); expect(screen.getByText('Enter the message')).toBeInTheDocument(); expect(ep1.post).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('Lead phone')); expect(body).toHaveValue('{{phone}}');
  ep1.post.mockResolvedValue({ data: { subject: 'Hi Asha Rao', html: '<p>x</p>' } }); fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Preview' })); expect(await screen.findByTitle('Email preview')).toHaveAttribute('sandbox', ''); expect(screen.getByText('Hi Asha Rao')).toBeInTheDocument();
});
test('a template sends from the chosen Email Configuration or Email settings entry; a lost sender blocks saving', async () => {
  open('emailtemplates'); const spare = within(await screen.findByTestId('template-Spare')); expect(spare.getByText('No working sender')).toBeInTheDocument(); expect(screen.getByText('From auto@x.in (automatic)')).toBeInTheDocument();
  fireEvent.click(spare.getByRole('button', { name: 'Edit Spare' })); expect(screen.getByText(/chosen before is inactive or deleted/)).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'Save template' })); expect(ep1.post).not.toHaveBeenCalled();
  const box = screen.getByLabelText('Email sender'); fireEvent.mouseDown(box); expect(await screen.findByText('Email Configuration')).toBeInTheDocument(); expect(screen.getByText('Email settings')).toBeInTheDocument(); fireEvent.click(screen.getByText('office@x.in'));
  expect(screen.getByText('From Email Configuration: Admission')).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'Save template' })); await waitFor(() => expect(last()[1]).toEqual(expect.objectContaining({ id: 't2', mailtype: 'legacy', configid: 'c1' })));
});
