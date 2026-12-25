import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ep1 from '../api/ep1';
import { saveWorkbook } from './AyurvedaExamUi';
import { printHtml } from './AyurvedaExamPrint';
import { examErrors, parseScheduleSheet, PreExamCreatePage, PreExamSchedulePage, scheduleErrors } from './PreExamAyurvedaSetup';
import { examFormsHtml, PreExamConfirmPage, PreExamFormEntryPage, PreExamFormPrintPage } from './PreExamAyurvedaStudents';

jest.mock('../api/ep1', () => jest.fn());
jest.mock('./global1', () => ({ colid: 42, token: 'tok', user: 'a@test', name: 'Asha' }));
jest.mock('xlsx', () => {
  function noop() { return undefined; }
  function empty() { return {}; }
  function list() { return []; }
  return { utils: { book_new: empty, aoa_to_sheet: empty, book_append_sheet: noop, sheet_to_json: list }, writeFile: noop, read: empty };
});
jest.mock('./AyurvedaExamUi', () => { const actual = jest.requireActual('./AyurvedaExamUi'); return { ...actual, saveWorkbook: jest.fn() }; });
jest.mock('./AyurvedaExamPrint', () => { const actual = jest.requireActual('./AyurvedaExamPrint'); return { ...actual, printHtml: jest.fn(), downloadPdf: jest.fn() }; });

