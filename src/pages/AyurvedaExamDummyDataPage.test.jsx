import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ep1 from '../api/ep1';
import { AyurvedaExamDummyData, examinerErrors } from './AyurvedaExamDummyDataPage';

jest.mock('../api/ep1', () => jest.fn());
jest.mock('./MenuPageShell', () => ({ children }) => children);
jest.mock('./global1', () => ({ colid: 42, token: 'tok' }));
const staff = ['a', 'b', 'c', 'd'].map(x => ({ name: `Dr ${x.toUpperCase()}`, email: `${x}@x.in`, role: 'Faculty' })), students = [1, 2, 3, 4, 5].map(i => ({ name: `Student ${i}`, regno: `R${i}` }));
const steps = [{ title: 'Step one', pages: 'Page 1' }, { title: 'Step two', pages: 'Page 2' }], base = { _id: 'r1', tag: 'DUMMY1234', status: 'Running', program: { programcode: 'DUMMY1234-BAMS' }, done: [], logins: [], createdBy: 'a@x.in' };
const done = [{ title: 'Step one', message: 'One made' }, { title: 'Step two', message: 'Two made' }];
const finished = { ...base, status: 'Completed', done, result: { counts: [{ label: 'Barcodes', count: 1200 }], marksheets: [{ seatno: 'D-1', name: 'Student 1', regno: 'R1', total: 300, max: 580, percentage: 51.7, grace: 2, result: 'Pass', status: 'Released' }] }, logins: [{ who: 'Examiner 1', name: 'Dr A', email: 'a@x.in', role: 'Faculty', active: true, tasks: [{ group: 'Ayurveda Marks', page: 'Enter marks', path: '/ayurveda-marks/enter-marks', what: 'KS', access: true }, { group: 'Ayurveda Marks', page: 'Rechecking marks', path: '/ayurveda-marks/recheck-marks', what: 'PV', access: false }] }] };
let calls;
const open = (extra = {}, reply = () => null) => { calls = []; let n = 0; ep1.mockImplementation(c => { const path = c.url.replace('/api/v2/ayurveda-exam-dummy-data', ''); calls.push({ ...c, path }); const own = reply(path, c.data); if (own) return own; return Promise.resolve({ data: path === '/' ? { run: null, steps, staff, students, suggested: ['a@x.in', 'b@x.in', 'c@x.in'], ...extra } : path === '/start' ? { run: base } : path.endsWith('/next') ? { run: ++n === 1 ? { ...base, done: done.slice(0, 1) } : finished } : { deleted: 339 } }); }); render(<MemoryRouter><AyurvedaExamDummyData /></MemoryRouter>); };

test('three different examiners are required', () => { expect(examinerErrors([staff[0], { ...staff[0], email: 'A@x.in' }, null])).toEqual(['', 'Already chosen above', 'Choose examiner 3']); });
test('generates step by step, then shows progress, result and logins', async () => {
  open(); fireEvent.click(await screen.findByRole('button', { name: 'Generate dummy data' }));
  expect(await screen.findByText('Logins to try next')).toBeInTheDocument();
  expect(calls.find(c => c.path === '/start').data).toEqual({ examiners: ['a@x.in', 'b@x.in', 'c@x.in'] }); expect(calls.filter(c => c.path === '/r1/next')).toHaveLength(2);
  expect(calls.every(c => c.headers.Authorization === 'Bearer tok' && !JSON.stringify(c.data || {}).includes('colid'))).toBe(true);
  expect(screen.getByText('100%')).toBeInTheDocument(); expect(screen.getByText('One made')).toBeInTheDocument(); expect(screen.getByText('Released')).toBeInTheDocument();
  expect(screen.getByLabelText('Open Enter marks')).toHaveAttribute('href', '/ayurveda-marks/enter-marks'); expect(screen.getByText('No access')).toBeInTheDocument(); expect(screen.getByText(/Grant it in Menu access: Ayurveda Marks > Rechecking marks \(Faculty\)/)).toBeInTheDocument();
});
test('a failed step stops and shows why', async () => {
  open({}, path => (path.endsWith('/next') ? Promise.resolve({ data: { run: { ...base, status: 'Failed', error: 'Step one: refused' } } }) : null)); fireEvent.click(await screen.findByRole('button', { name: 'Generate dummy data' }));
  expect(await screen.findByText('Step one: refused')).toBeInTheDocument(); expect(calls.filter(c => c.path === '/r1/next')).toHaveLength(1);
});
test('too few students blocks generating; an interrupted run can continue', async () => {
  open({ students: students.slice(0, 2) }); expect(await screen.findByText(/Found 2\./)).toBeInTheDocument(); expect(screen.getByRole('button', { name: 'Generate dummy data' })).toBeDisabled();
});
test('continue picks up a paused run', async () => { open({ run: base }); fireEvent.click(await screen.findByRole('button', { name: 'Continue' })); expect(await screen.findByText('Final result')).toBeInTheDocument(); });
test('delete needs the typed code', async () => {
  open({ run: finished }); fireEvent.click(await screen.findByRole('button', { name: 'Delete dummy data' })); fireEvent.click(screen.getByRole('button', { name: 'Delete for good' }));
  expect(screen.getByText('Type DUMMY1234 exactly')).toBeInTheDocument(); expect(calls.some(c => c.path.endsWith('/delete'))).toBe(false);
  fireEvent.change(screen.getByLabelText(/Type DUMMY1234 to confirm/), { target: { value: 'DUMMY1234' } }); fireEvent.click(screen.getByRole('button', { name: 'Delete for good' }));
  expect(await screen.findByText('Dummy data deleted (339 records).')).toBeInTheDocument(); expect(calls.find(c => c.path === '/r1/delete').data).toEqual({ confirm: 'DUMMY1234' });
});
