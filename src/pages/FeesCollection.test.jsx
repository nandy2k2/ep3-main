import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import ep1 from '../api/ep1';
import Page from './FeesDashboardAdmin';
import { fineFor } from './FeesDateSetup';
import { paymentDetailsText, referenceFor } from './FeesFromLedger';

let mockShell = 0;
jest.mock('../api/ep1', () => ({ get: jest.fn(), post: jest.fn() }));
jest.mock('./MenuPageShell', () => ({ children }) => { mockShell++; return <div>{children}</div>; });
jest.mock('./global1', () => ({ colid: 30, token: 't', user: 'cashier@x', name: 'Cashier' }));
jest.mock('./FeeReceiptPopup', () => ({ __esModule: true, default: ({ id }) => (id ? <div>Receipt {id}</div> : null) }));
jest.mock('qrcode', () => ({ __esModule: true, default: { toDataURL: async () => 'data:image/png;base64,x' } }));

const options = { years: ['2026-27'], programs: [{ _id: 'p1', year: '2026-27', program: 'Bachelor of Business Administration', programcode: 'BBA' }],
  feecategories: [], feeitems: [], quotas: ['Management'], categories: ['General', 'SC', 'ST', 'OBC'],
  semesters: [{ academicyear: '2026-27', programid: 'p1', semester: '1' }, { academicyear: '2026-27', programid: 'p1', semester: '2' }], semesterOptions: ['1', '2'] };
const summary = { structures: 2, active: 2, programs: 1, programsemesters: 2, unassignedprograms: 0, dates: { total: 1, open: 0, fine: 1, withfines: 1, missing: 1 }, collection: { receipts: 3, amount: 45000 } };
const setupRow = { _id: 'd1', academicyear: '2026-27', program: 'Bachelor of Business Administration', programcode: 'BBA', semester: '1', startdate: '2026-07-01', enddate: '2026-07-31', fines: [{ from: '2026-08-01', to: '2026-08-15', amount: 500, type: 'Flat' }], status: 'Fine applies' };
const asha = { _id: 's1', name: 'Asha Rao', regno: 'R001', email: 'asha@x', academicyear: '2026-27', programcode: 'BBA', semester: '1', category: 'SC', quota: 'Management' };
const prepared = { created: 2, existing: 0, nofees: false, fine: { amount: 1000, status: 'fine', message: 'Paid 20 day(s) after 2026-07-31.' },
  scope: { academicyear: '2026-27', programcode: 'BBA', semester: '1', program: 'Bachelor of Business Administration' }, student: { category: 'SC', quota: 'Management' },
  totals: { amount: 15500, paid: 0, balance: 15500 },
  rows: [{ _id: 'l1', feeitem: 'Tuition fee', feegroup: 'Tuition', amount: 12000, paid: 0, balance: 12000, duedate: '2026-07-31T00:00:00.000Z' },
    { _id: 'l2', feeitem: 'Exam fee', feegroup: 'Exam', amount: 2500, paid: 0, balance: 2500, duedate: '2026-07-31T00:00:00.000Z' },
    { _id: 'l3', feeitem: 'Late payment fine', feegroup: 'Late fee', amount: 1000, paid: 0, balance: 1000, isfine: true }] };

const qr = { _id: 'q1', student: 'Asha Rao', regno: 'R001', amount: 6000, gateway: 'Cashfree', status: 'Waiting', url: 'https://x/counter-fee-pay?token=t', items: [{ ledgerid: 'l1', feeitem: 'Tuition fee', amount: 6000 }], expiresAt: '2099-01-01T00:00:00Z', createdAt: '2026-12-23T00:00:00Z' };
beforeAll(() => { window.confirm = () => true; });
beforeEach(() => {
  mockShell = 0; jest.clearAllMocks();
  ep1.get.mockImplementation(async url => {
    if (url.endsWith('/options')) return { data: options };
    if (url.endsWith('/summary')) return { data: summary };
    if (url.endsWith('/structures')) return { data: { data: [] } };
    if (url.endsWith('/programwise')) return { data: { data: [] } };
    if (url.endsWith('/dates')) return { data: { data: [setupRow] } };
    if (url.endsWith('/user-data/meta')) return { data: { filterFields: [{ field: 'name', label: 'Name' }] } };
    if (url.endsWith('/qr/gateways')) return { data: { gateways: [{ key: 'cashfree', name: 'Cashfree', test: true }, { key: 'icici', name: 'ICICI', test: false }] } };
    if (url.endsWith('/qr/list')) return { data: { rows: [{ ...qr, status: 'Review', problem: 'Less balance' }] } };
    return { data: {} };
  });
  ep1.post.mockImplementation(async url => {
    if (url.endsWith('/user-data/search')) return { data: [asha] };
    if (url.endsWith('/collect/prepare')) return { data: prepared };
    if (url.endsWith('/counterfee2/pay')) return { data: { success: true, transactionid: 'CF2-30-X' } };
    if (url.endsWith('/dates/save')) return { data: { saved: 2, replaced: 1 } };
    return { data: {} };
  });
});
const renderAt = path => render(<MemoryRouter initialEntries={[path]}><Page /></MemoryRouter>);

