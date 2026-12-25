import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import LeadLoginPortal from './LeadLoginPortal';
import ep1 from '../api/ep1';
jest.mock('../api/ep1', () => ({ post: jest.fn(), request: jest.fn() }));
jest.mock('./Crm2ProgramPages', () => ({ ProgramChoice: () => <div>Searchable choice</div> }));
jest.mock('./Crm2Education', () => () => <div>Education editor</div>);
jest.mock('./Crm2ProgramsInterested', () => ({ portal }) => <div>{portal ? 'Portal programs' : 'Staff programs'}</div>);
jest.mock('./Crm2Applications', () => ({ portal, lead }) => <div>{portal ? 'Own applications' : 'Staff applications'} {lead._id}</div>);
const lead = { _id: 'lead1', colid: 42, name: 'Ann', email: 'ann@example.com', phone: '1234567890' };
const fields = [{ field: 'name', label: 'name', group: 'Identity', type: 'String' }, { field: 'email', label: 'email', group: 'Identity', type: 'String' }];
test('Queries tab shows unread reply total and refreshes it after reading a conversation', async () => {
  sessionStorage.setItem('crm2LeadPortalToken', 'lead-token');
  let unread = 3;
  const query = { _id: 'query1', subject: 'Application query', status: 'Pending', unreadLead: true, messages: [] };
  ep1.request.mockImplementation(async config => {
    if (config.url.endsWith('/unread-count')) return { data: { count: unread } };
    if (config.url.endsWith('/query1')) { unread = 0; return { data: { data: query } }; }
    if (config.url.endsWith('/queries')) return { data: { data: [query] } };
    return { data: { data: lead, fields } };
  });
  render(<MemoryRouter><LeadLoginPortal/></MemoryRouter>);
  fireEvent.click(await screen.findByRole('tab', { name: 'Queries, 3 unread replies' }));
  fireEvent.click(await screen.findByRole('tab', { name: 'Pending (1)' }));
  fireEvent.click(screen.getByText('Application query'));
  await screen.findByRole('tab', { name: 'Queries, 0 unread replies' });
});
beforeEach(() => {
  Object.defineProperty(window, 'crypto', { configurable: true, value: { getRandomValues: bytes => bytes.fill(1) } });
  sessionStorage.clear();
  ep1.post.mockResolvedValue({ data: { token: 'lead-token' } });
  ep1.request.mockImplementation(async config => ({ data: { data: config.method === 'post' && config.url.endsWith('/profile') ? { ...lead, ...config.data } : lead, fields } }));
});
test('logs in with Lead master credentials and loads the self profile using its separate token', async () => {
  render(<MemoryRouter><LeadLoginPortal /></MemoryRouter>);
  fireEvent.change(screen.getByLabelText(/^Email/), { target: { value: lead.email } });
  fireEvent.change(screen.getByLabelText(/^Password/), { target: { value: 'password' } });
  fireEvent.click(screen.getByRole('button', { name: 'Log in' }));
  await screen.findByRole('heading', { name: 'Ann' });
  fireEvent.click(screen.getByRole('tab', { name: 'Identity' }));
  await screen.findByDisplayValue('Ann');
  expect(ep1.post).toHaveBeenCalledWith('/api/v2/lead-portal/login', expect.objectContaining({ email: lead.email, password: 'password' }));
  expect(ep1.request).toHaveBeenCalledWith(expect.objectContaining({ url: '/api/v2/lead-portal/profile', headers: { Authorization: 'Bearer lead-token' } }));
  expect(sessionStorage.getItem('crm2LeadPortalToken')).toBe('lead-token');
  expect(sessionStorage.getItem('password')).toBeNull();
});
test('saves edited profile before opening own applications and exposes interested programs', async () => {
  sessionStorage.setItem('crm2LeadPortalToken', 'lead-token');
  render(<MemoryRouter><LeadLoginPortal /></MemoryRouter>);
  fireEvent.click(await screen.findByRole('tab', { name: 'Identity' }));
  await screen.findByDisplayValue('Ann');
  fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Ann updated' } });
  fireEvent.click(screen.getByRole('tab', { name: 'Applications' }));
  await screen.findByText('Own applications lead1');
  expect(ep1.request).toHaveBeenCalledWith(expect.objectContaining({ method: 'post', url: '/api/v2/lead-portal/profile', data: expect.objectContaining({ name: 'Ann updated' }) }));
  fireEvent.click(screen.getByRole('tab', { name: 'Programs interested' }));
  expect(screen.getByText('Portal programs')).toBeInTheDocument();
});
test('expired sessions return to lead login instead of staff login', async () => {
  sessionStorage.setItem('crm2LeadPortalToken', 'expired');
  ep1.request.mockRejectedValue({ response: { status: 401, data: { message: 'Session expired' } } });
  render(<MemoryRouter><LeadLoginPortal /></MemoryRouter>);
  await screen.findByRole('button', { name: 'Log in' });
  await waitFor(() => expect(sessionStorage.getItem('crm2LeadPortalToken')).toBeNull());
});

