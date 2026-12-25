import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import ep1 from '../api/ep1';
import Page from './FeesDashboardAdmin';
import { feeErrors, uploadRows } from './CreditLedger';

jest.mock('../api/ep1', () => ({ get: jest.fn(), post: jest.fn() }));
let mockShell = 0;
jest.mock('./MenuPageShell', () => ({ children }) => { mockShell++; return <div>{children}</div>; });
jest.mock('./global1', () => ({ colid: 30, token: 't', user: 'cashier@x', name: 'Cashier' }));
jest.mock('./FeeReceiptPopup', () => ({ __esModule: true, default: ({ id }) => (id ? <div>Receipt {id}</div> : null) }));
jest.mock('qrcode', () => ({ __esModule: true, default: { toDataURL: async () => 'data:image/png;base64,x' } }));
const API = '/api/v2/fee-structure-dashboard';
const options = { years: ['2026-27'], programs: [{ _id: 'p1', year: '2026-27', program: 'BBA Honours', programcode: 'BBA' }], feecategories: ['General'], feeitems: ['Advance fee'], quotas: [], categories: [], semesters: [{ academicyear: '2026-27', programid: 'p1', semester: '1' }], semesterOptions: ['1', '2'] };
const credit = { count: 4, amount: 9000, used: 2000, available: 6000, availablecount: 2, partly: 1, utilized: 1, onhold: 1000, onholdcount: 1, today: { count: 1, amount: 500 } };
const summary = { structures: 1, active: 1, programs: 1, programsemesters: 1, dates: {}, collection: { receipts: 3, amount: 45000 }, credit };
const asha = { _id: 's1', name: 'Asha Rao', regno: 'R001', academicyear: '2026-27', programcode: 'BBA', program: 'BBA Honours', semester: '1', category: 'General' };
const row = { _id: 'c1', creditno: 'CR-1', student: 'Asha Rao', regno: 'R001', programcode: 'BBA', academicyear: '2026-27', feeitem: 'Advance fee', feecategory: 'General', paymode: 'Cheque', chequenumber: '55', source: 'Counter', amount: 1000, used: 0, balance: 1000, free: 1000, held: 0, status: 'On hold', holdreason: 'Cheque not cleared', datepaid: '2026-12-20', uses: [], createdAt: '2026-12-20T05:00:00Z' };
const prepared = { created: 0, existing: 1, fine: {}, scope: { academicyear: '2026-27', programcode: 'BBA', semester: '1' }, student: {}, totals: { amount: 800, paid: 0, balance: 800 }, rows: [{ _id: 'l1', feeitem: 'Tuition fee', amount: 800, paid: 0, balance: 800 }] };
let available;
beforeEach(() => {
  available = 500; mockShell = 0; jest.clearAllMocks();
  ep1.get.mockImplementation(async url => {
    if (url.endsWith('/options')) return { data: options };
    if (url.endsWith('/credit/summary')) return { data: { data: credit, institution: {} } };
    if (url.endsWith('/summary')) return { data: summary };
    if (url.endsWith('/structures') || url.endsWith('/programwise')) return { data: { data: [] } };
    if (url.endsWith('/user-data/meta')) return { data: { filterFields: [{ field: 'name', label: 'Name' }] } };
    if (url.endsWith('/credit/student/s1')) return { data: { data: { available, rows: available ? [{ ...row, status: 'Available', free: available }] : [] } } };
    if (url.endsWith('/credit/values')) return { data: { values: [] } };
    if (url.endsWith('/credit/c1')) return { data: { data: row } };
    return { data: {} };
  });
  ep1.post.mockImplementation(async url => {
    if (url.endsWith('/user-data/search')) return { data: [asha] };
    if (url.endsWith('/collect/prepare')) return { data: prepared };
    if (url.endsWith('/credit/collect')) return { data: { data: { status: 'Available', amount: 750, transactionid: 'CRX-1' } } };
    if (url.endsWith('/credit/report')) return { data: { limit: 5000, totals: { count: 1, students: 1, amount: 1000, used: 0, available: 0, onhold: 1000 }, items: [{ key: 'a', label: 'Advance fee', count: 1, amount: 1000 }], sources: [], rows: [row] } };
    if (url.endsWith('/credit/c1/confirm')) return { data: { data: { ...row, status: 'Available' } } };
    if (url.endsWith('/credit/pay')) return { data: { data: { creditused: 500, cheque: 0, money: { transactionid: 'CFC-1', amount: 300 }, credit: { transactionid: 'CFC-1-CR', amount: 500 } } } };
    return { data: {} };
  });
});
const at = q => render(<MemoryRouter initialEntries={[`/fees-dashboard-admin${q}`]}><Page /></MemoryRouter>);
const pick = async () => { fireEvent.click(await screen.findByRole('button', { name: 'Search students' })); fireEvent.click(await screen.findByRole('button', { name: 'Pick Asha Rao' })); };
const sent = end => ep1.post.mock.calls.filter(c => c[0] === API + end).map(c => c[1]);

