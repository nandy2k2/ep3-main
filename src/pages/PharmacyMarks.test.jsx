import React from 'react';
import { render, screen, fireEvent, waitFor, within, act } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import ep1 from '../api/ep1';
import StructuresPage from './PharmacyMarksStructuresPage';
import AssignPage from './PharmacyMarksAssignPage';
import GeneralStructuresPage from './GeneralMarksStructuresPage';
import GeneralAssignPage from './GeneralMarksAssignPage';
import EntryPage, { cellError } from './PharmacyMarksEntryPage';
import ProgressPage, { entryRowsForExcel } from './PharmacyMarksProgressPage';
import ProcessingPage, { flatten, resultColumns } from './PharmacyMarksProcessingPage';
import { structureIssues } from './PharmacyMarksShared';
import * as XLSX from 'xlsx';

let mockShell = 0, mockGrid = 0;
jest.mock('../api/ep1', () => jest.fn());
jest.mock('./MenuPageShell', () => ({ children }) => { mockShell++; return <div>{children}</div>; });
jest.mock('@mui/x-data-grid', () => ({
  GridToolbar: () => null,
  DataGrid: ({ rows, columns }) => { mockGrid++; return <div data-testid="grid">{rows.map((r, i) => <div key={r._id || r.id || i}>{columns.map(c => <span key={c.field}>{c.renderCell ? c.renderCell({ row: r, value: r[c.field] }) : String(r[c.field] ?? '')} </span>)}</div>)}</div>; }
}));
jest.mock('xlsx', () => ({ writeFile: jest.fn(), utils: { book_new: jest.fn(() => ({})), json_to_sheet: jest.fn(x => x), book_append_sheet: jest.fn() } }));

const id = n => String(n).padStart(24, 'a');
const structure = {
  _id: 'S1', name: 'B Pharm theory', fullmarks: 100, scaledfullmarks: 50, roundoff: true, description: '',
  components: [
    { code: 'E', name: 'External', fullmarks: 60, subcomponents: [{ _id: id(1), name: 'Paper', fullmarks: 80, scaledmarks: 60, questions: 2 }] },
    { code: 'M', name: 'M', fullmarks: 40, subcomponents: [{ _id: id(2), name: 'Test', fullmarks: 20, scaledmarks: 40, questions: 1 }] },
    { code: 'I', name: 'I', fullmarks: 0, subcomponents: [] }, { code: 'V', name: 'V', fullmarks: 0, subcomponents: [] }
  ]
};
const summary = { _id: 'S1', name: 'B Pharm theory', fullmarks: 100, scaledfullmarks: 50, roundoff: true, components: 2, subcomponents: 2, courses: 3, issues: [],
  allocation: structure.components.map(c => ({ code: c.code, fullmarks: c.fullmarks })), semesters: [{ semester: '1', courses: 2 }, { semester: '2', courses: 1 }], programs: [{ programcode: 'BP', program: 'B Pharm', courses: 3 }] };
let routes, calls;
const reply = (method, path, data) => { routes[`${method} ${path}`] = data; };
beforeEach(() => {
  jest.clearAllMocks(); mockShell = 0; mockGrid = 0; calls = [];
  routes = {};
  ep1.mockImplementation(async ({ url, method, params, data }) => {
    const path = url.replace('/api/v2/pharmacy-marks', '');
    calls.push({ method, path, params, data });
    const r = routes[`${method} ${path}`];
    if (r === undefined) return { data: [] };
    return { data: typeof r === 'function' ? r(params, data) : r };
  });
});
function Location() { return <output data-testid="location">{useLocation().pathname}</output>; }
const mount = (path, element, pattern) => render(<MemoryRouter initialEntries={[path]}><Location /><Routes><Route path={pattern} element={element} /></Routes></MemoryRouter>);
const choose = async (label, option) => { fireEvent.mouseDown(screen.getByLabelText(new RegExp(`^${label}( \\*)?$`))); fireEvent.click(await screen.findByRole('option', { name: option })); };
const pick = async (label, typed, option) => { const input = screen.getByRole('combobox', { name: new RegExp(`^${label}( \\*)?$`) }); fireEvent.change(input, { target: { value: typed } }); fireEvent.click(await screen.findByRole('option', { name: option })); };

test('structure rules match the server: allocation and sub-component scaling', () => {
  expect(structureIssues(structure)).toEqual([]);
  expect(structureIssues({ ...structure, fullmarks: 90 })).toEqual(['Components allocate 100 of 90 full marks']);
  expect(cellError('5', 10)).toBe(''); expect(cellError('11', 10)).toBe('Above 10'); expect(cellError('1.234', 10)).toBe('Max 2 decimals'); expect(cellError('x', 10)).toBe('Not a number');
});

