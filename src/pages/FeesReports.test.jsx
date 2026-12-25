import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import * as XLSX from 'xlsx';
import ep1 from '../api/ep1';
import Page from './FeesDashboardAdmin';
import { REPORTS, entryErrors, ledgerTemplate, period, printHtml, readLedgerSheet, showDay } from './feesReportsConfig';

let mockShell = 0;
jest.mock('../api/ep1', () => ({ get: jest.fn(), post: jest.fn() }));
jest.mock('./MenuPageShell', () => ({ children }) => { mockShell++; return <div>{children}</div>; });
jest.mock('./global1', () => ({ colid: 30, token: 't', user: 'fees@x', name: 'Fee Admin' }));
jest.setTimeout(30000);

const totals = { count: 1, amount: 1000, paid: 400, concession: 0, balance: 600, students: 1 }, g = (key, label = key) => [{ key, label, ...totals }];
const entry = { _id: 'e1', student: 'Asha Rao', regno: 'R1', programcode: 'BBA', program: 'BBA program', academicyear: '2026-27', semester: '1', feegroup: 'Tuition', feeitem: 'Tuition fee', amount: 1000, paid: 400, concession: 0, balance: 600, status: 'Active', duedate: '2026-04-01T00:00:00Z', paiddate: '2026-04-01T00:00:00Z', classdate: '2026-03-01T00:00:00Z' };
let can;
beforeEach(() => {
  mockShell = 0; jest.clearAllMocks(); can = { master: true, crud: true, adjust: true };
  ep1.get.mockImplementation(async url => ({ data: url.endsWith('/reports/summary') ? { ledger: { entries: 48, students: 12, amount: 1000, paid: 400, concession: 0, balance: 600, overdue: 3, overdueamount: 300, partial: 2, partialbalance: 200, waiting: 1 }, fees: { items: 24, amount: 5000 }, month: { count: 4, paid: 400 }, programs: 3, allprograms: true, institution: { institutionname: 'Demo College' }, can }
    : url.endsWith('/reports/options') ? { options: { academicyear: ['2026-27'], programcode: ['BBA'], semester: ['1'], feegroup: ['Tuition'], feeitem: ['Tuition fee'] }, programs: { BBA: 'BBA program' }, searched: ['student', 'regno', 'user', 'name'] }
      : url.includes('/daily/') ? { fields: {}, options: {}, years: [], note: 'One row per receipt' }
        : url.endsWith('/options') ? { years: ['2026-27'] } : url.endsWith('/summary') ? { structures: 1 } : { data: [] } }));
  ep1.post.mockImplementation(async (url, body) => ({ data: url.endsWith('/daily/daily-user') ? { rows: [{ _id: 'c@x', collectedbyname: 'Clerk', CASH: 500, total: 500, receipts: 1 }], details: [{ _id: 'r1', collectedby: 'c@x', collectedbyname: 'Clerk', paymode: 'CASH', netamount: 500, totalpaid: 500, regno: 'R1', paiddate: '2026-04-01', transactionid: 'RC1' }], columns: { collectedbyname: 'CollectedBy', CASH: 'CASH', total: 'Total' } }
    : url.endsWith('/run/pivot') ? { fields: body.fields, totals, rows: [{ _id: '1', academicyear: '2026-27', programcode: 'BBA', feegroup: 'Tuition', label: '2026-27 · BBA · Tuition', ...totals }] }
      : url.includes('/run/') ? { totals, rows: [entry], groups: { feegroup: g('Tuition'), semester: g('1') }, daily: [{ day: '2026-04-01', ...totals }], access: { all: true, programs: 3 } }
        : url.endsWith('/ledger/students') ? { students: [{ ...entry, ...totals }], totals, page: 0, size: 24 }
          : url.endsWith('/ledger/list') ? { rows: [entry], totals } : url.endsWith('/ledger/concession') ? { saved: 1, failed: [] } : { success: true } }));
});
const at = q => render(<MemoryRouter initialEntries={[`/fees-dashboard-admin?year=2026-27${q}`]}><Page /></MemoryRouter>);
const calls = path => ep1.post.mock.calls.filter(c => c[0].endsWith(path)).map(c => c[1]);

