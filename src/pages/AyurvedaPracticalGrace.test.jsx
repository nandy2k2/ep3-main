/* eslint-disable testing-library/no-node-access */
import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ep1 from '../api/ep1';
import { saveWorkbook } from './AyurvedaExamUi';
import { marksheetHtml } from './AyurvedaExamPrint';
import { PracticalAllocationPage, practicalErrors, PracticalMarksPage, practicalTaken } from './AyurvedaPractical';
import { ApplyGracePage, graceError, GraceRulesPage } from './AyurvedaGrace';
import { PreExamMarksPage } from './PreExamAyurvedaMarks';

jest.mock('../api/ep1', () => jest.fn());
jest.mock('./MenuPageShell', () => ({ children }) => children);
jest.mock('./global1', () => ({ colid: 42, token: 'tok', user: 'a@test', name: 'Asha' }));
jest.mock('./AyurvedaExamUi', () => ({ ...jest.requireActual('./AyurvedaExamUi'), saveWorkbook: jest.fn() }));

const exam = { _id: 'e1', examname: 'Winter', examcode: 'W26', academicyear: '2025-26', program: 'Ayurveda', programcode: 'BAMS', semester: '1', startdate: '2026-05-01', enddate: '2026-05-20' };
const course = { course: 'Kriya Practical', coursecode: 'KP', coursetype: 'Practical', deliverytype: 'Compulsory', papers: [], students: 2, order: null, elsewhere: false };
const students = [{ studentid: 's1', seatno: 'W1', regno: 'R1', name: 'Asha' }, { studentid: 's2', seatno: 'W2', regno: 'R2', name: 'Bala' }], staff = [{ name: 'Dr A', email: 'a@x.in' }, { name: 'Dr B', email: 'b@x.in' }];
let calls;
const open = (node, extra, search = '?ay=2025-26&exam=e1&course=KP') => {
  calls = [];
  ep1.mockImplementation(c => { calls.push(c); const path = c.url.replace(/^\/api\/v2\/(post|pre)-exam-ayurveda\/[^/]+/, '').replace(/\?.*$/, ''); return Promise.resolve({ data: extra(path, c.data) || (path === '/options' ? { academicyears: ['2025-26'] } : path === '/exams' ? { exams: [exam] } : path.endsWith('/courses') ? { exam, courses: [course] } : {}) }); });
  return render(<MemoryRouter initialEntries={[`/x${search}`]}>{node}</MemoryRouter>);
};
const posts = part => calls.filter(c => c.url.includes(part) && c.method === 'post'), pick = async (label, text) => { const box = screen.getByLabelText(label); fireEvent.mouseDown(box); fireEvent.change(box, { target: { value: text } }); fireEvent.click(await screen.findByRole('option', { name: new RegExp(text) })); };

