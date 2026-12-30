import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import * as XLSX from 'xlsx';
import ep1 from '../api/ep1';
import Page from './FeesDashboardAdmin';
import { actionErrors, canPost, chequeCrumbs } from './ChequeDesk';
import { counterErrors, modeFields, paymentDetailsText } from './FeesFromLedger';
import { missingRef } from './FeesDeskKit';
import { readUpload } from './OnboardingKit';
import templates from './onboardingTemplates.json';

jest.mock('../api/ep1', () => ({ get: jest.fn(), post: jest.fn() }));
let mockShell = 0;
jest.mock('./MenuPageShell', () => ({ children }) => { mockShell++; return <div>{children}</div>; });
jest.mock('./global1', () => ({ colid: 30, token: 't', user: 'cashier@x', name: 'Cashier' }));
jest.mock('./FeeReceiptPopup', () => ({ __esModule: true, default: ({ id }) => (id ? <div>Receipt {id}</div> : null) }));
const cheque = { _id: 'T1', transactionid: 'T1', number: '123456', chequenumber: '123456', bankname: 'SBI', chequedate: '2026-12-01', originaldate: '2026-12-01', amount: 5000, waiting: 5000, status: 'To deposit', student: 'Asha Rao', regno: 'R1', phone: '9', feeitems: 'Tuition', source: 'Counter Fee 2', items: [{ _id: 'i', feeitem: 'Tuition', amount: 5000 }], history: [] };
const buckets = [{ key: 'overdue', label: 'Cheque date has passed', date: '', count: 1, amount: 5000 }, { key: 'today', label: 'Deposit today', date: '2026-12-30', count: 0, amount: 0 }];
const at = q => render(<MemoryRouter initialEntries={[`/fees-dashboard-admin${q}`]}><Page /></MemoryRouter>), sent = p => ep1.post.mock.calls.filter(c => c[0].endsWith(p)).map(c => c[1]);
beforeEach(() => {
  sessionStorage.clear(); jest.clearAllMocks();
  ep1.get.mockImplementation(async url => ({ data: url.endsWith('/desk/summary') ? { cheques: { held: { count: 1, amount: 5000 }, todeposit: { count: 1 }, deposited: { count: 0 }, realised: { count: 0, amount: 0 }, alerts: buckets } } : url.endsWith('/cheques/alerts') ? { buckets: buckets.map(b => ({ ...b, rows: b.count ? [cheque] : [] })) } : url.includes('/cheques/one/') ? { data: cheque } : url.endsWith('/options') ? { years: ['2026-27'], programs: [], feecategories: [], feeitems: [], semesterOptions: [] } : { rows: [], structures: 1 } }));
  ep1.post.mockImplementation(async (url, body) => ({ data: url.endsWith('/cheques/accept') || url.endsWith('/cheques/deposit') ? { saved: body.keys.length, results: body.keys.map(key => ({ key, ok: true, receiptid: 'FINAL-1' })) } : url.endsWith('/statement-check') ? { rows: body.rows.map((r, i) => ({ ...r, amount: 5000, status: i ? 'Check bank' : 'Matched', keys: [`k${i}`], cheque: { ...cheque } })) } : url.endsWith('/statement-post') ? { results: body.rows.map(r => ({ rowNumber: r.rowNumber, amount: 5000, status: 'Posted', saved: true, receiptid: 'F' })) } : { limit: 2000, totals: { count: 1, students: 1 }, states: { 'To deposit': { count: 1, amount: 5000 } }, daily: [], groups: {}, rows: [cheque] } }));
});

