import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { render, screen, fireEvent, within, waitFor } from '@testing-library/react';
import ep1 from '../api/ep1';
import Page, { FeeAdjustPanel, FeePaymentsPanel, LeadEditor, groupFields } from './Crm2LeadEdit2';

let mockShell = 0;
jest.mock('../api/ep1', () => { const fn = jest.fn(); fn.get = jest.fn(); fn.post = jest.fn(); return fn; });
jest.mock('./MenuPageShell', () => ({ children }) => { mockShell++; return <div>{children}</div>; });
jest.mock('./global1', () => ({ colid: 30, token: 't', user: 'boss@x', name: 'Boss' }));
jest.mock('qrcode', () => ({ toDataURL: jest.fn() }));
jest.mock('./Crm2Pages', () => ({
  RemoteChoice: ({ title }) => <div>{title}</div>, LeadDocuments: () => <div>documents</div>, FileUpload: () => null,
  fieldLabel: f => f, crmDetailMasters: ['source', 'pipeline'], crmMasterFields: {}, crm2Masters: { source: 'Source', pipeline: 'Pipeline' }, orderFamilyFields: x => x,
  leadStages: ['Identity', 'Family & Address', 'CRM Details', 'Education & Work', 'Additional Details', 'Subjectwise Education', 'Documents', 'Programs interested', 'Applications', 'Interactions', 'Lead tasks', 'Lead notes']
}));
jest.mock('./Crm2Applications', () => ({ lead }) => <div>original applications for {lead.name}</div>);
jest.mock('./Crm2Interactions', () => () => <div>interactions</div>);
jest.mock('./Crm2ProgramsInterested', () => () => <div>programs</div>);
jest.mock('./Crm2Education', () => () => <div>education</div>);
jest.mock('./Crm2LeadRecords', () => ({ Crm2LeadRecords: ({ kind }) => <div>{kind}</div> }));
jest.mock('./Crm2MailPages', () => ({ LeadInputHistory: () => <div>history</div> }));
jest.mock('./UserManagementDashboard', () => ({ makePassword: () => 'Gen3rated!Pw' }));

const lead = { _id: 'L1', name: 'Asha Rao', email: 'asha@x.com', phone: '9876543210', stage: 'Education & Work', wizardcompleted: ['Identity', 'Family & Address', 'CRM Details'], pipeline: 'Hot', city: 'Pune' };
let payments;
beforeEach(() => {
  mockShell = 0;
  payments = [{ _id: 'P1', amount: 500, purpose: 'Registration fee', mode: 'Online', status: 'Pending', token: 'a'.repeat(64), expiresAt: '2026-12-30' }];
  require('qrcode').toDataURL.mockResolvedValue('data:image/png;base64,QR');
  ep1.get.mockImplementation(async url => {
    if (url.includes('/lead-editor/')) return { data: { data: lead } };
    if (url.endsWith('/metadata')) return { data: { fields: [{ field: 'city', type: 'String', group: 'Family & Address' }, { field: 'password', type: 'String', group: 'Identity' }, { field: 'board', type: 'String', group: 'Education & Work', options: ['CBSE', 'ICSE'] }] } };
    if (url.endsWith('/login')) return { data: { username: '', email: 'asha@x.com', password: 'Set' } };
    if (url.endsWith('/payments')) return { data: { data: payments, applications: [{ _id: 'A1', programapplied: 'MBA', academicyear: '2025-26', applicationfeeamount: 1500, paymentstatus: 'Pending' }], methods: ['Cash', 'UPI'], gateway: { ready: true } } };
    return { data: {} };
  });
  ep1.post.mockImplementation(async (url, body) => {
    if (url.endsWith('/credentials')) return { data: { password: 'Secret#123', state: 'Set' } };
    if (url.endsWith('/login')) return { data: { username: body.username, email: 'asha@x.com', password: 'Set', message: 'Login saved' } };
    if (url.endsWith('/payments/manual')) { payments = [{ _id: 'P2', amount: 1500, purpose: body.purpose, mode: 'Manual', method: body.method, status: 'Paid', receiptno: 'LP-1' }, ...payments]; return { data: { message: 'Payment recorded', data: payments[0] } }; }
    if (url.endsWith('/payments/link')) return { data: { message: 'Payment link created', data: { _id: 'P3', amount: Number(body.amount), purpose: body.purpose, token: 'b'.repeat(64), status: 'Pending' } } };
    if (url.endsWith('/leads/save')) return { data: { success: true, data: { ...lead, ...body, wizardcompleted: [...lead.wizardcompleted, body.wizardstep] } } };
    if (url.endsWith('/leads/check')) return { data: { success: true, available: true } };
    return { data: {} };
  });
});
const open = () => render(<MemoryRouter><LeadEditor leadId="L1" /></MemoryRouter>);

