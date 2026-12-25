import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ep1 from '../api/ep1';
import { cellError } from './AyurvedaExamUi';
import ExamAyurvedaDashboard from './AyurvedaExamDashboard';
import ExamAyurvedaMarksEntry, { parseUpload } from './AyurvedaExamMarks';
import ExamAyurvedaResults, { finalWorkbook } from './AyurvedaExamResults';
import ExamAyurvedaMarksheet from './AyurvedaExamMarksheet';
import { LetterDialog } from './AyurvedaExamDashboard';
import { downloadPdf, finalMarksHtml, printHtml } from './AyurvedaExamPrint';

jest.mock('../api/ep1', () => jest.fn());
jest.mock('./MenuPageShell', () => ({ children }) => <div>{children}</div>);
jest.mock('./global1', () => ({ colid: 42, token: 'tok', user: 'a@test', name: 'Asha' }));
jest.mock('xlsx', () => {
  function noop() { return undefined; }
  function empty() { return {}; }
  function list() { return []; }
  function sheet(rows) { return { rows }; }
  return { utils: { book_new: empty, aoa_to_sheet: sheet, book_append_sheet: noop, sheet_to_json: list }, writeFile: noop, read: empty };
});
jest.mock('recharts', () => { const Stub = ({ children }) => <div>{children}</div>; return { Bar: Stub, BarChart: Stub, CartesianGrid: Stub, Cell: Stub, ResponsiveContainer: Stub, Tooltip: Stub, XAxis: Stub, YAxis: Stub }; });
jest.mock('./AyurvedaExamUi', () => { const actual = jest.requireActual('./AyurvedaExamUi'); return { ...actual, cellError: jest.fn() }; });
jest.mock('./AyurvedaExamPrint', () => { const actual = jest.requireActual('./AyurvedaExamPrint'); return { ...actual, printHtml: jest.fn(), downloadPdf: jest.fn() }; });
const realCellError = jest.requireActual('./AyurvedaExamUi').cellError;

