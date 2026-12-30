import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ep1 from '../api/ep1';
import { MenuDummyData } from './MenuDummyDataPage';
jest.mock('../api/ep1', () => jest.fn());
jest.mock('./MenuPageShell', () => ({ children }) => children);
jest.mock('./global1', () => ({ colid: 42, token: 'tok' }));
const info = { run: null, steps: [{ title: 'Step one', pages: 'P1' }, { title: 'Step two', pages: 'P2' }], menus: [{ group: 'Menu Master', pages: 8 }, { group: 'Reports', pages: 1 }] };
const base = { _id: 'r1', tag: 'DEMO1234', status: 'Running', program: { program: 'BAMS dummy', programcode: 'DEMO1234-BAMS' }, done: [], createdBy: 'a@x.in', logins: [] }, done = [{ title: 'Step one', message: 'One made' }, { title: 'Step two', message: 'Two made' }];
const login = (id, name, role, regno, access) => ({ id, name, role, regno, email: `${id}@dummy.invalid`, password: `made-up-${id}`, active: true, tasks: access === undefined ? [] : [{ group: 'Menu Teacher', page: 'Admin attendance', path: '/onboarding/admin-attendance', access }] });
const finished = { ...base, status: 'Completed', done, logins: [login('t1', 'Teacher One', 'Faculty', '', false), login('s1', 'Student One', 'Student', 'R1')], result: { counts: [{ label: 'Homework', count: 2 }], examrecords: 10, marksheets: [{ seatno: 'S1', name: 'Student One', regno: 'R1', total: 50, max: 100, percentage: 50, result: 'Pass', status: 'Released' }], groups: [{ group: 'Menu Master', pages: [{ page: 'Class Entry', path: '/menu-master/class-entry', count: 3 }] }, { group: 'Reports', pages: [{ page: 'Student list', path: '/menu-reports/student-list', count: 5 }] }] } };
let calls;
const open = (extra = {}, stop) => { calls = []; let n = 0; ep1.mockImplementation(async c => { const path = c.url.replace('/api/v2/menu-dummy-data', ''); calls.push({ ...c, path }); return { data: path === '/' ? { ...info, ...extra } : path === '/start' ? { run: base } : path.endsWith('/next') ? { run: stop ? { ...base, status: 'Failed', error: 'Step one: it broke' } : ++n === 1 ? { ...base, done: done.slice(0, 1) } : finished } : { deleted: 300 } }; }); render(<MemoryRouter><MenuDummyData /></MemoryRouter>); };
const click = name => fireEvent.click(screen.getByRole('button', { name })), sent = p => calls.filter(c => c.path === p);

test('needs the tick, then runs step by step and shows each menu with links', async () => {
  open(); expect(await screen.findByText('8 pages')).toBeInTheDocument(); expect(screen.getByText('1 page')).toBeInTheDocument(); click('Generate dummy data'); expect(screen.getByText('Tick this box to go on')).toBeInTheDocument(); expect(sent('/start')).toHaveLength(0);
  fireEvent.click(screen.getByRole('checkbox')); click('Generate dummy data'); expect(await screen.findByText('100%')).toBeInTheDocument(); expect(sent('/r1/next')).toHaveLength(2); expect(calls.every(c => c.headers.Authorization === 'Bearer tok' && !JSON.stringify(c.data || {}).includes('colid'))).toBe(true);
  click('Open Menu Master'); const box = await screen.findByRole('dialog'); expect(within(box).getByLabelText('Open Class Entry')).toHaveAttribute('href', '/menu-master/class-entry'); expect(within(box).getByText('3')).toBeInTheDocument();
});
test('passwords stay hidden until asked, and missing page access is named', async () => {
  open({ run: finished }); expect(await screen.findByText('t1@dummy.invalid')).toBeInTheDocument(); expect(screen.queryByText('made-up-t1')).toBeNull(); click('Show password of Teacher One'); expect(screen.getByText('made-up-t1')).toBeInTheDocument(); expect(screen.queryByText('made-up-s1')).toBeNull(); expect(screen.getByText(/Menu Teacher > Admin attendance/)).toBeInTheDocument();
});
test('a stopped run shows the reason, and deleting asks for the code', async () => {
  open({ run: base }, true); fireEvent.click(await screen.findByRole('button', { name: 'Continue' })); expect(await screen.findByText('Step one: it broke')).toBeInTheDocument(); expect(screen.queryByRole('button', { name: 'Continue' })).toBeNull();
  click('Delete dummy data'); click('Delete for good'); expect(screen.getByText('Type DEMO1234 exactly')).toBeInTheDocument(); expect(sent('/r1/delete')).toHaveLength(0); fireEvent.change(screen.getByLabelText(/Type DEMO1234/), { target: { value: 'DEMO1234' } }); click('Delete for good'); expect(await screen.findByText(/deleted \(300 records\)/)).toBeInTheDocument();
});