test('login card shows the password on request and saves a username with a generated password', async () => {
  open();
  const card = await screen.findByLabelText('Lead portal login');
  expect(await within(card).findByTestId('current-password')).toHaveTextContent('••••••••');
  fireEvent.click(await within(card).findByRole('button', { name: 'View password' }));
  expect(await within(card).findByText('Secret#123')).toBeInTheDocument();
  fireEvent.change(within(card).getByLabelText('Username'), { target: { value: 'asha.rao' } });
  fireEvent.click(within(card).getByRole('button', { name: 'Generate password' }));
  expect(within(card).getByLabelText('Set a new password')).toHaveValue('Gen3rated!Pw');
  fireEvent.click(within(card).getByRole('button', { name: /Save login/ }));
  await waitFor(() => expect(ep1.post).toHaveBeenCalledWith('/api/v2/crm2-lead-admin/lead/L1/login', expect.objectContaining({ colid: 30, username: 'asha.rao', password: 'Gen3rated!Pw' })));
  expect(await within(card).findByText('Login saved')).toBeInTheDocument();
});

test('record a manual payment linked to an application', async () => {
  open();
  const panel = await screen.findByLabelText('Lead payments');
  await within(panel).findByText(/Registration fee/);
  fireEvent.click(within(panel).getByRole('button', { name: 'Record payment' }));
  const dialog = await screen.findByRole('dialog');
  fireEvent.mouseDown(within(dialog).getByLabelText('Link to application (optional)'));
  fireEvent.click(await screen.findByRole('option', { name: /MBA/ }));
  expect(within(dialog).getByLabelText(/^Amount/)).toHaveValue(1500);
  fireEvent.change(within(dialog).getByLabelText(/Transaction/), { target: { value: 'UTR1' } });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Record payment' }));
  await waitFor(() => expect(ep1.post).toHaveBeenCalledWith('/api/v2/crm2-lead-admin/lead/L1/payments/manual', expect.objectContaining({ amount: '1500', applicationid: 'A1', method: 'UPI', reference: 'UTR1', purpose: 'Application fee' })));
  expect(await within(panel).findByText('₹1,500 · Application fee')).toBeInTheDocument();
});

