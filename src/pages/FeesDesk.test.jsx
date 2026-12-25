import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import ep1 from '../api/ep1';
import Page from './FeesDashboardAdmin';
import { miscErrors } from './MiscFees';
import { payErrors } from './RefundDesk';
import { autoFill, chequeErrors, leftOf } from './PdcDesk';
import { deskRow, missingRef, notesError } from './FeesDeskKit';
import { cancelErrors, refundError, shareOf } from './AdmissionCancelDesk';
import { carryError } from './ProgramTransferDesk';
import { cancellationHtml, pdcHtml, refundHtml, transferHtml } from './feesDeskPrint';

jest.mock('../api/ep1', () => ({ get: jest.fn(), post: jest.fn() }));
let mockShell = 0;
jest.mock('./MenuPageShell', () => ({ children }) => { mockShell++; return <div>{children}</div>; });
jest.mock('./global1', () => ({ colid: 30, token: 't', user: 'cashier@x', name: 'Cashier' }));
jest.mock('./FeeReceiptPopup', () => ({ __esModule: true, default: ({ id }) => (id ? <div>Receipt {id}</div> : null) }));
const buckets = [{ key: 'overdue', label: 'Date has passed', date: '', count: 0, amount: 0 }, { key: 'today', label: 'Today', date: '2026-12-24', count: 2, amount: 5000 }];
const desk = { refunds: { flows: 1, waiting: { count: 1, amount: 100 }, approved: { count: 0, amount: 0 }, paid: { count: 0, amount: 0 }, all: 1, mine: 1, cancelled: 0 }, pdc: { pending: { count: 2, amount: 5000 }, alerts: buckets }, misc: { count: 3, amount: 900, outsiders: 1, today: 100 } };
const receipt = { _id: 'r1', receiptno: 'A-1', transactionid: 'T1', student: 'Asha Rao', regno: 'R1', totalpaid: 400, paymode: 'Cash', paiddate: '2026-12-20', feeitems: 'Lab', items: [], number: 'A-1', blocked: '' };
const asha = { _id: 's1', name: 'Asha Rao', regno: 'R1', academicyear: '2026-27', programcode: 'BBA', semester: '1' };
const paidRows = [{ _id: 'l1', feeitem: 'Tuition', amount: 900, paid: 800, balance: 100, available: 800 }, { _id: 'l2', feeitem: 'Lab', amount: 100, paid: 100, balance: 0, available: 100 }];
const cancelled = { _id: 'R1', number: 'AC-1', student: 'Asha Rao', regno: 'R1', paid: 900, netrefund: 500, administrativecharges: 400, status: 'Refunded', refundmodes: 'Cash', items: [{ feeitem: 'Tuition', paid: 800, netrefund: 500, administrativecharges: 300 }] };
const moved = { _id: 't1', transferno: 'PT-1', student: 'Asha <Rao>', regno: 'R1', program: 'BBA', programcode: 'BBA', toprogram: 'BSc Physics', toprogramcode: 'BSC', tosemester: '1', totalpaid: 900, carried: 600, administrative: 300, waived: 100, newtotal: 5000, items: [{ feeitem: 'Tuition', paid: 800, carried: 600, administrative: 200, balance: 100 }], newfees: [], creditno: 'CR-1' };
const at = q => render(<MemoryRouter initialEntries={[`/fees-dashboard-admin${q}`]}><Page /></MemoryRouter>), sent = path => ep1.post.mock.calls.filter(c => c[0].endsWith(path)).map(c => c[1]);
beforeEach(() => {
  sessionStorage.clear(); jest.clearAllMocks();
  ep1.get.mockImplementation(async url => ({ data: url.endsWith('/desk/summary') ? desk : url.endsWith('/options') && !url.includes('/desk/') ? { years: ['2026-27'], programs: [{ year: '2026-27', program: 'BSc Physics', programcode: 'BSC' }, { year: '2026-27', program: 'BBA', programcode: 'BBA' }], feecategories: [], feeitems: [], semesterOptions: ['1'] } : url.endsWith('/misc/options') ? { saved: [{ feeitem: 'ID card', amount: 150 }], used: [], years: [] } : url.endsWith('/user-data/meta') ? { filterFields: [] } : url.endsWith('/desk/admission/student/s1') ? { student: asha, rows: paidRows, cancelled: false, unpaid: 0, refundswaiting: 0, cheques: 0, credit: 0 } : url.endsWith('/desk/transfer/student/s1') ? { student: asha, rows: paidRows, totals: { amount: 1000, paid: 900, balance: 100, available: 900 }, blocked: [], credit: 0 } : url.endsWith('/desk/refund/student/s1') ? { rows: [{ _id: 'l1', feeitem: 'Tuition', paid: 800, refundedamount: 0, available: 800 }, { _id: 'l2', feeitem: 'Lab', paid: 100, refundedamount: 0, available: 100 }], requests: [] } : url.endsWith('/summary') ? { dates: {}, collection: {} } : { data: [] } }));
  ep1.post.mockImplementation(async (url, body) => ({ data: url.endsWith('/user-data/search') ? [asha] : url.includes('/desk/report/') ? { limit: 2000, totals: { count: 1, students: 1 }, states: { Active: { count: 1, amount: 400 } }, daily: [], groups: { paymode: [] }, rows: [receipt] } : url.endsWith('/cancel-receipts') ? { cancelled: 1, results: [{ _id: 'r1', number: 'A-1', student: 'Asha Rao', amount: 400, ok: true }] } : url.endsWith('/misc/collect') ? { data: { transactionid: 'MISC-1', totalpaid: 300, student: body.person?.name, regno: 'NS-1', misctype: 'Non student' } } : url.endsWith('/admission/save') ? { data: { ...cancelled } } : url.endsWith('/transfer/target') ? { to: body.to, rows: [{ _id: 'f1', feeitem: 'BSc tuition', amount: 5000 }], total: 5000, regulations: [], other: 0, existing: 0 } : url.endsWith('/transfer/save') ? { data: moved } : url.endsWith('/refund/create') ? { data: { refundno: 'RF-1' } } : {} }));
});
const pick = async () => { fireEvent.click(await screen.findByRole('button', { name: 'Search students' })); fireEvent.click(await screen.findByText('Asha Rao')); };