test('saves a pasted link or an AWS upload as the lead profile photo', async () => {
  sessionStorage.setItem('crm2LeadPortalToken', 'lead-token');
  const awsUrl = 'https://example.s3.amazonaws.com/lead.jpg';
  ep1.request.mockImplementation(async config => config.url.endsWith('/upload')
    ? { data: { url: awsUrl } }
    : { data: { data: config.method === 'post' ? { ...lead, ...config.data } : lead, fields } });
  render(<MemoryRouter><LeadLoginPortal /></MemoryRouter>);
  fireEvent.click(await screen.findByRole('tab', { name: 'Identity' }));
  const link = await screen.findByLabelText('Photo link');
  fireEvent.change(link, { target: { value: 'https://example.com/lead.jpg' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save profile' }));
  await waitFor(() => expect(ep1.request).toHaveBeenCalledWith(expect.objectContaining({ method: 'post', data: expect.objectContaining({ photo: 'https://example.com/lead.jpg' }) })));
  const fileInput = screen.getByText('Upload photo').querySelector('input');
  fireEvent.change(fileInput, { target: { files: [new File(['test'], 'lead.jpg', { type: 'image/jpeg' })] } });
  await screen.findByDisplayValue(awsUrl);
  // An uploaded photo is saved straight away.
  await waitFor(() => expect(ep1.request).toHaveBeenLastCalledWith(expect.objectContaining({ method: 'post', url: '/api/v2/lead-portal/profile', data: expect.objectContaining({ photo: awsUrl }) })));
});

test('overview shows profile progress, next steps, applications and a Pay now link for a pending payment', async () => {
  sessionStorage.setItem('crm2LeadPortalToken', 'lead-token');
  ep1.request.mockImplementation(async config => {
    if (config.url.endsWith('/unread-count')) return { data: { count: 2 } };
    if (config.url.endsWith('/applications')) return { data: { data: [{ _id: 'a1', programapplied: 'MBA', academicyear: '2026-27', applicationstatus: 'Applied', paymentstatus: 'Pending' }] } };
    if (config.url.endsWith('/payments')) return { data: { data: [{ _id: 'p1', purpose: 'Application fee', amount: 1500, status: 'Pending', mode: 'Online', paytoken: 'abc', createdAt: '2026-12-01' }, { _id: 'p2', purpose: 'Registration', amount: 500, status: 'Paid', receiptno: 'LP-1', mode: 'Manual', method: 'UPI' }] } };
    return { data: { data: lead, fields } };
  });
  render(<MemoryRouter><LeadLoginPortal /></MemoryRouter>);
  expect(await screen.findByText('MBA')).toBeInTheDocument();
  expect(screen.getByText('Your next steps')).toBeInTheDocument();
  expect(screen.getByText('Add your photo')).toBeInTheDocument();
  const pay = (await screen.findAllByRole('link', { name: /Pay now/ }))[0];
  expect(pay).toHaveAttribute('href', '/crm2-lead-pay?token=abc');
  expect(screen.getByText('Pay your fees')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('tab', { name: 'Payments' }));
  expect(await screen.findByText('Receipt LP-1')).toBeInTheDocument();
  expect(screen.getByLabelText('Profile completion')).toBeInTheDocument();
});

test('lead changes own password and keeps working with the new session token', async () => {
  sessionStorage.setItem('crm2LeadPortalToken', 'lead-token');
  ep1.request.mockImplementation(async config => config.url.endsWith('/password')
    ? { data: { success: true, token: 'f'.repeat(64), message: 'Password changed. Other devices have been signed out.' } }
    : { data: { data: lead, fields } });
  render(<MemoryRouter><LeadLoginPortal /></MemoryRouter>);
  fireEvent.click(await screen.findByRole('tab', { name: 'Security' }));
  fireEvent.change(screen.getByLabelText(/^Current password/), { target: { value: 'oldpass12' } });
  fireEvent.change(screen.getByLabelText(/^New password/), { target: { value: 'Short1' } });
  fireEvent.change(screen.getByLabelText(/^Confirm new password/), { target: { value: 'Short1' } });
  fireEvent.click(screen.getByRole('button', { name: 'Update password' }));
  expect(await screen.findByText('New password must be at least 8 characters')).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText(/^New password/), { target: { value: 'NewPass#2026' } });
  fireEvent.change(screen.getByLabelText(/^Confirm new password/), { target: { value: 'NewPass#2026' } });
  fireEvent.click(screen.getByRole('button', { name: 'Update password' }));
  await waitFor(() => expect(sessionStorage.getItem('crm2LeadPortalToken')).toBe('f'.repeat(64)));
  expect(ep1.request).toHaveBeenCalledWith(expect.objectContaining({ method: 'post', url: '/api/v2/lead-portal/password', data: { current: 'oldpass12', password: 'NewPass#2026' }, headers: { Authorization: 'Bearer lead-token' } }));
  await waitFor(() => expect(ep1.request).toHaveBeenCalledWith(expect.objectContaining({ url: '/api/v2/lead-portal/profile', headers: { Authorization: `Bearer ${'f'.repeat(64)}` } })));
});

test('login asks for institution ID when needed, explains password reset and can keep the lead signed in', async () => {
  localStorage.clear();
  ep1.post.mockRejectedValueOnce({ response: { data: { message: 'Enter your institution ID to select your lead account' } } });
  render(<MemoryRouter><LeadLoginPortal /></MemoryRouter>);
  fireEvent.click(screen.getByRole('button', { name: 'Forgot password?' }));
  expect(await screen.findByText('Forgot your password?')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Got it' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  fireEvent.change(screen.getByLabelText(/^Email/), { target: { value: lead.email } });
  fireEvent.change(screen.getByLabelText(/^Password/), { target: { value: 'password' } });
  fireEvent.click(screen.getByRole('button', { name: 'Log in' }));
  expect(await screen.findByText('Enter your institution ID to select your lead account')).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Institution ID'), { target: { value: '42' } });
  fireEvent.click(screen.getByLabelText('Keep me signed in'));
  fireEvent.click(screen.getByRole('button', { name: 'Log in' }));
  await screen.findByRole('heading', { name: 'Ann' });
  expect(ep1.post).toHaveBeenLastCalledWith('/api/v2/lead-portal/login', { email: lead.email, password: 'password', colid: '42' });
  expect(localStorage.getItem('crm2LeadPortalToken')).toBe('lead-token');
  expect(sessionStorage.getItem('crm2LeadPortalToken')).toBeNull();
  localStorage.clear();
});

test('profile shows fields in blocks, hides internal fields, defaults nationality to Indian and offers General/SC/ST/OBC', async () => {
  sessionStorage.setItem('crm2LeadPortalToken', 'lead-token');
  const many = [
    ...fields, { field: 'nationality', label: 'nationality', group: 'Identity', type: 'String' },
    { field: 'fathername', label: 'fathername', group: 'Family & Address', type: 'String' }, { field: 'guardianname', label: 'guardianname', group: 'Family & Address', type: 'String' },
    { field: 'city', label: 'city', group: 'Family & Address', type: 'String' }, { field: 'country', label: 'country', group: 'Family & Address', type: 'String' },
    { field: 'category', label: 'category', group: 'Family & Address', type: 'String', options: ['SC', 'ST', 'General', 'OBC'] },
    { field: '12thboard', label: '12thboard', group: 'Education & Work', type: 'String' }, { field: '10thboard', label: '10thboard', group: 'Education & Work', type: 'String' },
    { field: 'degree', label: 'degree', group: 'Education & Work', type: 'String' }, { field: 'uilanguage', label: 'uilanguage', group: 'Additional Details', type: 'String', options: ['en'] }
  ];
  ep1.request.mockImplementation(async config => ({ data: { data: config.method === 'post' && config.url.endsWith('/profile') ? { ...lead, ...config.data } : lead, fields: many } }));
  render(<MemoryRouter><LeadLoginPortal /></MemoryRouter>);
  fireEvent.click(await screen.findByRole('tab', { name: 'Identity' }));
  expect(screen.getByRole('heading', { name: 'Personal details' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Contact details' })).toBeInTheDocument();
  expect(screen.getByLabelText('Nationality')).toHaveValue('Indian');
  fireEvent.click(screen.getByRole('tab', { name: 'Family & Address' }));
  for (const name of ['Parents', 'Guardian', 'Current address']) expect(screen.getByRole('heading', { name })).toBeInTheDocument();
  expect(screen.getByLabelText('Country').tagName).toBe('INPUT');
  expect(screen.getByLabelText('Country')).not.toHaveAttribute('role', 'combobox');
  expect(screen.queryByLabelText('Category')).toBeNull();
  fireEvent.click(screen.getByRole('tab', { name: 'Education & Work' }));
  expect(screen.getByRole('heading', { name: 'Class 12' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Class 10' })).toBeInTheDocument();
  expect(screen.queryByLabelText(/degree/i)).toBeNull();
  fireEvent.click(screen.getByRole('tab', { name: 'Additional Details' }));
  fireEvent.mouseDown(screen.getByLabelText('Category'));
  expect(screen.getAllByRole('option').map(option => option.textContent)).toEqual(['General', 'SC', 'ST', 'OBC']);
  expect(screen.queryByLabelText(/uilanguage/i)).toBeNull();
});

test('payments load program fees, total the due items and start a secure payment for the selected ones', async () => {
  sessionStorage.setItem('crm2LeadPortalToken', 'lead-token');
  const withProgram = { ...lead, category: 'OBC', programsinterested: [{ academicyear: '2026-27', programcode: 'MBA', program: 'MBA' }] };
  const structure = { academicyear: '2026-27', programcode: 'MBA', program: 'MBA', category: 'OBC', total: 3500, payable: 2500, paid: 500, upcoming: 500, items: [
    { feeid: 'f1', semester: '1', feegroup: 'Tuition', feeitem: 'Tuition fee', amount: 2000, duedate: '2026-12-01', status: 'Due' },
    { feeid: 'f2', semester: '1', feegroup: 'Other', feeitem: 'Library fee', amount: 500, duedate: '2026-12-01', status: 'Due' },
    { feeid: 'f3', semester: '1', feegroup: 'Other', feeitem: 'Registration', amount: 500, duedate: '2026-11-01', status: 'Paid' },
    { feeid: 'f4', semester: '2', feegroup: 'Tuition', feeitem: 'Sem 2 tuition', amount: 500, duedate: '2027-06-01', status: 'Upcoming' }] };
  ep1.request.mockImplementation(async config => {
    if (config.url.endsWith('/fees')) return { data: { data: structure } };
    if (config.url.endsWith('/fees/pay')) return { data: { data: { _id: 'pay1', amount: 2000, paytoken: 'tok9' } } };
    if (config.url.endsWith('/payments')) return { data: { data: [] } };
    return { data: { data: withProgram, fields } };
  });
  render(<MemoryRouter><LeadLoginPortal /></MemoryRouter>);
  fireEvent.click(await screen.findByRole('tab', { name: 'Payments' }));
  expect(await screen.findByText('Tuition fee')).toBeInTheDocument();
  expect(ep1.request).toHaveBeenCalledWith(expect.objectContaining({ url: '/api/v2/lead-portal/fees', params: { academicyear: '2026-27', programcode: 'MBA' } }));
  expect(screen.getByRole('button', { name: 'Pay ₹2,500.00 securely' })).toBeInTheDocument();
  fireEvent.click(screen.getByLabelText('Pay Library fee'));
  fireEvent.click(screen.getByRole('button', { name: 'Pay ₹2,000.00 securely' }));
  expect(await screen.findByText('Your payment is ready')).toBeInTheDocument();
  expect(ep1.request).toHaveBeenCalledWith(expect.objectContaining({ method: 'post', url: '/api/v2/lead-portal/fees/pay', data: { academicyear: '2026-27', programcode: 'MBA', feeids: ['f1'] } }));
  expect(screen.getByRole('link', { name: 'Continue to payment' })).toHaveAttribute('href', '/crm2-lead-pay?token=tok9');
  expect(screen.getAllByText('Due later').length).toBeGreaterThan(0);
});

test('credit lowers the amount to pay, can be switched off, and can pay everything', async () => {
  sessionStorage.setItem('crm2LeadPortalToken', 'lead-token');
  const withProgram = { ...lead, category: 'OBC', programsinterested: [{ academicyear: '2026-27', programcode: 'MBA', program: 'MBA' }] };
  const structure = { academicyear: '2026-27', programcode: 'MBA', category: 'OBC', total: 2500, payable: 2500, paid: 0, upcoming: 0, credit: 2000, items: [
    { feeid: 'f1', semester: '1', feeitem: 'Tuition fee', amount: 2000, status: 'Due' }, { feeid: 'f2', semester: '1', feeitem: 'Library fee', amount: 500, status: 'Due' }] };
  ep1.request.mockImplementation(async config => {
    if (config.url.endsWith('/fees')) return { data: { data: structure } };
    if (config.url.endsWith('/fees/pay')) return { data: { data: { _id: 'p', amount: 0, creditamount: 2000, status: 'Paid', receiptno: 'RC9' } } };
    if (config.url.endsWith('/payments')) return { data: { data: [] } };
    return { data: { data: withProgram, fields } };
  });
  render(<MemoryRouter><LeadLoginPortal /></MemoryRouter>);
  fireEvent.click(await screen.findByRole('tab', { name: 'Payments' }));
  expect(await screen.findByRole('button', { name: 'Pay ₹500.00 securely' })).toBeInTheDocument();
  fireEvent.click(screen.getByLabelText('Use my credit')); expect(screen.getByRole('button', { name: 'Pay ₹2,500.00 securely' })).toBeInTheDocument();
  fireEvent.click(screen.getByLabelText('Use my credit')); fireEvent.click(screen.getByLabelText('Pay Library fee'));
  fireEvent.click(screen.getByRole('button', { name: 'Pay with ₹2,000.00 credit' }));
  expect(await screen.findByText('Paid from your credit')).toBeInTheDocument(); expect(screen.queryByRole('link', { name: 'Continue to payment' })).toBeNull();
  expect(ep1.request).toHaveBeenCalledWith(expect.objectContaining({ data: { academicyear: '2026-27', programcode: 'MBA', feeids: ['f1'], usecredit: true } }));
});
test('payments ask for the category when fees depend on it', async () => {
  sessionStorage.setItem('crm2LeadPortalToken', 'lead-token');
  ep1.request.mockImplementation(async config => config.url.endsWith('/fees')
    ? { data: { data: { needsCategory: true, items: [] } } }
    : config.url.endsWith('/payments') ? { data: { data: [] } } : { data: { data: { ...lead, programsinterested: [{ academicyear: '2026-27', programcode: 'MBA', program: 'MBA' }] }, fields } });
  render(<MemoryRouter><LeadLoginPortal /></MemoryRouter>);
  fireEvent.click(await screen.findByRole('tab', { name: 'Payments' }));
  expect(await screen.findByText(/Choose your category/)).toBeInTheDocument();
});

test('documents show their approval status and a sent-back note', async () => {
  sessionStorage.setItem('crm2LeadPortalToken', 'lead-token');
  const withDocs = { ...lead, documents: [{ documentname: 'Class 12 marksheet', url: 'https://s3/a.pdf' }, { documentname: 'Aadhaar', url: 'https://s3/b.pdf' }] };
  ep1.request.mockImplementation(async config => config.url.endsWith('/documents/status')
    ? { data: { data: [{ url: 'https://s3/a.pdf', status: 'Sent back', remarks: 'Blurred scan, upload again' }, { url: 'https://s3/b.pdf', status: 'Pending', step: 2, steps: 3 }] } }
    : config.url.endsWith('/payments') || config.url.endsWith('/applications') ? { data: { data: [] } } : { data: { data: withDocs, fields } });
  render(<MemoryRouter><LeadLoginPortal /></MemoryRouter>);
  expect(await screen.findByText(/was sent back by the admissions team/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('tab', { name: 'Documents' }));
  expect(await screen.findByText('Blurred scan, upload again')).toBeInTheDocument();
  expect(screen.getByText('Under review · step 2 of 3')).toBeInTheDocument();
});
