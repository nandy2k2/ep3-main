import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import ep1 from '../api/ep1';
import FinancialAccountingDashboard, { cardsOf } from './FinancialAccountingDashboard';
import { sidesOf, statementHtml } from './FinDeskBooks';
import { brsRows } from './FinDeskBank';
import { SAMPLES, parseWorkbook, templateWorkbook } from './FinLedgerControls';

jest.mock('../api/ep1', () => ({ __esModule: true, default: Object.assign(jest.fn(), { get: jest.fn(), post: jest.fn() }) }));
jest.mock('./global1', () => ({ __esModule: true, default: { colid: 7, name: 'Asha', user: 'a@x.test', role: 'Accounts', token: 't' } }));
jest.mock('./MenuPageShell', () => ({ __esModule: true, default: ({ children }) => <div>{children}</div> }));
jest.mock('./RefundDesk', () => ({ __esModule: true, default: () => <div>refund workflow screen</div> }));
const area = (key, title, pages, x = {}) => ({ key, title, subtitle: '', icon: 'list', color: '#2563eb', pages, stats: [], preview: [], ...x });
const trend = { data: [], series: [] };
const summary = { financialyear: '2026-27', years: ['2026-27'], result: [{ label: 'Gross profit', value: 600, currency: true }, { label: 'Net profit', value: 470, currency: true }],
  pages: { fa: { titles: { 'balance-sheet': 'Balance Sheet', vouchers: 'Vouchers' }, setup: ['vouchers'] }, budget: { titles: { budgets: 'Budget' }, setup: ['budgets'] }, cost: { titles: {}, setup: [] } },
  fa: { hero: [], tiles: [], trend, alerts: [], areas: [area('entries', 'Vouchers and masters', ['vouchers']), area('statements', 'Financial statements', ['balance-sheet']), area('books', 'Books and ledgers', []), area('registers', 'Registers', []), area('analytics', 'Ratios', []), area('audit', 'Audit', [])] },
  budget: { hero: [{ value: 0 }, { value: 2 }], tiles: [{ label: 'Revised budget', value: 5 }], trend, alerts: [], areas: [area('control', 'Budget vs actual', ['budgets'], { progress: 10 })] }, cost: { hero: [{ value: 1 }, { value: 2 }], tiles: [], trend, alerts: [], areas: [area('centres', 'Cost centres', [])] },
  banks: [{ code: 'BANK', name: 'Main bank', book: 1350, expected: 1340, openentries: 1, openlines: 1, matched: 0, lines: 1, finished: '' }], fees: { maps: 1, modes: 0, fees: 3, paid: 800, postedpaid: 300, refunded: 0, postedrefunded: 0, waiting: 1, topay: 0, topayamount: 0, lastto: '' },
  accounts: [{ code: 'BANK', name: 'Main bank', nature: 'Asset', subtype: 'Bank' }, { code: 'CHG', name: 'Bank charges', nature: 'Expenditure' }], costcentres: [], parties: [], department: [] };
const part = (count, amount) => ({ count, amount });
const bank = { account: { code: 'BANK', name: 'Main bank' }, to: '2026-05-31', book: 1350, notcredited: part(1, 350), notpresented: part(0, 0), bankcredits: part(1, 350), bankdebits: part(1, 10), expected: 1340, matched: 0, lines: 2, groups: [], history: [], finished: '', openentries: [{ _id: 'v1', date: '2026-05-03', voucherno: 'REC/1', narration: 'Fees', amount: 350 }], openlines: [{ _id: 'l1', date: '2026-05-04', description: 'Deposit', amount: 350 }, { _id: 'l2', date: '2026-05-05', description: 'Charges', amount: -10 }] };
const statement = { period: { financialyear: '2026-27', from: '2026-04-01', to: '2027-03-31' }, columns: [], notes: [], totals: [], rows: [{ id: '1', side: 'Assets', group: 'Current assets', code: 'BANK', account: 'Main bank', amount: 1350 }, { id: '2', side: 'Liabilities and Capital Fund', group: 'Fund', code: 'F', account: 'Capital <fund>', amount: 1350 }] };
const sent = [];
beforeEach(() => { sent.length = 0; ep1.mockImplementation(async ({ url, data }) => { sent.push([url, data]); return { data: /summary$/.test(url) ? summary : /bank\/view$/.test(url) ? bank : /report$/.test(url) ? statement : /\/ledger$/.test(url) ? { account: { code: 'BANK', name: 'Main bank', nature: 'Asset' }, opening: 1000, closing: 1350, rows: [] } : /fees\/preview$/.test(url) ? { token: 'tok', from: '2026-04-01', to: '2026-12-26', fees: 3, outside: 0, unmapped: 2, broken: 0, count: 1, problems: [], totals: { charged: 1000, concession: 0, paid: 500, refunded: 0 }, vouchers: [{ date: '2026-05-01', label: 'Student fees charged', vouchertype: 'Journal', fees: 1, amount: 1000 }], groups: [] } : { matched: 1, vouchers: 1 } }; }); });
const open = path => render(<MemoryRouter initialEntries={[`/financial-accounting-dashboard${path}`]}><FinancialAccountingDashboard /></MemoryRouter>);

