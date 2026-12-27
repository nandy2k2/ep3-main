import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import ep1 from '../api/ep1';
import Cards, { assessmentView, examView, promotionView, schemeView } from './CoordinatorSectionCards';

jest.mock('../api/ep1', () => ({ __esModule: true, default: { get: jest.fn() } }));
const D = { students: { students: 50, cancelled: 2, photo: 40, programs: 3 }, promotion: { students: 20, cancelled: 2, programs: 3, semesters: [{ semester: '1', students: 16 }, { semester: '3', students: 4 }], last: { at: '2026-12-18', by: 'Asha', students: 3, to: ['2'] } }, schemes: { schemes: 2, active: 2, courses: 10, applied: 4, top: [{ name: 'Theory', code: '3-1-0-0-4', courses: 4 }] }, exams: { exams: 4, live: 1, scheduled: 1, ended: 1, draft: 1, submitted: 5, tomark: 2, visible: 0, next: null } };
const show = (p, onOpen = jest.fn()) => { render(<Cards year="2026-27" programs={[]} courses={[]} revision={0} onOpen={onOpen} {...p} />); return onOpen; };
beforeEach(() => { ep1.get.mockReset(); });

test('three cards show their details and open their sections', async () => {
  ep1.get.mockResolvedValue({ data: D }); const open = show();
  expect(await screen.findByText('Semester 1: 16')).toBeInTheDocument(); expect(screen.getByText('4 of 10 courses have a scheme (40%)')).toBeInTheDocument(); expect(screen.getByText('To mark')).toBeInTheDocument(); expect(screen.getByText(/^Last promotion: 3 students to Semester 2/)).toBeInTheDocument();
  for (const n of ['Student promotion', 'Teaching scheme: set and apply', 'Online examination']) fireEvent.click(screen.getByRole('button', { name: n })); expect(open.mock.calls.map(c => c[0])).toEqual(['promotion', 'schemes', 'exams']);
});
test('the assessment schemes card is worked out from the courses', () => {
  const c = (code, x) => ({ _id: code, programcode: 'BSP', regulation: 'R1', semester: '1', coursecode: code, coursetype: 'Theory', credit: 4, teachers: [], ...x }), p = [{ key: 'a', programcode: 'BSP', regulation: 'R1', program: 'Physics' }], on = { structure: { _id: 's', name: 'T', ready: true } };
  const v = assessmentView(p, [c('A', on), c('B'), c('C', { coursetype: 'Practical' })]); expect(v.figure).toBe(33); expect(v.stats.map(x => x[1])).toEqual([1, 1, 0]); expect(v.chips).toEqual(['BSP: 33%']); expect(assessmentView(p, [c('A', on)]).line).toMatch(/Every course/); expect(assessmentView(p, []).meter).toBeUndefined();
});
test('the figures are asked for the place on screen', async () => {
  ep1.get.mockResolvedValue({ data: D }); show({ program: { program: 'BSc Physics', programcode: 'BSP', regulation: 'R1' }, semester: '1' }); await screen.findByText('Semester 1: 16');
  expect(ep1.get.mock.calls[0][1].params).toEqual({ academicyear: '2026-27', programcode: 'BSP', regulation: 'R1', semester: '1' });
});
test('cards still open when figures fail, and can be loaded again', async () => {
  ep1.get.mockResolvedValueOnce({ data: { ...D, exams: null } }); const open = show(); expect(await screen.findAllByText(/could not be loaded/)).toHaveLength(1); fireEvent.click(screen.getByRole('button', { name: 'Online examination' })); expect(open).toHaveBeenCalledWith('exams');
  ep1.get.mockResolvedValueOnce({ data: D }); fireEvent.click(screen.getByRole('button', { name: 'Load the figures again' })); expect(await screen.findByText('Open now')).toBeInTheDocument();
});
test('empty places', () => {
  expect(promotionView({ students: 0, cancelled: 0, programs: 0, semesters: [], last: null }).line).toMatch(/No promotion/); expect(schemeView({ schemes: 0, active: 0, courses: 0, applied: 0, top: [] }).meter).toBeUndefined(); expect(examView({ ...D.exams, exams: 0 }).line).toMatch(/No online exam/); expect(examView(null)).toBeNull();
});