const pattern = [{ no: 1, title: 'Multiple choice questions', count: 20, marks: 1 }, { no: 2, title: 'Short answer questions', count: 8, marks: 5 }, { no: 3, title: 'Long answer questions', count: 4, marks: 10 }];
const questions = pattern.flatMap(s => Array.from({ length: s.count }, (_, i) => ({ key: `${s.no}.${i + 1}`, section: s.no, max: s.marks })));
const exam = { _id: 'e1', title: 'First Professional BAMS Examination', group: 'External', month: 'April', year: 2026, startdate: '2026-04-10', enddate: '2026-04-30', formfillingdate: '2026-03-20', fineperday: 50, latefineperday: 100, revision: 0 };
const paper = { _id: 'p1', examid: 'e1', academicyear: '2025-26', program: 'BAMS', programcode: 'BAMS', semester: '1', course: 'Kriya Sharira - 2', coursecode: 'AyUG-KS', startdate: '2026-05-01', enddate: '2026-05-20', passpercent: 50, pattern, totalmarks: 100, status: 'Open', students: 2, examiners: [{ slot: 1, email: 'one@x.in', name: 'Dr One', entered: 2, submitted: true }, { slot: 2, email: 'two@x.in', name: 'Dr Two', entered: 1, submitted: false }] };
const students = Array.from({ length: 40 }, (_, i) => ({ _id: `s${i}`, regno: `R${String(i + 1).padStart(3, '0')}`, name: `Student ${i + 1}` }));
let calls;
function mockApi(handler) {
  calls = [];
  ep1.mockImplementation(config => { calls.push(config); const path = config.url.replace(/^\/api\/v2\/exam-ayurveda\//, ''); return Promise.resolve({ data: handler(path, config.data) || {} }); });
}
const ui = (node, url) => render(<MemoryRouter initialEntries={[url]}>{node}</MemoryRouter>);
beforeEach(() => cellError.mockImplementation(realCellError));

test('dashboard shows exam cards and tiles, and the exam popup validates before saving', async () => {
  mockApi(path => (path === 'dashboard/overview' ? { today: '2026-03-01', exams: [exam], papers: [paper] } : path === 'dashboard/options' ? { staff: [], programs: [], semesters: [], academicyears: [], courses: [], defaultPattern: pattern } : path === 'dashboard/exam/save' ? { exam } : null));
  ui(<ExamAyurvedaDashboard />, '/exam-ayurveda/dashboard');
  expect(await screen.findByText('First Professional BAMS Examination')).toBeInTheDocument();
  expect(screen.getByText('Form filling open')).toBeInTheDocument();
  expect(screen.getAllByText('1/2').length).toBe(2);
  fireEvent.click(screen.getByRole('button', { name: 'New exam' }));
  const dialog = screen.getByRole('dialog');
  fireEvent.click(within(dialog).getByRole('button', { name: 'Create exam' }));
  expect(await within(dialog).findByText('Exam title must have at least 3 characters')).toBeInTheDocument();
  expect(calls.some(c => c.url.endsWith('/exam/save'))).toBe(false);
  fireEvent.change(within(dialog).getByLabelText('Exam title *'), { target: { value: 'Second Professional BAMS' } });
  fireEvent.change(within(dialog).getByLabelText('Start date *'), { target: { value: '2026-06-10' } });
  fireEvent.change(within(dialog).getByLabelText('End date *'), { target: { value: '2026-06-01' } });
  fireEvent.change(within(dialog).getByLabelText('Form filling last date *'), { target: { value: '2026-05-20' } });
  expect(within(dialog).getByText('End date cannot be before the start date')).toBeInTheDocument();
  fireEvent.change(within(dialog).getByLabelText('End date *'), { target: { value: '2026-06-25' } });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Create exam' }));
  await waitFor(() => expect(calls.some(c => c.url.endsWith('/exam/save'))).toBe(true));
  const saved = calls.find(c => c.url.endsWith('/exam/save')).data;
  expect(saved.data).toMatchObject({ title: 'Second Professional BAMS', group: 'External', startdate: '2026-06-10', enddate: '2026-06-25', year: expect.any(Number) });
  expect(JSON.stringify(saved)).not.toMatch(/colid/);
});

const sheetResponse = (extra = {}) => ({ today: '2026-05-05', exam, paper, slot: 2, students, questions, sheet: { mode: 'question', entries: { s0: { absent: false, mode: 'question', answers: { '1.1': 1 }, total: 1 } }, submitted: false, revision: 3 }, open: true, ...extra });

test('marks entry: typing re-renders only that row, sends no requests, flags too-high marks and saves the latest values', async () => {
  let saved = null;
  mockApi((path, data) => { if (path === 'marks-entry/sheet/p1') return sheetResponse(); if (path === 'marks-entry/sheet/p1/save') { saved = data; return { sheet: { ...sheetResponse().sheet, revision: 4 } }; } return null; });
  ui(<ExamAyurvedaMarksEntry />, '/exam-ayurveda/marks-entry?paper=p1');
  const cell = await screen.findByLabelText('R002 question 2.1');
  expect(screen.getByLabelText('R001 question 1.1')).toHaveValue('1');
  const requests = calls.length;
  cellError.mockClear();
  fireEvent.change(cell, { target: { value: '4' } });
  // One row re-renders (32 cells) and the progress counter checks every student (40 x 32); a full grid re-render would add another 40 x 32.
  expect(cellError.mock.calls.length).toBeLessThan(40 * 32 + 32 * 3);
  fireEvent.change(cell, { target: { value: '4.5' } });
  fireEvent.change(screen.getByLabelText('R002 question 1.1'), { target: { value: '3' } });
  expect(screen.getByLabelText('R002 question 1.1')).toHaveAttribute('aria-invalid', 'true');
  expect(screen.getByText('1 cell to fix')).toBeInTheDocument();
  expect(calls.length).toBe(requests);
  fireEvent.click(screen.getByRole('button', { name: 'Save draft' }));
  expect(await screen.findByText(/Fix the 1 highlighted cell/)).toBeInTheDocument();
  expect(saved).toBe(null);
  fireEvent.change(screen.getByLabelText('R002 question 1.1'), { target: { value: '1' } });
  fireEvent.click(screen.getByLabelText('R003 absent'));
  fireEvent.click(screen.getByRole('button', { name: 'Save draft' }));
  await waitFor(() => expect(saved).not.toBe(null));
  expect(saved).toMatchObject({ mode: 'question', submit: false, revision: 3 });
  expect(saved.rows.find(r => r.regno === 'R002')).toMatchObject({ studentid: 's1', absent: false, answers: { '2.1': '4.5', '1.1': '1' } });
  expect(saved.rows.find(r => r.regno === 'R003').absent).toBe(true);
  expect(await screen.findByText('Marks saved as draft.')).toBeInTheDocument();
});

test('marks entry: submit is blocked while students are blank, and a closed window is read-only', async () => {
  mockApi(path => (path === 'marks-entry/sheet/p1' ? sheetResponse() : null));
  const view = ui(<ExamAyurvedaMarksEntry />, '/exam-ayurveda/marks-entry?paper=p1');
  await screen.findByLabelText('R002 question 2.1');
  fireEvent.click(screen.getByRole('button', { name: 'Submit marks' }));
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Submit' }));
  expect(await screen.findByText(/39 students have no marks/)).toBeInTheDocument();
  expect(calls.some(c => c.url.endsWith('/save'))).toBe(false);
  view.unmount();
  mockApi(path => (path === 'marks-entry/sheet/p1' ? sheetResponse({ open: false }) : null));
  ui(<ExamAyurvedaMarksEntry />, '/exam-ayurveda/marks-entry?paper=p1');
  expect(await screen.findByText(/open from 01 May 2026 to 20 May 2026/)).toBeInTheDocument();
  expect(screen.getByLabelText('R002 question 2.1')).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Save draft' })).toBeDisabled();
});

test('Excel upload matches students by reg no and reports bad rows', () => {
  const head = ['Reg no', 'Student name', 'Absent (Yes/No)', ...questions.map(q => q.key)];
  const max = ['MAX MARKS', '', '', ...questions.map(q => q.max)];
  const row = (reg, vals = {}, absent = 'No') => [reg, '', absent, ...questions.map(q => vals[q.key] ?? '')];
  const out = parseUpload([head, max, row('r001', { '1.1': 1, '3.1': 9.5 }), row('R002', { '1.1': 2 }), row('R099', { '1.1': 1 }), row('R003', {}, 'Yes'), row('R001', { '1.2': 1 })], { students, questions, mode: 'question', totalmarks: 100 });
  expect(out.applied.s0).toEqual({ absent: false, answers: { '1.1': '1', '3.1': '9.5' }, total: '' });
  expect(out.applied.s2.absent).toBe(true);
  expect(out.errors).toEqual(['Row 4 (R002): 1.1 maximum is 1', 'Row 5: Reg no R099 is not in this course', 'Row 7: Reg no R001 appears more than once']);
  expect(parseUpload([['Reg no', 'Total'], ['R001', 50]], { students, questions, mode: 'question', totalmarks: 100 }).errors[0]).toMatch(/Total column only/);
  expect(parseUpload([['Reg no', 'Total'], ['R001', 101]], { students, questions, mode: 'total', totalmarks: 100 }).errors).toEqual(['Row 2 (R001): total maximum is 100']);
});

test('results: rule changes refresh the comparison and finalise sends the chosen rule', async () => {
  const rows = [{ studentid: 's0', regno: 'R001', name: 'Student 1', m1: 40, m2: 70, m3: null, diff: 30, flag: true, final: 55, note: '', result: 'Pass' }, { studentid: 's1', regno: 'R002', name: 'Student 2', m1: 'AB', m2: 'AB', m3: null, diff: null, flag: false, final: 'AB', note: 'Absent', result: 'Absent' }];
  mockApi((path, data) => {
    if (path === 'results/options') return { rules: { average12: 'Average of examiner 1 and 2', best12: 'Best of examiner 1 and 2' }, roundings: { none: 'Keep two decimals', nearest: 'Round to nearest whole mark' } };
    if (path === 'results/paper/p1') return { exam, paper, questions, students: students.slice(0, 2), sheets: [{ slot: 1, mode: 'total', submitted: true, entries: {}, updatedAt: '2026-05-06T10:00:00Z' }], results: [] };
    if (path === 'results/paper/p1/preview') return { rows: data.rule === 'best12' ? rows.map(r => (r.regno === 'R001' ? { ...r, final: 70 } : r)) : rows };
    if (path === 'results/paper/p1/finalise') return { ok: true };
    return null;
  });
  ui(<ExamAyurvedaResults />, '/exam-ayurveda/results?paper=p1');
  expect(await screen.findByText('55', { selector: 'td' })).toBeInTheDocument();
  expect(screen.getByText('30', { selector: 'span' })).toBeInTheDocument();
  fireEvent.mouseDown(screen.getByLabelText('Rule'));
  fireEvent.click(await screen.findByRole('option', { name: 'Best of examiner 1 and 2' }));
  await waitFor(() => expect(calls.filter(c => c.url.endsWith('/preview')).pop().data).toMatchObject({ rule: 'best12', limitPercent: 15, rounding: 'none' }));
  await waitFor(() => expect(screen.getAllByText('70', { selector: 'td' }).length).toBe(2));
  fireEvent.change(screen.getByLabelText('Difference limit'), { target: { value: '150' } });
  expect(screen.getByText('Enter 0 to 100')).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Difference limit'), { target: { value: '20' } });
  await waitFor(() => expect(calls.filter(c => c.url.endsWith('/preview')).pop().data.limitPercent).toBe(20));
  fireEvent.click(screen.getByRole('button', { name: 'Finalise' }));
  const dialog = screen.getByRole('dialog');
  expect(within(dialog).getByText(/big difference/)).toBeInTheDocument();
  fireEvent.click(within(dialog).getByRole('button', { name: 'Finalise' }));
  await waitFor(() => expect(calls.some(c => c.url.endsWith('/finalise'))).toBe(true));
  expect(calls.find(c => c.url.endsWith('/finalise')).data).toEqual({ rule: 'best12', limitPercent: 20, rounding: 'none' });
});

test('final marks download has the exam heading, every examiner and the result', () => {
  const [sheet] = finalWorkbook({ exam, paper: { ...paper, finalisedAt: '2026-05-25T10:00:00Z' }, rows: [{ regno: 'R001', name: 'Student 1', m1: 60, m2: 70, m3: null, diff: 10, final: 65, result: 'Pass', note: '' }], options: { rule: 'average12', limitPercent: 15 }, rules: { average12: 'Average of examiner 1 and 2' }, finalised: true });
  expect(sheet.rows[0]).toEqual(['First Professional BAMS Examination']);
  expect(sheet.rows[3][0]).toMatch(/Subject: Kriya Sharira - 2 +Subject code: AyUG-KS +Total marks: 100 +Pass marks: 50/);
  expect(sheet.rows[4][0]).toMatch(/Average of examiner 1 and 2 +Finalised on 25 May 2026/);
  expect(sheet.rows[6]).toEqual(['Sr. No.', 'Reg. No.', 'Student name', 'Examiner 1 (Dr One)', 'Examiner 2 (Dr Two)', 'Examiner 3', 'Difference', 'Final marks (out of 100)', 'Result', 'Remarks']);
  expect(sheet.rows[7]).toEqual([1, 'R001', 'Student 1', 60, 70, '—', 10, 65, 'Pass', '']);
});

const options = { staff: [{ name: 'Dr One', email: 'one@x.in', role: 'Faculty' }], programs: [{ programcode: 'BAMS', program: 'Bachelor of Ayurvedic Medicine and Surgery' }, { programcode: 'BUMS', program: 'Bachelor of Unani Medicine and Surgery' }], semesters: ['1', '2'], academicyears: ['2025-26'], courses: [{ course: 'Kriya Sharira - 2', coursecode: 'AyUG-KS', programcode: 'BAMS', semester: '1' }, { course: 'Ilmul Advia', coursecode: 'UM-IA', programcode: 'BUMS', semester: '1' }], defaultPattern: pattern };

test('assign course: picking program and course by name fills both codes', async () => {
  mockApi(path => (path === 'dashboard/overview' ? { today: '2026-03-01', exams: [exam], papers: [] } : path === 'dashboard/options' ? options : path === 'dashboard/paper/students' ? { count: 2, sample: [] } : path === 'dashboard/paper/save' ? { paper: { _id: 'new1' } } : null));
  ui(<ExamAyurvedaDashboard />, '/exam-ayurveda/dashboard?exam=e1');
  fireEvent.click((await screen.findAllByRole('button', { name: 'Assign course' }))[0]);
  const dialog = screen.getByRole('dialog');
  fireEvent.change(within(dialog).getByLabelText('Program *'), { target: { value: 'Ayurvedic' } });
  fireEvent.click(await screen.findByRole('option', { name: /Bachelor of Ayurvedic Medicine and Surgery/ }));
  expect(within(dialog).getByLabelText('Program code *')).toHaveValue('BAMS');
  fireEvent.change(within(dialog).getByLabelText('Course *'), { target: { value: 'kriya' } });
  const opts = await screen.findAllByRole('option');
  expect(opts.map(o => o.textContent)).toEqual([expect.stringContaining('Kriya Sharira - 2')]);
  fireEvent.click(opts[0]);
  expect(within(dialog).getByLabelText('Course code *')).toHaveValue('AyUG-KS');
  fireEvent.change(within(dialog).getByLabelText('Program *'), { target: { value: 'Something new' } });
  expect(within(dialog).getByLabelText('Program code *')).toHaveValue('');
});

test('allotment letter popup previews, validates CC and sends by email', async () => {
  let sent = null;
  mockApi((path, data) => { if (path === 'dashboard/paper/p1/letter/1') return { html: '<p>Appointment as Examiner 1 for Kriya Sharira</p>', subject: 'Appointment', ref: 'EXAM/2026/AYUG-KS/E1', to: 'one@x.in', sentAt: null }; if (path === 'dashboard/paper/p1/letter/1/send') { sent = data; return { ok: true, sentAt: '2026-12-21T10:00:00Z' }; } return { html: '<p>Examiner 2 letter</p>', subject: 'x', ref: 'R2', to: 'two@x.in' }; });
  render(<LetterDialog paper={paper} onClose={() => {}} />);
  expect(await screen.findByText('Appointment as Examiner 1 for Kriya Sharira')).toBeInTheDocument();
  expect(screen.getByLabelText('To')).toHaveValue('one@x.in');
  fireEvent.click(screen.getByRole('button', { name: 'Print' }));
  expect(printHtml.mock.calls[0][0]).toMatch(/Appointment as Examiner 1/);
  fireEvent.change(screen.getByLabelText('CC (optional)'), { target: { value: 'bad address' } });
  expect(screen.getByText('Enter valid email addresses separated by commas')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Send by email' })).toBeDisabled();
  fireEvent.change(screen.getByLabelText('CC (optional)'), { target: { value: 'principal@x.in' } });
  fireEvent.click(screen.getByRole('button', { name: 'Send by email' }));
  expect(await screen.findByText(/Letter emailed to one@x.in/)).toBeInTheDocument();
  expect(sent).toEqual({ cc: 'principal@x.in' });
  fireEvent.click(screen.getByText('Examiner 2: Dr Two'));
  expect(await screen.findByText('Examiner 2 letter')).toBeInTheDocument();
});

test('statement of marks PDF uses the university format and marks drafts', () => {
  const html = finalMarksHtml({ exam: { ...exam, university: 'Maganbhai Adenwala Mahagujarat University' }, paper, rows: [{ regno: 'R001', name: 'Asha <A>', m1: 60, m2: 70, final: 65, result: 'Pass' }], ruleLabel: 'Average of examiner 1 and 2', finalised: false });
  expect(html).toMatch(/<h1>Maganbhai Adenwala Mahagujarat University<\/h1>/);
  expect(html).toMatch(/Statement of Marks – Draft/);
  expect(html).toMatch(/DRAFT – NOT FINALISED/);
  expect(html).toMatch(/Subject code: <b>AyUG-KS<\/b>/);
  expect(html).toMatch(/<th>Examiner 1<\/th><th>Examiner 2<\/th>/);
  expect(html).toMatch(/Asha &lt;A&gt;/);
  expect(html).toMatch(/Controller of Examinations/);
});

test('marksheet page: choose exam, program and semester, then print one page per student', async () => {
  const sheet = (id, regno, result) => ({ studentid: id, regno, name: regno, subjects: [{ paperid: 'p1', coursecode: 'AyUG-KS', course: 'Kriya Sharira - 2', max: 100, pass: 50, obtained: 65, result: 'Pass' }], total: 65, max: 100, percentage: 65, result, failed: [] });
  let asked = null;
  downloadPdf.mockResolvedValue({ missing: 0 });
  mockApi((path, data) => { if (path === 'marksheet/overview') return { exams: [{ ...exam, university: 'MAMU' }], papers: [paper] }; if (path === 'marksheet/options') return options; if (path === 'marksheet/marksheet') { asked = data; return { exam: { ...exam, university: 'MAMU' }, papers: [{ ...paper, status: 'Finalised' }], marksheets: [sheet('s0', 'R001', 'Pass'), sheet('s1', 'R002', 'Pass')] }; } return null; });
  ui(<ExamAyurvedaMarksheet />, '/exam-ayurveda/marksheet');
  expect(await screen.findByText('Choose exam, program and semester')).toBeInTheDocument();
  fireEvent.mouseDown(screen.getByLabelText('Exam *'));
  fireEvent.click(await screen.findByRole('option', { name: /First Professional BAMS Examination/ }));
  fireEvent.mouseDown(screen.getByLabelText('Program *'));
  fireEvent.click(await screen.findByRole('option', { name: /BAMS/ }));
  fireEvent.mouseDown(screen.getByLabelText('Semester *'));
  fireEvent.click(await screen.findByRole('option', { name: 'Semester 1' }));
  expect(await screen.findByLabelText('Select R002')).toBeInTheDocument();
  expect(asked).toEqual({ examid: 'e1', programcode: 'BAMS', semester: '1' });
  fireEvent.click(screen.getByLabelText('Select R002'));
  fireEvent.click(screen.getByRole('button', { name: 'Print selected' }));
  const html = printHtml.mock.calls[0][0];
  expect(html.match(/class="page"/g)).toHaveLength(1);
  expect(html).toMatch(/R002/); expect(html).not.toMatch(/R001/); expect(html).toMatch(/MAMU/);
  fireEvent.click(screen.getByRole('button', { name: 'Download PDF' }));
  expect(downloadPdf.mock.calls[0][1]).toBe('Marksheets_BAMS_Sem1_April2026.pdf');
});
