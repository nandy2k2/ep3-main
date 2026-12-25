import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import ep1 from '../api/ep1';
import templates from './onboardingTemplates.json';
import { getActiveMenuPages } from './MenuAccessControlPage';
import InternalMarksDates2Page, { addDays, dateErrors, noteOf, statusOf } from './InternalMarksDates2Page';
let mockShell = 0;
jest.mock('./MenuPageShell', () => ({ __esModule: true, default: ({ children }) => { mockShell++; return <div>{children}</div>; } }));
jest.mock('../api/ep1', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
const C = (program, programcode, semester) => ({ academicyear: '2026-27', regulation: 'R26', program, programcode, semester }), R = (_id, semester, startdate, enddate) => ({ _id, ...C('BSc Physics', 'BSCP', semester), exam: 'Winter exam', examcode: 'W26', startdate, enddate });
const E = (exam, examcode, academicyear = '2026-27') => ({ exam, examcode, academicyear, regulations: ['R26'] });
const data = { today: '2026-10-05', years: ['2026-27', '2025-26'], exams: [E('Winter exam', 'W26'), E('Summer exam', 'S26'), E('Old exam', 'O25', '2025-26')], regulations: ['R26'], semesters: ['1', '2', '3'], programs: [], classes: [C('BSc Physics', 'BSCP', '1'), C('BSc Physics', 'BSCP', '2'), C('BSc Physics', 'BSCP', '3'), C('BCom', 'BCOM', '1')], rows: [R('a', '1', '2026-10-01', '2026-10-10'), R('b', '2', '46296', '46305')] };
jest.setTimeout(30000);
beforeEach(() => { mockShell = 0; ep1.get.mockReset(); ep1.get.mockResolvedValue({ data }); ep1.post.mockReset(); ep1.post.mockResolvedValue({ data: { message: 'Saved' } }); });
const box = () => within(screen.getByRole('dialog')), type = (label, value) => fireEvent.change(box().getByLabelText(label), { target: { value } });
test('status and dates', () => {
  const r = (startdate, enddate) => ({ startdate, enddate }), t = '2026-10-05'; expect([r('2026-10-05', '2026-10-05'), r('2026-10-06', '2026-10-09'), r('2026-10-01', '2026-10-04'), r('46296', '46305')].map(x => statusOf(x, t))).toEqual(['open', 'next', 'closed', 'wrong']);
  expect(noteOf(r('2026-10-05', '2026-10-05'), t)).toBe('Closes today'); expect(noteOf(r('2026-10-06', '2026-10-09'), t)).toBe('Opens in 1 day'); expect(addDays('2026-12-30', 6)).toBe('2027-01-05'); expect(dateErrors({ startdate: '2026-10-05', enddate: '2026-10-04' }).enddate).toMatch(/before/);
});
test('dates are set for many classes together; classes that have dates cannot be chosen; same days need agreement', async () => {
  render(<InternalMarksDates2Page />); await screen.findByRole('button', { name: 'Open Winter exam' }); expect(screen.queryByText('Old exam')).toBeNull(); fireEvent.click(screen.getByRole('button', { name: 'Set dates for Winter exam' })); const shell = mockShell;
  expect(box().getByLabelText('Exam code').value).toBe('W26'); expect(box().getByText('Sem 1: already set')).toBeTruthy(); fireEvent.click(box().getByRole('button', { name: 'Save dates' })); expect(box().getByText('Choose at least one program and semester')).toBeTruthy(); expect(box().getByText('Choose the start date')).toBeTruthy(); expect(ep1.post).not.toHaveBeenCalled();
  fireEvent.click(box().getByRole('button', { name: 'Select all' })); expect(box().getByText('2 chosen')).toBeTruthy(); type('Start date *', '2026-11-01'); fireEvent.click(box().getByRole('button', { name: '10 days' })); expect(box().getByLabelText('End date *').value).toBe('2026-11-10'); expect(mockShell).toBe(shell);
  ep1.post.mockRejectedValueOnce({ response: { status: 409, data: { message: 'Two exams on the same days', overlap: ['BSCP semester 3: Summer exam'] } } }); fireEvent.click(box().getByRole('button', { name: 'Save for 2 classes' })); await box().findByText('BSCP semester 3: Summer exam'); expect(box().getByRole('button', { name: 'Save for 2 classes' }).disabled).toBe(true);
  fireEvent.click(box().getByLabelText('This is correct, save anyway')); fireEvent.click(box().getByRole('button', { name: 'Save for 2 classes' })); await waitFor(() => expect(ep1.post).toHaveBeenCalledTimes(2));
  expect(ep1.post.mock.calls[1].slice(0, 2)).toEqual(['/api/v2/internal-marks-dates-2/save', { academicyear: '2026-27', examcode: 'W26', regulation: 'R26', classes: [{ programcode: 'BSCP', semester: '3' }, { programcode: 'BCOM', semester: '1' }], startdate: '2026-11-01', enddate: '2026-11-10', allowoverlap: true }]);
});
test('a card opens the classes, unreadable dates are flagged and corrected', async () => {
  render(<InternalMarksDates2Page />); fireEvent.click(await screen.findByRole('button', { name: 'Open Winter exam' })); expect(box().getByText('Check dates')).toBeTruthy(); fireEvent.click(box().getByRole('button', { name: 'Change BSc Physics, semester 2, Winter exam' }));
  expect(box().getByText(/cannot be read/)).toBeTruthy(); type('Start date *', '2026-10-01'); type('End date *', '2026-10-10'); fireEvent.click(box().getByRole('button', { name: 'Save' })); await waitFor(() => expect(ep1.post.mock.calls[0][1]).toMatchObject({ id: 'b', semester: '2', startdate: '2026-10-01', enddate: '2026-10-10' }));
});
test('the list extends and deletes several together, and the timeline opens a class', async () => {
  render(<InternalMarksDates2Page />); fireEvent.click(await screen.findByRole('button', { name: 'Timeline' })); fireEvent.click(screen.getByRole('button', { name: 'Change BSc Physics, semester 1, Winter exam' })); fireEvent.click(box().getByRole('button', { name: 'Cancel' })); await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  fireEvent.click(screen.getByRole('button', { name: 'List' })); fireEvent.click(screen.getByRole('checkbox', { name: 'Select all' })); fireEvent.click(screen.getByRole('button', { name: 'Change dates' })); type('New end date', '2026-10-20'); expect(box().getByRole('button', { name: 'Change dates' }).disabled).toBe(true); type('New start date', '2026-10-02'); fireEvent.click(box().getByRole('button', { name: 'Change dates' }));
  await waitFor(() => expect(ep1.post.mock.calls[0][1]).toEqual({ ids: ['a', 'b'], startdate: '2026-10-02', enddate: '2026-10-20', allowoverlap: false }));
});
test('the page is once in Conduct Examination and its template fits the upload', () => {
  expect(getActiveMenuPages().filter(g => g.pages.some(p => p.path === '/internal-marks-entry-dates-2')).map(g => g.group)).toEqual(['Conduct Examination']); const t = templates.internalmarksdates; for (const s of t.samples) expect(Object.keys(s)).toEqual(Object.keys(t.headers));
});