test('structures drill down: hub card, structure cards with semester and program counts, then components and assign cards', async () => {
  reply('get', '/structures', { structures: [summary], assignments: 4 });
  reply('get', '/structures/S1', { structure, summary, maps: [{ _id: 'M1', academicyear: '2026-27', regulation: 'R1', program: 'B Pharm', programcode: 'BP', semester: '1', course: 'Pharmaceutics', coursecode: 'BP101' }] });
  mount('/pharmacy-marks-structures', <StructuresPage />, '/pharmacy-marks-structures/:structureid?');
  fireEvent.click(await screen.findByRole('button', { name: /^Structures 1/ }));
  expect(screen.getByTestId('location')).toHaveTextContent('/pharmacy-marks-structures/all');
  expect(await screen.findByText('B Pharm theory')).toBeInTheDocument();
  expect(screen.getByText('Sem 1: 2')).toBeInTheDocument();
  expect(screen.getByText('2 components · 2 sub-components')).toBeInTheDocument();
  fireEvent.click(screen.getByText('B Pharm theory'));
  expect(screen.getByTestId('location')).toHaveTextContent('/pharmacy-marks-structures/S1');
  expect(await screen.findByText('Components')).toBeInTheDocument();
  expect(screen.getByText('Assign to courses')).toBeInTheDocument();
  expect(screen.getByText('Pharmaceutics')).toBeInTheDocument();
});

test('component editor saves full marks, scaling, allocation, sub-components, questions and round-off', async () => {
  reply('get', '/structures', { structures: [summary], assignments: 0 });
  reply('get', '/structures/S1', { structure, summary, maps: [] });
  reply('put', '/structures/S1', (_, body) => ({ structure: { ...structure, ...body }, message: 'Structure saved' }));
  mount('/pharmacy-marks-structures/S1', <StructuresPage />, '/pharmacy-marks-structures/:structureid?');
  fireEvent.click(await screen.findByText('Components'));
  const dialog = await screen.findByRole('dialog');
  fireEvent.change(within(dialog).getByLabelText('Full marks of I'), { target: { value: '10' } });
  expect(within(dialog).getByText(/Components allocate 110 of 100 full marks/)).toBeInTheDocument();
  fireEvent.change(within(dialog).getByLabelText('Full marks of E'), { target: { value: '50' } });
  fireEvent.click(within(dialog).getByText('Add regular sub-component to I'));
  const rows = within(dialog).getAllByLabelText(/Sub-component/);
  fireEvent.change(rows[rows.length - 1], { target: { value: 'Assignment' } });
  const full = within(dialog).getAllByLabelText('Full marks'), scaled = within(dialog).getAllByLabelText('Scaled to'), questions = within(dialog).getAllByLabelText('Questions');
  fireEvent.change(full[full.length - 1], { target: { value: '10' } });
  fireEvent.change(scaled[scaled.length - 1], { target: { value: '10' } });
  fireEvent.change(questions[questions.length - 1], { target: { value: '3' } });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Save structure' }));
  await waitFor(() => expect(calls.some(c => c.method === 'put')).toBe(true));
  const body = calls.find(c => c.method === 'put').data;
  expect(body.roundoff).toBe(true);
  expect(body.components.map(c => [c.code, c.fullmarks])).toEqual([['E', 50], ['M', 40], ['I', 10], ['V', 0]]);
  expect(body.components[2].subcomponents).toEqual([{ name: 'Assignment', fullmarks: 10, scaledmarks: 10, questions: 3 }]);
  expect(body.components[0].subcomponents[0]._id).toBe(id(1));
  expect(body.components[2].remedial).toEqual({ maxmarks: null, copied: false, subcomponents: [] });
});

test('assign to courses cascades year, regulation, multi programs with auto codes, semesters and courses', async () => {
  reply('get', '/structures', { structures: [summary], assignments: 0 });
  reply('get', '/structures/S1', { structure, summary, maps: [] });
  reply('get', '/options/years', ['2026-27']);
  reply('get', '/options/regulations', ['R1']);
  reply('get', '/options/programs', [{ programcode: 'BP', program: 'B Pharm' }, { programcode: 'DP', program: 'D Pharm' }]);
  reply('get', '/options/semesters', ['1', '2']);
  reply('get', '/options/courses', [{ program: 'B Pharm', programcode: 'BP', semester: '1', course: 'Pharmaceutics', coursecode: 'BP101', structureid: '' }, { program: 'D Pharm', programcode: 'DP', semester: '1', course: 'Anatomy', coursecode: 'DP101', structureid: 'OTHER', structure: 'Practical' }]);
  reply('post', '/structures/S1/courses', { message: '1 course assigned', skipped: [] });
  mount('/pharmacy-marks-structures/S1', <StructuresPage />, '/pharmacy-marks-structures/:structureid?');
  fireEvent.click(await screen.findByText('Assign to courses'));
  await choose('Academic year', '2026-27');
  await choose('Regulation', 'R1');
  await pick('Programs', 'Pharm', /B Pharm/);
  await pick('Programs', 'D', /D Pharm/);
  expect(screen.getByLabelText('Program codes')).toHaveValue('BP, DP');
  await pick('Semesters', '1', '1');
  await waitFor(() => expect(calls.some(c => c.path === '/options/courses' && c.params.programcodes === 'BP,DP' && c.params.semesters === '1')).toBe(true));
  fireEvent.click(await screen.findByRole('button', { name: 'Select all (1)' }));
  fireEvent.click(screen.getByRole('button', { name: 'Assign 1 course' }));
  await waitFor(() => expect(calls.some(c => c.method === 'post')).toBe(true));
  expect(calls.find(c => c.method === 'post').data).toEqual({ academicyear: '2026-27', regulation: 'R1', courses: [{ programcode: 'BP', semester: '1', coursecode: 'BP101' }] });
});

