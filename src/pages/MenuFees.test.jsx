import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import ep1 from '../api/ep1';
import templates from './onboardingTemplates.json';
import { getActiveMenuPages } from './MenuAccessControlPage';
import { FeesEntryPage, FeesTypePage, headErrors, makeStore } from './MenuFeesMaster';
import FeesCollectionPage, { payErrors } from './MenuFeesCollection';
import { readUpload } from './OnboardingKit';
jest.mock('../api/ep1', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
jest.mock('./MenuPageShell', () => ({ __esModule: true, default: ({ children }) => <div>{children}</div> }));
jest.mock('./FeeReceiptPopup', () => ({ __esModule: true, default: ({ data }) => <div>Receipt of {data.receipt.student}</div> }));
jest.setTimeout(30000);
const cls = { academicyear: '2026-27', program: 'BAMS', programcode: 'BAMS', semester: '1', section: 'A' }, options = { groups: [cls], years: [cls], programs: [cls], semesters: ['1'], sections: [], teachers: [], types: [], institution: {} }, heads = [{ _id: 'h1', feeshead: 'Tuition', feetype: 'Regular', applies: 'Both' }, { _id: 'h2', feeshead: 'Hostel', feetype: 'Optional', applies: 'Female' }];
const student = { _id: 's1', name: 'Asha', regno: 'R1', rollno: '', section: 'A', gender: 'Female', quota: '', phone: '', photo: '', semester: '1', academicyear: '2026-27' }, loaded = { created: 1, due: 1000, elsewhere: 0, quota: 'Regular', choices: [], optional: [{ id: 'h2', feeshead: 'Hostel', amount: 300 }], ask: '', note: '', waiting: [], others: null, student, rows: [{ _id: 'l1', feeitem: 'Tuition', feetype: 'Regular', amount: 1000, paid: 0, concession: 0, balance: 1000 }] };
let answers, posts; beforeEach(() => { answers = { '/options': options, '/feepay/students': { rows: [student] }, '/feepay/receipt/T1': { data: { receipt: { student: 'Asha' } } } }; posts = { '/feepay/load': loaded }; const path = u => u.replace('/api/v2/onboarding-desk', ''); ep1.get.mockReset(); ep1.post.mockReset(); ep1.get.mockImplementation(async u => { if (!(path(u) in answers)) throw Error(`No answer for ${path(u)}`); return { data: answers[path(u)] }; }); ep1.post.mockImplementation(async u => ({ data: posts[path(u)] || { message: 'Saved' } })); });
const choose = async (label, name) => { const box = await screen.findByLabelText(label); await waitFor(() => expect(box).not.toBeDisabled()); fireEvent.mouseDown(box); fireEvent.click(await screen.findByRole('option', { name })); }, type = (l, x) => fireEvent.change(screen.getByLabelText(l), { target: { value: x } }), sent = p => ep1.post.mock.calls.filter(c => c[0].endsWith(p)).map(c => c[1]);
test('rules', () => {
  expect(headErrors({ feeshead: 'tuition ', feetype: 'Regular', applies: 'Both' }, heads).feeshead).toMatch(/already/); expect(Object.keys(headErrors({}, []))).toEqual(['feeshead', 'feetype', 'applies']);
  const s = makeStore({ h1: [100, 50] }, heads, 2); expect([s.total(), s.dirty()]).toEqual([150, false]); s.set('h2', 0, '1,000.50'); expect([s.col(0), s.row('h2'), s.dirty(), s.wrong()]).toEqual([1100.5, 1000.5, true, 0]); s.set('h2', 1, '-4'); expect([s.wrong(), s.col(1)]).toEqual([1, 50]); s.fill('h1'); expect(s.row('h1')).toBe(200);
  const v = { amount: '500', date: '2026-12-01', mode: 'Cash' }; expect(payErrors(v, 500, '2026-12-27')).toEqual({}); expect(Object.keys(payErrors({ amount: '501', date: '2027-01-01', mode: 'Cheque', chequeno: '1' }, 500, '2026-12-27')).sort()).toEqual(['amount', 'bankname', 'chequedate', 'chequeno', 'date']);
});
test('a fees head is checked, then saved', async () => {
  answers['/list/feehead'] = { rows: heads }; render(<FeesTypePage />); const add = (await screen.findAllByRole('button', { name: 'Add fees head' }))[0]; await waitFor(() => expect(add).toBeEnabled()); fireEvent.click(add); const box = within(await screen.findByRole('dialog')); fireEvent.click(box.getByRole('button', { name: 'Save' })); expect(await box.findByText('Enter the fees head')).toBeInTheDocument(); expect(ep1.post).not.toHaveBeenCalled();
  type('Fees head *', 'Library'); fireEvent.click(box.getByRole('button', { name: 'Income' })); fireEvent.click(box.getByRole('button', { name: 'Save' })); await waitFor(() => expect(sent('/save/feehead')[0]).toEqual({ feeshead: 'Library', feetype: 'Income', applies: 'Both' }));
});
test('fees entry shows a box for each semester and adds up while typing, without asking the server', async () => {
  answers['/feeentry/one'] = { semesters: ['1', '2', '3'], from: 'Program master', heads, amounts: { h1: [100, 0, 0] }, rev: 4 }; render(<FeesEntryPage />); await choose('Academic year *', '2026-27'); await choose('Program *', /BAMS/); await screen.findByLabelText('Tuition, semester 3'); const n = ep1.get.mock.calls.length; expect(screen.getByRole('button', { name: 'Save fees' })).toBeDisabled();
  type('Tuition, semester 2', '2500'); type('Hostel, semester 2', '500.50'); expect(screen.getByLabelText('Total of semester 2')).toHaveTextContent('₹3,000.50'); expect(screen.getByLabelText('Total of all semesters')).toHaveTextContent('₹3,100.50'); expect(ep1.get.mock.calls.length).toBe(n); type('Hostel, semester 1', 'x'); expect(screen.getByRole('button', { name: 'Save fees' })).toBeDisabled(); type('Hostel, semester 1', ''); fireEvent.click(screen.getByRole('button', { name: 'Save fees' }));
  await waitFor(() => expect(sent('/feeentry/save')[0]).toEqual({ academicyear: '2026-27', programcode: 'BAMS', quota: 'Regular', rev: 4, rows: [{ headid: 'h1', amounts: ['100', '2500', ''] }, { headid: 'h2', amounts: ['', '500.50', ''] }] }));
});
const pick = async () => { render(<FeesCollectionPage />); await choose('Academic year *', '2026-27'); await choose('Program *', /BAMS/); await choose('Semester *', '1'); await choose('Student *', /Asha/); };
test('fees are loaded, checked and collected, and the receipt opens', async () => {
  posts['/feepay/save'] = { message: '₹400 received', transactionid: 'T1' }; await pick(); expect(await screen.findByTestId('due')).toHaveTextContent('₹1,000'); expect(screen.getByLabelText('Pay fees *')).toHaveValue('1000'); type('Pay fees *', '1001'); expect(screen.getByText(/The total due is/)).toBeInTheDocument(); type('Pay fees *', '400'); expect(screen.getByText('₹600 will remain due')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Collect ₹400' })); expect(await screen.findByText('Choose the payment mode')).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'Cheque' })); expect(screen.getByText('Enter the bank name')).toBeInTheDocument(); expect(sent('/feepay/save')).toHaveLength(0); type('Cheque no *', '123456'); type('Cheque date *', '2026-01-05'); type('Bank name *', 'SBI'); fireEvent.click(screen.getByRole('button', { name: 'Collect ₹400' }));
  expect(await screen.findByText('Receipt of Asha')).toBeInTheDocument(); expect(sent('/feepay/save')).toHaveLength(1); expect(sent('/feepay/save')[0]).toMatchObject({ studentid: 's1', semester: '1', amount: '400', mode: 'Cheque', chequeno: '123456', bankname: 'SBI', requestid: expect.stringMatching(/^[a-z0-9-]{16,40}$/i) });
});
test('the quota is asked when it is not clear, and optional fees are added on request', async () => {
  posts['/feepay/load'] = { ...loaded, rows: [], due: 0, ask: 'quota', optional: [], choices: [{ quota: 'Regular', total: 1000 }, { quota: 'Management', total: 5000 }] }; await pick(); const b = await screen.findByRole('button', { name: /Management/ }); posts['/feepay/load'] = loaded; fireEvent.click(b); fireEvent.click(await screen.findByRole('button', { name: /Hostel/ })); await waitFor(() => expect(sent('/feepay/load')).toHaveLength(3)); expect(sent('/feepay/load')[2]).toMatchObject({ quota: 'Management', add: ['h2'] });
});
test('menus and templates', async () => {
  const pages = getActiveMenuPages(), paths = JSON.stringify(pages); for (const p of ['/menu-master/fees-type', '/menu-master/fees-entry', '/menu-students/fees-collection']) expect(paths).toContain(p);
  const XLSX = await import('xlsx'); for (const k of ['menufeehead', 'menufeeentry', 'menufeepay']) { const t = templates[k], ws = XLSX.utils.json_to_sheet(t.samples), book = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(book, ws, 'Upload'); const bytes = XLSX.write(book, { type: 'array', bookType: 'xlsx' }), rows = await readUpload(k, { name: 'a.xlsx', size: 10, arrayBuffer: async () => bytes }); expect(rows).toHaveLength(t.samples.length); for (const h of t.required) expect(Object.keys(t.headers)).toContain(h); }
});