test('create a QR and pay link with the server domain, and reopen the QR of a pending link', async () => {
  open();
  const panel = await screen.findByLabelText('Lead payments');
  fireEvent.click(await within(panel).findByRole('button', { name: 'Create QR / link' }));
  let dialog = await screen.findByRole('dialog');
  fireEvent.change(within(dialog).getByLabelText(/^Amount/), { target: { value: '750' } });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Create QR & link' }));
  expect(await within(dialog).findByAltText('Payment QR code')).toBeInTheDocument();
  expect(within(dialog).getByLabelText('Payment link')).toHaveValue(`${window.location.origin}/crm2-lead-pay?token=${'b'.repeat(64)}`);
  fireEvent.click(within(dialog).getByRole('button', { name: 'Done' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  fireEvent.click(within(panel).getByRole('button', { name: 'Show QR for Registration fee' }));
  dialog = await screen.findByRole('dialog', { name: /Scan to pay/ });
  expect(within(dialog).getByLabelText('Payment link')).toHaveValue(`${window.location.origin}/crm2-lead-pay?token=${'a'.repeat(64)}`);
});

test('sections follow the original stage flow, save with the wizard step and keep the original applications linking', async () => {
  open();
  const nav = await screen.findByLabelText('Lead sections');
  await waitFor(() => expect(screen.getByText('Education & Work', { selector: 'p' })).toBeInTheDocument());
  expect(within(nav).getByRole('button', { name: 'Additional Details' })).toHaveAttribute('aria-disabled', 'true');
  fireEvent.click(within(nav).getByRole('button', { name: 'Family & Address' }));
  expect(screen.queryByText('password')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /Save & continue/ }));
  await waitFor(() => expect(ep1.post).toHaveBeenCalledWith('/api/v2/crm2/leads/save', expect.objectContaining({ id: 'L1', wizardstep: 'Family & Address', colid: 30, name: 'Asha Rao' }), expect.anything()));
  fireEvent.click(within(nav).getByRole('button', { name: 'Applications' }));
  expect(screen.getByText('original applications for Asha Rao')).toBeInTheDocument();
});

test('a new lead checks duplicates first, then creates with the CRM Details step', async () => {
  render(<MemoryRouter><LeadEditor embedded /></MemoryRouter>);
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'new@x.com' } });
  fireEvent.change(screen.getByLabelText('Phone'), { target: { value: '9000000000' } });
  fireEvent.click(screen.getByRole('button', { name: /Check/ }));
  fireEvent.change(await screen.findByLabelText(/Full name/), { target: { value: 'New Lead' } });
  fireEvent.click(screen.getByRole('button', { name: 'Create lead' }));
  await waitFor(() => expect(ep1.post).toHaveBeenCalledWith('/api/v2/crm2/leads/save', expect.objectContaining({ wizardstep: 'CRM Details', name: 'New Lead', email: 'new@x.com' }), expect.anything()));
  expect(ep1.post).toHaveBeenCalledWith('/api/v2/crm2/leads/check', expect.objectContaining({ email: 'new@x.com', phone: '9000000000' }), expect.anything());
});

test('opened from the counselor dashboard it keeps the my-leads workspace and year for load and save', async () => {
  render(<MemoryRouter initialEntries={['/crm2-lead-edit-2?id=L1&mode=my&dashboardyear=2025-26']}><Page /></MemoryRouter>);
  const nav = await screen.findByLabelText('Lead sections');
  expect(ep1.get).toHaveBeenCalledWith('/api/v2/crm2/lead-editor/L1', { params: expect.objectContaining({ leadmode: 'my', dashboardyear: '2025-26', colid: 30 }) });
  fireEvent.click(within(nav).getByRole('button', { name: 'Identity' }));
  fireEvent.click(screen.getByRole('button', { name: /Save & continue/ }));
  await waitFor(() => expect(ep1.post).toHaveBeenCalledWith('/api/v2/crm2/leads/save', expect.objectContaining({ leadmode: 'my', dashboardyear: '2025-26', wizardstep: 'Identity' }), expect.anything()));
});

test('Fee payments lists lead portal fee payments with their items and ledger status', async () => {
  ep1.get.mockImplementation(async url => url.endsWith('/payments') ? { data: { data: [
    { _id: 'p1', amount: 2500, status: 'Paid', program: 'MBA', academicyear: '2026-27', receiptno: 'LP-7', paiddate: '2026-12-10', ledgerposted: true,
      items: [{ feeid: 'f1', semester: '1', feegroup: 'Tuition', feeitem: 'Tuition fee', amount: 2000 }, { feeid: 'f2', semester: '1', feegroup: 'Other', feeitem: 'Library fee', amount: 500 }] },
    { _id: 'p2', amount: 999, status: 'Paid', purpose: 'Counselling fee', mode: 'Manual' }] } } : { data: { data: [] } });
  render(<FeePaymentsPanel lead={{ _id: 'L1', name: 'Asha' }} />);
  expect(await screen.findByText('Library fee')).toBeInTheDocument();
  expect(screen.getByText('In student ledger')).toBeInTheDocument();
  expect(screen.getAllByTestId('fee-payment')).toHaveLength(1);
});