test('cheque and UPI fields are checked, and UPI keeps both banks', () => {
  expect(Object.keys(counterErrors('Cheque', {}))).toEqual(['bankName', 'chequeNumber', 'chequeDate']); expect(counterErrors('Cheque', { bankName: 'SBI', chequeNumber: '123456', chequeDate: '2030-01-01' })).toEqual({}); expect(counterErrors('UPI', {})).toHaveProperty('upiReference'); expect(counterErrors('Cash', {})).toEqual({});
  expect(modeFields.UPI.map(f => f[1])).toEqual(['UPI transaction reference', 'Source bank', 'Receiver bank']); expect(paymentDetailsText('UPI', { upiReference: 'U1', sourceBankName: 'HDFC', receiverBankName: 'SBI' })).toMatch(/Source bank: HDFC; Receiver bank: SBI/);
  expect(missingRef('Cheque', { chequeNumber: '123456', chequeDate: '2026-01-01' })).toHaveProperty('bankName'); expect(chequeCrumbs('cheques-bank').filter(Boolean)).toHaveLength(2);
});
test('dates, reasons and rows are checked before saving', () => {
  const f = { date: '2026-11-30', bank: '', text: '', accounts: { debitaccount: 'a' }, chequenumber: '1', chequedate: '' };
  expect(actionErrors('accept', f, [cheque])).toMatchObject({ date: expect.stringMatching(/cheque date/), accounts: expect.any(String) }); expect(actionErrors('deposit', { ...f, date: '2999-01-01' }, [cheque])).toMatchObject({ date: 'Not in the future', bank: expect.any(String) }); expect(actionErrors('Bounced', f, [cheque]).text).toBeTruthy(); expect(Object.keys(actionErrors('edit', f, [cheque]))).toEqual(['chequenumber', 'bank', 'chequedate']);
  expect(canPost({ status: 'Check bank', rowNumber: 2 }, new Set())).toBe(false); expect(canPost({ status: 'Check bank', rowNumber: 2 }, new Set([2]))).toBe(true); expect(canPost({ status: 'Not found', rowNumber: 2 }, new Set([2]))).toBe(false);
});
test('the bank statement template and a bank’s own headings can be read', async () => {
  expect(Object.keys(templates['bank-statement'].headers)).toEqual(['Date', 'Cheque No', 'Bank', 'Amount', 'Description', 'Reference']);
  for (const k of ['misc-students', 'misc-nonstudents', 'menuextra-students', 'menuextra-nonstudents']) expect(Object.keys(templates[k].headers)).toEqual(expect.arrayContaining(['Bank Name', 'Source Bank', 'Receiver Bank']));
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Value Date', 'Narration', 'Chq No', 'Credit'], ['01/12/2026', 'CLG SBI', '123456', '5,000.00']]), 'S'); const buffer = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
  const [r] = await readUpload('bank-statement', { name: 'a.xlsx', size: 10, arrayBuffer: async () => buffer }); expect(r).toMatchObject({ chequenumber: '123456', description: 'CLG SBI' }); expect(String(r.amount)).toMatch(/5,?000/);
});
test('card, reminder popup, two cards and accepting a cheque', async () => {
  const main = at(''); expect(await screen.findByText('Cheques to deposit')).toBeInTheDocument(); fireEvent.click(screen.getByText('Open cheque reminders'));
  expect(await screen.findByText('Cheques held')).toBeInTheDocument(); expect(screen.getAllByText('Bank reconciliation').length).toBeGreaterThan(0); fireEvent.click(await screen.findByLabelText('Open cheque 123456'));
  fireEvent.click(await screen.findByRole('button', { name: 'Accept as realised' })); const box = (await screen.findAllByRole('dialog')).pop(); fireEvent.change(within(box).getByLabelText('Realised on'), { target: { value: '2026-12-05' } }); const before = mockShell; fireEvent.change(within(box).getByLabelText('Remarks (optional)'), { target: { value: 'ok' } }); expect(mockShell).toBe(before); // Typing never draws the page again.
  fireEvent.click(within(box).getByRole('button', { name: 'Accept as realised' })); expect(await screen.findByText('Receipt FINAL-1')).toBeInTheDocument(); expect(sent('/cheques/accept')).toEqual([expect.objectContaining({ keys: ['T1'], realiseddate: '2026-12-05', remarks: 'ok' })]); main.unmount();
});
test('bank reconciliation posts only what is matched or ticked', async () => {
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Date', 'Cheque No', 'Bank', 'Amount'], ['2026-12-05', '123456', 'SBI', 5000], ['2026-12-05', '123457', '', 5000]]), 'S'); const buffer = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
  at('?view=cheques-bank'); expect(await screen.findByText('Download template')).toBeInTheDocument(); const file = new File([buffer], 'bank.xlsx'); file.arrayBuffer = async () => buffer; fireEvent.change(screen.getByLabelText('Bank statement file'), { target: { files: [file] } });
  fireEvent.click(await screen.findByRole('button', { name: 'Post 1 row' })); fireEvent.click(within((await screen.findAllByRole('dialog')).pop()).getByRole('button', { name: 'Post' }));
  await waitFor(() => expect(screen.getByText(/1 row posted/)).toBeInTheDocument()); expect(sent('/statement-post')[0].rows).toHaveLength(1); expect(sent('/statement-post')[0].rows[0]).toMatchObject({ chequenumber: '123456', confirmed: false });
});
