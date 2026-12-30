import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ep1 from '../api/ep1';
import ExamConductDashboard from './ExamConductDashboard';
import { dateErrors, feeError, filterRows, people, tree } from './examConductModel';

jest.mock('../api/ep1', () => ({ __esModule: true, default: Object.assign(jest.fn(), { get: jest.fn(), post: jest.fn() }) }));
jest.mock('./global1', () => ({ __esModule: true, default: { token: 't', colid: 7 } }));
jest.mock('./menuall', () => () => null);
jest.mock('./OnboardingKit', () => ({ ...jest.requireActual('./OnboardingKit'), Page: ({ title, actions, children }) => <div><h1>{title}</h1>{actions}{children}</div> }));
const row = (code, x = {}) => ({ id: code, regulation: '2026', program: 'Commerce', programcode: 'BCOM', semester: '1', course: `Course ${code}`, coursecode: code, coursetype: 'Theory', elective: false, inmap: true, skip: [], percent: 0, exam: { state: 'todo', examcode: '', name: '', }, form: { state: 'todo', name: '', count: 0 }, fees: { state: 'todo', fee: null, appeal: null }, dates: { state: 'todo', fines: [], needLast: true, needFine: true }, timetable: { state: 'todo', date: '', slot: '', raw: '' }, seats: { state: 'todo', count: 0 }, codes: { state: 'todo', count: 0 }, admit: { state: 'todo', count: 0, no: 0, checked: 0 }, roll: { state: 'todo', count: 0, class: 5, forms: 0 }, students: { key: `bcom|${x.semester || 1}`, total: 6, eligible: 5, onroll: 0, sent: 0 }, ...x });
const made = { exam: { state: 'done', examcode: 'E1', name: 'Exam 1' } }, ROWS = [row('C1', made), row('C2'), row('C3', { semester: '3' })], t = { done: 1, part: 0, total: 3 }, sum = { percent: 7, exams: 1, programs: 1, courses: 3, students: 0, ready: 0, rows: 3, steps: { exam: t, form: t, fees: t, dates: t, roll: t, timetable: t, seats: t, codes: t } };
beforeEach(() => { ep1.get.mockReset(); ep1.post.mockReset(); ep1.get.mockImplementation(async url => ({ data: url.endsWith('/home') ? { years: ['2026-27'], academicyear: '2026-27', total: sum, combos: [{ session: 'Odd', type: 'External', examtype: 'Regular', ...sum }], guessed: 0, limited: false } : { rows: ROWS, practical: 0 } })); });
const show = (q = '') => render(<MemoryRouter initialEntries={[`/exam-conduct-dashboard${q}`]}><ExamConductDashboard /></MemoryRouter>);

