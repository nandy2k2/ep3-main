import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import ep1 from '../api/ep1';
import templates from './onboardingTemplates.json';
import { getActiveMenuPages } from './MenuAccessControlPage';
import { movedRule } from '../utils/movedPages';
import MenuLeaveApplyPage, { balanceFor, leaveErrors } from './MenuLeaveApply';
import { readUpload } from './OnboardingKit';
jest.mock('../api/ep1', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
jest.mock('./MenuPageShell', () => ({ __esModule: true, default: ({ children }) => <div>{children}</div> }));
jest.setTimeout(30000);
const leave = { _id: 'l1', cyclename: '2026-27', leavetype: 'Casual Leave', fromdate: '2027-01-04', todate: '2027-01-05', days: 2, reason: 'Family function', employeecomment: '', documentlink: '', status: 'Applied', finalcomment: '', createdAt: '2026-12-28T05:00:00Z', approvals: [{ level: 1, name: 'Dean', status: 'Pending', comment: '' }], plans: [], canwithdraw: true };
const data = { me: { name: 'Asha' }, cycles: ['2026-27'], types: [{ leavetype: 'Casual Leave', description: '', document: false }, { leavetype: 'Sick Leave', description: '', document: true }], balances: [{ _id: 'b1', cyclename: '2026-27', leavetype: 'Casual Leave', total: 8, used: 2, balance: 6 }], levels: [{ name: 'Dean' }], applications: [leave] };
let mine, classes; const path = u => u.replace('/api/v2/onboarding-desk', '');
beforeEach(() => { mine = data; classes = [{ _id: 'c1', classdate: '2027-02-01', classtime: '10:00', course: 'Anatomy' }, { _id: 'c2', classdate: '2027-02-02', classtime: '11:00', course: 'Physiology' }]; ep1.get.mockReset().mockImplementation(async u => ({ data: path(u) === '/leaveapply/mine' ? mine : { rows: classes } })); ep1.post.mockReset().mockResolvedValue({ data: { message: 'Leave sent' } }); });
const show = () => render(<MemoryRouter><MenuLeaveApplyPage /></MemoryRouter>), put = (box, l, v) => fireEvent.change(box.getByLabelText(l), { target: { value: v } });
test('rules', () => {
  const v = { cyclename: '2026-27', leavetype: 'Casual Leave', fromdate: '2027-02-01', todate: '2027-02-02' }; expect(leaveErrors(v, data)).toEqual({}); expect(leaveErrors({ ...v, todate: '2027-02-10' }, data).leavetype).toMatch(/Only 6 days/); expect(leaveErrors({ ...v, fromdate: '2027-01-05' }, data).fromdate).toMatch(/already have/); expect(leaveErrors({ ...v, todate: '2027-01-01' }, data).todate).toBeTruthy(); expect(leaveErrors({ ...v, leavetype: 'Sick Leave' }, data).leavetype).toMatch(/no Sick Leave balance/); expect(balanceFor(data.balances, 'casual leave', '2025-26')._id).toBe('b1');
});
test('apply with a plan for each class', async () => {
  show(); fireEvent.click(await screen.findByRole('button', { name: 'Apply Casual Leave' })); const box = within(await screen.findByRole('dialog')); put(box, 'From date *', '2027-02-01'); put(box, 'To date *', '2027-02-02'); await box.findByText('Anatomy'); expect(box.getByText('4 days')).toBeInTheDocument();
  const n = ep1.get.mock.calls.length; put(box, 'Reason *', 'Family function'); expect(ep1.get.mock.calls.length).toBe(n); const save = () => fireEvent.click(box.getByRole('button', { name: 'Apply for leave' })); save(); expect(await box.findAllByText('Enter the plan for this class')).toHaveLength(2); expect(ep1.post).not.toHaveBeenCalled();
  put(box, 'Same plan for all classes', 'Dr Rao'); fireEvent.click(box.getByRole('button', { name: 'Copy to all' })); save(); await waitFor(() => expect(ep1.post).toHaveBeenCalledTimes(1)); const [url, form] = ep1.post.mock.calls[0]; expect(path(url)).toBe('/leaveapply/apply'); expect(JSON.parse(form.get('details'))).toMatchObject({ leavetype: 'Casual Leave', fromdate: '2027-02-01', todate: '2027-02-02', reason: 'Family function', plans: { c1: 'Dr Rao', c2: 'Dr Rao' } }); expect(await screen.findByText('Leave sent')).toBeInTheDocument();
});
test('withdraw asks first, and a missing approver is explained', async () => {
  show(); fireEvent.click(await screen.findByRole('button', { name: 'Withdraw' })); expect(ep1.post).not.toHaveBeenCalled(); fireEvent.click(await screen.findByRole('button', { name: 'Withdraw leave' })); await waitFor(() => expect(ep1.post.mock.calls[0][1]).toEqual({ id: 'l1' }));
  mine = { ...data, levels: [], balances: [], applications: [] }; show(); expect(await screen.findByText(/Your leave approver is not set, so/)).toBeInTheDocument();
});
test('menu, moved pages and template', async () => {
  const inGroup = g => getActiveMenuPages().filter(x => x.group === g).flatMap(x => x.pages.map(p => p.path)); for (const p of ['/menu-teacher/leave-apply', '/onboarding/material-upload', '/onboarding/question-bank-entry', '/onboarding/teacher-registration', '/onboarding/assign-mentorship']) { expect(inGroup('Menu Teacher').filter(x => x === p)).toHaveLength(1); expect(inGroup('Onboarding')).not.toContain(p); } expect(inGroup('Reports')).toContain('/onboarding/admin-attendance-report'); expect(inGroup('Onboarding')).not.toContain('/onboarding/admin-attendance-report');
  expect(movedRule({ path: '/onboarding/admin-attendance-report', menugroup: 'Onboarding', groupname: 'Onboarding' })).toMatchObject({ menugroup: 'Reports', groupname: 'Reports' });
  const XLSX = await import('xlsx'), t = templates.menuleave, book = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(t.samples), 'Data'); const buf = XLSX.write(book, { type: 'array', bookType: 'xlsx' }), rows = await readUpload('menuleave', { name: 'a.xlsx', size: 10, arrayBuffer: async () => buf }); expect(rows[0]).toMatchObject({ leavetype: 'Casual Leave', fromdate: '04-01-2027', classplan: expect.stringContaining('Dr Rao') });
});
