import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import ep1 from '../api/ep1';
import templates from './onboardingTemplates.json';
import { getActiveMenuPages } from './MenuAccessControlPage';
import RoleAllocationPage, { fillPages, ruleErrors } from './RoleAllocationPage';
import UserAllocationPage, { allocationErrors } from './UserAllocationPage';
import { movedRule } from '../utils/movedPages';

let mockShell = 0;
jest.mock('./MenuPageShell', () => ({ __esModule: true, default: ({ children }) => { mockShell++; return <div>{children}</div>; } }));
jest.mock('../api/ep1', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
const box = () => within(screen.getByRole('dialog')), rules = { institutions: [{ colid: 9, name: 'City' }], roles: [{ name: 'Dean', users: 2, missing: ['City'] }, { name: 'HOD', users: 1, missing: [] }], rules: [{ _id: 'a', role: 'Dean', path: '/onboarding/exam-duty', title: 'Exam duty', menugroup: 'Onboarding', groupname: 'Onboarding', access: 'Allow' }] };
const users = { rows: [{ id: 'm1', name: 'Asha', username: 'asha@x.in', role: 'Faculty', targetusername: 'asha47@x.in', targetrole: 'Faculty', here: true, locked: '' }], unlinked: 1, targetroles: ['faculty'] };
beforeEach(() => { mockShell = 0; ep1.post.mockReset(); ep1.post.mockResolvedValue({ data: { message: 'Done' } }); ep1.get.mockReset(); ep1.get.mockImplementation(async u => ({ data: u.endsWith('/rules') ? rules : u.endsWith('/options') ? { institutions: [{ colid: 9, name: 'City', users: 1 }], roles: ['Faculty', 'HOD'] } : u.endsWith('/history') ? { rows: [] } : users })); });

test('the moved pages, the new group and the templates are in place', () => {
  const g = getActiveMenuPages(), paths = n => g.filter(x => x.group === n).flatMap(x => x.pages.map(p => `${p.path} ${p.title}`)), all = g.flatMap(x => x.pages.map(p => p.path));
  expect(paths('Menu System')).toEqual(expect.arrayContaining(['/menu-system/role-allocation Role allocation', '/menu-system/user-allocation User Allocation', '/onboarding/course-assessment Subject Entry', '/onboarding/teacher-subjects Teacher Subject']));
  expect(paths('Menu Master')).toEqual(expect.arrayContaining(['/menu-master/class-entry Class Entry', '/onboarding/practical-batch-new Practical batch new', '/syllabus-ayurveda Syllabus entry new', '/onboarding/exam-duty Exam duty']));
  for (const p of ['/onboarding/course-assessment', '/onboarding/teacher-subjects', '/onboarding/practical-batch-new', '/onboarding/exam-duty', '/syllabus-ayurveda', '/section-master']) expect(all.filter(x => x === p)).toHaveLength(1);
  for (const k of ['roleallocation', 'userallocation']) for (const s of templates[k].samples) expect(Object.keys(s)).toEqual(Object.keys(templates[k].headers));
  expect(movedRule(rules.rules[0])).toMatchObject({ menugroup: 'Menu Master', groupname: 'Menu Master' }); expect(movedRule({ ...rules.rules[0], groupname: 'My tools' }).groupname).toBe('My tools'); expect(movedRule({ path: '/x', menugroup: 'Onboarding' }).menugroup).toBe('Onboarding');
});
test('rules are checked and Excel rows get their page', () => {
  const v = { group: 'G', pages: [{ path: '/a' }], roles: ['Dean'], order: '', grouporder: '' }; expect(ruleErrors(v)).toEqual({}); expect(Object.keys(ruleErrors({ group: '', pages: [], roles: ['All'], order: '-1', grouporder: 'x' })).sort()).toEqual(['group', 'grouporder', 'order', 'pages', 'roles']);
  expect(fillPages([{ path: '/A ' }, { path: '/z', title: 'fake' }], [{ group: 'G', pages: [{ path: '/a', title: 'A' }] }])).toEqual([{ path: '/a', title: 'A', menugroup: 'G' }, { path: '/z', title: '', menugroup: '' }]);
  expect(allocationErrors({ place: {}, role: 'faculty', user: users.rows[0] }).role).toMatch(/already/); expect(allocationErrors({ place: {}, role: 'HOD', user: users.rows[0] })).toEqual({});
});
test('a new typed role is saved for the chosen pages without drawing the page again', async () => {
  render(<RoleAllocationPage />); await screen.findByText('Dean'); expect(screen.getByText('Missing in City')).toBeTruthy(); fireEvent.click(screen.getByRole('button', { name: 'Allocate pages' })); fireEvent.click(box().getByRole('button', { name: 'Save allocation' })); expect(box().getByText('Choose the menu group')).toBeTruthy(); expect(ep1.post).not.toHaveBeenCalled(); const shell = mockShell;
  fireEvent.mouseDown(box().getByLabelText('Menu group *')); fireEvent.click(await screen.findByRole('option', { name: 'Menu Students' })); fireEvent.mouseDown(box().getByLabelText('Pages *')); fireEvent.click(await screen.findByRole('option', { name: 'Select all pages' })); fireEvent.change(box().getByLabelText('Roles *'), { target: { value: 'Warden' } }); expect(mockShell).toBe(shell);
  fireEvent.click(box().getByRole('button', { name: 'Save allocation' })); await waitFor(() => expect(ep1.post).toHaveBeenCalledTimes(1)); expect(ep1.post.mock.calls[0][1]).toMatchObject({ roles: ['Warden'], access: 'Allow', everywhere: true, pages: [{ path: '/menu-students/fees-collection', menugroup: 'Menu Students' }] });
}, 20000);
test('a role is assigned after the changes are shown', async () => {
  render(<UserAllocationPage />); await screen.findByText('Assign a role'); fireEvent.click(screen.getByRole('button', { name: 'Assign role' })); expect(screen.getByText('Select the institution')).toBeTruthy();
  const pick = async (l, o) => { fireEvent.mouseDown(screen.getByLabelText(l)); fireEvent.click(await screen.findByRole('option', { name: o })); }; await pick('Linked institution *', /City/); await waitFor(() => expect(ep1.get.mock.calls.some(c => c[0].endsWith('/users'))).toBe(true)); await pick('User *', /Asha/); await pick('Role *', 'HOD');
  expect(screen.getByText('What will change')).toBeTruthy(); expect(screen.getByText(/will be created there/)).toBeTruthy(); fireEvent.click(screen.getByRole('button', { name: 'Assign role' })); await waitFor(() => expect(ep1.post).toHaveBeenCalledTimes(1)); expect(ep1.post.mock.calls[0][1]).toEqual({ colid: 9, id: 'm1', role: 'HOD' });
}, 20000);
