/* eslint-disable testing-library/no-node-access */
import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ep1 from '../api/ep1';
import { saveWorkbook } from './AyurvedaExamUi';
import { attendanceHtml, PostExamAttendancePage, PostExamAttendanceReportPage, PostExamUfmPage } from './PostExamStudents';
import { planUploads, PostExamAnswerSheetsPage, PostExamOmrPage } from './PostExamFiles';
import { orderErrors, PostExamOrderPage, PostExamRecheckPage, takenBy } from './PostExamOrders';
import { EnterMarksPage, FinalizeMarksPage, MarksDashboardPage, MarksheetPage, RecheckMarksPage } from './PostExamMarks';
import { matchFile } from './PostExamUi';

jest.mock('../api/ep1', () => jest.fn());
jest.mock('./global1', () => ({ colid: 42, token: 'tok', user: 'a@test', name: 'Asha' }));
jest.mock('./AyurvedaExamUi', () => ({ ...jest.requireActual('./AyurvedaExamUi'), saveWorkbook: jest.fn() }));

const exam = { _id: 'e1', examname: 'Winter', examcode: 'W26', academicyear: '2025-26', program: 'Ayurveda', programcode: 'BAMS', semester: '1', startdate: '2026-05-01', enddate: '2026-05-20' };
const course = { course: 'Kriya Sharira', coursecode: 'KS', coursetype: 'Theory', deliverytype: 'Compulsory', papers: [], students: 2, present: 2, absent: 0, unmarked: 0, answers: 0, omrs: 0, solutions: 0, order: null };
const students = [{ studentid: 's1', seatno: 'W26-0001', regno: 'R1', name: 'Asha', category: 'Regular', attendance: 'P', files: [] }, { studentid: 's2', seatno: 'W26-0002', regno: 'R10', name: 'Bala', category: 'Regular', attendance: '', files: [] }];
const pattern = [{ no: 1, title: 'MCQ', count: 2, marks: 1 }, { no: 2, title: 'Short', count: 1, marks: 8 }];
const base = { exam, course, students, revision: 3 };
let calls;
const open = (node, extra, search = '?ay=2025-26&exam=e1&course=KS', courses = [course]) => {
  calls = [];
  ep1.mockImplementation(c => { calls.push(c); const path = c.url.replace(/^\/api\/v2\/post-exam-ayurveda\/[^/]+/, '').replace(/\?.*$/, ''); return Promise.resolve({ data: extra(path, c.data) || (path === '/options' ? { academicyears: ['2025-26'], today: '2026-05-10', rules: { average12: 'Average' }, roundings: { none: 'None' }, programs: [], courses: [] } : path === '/exams' ? { exams: [exam] } : path.endsWith('/courses') ? { exam, courses } : {}) }); });
  return render(<MemoryRouter initialEntries={[`/x${search}`]}>{node}</MemoryRouter>);
};
const posts = part => calls.filter(c => c.url.includes(part) && c.method === 'post');
const at = (end, data) => p => (p.endsWith(end) ? data : null);

