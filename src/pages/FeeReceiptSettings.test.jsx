import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import ep1 from '../api/ep1';
import Page, { columnErrors, example, numberErrors } from './FeeReceiptSettingsPage';
import CounterReceipt from './CounterFee2ReceiptView';
import CounterReceipt4 from './CounterFee4ReceiptView';
import { COLUMNS, columnsOf, totalAt } from './feeReceiptLayout';
import { receiptHtml } from './feeReceiptPrint';

let mockShell = 0;
jest.mock('../api/ep1', () => ({ get: jest.fn(), post: jest.fn() }));
jest.mock('./global1', () => ({ colid: 30, token: 't' }));
jest.mock('./MenuPageShell', () => ({ children }) => { mockShell++; return <div>{children}</div>; });
const data = { counter: [], ledger: [], terms: { on: false, title: 'Terms and conditions', text: '' }, number: { on: false, format: '', digits: 5, reset: 'fy' }, next: { fy: 1, year: 1, month: 1, never: 1 }, updatedAt: null };
const receipt = { transactionid: 'CF2-1', receiptno: 'RCPT/2026-27/00001', student: 'Asha', regno: 'R1', totalpaid: 1500, items: [{ feegroup: 'Tuition', feeitem: 'Tuition fee', amount: 2000, previousbalance: 1500, paidamount: 1500, newbalance: 0 }] };
const some = (show, labels = {}) => COLUMNS.counter.map(([key, label]) => ({ key, label: labels[key] || label, show: show.includes(key) }));
const settings = { counter: some(['feeitem', 'paidamount'], { paidamount: 'Received' }), ledger: [], terms: { title: 'Rules', text: 'No refund <b>' } };
beforeEach(() => { jest.clearAllMocks(); mockShell = 0; ep1.get.mockResolvedValue({ data }); ep1.post.mockImplementation(async (u, b) => ({ data: { data: { ...data, ...(b.value ? { [b.part]: b.value } : {}) } } })); });
const heads = html => [...new DOMParser().parseFromString(html, 'text/html').querySelectorAll('th')].map(x => x.textContent);

test('a receipt keeps its original columns until they are changed', () => {
  const old = receiptHtml({ receipt }, { group: true, address: true, semester: true }); expect(heads(old)).toEqual(['#', 'Fee group', 'Fee item', 'Amount (₹)', 'Balance before (₹)', 'Paid (₹)', 'Balance now (₹)']); expect(old).not.toContain('class="terms"');
  const now = receiptHtml({ receipt, settings }, { group: true, address: true, semester: true }); expect(heads(now)).toEqual(['Fee item', 'Received']); expect(now).toContain('RCPT/2026-27/00001'); expect(now).toContain('No refund &lt;b&gt;'); expect(now.indexOf('class="terms"')).toBeGreaterThan(now.indexOf('Authorised signatory'));
  expect(totalAt(columnsOf({ counter: some(['feeitem']) }, 'counter', []), 'paidamount')).toBeNull(); expect(receiptHtml({ receipt, settings: { counter: some(['feeitem']) } }, { group: true })).toContain('Total paid: 1,500.00');
});
test.each([['counter receipt', CounterReceipt], ['counter fee receipt', CounterReceipt4]])('%s on the screen follows the settings', async (_, View) => {
  ep1.get.mockResolvedValue({ data: settings }); render(<View receipt={receipt} />);
  const table = (await screen.findByText('Received')).closest('table'); expect(within(table).getAllByRole('columnheader')).toHaveLength(2); expect(screen.getByText('No refund <b>')).toBeInTheDocument(); expect(screen.getByText('RCPT/2026-27/00001')).toBeInTheDocument();
});
test('a column can be renamed, moved and hidden, and typing does not redraw the page', async () => {
  render(<MemoryRouter><Page /></MemoryRouter>); fireEvent.click(await screen.findByRole('button', { name: 'Change Counter fee receipt: columns' })); const drawn = mockShell;
  fireEvent.change(screen.getByLabelText('Heading for Paid'), { target: { value: 'Amount' } }); expect(screen.getByText('Another column has this heading')).toBeInTheDocument(); expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  fireEvent.change(screen.getByLabelText('Heading for Paid'), { target: { value: 'Received' } }); fireEvent.click(screen.getByLabelText('Show Fee group')); fireEvent.click(screen.getByLabelText('Move Fee item up')); expect(mockShell).toBe(drawn);
  fireEvent.click(screen.getByRole('button', { name: 'Save' })); await waitFor(() => expect(ep1.post).toHaveBeenCalled()); const { part, value } = ep1.post.mock.calls[0][1]; expect(part).toBe('counter'); expect(value[1].key).toBe('feeitem'); expect(value.find(c => c.key === 'paidamount').label).toBe('Received'); expect(value.find(c => c.key === 'feegroup').show).toBe(false);
  expect(await screen.findByText('Columns saved')).toBeInTheDocument();
});
test('terms and a number format are checked before saving', async () => {
  render(<MemoryRouter><Page /></MemoryRouter>); fireEvent.click(await screen.findByRole('button', { name: 'Change Terms and conditions' })); fireEvent.click(screen.getByRole('button', { name: 'Save' })); expect(screen.getByText('Enter the terms and conditions')).toBeInTheDocument(); expect(ep1.post).not.toHaveBeenCalled(); fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull()); fireEvent.click(screen.getByRole('button', { name: 'Change Receipt number' }));
  fireEvent.change(screen.getByLabelText('Format'), { target: { value: 'R{NO}' } }); expect(screen.getByText(/Add the financial year/)).toBeInTheDocument(); expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  fireEvent.change(screen.getByLabelText('Format'), { target: { value: 'R{FY}/{NO}' } }); fireEvent.change(screen.getByLabelText('Next number'), { target: { value: '250' } }); fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(ep1.post).toHaveBeenCalled()); expect(ep1.post.mock.calls[0][1]).toEqual({ part: 'number', value: { on: true, format: 'R{FY}/{NO}', digits: 5, reset: 'fy', next: 250 } });
});
test('rules and example', () => {
  expect(example({ format: 'A{FY}-{YY}{MM}-{NO}', digits: 4 }, 9, new Date(2027, 1, 3))).toBe('A2026-27-2702-0009'); expect(numberErrors({ format: '{YY}{MM}{NO}', digits: 3, reset: 'month', next: '1' })).toEqual({}); expect(numberErrors({ format: '{MM}{NO}', reset: 'month', next: '0' })).toMatchObject({ format: expect.any(String), next: expect.any(String) }); expect(columnErrors(some([])).columns).toBeTruthy();
});
