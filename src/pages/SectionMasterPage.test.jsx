import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import ep1 from '../api/ep1';
import templates from './onboardingTemplates.json';
import { getActiveMenuPages } from './MenuAccessControlPage';
import SectionMasterPage, { formErrors, splitSections } from './SectionMasterPage';
import { choose, sectionsOf } from './StudentMasterFields';

let mockShell = 0;
jest.mock('./MenuPageShell', () => ({ __esModule: true, default: ({ children }) => { mockShell++; return <div>{children}</div>; } }));
jest.mock('../api/ep1', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
const P = (program, programcode) => ({ program, programcode, label: program }), R = (id, section, semester, active = 'Yes', students = 0) => ({ _id: id, program: 'BSc Physics', programcode: 'BSCPHY', semester, section, active, students });
const data = { programs: [P('BSc Physics', 'BSCPHY'), P('BSc Maths', 'BSCM')], semesters: ['1', '2'], fromstudents: 2, rows: [R('a', 'A', '1', 'Yes', 30), R('b', 'B', '1'), R('c', 'A', '2', 'No')] };
beforeEach(() => { mockShell = 0; ep1.get.mockReset(); ep1.get.mockResolvedValue({ data }); ep1.post.mockReset(); ep1.post.mockResolvedValue({ data: { message: 'Saved' } }); });
const box = () => within(screen.getByRole('dialog'));

test('sections are split and checked for repeats in every chosen semester', () => {
  expect(splitSections(' A, B;C\n')).toEqual(['A', 'B', 'C']); const v = { program: data.programs[0], semesters: ['2'] };
  expect(formErrors({ ...v, sections: ['a'] }, data.rows).sections).toMatch(/not active/); expect(formErrors({ ...v, sections: ['X', 'x'] }, data.rows).sections).toMatch(/twice/); expect(formErrors({ ...v, sections: ['B'] }, data.rows)).toEqual({}); expect(Object.keys(formErrors({ program: null, semesters: [], sections: [] }, []))).toEqual(['program', 'semesters', 'sections']);
});
test('the section follows the program and semester of a student', () => {
  const m = { sections: [{ programcode: 'X', semester: '1', section: 'A' }, { programcode: 'X', semester: '1', section: 'B' }, { programcode: 'X', semester: '2', section: 'A' }] };
  expect(sectionsOf(m, 'x', '1')).toEqual(['A', 'B']); expect(choose(m, { programcode: 'X', semester: '1', section: 'B' }, 'semester', '2')).toEqual({ semester: '2', section: 'A' }); expect(choose(m, { semester: '1', section: 'A' }, 'program', { program: 'Y', programcode: 'Y' })).toEqual({ program: 'Y', programcode: 'Y', section: '' });
});
test('several semesters and sections are saved together, and typing does not draw the page again', async () => {
  render(<SectionMasterPage />); await screen.findByText('BSc Maths'); expect(screen.getByText('1 of 2 programs ready')).toBeTruthy(); fireEvent.click(screen.getByRole('button', { name: 'Add sections' })); const shell = mockShell;
  fireEvent.click(box().getByRole('button', { name: 'Save sections' })); expect(box().getByText('Choose the program')).toBeTruthy(); expect(ep1.post).not.toHaveBeenCalled();
  fireEvent.mouseDown(box().getByLabelText('Program *')); fireEvent.click(await screen.findByRole('option', { name: /BSc Maths/ })); expect(box().getByLabelText('Program code').value).toBe('BSCM');
  fireEvent.mouseDown(box().getByLabelText('Semester *')); fireEvent.click(await screen.findByRole('option', { name: '1' })); fireEvent.click(await screen.findByRole('option', { name: '2' }));
  fireEvent.change(box().getByLabelText('Section *'), { target: { value: 'A, B,' } }); expect(mockShell).toBe(shell); fireEvent.click(box().getByRole('button', { name: 'Save sections' }));
  await waitFor(() => expect(ep1.post.mock.calls[0].slice(0, 2)).toEqual(['/api/v2/section-master/save', { program: 'BSc Maths', programcode: 'BSCM', semesters: ['1', '2'], sections: ['A', 'B'], active: 'Yes' }]));
});
test('a section with students keeps its name and cannot be deleted, but can be made inactive', async () => {
  render(<SectionMasterPage />); fireEvent.click(await screen.findByRole('button', { name: 'Open BSc Physics' })); expect(box().queryByRole('button', { name: 'Delete A of semester 1' })).toBeNull(); expect(box().getByRole('button', { name: 'Delete B of semester 1' })).toBeTruthy();
  fireEvent.click(box().getByRole('button', { name: 'Edit A of semester 1' })); expect(box().getByLabelText('Section *').disabled).toBe(true); fireEvent.click(box().getByRole('checkbox', { name: 'Active' })); fireEvent.click(box().getByRole('button', { name: 'Save' })); await waitFor(() => expect(ep1.post.mock.calls[0][1]).toEqual({ id: 'a', section: 'A', active: 'No' }));
});
test('the page is once in University setup and its template fits the upload', () => {
  expect(getActiveMenuPages().filter(g => g.pages.some(p => p.path === '/section-master')).map(g => g.group)).toEqual(['University setup']); const t = templates.sections; for (const s of t.samples) expect(Object.keys(s)).toEqual(Object.keys(t.headers));
});