test('fine preview follows the server rule', () => {
  const d = { startdate: '2026-07-01', enddate: '2026-07-31', fines: [{ from: '2026-08-01', to: '2026-08-15', amount: 500, type: 'Flat' }, { from: '2026-08-16', to: '2026-09-30', amount: 50, type: 'Per day' }] };
  expect(fineFor(d, '2026-07-31').amount).toBe(0);
  expect(fineFor(d, '2026-08-10').amount).toBe(500);
  expect(fineFor(d, '2026-08-20').amount).toBe(750);
  expect(fineFor(d, '2026-08-20').parts.map(p => [p.from, p.to, p.days, p.amount])).toEqual([['2026-08-01', '2026-08-15', 15, 500], ['2026-08-16', '2026-08-20', 5, 250]]);
  expect(fineFor(d, '2026-06-01').text).toMatch(/Before the window/);
  const after = fineFor(d, '2026-10-10');
  expect(after.amount).toBe(3300); expect(after.text).toMatch(/71 day\(s\) late/);
});

test('payment details match Counter Fee 4a', () => {
  expect(referenceFor('UPI', { upiReference: 'U1' })).toBe('U1');
  expect(referenceFor('NEFT', { utrReference: 'N1' })).toBe('N1');
  expect(paymentDetailsText('Cheque', { bankName: 'SBI', chequeNumber: '9', chequeDate: '2026-08-01' })).toBe('Bank name: SBI; Cheque date: 2026-08-01');
});

