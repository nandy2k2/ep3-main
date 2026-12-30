import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ep1 from '../api/ep1';
import templates from './onboardingTemplates.json';
import PayrollDashboard2 from './PayrollDashboard2';
import { employeeErrors } from './PayrollEmployees';

let mockShell = 0;
jest.mock('./MenuPageShell', () => ({ __esModule: true, default: ({ children }) => { mockShell++; return <div>{children}</div>; } }));
jest.mock('../api/ep1', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
jest.setTimeout(60000);
const f = (key, label, type = 'text', options) => ({ key, label, header: label, type, ...(options ? { options } : {}) }), groups = [{ title: 'Job', fields: [f('name', 'Employee Name'), f('email', 'Email (login)', 'email'), f('phone', 'Phone', 'mobile'), f('department', 'Department', 'combo')] }, { title: 'Payroll', fields: [f('payrollapplicable', 'Applicable for payroll', 'select', ['Yes', 'No'])] }, { title: 'Identity', fields: [f('pan', 'PAN')] }];
const required = ['name', 'email', 'phone', 'department'], mk = (i, name, applicable, bank) => ({ id: `u${i}`, name, email: `p${i}@x.in`, regno: `E${i}`, phone: '9876543210', department: 'Physics', designation: 'Lecturer', employeetype: 'Teaching Staff', role: 'Faculty', active: true, joined: '2024-07-01', applicable, left: '', photo: '', bank, structure: true });
const DATA = { '/people': { groups, required, known: { department: ['Physics'] }, roles: ['Admin', 'Faculty'], institution: {}, rows: [mk(1, 'Asha Rao', 'Yes', true), mk(2, 'Ravi Das', '', false), mk(3, 'Leela Roy', 'No', false)] }, '/people/one': { id: 'u1', role: 'Faculty', active: true, name: 'Asha Rao', email: 'p1@x.in', phone: '9876543210', department: 'Physics', payrollapplicable: 'Yes', pan: '' }, '/summary': { label: 'December 2026', staff: 3, undecided: 1, waiting: 1, employees: 1, assigned: 1, structures: 1, processed: 0, gross: 0, deductions: 0, net: 0, paid: 0, nobank: 0, ledger: { entries: 0, balance: 0, overdue: 0 }, neft: { open: 0, total: 0 }, departments: [], months: [] } };
const open = v => render(<MemoryRouter initialEntries={[`/payroll-dashboard-2${v ? `?view=${v}` : ''}`]}><PayrollDashboard2 /></MemoryRouter>);
beforeEach(() => { ep1.get.mockImplementation(async u => ({ data: DATA[u.replace('/api/v2/payroll-dashboard-2', '')] })); ep1.post.mockReset().mockResolvedValue({ data: { message: 'Done' } }); });

test('the form checks required fields, numbers and dates', () => {
  const fields = [...groups.flatMap(g => g.fields), f('joiningdate', 'Joined', 'date'), f('lastworkingday', 'Last', 'date'), f('bankaccountno', 'Account')];
  expect(Object.keys(employeeErrors({}, fields, required)).sort()).toEqual([...required].sort()); const ok = { name: 'A', email: 'a@x.in', phone: '+91 98765 43210', department: 'P' }; expect(employeeErrors(ok, fields, required)).toEqual({});
  expect(Object.keys(employeeErrors({ ...ok, pan: '1', joiningdate: '2024-05-01', lastworkingday: '2024-04-01', bankaccountno: '123456789' }, fields, required)).sort()).toEqual(['bankname', 'ifsccode', 'lastworkingday', 'pan']);
});
test('the template follows the employee file without a company name', () => { const t = templates.payemployees; expect(Object.keys(t.headers)).toHaveLength(81); expect(Object.keys(t.headers)).toContain('Applicable For Payroll'); expect(Object.keys(t.headers).join()).not.toMatch(/company/i); expect(t.samples).toHaveLength(2); });
test('the dashboard shows the card and marks people who have a structure', async () => {
  open(); expect(await screen.findByText(/1\. Manage employees/)).toBeInTheDocument(); expect(screen.getByText('1 / 3')).toBeInTheDocument(); fireEvent.click(screen.getByText('Mark them Yes')); fireEvent.click(await screen.findByText('Mark 1 employee')); await waitFor(() => expect(ep1.post.mock.calls[0].slice(0, 2)).toEqual(['/api/v2/payroll-dashboard-2/people/applicable', { structured: true, value: 'Yes' }]));
});
test('employees are filtered, marked together, viewed and edited; typing does not redraw the page', async () => {
  open('employees'); await screen.findByText('Ravi Das'); fireEvent.click(within(screen.getByRole('group', { name: 'Filter' })).getByText('Not decided')); expect(screen.queryByText('Asha Rao')).toBeNull(); fireEvent.click(within(screen.getByRole('table')).getAllByRole('checkbox')[1]); fireEvent.click(screen.getByRole('button', { name: 'Include in payroll' })); await waitFor(() => expect(ep1.post.mock.calls[0][1]).toEqual({ ids: ['u2'], value: 'Yes' }));
  fireEvent.click(within(screen.getByRole('group', { name: 'Filter' })).getByText('All employees')); fireEvent.click(await screen.findByText('Asha Rao')); await waitFor(() => expect(screen.getByRole('button', { name: 'Edit' })).toBeEnabled()); fireEvent.click(screen.getByRole('button', { name: 'Edit' })); const name = await screen.findByLabelText(/Employee Name/); expect(screen.getByLabelText(/Email/)).toBeDisabled(); const before = mockShell; fireEvent.change(name, { target: { value: '' } }); expect(mockShell).toBe(before);
  ep1.post.mockClear(); fireEvent.click(screen.getByText('Save employee')); expect(await screen.findByText('Enter the employee name')).toBeInTheDocument(); expect(ep1.post).not.toHaveBeenCalled(); fireEvent.change(name, { target: { value: 'Asha K Rao' } }); fireEvent.click(screen.getByText('Save employee')); await waitFor(() => expect(ep1.post.mock.calls[0][1]).toMatchObject({ id: 'u1', values: { name: 'Asha K Rao', department: 'Physics' } }));
});
