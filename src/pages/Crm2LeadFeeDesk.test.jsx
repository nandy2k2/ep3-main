import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import ep1 from '../api/ep1';
import LeadFeeDesk from './Crm2LeadFeeDesk';
jest.mock('../api/ep1', () => ({ get: jest.fn(), post: jest.fn() }));
jest.mock('./global1', () => ({ colid: 30, token: 't', user: 'boss@x' }));
const receipt = { receipt: { receiptno: 'LP-9', student: 'Asha', totalpaid: 500, paymode: 'UPI', items: [{ feeitem: 'Application fee', paidamount: 500 }] }, institution: {}, settings: {} };
const fee = (kind, status, more) => ({ kind, name: kind === 'Application' ? 'Application fee' : 'Provisional admission fee', amount: kind === 'Application' ? 500 : 5000, status, ref: '', cheque: null, link: null, ...more });
let programs, props;
beforeEach(() => {
  programs = [{ key: 'A1', program: 'BCA', programcode: 'BCA', academicyear: '2026-27', application: { id: 'A1', number: 'APP-1' }, fees: [fee('Application', 'Pending'), fee('Provisional', 'Pending', { link: { _id: 'Q', token: 'q', expiresAt: '2027-01-05' } })] }];
  props = { lead: { _id: 'L1', name: 'Asha' }, onLoaded: jest.fn(), onChanged: jest.fn(), onQr: jest.fn() };
  ep1.get.mockReset().mockImplementation(async () => ({ data: { programs, candidate: [{ _id: 'c' }], gateways: [{ key: 'cashfree', name: 'Cashfree' }, { key: 'icici', name: 'ICICI' }], methods: ['Cash', 'UPI', 'Cheque'] } }));
  ep1.post.mockReset().mockImplementation(async url => ({ data: url.endsWith('/record') ? { message: 'Application fee of ₹500 recorded', receipt } : url.endsWith('/link') ? { data: { _id: 'N', token: 'n' } } : url.endsWith('/receipt') ? { data: receipt } : { message: 'Cheque cleared' } }));
});
const card = name => screen.findByRole('group', { name });
test('checks the entries, records the fee at the set amount and gives the receipt', async () => {
  render(<LeadFeeDesk {...props} />); fireEvent.click(within(await card('Application fee')).getByRole('button', { name: 'Accept Application fee' })); expect(props.onLoaded).toHaveBeenCalledWith([{ _id: 'c' }]);
  const box = await screen.findByRole('dialog'); fireEvent.click(within(box).getByRole('radio', { name: 'Cheque' })); fireEvent.change(within(box).getByLabelText('Cheque number'), { target: { value: '12' } }); fireEvent.click(within(box).getByRole('button', { name: 'Save ₹500' }));
  expect(within(box).getByText('A cheque number has 6 to 9 digits')).toBeInTheDocument(); expect(within(box).getByText('Enter the bank name')).toBeInTheDocument(); expect(ep1.post).not.toHaveBeenCalled();
  fireEvent.click(within(box).getByRole('radio', { name: 'UPI' })); fireEvent.change(within(box).getByLabelText('UPI transaction number'), { target: { value: 'UTR1' } }); fireEvent.click(within(box).getByRole('button', { name: 'Save ₹500' }));
  expect(await screen.findByRole('button', { name: 'Download receipt' })).toBeInTheDocument(); expect(ep1.post).toHaveBeenCalledWith('/api/v2/crm2-lead-admin/lead/L1/program-fees/record', expect.objectContaining({ key: 'A1', kind: 'Application', amount: 500, method: 'UPI', reference: 'UTR1' })); expect(props.onChanged).toHaveBeenCalled();
});
test('creates a QR for a fee and reopens the one that is still valid', async () => {
  render(<LeadFeeDesk {...props} />); fireEvent.click(within(await card('Provisional admission fee')).getByRole('button', { name: /QR for/ })); expect(props.onQr).toHaveBeenCalledWith(expect.objectContaining({ token: 'q' }));
  fireEvent.click(within(await card('Application fee')).getByRole('button', { name: /QR for/ })); expect(await screen.findByText(/Cashfree, ICICI/)).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'Create QR and link' })); await waitFor(() => expect(props.onQr).toHaveBeenCalledWith({ _id: 'N', token: 'n' }));
});
test('a paid fee has its receipt later, a held cheque can be cleared, a missing fee says where to set it', async () => {
  programs[0].fees = [fee('Application', 'Paid', { ref: 'R1' }), fee('Provisional', 'Checking', { cheque: { _id: 'H', reference: '123456', bankname: 'Test Bank', amount: 5000 } })];
  const { unmount } = render(<LeadFeeDesk {...props} />); fireEvent.click(await screen.findByRole('button', { name: 'Application fee receipt' })); expect(await screen.findByRole('button', { name: 'Download receipt' })).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'Close' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull()); fireEvent.click(screen.getByRole('button', { name: 'Cheque cleared' })); fireEvent.click(await screen.findByRole('button', { name: 'Mark as paid' })); await waitFor(() => expect(ep1.post).toHaveBeenCalledWith('/api/v2/crm2-lead-admin/payments/H/cheque', expect.objectContaining({ cleared: true }))); unmount();
  programs[0].fees = [fee('Application', 'Not set')]; render(<LeadFeeDesk {...props} />); expect(await screen.findByText(/Fees setup for BCA/)).toBeInTheDocument();
});