const exam = { _id: 'e1', examname: 'First Prof BAMS Winter', academicyear: '2025-26', program: 'Bachelor of Ayurvedic Medicine and Surgery', programcode: 'BAMS', semester: '1', startdate: '2026-05-01', enddate: '2026-05-20', minattendance: 75, revision: 0, scheduled: 2, roll: 3, approved: 1 };
const options = { types: ['Paper 1', 'Paper 2', 'Paper 3', 'Paper 4', 'Practical'], programs: [{ programcode: 'BAMS', program: 'Bachelor of Ayurvedic Medicine and Surgery' }], semesters: ['1', '2'], academicyears: ['2025-26'], today: '2026-04-01' };
const courses = [{ course: 'Kriya Sharira', coursecode: 'KS' }, { course: 'Rachana Sharira', coursecode: 'RS' }];
let calls;
function mockApi(handler) {
  calls = [];
  ep1.mockImplementation(config => { calls.push(config); const path = config.url.replace(/^\/api\/v2\/pre-exam-ayurveda\//, '').replace(/\?.*$/, ''); return Promise.resolve({ data: handler(path, config.data) || {} }); });
}
const common = (page, extra) => (path, data) => (path === `${page}/options` ? options : path === `${page}/exams` ? { exams: [exam] } : extra(path, data));
const ui = (node, url) => render(<MemoryRouter initialEntries={[url]}>{node}</MemoryRouter>);

test('client rules mirror the server: exam dates, academic year, schedule window and Excel headings', () => {
  const ok = { examname: 'Winter', academicyear: '2025-26', program: 'BAMS', programcode: 'BAMS', semester: '1', startdate: '2026-05-01', enddate: '2026-05-20', minattendance: '75' };
  expect(examErrors(ok)).toEqual({});
  expect(examErrors({ ...ok, academicyear: '2025-27', enddate: '2026-04-01', minattendance: '101' })).toEqual({ academicyear: 'Use the form 2025-26', enddate: 'Cannot be before the start date', minattendance: '0 to 100' });
  expect(scheduleErrors({ coursecode: 'KS', type: 'Paper 1', examdate: '2026-05-21', examtime: '10:00', percentage: '0' }, exam)).toEqual({ examdate: 'Between 01 May 2026 and 20 May 2026', percentage: 'More than 0, at most 100' });
  expect(scheduleErrors({ coursecode: 'KS', type: 'Paper 1', examdate: '2026-05-04', examtime: '10:00', examendtime: '09:00', percentage: '50' }, exam)).toEqual({ examendtime: 'Must be after the exam time' });
  expect(parseScheduleSheet([['Course code', 'Type', 'Exam date', 'Exam time', 'End time', 'Percentage'], ['KS', 'Paper 1', '2026-05-02', '10:00', '13:00', 50]]).rows[0]).toMatchObject({ examtime: '10:00', examendtime: '13:00', percentage: 50 });
  expect(parseScheduleSheet([['Course code', 'Type'], ['KS', 'Paper 1']]).error).toMatch(/Missing column\(s\): examdate, examtime, percentage/);
  expect(parseScheduleSheet([['Course code', 'Course name', 'Type', 'Exam date', 'Exam time', 'Percentage'], ['KS', 'Kriya', 'Paper 1', '2026-05-02', '10:00', 50], ['', '', '', '', '', '']]).rows).toEqual([{ row: 2, coursecode: 'KS', type: 'Paper 1', examdate: '2026-05-02', examtime: '10:00', percentage: 50 }]);
});

test('create exam: cards, inline validation, then save with program code filled from the program', async () => {
  let saved = null;
  mockApi((path, data) => (path === 'create-exam/options' ? options : path === 'create-exam/exams' ? { exams: [exam] } : path === 'create-exam/exam/save' ? ((saved = data), { exam }) : null));
  ui(<PreExamCreatePage />, '/pre-exam-ayurveda/create-exam');
  expect(await screen.findByText('First Prof BAMS Winter')).toBeInTheDocument();
  expect(screen.getAllByText('Upcoming')).toHaveLength(2);
  expect(screen.getByRole('button', { name: 'Delete First Prof BAMS Winter' })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'New exam' }));
  const dialog = screen.getByRole('dialog');
  fireEvent.click(within(dialog).getByRole('button', { name: 'Create exam' }));
  expect(within(dialog).getByText('Fix 6 field(s) to save')).toBeInTheDocument();
  expect(saved).toBeNull();
  fireEvent.change(within(dialog).getByLabelText('Exam name *'), { target: { value: 'Summer exam' } });
  fireEvent.change(within(dialog).getByLabelText('Program *'), { target: { value: 'Ayurvedic' } });
  fireEvent.click(await screen.findByRole('option', { name: /Bachelor of Ayurvedic/ }));
  fireEvent.change(within(dialog).getByLabelText('Semester *'), { target: { value: '2' } });
  fireEvent.change(within(dialog).getByLabelText('Exam start date *'), { target: { value: '2026-06-10' } });
  fireEvent.change(within(dialog).getByLabelText('Exam end date *'), { target: { value: '2026-06-01' } });
  expect(within(dialog).getByText('Cannot be before the start date')).toBeInTheDocument();
  fireEvent.change(within(dialog).getByLabelText('Exam end date *'), { target: { value: '2026-06-20' } });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Create exam' }));
  await waitFor(() => expect(saved).not.toBeNull());
  expect(saved.data).toEqual({ examname: 'Summer exam', examcode: '', academicyear: '2025-26', program: 'Bachelor of Ayurvedic Medicine and Surgery', programcode: 'BAMS', semester: '2', startdate: '2026-06-10', enddate: '2026-06-20', minattendance: 75 });
  expect(calls.every(c => !/colid/.test(JSON.stringify(c.data || {})))).toBe(true);
});

test('exam schedule: pick exam, see papers by day, block clashes in the popup and download the template', async () => {
  let saved = null;
  const rows = [{ _id: 'x1', coursecode: 'KS', course: 'Kriya Sharira', type: 'Paper 1', examdate: '2026-05-04', examtime: '10:00', percentage: 60, revision: 0 }];
  mockApi(common('schedule', (path, data) => (path === 'schedule/exam/e1/schedule' ? { exam, rows, courses } : path === 'schedule/exam/e1/schedule/save' ? ((saved = data), {}) : null)));
  ui(<PreExamSchedulePage />, '/pre-exam-ayurveda/schedule?ay=2025-26&exam=e1');
  expect(await screen.findByText('Kriya Sharira')).toBeInTheDocument();
  expect(screen.getByText('10:00 AM')).toBeInTheDocument();
  expect(screen.getByText('1/2')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Excel template' }));
  expect(saveWorkbook.mock.calls[0][0][0].rows).toEqual([['Course code', 'Course name', 'Type', 'Exam date', 'Exam time', 'End time', 'Percentage'], ['RS', 'Rachana Sharira', 'Paper 1', '2026-05-01', '10:00', '13:00', 100]]);
  fireEvent.click(screen.getByRole('button', { name: 'Add paper' }));
  const dialog = screen.getByRole('dialog');
  fireEvent.change(within(dialog).getByLabelText('Course *'), { target: { value: 'rach' } });
  fireEvent.click(await screen.findByRole('option', { name: /Rachana Sharira/ }));
  expect(within(dialog).getByLabelText('Course code')).toHaveValue('RS');
  fireEvent.change(within(dialog).getByLabelText('Exam date *'), { target: { value: '2026-05-04' } });
  fireEvent.change(within(dialog).getByLabelText('Percentage *'), { target: { value: '100' } });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
  expect(within(dialog).getByText('Clashes with KS Paper 1')).toBeInTheDocument();
  expect(saved).toBeNull();
  fireEvent.change(within(dialog).getByLabelText('Exam time *'), { target: { value: '14:00' } });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(saved).toEqual({ data: { coursecode: 'RS', type: 'Paper 1', examdate: '2026-05-04', examtime: '14:00', examendtime: '', percentage: 100 } }));
});

test('exam form entry: tick regular and remedial students and add them to the exam roll', async () => {
  let added = null;
  const data = { exam, scheduled: 2, regular: [{ studentid: 's1', regno: 'R1', name: 'Asha', photo: '', inRoll: '' }, { studentid: 's2', regno: 'R2', name: 'Bala', photo: '', inRoll: '' }, { studentid: 's3', regno: 'R3', name: 'Chetan', photo: '', inRoll: 'Regular' }], remedial: [{ studentid: 's2', regno: 'R2', name: 'Bala', courses: [{ coursecode: 'KS', course: 'Kriya Sharira', marks: 30, outof: 100 }], inRoll: '' }], roll: [{ studentid: 's3', regno: 'R3', name: 'Chetan', category: 'Regular', status: 'Approved', courses: courses }] };
  mockApi(common('exam-form', (path, body) => (path === 'exam-form/exam/e1/candidates' ? data : path === 'exam-form/exam/e1/roll/add' ? ((added = body), { added: 2 }) : null)));
  ui(<PreExamFormEntryPage />, '/pre-exam-ayurveda/exam-form?ay=2025-26&exam=e1');
  expect(await screen.findByText('KS · Fail')).toBeInTheDocument();
  expect(screen.getAllByLabelText('Select R3')[0]).toBeDisabled();
  expect(screen.getByLabelText('Remove R3')).toBeDisabled();
  const [regularR2, remedialR2] = screen.getAllByLabelText('Select R2');
  fireEvent.click(regularR2); fireEvent.click(remedialR2);
  expect(screen.getByText('1 ticked in both lists; untick one')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Add to exam roll' })).toBeDisabled();
  fireEvent.click(regularR2);
  fireEvent.click(screen.getAllByLabelText('Select R1')[0]);
  fireEvent.click(screen.getByRole('button', { name: 'Add to exam roll' }));
  await waitFor(() => expect(added).toEqual({ regular: ['s1'], remedial: ['s2'] }));
  expect(await screen.findByText('2 student(s) added to the exam roll')).toBeInTheDocument();
});

test('exam form print: institution header, photo and papers on each form; prints only ticked students', async () => {
  const roll = [{ studentid: 's1', regno: 'R1', name: 'Asha', category: 'Regular', photo: 'https://x/a.jpg', courses }, { studentid: 's2', regno: 'R2', name: 'Bala', category: 'Remedial', photo: '', courses: [courses[0]] }];
  const institution = { name: 'Govt Ayurved College', university: 'MAMU', logo: 'https://x/logo.png', address: 'Nadiad, Gujarat' };
  const schedule = [{ coursecode: 'KS', course: 'Kriya Sharira', type: 'Paper 1', examdate: '2026-05-04', examtime: '14:00' }, { coursecode: 'RS', course: 'Rachana Sharira', type: 'Practical', examdate: '2026-05-06', examtime: '10:00' }];
  mockApi(common('form-print', path => (path === 'form-print/exam/e1/print' ? { exam, roll, schedule, institution } : null)));
  ui(<PreExamFormPrintPage />, '/pre-exam-ayurveda/form-print?ay=2025-26&exam=e1');
  expect(await screen.findByText('Govt Ayurved College')).toBeInTheDocument();
  fireEvent.click(screen.getByLabelText('Select R2'));
  fireEvent.click(screen.getByRole('button', { name: 'Print 1 form(s)' }));
  const html = printHtml.mock.calls[0][0];
  expect(html.match(/class="page"/g)).toHaveLength(1);
  expect(html).toMatch(/Bala/); expect(html).not.toMatch(/Asha/);
  expect(html).toMatch(/Kriya Sharira/); expect(html).not.toMatch(/Rachana Sharira/);
  expect(html).toMatch(/Affix<br>photograph/);
  const full = examFormsHtml({ exam, institution, schedule, students: roll });
  expect(full).toMatch(/<img class="logo" src="https:\/\/x\/logo.png"/);
  expect(full).toMatch(/Nadiad, Gujarat/); expect(full).toMatch(/src="https:\/\/x\/a.jpg"/); expect(full).toMatch(/2:00 PM/);
});

test('confirm students: attendance chips, and approving short attendance needs a reason', async () => {
  let approved = null;
  const roll = [{ studentid: 's1', regno: 'R1', name: 'Asha', category: 'Regular', status: 'Pending', photo: '', attendance: { present: 18, total: 20, percent: 90, status: 'Eligible' } }, { studentid: 's2', regno: 'R2', name: 'Bala', category: 'Remedial', status: 'Pending', photo: '', attendance: { present: 10, total: 20, percent: 50, status: 'Short attendance' } }];
  mockApi(common('confirm', (path, body) => (path === 'confirm/exam/e1/confirm' ? { exam, roll } : path === 'confirm/exam/e1/approve' ? ((approved = body), { approved: 2 }) : null)));
  ui(<PreExamConfirmPage />, '/pre-exam-ayurveda/confirm?ay=2025-26&exam=e1');
  expect(await screen.findByText('90% attendance')).toBeInTheDocument();
  expect(screen.getByText('50% attendance')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Select shown' }));
  fireEvent.click(screen.getByRole('button', { name: 'Approve 2' }));
  const dialog = screen.getByRole('dialog');
  expect(within(dialog).getByText(/R2 \(50%\)/)).toBeInTheDocument();
  fireEvent.click(within(dialog).getByRole('button', { name: 'Approve 2' }));
  expect(within(dialog).getByText('Give a reason of at least 5 characters')).toBeInTheDocument();
  expect(approved).toBeNull();
  fireEvent.change(within(dialog).getByLabelText('Reason for approving anyway *'), { target: { value: 'Medical leave' } });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Approve 2' }));
  await waitFor(() => expect(approved).toEqual({ ids: ['s1', 's2'], reason: 'Medical leave' }));
});
