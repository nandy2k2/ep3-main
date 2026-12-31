import React from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ep1 from '../api/ep1';
import { MenuDummyData } from './MenuDummyDataPage';
jest.mock('../api/ep1', () => jest.fn());
jest.mock('./MenuPageShell', () => ({ children }) => children);
jest.mock('./global1', () => ({ colid: 42, token: 'tok' }));
const info = { run: null, steps: [{ title: 'Step one', pages: 'P1' }, { title: 'Step two', pages: 'P2' }], menus: [{ group: 'Menu Master', pages: 8 }, { group: 'Reports', pages: 1 }] };
const base = { _id: 'r1', tag: 'DEMO1234', status: 'Running', program: { program: 'BAMS dummy', programcode: 'DEMO1234-BAMS' }, step: 0, busy: 'idle', points: [0], resume: 0, done: [], createdBy: 'a@x.in', logins: [] }, done = [{ title: 'Step one', message: 'One made' }, { title: 'Step two', message: 'Two made' }];
const login = (id, name, role, regno, access) => ({ id, name, role, regno, email: `${id}@dummy.invalid`, password: `made-up-${id}`, active: true, tasks: access === undefined ? [] : [{ group: 'Menu Teacher', page: 'Admin attendance', path: '/onboarding/admin-attendance', access }] });
const finished = { ...base, status: 'Completed', step: 2, points: [0, 1], resume: null, done, logins: [login('t1', 'Teacher One', 'Faculty', '', false), login('s1', 'Student One', 'Student', 'R1')], result: { counts: [{ label: 'Homework', count: 2 }], examrecords: 10, marksheets: [{ seatno: 'S1', name: 'Student One', regno: 'R1', total: 50, max: 100, percentage: 50, result: 'Pass', status: 'Released' }], groups: [{ group: 'Menu Master', pages: [{ page: 'Class Entry', path: '/menu-master/class-entry', count: 3 }] }, { group: 'Reports', pages: [{ page: 'Student list', path: '/menu-reports/student-list', count: 5 }] }] } };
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
  open({ run: base }, true); fireEvent.click(await screen.findByRole('button', { name: 'Resume' })); expect(await screen.findByText('Step one: it broke')).toBeInTheDocument(); expect(screen.getByText('A step failed')).toBeInTheDocument();
  click('Delete dummy data'); click('Delete for good'); expect(screen.getByText('Type DEMO1234 exactly')).toBeInTheDocument(); expect(sent('/r1/delete')).toHaveLength(0); fireEvent.change(screen.getByLabelText(/Type DEMO1234/), { target: { value: 'DEMO1234' } }); click('Delete for good'); expect(await screen.findByText(/deleted \(300 records\)/)).toBeInTheDocument();
});

// The server side of a run that was cut off in step two.
const cutOff = (busy, extra = {}) => { calls = []; let now = { ...base, busy, step: 1, done: done.slice(0, 1), points: [0], resume: 0, ...extra };
  ep1.mockImplementation(async c => { const path = c.url.replace('/api/v2/menu-dummy-data', ''); calls.push({ ...c, path }); if (path.endsWith('/abort')) now = { ...now, busy: 'idle', status: 'Stopped', points: [0, 1], resume: 1 }; if (path.endsWith('/repeat')) now = { ...now, status: 'Running', step: c.data.step, done: done.slice(0, c.data.step) }; if (path.endsWith('/next')) now = now.done.length ? finished : { ...now, step: 1, done: done.slice(0, 1) }; return { data: path === '/' ? { ...info, run: now } : { run: now } }; });
  render(<MemoryRouter><MenuDummyData /></MemoryRouter>); return x => { now = { ...now, ...x }; }; };
test('a step cut off by a restart is aborted and resumed with one click', async () => {
  cutOff('stuck'); expect(await screen.findByText('A step was interrupted')).toBeInTheDocument(); expect(screen.getByText(/during step 2 of 2, Step two/)).toBeInTheDocument(); click('Abort and resume');
  expect(await screen.findByText('100%')).toBeInTheDocument(); expect(calls.map(c => c.path)).toEqual(['/', '/r1/abort', '/r1/repeat', '/r1/next']); expect(sent('/r1/repeat')[0].data).toEqual({ step: 1 });
});
test('steps to repeat are ticked with the steps after them, and only possible ones can be ticked', async () => {
  cutOff('stuck'); fireEvent.click(await screen.findByRole('button', { name: 'Choose steps' })); const box = await screen.findByRole('dialog'), step = n => within(box).getByRole('checkbox', { name: new RegExp(`^Step ${n}:`) }); expect(step(1)).not.toBeChecked(); expect(step(2)).toBeChecked();
  fireEvent.click(step(2)); fireEvent.click(within(box).getByRole('button', { name: 'Repeat steps' })); expect(within(box).getByText('Tick a step')).toBeInTheDocument(); expect(sent('/r1/repeat')).toHaveLength(0);
  fireEvent.click(step(1)); expect(step(2)).toBeChecked(); fireEvent.click(within(box).getByRole('button', { name: 'Repeat from step 1' })); expect(await screen.findByText('100%')).toBeInTheDocument(); expect(sent('/r1/repeat')[0].data).toEqual({ step: 0 }); expect(sent('/r1/next')).toHaveLength(2);
});
test('a finished run can be repeated, and an old run says why some steps cannot', async () => {
  open({ run: { ...finished, points: [0] } }); fireEvent.click(await screen.findByRole('button', { name: 'Repeat steps' })); const box = await screen.findByRole('dialog'); expect(within(box).getByRole('checkbox', { name: /^Step 2/ })).toBeDisabled(); expect(within(box).getByText(/only be repeated from step 1/)).toBeInTheDocument();
});
test('a step running elsewhere is watched until it is found to be cut off', async () => {
  jest.useFakeTimers(); try { const change = cutOff('busy'); expect(await screen.findByText('A step is running')).toBeInTheDocument(); expect(screen.queryByRole('button', { name: 'Resume' })).toBeNull(); expect(screen.getByRole('button', { name: 'Delete dummy data' })).toBeDisabled(); change({ busy: 'stuck' }); await act(async () => { jest.advanceTimersByTime(3100); }); await waitFor(() => expect(screen.getByText('A step was interrupted')).toBeInTheDocument()); } finally { jest.useRealTimers(); }
});