test('the first screen has the three new cards, and Credit ledger opens its own cards', async () => {
  at('');
  for (const n of ['Credit ledger', 'Refund and cancellation', 'PDC', 'Fees receipt settings']) expect(await screen.findByRole('button', { name: n })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Counter fee with credit' })).toBeNull(); // It is inside Counter fee.
  fireEvent.click(screen.getByRole('button', { name: 'Credit ledger' }));
  for (const n of ['Collect ad hoc fee', 'Credit report', 'Waiting for confirmation', 'Upload from Excel']) expect(await screen.findByRole('button', { name: n })).toBeInTheDocument();
});
test('ad hoc fee: errors on the fields first, then it is saved once with the student details', async () => {
  at('?view=credit-collect'); await pick();
  const save = await screen.findByRole('button', { name: /generate receipt/ }); fireEvent.click(save);
  expect(await screen.findByText('Choose or type the fee item')).toBeInTheDocument(); expect(sent('/credit/collect')).toHaveLength(0);
  const shells = mockShell;
  fireEvent.change(screen.getByLabelText('Fee item'), { target: { value: 'Advance fee' } }); fireEvent.change(screen.getByLabelText('Amount'), { target: { value: '750' } });
  expect(mockShell).toBe(shells);
  fireEvent.click(screen.getByRole('button', { name: 'UPI' })); fireEvent.click(screen.getByRole('button', { name: /generate receipt/ }));
  expect(await screen.findByText('Enter the UPI reference')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Cash' })); fireEvent.click(screen.getByRole('button', { name: /generate receipt/ }));
  expect(await screen.findByText('Receipt CRX-1')).toBeInTheDocument();
  expect(sent('/credit/collect')).toEqual([expect.objectContaining({ studentid: 's1', academicyear: '2026-27', programcode: 'BBA', feecategory: 'General', feeitem: 'Advance fee', amount: 750, paymode: 'Cash', requestid: expect.stringMatching(/^[\w-]{16,64}$/) })]);
});
test('counter fee with credit collects only the rest and makes two receipts', async () => {
  at('?view=ledger-credit'); await pick(); fireEvent.click(await screen.findByRole('button', { name: 'Load fees' }));
  expect(await screen.findByLabelText('Credit to use')).toHaveValue(500); expect(screen.getByText('To collect after credit')).toBeInTheDocument(); expect(screen.getAllByText('₹300').length).toBeGreaterThan(0);
  fireEvent.change(screen.getByLabelText('Credit to use'), { target: { value: '900' } }); expect(screen.getByText('Only ₹500 is available')).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Credit to use'), { target: { value: '500' } });
  fireEvent.click(screen.getByRole('button', { name: 'NEFT' })); fireEvent.change(screen.getByLabelText(/UTR/), { target: { value: 'U1' } });
  fireEvent.click(screen.getByRole('button', { name: /Collect ₹300/ }));
  expect(await screen.findByText('Receipt CFC-1')).toBeInTheDocument(); expect(screen.getByRole('button', { name: /Credit receipt/ })).toBeInTheDocument();
  expect(sent('/credit/pay')).toEqual([expect.objectContaining({ studentid: 's1', items: [{ id: 'l1', amount: 800 }], credit: 500, paymode: 'NEFT', reference: 'U1' })]);
});
test('credit that covers everything needs no payment mode', async () => {
  available = 2000; at('?view=ledger-credit'); await pick(); fireEvent.click(await screen.findByRole('button', { name: 'Load fees' }));
  fireEvent.click(await screen.findByRole('button', { name: /Use ₹800 credit/ })); await waitFor(() => expect(sent('/credit/pay')).toHaveLength(1)); expect(sent('/credit/pay')[0].credit).toBe(800);
});
test('the original counter fee screen never asks for credit', async () => {
  at('?view=ledger'); await pick(); fireEvent.click(await screen.findByRole('button', { name: 'Load fees' })); await screen.findByText('Receiving now');
  expect(ep1.get.mock.calls.some(c => c[0].includes('/credit/student'))).toBe(false); expect(screen.queryByLabelText('Credit to use')).toBeNull();
});
test('report: opens with a status, adds a filter, and a cheque is confirmed in the popup', async () => {
  at('?view=credit-report&id=On hold'); fireEvent.click(await screen.findByRole('button', { name: 'Open credit CR-1' })); expect(sent('/credit/report')[0].status).toBe('On hold');
  fireEvent.click(await screen.findByRole('button', { name: 'Cheque cleared' })); fireEvent.click(screen.getByRole('button', { name: 'Yes, received' })); await waitFor(() => expect(sent('/credit/c1/confirm')).toHaveLength(1));
  await waitFor(() => expect(sent('/credit/report')).toHaveLength(2));
});
test('field checks and Excel dates', () => {
  const ok = { academicyear: '2026-27', programcode: 'B', feecategory: 'G', feeitem: 'A', amount: '10.5', datepaid: '2026-01-01' }; expect(feeErrors(ok)).toEqual({});
  expect(Object.keys(feeErrors({ ...ok, amount: '0.5', datepaid: '2999-01-01', feeitem: ' ' })).sort()).toEqual(['amount', 'datepaid', 'feeitem']); expect(feeErrors({ ...ok, amount: '1.005' }).amount).toMatch(/2 decimals/);
  expect(uploadRows([{ datepaid: '46358' }, { datepaid: '05/12/2026' }]).map(r => r.datepaid)).toEqual(['2026-12-02', '2026-12-05']);
});
