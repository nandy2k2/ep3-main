import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import ep1 from '../api/ep1';
import Report from './ReceiptSearchReport';
import Pay from './PublicCounterFeePayPage';
import { receiptFile, receiptHtml } from './feeReceiptPrint';
import { downloadPdf } from './AyurvedaExamPrint';

let mockBars = 0;
jest.mock('../api/ep1', () => ({ get: jest.fn(), post: jest.fn() }));
jest.mock('./global1', () => ({ colid: 30, token: 't', name: 'Fee Admin' }));
jest.mock('./AyurvedaExamPrint', () => ({ downloadPdf: jest.fn(async () => ({ missing: 0 })), printHtml: jest.fn() }));
jest.mock('./FeesReportParts', () => ({ ...jest.requireActual('./FeesReportParts'), Bars: () => { mockBars++; return null; } }));
const receipt = { transactionid: 'CF2-1', paiddate: '2026-12-01T00:00:00Z', student: 'Asha Rao', regno: 'R1', paymode: 'PG', totalpaid: 1500, address: '12 Lake Road', items: [{ feegroup: 'Tuition', feeitem: 'Tuition fee', amount: 2000, previousbalance: 1500, paidamount: 1500, newbalance: 0 }] };
const rows = [{ ...receipt, _id: '1', feeitem: 'Tuition fee', receiptstatus: 'Active' }, { ...receipt, _id: '2', transactionid: 'CF2-2', cancelled: true, receiptstatus: 'Cancelled' }];
beforeEach(() => {
  jest.clearAllMocks(); mockBars = 0; downloadPdf.mockResolvedValue({ missing: 0 });
  ep1.get.mockImplementation(async url => ({ data: url.includes('/receipt/') ? { receipt, institution: { institutionname: 'Inst' }, note: 'Keep safe' } : { values: ['Tuition fee'] } }));
  ep1.post.mockResolvedValue({ data: { rows, limit: 1000, totals: { count: 2, students: 1, amount: 1500, cancelled: 1, cancelledamount: 1500 }, modes: [{ key: 'PG', label: 'PG', amount: 1000 }, { key: 'CASH', label: 'CASH', amount: 500 }] } });
});
const sent = () => ep1.post.mock.calls.map(c => c[1]);

test('typing searches once after a pause and does not redraw the results meanwhile', async () => {
  render(<Report />); await screen.findByRole('button', { name: 'Open receipt CF2-1' });
  const drawn = mockBars, box = screen.getByLabelText('Search receipts');
  for (const v of ['a', 'as', 'ash', 'asha']) fireEvent.change(box, { target: { value: v } });
  expect(mockBars).toBe(drawn); expect(sent()).toHaveLength(1);
  await waitFor(() => expect(sent()).toHaveLength(2)); expect(sent()[1]).toMatchObject({ search: 'asha', filters: [], status: 'All' });
});
test('dynamic field filter is sent only when filled; wrong amounts and dates stop the search', async () => {
  render(<Report />); await screen.findByRole('button', { name: 'Open receipt CF2-1' });
  fireEvent.click(screen.getByRole('button', { name: 'Fee item' }));
  fireEvent.change(screen.getByLabelText('Value for Fee item'), { target: { value: 'Tuition' } });
  await waitFor(() => expect(sent()).toHaveLength(2)); expect(sent()[1].filters).toEqual([{ field: 'feeitem', match: 'contains', value: 'Tuition' }]);
  fireEvent.change(screen.getByLabelText('Amount from'), { target: { value: '9' } }); fireEvent.change(screen.getByLabelText('Amount to'), { target: { value: '5' } });
  expect(screen.getByText('Amount from is more than amount to')).toBeInTheDocument();
  await new Promise(r => setTimeout(r, 600)); expect(sent()).toHaveLength(2);
});
test('a receipt opens and downloads as PDF with the chosen parts', async () => {
  render(<Report />); fireEvent.click(await screen.findByRole('button', { name: 'Open receipt CF2-1' }));
  const d = await screen.findByRole('dialog'); fireEvent.click(await within(d).findByRole('button', { name: 'Address' }));
  fireEvent.click(within(d).getByRole('button', { name: 'Download receipt' }));
  await waitFor(() => expect(downloadPdf).toHaveBeenCalledWith(expect.not.stringContaining('12 Lake Road'), 'Receipt-R1-CF2-1.pdf'));
});
test('receipt page: escaped, marked when cancelled, safe logo only', () => {
  const h = receiptHtml({ receipt: { ...receipt, student: '<b>x</b>', cancelled: true, cancelreason: 'Wrong' }, institution: { logolink: 'javascript:1' }, note: '<i>' });
  expect(h).toContain('&lt;b&gt;x'); expect(h).toContain('CANCELLED: Wrong'); expect(h).not.toContain('javascript:'); expect(h).toContain('One Thousand Five Hundred Rupees Only'); expect(receiptFile({ regno: 'A/1', transactionid: 'T' })).toBe('Receipt-A-1-T.pdf');
});
test('payer page shows the amount, then the receipt once paid', async () => {
  window.history.pushState({}, '', '/counter-fee-pay?token=abc');
  const base = { student: 'Asha Rao', regno: 'R1', amount: 1500, gateway: 'Cashfree', items: [{ feeitem: 'Tuition fee', amount: 1500 }] };
  ep1.post.mockResolvedValueOnce({ data: { data: { ...base, status: 'Waiting' } } }).mockResolvedValue({ data: { data: { ...base, status: 'Posted', receipt } } });
  render(<Pay />); fireEvent.click(await screen.findByRole('button', { name: 'Pay ₹1,500' }));
  expect(await screen.findByRole('button', { name: 'Download receipt' })).toBeInTheDocument(); expect(ep1.post.mock.calls[1][0]).toBe('/api/v2/public/counter-fee-pay/abc/start');
});