test('the PDC prompt shows once, and cards lead inside', async () => {
  const { unmount } = at(''); expect(await screen.findByText('Post-dated cheques need attention')).toBeInTheDocument(); unmount();
  at(''); await screen.findByRole('button', { name: 'PDC' }); expect(screen.queryByText('Post-dated cheques need attention')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Refund and cancellation' })); fireEvent.click(await screen.findByRole('button', { name: 'Fees refund' }));
  for (const n of ['Refund workflow', 'Initiate fee refund', 'Approve fee refund', 'Pay refund', 'Fee refund report']) expect(await screen.findByRole('button', { name: n })).toBeInTheDocument();
});
test('non student: errors first, then the person and fees are sent; typing does not redraw the page', async () => {
  at('?view=misc-nonstudents'); const save = await screen.findByRole('button', { name: /generate receipt/ }); await screen.findByLabelText('Academic year *'); await waitFor(() => expect(screen.getByLabelText('Academic year *')).toHaveValue('2026-27')); fireEvent.click(save); expect(await screen.findByText('Enter the name')).toBeInTheDocument(); expect(sent('/misc/collect')).toHaveLength(0); const drawn = mockShell;
  fireEvent.change(screen.getByLabelText('Name *'), { target: { value: 'Ravi Kumar' } }); fireEvent.change(screen.getByLabelText('Mobile *'), { target: { value: '9811111111' } }); fireEvent.change(screen.getByLabelText('Fee item 1'), { target: { value: 'Hall rent' } }); fireEvent.change(screen.getByLabelText('Amount 1'), { target: { value: '300' } }); expect(mockShell).toBe(drawn);
  fireEvent.click(screen.getByRole('button', { name: /generate receipt/ })); expect(await screen.findByText('Receipt MISC-1')).toBeInTheDocument(); expect(sent('/misc/collect')[0]).toMatchObject({ person: { name: 'Ravi Kumar', phone: '9811111111' }, items: [{ feeitem: 'Hall rent', amount: '300', quantity: 1 }], paymode: 'Cash' });
});
test('refund: an amount for each fee, never above what can be refunded', async () => {
  at('?view=refund-new'); await pick(); fireEvent.change(await screen.findByLabelText('Refund for Tuition'), { target: { value: '900' } }); expect(screen.getByText('At most ₹800')).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Refund for Tuition'), { target: { value: '500' } }); fireEvent.change(screen.getByLabelText('Refund for Lab'), { target: { value: '40' } }); fireEvent.change(screen.getByLabelText('Reason for the refund'), { target: { value: 'Left the course' } }); fireEvent.click(screen.getByRole('button', { name: /for approval/ }));
  await waitFor(() => expect(sent('/refund/create')).toHaveLength(1)); expect(sent('/refund/create')[0].items).toEqual([{ ledgerid: 'l1', amount: 500 }, { ledgerid: 'l2', amount: 40 }]);
});
test('receipts are cancelled only after they are ticked and a reason is written', async () => {
  at('?view=cancel-receipts'); fireEvent.click(await screen.findByLabelText('Select A-1')); expect(sent('/report/receipts')[0].status).toBe('Active'); fireEvent.click(screen.getByRole('button', { name: 'Cancel receipts' })); const box = await screen.findByRole('dialog'), go = within(box).getByRole('button', { name: 'Cancel receipts' }); expect(go).toBeDisabled();
  fireEvent.change(within(box).getByLabelText('Reason'), { target: { value: 'Wrong entry' } }); fireEvent.click(go); expect(await screen.findByText('1 of 1 cancelled')).toBeInTheDocument(); expect(sent('/cancel-receipts')[0]).toMatchObject({ ids: ['r1'], reason: 'Wrong entry' });
});
test('rules: cheques, notes, references and printed receipts', () => {
  const rows = [{ key: 'a', available: 1000 }, { key: 'b', available: 500 }], c1 = { id: 1, chequenumber: '111111', bankname: 'SBI', chequedate: '2027-01-10', amount: '1200', items: [{ key: 'a', amount: '1000' }, { key: 'b', amount: '200' }] }, c2 = { ...c1, id: 2, chequenumber: '111112', amount: '300', items: [{ key: '', amount: '' }] };
  expect(autoFill(rows, [c1, c2], 2)).toEqual([{ key: 'b', amount: '300' }]); expect(chequeErrors(c1, '2026-12-24', [c1], leftOf(rows, [c1]))).toEqual({});
  expect(chequeErrors({ ...c1, amount: '1300' }, '2026-12-24', [c1], leftOf(rows, [c1])).sum).toMatch(/add up to/); expect(chequeErrors({ ...c1, chequedate: '2026-12-01' }, '2026-12-24', [c1], leftOf(rows, [c1])).chequedate).toBeTruthy(); expect(chequeErrors(c1, '2026-12-24', [c1, { ...c1, id: 3 }], leftOf(rows, [c1])).chequenumber).toBe('Entered twice');
  expect(notesError({ 500: '1' }, 600, true)).toMatch(/add up/); expect(notesError({}, 600, false)).toBe(''); expect(missingRef('Cheque', { chequeNumber: '123456', chequeDate: '2099-01-01' }).chequeDate).toMatch(/PDC/);
  expect(payErrors({ paymode: 'UPI', refunddate: '2020-01-01', reference: '' }, {}, 10, '2020-01-01')).toEqual({ reference: 'Enter the reference' }); expect(miscErrors({ academicyear: 'x', items: [{ feeitem: 'A', amount: '1', quantity: '1' }, { feeitem: 'a', amount: '1', quantity: '1' }], datepaid: '2020-01-01' }, false)).toEqual({ item1: 'Already added. Change its quantity.' });
  expect(deskRow({ state: 'In Review' }).status).toBe('Waiting'); const who = { student: '<b>A</b>', regno: 'R1', receiptno: 'X1' };
  const refund = refundHtml({ data: { ...who, amount: 40, items: [{ feeitem: 'Lab', paid: 100, amount: 40 }, { feeitem: 'Bus', paid: 10, amount: 0 }], denominations: [{ note: 20, count: 2 }] } }); expect(refund).toContain('20 x 2'); expect(refund).not.toContain('Bus'); expect(refund).toContain('&lt;b&gt;A');
  expect(pdcHtml({ together: [{ ...who, amount: 10, items: [{ feeitem: 'Lab', amount: 10 }] }] })).toContain('Subject to realisation');
});

test('admission cancellation: refund for each fee, kept money, confirm first; typing does not redraw the page', async () => {
  at('?view=refundcancel'); fireEvent.click(await screen.findByRole('button', { name: 'Admission cancellation' })); fireEvent.click(await screen.findByRole('button', { name: 'Cancel an admission' })); await pick(); const box = await screen.findByLabelText('Refund for Tuition'), drawn = mockShell;
  fireEvent.change(box, { target: { value: '900' } }); expect(screen.getByText('At most ₹800')).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'Review and cancel admission' })); expect(screen.getByText('Write at least 5 letters')).toBeInTheDocument();
  fireEvent.change(box, { target: { value: '500' } }); expect(mockShell).toBe(drawn); fireEvent.click(screen.getByText('Cash')); fireEvent.change(screen.getByLabelText('Reason for cancellation'), { target: { value: 'Moved to another city' } }); fireEvent.click(screen.getByRole('button', { name: 'Review and cancel admission' }));
  const pop = within(await screen.findByRole('dialog')), go = pop.getByRole('button', { name: 'Cancel admission' }); expect(go).toBeDisabled(); fireEvent.click(pop.getByRole('checkbox')); fireEvent.click(go); await waitFor(() => expect(sent('/admission/save')).toHaveLength(1));
  expect(sent('/admission/save')[0]).toMatchObject({ studentid: 's1', paymode: 'Cash', items: [{ ledgerid: 'l1', amount: '500' }, { ledgerid: 'l2', amount: 0 }] }); expect(await screen.findByRole('button', { name: 'Cancellation receipt' })).toBeInTheDocument();
});
test('program transfer: new fees load, own program is not offered, the rest is administrative fees', async () => {
  at('?view=transfer'); fireEvent.click(await screen.findByRole('button', { name: 'Transfer program' })); await pick(); const program = await screen.findByLabelText('Program *');
  fireEvent.mouseDown(program); expect(screen.queryByText('BBA (BBA)')).toBeNull(); fireEvent.click(await screen.findByText('BSc Physics (BSC)')); fireEvent.mouseDown(screen.getByLabelText('Semester *')); fireEvent.click(await screen.findByRole('option', { name: '1' })); expect(await screen.findByText('BSc tuition')).toBeInTheDocument();
  const carry = screen.getByLabelText('Amount to carry forward'); fireEvent.change(carry, { target: { value: '901' } }); expect(screen.getByText('At most ₹900')).toBeInTheDocument(); fireEvent.change(carry, { target: { value: '600' } }); fireEvent.change(screen.getByLabelText('Reason for the transfer'), { target: { value: 'Changed the course' } });
  fireEvent.click(screen.getByRole('button', { name: 'Review and transfer' })); const pop = within(await screen.findByRole('dialog')); fireEvent.click(pop.getByRole('checkbox')); fireEvent.click(pop.getByRole('button', { name: 'Transfer student' })); await waitFor(() => expect(sent('/transfer/save')).toHaveLength(1));
  expect(sent('/transfer/save')[0]).toMatchObject({ carry: '600', addfees: true, to: { programcode: 'BSC', semester: '1', academicyear: '2026-27' }, seen: { paid: 900, balance: 100 } }); expect(await screen.findByRole('button', { name: 'Transfer receipt' })).toBeInTheDocument();
});
test('rules and receipts: cancellation and transfer', () => {
  expect(refundError('', 5)).toBe(''); expect(refundError('6', 5)).toMatch(/At most/); expect(shareOf(333.33, 50)).toBe('166.66'); expect(shareOf(10, 0)).toBe(''); expect(carryError('', 5)).toBeTruthy(); expect(carryError('0', 0)).toBe('');
  const p = { reason: 'Left the college', refunddate: '2020-01-01', paymode: 'NEFT', reference: '' }; expect(cancelErrors(p, 0)).toEqual({}); expect(cancelErrors(p, 5).reference).toBeTruthy(); expect(cancelErrors({ ...p, paymode: 'Cheque', reference: '12' }, 5).reference).toMatch(/6 to 10/);
  expect(cancellationHtml({ data: cancelled })).toContain('Admission cancellation receipt'); const t = transferHtml({ data: moved }); expect(t).toContain('CR-1'); expect(t).toContain('Administrative fees'); expect(t).not.toContain('<Rao>');
});
