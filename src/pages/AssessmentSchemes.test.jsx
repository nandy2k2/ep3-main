import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import ep1 from '../api/ep1';
import templates from './onboardingTemplates.json';
import Schemes from './AssessmentSchemes';
import { courseShare, firstTab, inTab, progressOf } from './assessmentSchemesModel';

jest.mock('../api/ep1', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
jest.setTimeout(60000);
const S = { _id: 's1', name: 'Theory 100', kind: 'General', fullmarks: 100, ready: true }, c = (id, course, x) => ({ _id: id, program: 'BSc Physics', programcode: 'BSC', regulation: 'R1', semester: '1', course, coursecode: id.toUpperCase(), coursetype: 'Theory', credit: 4, hours: 0, teachers: [], structure: null, ...x });
const COURSES = [c('c1', 'Optics', { structure: S }), c('c2', 'Waves'), c('c3', 'Optics lab', { coursetype: 'Practical' }), c('c4', 'Heat', { semester: '2', structure: { ...S, _id: 's2', name: 'Broken', ready: false } })], PROGRAMS = [{ key: 'bsc|r1', program: 'BSc Physics', programcode: 'BSC', regulation: 'R1' }];
const comp = (code, name, fullmarks) => ({ code, name, fullmarks, subcomponents: [{ _id: code, name: `${name} part`, fullmarks, scaledmarks: fullmarks, questions: 1 }], remedial: { maxmarks: null, subcomponents: [] } });
const scheme = (id, name, x) => { const components = [comp('C1', 'Internal', 30), comp('C2', 'University', 70)]; return { _id: id, name, kind: 'general', fullmarks: 100, scaledfullmarks: 100, courses: 1, issues: [], locked: [], given: [], editable: true, allocation: components.map(({ code, name: n, fullmarks }) => ({ code, name: n, fullmarks })), structure: { kind: 'general', name, fullmarks: 100, scaledfullmarks: 100, components }, ...x }; };
let can; const LIST = () => ({ canedit: { general: can, pharmacy: can }, rows: [scheme('s1', 'Theory 100'), scheme('s2', 'Broken', { issues: ['Marks are short'] }), scheme('s3', 'Practical 50')] });
const show = x => { const p = { onChanged: jest.fn(), onClose: jest.fn() }; render(<Schemes year="2026-27" programs={PROGRAMS} courses={COURSES} {...p} {...x} />); return p; }, click = n => fireEvent.click(screen.getByRole('button', { name: n }));
beforeEach(() => { can = true; ep1.get.mockReset(); ep1.post.mockReset(); ep1.get.mockImplementation(async () => ({ data: LIST() })); });

test('figures: a scheme counts fully only when its marks add up', () => {
  expect(COURSES.map(courseShare)).toEqual([100, 0, 0, 50]); expect(progressOf(COURSES)).toMatchObject({ n: 4, done: 1, issue: 1, none: 2, percent: 37, theory: { n: 3, done: 1 }, practical: { n: 1, done: 0 } }); expect(progressOf([]).percent).toBe(0);
  expect(firstTab(COURSES)).toBe('theory'); expect(firstTab([COURSES[2]])).toBe('practical'); expect(inTab(COURSES, 'practical').map(x => x._id)).toEqual(['c3']);
});
test('programs lead to semesters and to courses in two tabs', async () => {
  show(); click('Open BSc Physics R1'); click('Open Semester 1 of BSc Physics'); expect(screen.getByText('Optics')).toBeInTheDocument(); expect(screen.queryByText('Optics lab')).toBeNull();
  fireEvent.click(screen.getByRole('tab', { name: /Practical/ })); expect(screen.getByText('Optics lab')).toBeInTheDocument(); expect(screen.queryByText('Waves')).toBeNull(); click('All programs'); expect(screen.getByRole('button', { name: 'Open BSc Physics R1' })).toBeInTheDocument();
});
test('semesterwise and coursewise progress', async () => {
  show(); click('Semesterwise'); expect(screen.getByRole('button', { name: 'Open Semester 2 of BSc Physics' })).toBeInTheDocument(); click('Coursewise'); expect(screen.getByText('Heat')).toBeInTheDocument(); fireEvent.click(within(screen.getByRole('group', { name: 'Filter' })).getByText('Without a scheme')); expect(screen.queryByText('Heat')).toBeNull(); expect(screen.getByText('Waves')).toBeInTheDocument();
});
test('a scheme is added to the ticked courses, and courses left out are named', async () => {
  const p = show({ start: { program: 'bsc|r1', semester: '1' } }); fireEvent.click(screen.getByRole('checkbox', { name: 'Select Waves' })); click('Add scheme to 1 course'); const box = await screen.findByRole('dialog');
  expect(await within(box).findByRole('button', { name: 'Choose Broken' })).toBeDisabled(); fireEvent.click(within(box).getByRole('button', { name: 'Choose Practical 50' })); ep1.post.mockResolvedValueOnce({ data: { message: 'nothing changed', skipped: [{ course: 'Waves', coursecode: 'C2', reason: 'marks are already entered' }] } }); fireEvent.click(within(box).getByRole('button', { name: 'Use this scheme' }));
  expect(await screen.findByText(/marks are already entered/)).toBeInTheDocument(); expect(ep1.post.mock.calls[0][0]).toMatch(/setup\/schemes\/apply$/); expect(ep1.post.mock.calls[0][1]).toEqual({ id: 's3', courseids: ['c2'] }); expect(p.onChanged).toHaveBeenCalled();
});
test('a new scheme is chosen for the course after it is saved', async () => {
  show({ start: { program: 'bsc|r1', semester: '1' } }); click('Add scheme to Waves'); await screen.findByRole('button', { name: 'Choose Theory 100' }); fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'New scheme' })); fireEvent.change(await screen.findByLabelText('Structure name *'), { target: { value: 'Fresh' } });
  ep1.post.mockResolvedValueOnce({ data: { id: 's9', message: 'Fresh created' } }); ep1.get.mockImplementation(async () => { const d = LIST(); return { data: { ...d, rows: [...d.rows, scheme('s9', 'Fresh')] } }; }); fireEvent.click(screen.getByRole('button', { name: 'Save structure' }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Choose Fresh' })).toHaveAttribute('aria-pressed', 'true'));
});
test('the scheme of a course can be seen and removed; without permission it is view only', async () => {
  show({ start: { program: 'bsc|r1', semester: '1' } }); click('Scheme of Optics'); fireEvent.click(await screen.findByRole('button', { name: 'Remove' })); ep1.post.mockResolvedValueOnce({ data: { message: '1 course removed', skipped: [] } }); fireEvent.click(screen.getByRole('button', { name: 'Delete' })); await waitFor(() => expect(ep1.post.mock.calls[0][1]).toEqual({ id: '', courseids: ['c1'] }));
});
test('without permission nothing can be added', async () => { can = false; show(); expect(await screen.findByText(/You can look, but not change this/)).toBeInTheDocument(); expect(screen.getByRole('button', { name: 'New scheme' })).toBeDisabled(); });
test('the template matches the importer', () => { const x = templates['ac-schemes']; for (const s of x.samples) expect(Object.keys(s)).toEqual(Object.keys(x.headers)); for (const r of x.required) expect(x.headers[r]).toBeTruthy(); });
