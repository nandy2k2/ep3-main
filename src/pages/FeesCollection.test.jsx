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
jest.mock('./CounterFee4ReceiptView', () => ({ receipt }) => <div>Receipt {receipt.transactionid}</div>);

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
    if (url.endsWith('/counterfee2/receipt')) return { data: { data: { transactionid: 'CF2-30-X' } } };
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
  expect(fineFor(d, '2026-08-20').amount).toBe(1000);
  expect(fineFor(d, '2026-06-01').text).toMatch(/Before the window/);
  const capped = fineFor(d, '2026-10-10');
  expect(capped.amount).toBe(3050); expect(capped.capped).toBe(true); expect(capped.text).toMatch(/capped at/);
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
