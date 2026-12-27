import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import ep1 from '../api/ep1';
import Page from './FeesDashboardAdmin';
import { NewAwardPicker, ruleErrors } from './FeeAwardsDesk';
import { awardLettersHtml } from './feeAwardPrint';
import templates from './onboardingTemplates.json';

jest.mock('../api/ep1', () => ({ get: jest.fn(), post: jest.fn() }));
let mockShell = 0;
jest.mock('./MenuPageShell', () => ({ children }) => { mockShell++; return <div>{children}</div>; });
jest.mock('./global1', () => ({ colid: 30, token: 't', user: 'cashier@x', name: 'Cashier' }));
const rule = { _id: 'u1', kind: 'Concession', name: 'SC tuition', academicyear: '2026-27', programcode: 'BBA', category: 'SC', gender: '', semester: '1', valuetype: 'Percent', value: 25, feeitem: 'Tuition fee', autoexisting: true, autonew: true, active: true, who: '2026-27, BBA, SC', waiting: 2, given: 0, amount: 0 };
const asha = { _id: 's1', name: 'Asha Rao', regno: 'R1', academicyear: '2026-27', programcode: 'BBA', semester: '1' };
let saveReply, plan;
beforeEach(() => {
  sessionStorage.clear(); jest.clearAllMocks(); saveReply = null;
  plan = { choose: true, scope: { academicyear: '2026-27', program: 'BBA', programcode: 'BBA', semester: '1' }, student: { gender: 'Female', quota: 'Management' }, duedate: '', total: 50000, conflicts: [], fees: [{ _id: 'f1', feeitem: 'Tuition fee', feegroup: 'General', feecategory: 'All', quota: 'Management', amount: 50000 }] };
  ep1.get.mockImplementation(async url => ({ data: url.endsWith('/awards/rules/concession') ? { rows: [rule] } : url.endsWith('/awards/options') ? { categories: ['SC'], genders: ['Female'], feeitems: ['Tuition fee'] } : url.endsWith('/students') ? { rule, total: 2, rows: [{ _id: 's1', name: 'Asha Rao', regno: 'R1', amount: 100 }, { _id: 's2', name: 'Ravi', regno: 'R2', problem: 'No such fee' }] } : url.endsWith('/desk/summary') ? { awards: { scholarship: { rules: 1, students: 3, amount: 900 }, concession: { rules: 1, students: 0, amount: 0 } } } : url.endsWith('/options') ? { years: ['2026-27'], semesterOptions: ['1'], programs: [{ _id: 'p1', year: '2026-27', program: 'BBA', programcode: 'BBA' }] } : { rows: [], data: [], structures: [], programs: [] } }));
  ep1.post.mockImplementation(async (url, body) => { if (url.endsWith('/rules/save')) { if (!body.overlapok) throw { response: { data: saveReply } }; return { data: { data: { ...rule, ...body, _id: 'u2' } } }; } return { data: url.endsWith('/rules/count') ? { count: 4 } : url.endsWith('/awards/give') ? { results: body.studentids.map(id => ({ id, ok: true, amount: 100, awardid: `a${id}` })) } : url.endsWith('/user-data/search') ? [asha] : url.endsWith('/collect/prepare') ? (body.create ? { student: asha, scope: plan.scope, rows: [], created: 1, totals: { amount: 0, paid: 0, balance: 0 }, fine: { status: 'none' } } : plan) : { rows: [], data: [], states: {}, totals: {}, groups: {} } }; });
});
const at = q => render(<MemoryRouter initialEntries={[`/fees-dashboard-admin${q}`]}><Page /></MemoryRouter>), sent = p => ep1.post.mock.calls.filter(c => c[0].endsWith(p)).map(c => c[1]);

