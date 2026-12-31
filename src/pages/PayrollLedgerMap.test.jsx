import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import ep1 from '../api/ep1';
import PayrollLedgerMap, { fits } from './PayrollLedgerMap';
import FeeAccountsNote from './FeeAccountsNote';
import templates from './onboardingTemplates.json';
jest.mock('../api/ep1', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
const acc = (code, nature, subtype = 'General') => ({ code, name: `${code} ledger`, nature, subtype, active: 'Yes' }), row = (type, item, x) => ({ key: `${type}|${item.toLowerCase()}`, type, item, group: '', amount: 0, usual: false, account: '', due: '', name: '', duename: '', broken: '', dueerror: '', mapped: false, ...x });
const data = { accounts: [acc('SAL', 'Expenditure'), acc('PFP', 'Liability'), acc('BANK', 'Asset', 'Bank')], institution: {}, rows: [row('Earning', 'Basic', { account: 'SAL', mapped: true, amount: 5000 }), row('Earning', 'HRA'), row('Deduction', 'PF'), row('Employer', 'Employer PF', { account: 'SAL' }), row('Net', 'Net salary payable')] };
beforeEach(() => { ep1.get.mockReset().mockResolvedValue({ data }); ep1.post.mockReset().mockResolvedValue({ data: { message: '2 salary items saved' } }); });
const choose = (label, name) => { fireEvent.mouseDown(screen.getByLabelText(label)); fireEvent.click(screen.getByRole('option', { name })); };
test('ledgers that fit, and the template', () => { expect(data.accounts.filter(a => fits('Earning', a)).map(a => a.code)).toEqual(['SAL', 'PFP']); expect(data.accounts.filter(a => fits('Net', a)).map(a => a.code)).toEqual(['PFP', 'BANK']); const t = templates.payledgermap; expect(t.samples.every(s => t.required.every(h => s[h]))).toBe(true); });
test('maps items and saves only the changes', async () => {
  const changed = jest.fn(); render(<PayrollLedgerMap changed={changed} revision={0} />); expect(await screen.findByText('4 salary items without a ledger')).toBeInTheDocument(); expect(screen.getByText('Payable missing')).toBeInTheDocument(); choose('Ledger of HRA', /SAL ledger/); choose('Payable ledger of Employer PF', /PFP ledger/); expect(screen.getByText('2 changes not saved')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Save mapping' })); await waitFor(() => expect(changed).toHaveBeenCalledWith('2 salary items saved')); expect(ep1.post.mock.calls[0][1].rows).toEqual([{ type: 'Earning', item: 'HRA', account: 'SAL', due: '' }, { type: 'Employer', item: 'Employer PF', account: 'SAL', due: 'PFP' }]);
});
test('one ledger for many, a new ledger, and the upload with its template', async () => {
  render(<PayrollLedgerMap changed={() => {}} revision={0} />); fireEvent.click(await screen.findByLabelText('Select HRA')); fireEvent.click(screen.getByLabelText('Select PF')); expect(screen.getByRole('button', { name: 'Use one ledger for all' })).toBeDisabled(); fireEvent.click(screen.getByLabelText('Select PF')); fireEvent.click(screen.getByRole('button', { name: 'Use one ledger for all' })); let box = await screen.findByRole('dialog'); fireEvent.click(within(box).getByRole('button', { name: 'Use this ledger' })); expect(within(box).getByText('Choose the ledger')).toBeInTheDocument(); fireEvent.click(within(box).getByRole('button', { name: 'Cancel' })); await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  fireEvent.click(screen.getByLabelText('New ledger for Ledger of PF')); box = await screen.findByRole('dialog'); fireEvent.change(within(box).getByLabelText('Ledger code *'), { target: { value: 'sal' } }); fireEvent.click(within(box).getByRole('button', { name: 'Add ledger' })); expect(within(box).getByText('This code is already used')).toBeInTheDocument(); expect(ep1.post).not.toHaveBeenCalled(); fireEvent.click(within(box).getByRole('button', { name: 'Cancel' })); await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  fireEvent.click(screen.getByRole('button', { name: 'Bulk upload' })); expect(await screen.findByRole('button', { name: 'Download template' })).toBeInTheDocument();
});
test('the note after an advanced fee payment', () => {
  const { rerender, container } = render(<FeeAccountsNote books={null} />); expect(container).toBeEmptyDOMElement(); rerender(<FeeAccountsNote books={{ busy: true }} />); expect(screen.getByText(/Adding the payment/)).toBeInTheDocument();
  rerender(<FeeAccountsNote books={{ vouchers: [{ voucherno: 'RV-1', vouchertype: 'Receipt', lines: [{ name: 'Bank', debit: 500, credit: 0 }, { name: 'Tuition', debit: 0, credit: 500 }] }], left: [{ feeitem: 'Lab', amount: 100, reason: 'No ledger for the fee head' }] }} />); expect(screen.getByText('Receipt voucher RV-1')).toBeInTheDocument(); expect(screen.getByText(/Lab, .*No ledger for the fee head/)).toBeInTheDocument();
});
