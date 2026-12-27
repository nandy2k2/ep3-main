import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import ep1 from '../api/ep1';
import Page from './StudentPayFeesCreditPage';
import { studentMenuFlatItems } from './studentMenuData';

jest.mock('../api/ep1', () => jest.fn());
let mockShell = 0;
jest.mock('./MenuPageShell', () => ({ children }) => { mockShell++; return <div>{children}</div>; });
jest.mock('./global1', () => ({ colid: 30, token: 't' }));
jest.mock('./FeeReceiptPopup', () => ({ __esModule: true, default: ({ data }) => (data ? <div>Receipt open</div> : null) }));
const fee = (id, feeitem, balance) => ({ _id: id, feeitem, balance, amount: balance, paid: 0, duedate: '2026-12-01', academicyear: '2026-27', semester: '1' });
const home = { today: '2026-12-26', student: { name: 'Asha', regno: 'R1' }, due: [fee('l1', 'Tuition', 900), fee('l2', 'Lab', 100)], later: [], undated: [], open: [], receipts: [], message: '', upcoming: null, credit: 300, credits: [{ creditno: 'C1', feeitem: 'Merit', source: 'Scholarship', amount: 300, free: 300, balance: 300 }], gateways: [{ key: 'easebuzz', name: 'Easebuzz' }, { key: 'cashfree', name: 'Cashfree' }] };
let checkout, reply;
beforeEach(() => { jest.clearAllMocks(); checkout = jest.fn(); window.Cashfree = () => ({ checkout }); reply = { paid: false, token: 'T', sessionid: 'S', mode: 'sandbox' }; ep1.mockImplementation(async c => ({ data: c.url.endsWith('/home') ? home : c.url.endsWith('/pay') ? reply : c.url.endsWith('/check') ? { data: { status: 'Posted', amount: 700, credit: 300, transactionid: 'X1' } } : {} })); });
const open = (page, q = '') => render(<MemoryRouter initialEntries={[`/p${q}`]}><Page page={page} /></MemoryRouter>), paid = () => ep1.mock.calls.map(c => c[0]).filter(c => c.url.endsWith('/pay')).map(c => c.data);

test('credit is taken off first, never more than there is, and only the rest goes to Cashfree', async () => {
  open('cashfree'); expect(await screen.findByRole('button', { name: 'Pay ₹700' })).toBeEnabled(); expect(screen.queryByText('Easebuzz')).toBeNull();
  const box = screen.getByLabelText('Credit to use'), before = mockShell; fireEvent.change(box, { target: { value: '400' } }); expect(screen.getAllByText('At most ₹300').length).toBeGreaterThan(0); expect(screen.getByRole('button', { name: /^Pay ₹/ })).toBeDisabled(); fireEvent.change(box, { target: { value: '200' } }); expect(mockShell - before).toBeLessThan(4);
  fireEvent.click(screen.getByRole('button', { name: 'Pay ₹800' })); await screen.findByText('Use your credit?'); fireEvent.click(screen.getAllByRole('button', { name: 'Pay ₹800' }).pop());
  await waitFor(() => expect(checkout).toHaveBeenCalled()); expect(paid()).toEqual([expect.objectContaining({ page: 'cashfree', ids: ['l1', 'l2'], total: 1000, credit: 200, gateway: 'cashfree' })]);
});
test('full credit needs no gateway, and the receipt opens', async () => {
  reply = { paid: true, credit: 100, transactionid: 'X2' }; open('online'); fireEvent.click(await screen.findByLabelText('Pay Tuition')); expect(screen.queryByLabelText('Easebuzz')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Pay with credit' })); fireEvent.click(await screen.findByRole('button', { name: 'Use credit' })); expect(await screen.findByText('Receipt open')).toBeInTheDocument(); expect(paid()[0]).toMatchObject({ ids: ['l2'], total: 100, credit: 100 });
});
test('coming back from the payment checks it', async () => { open('online', '?payment=abc'); expect(await screen.findByText(/Payment of ₹700 received and ₹300 credit used/)).toBeInTheDocument(); expect(screen.getByLabelText('Easebuzz')).toBeChecked(); });
test('both pages are in the student menu', () => { const all = JSON.stringify(studentMenuFlatItems); expect(all).toContain('/student-pay-fees-credit'); expect(all).toContain('/student-pay-fees-cashfree-credit'); });
