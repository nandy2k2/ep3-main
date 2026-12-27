import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ep1 from '../api/ep1';
import { FinanceDummyData, formErrors } from './FinanceDummyDataPage';

jest.mock('../api/ep1', () => jest.fn());
jest.mock('./MenuPageShell', () => ({ children }) => children);
jest.mock('./global1', () => ({ colid: 42, token: 'tok' }));
const info = { run: null, steps: [{ title: 'Step one', pages: 'P1' }, { title: 'Step two', pages: 'P2' }], programs: [{ program: 'BSc', programcode: 'BSC', students: 4 }], staff: [{ _id: 'e1', name: 'Asha', role: 'Faculty' }], own: { accounts: 0, vouchers: 0 }, years: { list: ['2026-27', '2025-26'], suggested: '2026-27' }, limit: { students: [3, 30], staff: [1, 5], programs: [1, 5] } };
const students = [1, 2, 3, 4].map(i => ({ _id: `s${i}`, name: `Student ${i}`, regno: `R${i}`, programcode: 'BSC' })), base = { _id: 'r1', tag: 'DUMMY1234', status: 'Running', financialyear: '2026-27', done: [], programs: [], createdBy: 'a@x.in' }, done = [{ title: 'Step one', message: 'One made' }, { title: 'Step two', message: 'Two made' }];
const finished = { ...base, status: 'Completed', done, result: { income: 900, expenditure: 700, surplus: 200, feespaid: 50, checks: [{ label: 'Trial balance', ok: true }], programs: [{ program: 'DUMMY BSc', students: 60, income: 900, cost: 700, perstudent: 11 }], counts: [{ label: 'Accounts', count: 33 }] } };
let calls;
const open = (extra = {}, reply = () => null) => { calls = []; let n = 0; ep1.mockImplementation(c => { const path = c.url.replace('/api/v2/finance-dummy-data', ''); calls.push({ ...c, path }); return reply(path) || Promise.resolve({ data: path === '/' ? { ...info, ...extra } : path === '/students' ? { students } : path === '/start' ? { run: base } : path.endsWith('/next') ? { run: ++n === 1 ? { ...base, done: done.slice(0, 1) } : finished } : { deleted: 300 } }); }); render(<MemoryRouter><FinanceDummyData /></MemoryRouter>); };
const click = name => fireEvent.click(screen.getByRole('button', { name })), start = () => calls.find(c => c.path === '/start');

test('new users and programs: generates step by step and shows the result', async () => {
  open(); expect(await screen.findByLabelText(/Use existing users/)).not.toBeChecked(); expect(screen.getByLabelText(/Use existing programs/)).not.toBeChecked(); click('Generate dummy data');
  expect(await screen.findByText('What to try next')).toBeInTheDocument(); expect(start().data).toEqual({ financialyear: '2026-27', existingusers: false, existingprograms: false, acknowledge: false, programcount: 3, studentcount: 10, staffcount: 3 });
  expect(calls.every(c => c.headers.Authorization === 'Bearer tok' && !JSON.stringify(c.data || {}).includes('colid'))).toBe(true); expect(screen.getByText('100%')).toBeInTheDocument(); expect(screen.getByText('Agrees')).toBeInTheDocument(); expect(screen.getByLabelText('Open Balance Sheet')).toHaveAttribute('href', '/fa-statements/balance-sheet');
});
test('wrong numbers are shown beside the field and nothing is sent', async () => {
  open(); fireEvent.change(await screen.findByLabelText(/New students/), { target: { value: '99' } }); click('Generate dummy data'); expect(screen.getByText('Enter a whole number from 3 to 30')).toBeInTheDocument(); expect(start()).toBeUndefined();
});
test('existing users: students are loaded, and the box must be ticked', async () => {
  open(); fireEvent.click(await screen.findByLabelText(/Use existing users/)); await waitFor(() => expect(screen.getByText('4 chosen. Type a name or reg no to find more.')).toBeInTheDocument());
  click('Generate dummy data'); expect(screen.getByText('Tick this box to go on')).toBeInTheDocument(); expect(start()).toBeUndefined();
  fireEvent.click(screen.getByLabelText(/I understand/)); click('Generate dummy data'); await waitFor(() => expect(start()).toBeTruthy()); expect(start().data).toMatchObject({ existingusers: true, acknowledge: true, students: ['s1', 's2', 's3', 's4'], staff: ['e1'] });
  await screen.findByText('What to try next');
});
test('own accounts need the confirmation, and students must be in a chosen program', () => {
  const f = { financialyear: '2026-27', existingusers: false, existingprograms: false, programcount: '3', studentcount: '10', staffcount: '2', programs: [], students: [], staff: [], acknowledge: false };
  expect(formErrors(f, info)).toEqual({}); expect(formErrors(f, { ...info, own: { accounts: 2, vouchers: 0 } })).toHaveProperty('acknowledge');
  expect(formErrors({ ...f, existingusers: true, existingprograms: true, acknowledge: true, programs: info.programs, staff: info.staff, students: [...students.slice(0, 3), { _id: 'x', name: 'Zed', programcode: 'BBA' }] }, info).students).toMatch(/Zed is not in/); expect(formErrors({ ...f, existingprograms: true }, info).programs).toMatch(/1 to 5/);
});
test('a failed step shows why, and delete needs the typed code', async () => {
  open({}, p => (p.endsWith('/next') ? Promise.resolve({ data: { run: { ...base, status: 'Failed', error: 'Step one: refused' } } }) : null)); await screen.findByLabelText(/Use existing users/); click('Generate dummy data'); expect(await screen.findByText('Step one: refused')).toBeInTheDocument();
  click('Delete dummy data'); click('Delete for good'); expect(screen.getByText('Type DUMMY1234 exactly')).toBeInTheDocument(); fireEvent.change(screen.getByLabelText(/Type DUMMY1234/), { target: { value: 'DUMMY1234' } }); click('Delete for good'); expect(await screen.findByText('Dummy data deleted (300 records).')).toBeInTheDocument();
});