test('practical allocation rules: overlaps between examiners and required fields', () => {
  const rows = [{ key: 'a', slot: 1, email: 'a@x.in', name: 'Dr A', students: ['s1'] }, { key: 'b', slot: 2, email: 'A@x.in', name: 'Dr A', students: ['s1'] }], form = { startdate: '2026-05-01', enddate: '2026-05-02', passpercent: '50', max1: '50', max2: '', method: 'add', rows };
  expect(practicalTaken(rows, rows[1])).toEqual({ s1: 'Dr A is already the external examiner' });
  expect(Object.keys(practicalErrors(form)).sort()).toEqual(['max2', 'studentsa', 'studentsb']);
  expect(practicalErrors({ ...form, enddate: '2026-04-01', max1: '1.2', rows: [] })).toEqual({ enddate: 'Cannot be before the start date', max1: 'Use whole or half marks', rows: 'Add the external examiner' });
});
test('practical allocation: inline errors block saving, then examiner and students are sent', async () => {
  open(<PracticalAllocationPage />, p => (p.endsWith('/practicals') ? { exam, courses: [course] } : p.endsWith('/course/KP/practical') ? { exam, course, students, staff, order: null, marked: {} } : null));
  fireEvent.click(await screen.findByRole('button', { name: 'Allocate KP' })); await screen.findByLabelText('External examiner *');
  fireEvent.click(screen.getByRole('button', { name: 'Save allocation' })); expect(screen.getByText('Choose the examiner')).toBeInTheDocument(); expect(screen.getByText('Select at least one student')).toBeInTheDocument(); expect(posts('/practical')).toHaveLength(0);
  fireEvent.change(screen.getByLabelText('Marks entry from *'), { target: { value: '2026-05-01' } }); fireEvent.change(screen.getByLabelText('Marks entry until *'), { target: { value: '2026-05-10' } }); fireEvent.change(screen.getByLabelText('Maximum marks *'), { target: { value: '50' } });
  await pick('External examiner *', 'Dr A'); fireEvent.click(screen.getByRole('button', { name: 'Select all free (2)' })); fireEvent.click(screen.getByLabelText('Student R2'));
  fireEvent.click(screen.getByRole('button', { name: 'Save allocation' }));
  await waitFor(() => expect(posts('/practical')[0].data.data).toEqual({ startdate: '2026-05-01', enddate: '2026-05-10', passpercent: 50, max1: 50, max2: null, method: 'average', examiners: [{ slot: 1, email: 'a@x.in', students: ['s1'] }] }));
  expect(await screen.findByText(/Students of Kriya Practical allocated/)).toBeInTheDocument();
});
const job = { ...exam, _id: 'j1', course: 'Kriya Practical', coursecode: 'KP', role: 'External', maxmarks: 50, startdate: '2026-05-01', enddate: '2099-05-10', students: 2, entered: 0, submitted: false, open: true };
test('practical marks entry: opens my course, checks the maximum and saves the latest marks', async () => {
  open(<PracticalMarksPage />, p => (p === '/practical/mine' ? { jobs: [job] } : p === '/practical/j1' ? { job, students, sheet: { maxmarks: 50, entries: {}, submitted: false, revision: 0 } } : p.endsWith('/save') ? { revision: 1, submitted: false } : null), '');
  fireEvent.click(await screen.findByRole('button', { name: /Kriya Practical/ })); fireEvent.click(await screen.findByRole('button', { name: 'R1 Present' })); fireEvent.click(screen.getByRole('button', { name: 'R2 Absent' }));
  const box = screen.getByLabelText('Marks R1'); fireEvent.change(box, { target: { value: '60' } }); expect(screen.getByText('Maximum is 50')).toBeInTheDocument(); expect(screen.getByLabelText('Maximum marks *')).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: /Save draft/ })); expect(posts('/save')).toHaveLength(0);
  fireEvent.change(box, { target: { value: '41' } }); fireEvent.click(screen.getByRole('button', { name: /Save draft/ }));
  await waitFor(() => expect(posts('/save')[0].data).toEqual({ revision: 0, submit: false, maxmarks: 50, entries: { s1: { status: 'Present', marks: 41 }, s2: { status: 'Absent', marks: null } } }));
  fireEvent.click(screen.getByRole('button', { name: 'Excel template' })); expect(saveWorkbook.mock.calls[0][0][0].rows[0]).toEqual(['Seat no', 'Student', 'Reg no', 'Roll no', 'Attendance', 'Marks']);
});
test('practical marks entry is read only outside the dates, and in Pre Exam once allocated', async () => {
  const view = open(<PracticalMarksPage />, p => (p === '/practical/j1' ? { job: { ...job, open: false }, students, sheet: { maxmarks: 50, entries: {}, submitted: false, revision: 0 } } : null), '?job=j1');
  expect(await screen.findByText(/Marks entry is open from/)).toBeInTheDocument(); expect(screen.queryByRole('button', { name: /Save draft/ })).toBeNull(); expect(screen.getByRole('button', { name: 'R1 Present' })).toBeDisabled(); view.unmount();
  open(<PreExamMarksPage page="practical-marks" />, p => (p.endsWith('/marks/KP') ? { exam, course, students, allocated: true, sheet: { maxmarks: 50, entries: {}, submitted: true, revision: 1 } } : null));
  const list = await screen.findByLabelText('Course *'); fireEvent.mouseDown(list); fireEvent.click(await screen.findByRole('option', { name: /Kriya Practical/ }));
  expect(await screen.findByText(/allocated to examiners on Ayurveda Practical/)).toBeInTheDocument(); expect(screen.queryByRole('button', { name: 'Reopen' })).toBeNull();
});
test('grace rules: course popup validates, sends all rules, and the overall limit is saved', async () => {
  const rule = { courses: [{ coursecode: 'KS', course: 'Kriya', max: 3 }], overall: null, revision: 2 };
  open(<GraceRulesPage />, p => (p.endsWith('/grace-rules') ? { exam, courses: [course, { course: 'Kriya', coursecode: 'KS' }], rule, applied: [{ coursecode: 'KS', students: 1, marks: 2 }] } : null));
  expect(await screen.findByRole('button', { name: 'Delete rule of KS' })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'Add course rule' })); fireEvent.click(screen.getByRole('button', { name: 'Save rule' })); expect(screen.getByText('Enter the maximum grace marks')).toBeInTheDocument(); expect(posts('/grace-rules')).toHaveLength(0);
  await pick('Course *', 'Kriya Practical'); expect(screen.getByLabelText('Course code')).toHaveValue('KP'); fireEvent.change(screen.getByLabelText('Maximum grace marks in this course *'), { target: { value: '5' } }); fireEvent.click(screen.getByRole('button', { name: 'Save rule' }));
  await waitFor(() => expect(posts('/grace-rules')[0].data).toEqual({ revision: 2, courses: [{ coursecode: 'KS', max: 3 }, { coursecode: 'KP', max: 5 }], overall: null })); await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  fireEvent.click(screen.getByRole('button', { name: 'Set overall limit' })); fireEvent.change(screen.getByLabelText(/Maximum total grace marks/), { target: { value: '8' } }); fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(posts('/grace-rules')[1].data.overall).toBe(8));
});
const g = (n, original, x) => ({ studentid: `s${n}`, seatno: `W${n}`, regno: `R${n}`, name: `S${n}`, external: original, internal: null, original, max: 100, pass: 50, result: original === null ? 'Pending' : original >= 50 ? 'Pass' : 'Fail', ready: original !== null, suggested: 0, limit: 5, used: 0, grace: null, stale: false, ...x });
test('grace marks: messages for each limit', () => {
  const rule = { max: 5 }; expect(graceError('6', g(1, 46), rule, null)).toBe('Course limit is 5'); expect(graceError('4', g(1, 46, { limit: 1, used: 3 }), rule, 4)).toBe('Overall limit: 1 left'); expect(graceError('3', g(1, 98, { limit: 2 }), rule, null)).toBe('Maximum is 2'); expect(graceError('1.2', g(1, 46), rule, null)).toBe('Use whole or half marks'); expect(graceError('', g(1, 46), rule, null)).toBe('');
});
test('apply grace: suggestion is filled in, can be changed, and only the edited row is redrawn before saving', async () => {
  const rows = [g(1, 46, { suggested: 4 }), g(2, 60), g(3, null), ...Array.from({ length: 200 }, (_, i) => g(i + 10, 70))];
  open(<ApplyGracePage />, (p, d) => (p.endsWith('/grace') ? (d ? { students: 1, marks: 4.5 } : { exam, course, rule: { max: 5 }, overall: null, revision: 0, updatedAt: null, rows }) : null));
  const box = await screen.findByLabelText('Grace marks R1'); expect(box).toHaveValue('4'); expect(screen.getByTestId('final-R1')).toHaveTextContent('50'); expect(screen.getByLabelText('Grace marks R3')).toBeDisabled(); expect(screen.getByText(/unsaved grace marks/)).toBeInTheDocument();
  const before = calls.length, touched = new Set(), watch = new MutationObserver(l => l.forEach(m => { const tr = (m.target.nodeType === 1 ? m.target : m.target.parentElement).closest('tbody tr'); if (tr) touched.add(tr); })); watch.observe(document.querySelector('tbody'), { subtree: true, childList: true, characterData: true, attributes: true });
  fireEvent.change(box, { target: { value: '9' } }); expect(screen.getByText('Course limit is 5')).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'Save grace marks' })); expect(screen.getByText('Correct the grace marks of R1')).toBeInTheDocument();
  fireEvent.change(box, { target: { value: '4.5' } }); await waitFor(() => expect(screen.getByTestId('final-R1')).toHaveTextContent('50.5')); expect(touched.size).toBe(1); expect(calls).toHaveLength(before); watch.disconnect();
  fireEvent.click(screen.getByRole('button', { name: 'Save grace marks' })); fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(posts('/grace')[0].data.entries.s1).toEqual({ grace: 4.5, original: 46 })); expect(posts('/grace')[0].data.entries.s3).toBeUndefined(); expect(await screen.findByText(/Grace marks saved: 1 student/)).toBeInTheDocument();
});
test('apply grace needs a rule, and the marksheet marks grace with a star', async () => {
  open(<ApplyGracePage />, p => (p.endsWith('/grace') ? { exam, course, rule: null, overall: null, revision: 0, rows: [g(1, 46)] } : null));
  expect(await screen.findByText(/no grace rule/)).toBeInTheDocument(); expect(screen.getByRole('button', { name: 'Save grace marks' })).toBeDisabled();
  const html = marksheetHtml({ exam: {}, program: 'P', programcode: 'B', semester: '1', issued: '2026-05-01', sheets: [{ name: 'A', regno: 'R1', max: 100, total: 50, percentage: 50, result: 'Pass', failed: [], subjects: [{ coursecode: 'KP', course: 'K', max: 100, pass: 50, obtained: 50, grace: 4, result: 'Pass', external: 46, internal: null }] }] });
  expect(html).toContain('50*'); expect(html).toContain('Includes grace marks: KP +4');
});