const setupAssign = () => {
  reply('get', '/options/years', ['2026-27']);
  reply('get', '/options/regulations', ['R1']);
  reply('get', '/options/programs', [{ programcode: 'BP', program: 'B Pharm' }]);
  reply('get', '/options/semesters', ['1']);
  reply('get', '/options/courses', [{ program: 'B Pharm', programcode: 'BP', semester: '1', course: 'Pharmaceutics', coursecode: 'BP101', structureid: 'S1', structure: 'B Pharm theory' }, { program: 'B Pharm', programcode: 'BP', semester: '1', course: 'Unmapped', coursecode: 'BP199', structureid: '' }]);
  reply('get', '/options/structure/S1', { _id: 'S1', name: 'B Pharm theory', components: structure.components });
  reply('get', '/options/exams', [{ exam: 'End semester', examcode: 'ES26', programcode: 'BP' }]);
  reply('get', '/options/users', [{ name: 'Meera Rao', email: 'meera@test', department: 'Pharmaceutics' }]);
  reply('get', '/assignments', [{ _id: 'A0', program: 'B Pharm', semester: '1', course: 'Old course', coursecode: 'BP100', componentcode: 'M', subcomponents: 'Test', username: 'Ravi', useremail: 'ravi@test', exam: 'Mid', window: 'Open', status: 'Active', startdate: '2026-01-01', enddate: '2026-01-05' }]);
  reply('post', '/assignments', { message: '1 assignment created' });
};

test('entry assignment: cascade, auto program and exam codes, component sub-components, user search and dates', async () => {
  setupAssign();
  mount('/pharmacy-marks-entry-assignment', <AssignPage />, '/pharmacy-marks-entry-assignment');
  await choose('Academic year', '2026-27');
  expect(await screen.findByText('Old course')).toBeInTheDocument();
  await waitFor(() => expect(calls.find(c => c.path === '/options/exams')?.params).toEqual({ academicyear: '2026-27' }));
  await choose('Regulation', 'R1');
  await pick('Program', 'B', /B Pharm/);
  expect(screen.getByLabelText('Program code')).toHaveValue('BP');
  await choose('Semester', '1');
  fireEvent.change(screen.getByRole('combobox', { name: /^Courses/ }), { target: { value: 'Pharm' } });
  expect((await screen.findByRole('option', { name: /Unmapped/ })).getAttribute('aria-disabled')).toBe('false');
  fireEvent.click(screen.getByRole('option', { name: /Pharmaceutics/ }));
  await choose('Component', /^E · External/);
  fireEvent.click(screen.getByLabelText(/Paper · 2Q · 80/));
  const user = screen.getByRole('combobox', { name: /^User for marks entry/ });
  act(() => user.focus());
  fireEvent.change(user, { target: { value: 'M' } });
  fireEvent.change(user, { target: { value: 'Me' } });
  fireEvent.click(await screen.findByRole('option', { name: /Meera Rao/ }, { timeout: 2000 }));
  expect(calls.filter(c => c.path === '/options/users').map(c => c.params.search)).toEqual(['Me']);
  fireEvent.change(screen.getByLabelText(/^Start date/), { target: { value: '2026-03-01' } });
  fireEvent.change(screen.getByLabelText(/^End date/), { target: { value: '2026-03-10' } });
  await pick('Exam', 'End', /End semester/);
  expect(screen.getByLabelText('Exam code')).toHaveValue('ES26');
  fireEvent.click(screen.getByRole('button', { name: /^Assign/ }));
  await waitFor(() => expect(calls.some(c => c.method === 'post')).toBe(true));
  expect(calls.find(c => c.method === 'post').data).toEqual({ academicyear: '2026-27', regulation: 'R1', programcode: 'BP', semester: '1', coursecodes: ['BP101'], componentcode: 'E', subcomponentids: [id(1)], useremail: 'meera@test', startdate: '2026-03-01', enddate: '2026-03-10', examcode: 'ES26', mode: 'Regular', kind: 'pharmacy' });
});

