import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import ep1 from '../api/ep1';
import { getActiveMenuPages } from './MenuAccessControlPage';
import Page, { printDoc, totalsOf } from './ExamrollPaidReport2Page';
let mockShell = 0;
jest.mock('./MenuPageShell', () => ({ __esModule: true, default: ({ children }) => { mockShell++; return <div>{children}</div>; } }));
jest.mock('../api/ep1', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
const S = (regno, student, status, more) => ({ regno, student, status, email: `${regno}@x.in`, phone: '', section: 'A', photo: '', program: 'BSc', programcode: 'BSC', semester: '1', regulation: 'R26', fee: 0, paid: 0, concession: 0, balance: 0, onroll: true, form: false, courses: ['C1'], barred: 0, notes: [], examtype: '', submittedat: null, ...more });
const exam = { academicyear: '2026-27', examcode: 'W26', exam: 'Winter exam', type: 'Regular' }, students = [S('1', 'Asha', 'Paid', { fee: 500, paid: 500, form: true }), S('2', 'Bala', 'Partly paid', { fee: 500, paid: 200, balance: 300, form: true }), S('3', 'Chitra', 'Not on exam roll', { onroll: false, courses: [], semester: '2', email: '' })];
const senders = [{ id: 'm1', mode: 'smtp', label: 'Email settings: Office' }];
jest.setTimeout(30000);
beforeEach(() => { mockShell = 0; ep1.post.mockReset(); ep1.get.mockReset(); ep1.get.mockImplementation(async url => ({ data: /options$/.test(url) ? { exams: [exam, { ...exam, exam: 'Old exam', examcode: 'O', academicyear: '2025-26' }], senders } : /student$/.test(url) ? { rolls: [], forms: [], barred: [], fees: [], otherfees: [] } : { exam, students, courses: [{ coursecode: 'C1', course: 'Physics', coursetype: 'Theory' }], warnings: [], statuses: [] } })); });
const start = async () => { render(<Page />); fireEvent.click(await screen.findByRole('button', { name: 'Open Winter exam W26' })); await screen.findByRole('button', { name: 'Open Asha 1' }); };
test('totals and print', () => { const t = totalsOf(students); expect([t.n, t.paid, t.balance, t.offroll, t.count.Paid]).toEqual([3, 700, 300, 1, 1]); const d = printDoc({ ...exam, exam: '<b>x' }, students, 'All'); expect(d).toContain('&lt;b&gt;x'); expect(d).toContain('Chitra'); });
test('choosing an exam shows every student; status, class and search narrow the list', async () => {
  render(<Page />); expect(await screen.findByRole('button', { name: 'Open Winter exam W26' })).toBeTruthy(); expect(screen.queryByText('Old exam')).toBeNull(); fireEvent.click(screen.getByRole('button', { name: 'Open Winter exam W26' })); await screen.findByRole('button', { name: 'Open Asha 1' }); expect(screen.getByRole('button', { name: 'Open Chitra 3' })).toBeTruthy(); const shell = mockShell;
  fireEvent.click(screen.getByRole('button', { name: 'Not on exam roll (1)' })); expect(screen.queryByRole('button', { name: 'Open Asha 1' })).toBeNull(); fireEvent.click(screen.getByRole('button', { name: 'Clear filters' })); fireEvent.click(screen.getByRole('button', { name: 'BSc, semester 1 (2)' })); expect(screen.queryByRole('button', { name: 'Open Chitra 3' })).toBeNull(); fireEvent.change(screen.getByLabelText('Search name, enrollment no, phone or email'), { target: { value: 'bal' } });
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Open Asha 1' })).toBeNull()); expect(screen.getByRole('button', { name: 'Open Bala 2' })).toBeTruthy(); expect(mockShell).toBe(shell);
});
test('a student opens with the reasons, and a course opens its students', async () => {
  await start(); fireEvent.click(screen.getByRole('button', { name: 'Open Chitra 3' })); await screen.findByText('The student is not on the exam roll.'); expect(screen.getByRole('button', { name: 'Email this student' }).disabled).toBe(true); fireEvent.click(within(screen.getByRole('dialog')).getAllByRole('button', { name: 'Close' })[0]); await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  fireEvent.click(screen.getByRole('button', { name: 'By course' })); fireEvent.click(screen.getByRole('button', { name: 'Students of Physics' })); expect(screen.getByText('Course C1')).toBeTruthy(); expect(screen.queryByText('Chitra')).toBeNull();
});
test('selected students are emailed after the checks', async () => {
  await start(); fireEvent.click(screen.getByRole('button', { name: 'List' })); fireEvent.click(screen.getByRole('checkbox', { name: 'Select Bala' })); fireEvent.click(screen.getByRole('button', { name: 'Email selected' })); const box = within(screen.getByRole('dialog')); fireEvent.change(box.getByLabelText('Subject *'), { target: { value: ' ' } }); fireEvent.click(box.getByRole('button', { name: 'Send to 1' })); expect(box.getByText('Enter the subject')).toBeTruthy(); expect(ep1.post).not.toHaveBeenCalled();
  fireEvent.change(box.getByLabelText('Subject *'), { target: { value: 'Fee' } }); ep1.post.mockResolvedValue({ data: { sent: 1, failed: 0, results: [{ regno: '2', status: 'Sent' }] } }); fireEvent.click(box.getByRole('button', { name: 'Send to 1' })); await box.findByText(/Finished: 1 sent/); expect(ep1.post.mock.calls[0][1]).toMatchObject({ regnos: ['2'], examcode: 'W26', configid: 'm1', mode: 'smtp', subject: 'Fee' });
});
test('paid students can be left out of a reminder', async () => {
  await start(); fireEvent.click(screen.getByRole('button', { name: 'Email all (3)' })); const box = within(screen.getByRole('dialog')); expect(box.getByRole('button', { name: 'Send to 2' })).toBeTruthy(); fireEvent.click(box.getByRole('button', { name: 'Leave them out' })); expect(box.getByText(/1 student left out/)).toBeTruthy(); expect(box.getByRole('button', { name: 'Send to 1' })).toBeTruthy();
});
test('the page is once in the menu, next to the original', () => { const g = getActiveMenuPages().filter(x => x.pages.some(p => p.path === '/conduct-exam-examroll-paid-report-2')); expect(g.map(x => x.group)).toEqual(['Conduct Examination']); });
