import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import ep1 from '../api/ep1';
import ApplicantFeePay from './ApplicantFeePay';
jest.mock('../api/ep1', () => ({ get: jest.fn(), post: jest.fn() }));
const three = [{ key: 'cashfree', name: 'Cashfree' }, { key: 'easebuzz', name: 'Easebuzz' }, { key: 'icici', name: 'ICICI', test: true }];
let options, start;
beforeEach(() => { start = { settled: true }; options = { fees: [{ kind: 'Application', amount: 500, status: 'Pending' }, { kind: 'Provisional', amount: 5000, status: 'Paid', ref: 'EBZ_1' }], gateways: three }; ep1.post.mockReset().mockImplementation(async url => ({ data: url.endsWith('/options') ? options : start })); });
const starts = () => ep1.post.mock.calls.filter(c => c[0].endsWith('/start'));
test('shows all three gateways, sends the chosen one and never an amount', async () => {
  const onFees = jest.fn(); render(<ApplicantFeePay colid={7} applicationid="a1" onFees={onFees} />);
  expect(await screen.findAllByRole('radio')).toHaveLength(3); expect(onFees).toHaveBeenCalledWith(options.fees); expect(screen.getByText(/ref EBZ_1/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('radio', { name: 'ICICI' })); expect(screen.getByRole('radio', { name: 'ICICI' })).toHaveAttribute('aria-checked', 'true');
  fireEvent.click(screen.getByRole('button', { name: 'Pay ₹500' })); await waitFor(() => expect(starts()).toHaveLength(1));
  expect(starts()[0][1]).toEqual({ colid: 7, applicationid: 'a1', kind: 'Application', gateway: 'icici', returnurl: window.location.href });
  expect(screen.queryByRole('button', { name: /Pay ₹5,000/ })).toBeNull();
});
test('Cashfree opens its checkout with the session from the server', async () => {
  const checkout = jest.fn(async () => ({})); window.Cashfree = jest.fn(() => ({ checkout })); start = { sessionid: 's1', mode: 'sandbox' };
  render(<ApplicantFeePay colid={7} applicationid="a1" />); fireEvent.click(await screen.findByRole('button', { name: 'Pay ₹500' }));
  await waitFor(() => expect(checkout).toHaveBeenCalledWith({ paymentSessionId: 's1', redirectTarget: '_self' })); expect(window.Cashfree).toHaveBeenCalledWith({ mode: 'sandbox' }); delete window.Cashfree;
});
test('no gateway, being checked and server errors are explained', async () => {
  options = { fees: [{ kind: 'Application', amount: 500, status: 'Pending' }, { kind: 'Provisional', amount: 5000, status: 'Checking' }], gateways: [] };
  const { unmount } = render(<ApplicantFeePay colid={7} applicationid="a1" />); expect(await screen.findByText(/not set up yet/)).toBeInTheDocument(); expect(screen.getByRole('button', { name: 'Pay ₹500' })).toBeDisabled(); expect(screen.getByText(/do not pay again/)).toBeInTheDocument(); unmount();
  ep1.post.mockRejectedValue({ response: { data: { message: 'This application was not found' } } }); render(<ApplicantFeePay colid={7} applicationid="a1" />); expect(await screen.findByText('This application was not found')).toBeInTheDocument();
});