test('Fees reports opens two sections; Fees from ledger lists all 14 reports; the other has Pending fees', async () => {
  at('');
  fireEvent.click(await screen.findByRole('button', { name: 'Fees reports' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Fees from ledger' }));
  await screen.findByRole('button', { name: 'Fees pivot 2' });
  expect(REPORTS).toHaveLength(14);
  for (const r of REPORTS) expect(screen.getByRole('button', { name: r.title })).toBeInTheDocument();
  fireEvent.click(screen.getAllByRole('button', { name: 'Fees reports' })[0]);
  fireEvent.click(await screen.findByRole('button', { name: 'Fees without ledger' }));
  expect(await screen.findByRole('button', { name: 'Pending fees report' })).toBeInTheDocument();
});
test('analytics starts with the header year, and clicking a bar filters by it', async () => {
  at('&view=reports-ledger&report=analytics');
  fireEvent.click(await screen.findByRole('button', { name: 'Show only Tuition' }));
  await waitFor(() => expect(calls('/run/analytics')).toHaveLength(2));
  expect(calls('/run/analytics').map(b => b.filters)).toEqual([{ academicyear: ['2026-27'] }, { academicyear: ['2026-27'], feegroup: ['Tuition'] }]);
  expect(calls('/run/analytics')[0].colid).toBe(30);
});
test('wrong dates stop the report; a period button corrects them', async () => {
  at('&view=reports-ledger&report=paid');
  await waitFor(() => expect(calls('/run/paid')).toHaveLength(1));
  await screen.findByText('Collection by day');
  fireEvent.change(screen.getByLabelText('Paid from'), { target: { value: '2099-01-01' } });
  expect(screen.getByText('The from date is after the to date')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Show report' })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'All dates' })); fireEvent.click(screen.getByRole('button', { name: 'Show report' }));
  await waitFor(() => expect(calls('/run/paid')).toHaveLength(2)); expect(calls('/run/paid')[1]).toMatchObject({ from: '', to: '' });
});
test('Pending fees 3 waits for its four filters', async () => {
  at('&view=reports-ledger&report=pending');
  expect(await screen.findByText('Choose what to check')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Show report' }));
  expect(await screen.findByText('Choose program, semester, fee item')).toBeInTheDocument();
  expect(calls('/run/pending')).toHaveLength(0);
});
test('partial fee report opens a student card; user wise opens a collector', async () => {
  const { unmount } = at('&view=reports-ledger&report=partial');
  fireEvent.click(await screen.findByRole('button', { name: 'Open Asha Rao' }));
  expect(await screen.findByText(/to pay ₹600/)).toBeInTheDocument(); unmount();
  at('&view=reports-ledger&report=daily-user');
  fireEvent.click(await screen.findByRole('button', { name: 'Receipts of Clerk' }));
  expect(await screen.findByText(/1 receipts · ₹500/)).toBeInTheDocument();
});
test('pivot sends the chosen fields in order', async () => {
  at('&view=reports-ledger&report=pivot');
  fireEvent.click(await screen.findByRole('button', { name: 'Payment mode' }));
  await waitFor(() => expect(calls('/run/pivot').pop().fields).toEqual(['academicyear', 'programcode', 'feegroup', 'paymode']));
});
test('adding an entry: errors first, typing does not redraw the page, then the latest values are saved', async () => {
  at('&view=reports-ledger&report=master');
  fireEvent.click(await screen.findByRole('button', { name: 'Add entry' }));
  const d = await screen.findByRole('dialog');
  fireEvent.change(within(d).getByLabelText('Student *'), { target: { value: 'Asha' } });
  fireEvent.click(within(d).getByRole('button', { name: 'Save entry' }));
  expect(within(d).getByText('Enter fee item')).toBeInTheDocument(); expect(calls('/ledger/save')).toHaveLength(0);
  const before = mockShell;
  for (const [l, v] of [['Reg no *', 'R9'], ['Academic year *', '2026-27'], ['Fee group *', 'Exam'], ['Fee item *', 'Exam fee'], ['Amount *', '500']]) fireEvent.change(within(d).getByLabelText(l), { target: { value: v } });
  expect(mockShell).toBe(before);
  fireEvent.click(within(d).getByRole('button', { name: 'Save entry' }));
  await waitFor(() => expect(calls('/ledger/save')).toHaveLength(1));
  expect(calls('/ledger/save')[0]).toMatchObject({ screen: 'master', values: { student: 'Asha', regno: 'R9', feegroup: 'Exam', feeitem: 'Exam fee', amount: '500' } });
});
test('adjustment checks the highest concession and the reason', async () => {
  at('&view=reports-ledger&report=adjust');
  fireEvent.click(await screen.findByRole('button', { name: 'Open Asha Rao' }));
  const box = await screen.findByLabelText('Concession for Tuition fee'), save = () => fireEvent.click(screen.getByRole('button', { name: /^Save 1 change/ }));
  fireEvent.change(box, { target: { value: '700' } }); save();
  expect(await screen.findByText('At most ₹600')).toBeInTheDocument(); expect(screen.getByText('Give a reason of at least 5 characters')).toBeInTheDocument();
  fireEvent.change(box, { target: { value: '100' } }); fireEvent.change(screen.getByLabelText('Reason *'), { target: { value: 'Sibling concession' } }); save();
  await waitFor(() => expect(calls('/ledger/concession')).toHaveLength(1));
  expect(calls('/ledger/concession')[0]).toMatchObject({ remarks: 'Sibling concession', items: [{ id: 'e1', concession: 100, was: { amount: 1000, paid: 400, concession: 0 } }] });
});
test('without the original page in Menu access the ledger is view only', async () => {
  can = { master: false, crud: false, adjust: false };
  at('&view=reports-ledger&report=master');
  expect(await screen.findByText(/You can view this screen/)).toBeInTheDocument();
  await screen.findAllByText('1 entries'); expect(screen.queryByRole('button', { name: 'Add entry' })).toBeNull();
});
test('template matches the importer; print escapes text; dates and periods are right', async () => {
  const rows = readLedgerSheet(ledgerTemplate());
  expect(rows).toHaveLength(2); expect(rows[0]).toMatchObject({ regno: 'SAMPLE001', feeitem: 'Tuition fee', amount: 50000, paiddate: '2026-07-15' });
  expect(entryErrors({ ...rows[0], concession: 40000 }, true).paid).toMatch(/more than/);
  const html = printHtml({ institution: { institutionname: '<b>X</b>', logolink: 'javascript:1' }, title: 'T', sections: [{ title: 'S', columns: [['student', 'Student']], rows: [{ student: '<script>' }] }] });
  expect(html).toContain('&lt;script&gt;'); expect(html).not.toContain('<b>X</b>'); expect(html).not.toContain('javascript:');
  expect(period('Last month', '2026-01-15')).toEqual(['2025-12-01', '2025-12-31']); expect(period('This financial year', '2026-02-10')[0]).toBe('2025-04-01'); expect(showDay('2026-03-31T19:00:00Z')).toBe('01/04/2026');
  expect(XLSX.utils.sheet_to_json(ledgerTemplate().Sheets['How to fill'], { header: 1 }).length).toBeGreaterThan(3);
  await act(async () => {});
});