test('a course without a marks structure can be chosen; its structure is picked on the same screen', async () => {
  setupAssign();
  reply('get', '/options/structures', [{ _id: 'S1', name: 'B Pharm theory', kind: 'pharmacy', fullmarks: 100 }]);
  mount('/pharmacy-marks-entry-assignment', <AssignPage />, '/pharmacy-marks-entry-assignment');
  await choose('Academic year', '2026-27'); await choose('Regulation', 'R1'); await pick('Program', 'B', /B Pharm/); await choose('Semester', '1');
  await pick('Courses', 'Unm', /Unmapped/);
  expect(await screen.findByText(/Unmapped has no marks structure yet/)).toBeInTheDocument();
  expect(screen.queryByLabelText(/^Component/)).not.toBeInTheDocument();
  await pick('Marks structure', 'B', /Pharmacy · 100 marks/);
  await choose('Component', /^E · External/);
  fireEvent.click(screen.getByLabelText(/Paper · 2Q · 80/));
  const user = screen.getByRole('combobox', { name: /^User for marks entry/ }); act(() => user.focus());
  fireEvent.change(user, { target: { value: 'Me' } }); fireEvent.click(await screen.findByRole('option', { name: /Meera Rao/ }, { timeout: 2000 }));
  fireEvent.change(screen.getByLabelText(/^Start date/), { target: { value: '2026-03-01' } }); fireEvent.change(screen.getByLabelText(/^End date/), { target: { value: '2026-03-10' } });
  await pick('Exam', 'End', /End semester/); fireEvent.click(screen.getByRole('button', { name: /^Assign/ }));
  await waitFor(() => expect(calls.find(c => c.method === 'post')?.data).toMatchObject({ coursecodes: ['BP199'], structureid: 'S1', componentcode: 'E' }));
}, 30000);

test('typing in assignment search or the user picker does not re-render the shell or the grid', async () => {
  setupAssign();
  mount('/pharmacy-marks-entry-assignment', <AssignPage />, '/pharmacy-marks-entry-assignment');
  await choose('Academic year', '2026-27');
  await screen.findByText('Old course');
  const shell = mockShell, grid = mockGrid, requests = calls.length;
  const search = screen.getByPlaceholderText('Search assignments');
  for (const ch of ['O', 'Ol', 'Old']) fireEvent.change(search, { target: { value: ch } });
  expect(search).toHaveValue('Old');
  const user = screen.getByRole('combobox', { name: /^User for marks entry/ });
  act(() => user.focus());
  fireEvent.change(user, { target: { value: 'R' } });
  expect(user).toHaveValue('R');
  expect(mockShell).toBe(shell); expect(mockGrid).toBe(grid); expect(calls.length).toBe(requests);
});

const sheet = window => ({
  assignment: { _id: 'A1', course: 'Pharmaceutics', coursecode: 'BP101', semester: '1', program: 'B Pharm', exam: 'End semester', examcode: 'ES26', componentcode: 'E', component: 'External', window, startdate: '2026-03-01', enddate: '2026-03-10' },
  subcomponents: [{ _id: id(1), name: 'Paper', questions: 2, fullmarks: 80 }],
  students: [{ regno: 'S1', student: 'Asha' }, { regno: 'S2', student: 'Ravi' }],
  marks: { S2: { [id(1)]: { questions: [10, null], total: 10 } } }
});