test('first screen shows a card for every part', async () => {
  open(''); for (const t of ['Financial statements', 'Chart of accounts', 'Bank reconciliation', 'Fees mapping and posting', 'Refunds', 'Budgeting and budgetary control', 'Cost accounting']) expect(await screen.findByText(t)).toBeInTheDocument();
  expect(cardsOf(summary).find(c => c.key === 'fees').stats[1].value).toBe(500); expect(new Set(cardsOf(summary).map(c => c.key)).size).toBe(12);
});
test('balance sheet has two sides and an account opens its ledger', async () => {
  open('?s=statements&page=balance-sheet'); fireEvent.click(await screen.findByRole('button', { name: 'Open ledger Main bank' })); expect(await screen.findByText('Main bank (BANK)')).toBeInTheDocument();
  const sides = sidesOf('balance-sheet', statement.rows); expect(sides.map(s => s.total)).toEqual([1350, 1350]); expect(statementHtml('Balance Sheet', statement.period, sides)).toContain('Capital &lt;fund&gt;');
});
test('match is possible only when the totals are equal', async () => {
  open('?s=bank&account=BANK'); fireEvent.click(await screen.findByRole('checkbox', { name: 'Select Charges -10' })); fireEvent.click(screen.getByRole('checkbox', { name: 'Select REC/1 350' })); expect(screen.getByRole('button', { name: 'Match' })).toBeDisabled();
  fireEvent.click(screen.getByRole('checkbox', { name: 'Select Charges -10' })); fireEvent.click(screen.getByRole('checkbox', { name: 'Select Deposit 350' })); fireEvent.click(screen.getByRole('button', { name: 'Match' }));
  await waitFor(() => expect(sent.find(x => /bank\/match/.test(x[0]))[1]).toEqual({ account: 'BANK', pairs: [{ lines: ['l1'], vouchers: ['v1'] }] })); expect(brsRows(bank).slice(0, 5).reduce((t, r) => t + r[1], 0)).toBe(1340);
});
test('typing in a popup does not redraw the lists and saves the latest values', async () => {
  open('?s=bank&account=BANK'); fireEvent.click((await screen.findAllByRole('button', { name: 'Record' }))[1]); const box = await screen.findByRole('dialog'), before = sent.length;
  fireEvent.click(within(box).getByRole('button', { name: 'Save voucher and match' })); expect(within(box).getByText('Choose the account')).toBeInTheDocument();
  for (const t of ['Bank', 'Bank ch', 'Bank charges May']) fireEvent.change(within(box).getByLabelText('Narration'), { target: { value: t } }); expect(sent.length).toBe(before);
  fireEvent.mouseDown(within(box).getByLabelText('Paid for (account to debit)')); fireEvent.click(await screen.findByText('CHG - Bank charges')); fireEvent.click(within(box).getByRole('button', { name: 'Save voucher and match' }));
  await waitFor(() => expect(sent.find(x => /bank\/record/.test(x[0]))[1]).toMatchObject({ lineid: 'l2', account: 'CHG', narration: 'Bank charges May' }));
});
test('fees are checked before they are posted', async () => {
  open('?s=fees'); fireEvent.click(await screen.findByRole('button', { name: /^Load/ })); expect(await screen.findByText(/2 fees have no accounts set/)).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'Post to accounts' })); fireEvent.click(await screen.findByRole('button', { name: 'Post' }));
  await waitFor(() => expect(sent.find(x => /fees\/post/.test(x[0]))[1].token).toBe('tok'));
});
test('the bank statement template can be uploaded as it is', async () => {
  const fields = ['account', 'date', 'description', 'reference', 'withdrawal', 'deposit'].map(key => ({ key, label: key, type: ['withdrawal', 'deposit'].includes(key) ? 'number' : key === 'date' ? 'date' : 'text' }));
  const XLSX = await import('xlsx'), book = templateWorkbook(fields, 'Bank statement', SAMPLES.bankstatement), bytes = XLSX.write(book, { type: 'array', bookType: 'xlsx' });
  const rows = parseWorkbook(bytes, fields); expect(rows).toHaveLength(2); expect(rows[0]).toMatchObject({ account: 'BANK01', date: '2026-04-02', deposit: 25000 });
});