test('attendance: marks students, saves the latest choice with the revision and sends nothing while choosing', async () => {
  open(<PostExamAttendancePage />, p => (p.endsWith('/attendance') ? { revision: 4 } : p.endsWith('/course/KS') ? base : null));
  fireEvent.click(await screen.findByRole('button', { name: 'R10 Absent' })); fireEvent.click(screen.getByRole('button', { name: 'R1 Absent' })); fireEvent.click(screen.getByRole('button', { name: 'R1 Present' }));
  expect(posts('')).toHaveLength(0);
  fireEvent.click(screen.getByRole('button', { name: 'Save attendance' }));
  await waitFor(() => expect(posts('/attendance')[0].data).toEqual({ revision: 3, entries: { s1: 'P', s2: 'A' } }));
  expect(await screen.findByText('Attendance saved for all students.')).toBeInTheDocument();
});
test('attendance report: counts, print preview and Excel', async () => {
  open(<PostExamAttendanceReportPage />, at('/course/KS', { ...base, attendanceSaved: true, institution: { name: 'My <College>' } }));
  fireEvent.click(await screen.findByRole('button', { name: 'Print preview' })); fireEvent.click(await screen.findByRole('button', { name: 'Excel' }));
  expect(saveWorkbook).toHaveBeenCalled();
  const html = attendanceHtml({ exam, course, institution: { name: 'My <College>' }, students }); expect(html).toContain('My &lt;College&gt;'); expect(html).toContain('Present: <b>1</b>');
});
test('files are matched to the right student by name', () => {
  expect(matchFile('R10.pdf', students).studentid).toBe('s2'); expect(matchFile('R1_2.pdf', students).studentid).toBe('s1'); expect(matchFile('w26-0002 (1).PDF', students).studentid).toBe('s2'); expect(matchFile('R100.pdf', students)).toBe(null);
  const f = n => new File(['x'], n), plan = planUploads([f('R1.pdf'), f('R1_2.pdf'), f('zz.pdf'), f('R10.exe')], null, students, true); expect(plan.jobs).toHaveLength(1); expect(plan.problems).toHaveLength(3);
});
test('answer sheets: only present students, several files per student as multipart', async () => {
  open(<PostExamAnswerSheetsPage />, p => (p.endsWith('/upload') ? { file: { _id: 'f1' } } : p.endsWith('/course/KS') ? base : null));
  fireEvent.click(await screen.findByRole('button', { name: 'Upload answer sheet of R1' })); expect(screen.queryByText('Bala')).toBe(null);
  fireEvent.change(screen.getByTestId('file-input'), { target: { files: [new File(['a'], 'p1.pdf'), new File(['b'], 'p2.jpg'), new File(['c'], 'p3.txt')] } });
  await waitFor(() => expect(posts('/upload')).toHaveLength(2)); expect(posts('/upload')[0].data.get('studentid')).toBe('s1');
  expect(await screen.findByText(/p3.txt must be PDF/)).toBeInTheDocument();
});
const ai = { models: { Gemini: ['g1'], Claude: ['c1'], OpenAI: ['o1'], Ollama: [] }, ready: { Gemini: false, Claude: true, OpenAI: false, Ollama: false }, ollama: [] };
test('OMR: answer key must be complete, then upload reads with the chosen provider and model', async () => {
  let key = null; const data = () => ({ ...base, pattern, key, targets: [{ _id: 't1', label: 'Ext' }], suggested: 't1', ai });
  open(<PostExamOmrPage />, (p, d) => { if (p.endsWith('/omr/key')) { key = { section: 1, count: 2, marks: 1, answers: d.answers, targetpaperid: 't1', revision: 1 }; return { rescored: 0, notes: [] }; } return p.endsWith('/upload') ? { file: { _id: 'f9' } } : p.endsWith('/omr/read') ? { omr: {}, notes: [] } : p.endsWith('/course/KS') ? data() : null; });
  fireEvent.click(await screen.findByRole('button', { name: 'Add key' })); fireEvent.click(screen.getByRole('button', { name: 'Question 1 answer A' })); fireEvent.click(screen.getByRole('button', { name: 'Save key' }));
  expect(screen.getByRole('alert')).toHaveTextContent('question 2'); expect(posts('/omr/key')).toHaveLength(0);
  fireEvent.change(screen.getByLabelText('Quick entry'), { target: { value: 'c d' } }); fireEvent.click(screen.getByRole('button', { name: 'Save key' }));
  await waitFor(() => expect(posts('/omr/key')[0].data).toEqual({ section: 1, answers: ['C', 'D'], targetpaperid: 't1', revision: 0 }));
  await screen.findByText(/^Answer key saved:/); fireEvent.click(screen.getByRole('button', { name: 'Upload OMR of R1' })); fireEvent.change(screen.getByTestId('file-input'), { target: { files: [new File(['a'], 'scan.jpg')] } });
  await waitFor(() => expect(posts('/omr/read')[0].data).toEqual({ provider: 'Claude', model: 'c1', ollamaConfigId: '', fileid: 'f9' }));
});
test('assessment order rules: a book is taken by another examiner of the same number', () => {
  const rows = [{ key: 'a', slot: 1, email: 'a@x', name: 'A', students: ['s1'] }, { key: 'b', slot: 1, email: 'b@x', name: 'B', students: [] }, { key: 'c', slot: 2, email: 'A@x', name: 'A', students: [] }];
  expect(takenBy(rows, rows[1])).toEqual({ s1: 'Allocated to A' }); expect(takenBy(rows, rows[2]).s1).toMatch(/examiner 1/);
  const e = orderErrors({ startdate: '2026-05-02', enddate: '2026-05-01', passpercent: '101', pattern, rows }); expect(e.enddate).toMatch(/before/); expect(e.passpercent).toBeTruthy(); expect(e.booksb).toMatch(/at least one/);
});
test('assessment order: allocated books are greyed out and the allocation is saved', async () => {
  const books = students.map(s => ({ ...s, attendance: 'P', scans: 1 })), staff = [{ name: 'Dr A', email: 'a@x' }, { name: 'Dr B', email: 'b@x' }];
  open(<PostExamOrderPage />, (p, d) => (p.endsWith('/order') ? (d ? { order: {} } : { books, staff, unmarked: 0, defaultPattern: pattern, order: null, marked: {} }) : null));
  fireEvent.click(await screen.findByRole('button', { name: 'Allocate KS' })); await screen.findByText('Examiners and answer books');
  const choose = name => { fireEvent.change(screen.getByLabelText('Examiner 1 *'), { target: { value: name } }); fireEvent.click(screen.getByRole('option', { name: new RegExp(name) })); };
  choose('Dr A'); fireEvent.click(screen.getByLabelText('Answer book R1')); fireEvent.click(screen.getByRole('button', { name: 'Add examiner 1' }));
  expect(screen.getByLabelText('Answer book R1')).toBeDisabled(); choose('Dr B'); fireEvent.click(screen.getByLabelText('Answer book R10'));
  fireEvent.click(screen.getByRole('button', { name: 'Save allocation' })); expect(await screen.findByText('End date is required')).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Marks entry until *'), { target: { value: '2099-01-01' } }); fireEvent.click(screen.getByRole('button', { name: 'Save allocation' }));
  await waitFor(() => expect(posts('/order')[0].data.data.examiners.map(x => [x.slot, x.email, x.students])).toEqual([[1, 'a@x', ['s1']], [1, 'b@x', ['s2']]]));
});
const job = { ...exam, _id: 'j1', course: 'Kriya', coursecode: 'KS', pattern, totalmarks: 10, startdate: '2020-01-01', enddate: '2099-01-01', status: 'Open' };
const sheet = slot => ({ today: '2026-05-10', exam: { title: 'Winter', group: 'External', month: 'May', year: 2026 }, paper: job, slot, questions: [{ key: '1.1', max: 1, section: 1 }, { key: '1.2', max: 1, section: 1 }, { key: '2.1', max: 8, section: 2 }], students: [{ _id: 's1', regno: 'R1', name: 'Asha', seatno: 'W1' }], sheet: { mode: 'question', entries: {}, submitted: false, revision: 0 }, omr: { s1: { 1.1: 1, 1.2: 0 } }, books: { s1: [{ _id: 'f1', name: 'a.pdf', mime: 'application/pdf', size: 9 }] }, solutions: [], open: true });
test.each([[EnterMarksPage, 'enter-marks', 1], [RecheckMarksPage, 'recheck-marks', 0]])('allocated books: OMR marks are locked, the answer sheet opens and submit needs the other questions', async (Page, key, slot) => {
  open(<Page />, p => (p === '/mine' ? { today: '2026-05-10', papers: [{ ...job, students: 1, exam: { title: 'Winter' }, slot, mine: { slot, entered: 0 }, open: true }] } : p === '/sheet/j1' ? sheet(slot) : p.endsWith('/save') ? { sheet: { mode: 'question', entries: {}, submitted: true, revision: 1 } } : p.startsWith('/file/') ? new Blob(['x']) : null));
  global.URL.createObjectURL = () => 'blob:x'; global.URL.revokeObjectURL = () => {};
  const start = (await screen.findAllByRole('button')).find(b => /enter|open|continue/i.test(b.textContent)); fireEvent.click(start);
  const view = await screen.findByRole('button', { name: 'View answer sheet of R1' }), inputs = [...document.querySelectorAll('input.mk')]; expect(inputs.map(i => i.disabled)).toEqual([false]); expect(screen.getByText('OMR /2')).toBeInTheDocument(); expect(screen.queryByText('Absent')).toBe(null);
  fireEvent.click(view); expect(await screen.findByTestId('marking-viewer')).toBeInTheDocument(); await waitFor(() => expect(calls.some(c => c.url.endsWith(`/${key}/file/f1`) && c.responseType === 'blob')).toBe(true));
  fireEvent.change(document.querySelector('input.mk'), { target: { value: '6' } }); fireEvent.click(screen.getByRole('button', { name: /^Submit/ })); const dialog = await screen.findByRole('dialog'); fireEvent.click(within(dialog).getAllByRole('button').pop());
  await waitFor(() => expect(posts('/save')).toHaveLength(1)); const sent = posts('/save')[0]; expect(sent.url).toContain(`/${key}/sheet/j1/save`); expect(sent.data.submit).toBe(true); expect(sent.data.rows[0].answers).toEqual({ 1.1: '1', 1.2: '0', 2.1: '6' });
});
test('a book without an OMR sheet keeps every question open for typing', async () => {
  const d = sheet(1); d.students.push({ _id: 's2', regno: 'R2', name: 'Bala', seatno: 'W2' });
  open(<EnterMarksPage />, p => (p === '/mine' ? { today: '2026-05-10', papers: [{ ...job, students: 2, exam: { title: 'Winter' }, slot: 1, mine: { slot: 1, entered: 0 }, open: true }] } : p === '/sheet/j1' ? d : null));
  fireEvent.click(await screen.findByRole('button', { name: /Kriya/ })); await screen.findByText('Bala');
  expect([...document.querySelectorAll('input.mk')].map(i => i.disabled)).toEqual([true, true, false, false, false, false]); expect(screen.getByText(/1 answer book\(s\) have no OMR marks yet/)).toBeInTheDocument();
});
test('finalize uses the new module and unlocks one examiner by allocation', async () => {
  const p1 = { ...job, _id: 'p1', examid: 'e1', students: 1, examiners: [{ slot: 1, name: 'Dr A', submitted: true, entered: 1, parts: [{ id: 'al1', name: 'Dr A', submitted: true }] }] };
  open(<FinalizeMarksPage />, p => (p === '/overview' ? { today: '2026-05-10', exams: [{ _id: 'e1', title: 'Winter', group: 'External', month: 'May', year: 2026 }], papers: [p1] } : p.endsWith('/preview') ? { rows: [], options: {} } : p.endsWith('/unlock') ? { ok: true } : p === '/paper/p1' ? { exam: { title: 'Winter' }, paper: p1, questions: sheet(1).questions, students: [{ _id: 's1', regno: 'R1', name: 'Asha' }], unmarked: 1, sheets: [{ slot: 1, mode: 'question', entries: {}, submitted: true }], results: [] } : null));
  expect(await screen.findByText('Finalize marks')).toBeInTheDocument(); fireEvent.click(await screen.findByText('Kriya')); expect(await screen.findByText(/have no attendance/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('tab', { name: /Examiner 1|Dr A/ })); fireEvent.click(await screen.findByRole('button', { name: /^Unlock/ })); fireEvent.click(within(await screen.findByRole('dialog')).getAllByRole('button').pop());
  await waitFor(() => expect(posts('/unlock')[0].data).toEqual({ slot: 1, allotid: 'al1' })); expect(calls.every(c => c.url.startsWith('/api/v2/post-exam-ayurveda/finalize'))).toBe(true);
});
test('rechecking: an examiner who marked the book is refused before saving', async () => {
  open(<PostExamRecheckPage />, p => (p.endsWith('/recheck') ? { ready: true, exam, course, batches: [], staff: [{ name: 'Dr A', email: 'a@x' }, { name: 'Dr B', email: 'b@x' }], books: [{ ...students[0], final: 3, result: 'Fail', recheck: null, batch: '', examiners: ['a@x'] }] } : null));
  fireEvent.click(await screen.findByLabelText('Answer book R1')); fireEvent.click(screen.getByRole('button', { name: 'Assign 1 for rechecking' }));
  fireEvent.change(screen.getByLabelText('Rechecking examiner *'), { target: { value: 'Dr A' } }); fireEvent.click(screen.getByRole('option', { name: /Dr A/ })); expect(screen.getByText(/Already marked R1/)).toBeInTheDocument();
});
test('UFM: remarks and the hold choice are both required', async () => {
  open(<PostExamUfmPage />, p => (p.endsWith('/ufm') ? { saved: 1, withdrawn: 1 } : p.endsWith('/course/KS') ? { ...base, students: students.map(s => ({ ...s, ufm: null })) } : null));
  fireEvent.click(await screen.findByLabelText('Select R1')); fireEvent.click(screen.getByRole('button', { name: 'Mark 1 as UFM' })); fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  expect(screen.getByText('Choose Yes or No')).toBeInTheDocument(); expect(posts('/ufm')).toHaveLength(0);
  fireEvent.change(screen.getByLabelText('Remarks *'), { target: { value: 'Chit found' } }); fireEvent.click(screen.getByText('Yes, keep on hold')); fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(posts('/ufm')[0].data).toEqual({ remarks: 'Chit found', hold: true, ids: ['s1'] })); expect(await screen.findByText(/withdrawn/)).toBeInTheDocument();
});
const mark = (id, x) => ({ studentid: id, regno: id.toUpperCase(), name: id, seatno: '', subjects: [{ paperid: 'p1', coursecode: 'KS', course: 'Kriya', max: 20, pass: 10, external: 8, internal: 4, obtained: 12, result: 'Pass' }], total: 12, max: 20, percentage: 60, result: 'Pass', failed: [], hold: false, releasedAt: null, ...x });
test('marksheet: held and incomplete students are never sent for release', async () => {
  open(<MarksheetPage />, (p, d) => (p.endsWith('/marksheets') ? { exam, columns: [{ id: 'p1', coursecode: 'KS', course: 'Kriya' }], open: [], unallocated: [], drafts: [], rechecking: [], marksheets: [mark('a'), mark('b', { hold: true }), mark('c', { result: 'Incomplete' })] } : p.endsWith('/release') ? { exam: { title: 'Winter' }, marksheets: [mark('a')], held: [], incomplete: [] } : null), '?ay=2025-26&exam=e1');
  expect(await screen.findByLabelText('Select B')).toBeDisabled(); fireEvent.click(screen.getByRole('button', { name: 'Release and print 1 ready' }));
  await waitFor(() => expect(posts('/release')[0].data).toEqual({ ids: ['a'] })); expect(await screen.findByRole('dialog')).toBeInTheDocument();
});
test('marks dashboard shows every stage of the marks', async () => {
  open(<MarksDashboardPage />, p => (p.endsWith('/marks') ? { exam, course, institution: {}, status: 'Finalised', rule: 'Average', totalmarks: 10, examiners: [], rows: [{ ...students[0], m1: 4, m2: 5, m3: null, final: 4.5, recheck: 8, internal: 3, grace: 2, marksheet: 13, max: 20, status: 'Pass', ufm: '' }] } : null));
  const row = (await screen.findByText('Asha')).closest('tr'); expect([...row.children].map(c => c.textContent)).toEqual(['W26-0001', 'Asha', 'R1', 'Present', '4', '5', '—', '4.5', '8', '3', '2', '13/20', 'Pass']);
});