test('marks entry: assignment cards open the sheet directly; questions are columns; question-wise marks are saved', async () => {
  reply('get', '/entry/mine', { today: '2026-03-05', rows: [{ _id: 'A1', course: 'Pharmaceutics', coursecode: 'BP101', semester: '1', program: 'B Pharm', exam: 'End semester', examcode: 'ES26', componentcode: 'E', component: 'External', subcomponents: [{ _id: id(1), name: 'Paper', questions: 2, fullmarks: 80 }], window: 'Open', startdate: '2026-03-01', enddate: '2026-03-10', percent: 50, students: 2, studentsdone: 1 }] });
  reply('get', '/entry/sheet/A1', sheet('Open'));
  reply('post', '/entry/sheet/A1', { message: 'Saved' });
  mount('/pharmacy-marks-entry', <EntryPage />, '/pharmacy-marks-entry/:assignmentid?');
  fireEvent.click(await screen.findByRole('button', { name: 'Enter marks for Pharmaceutics E' }));
  expect(screen.getByTestId('location')).toHaveTextContent('/pharmacy-marks-entry/A1');
  expect(await screen.findByLabelText('S2 Paper Q1')).toHaveValue('10');
  expect(screen.getByText('Q2')).toBeInTheDocument();
  const shell = mockShell;
  fireEvent.change(screen.getByLabelText('S1 Paper Q1'), { target: { value: '30' } });
  fireEvent.change(screen.getByLabelText('S1 Paper Q2'), { target: { value: '12.5' } });
  expect(mockShell).toBe(shell);
  expect(screen.getByText('42.5')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Save 1 student' }));
  await waitFor(() => expect(calls.some(c => c.method === 'post')).toBe(true));
  expect(calls.find(c => c.method === 'post').data).toEqual({ rows: [{ regno: 'S1', marks: { [id(1)]: ['30', '12.5'] } }] });
});

test('marks entry blocks invalid marks and is read-only outside the window', async () => {
  reply('get', '/entry/sheet/A1', sheet('Open'));
  const view = mount('/pharmacy-marks-entry/A1', <EntryPage />, '/pharmacy-marks-entry/:assignmentid?');
  fireEvent.change(await screen.findByLabelText('S1 Paper Q1'), { target: { value: '90' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save 1 student' }));
  expect(await screen.findByText(/Fix the highlighted marks first: S1 \(Paper\)/)).toBeInTheDocument();
  expect(calls.some(c => c.method === 'post')).toBe(false);
  view.unmount();
  reply('get', '/entry/sheet/A1', sheet('Closed'));
  mount('/pharmacy-marks-entry/A1', <EntryPage />, '/pharmacy-marks-entry/:assignmentid?');
  expect(await screen.findByText(/Marks entry closed on 2026-03-10/)).toBeInTheDocument();
  expect(screen.getByLabelText('S1 Paper Q1')).toBeDisabled();
  expect(screen.queryByRole('button', { name: /Save/ })).not.toBeInTheDocument();
});

test('progress: year then exam, cards with completion, search and component filter, export of all entered data', async () => {
  reply('get', '/progress/options', p => (p.academicyear ? { years: ['2026-27'], exams: [{ exam: 'End semester', examcode: 'ES26' }] } : { years: ['2026-27'], exams: [] }));
  const card = (x, extra) => ({ _id: x, program: 'B Pharm', programcode: 'BP', semester: '1', coursecode: 'C' + x, component: '', subcomponents: ['Paper'], username: 'Meera', window: 'Open', startdate: '2026-03-01', enddate: '2026-03-10', students: 2, expected: 2, studentsdone: 0, ...extra });
  reply('get', '/progress', [card('1', { course: 'Pharmaceutics', componentcode: 'E', entered: 2, percent: 100, studentsdone: 2 }), card('2', { course: 'Anatomy', componentcode: 'M', entered: 1, percent: 50 })]);
  reply('get', '/export', [{ program: 'B Pharm', programcode: 'BP', coursecode: 'C1', regno: 'S1', questions: [1, 2, 3], total: 6, componentcode: 'E', subcomponent: 'Paper' }]);
  mount('/pharmacy-marks-progress', <ProgressPage />, '/pharmacy-marks-progress');
  await choose('Academic year', '2026-27');
  await pick('Exam', 'End', /End semester/);
  expect(await screen.findByText('Pharmaceutics')).toBeInTheDocument();
  expect(screen.getByText('Anatomy')).toBeInTheDocument();
  expect(screen.getByText('100%')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'M' }));
  expect(screen.queryByText('Pharmaceutics')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'M' }));
  jest.useFakeTimers();
  fireEvent.change(screen.getByPlaceholderText('Search course, user, sub-component'), { target: { value: 'pharmaceutics' } });
  act(() => { jest.advanceTimersByTime(300); });
  jest.useRealTimers();
  expect(screen.queryByText('Anatomy')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Export all entered data' }));
  await waitFor(() => expect(XLSX.writeFile).toHaveBeenCalled());
  expect(calls.find(c => c.path === '/export').params).toEqual({ academicyear: '2026-27', examcode: 'ES26' });
  expect(entryRowsForExcel([{ regno: 'S1', questions: [1, null], total: 1 }, { regno: 'S2', questions: [1, 2, 3], total: 6 }])[0]).toMatchObject({ Q1: 1, Q2: '', Q3: '', Total: 1 });
});

const processed = [{ _id: 'R1', regno: 'S1', student: 'Asha', program: 'B Pharm', programcode: 'BP', semester: '1', course: 'Pharmaceutics', coursecode: 'BP101', structure: 'B Pharm theory',
  subcomponents: [{ componentcode: 'M', name: 'Test', raw: 15, fullmarks: 20, scaled: 30, scaledmarks: 40, entered: true }, { componentcode: 'E', name: 'Paper', raw: 0, fullmarks: 80, scaled: 0, scaledmarks: 60, entered: false }],
  components: [{ code: 'M', name: 'M', obtained: 30, fullmarks: 40 }, { code: 'E', name: 'External', obtained: 0, fullmarks: 60 }], obtained: 30, fullmarks: 100, scaled: 15, scaledfullmarks: 50, final: 15, roundoff: true, status: 'Incomplete', missing: ['E · Paper'] }];

test('processing columns follow E M I V and Excel has component totals and sub-component detail', () => {
  const plan = resultColumns(processed);
  expect(plan.subs.map(s => s.key)).toEqual(['E|Regular|Paper', 'M|Regular|Test']);
  const [detail] = flatten(processed, plan), [brief] = flatten(processed, plan, false);
  expect(detail).toMatchObject({ 'E · Paper raw (80)': 'Not entered', 'M · Test raw (20)': 15, 'M · Test scaled (40)': 30, 'E total (60)': 0, 'M total (40)': 30, 'Final marks': 15, Status: 'Incomplete', Missing: 'E · Paper' });
  expect(Object.keys(brief).some(k => k.includes('raw'))).toBe(false);
});

test('processing: cascade, process posts the selection, grid shows results and Excel downloads', async () => {
  reply('get', '/progress/options', p => (p.academicyear ? { years: ['2026-27'], exams: [{ exam: 'End semester', examcode: 'ES26' }] } : { years: ['2026-27'], exams: [] }));
  reply('get', '/process/courses', [{ programcode: 'BP', program: 'B Pharm', semester: '1', coursecode: 'BP101', course: 'Pharmaceutics' }]);
  reply('post', '/process', { message: 'Processed 1 student result', blocked: [], rows: processed });
  mount('/pharmacy-marks-processing', <ProcessingPage />, '/pharmacy-marks-processing');
  await choose('Academic year', '2026-27');
  await pick('Exam', 'End', /End semester/);
  await pick('Program', 'B', /B Pharm/);
  expect(screen.getByLabelText('Program code')).toHaveValue('BP');
  await choose('Semester', '1');
  await pick('Courses', 'Pharm', /Pharmaceutics/);
  expect(screen.getByLabelText('Course codes')).toHaveValue('BP101');
  fireEvent.click(screen.getByRole('button', { name: 'Process' }));
  expect(await screen.findByText('Processed 1 student result')).toBeInTheDocument();
  expect(calls.find(c => c.path === '/process').data).toEqual({ academicyear: '2026-27', examcode: 'ES26', programcode: 'BP', semester: '1', coursecodes: ['BP101'], mode: 'Regular' });
  expect(within(screen.getByTestId('grid')).getByText('Asha', { exact: false })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Download Excel' }));
  expect(XLSX.utils.book_append_sheet.mock.calls.map(c => c[2])).toEqual(['Component totals', 'With sub-components']);
});

test('remedial set: tab per component, optional max marks with the blank rule shown, copy regular to remedial', async () => {
  reply('get', '/structures', { structures: [summary], assignments: 0 });
  reply('get', '/structures/S1', { structure, summary, maps: [] });
  reply('put', '/structures/S1', (_, body) => ({ structure: { ...structure, ...body }, message: 'Structure saved' }));
  mount('/pharmacy-marks-structures/S1', <StructuresPage />, '/pharmacy-marks-structures/:structureid?');
  fireEvent.click(await screen.findByText('Components'));
  const dialog = await screen.findByRole('dialog');
  fireEvent.click(within(within(dialog).getByRole('group', { name: 'E sub-component set' })).getByRole('button', { name: /Remedial/ }));
  expect(within(dialog).getByText('If Remedial max marks is blank, the actual remedial marks are counted', { selector: 'b' })).toBeInTheDocument();
  fireEvent.change(within(dialog).getByLabelText('E remedial max marks'), { target: { value: '70' } });
  expect(within(dialog).getByText('Cannot be more than 60')).toBeInTheDocument();
  fireEvent.change(within(dialog).getByLabelText('E remedial max marks'), { target: { value: '30' } });
  fireEvent.click(within(dialog).getByLabelText('Copy E regular to remedial'));
  expect(within(dialog).getByLabelText('E remedial sub-component 1 name')).toHaveValue('Paper');
  expect(within(dialog).getByLabelText('E remedial sub-component 1 name')).toBeDisabled();
  fireEvent.click(within(dialog).getByRole('button', { name: 'Save structure' }));
  await waitFor(() => expect(calls.some(c => c.method === 'put')).toBe(true));
  const body = calls.find(c => c.method === 'put').data;
  expect(body.components[0].remedial).toEqual({ maxmarks: 30, copied: true, subcomponents: [{ name: 'Paper', fullmarks: 80, scaledmarks: 60, questions: 2 }] });
  expect(body.components[1].remedial).toEqual({ maxmarks: null, copied: false, subcomponents: [] });
});

test('general marks structure: free component names, add and remove components, saved as kind general', async () => {
  reply('get', '/structures', { structures: [], assignments: 0 });
  reply('post', '/structures', { structure: null, message: 'Structure created' });
  mount('/general-marks-structures/all', <GeneralStructuresPage />, '/general-marks-structures/:structureid?');
  fireEvent.click(await screen.findByRole('button', { name: 'New general structure' }));
  expect(calls.find(c => c.path === '/structures').params).toEqual({ kind: 'general' });
  const dialog = await screen.findByRole('dialog');
  fireEvent.change(within(dialog).getByLabelText(/^Structure name/), { target: { value: 'Lab' } });
  fireEvent.change(within(dialog).getByLabelText('Component 1 name'), { target: { value: 'Practical' } });
  fireEvent.change(within(dialog).getByLabelText('Full marks of component 1'), { target: { value: '100' } });
  fireEvent.click(within(dialog).getByText('Add regular sub-component to Practical'));
  fireEvent.change(within(dialog).getByLabelText('Practical sub-component 1 name'), { target: { value: 'Experiment' } });
  fireEvent.change(within(dialog).getByLabelText('Practical sub-component 1 full marks'), { target: { value: '50' } });
  fireEvent.change(within(dialog).getByLabelText('Practical sub-component 1 scaled to'), { target: { value: '100' } });
  fireEvent.change(within(dialog).getByLabelText('Practical sub-component 1 questions'), { target: { value: '4' } });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Add component' }));
  fireEvent.change(within(dialog).getByLabelText('Component 2 name'), { target: { value: 'Record' } });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Remove component 2' }));
  expect(within(dialog).queryByLabelText('Component 2 name')).not.toBeInTheDocument();
  fireEvent.click(within(dialog).getByRole('button', { name: 'Create structure' }));
  await waitFor(() => expect(calls.some(c => c.method === 'post')).toBe(true));
  const body = calls.find(c => c.method === 'post').data;
  expect(body.kind).toBe('general');
  expect(body.components).toEqual([{ code: '', name: 'Practical', fullmarks: 100, trackpass: false, passmarks: null, subcomponents: [{ name: 'Experiment', fullmarks: 50, scaledmarks: 100, questions: 4 }], remedial: { maxmarks: null, copied: false, subcomponents: [] } }]);
});

test('remedial assignment lists only remedial sub-components; courses of either kind can be chosen on both pages', async () => {
  setupAssign();
  const comps = structure.components.map(c => (c.code === 'E' ? { ...c, remedial: { maxmarks: 30, subcomponents: [{ _id: id(11), name: 'Paper retest', questions: 2, fullmarks: 80 }] } } : { ...c, remedial: { maxmarks: null, subcomponents: [] } }));
  reply('get', '/options/structure/S1', { _id: 'S1', name: 'B Pharm theory', components: comps });
  const view = mount('/pharmacy-marks-entry-assignment', <AssignPage />, '/pharmacy-marks-entry-assignment');
  await choose('Academic year', '2026-27');
  await choose('Regulation', 'R1');
  await pick('Program', 'B', /B Pharm/);
  await choose('Semester', '1');
  await pick('Courses', 'Pharm', /Pharmaceutics/);
  fireEvent.click(await screen.findByRole('button', { name: 'Remedial' }));
  fireEvent.mouseDown(screen.getByLabelText(/^Component/));
  const options = await screen.findAllByRole('option');
  expect(options.map(o => o.textContent)).toEqual(['E · External (60) · max 30']);
  fireEvent.click(options[0]);
  expect(screen.getByText('Remedial sub-components:')).toBeInTheDocument();
  expect(screen.queryByLabelText(/^Paper · 2Q/)).not.toBeInTheDocument();
  fireEvent.click(screen.getByLabelText(/Paper retest · 2Q · 80/));
  const user = screen.getByRole('combobox', { name: /^User for marks entry/ });
  act(() => user.focus());
  fireEvent.change(user, { target: { value: 'Me' } });
  fireEvent.click(await screen.findByRole('option', { name: /Meera Rao/ }, { timeout: 2000 }));
  fireEvent.change(screen.getByLabelText(/^Start date/), { target: { value: '2026-03-01' } });
  fireEvent.change(screen.getByLabelText(/^End date/), { target: { value: '2026-03-10' } });
  await pick('Exam', 'End', /End semester/);
  fireEvent.click(screen.getByRole('button', { name: /^Assign/ }));
  await waitFor(() => expect(calls.some(c => c.method === 'post')).toBe(true));
  expect(calls.find(c => c.method === 'post').data).toMatchObject({ componentcode: 'E', mode: 'Remedial', kind: 'pharmacy', subcomponentids: [id(11)] });
  view.unmount();
  calls.length = 0;
  reply('get', '/options/courses', [{ program: 'B Pharm', programcode: 'BP', semester: '1', course: 'Pharmaceutics', coursecode: 'BP101', structureid: 'S1', structure: 'B Pharm theory', structurekind: 'pharmacy' }, { program: 'B Pharm', programcode: 'BP', semester: '1', course: 'Lab work', coursecode: 'BP150', structureid: 'G1', structure: 'Lab', structurekind: 'general' }]);
  mount('/general-marks-entry-assignment', <GeneralAssignPage />, '/general-marks-entry-assignment');
  expect(await screen.findByText('General marks entry assignment', { selector: 'h5' })).toBeInTheDocument();
  await choose('Academic year', '2026-27');
  await waitFor(() => expect(calls.find(c => c.path === '/assignments')?.params).toEqual({ academicyear: '2026-27', kind: 'general' }));
  await choose('Regulation', 'R1');
  await pick('Program', 'B', /B Pharm/);
  await choose('Semester', '1');
  fireEvent.change(screen.getByRole('combobox', { name: /^Courses/ }), { target: { value: 'a' } });
  expect((await screen.findByRole('option', { name: /Pharmaceutics/ })).getAttribute('aria-disabled')).toBe('false');
  expect(screen.getByRole('option', { name: /Lab work/ }).getAttribute('aria-disabled')).toBe('false');
}, 30000);

test('remedial processing: mode is sent with the cascade and processing; Excel shows where each component came from', async () => {
  const rem = [{ ...processed[0], mode: 'Remedial', subcomponents: [{ componentcode: 'E', set: 'Remedial', name: 'Paper', raw: 70, fullmarks: 80, scaled: 52.5, scaledmarks: 60, entered: true }, processed[0].subcomponents[0]],
    components: [{ code: 'M', name: 'M', obtained: 30, fullmarks: 40, remedial: false }, { code: 'E', name: 'External', obtained: 30, fullmarks: 60, remedial: true, actual: 52.5, maxmarks: 30 }] }];
  const plan = resultColumns(rem), [row] = flatten(rem, plan);
  expect(row).toMatchObject({ 'E · Paper (Remedial) raw (80)': 70, 'E total (60)': 30, 'E from': 'Remedial (52.5 capped at 30)', 'M from': 'Regular', Set: 'Remedial' });
  reply('get', '/progress/options', p => (p.academicyear ? { years: ['2026-27'], exams: [{ exam: 'End semester', examcode: 'ES26' }] } : { years: ['2026-27'], exams: [] }));
  reply('get', '/process/courses', [{ programcode: 'BP', program: 'B Pharm', semester: '1', coursecode: 'BP101', course: 'Pharmaceutics' }]);
  reply('post', '/process', { message: 'Processed 1 remedial student result', blocked: [], rows: rem });
  mount('/pharmacy-marks-processing', <ProcessingPage />, '/pharmacy-marks-processing');
  fireEvent.click(await screen.findByRole('button', { name: 'Remedial' }));
  expect(screen.getByText('Remedial marks processing')).toBeInTheDocument();
  await choose('Academic year', '2026-27');
  await pick('Exam', 'End', /End semester/);
  await waitFor(() => expect(calls.find(c => c.path === '/process/courses')?.params).toEqual({ academicyear: '2026-27', examcode: 'ES26', mode: 'Remedial' }));
  await pick('Program', 'B', /B Pharm/);
  await choose('Semester', '1');
  fireEvent.click(screen.getByRole('button', { name: 'Process' }));
  expect(await screen.findByText('Processed 1 remedial student result')).toBeInTheDocument();
  expect(calls.find(c => c.path === '/process').data).toMatchObject({ mode: 'Remedial', programcode: 'BP', semester: '1' });
});

test('typing in the structure editor (regular or remedial) does not re-render the shell or the course grid, and saves the latest value', async () => {
  const maps = [{ _id: 'M1', academicyear: '2026-27', regulation: 'R1', program: 'B Pharm', programcode: 'BP', semester: '1', course: 'Pharmaceutics', coursecode: 'BP101' }];
  reply('get', '/structures', { structures: [summary], assignments: 0 });
  reply('get', '/structures/S1', { structure, summary, maps });
  reply('put', '/structures/S1', (_, body) => ({ structure: { ...structure, ...body }, message: 'Structure saved' }));
  mount('/pharmacy-marks-structures/S1', <StructuresPage />, '/pharmacy-marks-structures/:structureid?');
  fireEvent.click(await screen.findByText('Components'));
  const dialog = await screen.findByRole('dialog');
  await waitFor(() => expect(mockGrid).toBeGreaterThan(0));
  const shell = mockShell, grid = mockGrid, requests = calls.length;
  for (const v of ['P', 'Pa', 'Paper A']) fireEvent.change(within(dialog).getByLabelText('E sub-component 1 name'), { target: { value: v } });
  fireEvent.click(within(within(dialog).getByRole('group', { name: 'M sub-component set' })).getByRole('button', { name: /Remedial/ }));
  fireEvent.click(within(dialog).getByText('Add remedial sub-component to M'));
  for (const v of ['R', 'Retest']) fireEvent.change(within(dialog).getByLabelText('M remedial sub-component 1 name'), { target: { value: v } });
  expect(mockShell).toBe(shell); expect(mockGrid).toBe(grid); expect(calls.length).toBe(requests);
  fireEvent.click(within(dialog).getByRole('button', { name: 'Save structure' }));
  await waitFor(() => expect(calls.some(c => c.method === 'put')).toBe(true));
  const body = calls.find(c => c.method === 'put').data;
  expect(body.components[0].subcomponents[0].name).toBe('Paper A');
  expect(body.components[1].remedial.subcomponents[0].name).toBe('Retest');
});
