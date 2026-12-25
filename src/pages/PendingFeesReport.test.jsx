import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import * as XLSX from 'xlsx';
import ep1 from '../api/ep1';
import Page from './FeesDashboardAdmin';
import { sectionsFor, withTotals } from './PendingFeesReport';
import { printHtml, sheetRows } from './feesReportsConfig';

let mockShell = 0;
jest.mock('../api/ep1', () => ({ get: jest.fn(), post: jest.fn() }));
jest.mock('./MenuPageShell', () => ({ children }) => { mockShell++; return <div>{children}</div>; });
jest.mock('./global1', () => ({ colid: 30, token: 't', user: 'fees@x', name: 'Fee Admin' }));
jest.setTimeout(30000);
const base = { regno: 'R1', student: 'Asha Rao', program: 'BBA program', programcode: 'BBA', studentsemester: '1', category: 'SC' };
const items = [{ _id: 'a', ...base, source: 'In ledger', academicyear: '2026-27', semester: '1', feegroup: 'Tuition', feeitem: 'Tuition fee', amount: 1000, paid: 400, concession: 0, pending: 600, duedate: '2026-08-01', days: 144 }, { _id: 'b', ...base, source: 'Not in ledger', academicyear: '2026-27', semester: '1', feegroup: 'Lab', feeitem: 'Lab fee', amount: 300, paid: 0, concession: 0, pending: 300, duedate: '2027-02-01', days: 0 }, { _id: 'c', ...base, regno: 'R2', student: 'Ravi', source: 'Not in ledger', academicyear: '2026-27', semester: '1', feegroup: 'Lab', feeitem: 'Lab fee', amount: 300, paid: 0, concession: 0, pending: 300, duedate: '', days: 0 }];
const g = (key, x) => ({ key, label: key, students: 1, count: 1, inledger: 0, notinledger: 0, pending: 0, ...x });
const data = { today: '2026-12-23', totals: { students: 2, count: 3, inledger: 600, notinledger: 600, pending: 1200, overdue: 600, checked: 5 }, items, students: [{ _id: 'R1', ...base, phone: '99', count: 2, inledger: 600, notinledger: 300, pending: 900, days: 144, duedate: '2026-08-01' }, { _id: 'R2', ...base, regno: 'R2', student: 'Ravi', count: 1, inledger: 0, notinledger: 300, pending: 300, days: 0, duedate: '' }],
  groups: { programcode: [g('BBA', { inledger: 600, notinledger: 600, pending: 1200 })], feeitem: [g('Tuition fee', { inledger: 600, pending: 600 }), g('Lab fee', { notinledger: 600, pending: 600 })], semester: [g('1', { pending: 1200, inledger: 600 })] }, ageing: [g('Not yet due', { notinledger: 300, pending: 300 })], limits: { students: 1, items: 1 }, truncated: false,
  checks: { noregno: 1, sameregno: 0, nodate: 2, nostructure: [{ label: '2026-27 · MCA · semester 1', count: 4 }], unclearcount: 1, unclear: [{ regno: 'R9', student: 'Meera', missing: 'category', items: 'Tuition fee' }] } };
let fail;
beforeEach(() => {
  mockShell = 0; fail = false; jest.clearAllMocks();
  ep1.get.mockImplementation(async url => ({ data: url.endsWith('/pending/options') ? { options: { academicyear: ['2026-27'], programcode: ['BBA'], feeitem: ['Lab fee'] }, programs: { BBA: 'BBA program' }, searched: ['student', 'regno'] } : url.endsWith('/reports/summary') ? { institution: { institutionname: 'Demo College' } } : url.endsWith('/options') ? { years: ['2026-27'] } : { data: [] } }));
  ep1.post.mockImplementation(async () => { if (fail) throw new Error('Server is busy'); return { data }; });
});
const at = () => render(<MemoryRouter initialEntries={['/fees-dashboard-admin?year=2026-27&view=reports-noledger&report=pendingfees']}><Page /></MemoryRouter>);
const sent = () => ep1.post.mock.calls.filter(c => c[0].endsWith('/reports/pending')).map(c => c[1]);

test('shows totals, opens a student, and searching never redraws the page', async () => {
  at(); await screen.findByRole('button', { name: 'Open Asha Rao' });
  expect(sent()[0]).toMatchObject({ filters: { academicyear: ['2026-27'] }, source: 'All', when: 'All', previous: false });
  const shell = mockShell, asked = sent().length;
  fireEvent.change(screen.getByLabelText('Search students'), { target: { value: 'ravi' } });
  expect(screen.queryByRole('button', { name: 'Open Asha Rao' })).toBeNull(); expect(mockShell).toBe(shell); expect(sent()).toHaveLength(asked);
  fireEvent.change(screen.getByLabelText('Search students'), { target: { value: '' } });
  fireEvent.click(screen.getByRole('button', { name: 'Open Asha Rao' }));
  const d = within(await screen.findByRole('dialog')); expect(d.getByText('Tuition fee')).toBeInTheDocument(); expect(d.getByText('Lab fee')).toBeInTheDocument(); expect(d.getByText('144 days late')).toBeInTheDocument();
});
test('options and bars reload the report; missing details are listed', async () => {
  at(); await screen.findByRole('button', { name: 'Open Ravi' });
  fireEvent.click(screen.getByRole('button', { name: 'Not in ledger' })); await waitFor(() => expect(sent().pop().source).toBe('Not in ledger'));
  fireEvent.click(screen.getByRole('button', { name: 'Past due only' })); await waitFor(() => expect(sent().pop().when).toBe('Past due'));
  fireEvent.click(screen.getByRole('checkbox', { name: /previous semester/ })); await waitFor(() => expect(sent().pop().previous).toBe(true));
  fireEvent.click(screen.getByRole('button', { name: 'Show only BBA' })); await waitFor(() => expect(sent().pop().filters.programcode).toEqual(['BBA']));
  fireEvent.click(screen.getByRole('button', { name: 'View details' })); expect(await screen.findByText('2026-27 · MCA · semester 1')).toBeInTheDocument(); expect(screen.getByText('Meera (R9)')).toBeInTheDocument();
});
test('exports student wise and item wise in Excel and print', async () => {
  const write = jest.spyOn(XLSX, 'writeFile').mockImplementation(() => {});
  at(); await screen.findByRole('button', { name: 'Open Ravi' });
  const choose = async name => { fireEvent.click(screen.getByRole('button', { name: 'Export' })); fireEvent.click(await screen.findByRole('menuitem', { name })); };
  await choose('Excel: Student wise total'); expect(write.mock.calls[0][0].SheetNames).toEqual(['Student wise total']);
  await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
  await choose('Excel: All three together'); expect(write.mock.calls[1][0].SheetNames).toHaveLength(3);
  await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
  await choose('Print or PDF: Student and item wise'); expect((await screen.findByTitle('Print preview')).getAttribute('srcdoc')).toContain('Total: Asha Rao');
  write.mockRestore();
});
test('print adds student totals, Excel keeps plain rows that add up', () => {
  expect(withTotals(items).map(r => r._id)).toEqual(['a', 'b', 't-R1', 'c']); expect(withTotals(items)[2].pending).toBe(900);
  expect(sheetRows(sectionsFor('item', data)[0]).reduce((t, r) => t + r.Pending, 0)).toBe(1200);
  expect(printHtml({ title: 'x', sections: sectionsFor('all', data, true) })).toContain('Fee item wise total');
});
test('a server error is shown', async () => { fail = true; at(); expect(await screen.findByText('Server is busy')).toBeInTheDocument(); });
