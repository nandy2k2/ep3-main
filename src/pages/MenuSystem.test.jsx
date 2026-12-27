import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import ep1 from '../api/ep1';
import templates from './onboardingTemplates.json';
import { getActiveMenuPages } from './MenuAccessControlPage';
import EmployeeEntryNewPage, { entryErrors } from './EmployeeEntryNewPage';
import ManageUsersPage from './ManageUsersPage';
import { PasswordPage, RoleListNewPage, DbBackupNewPage } from './MenuSystemPages';
import AdmissionCategoryChangePage from './AdmissionCategoryChangePage';

let mockShell = 0;
Object.defineProperty(window, 'crypto', { configurable: true, value: { randomUUID: () => '00000000-0000-4000-8000-000000000000' } });
jest.mock('./MenuPageShell', () => ({ __esModule: true, default: ({ children }) => { mockShell++; return <div>{children}</div>; } }));
jest.mock('../api/ep1', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
const R = '/api/v2/menu-system', reply = map => url => { const k = url.slice(R.length); return map[k] ? Promise.resolve({ data: map[k] }) : Promise.reject(Error(`no ${k}`)); };
beforeEach(() => { mockShell = 0; ep1.get.mockReset(); ep1.post.mockReset(); });
const pick = async (label, option) => { const box = await screen.findByLabelText(label); fireEvent.mouseDown(box); fireEvent.click(await screen.findByRole('option', { name: option })); };

const places = [{ colid: 7, name: 'Main Campus', own: true }, { colid: 102, name: 'City Campus' }];
test('each institution needs its own valid username', () => {
  const v = { role: 'Faculty', department: 'Physics', designation: 'Professor', name: 'Asha', mobile: '9876543210', email: 'a@x.in', password: 'long-pass1' }, l = [{ colid: 7, name: 'Main Campus', email: 'a@x.in' }, { colid: 102, name: 'City Campus', email: 'A@x.in' }];
  expect(entryErrors(v, [], []).institutions).toBeTruthy(); expect(entryErrors(v, [7, 102], l)['login.102']).toMatch(/Same login/); expect(entryErrors(v, [7, 102], [l[0], { ...l[1], exists: 'a@x.in' }])['login.102']).toMatch(/Untick/); expect(entryErrors(v, [7, 102], [l[0], { ...l[1], email: 'a+102@x.in' }])).toEqual({});
});
test('an employee is submitted with one login for each ticked institution, and typing does not draw the page again', async () => {
  ep1.get.mockImplementation(reply({ '/entry/options': { roles: ['Faculty'], departments: ['Physics'], designations: ['Professor'], institutions: places } }));
  ep1.post.mockImplementation(reply({ '/entry/logins': { logins: [{ ...places[0], email: 'asha@x.in', exists: '' }, { ...places[1], email: 'asha+102@x.in', exists: '' }] }, '/entry/save': { message: 'ok', logins: [{ institution: 'Main Campus', email: 'asha@x.in' }] } }));
  render(<EmployeeEntryNewPage />); await pick('Role *', 'Faculty'); await pick('Department *', 'Physics'); await pick('Designation *', 'Professor'); const shell = mockShell;
  fireEvent.click(screen.getByRole('button', { name: 'Submit' })); expect(screen.getByText('Tick at least one institution')).toBeTruthy(); expect(ep1.post).not.toHaveBeenCalled();
  for (const [k, x] of [['Name *', 'Asha Rao'], ['Email *', 'asha@x.in'], ['Mobile *', '9876543210'], ['Password *', 'long-pass1']]) fireEvent.change(screen.getByLabelText(k), { target: { value: x } });
  fireEvent.click(screen.getByRole('button', { name: 'Tick all' })); expect(mockShell).toBe(shell); await screen.findByDisplayValue('asha+102@x.in'); fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
  await waitFor(() => expect(ep1.post.mock.calls.find(c => c[0] === `${R}/entry/save`)?.[1].logins).toEqual([{ colid: 7, email: 'asha@x.in' }, { colid: 102, email: 'asha+102@x.in' }])); await screen.findByText('Asha Rao added');
});
test('the password is greyed until Edit password is ticked, and only changes are saved', async () => {
  ep1.get.mockImplementation(reply({ '/users/roles': { roles: [{ role: 'Faculty', n: 2, on: 2 }] }, '/users': { rows: [{ _id: 'a', name: 'Asha', email: 'a@x.in', active: true, locked: '' }, { _id: 'b', name: 'Ravi', email: 'r@x.in', active: true, locked: 'Only a user with full access can change this account' }], count: 2, total: 2, on: 2 } }));
  ep1.post.mockImplementation(reply({ '/users/save': { message: '1 user saved', results: [{ id: 'a' }] } })); render(<ManageUsersPage />); fireEvent.mouseDown(await screen.findByLabelText('Role')); fireEvent.click(await screen.findByRole('option', { name: /Faculty/ })); window.confirm = jest.fn(() => true);
  const box = await screen.findByLabelText('Password of Asha'); expect(box.disabled).toBe(true); expect(screen.queryByLabelText('Edit password of Ravi')).toBeNull(); fireEvent.click(screen.getByLabelText('Edit password of Asha')); expect(box.disabled).toBe(false); expect(box.value).toBe(''); const shell = mockShell;
  fireEvent.change(box, { target: { value: 'abc' } }); expect(mockShell).toBe(shell); fireEvent.click(screen.getByRole('button', { name: 'Save Asha' })); expect(ep1.post).not.toHaveBeenCalled(); fireEvent.change(box, { target: { value: 'abcdef1' } }); fireEvent.click(screen.getByRole('button', { name: 'Save Asha' }));
  await waitFor(() => expect(ep1.post.mock.calls[0][1]).toEqual({ users: [{ id: 'a', password: 'abcdef1' }] })); await waitFor(() => expect(screen.getByLabelText('Password of Asha').disabled).toBe(true)); expect(window.confirm).not.toHaveBeenCalled();
});
test('a role in use keeps its name, and a repeated role is refused', async () => {
  ep1.get.mockImplementation(reply({ '/roles': { rows: [{ _id: 'a', name: 'Faculty', description: '', users: 3, pages: 5, used: true }, { _id: 'b', name: 'Guest', description: '', users: 0, pages: 0 }], missing: [] } })); render(<RoleListNewPage />);
  fireEvent.click(await screen.findByRole('button', { name: 'Edit Faculty' })); expect(screen.getByLabelText('Role *').disabled).toBe(true); expect(screen.queryByLabelText('Delete Faculty')).toBeNull(); fireEvent.click(screen.getByRole('button', { name: 'Cancel' })); await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  fireEvent.click(screen.getByRole('button', { name: 'Add role' })); fireEvent.change(screen.getByLabelText('Role *'), { target: { value: ' guest ' } }); fireEvent.click(screen.getByRole('button', { name: 'Save role' })); expect(screen.getByText('guest is already in the list')).toBeTruthy(); expect(ep1.post).not.toHaveBeenCalled();
});
test('the own password needs the current one and a good new one', async () => {
  ep1.post.mockResolvedValue({ data: { message: 'Password changed.' } }); render(<PasswordPage />); const set = (l, v) => fireEvent.change(screen.getByLabelText(l), { target: { value: v } }), go = () => fireEvent.click(screen.getByRole('button', { name: 'Change password' }));
  set('Current password', 'old-one'); set('New password', 'short'); set('New password again', 'short'); go(); expect(ep1.post).not.toHaveBeenCalled(); set('New password', 'better-pass1'); set('New password again', 'better-pass1'); go(); await screen.findByText('Password changed.'); expect(screen.getByLabelText('New password').value).toBe('');
});
test('the quota change shows both fees and saves only the new quota', async () => {
  const fees = { items: [{ feegroup: 'Academic', feeitem: 'Tuition', quota: 'Merit', amount: 100 }], total: 100, problem: '' };
  ep1.get.mockImplementation(reply({ '/quota/options': { groups: [{ academicyear: '2026-27', program: 'BBA Honours', programcode: 'BBA', semester: '1', n: 1 }], quotas: ['Merit', 'Management'] }, '/quota/students': { rows: [{ _id: 's', name: 'Asha', regno: 'R1', quota: 'Merit' }] }, '/quota/student': { student: { _id: 's', name: 'Asha', regno: 'R1', quota: 'Merit', semester: '1', programcode: 'BBA' }, fees, totals: { amount: 100, paid: 40, balance: 60 }, ledger: [], log: [], fingerprint: 'f' }, '/quota/preview': { ...fees, total: 150 } }));
  ep1.post.mockImplementation(reply({ '/quota/save': { message: 'Quota changed' } })); render(<AdmissionCategoryChangePage />); await pick('Academic year *', '2026-27'); await pick('Program *', 'BBA Honours (BBA)'); expect(screen.getByLabelText('Program code').value).toBe('BBA'); await pick('Semester *', '1'); await waitFor(() => expect(screen.getByLabelText('Student *').disabled).toBe(false)); await pick('Student *', /Asha/);
  await pick('New quota *', 'Management'); await screen.findByText(/The new fee is .*50.* more/); fireEvent.click(screen.getByRole('button', { name: 'Save' })); await waitFor(() => expect(ep1.post.mock.calls[0][1]).toMatchObject({ id: 's', quota: 'Management', fingerprint: 'f' }));
});
test('the backup page downloads the ZIP once', async () => {
  URL.createObjectURL = jest.fn(() => 'blob:x'); URL.revokeObjectURL = jest.fn(); ep1.post.mockResolvedValue({ data: new Blob(['zip']), headers: { 'content-disposition': 'attachment; filename="b.zip"' } }); render(<DbBackupNewPage />); fireEvent.click(screen.getByRole('button', { name: 'Download backup' })); expect(await screen.findByText('b.zip')).toBeTruthy(); expect(ep1.post).toHaveBeenCalledTimes(1);
});
test('the pages are in Menu System and the templates fit the uploads', () => {
  expect(getActiveMenuPages().filter(g => g.group === 'Menu System').flatMap(g => g.pages.map(p => p.path)).sort()).toEqual(['employee-entry', 'manage-users', 'roles', 'password', 'admission-category-change', 'db-backup', 'role-allocation', 'user-allocation'].map(p => `/menu-system/${p}`).concat('/onboarding/course-assessment', '/onboarding/teacher-subjects').sort());
  for (const k of ['menuemployees', 'menuusers', 'menuroles', 'menuquota']) for (const s of templates[k].samples) expect(Object.keys(s)).toEqual(Object.keys(templates[k].headers));
});