test('first screen has Fees setup, Fees date setup and Fee collection; collection drills to Fees from ledger', async () => {
  renderAt('/fees-dashboard-admin');
  expect(await screen.findByRole('button', { name: 'Fees setup' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Fees date setup' })).toHaveTextContent('assigned but no dates');
  fireEvent.click(screen.getByRole('button', { name: 'Fee collection' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Counter fee' }));
  expect(await screen.findByRole('button', { name: 'Fees from ledger' })).toBeInTheDocument();
});

test('fees date setup: cards with status, new setup for programs x semesters with fine ranges and a live fine preview', async () => {
  renderAt('/fees-dashboard-admin?view=dates');
  expect(await screen.findByRole('button', { name: 'Open BBA semester 1' })).toHaveTextContent('Fine applies');
  fireEvent.click(screen.getByRole('button', { name: 'New fees date setup' }));
  const dialog = await screen.findByRole('dialog');
  fireEvent.mouseDown(within(dialog).getByLabelText('Date setup programs'));
  fireEvent.click(await screen.findByRole('option', { name: /Bachelor of Business Administration/ }));
  fireEvent.click(within(dialog).getByRole('button', { name: 'Semester 1' }));
  fireEvent.click(within(dialog).getByRole('button', { name: 'Semester 2' }));
  fireEvent.change(within(dialog).getByLabelText('Payment starts'), { target: { value: '2026-07-01' } });
  fireEvent.change(within(dialog).getByLabelText('Last date to pay'), { target: { value: '2026-07-31' } });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Add fine range' }));
  expect(within(dialog).getByLabelText('Fine 1 from')).toHaveValue('2026-08-01');
  fireEvent.change(within(dialog).getByLabelText('Fine 1 amount'), { target: { value: '50' } });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Per day' }));
  fireEvent.change(within(dialog).getByLabelText('Try a payment date'), { target: { value: '2026-08-05' } });
  expect(within(dialog).getByText(/Fine ₹250/)).toBeInTheDocument();
  expect(within(dialog).getByText(/already have a date setup/)).toBeInTheDocument();
  fireEvent.click(within(dialog).getByRole('button', { name: 'Save for 2 program-semesters' }));
  await waitFor(() => expect(ep1.post).toHaveBeenCalledWith('/api/v2/fee-structure-dashboard/dates/save', { colid: 30, startdate: '2026-07-01', enddate: '2026-07-31',
    fines: [{ from: '2026-08-01', to: '2026-08-15', amount: 50, type: 'Per day' }], academicyear: '2026-27', programids: ['p1'], semesters: ['1', '2'] }, expect.anything()));
});

test('apply due date to existing students: preview, leave out an item and a student, confirm, apply', async () => {
  const entry = (n, student, feeitem, duedate) => ({ _id: `e${n}`, key: `r:${student}`, student, regno: student, feegroup: 'Tuition', feeitem, item: feeitem.toLowerCase(), balance: 1000, duedate });
  const base = ep1.get.getMockImplementation(), basePost = ep1.post.getMockImplementation();
  ep1.get.mockImplementation(async (url, c) => (url.endsWith('/dates/apply') ? { data: { duedate: '2026-07-31', today: '2026-07-10', rows: [entry(1, 'Asha', 'Tuition fee', '2026-07-01'), entry(2, 'Asha', 'Exam fee', ''), entry(3, 'Ravi', 'Tuition fee', '2026-09-01'), entry(4, 'Mina', 'Tuition fee', '2026-07-31')] } } : base(url, c)));
  ep1.post.mockImplementation(async (url, b) => (url.endsWith('/dates/apply') ? { data: { updated: 1, students: 1, duedate: '2026-07-31' } } : url.endsWith('/dates/save') ? { data: { saved: 1, data: [{ ...setupRow, enddate: '2026-07-30' }] } } : basePost(url, b)));
  renderAt('/fees-dashboard-admin?view=dates');
  fireEvent.click(await screen.findByRole('button', { name: 'Open BBA semester 1' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Apply to existing students' }));
  expect(await screen.findByText('3 entries of 2 students will change')).toBeInTheDocument();
  expect(ep1.post).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Show Overdue now' })).toHaveTextContent('1');
  fireEvent.click(screen.getByRole('button', { name: 'Show Already on this date' }));
  expect(screen.queryByLabelText('Select Ravi')).not.toBeInTheDocument(); expect(screen.getByLabelText('Select Mina')).toBeChecked();
  fireEvent.click(screen.getByRole('button', { name: 'Show Unpaid entries' }));
  fireEvent.click(screen.getByRole('button', { name: 'Entries of Asha' })); expect(screen.getByText(/No date → /)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Exam fee · 1' })); fireEvent.click(screen.getByLabelText('Select Ravi'));
  expect(screen.getByText('1 entry of 1 student will change')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Apply due date' })); expect(screen.getByText(/The old due dates are not kept/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Yes, change due dates' }));
  await waitFor(() => expect(ep1.post).toHaveBeenCalledWith('/api/v2/fee-structure-dashboard/dates/apply', { colid: 30, id: 'd1', duedate: '2026-07-31', skipstudents: ['r:Ravi'], skipitems: ['exam fee'] }, expect.anything()));
  expect(await screen.findByText(/given to 1 ledger entry of 1 student/)).toBeInTheDocument();
  // A changed date is saved before it is applied.
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  fireEvent.click(screen.getByRole('button', { name: 'Open BBA semester 1' })); fireEvent.change(await screen.findByLabelText('Last date to pay'), { target: { value: '2026-07-30' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save and apply to existing students' }));
  await waitFor(() => expect(ep1.post).toHaveBeenCalledWith(expect.stringMatching(/dates\/save$/), expect.objectContaining({ id: 'd1', enddate: '2026-07-30' }), expect.anything()));
  expect(await screen.findByText('Apply due date to existing students')).toBeInTheDocument();
});

test('fees from ledger: find student, load fees (ledger created + fine), collect by UPI and show the receipt', async () => {
  renderAt('/fees-dashboard-admin?view=ledger');
  fireEvent.click(await screen.findByRole('button', { name: 'Search students' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Pick Asha Rao' }));
  expect(screen.getByLabelText('Collection semester')).toHaveValue('Semester 1');
  fireEvent.click(screen.getByRole('button', { name: 'Load fees' }));
  expect(await screen.findByText(/Ledger created: 2 fee items added/)).toBeInTheDocument();
  expect(screen.getByText('Late fine ₹1,000')).toBeInTheDocument();
  expect(ep1.post).toHaveBeenCalledWith('/api/v2/fee-structure-dashboard/collect/prepare', expect.objectContaining({ studentid: 's1', academicyear: '2026-27', programcode: 'BBA', semester: '1' }), expect.anything());
  fireEvent.click(screen.getByRole('checkbox', { name: 'Select Exam fee' }));
  fireEvent.change(screen.getByLabelText('Receiving for Tuition fee'), { target: { value: '5000' } });
  fireEvent.click(screen.getByRole('button', { name: 'UPI' }));
  fireEvent.change(screen.getByLabelText('UPI transaction reference'), { target: { value: 'UPI123' } });
  fireEvent.click(screen.getByRole('button', { name: 'Collect ₹6,000 & generate receipt' }));
  await waitFor(() => expect(ep1.post).toHaveBeenCalledWith('/api/v2/counterfee2/pay', expect.objectContaining({ colid: 30, paymode: 'UPI', referenceNumber: 'UPI123', feecounter: 'cashier@x',
    items: [{ id: 'l1', amountreceived: 5000 }, { id: 'l3', amountreceived: 1000 }] })));
  expect(await screen.findByText('Receipt CF2-30-X')).toBeInTheDocument();
});

test('typing remarks in Fees from ledger does not re-render the page shell or call the server', async () => {
  renderAt('/fees-dashboard-admin?view=ledger');
  fireEvent.click(await screen.findByRole('button', { name: 'Search students' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Pick Asha Rao' }));
  fireEvent.click(screen.getByRole('button', { name: 'Load fees' }));
  await screen.findByText(/Ledger created/);
  await new Promise(r => setTimeout(r, 50));
  const shell = mockShell, calls = ep1.get.mock.calls.length + ep1.post.mock.calls.length;
  for (const v of ['P', 'Pa', 'Paid at counter']) fireEvent.change(screen.getByLabelText('Remarks'), { target: { value: v } });
  expect(screen.getByLabelText('Remarks')).toHaveValue('Paid at counter');
  expect(mockShell).toBe(shell);
  expect(ep1.get.mock.calls.length + ep1.post.mock.calls.length).toBe(calls);
});

const loadFees = async () => {
  renderAt('/fees-dashboard-admin?view=ledger');
  fireEvent.click(await screen.findByRole('button', { name: 'Search students' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Pick Asha Rao' }));
  fireEvent.click(screen.getByRole('button', { name: 'Load fees' }));
  await screen.findByText(/Ledger created/);
};
test('QR code: created from the selected amounts, checked, then the receipt opens by itself', async () => {
  const base = ep1.post.getMockImplementation();
  ep1.post.mockImplementation(async (url, b) => (url.endsWith('/qr/create') ? { data: { data: qr } } : url.endsWith('/qr/q1/check') ? { data: { data: { ...qr, status: 'Posted', transactionid: 'CFQR-30-Z' } } } : base(url, b)));
  await loadFees();
  fireEvent.click(screen.getByRole('checkbox', { name: 'Select Exam fee' }));
  fireEvent.change(screen.getByLabelText('Receiving for Tuition fee'), { target: { value: '5000' } });
  fireEvent.change(screen.getByLabelText('Remarks'), { target: { value: 'Term 1' } });
  fireEvent.click(screen.getByRole('button', { name: 'QR code' }));
  expect(await screen.findByText(/no real money is received/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: '1 hour' }));
  fireEvent.click(screen.getByRole('button', { name: 'Create QR code for ₹6,000' }));
  expect(await screen.findByAltText('QR code to pay ₹6,000')).toBeInTheDocument();
  expect(ep1.post).toHaveBeenCalledWith('/api/v2/fee-structure-dashboard/qr/create', { colid: 30, studentid: 's1', items: [{ id: 'l1', amount: 5000 }, { id: 'l3', amount: 1000 }], gateway: 'cashfree', minutes: 60, remarks: 'Term 1', origin: window.location.origin }, expect.anything());
  expect(ep1.post.mock.calls.some(c => c[0].endsWith('/counterfee2/pay'))).toBe(false);
  fireEvent.click(screen.getByRole('button', { name: 'Check now' }));
  expect(await screen.findByText('Receipt CFQR-30-Z')).toBeInTheDocument();
  await waitFor(() => expect(ep1.post.mock.calls.filter(c => c[0].endsWith('/collect/prepare'))).toHaveLength(2));
});
test('an unpaid QR for the same fee is reopened; QR payments lists the ones that need checking', async () => {
  const base = ep1.post.getMockImplementation();
  ep1.post.mockImplementation(async (url, b) => { if (url.endsWith('/qr/create')) throw Object.assign(new Error('x'), { response: { data: { message: 'already waiting', existing: qr } } }); return base(url, b); });
  await loadFees();
  fireEvent.click(screen.getByRole('button', { name: 'QR code' }));
  fireEvent.click(await screen.findByRole('button', { name: /Create QR code for/ }));
  expect(await screen.findByText('Scan to pay')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Keep waiting in background' }));
  await waitFor(() => expect(screen.queryByText('Scan to pay')).not.toBeInTheDocument());
  fireEvent.click(screen.getByRole('button', { name: 'QR payments' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Open QR payment of Asha Rao' }));
  expect(await screen.findByRole('button', { name: 'Try to make the receipt again' })).toBeInTheDocument();
});