test('Fee structure shows configured and adjusted amounts and saves an adjustment with a reason', async () => {
  const structure = { academicyear: '2026-27', programcode: 'MBA', program: 'MBA', category: 'OBC', original: 3000, total: 2500, adjustment: -500, payable: 1500, paid: 0, items: [
    { feeid: 'f1', semester: '1', feegroup: 'Tuition', feeitem: 'Tuition fee', amount: 1500, originalamount: 2000, adjusted: true, adjustreason: 'Merit', status: 'Due' },
    { feeid: 'f2', semester: '1', feegroup: 'Other', feeitem: 'Library fee', amount: 1000, originalamount: 1000, status: 'Upcoming' }] };
  ep1.get.mockImplementation(async () => ({ data: { programs: [{ academicyear: '2026-27', programcode: 'MBA', program: 'MBA' }], data: structure } }));
  ep1.post.mockResolvedValue({ data: { message: 'Fee adjusted' } });
  render(<FeeAdjustPanel lead={{ _id: 'L1' }} />);
  expect(await screen.findByText('Merit')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Adjust Library fee' }));
  fireEvent.click(screen.getByRole('button', { name: '25% off' }));
  expect(screen.getByLabelText('Amount for this lead')).toHaveValue(750);
  expect(screen.getByText(/Concession of ₹250/)).toBeInTheDocument();
  const save = screen.getByRole('button', { name: 'Save' });
  expect(save).toBeDisabled();
  fireEvent.change(screen.getByLabelText(/Reason/), { target: { value: 'Sibling concession' } });
  fireEvent.click(save);
  await waitFor(() => expect(ep1.post).toHaveBeenCalledWith('/api/v2/crm2-lead-admin/lead/L1/fees/adjust', expect.objectContaining({ feeid: 'f2', amount: 750, reason: 'Sibling concession', academicyear: '2026-27', programcode: 'MBA', colid: 30 })));
});

test('fields are split into logical blocks per tab; unknown fields go to Other details', () => {
  const f = (field, extra) => ({ field, type: 'String', ...extra });
  const family = groupFields('Family & Address', [f('city'), f('fathername'), f('guardianmobile'), f('category'), f('hobby'), f('pincode')]);
  expect(family.map(g => [g.title, g.entries.map(e => e.field)])).toEqual([
    ['Parents', ['fathername']], ['Guardian', ['guardianmobile']], ['Address', ['city', 'pincode']], ['Category & income', ['category']], ['Other details', ['hobby']]]);
  const edu = groupFields('Education & Work', [f('12thmarks'), f('10thboard'), f('degree')]);
  expect(edu.map(g => g.title)).toEqual(['Class 12', 'Class 10', 'Higher education & work']);
  const identity = groupFields('Identity', [f('gender')]);
  expect(identity[0].entries.map(e => e.special || e.field)).toEqual(['@name', '@email', '@phone', 'gender']);
});

test('the editor shows each tab as titled blocks with how many fields are filled', async () => {
  open();
  fireEvent.click(await screen.findByRole('button', { name: /Family & Address/ }));
  const block = await screen.findByRole('group', { name: 'Address' });
  expect(within(block).getByText('1/1')).toBeInTheDocument(); // city is filled
  fireEvent.click(screen.getByRole('button', { name: /^Identity/ }));
  const basics = await screen.findByRole('group', { name: 'Basic details' });
  expect(within(basics).getByLabelText(/Full name/)).toHaveValue('Asha Rao');
  expect(within(basics).getByText('3/3')).toBeInTheDocument();
});
