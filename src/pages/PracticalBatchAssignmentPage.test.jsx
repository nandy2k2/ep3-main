import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import ep1 from '../api/ep1';
import templates from './onboardingTemplates.json';
import { getActiveMenuPages } from './MenuAccessControlPage';
import PracticalBatchAssignmentPage, { formErrors, splitBatches } from './PracticalBatchAssignmentPage';

let mockShell = 0;
jest.mock('./MenuPageShell', () => ({ __esModule: true, default: ({ children }) => { mockShell++; return <div>{children}</div>; } }));
jest.mock('../api/ep1', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
const P = (program, programcode, year = '2026-27') => ({ year, program, programcode }), R = (id, batch, semester = '1') => ({ _id: id, academicyear: '2026-27', program: 'BSc Physics', programcode: 'BSCPHY', semester, batch });
const data = { years: ['2026-27', '2025-26'], programs: [P('BSc Physics', 'BSCPHY'), P('BSc Maths', 'BSCM'), P('Old', 'OLD', '2025-26')], semesters: ['1', '2'], rows: [R('a', 'B1'), R('b', 'B2'), R('c', 'B1', '2')] };
beforeEach(() => { mockShell = 0; ep1.get.mockReset(); ep1.get.mockResolvedValue({ data }); ep1.post.mockReset(); ep1.post.mockResolvedValue({ data: { message: 'Saved' } }); });
const box = () => within(screen.getByRole('dialog')), type = (label, value) => fireEvent.change(box().getByLabelText(label), { target: { value } }), choose = async (label, option) => { fireEvent.mouseDown(box().getByLabelText(label)); fireEvent.click(await screen.findByRole('option', { name: option })); };

test('batches are split and checked for repeats', () => {
  expect(splitBatches(' B1, B2;B3\nB 4 ,')).toEqual(['B1', 'B2', 'B3', 'B 4']); const v = { academicyear: 'y', program: {}, semester: '1' };
  expect(formErrors({ ...v, batches: ['B1', 'b1'] }, []).batches).toMatch(/twice/); expect(formErrors({ ...v, batches: ['b1'] }, ['B1']).batches).toMatch(/already added/); expect(formErrors({ ...v, batches: ['B3'] }, ['B1'])).toEqual({});
});
test('program code fills in, repeated batches are refused and several batches are saved together', async () => {
  render(<PracticalBatchAssignmentPage />); await screen.findByText('BSc Maths'); expect(screen.queryByText('Old')).toBeNull(); expect(screen.getByText('1 of 2 programs ready')).toBeTruthy(); fireEvent.click(screen.getByRole('button', { name: 'Add batches' })); const shell = mockShell;
  fireEvent.click(box().getByRole('button', { name: 'Save batches' })); expect(box().getByText('Choose the program')).toBeTruthy(); expect(box().getByText('Choose the semester')).toBeTruthy(); expect(ep1.post).not.toHaveBeenCalled();
  const program = box().getByLabelText('Program *'); fireEvent.mouseDown(program); fireEvent.change(program, { target: { value: 'bscphy' } }); fireEvent.click(await screen.findByRole('option', { name: /BSc Physics/ })); expect(box().getByLabelText('Program code').value).toBe('BSCPHY'); await choose('Semester *', '1');
  type('Batch *', 'b2'); fireEvent.click(box().getByRole('button', { name: 'Save batches' })); expect(box().getByText('b2 is already added for this semester')).toBeTruthy(); type('Batch *', 'B3, B4,'); type('Batch *', 'B5'); expect(mockShell).toBe(shell); fireEvent.click(box().getByRole('button', { name: 'Save batches' }));
  await waitFor(() => expect(ep1.post.mock.calls[0].slice(0, 2)).toEqual(['/api/v2/practical-batch-assignment/save', { academicyear: '2026-27', program: 'BSc Physics', programcode: 'BSCPHY', semester: '1', batches: ['B3', 'B4', 'B5'] }]));
});
test('a card opens the semesters, and a batch can be renamed', async () => {
  render(<PracticalBatchAssignmentPage />); fireEvent.click(await screen.findByRole('button', { name: 'Open BSc Physics' })); expect(box().getByText('Semester 2')).toBeTruthy(); fireEvent.click(box().getAllByRole('button', { name: 'Rename B1' })[0]); type('Batch *', 'B2'); expect(box().getByRole('button', { name: 'Save' }).disabled).toBe(true); type('Batch *', 'B9'); fireEvent.click(box().getByRole('button', { name: 'Save' })); await waitFor(() => expect(ep1.post.mock.calls[0][1]).toEqual({ id: 'a', batch: 'B9' }));
});
test('the list deletes several batches after asking', async () => {
  render(<PracticalBatchAssignmentPage />); fireEvent.click(await screen.findByRole('button', { name: 'List' })); fireEvent.click(screen.getByRole('checkbox', { name: 'Select all' })); fireEvent.click(screen.getByRole('button', { name: 'Delete' })); expect(ep1.post).not.toHaveBeenCalled(); fireEvent.click(box().getByRole('button', { name: 'Delete' })); await waitFor(() => expect(ep1.post.mock.calls[0][1]).toEqual({ ids: ['a', 'b', 'c'] }));
});
test('the page is once in University setup and its template fits the upload', () => {
  expect(getActiveMenuPages().filter(g => g.pages.some(p => p.path === '/practical-batch-assignment')).map(g => g.group)).toEqual(['University setup']); const t = templates.practicalbatches; for (const s of t.samples) expect(Object.keys(s)).toEqual(Object.keys(t.headers));
});
