import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import ep1 from '../api/ep1';
import templates from './onboardingTemplates.json';
import Page, { recordsOf } from './AcademicCoordinatorDashboard2';
import { fieldErrors, questionErrors } from './AcademicCoordinatorEditors';
import { creditState, excelDate, rollup } from './academicCoordinatorModel';

let mockShell = 0;
jest.mock('./MenuPageShell', () => ({ __esModule: true, default: ({ children }) => { mockShell++; return <div>{children}</div>; } }));
jest.mock('../api/ep1', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
jest.setTimeout(60000);
const NONE = { syllabus: 0, coverage: 0, co: 0, copo: 0, assignment: 0, material: 0, lesson: 0, sequence: 0, online: 0, component: 0, marks: 0, structure: null, teachers: [], hours: 0 };
const course = (id, name, x) => ({ _id: id, academicyear: '2026-27', regulation: 'R1', program: 'BSc Physics', programcode: 'BSC', type: 'Major', subject: 'Phy', semester: '1', course: name, coursecode: id.toUpperCase(), coursetype: 'Theory', deliverytype: 'Compulsory', credit: 4, ...NONE, ...x });
const C1 = course('c1', 'Optics', { teachers: ['Asha Rao'], hours: 4, syllabus: 1, coverage: 60, co: 1 }), OVER = { academicyear: '2026-27', restricted: false, programs: [{ key: 'bsc|r1', programcode: 'BSC', program: 'BSc Physics', regulation: 'R1', department: 'Science', inmaster: true, totalcredits: 10, creditsyear: '2026-27', po: 1, pso: 0, peo: 0 }, { key: 'ma|', programcode: 'MA', program: 'MA English', regulation: '', department: '', inmaster: true, totalcredits: 80, creditsyear: '2026-27', po: 0, pso: 0, peo: 0 }], courses: [C1, course('c2', 'Heat', { semester: '2' })] };
const D = { course: C1, syllabus: [{ _id: 's1', module: 'Waves', syllabus: 'Interference', coveragepercentage: 60 }], co: [{ _id: 'o1', conumber: 'CO1', co: 'Explain waves', bloomlevels: ['Apply'] }], assignment: [], material: [], lesson: [{ _id: 'l1', title: 'Light' }], lecture: [], sequence: [], quiz: [], descriptive: [], other: [], used: {}, outcomes: [{ _id: 'p1', kind: 'PO', code: 'PO1', outcome: 'Know' }], workload: [{ _id: 'w1', facultyname: 'Asha Rao', facultyemail: 'asha@x.in', hoursperweek: 4 }], teachers: [{ email: 'asha@x.in', name: 'Asha Rao' }], groups: [], mindmaps: [], mappings: [{ kind: 'PO', revision: 3, cells: [] }], components: [], structure: null };
const Where = () => <span data-testid="where">{useLocation().search}</span>;
const show = (q = '') => render(<MemoryRouter initialEntries={[`/x${q}`]}><Page /><Where /></MemoryRouter>), IN = '?year=2026-27&program=bsc%7Cr1&semester=1&course=c1';
beforeEach(() => { mockShell = 0; ep1.post.mockReset(); ep1.get.mockReset(); ep1.get.mockImplementation(async url => { const d = { options: { years: ['2026-27'], current: '2026-27' }, overview: OVER, course: D, insights: { minimum: 75, streak: 3, classes: 4, held: 8, present: 6, percentage: 75, students: 2, short: 1, absent: 0, risk: 1, courses: [], weeks: [], rows: [] } }[url.split('/').pop()]; if (!d) throw Error(url); return { data: d }; }); });

test('figures: credits against courses, completeness, Excel dates', () => {
  const r = rollup(OVER.courses); expect([r.n, r.credits, r.done.syllabus]).toEqual([2, 8, 1]);
  expect(creditState(10, r).text).toBe('2 credits short'); expect(creditState(8, r).ok).toBe(true); expect(creditState(0, r).text).toMatch(/not set/); expect(creditState(6, r).text).toBe('2 credits over');
  expect(creditState(4, rollup([OVER.courses[0], { ...OVER.courses[1], deliverytype: 'Elective' }])).ok).toBe(true);
  expect(excelDate(46400)).toBe('2027-01-13'); expect(excelDate(46400.4375, true)).toBe('2027-01-13 10:30'); expect(excelDate('15/01/2027')).toBe('2027-01-15');
});
test('cards lead from programs to semesters, courses and details', async () => {
  show(); fireEvent.click(await screen.findByRole('button', { name: 'Open BSc Physics R1' })); expect(await screen.findByText('2 credits short')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Open Semester 1' })); fireEvent.click(await screen.findByRole('button', { name: 'Open Optics' }));
  fireEvent.click(await screen.findByRole('button', { name: /^Syllabus: 1/ })); expect(await screen.findByText('Interference')).toBeInTheDocument(); expect(screen.getByText(/40% is left/)).toBeInTheDocument();
  expect(screen.getByTestId('where')).toHaveTextContent('area=syllabus'); fireEvent.click(screen.getByRole('button', { name: 'All programs' })); expect(await screen.findByRole('button', { name: /Open MA English/ })).toBeInTheDocument();
});
test('a figure at the top filters the programs', async () => {
  show(); await screen.findByRole('button', { name: /Open MA English/ }); fireEvent.click(within(screen.getByRole('group', { name: 'Filter' })).getByText('Courses without syllabus'));
  expect(screen.queryByRole('button', { name: /Open MA English/ })).toBeNull(); expect(screen.getByRole('button', { name: /Open BSc/ })).toBeInTheDocument();
});
test('popup: errors on the fields, typing does not redraw the page, the latest value is saved', async () => {
  show(`${IN}&area=assignment`); fireEvent.click(await screen.findByRole('button', { name: 'Add assignment' })); const box = await screen.findByRole('dialog');
  fireEvent.click(within(box).getByRole('button', { name: 'Save' })); expect(within(box).getByText('Enter the title')).toBeInTheDocument(); expect(ep1.post).not.toHaveBeenCalled();
  const before = mockShell; for (const v of ['S', 'Se', 'Set 1']) fireEvent.change(within(box).getByLabelText('Title *'), { target: { value: v } }); expect(mockShell).toBe(before);
  fireEvent.change(within(box).getByLabelText('Due date *'), { target: { value: '2027-02-01' } }); fireEvent.change(within(box).getByLabelText('Full marks *'), { target: { value: '20' } });
  ep1.post.mockRejectedValueOnce({ response: { status: 400, data: { message: 'This title already exists', errors: { title: 'This title already exists' } } } }); fireEvent.click(within(box).getByRole('button', { name: 'Save' })); expect((await within(box).findAllByText('This title already exists')).length).toBeGreaterThan(1);
  fireEvent.change(within(box).getByLabelText('Title *'), { target: { value: 'Set 2' } }); ep1.post.mockResolvedValueOnce({ data: { message: 'Assignment added' } }); fireEvent.click(within(box).getByRole('button', { name: 'Save' })); expect(await screen.findByText('Assignment added')).toBeInTheDocument();
  expect(ep1.post.mock.calls[1][0]).toMatch(/save\/assignment$/); expect(ep1.post.mock.calls[1][1]).toMatchObject({ courseid: 'c1', title: 'Set 2', facultyemail: 'asha@x.in' });
});
test('mapping sends the clicked values with the revision', async () => {
  show(`${IN}&area=copo`); fireEvent.click(await screen.findByRole('button', { name: 'Edit mapping' })); const cell = await screen.findByRole('button', { name: 'CO1 PO1: empty' }); fireEvent.click(cell); fireEvent.click(cell);
  ep1.post.mockResolvedValueOnce({ data: { message: 'CO-PO mapping saved' } }); fireEvent.click(screen.getByRole('button', { name: 'Save mapping' })); await waitFor(() => expect(ep1.post).toHaveBeenCalled()); expect(ep1.post.mock.calls[0][1]).toMatchObject({ kind: 'PO', revision: 3, cells: [{ coid: 'o1', targetid: 'p1', value: 2 }] });
});
test('an overlapping quiz is saved only after a second click', async () => {
  show(`${IN}&area=online`); fireEvent.click(await screen.findByRole('button', { name: 'Add assessment' })); const box = await screen.findByRole('dialog'), type = (l, v) => fireEvent.change(within(box).getByLabelText(l), { target: { value: v } });
  type('Title *', 'Q'); type('Starts *', '2027-01-10T10:00'); type('Ends *', '2027-01-10T11:00'); type('Question 1 text *', 'a?'); type('Option A', 'x'); type('Option B', 'y');
  ep1.post.mockRejectedValueOnce({ response: { status: 409, data: { message: 'This time overlaps with Old.', code: 'OVERLAP' } } }); fireEvent.click(within(box).getByRole('button', { name: 'Save' })); const again = await within(box).findByRole('button', { name: 'Save anyway' });
  ep1.post.mockResolvedValueOnce({ data: { message: 'Quiz added' } }); fireEvent.click(again); expect(await screen.findByText('Quiz added')).toBeInTheDocument(); expect(ep1.post.mock.calls[1][1].confirm).toBe(true);
});
test('rules in the popups, and templates that match the importer', () => {
  expect(fieldErrors('sequence', { lessonresourceid: 'l1', title: 'a', sequence: 1, contenttype: 'Video Link' }, D)).toEqual({ videolink: 'Enter the videolink'.replace('videolink', 'video link') }); expect(fieldErrors('material', { title: 'a', facultyemail: 'asha@x.in', url: 'abc' }, D).url).toMatch(/full link/);
  expect(questionErrors('quiz', { question: 'a', score: 1, options: [{ text: 'x' }, { text: 'y' }] }).options).toMatch(/correct/); expect(recordsOf('workload', D)[0].title).toBe('Asha Rao');
  for (const k of Object.keys(templates).filter(x => x.startsWith('ac-'))) { const t = templates[k]; expect(t.samples.length).toBeGreaterThan(0); for (const s of t.samples) expect(Object.keys(s).sort()).toEqual(Object.keys(t.headers).sort()); for (const r of t.required) expect(t.headers[r]).toBeTruthy(); }
});

test('attendance cards are on every level and follow the program', async () => {
  render(<MemoryRouter><Page /></MemoryRouter>); expect(await screen.findByRole('button', { name: /^Students at risk: 1/ })).toBeInTheDocument(); expect(screen.getByRole('button', { name: /^Overall attendance: 75%/ })).toBeInTheDocument();
  const calls = () => ep1.get.mock.calls.filter(([u]) => /attendance\/insights$/.test(u)); expect(calls()[0][1].params).toMatchObject({ academicyear: '2026-27', summary: 1 }); fireEvent.click(screen.getAllByRole('button', { name: /^Open / })[0]); await waitFor(() => expect(calls().some(([, c]) => c.params.programcode)).toBe(true));
});

test('section cards are only on the first screen, and a semester has Theory and Practical tabs', async () => {
  const lab = course('c9', 'Optics lab', { coursetype: 'Practical' }), base = ep1.get.getMockImplementation(); ep1.get.mockImplementation(async (url, o) => (/overview$/.test(url) ? { data: { ...OVER, courses: [...OVER.courses, lab] } } : base(url, o).catch(() => ({ data: {} }))));
  show(); expect(await screen.findByRole('button', { name: 'Assessment schemes' })).toBeInTheDocument(); expect(screen.getByRole('button', { name: 'Student search' })).toBeInTheDocument(); fireEvent.click(await screen.findByRole('button', { name: 'Open BSc Physics R1' })); await screen.findByRole('button', { name: 'Open Semester 1' });
  for (const n of ['Assessment schemes', 'Student search', 'Student promotion', 'Online examination', 'Teaching scheme: set and apply']) expect(screen.queryByRole('button', { name: n })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Open Semester 1' })); expect(await screen.findByRole('button', { name: 'Open Optics' })).toBeInTheDocument(); expect(screen.queryByRole('button', { name: 'Open Optics lab' })).toBeNull(); fireEvent.click(screen.getByRole('tab', { name: /Practical/ })); expect(await screen.findByRole('button', { name: 'Open Optics lab' })).toBeInTheDocument(); expect(screen.getByTestId('where')).toHaveTextContent('type=practical');
});