test('cards lead to the selection and then to the courses', async () => {
  show(); fireEvent.click(await screen.findByRole('button', { name: /^Preparation, 7% ready/ })); fireEvent.click(await screen.findByRole('button', { name: /^Prepare exam, 7% ready/ }));
  expect(await screen.findByText('Choose the session, type and academic year')).toBeInTheDocument(); fireEvent.click(screen.getByRole('radio', { name: 'Odd' })); fireEvent.click(await screen.findByRole('radio', { name: 'External' }));
  await waitFor(() => expect(ep1.get).toHaveBeenCalledWith(expect.stringContaining('/grid'), expect.objectContaining({ params: { academicyear: '2026-27', session: 'Odd', type: 'External', examtype: 'Regular' } })));
  expect(await screen.findByText('Course C1')).toBeInTheDocument();
});
test('selecting a semester and creating its exams sends only what is pending', async () => {
  ep1.post.mockImplementation(async url => ({ data: url.endsWith('/preview') ? { exams: [{ key: 'k', program: 'Commerce', semester: '1', existing: false, examname: 'New exam', examcode: 'N1', courses: ['C2'] }] } : { message: '1 exam created' } }));
  show('?view=prepare&session=Odd&type=External'); fireEvent.click(await screen.findByLabelText('Select all courses of Semester 1')); expect(screen.getByText(/2 courses selected/)).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'Create exams' }));
  const box = await screen.findByLabelText('Exam code'); fireEvent.change(box, { target: { value: '' } }); expect(screen.getByRole('button', { name: 'Create 1 exam' })).toBeDisabled(); fireEvent.change(box, { target: { value: 'N2' } }); fireEvent.click(screen.getByRole('button', { name: 'Create 1 exam' }));
  await waitFor(() => expect(ep1.post).toHaveBeenLastCalledWith(expect.stringContaining('/exams/create'), expect.objectContaining({ ids: ['C2'], exams: [{ key: 'k', examname: 'New exam', examcode: 'N2' }] }), expect.anything())); expect(await screen.findByText('1 exam created')).toBeInTheDocument();
});
test('fees are filled in for all and checked', async () => {
  ep1.post.mockResolvedValue({ data: { message: 'ok' } }); show('?view=prepare&session=Odd&type=External'); fireEvent.click(await screen.findByRole('button', { name: 'Set fees' })); await screen.findByText('Same fee for all'); const d = within(document.body);
  fireEvent.change(d.getByLabelText('Fee for each course'), { target: { value: 'abc' } }); expect(d.getByRole('button', { name: 'Fill in' })).toBeDisabled(); fireEvent.change(d.getByLabelText('Fee for each course'), { target: { value: '300' } }); fireEvent.click(d.getByRole('button', { name: 'Fill in' })); fireEvent.click(d.getByRole('button', { name: 'Save fees of 1 course' }));
  await waitFor(() => expect(ep1.post).toHaveBeenCalledWith(expect.stringContaining('/fees'), expect.objectContaining({ rows: [{ id: 'C1', fee: '300', appeal: '' }] }), expect.anything()));
});
test('one exam form is generated for the exam, not for each course', async () => {
  ep1.post.mockResolvedValue({ data: { message: 'Exam form generated for 1 exam' } }); show('?view=prepare&session=Odd&type=External'); fireEvent.click(await screen.findByRole('button', { name: 'Exam form of Commerce' })); fireEvent.click(await screen.findByRole('button', { name: 'Generate 1 form' }));
  await waitFor(() => expect(ep1.post).toHaveBeenCalledWith(expect.stringContaining('/forms/generate'), expect.objectContaining({ ids: ['C1'] }), expect.anything())); expect(screen.queryByLabelText('Form of C1')).toBeNull(); expect(tree(ROWS)[0].steps.form.total).toBe(1);
});
test('the exam belongs to the program and shows its form and students', async () => {
  show('?view=prepare&session=Odd&type=External'); expect(await screen.findByLabelText('Students of Commerce')).toHaveTextContent('12'); expect(people(ROWS)).toEqual({ total: 12, eligible: 10, onroll: 0, sent: 0 }); expect(screen.queryByLabelText('Exam of C1')).toBeNull(); expect(tree(ROWS)[0].steps.exam).toEqual({ done: 0, part: 1, total: 1 });
  fireEvent.click(screen.getByRole('button', { name: 'Exam of Commerce' })); expect(await screen.findByText('2 courses are not in an exam yet.')).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'Generate the form' })); expect(await screen.findByRole('button', { name: 'Generate 1 form' })).toBeInTheDocument();
});
test('fee payment shows paid and not paid, opens the students and emails the selected ones', async () => {
  const get = ep1.get.getMockImplementation(), s = (regno, status, bucket) => ({ id: `E1|${regno}`, regno, student: `Student ${regno}`, email: `${regno}@x.in`, phone: '', section: 'A', photo: '', program: 'Commerce', programcode: 'BCOM', semester: '1', semkey: '1', status, bucket, fee: 100, paid: bucket === 'paid' ? 100 : 0, balance: bucket === 'paid' ? 0 : 100, notes: [], examcode: 'E1', exam: 'Exam 1' });
  ep1.get.mockImplementation(async (url, o) => (url.endsWith('/payments') ? { data: { rows: [{ key: 'e1|bcom|1', paid: 1, unpaid: 2, nofee: 0, cancelled: 0 }] } } : get(url, o))); ep1.post.mockImplementation(async url => ({ data: url.endsWith('/students') ? { senders: [{ id: 'a', mode: 'legacy', label: 'Email configuration: one' }, { id: 'b', mode: 'smtp', label: 'Email settings: two' }], students: [s('1', 'Paid', 'paid'), s('2', 'Not paid', 'unpaid'), s('3', 'Form not submitted', 'unpaid')] } : { sent: 1, failed: 0, results: [{ status: 'Sent' }] } }));
  show('?view=prepare&session=Odd&type=External'); fireEvent.click(await screen.findByRole('button', { name: 'Fee payment of Commerce: 1 paid, 2 not paid' })); expect(await screen.findByText('Student 2')).toBeInTheDocument(); expect(screen.queryByText('Student 1')).toBeNull(); expect(ep1.post).toHaveBeenLastCalledWith(expect.stringContaining('/payments/students'), expect.objectContaining({ ids: ['C1'] }), expect.anything());
  fireEvent.click(screen.getByLabelText('Select E1|2')); fireEvent.click(screen.getByRole('button', { name: 'Email 1 selected' })); fireEvent.click(await screen.findByRole('button', { name: 'Send to 1' })); expect(await screen.findByText('Choose who sends the email')).toBeInTheDocument();
  fireEvent.mouseDown(screen.getByLabelText('Send from *')); fireEvent.click(await screen.findByRole('option', { name: 'Email settings: two' })); fireEvent.change(screen.getByLabelText('Subject *'), { target: { value: 'My subject' } }); fireEvent.click(screen.getByRole('button', { name: 'Send to 1' }));
  await waitFor(() => expect(ep1.post).toHaveBeenLastCalledWith(expect.stringContaining('/payments/send'), expect.objectContaining({ students: [{ regno: '2', examcode: 'E1' }], subject: 'My subject', configid: 'b', mode: 'smtp' }), expect.anything())); expect(await screen.findByText(/Finished: 1 sent/)).toBeInTheDocument();
});
test('grouping, filters and checks', () => {
  expect(tree(ROWS)[0].semesters.map(s => s.count)).toEqual([2, 1]); expect(filterRows(ROWS, { pending: 'exam:todo' })).toHaveLength(2); expect(filterRows(ROWS, { semesters: [{ key: '3' }], query: 'c3' })).toHaveLength(1);
  expect(dateErrors({ startdate: '2026-12-01', enddate: '2026-12-10', lastdate: '2026-12-05' }).lastdate).toBeTruthy(); expect(dateErrors({}).startdate).toBeTruthy(); expect(dateErrors({ lastdate: '2026-11-01' })).toEqual({}); expect(feeError('1,200')).toBe(''); expect(feeError('-1')).toBeTruthy();
});
test('fee payment stands before seat no and barcode, and every box leads somewhere', async () => {
  show('?view=prepare&session=Odd&type=External'); await screen.findByRole('button', { name: 'Give seat numbers' }); const names = screen.getAllByRole('button').map(b => b.getAttribute('aria-label')), at = n => names.indexOf(n);
  expect([at('Make the timetable'), at('View fee payment of all'), at('View attendance of all'), at('Check admit card eligibility'), at('Give seat numbers'), at('Make barcodes')].every((n, i, l) => n >= 0 && (!i || n > l[i - 1]))).toBe(true);
  for (const n of ['Exam fees', 'Dates and fine', 'Exam roll', 'Timetable', 'Seat no', 'Barcode', 'Attendance', 'Admit card']) expect(screen.getByRole('button', { name: `${n} of Commerce` })).toBeEnabled();
  fireEvent.click(screen.getByRole('button', { name: 'Seat no of Commerce' })); expect(await screen.findByText('Post the students to the exam roll first')).toBeInTheDocument();
});
test('a course without an exam opens Create exams from any box', async () => {
  ep1.post.mockResolvedValue({ data: { exams: [] } }); show('?view=prepare&session=Odd&type=External');
  fireEvent.click(await screen.findByRole('button', { name: 'Timetable of C2' })); await waitFor(() => expect(ep1.post).toHaveBeenCalledWith(expect.stringContaining('/exams/preview'), expect.objectContaining({ ids: ['C2'] }), expect.anything()));
});
test('posting shows one line for a course, the students behind the entries, and lets an exam be left out', async () => {
  const line = (id, x) => ({ id, ids: [id], course: 'Physics 1', coursecode: 'PHY1', program: 'Commerce', programcode: 'BCOM', semester: '1', semkey: '1', exam: 'Exam 1', examcode: 'E1', regulations: ['2024', '2026'], elective: false, fresh: ['R1', 'R2'], choice: [], students: 2, onroll: 0, repeated: 0, left: '', ...x });
  const checked = [line('C1', { ids: ['C1', 'C1b'] }), line('X1', { examcode: 'E2', exam: 'Exam 2' }), line('M1', { course: 'Maths', coursecode: 'MAT', fresh: ['R1'] })];
  ep1.post.mockImplementation(async (url, body) => ({ data: url.endsWith('/roll/check') ? { names: { R1: 'Asha', R2: 'Ravi' }, rows: checked } : { results: [{ id: 'C1', course: 'Physics 1', coursecode: 'PHY1', exam: 'Exam 1', added: 2, onroll: 2, note: '' }] } }));
  show('?view=prepare&session=Odd&type=External'); fireEvent.click(await screen.findByLabelText('Select all courses of Semester 1')); fireEvent.click(screen.getByRole('button', { name: 'Post students' }));
  expect(await screen.findByRole('button', { name: 'Post 2 students (5 entries)' })).toBeEnabled(); expect(screen.getByText(/is in 2 exams: Exam 1, Exam 2/)).toBeInTheDocument(); expect(screen.getByText('Where this comes from')).toBeInTheDocument();
  fireEvent.click(screen.getByLabelText('Exam E2')); expect(screen.queryByText(/is in 2 exams/)).toBeNull(); fireEvent.click(screen.getByLabelText('Select Ravi, R2')); expect(screen.getByRole('button', { name: 'Post 1 student (2 entries)' })).toBeEnabled(); fireEvent.click(screen.getByLabelText('Select all (2)')); expect(screen.getByRole('button', { name: 'Post 2 students (3 entries)' })).toBeEnabled();
  fireEvent.click(screen.getByLabelText('Students of PHY1 in E1')); fireEvent.click(screen.getByLabelText('Post Asha to PHY1 in E1')); expect(screen.getByText('1 of 2 to add')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Post 2 students (2 entries)' })); await waitFor(() => expect(ep1.post).toHaveBeenLastCalledWith(expect.stringContaining('/roll/add'), expect.objectContaining({ ids: ['C1', 'C1b', 'M1'], students: { C1: ['R2'], M1: ['R1'] } }), expect.anything())); expect(await screen.findByText('2 student entries added.')).toBeInTheDocument();
});