test('the card opens the module, with a card for every part', async () => {
  at(''); fireEvent.click(await screen.findByRole('button', { name: 'Scholarships and concessions' }));
  for (const n of ['Scholarships', 'Concessions', 'One student', 'Scholarship report', 'Concession report', 'Grant letters']) expect(await screen.findByRole('button', { name: n })).toBeInTheDocument();
});
test('rule: errors, overlap is asked, typing does not redraw the page', async () => {
  saveReply = { message: 'This overlaps', overlap: [{ name: 'Old one', text: 'same students' }] }; at('?view=concessions'); await screen.findByText('SC tuition'); fireEvent.click(screen.getByRole('button', { name: 'Add concession' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Save' })); expect(await screen.findByText('Write at least 3 letters')).toBeInTheDocument(); expect(sent('/rules/save')).toHaveLength(0);
  const before = mockShell; fireEvent.change(screen.getByLabelText('Concession name *'), { target: { value: 'Girls' } }); fireEvent.change(screen.getByLabelText('Concession name *'), { target: { value: 'Girls help' } }); fireEvent.change(screen.getByLabelText('Fee item *'), { target: { value: 'Tuition fee' } }); fireEvent.change(screen.getByLabelText('Percent *'), { target: { value: '10' } }); expect(mockShell).toBe(before);
  fireEvent.click(screen.getByRole('button', { name: 'Save' })); expect(await screen.findByText(/Old one/)).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'Save anyway' }));
  await waitFor(() => expect(sent('/rules/save')).toHaveLength(2)); expect(sent('/rules/save')[1]).toMatchObject({ name: 'Girls help', value: '10', kind: 'Concession', overlapok: true });
});
test('give: students with a problem are left out', async () => {
  at('?view=concessions'); fireEvent.click(await screen.findByRole('button', { name: 'Give SC tuition' })); fireEvent.click(await screen.findByRole('button', { name: 'Give to 1 student' }));
  expect(await screen.findByText(/1 given/)).toBeInTheDocument(); expect(sent('/awards/give')).toEqual([expect.objectContaining({ ruleid: 'u1', studentids: ['s1'] })]); expect(screen.getByRole('button', { name: 'Grant letter' })).toBeInTheDocument();
});
test('collection: the fees are shown first and quota can be turned off before the ledger is made', async () => {
  at('?view=ledger'); fireEvent.click(await screen.findByRole('button', { name: 'Search students' })); fireEvent.click(await screen.findByText('Asha Rao')); fireEvent.click(await screen.findByRole('button', { name: /Load fees/ }));
  expect(await screen.findByText('No ledger yet for this semester')).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'Quota: Management' })); await waitFor(() => expect(sent('/collect/prepare')).toHaveLength(2)); expect(sent('/collect/prepare')[1]).toMatchObject({ match: { gender: true, quota: false }, create: false });
  await waitFor(() => expect(screen.getByRole('button', { name: 'Create ledger' })).toBeEnabled()); fireEvent.click(screen.getByRole('button', { name: 'Create ledger' })); await waitFor(() => expect(sent('/collect/prepare')[2]).toMatchObject({ match: { gender: true, quota: false }, create: true })); await waitFor(() => expect(screen.queryByText('No ledger yet for this semester')).toBeNull());
});
test('letters are safe, one page each; admission ticks; templates and checks', () => {
  const html = awardLettersHtml({ institution: { institutionname: 'A & B' }, letters: { Scholarship: { title: 'Letter', body: 'Dear {{student}}, {{amount}} {{unknown}}', signatory: 'Dean' } }, rows: ['<b>X', 'Y'].map(student => ({ student, kind: 'Scholarship', amount: 1000, awardno: 'S', awarddate: '2026-12-01' })) });
  expect(html.match(/class="page"/g)).toHaveLength(2); expect(html).toContain('Dear &lt;b&gt;X, 1,000.00 '); expect(html).not.toContain('{{');
  const change = jest.fn(); render(<NewAwardPicker rules={[rule]} value={['u1']} onChange={change} />); fireEvent.click(screen.getByLabelText('Apply SC tuition')); expect(change).toHaveBeenCalledWith([]);
  for (const k of ['scholarship-rules', 'concession-rules', 'scholarship-students', 'concession-students', 'umd-students']) expect(templates[k].required.every(h => templates[k].headers[h])).toBe(true);
  expect(ruleErrors({ name: 'abc', academicyear: 'x', feeitem: '', valuetype: 'Percent', value: '101' }, true)).toEqual({ feeitem: 'Choose the fee item', value: 'At most 100 percent' });
});
