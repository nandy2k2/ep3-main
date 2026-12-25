import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import ep1 from '../api/ep1';
import StudentPromotions, { nextSemester, nextYear, targetErrors } from './StudentPromotions';

jest.mock('../api/ep1', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
jest.setTimeout(60000);
const student = (id, name, x) => ({ _id: id, name, regno: `R${id}`, email: `${id}@x.in`, program: 'BSc Physics', programcode: 'BSP', semester: '1', section: 'A', academicyear: '2026-27', cancelled: false, ...x });
const ROWS = [student('1', 'Asha Kumar'), student('2', 'Bharat Rao', { section: 'B' }), student('3', 'Chitra Das', { cancelled: true })];
const OPTIONS = { canedit: true, semesters: ['1', '2', '3'], sections: ['A', 'B'], classes: [{ academicyear: '2026-27', programcode: 'BSP', program: 'BSc Physics', semester: '1', students: 3, cancelled: 1 }] };
let options;
const saved = () => ep1.post.mock.calls.filter(c => /promotion\/save$/.test(c[0])).map(c => c[1]), show = () => render(<StudentPromotions year="2026-27" start={{ programcode: 'BSP', semester: '' }} onClose={() => {}} />), click = async name => fireEvent.click(await screen.findByRole('button', { name }));
beforeEach(() => { options = OPTIONS; ep1.get.mockReset(); ep1.post.mockReset(); ep1.get.mockImplementation(async url => ({ data: /options$/.test(url) ? options : { rows: [] } })); ep1.post.mockImplementation(async (url, b) => ({ data: /students$/.test(url) ? { rows: ROWS } : { id: 'p1', promoted: b.students.length, cancelled: 0, missed: [], semester: b.semester, message: 'ok' } })); });

test('next semester, next year and errors', () => {
  expect(nextSemester('Semester 1', ['1', '2'])).toBe('2'); expect(nextSemester('3', ['1', '2', '3'])).toBe(''); expect(nextYear('2098-99')).toBe('2099-00'); expect(nextYear('x')).toBe('');
  expect(targetErrors({ semester: '1', section: '', academicyear: '2027' }, '1')).toMatchObject({ semester: expect.any(String), academicyear: expect.any(String) });
});
test('cancelled students are left out by default, and the class goes to the next semester', async () => {
  show(); await click(/Semester 1/); expect(screen.getByText(/^2 students in 1 program/)).toBeInTheDocument(); await click('See the students');
  expect(await screen.findByLabelText('Select Asha Kumar')).toBeChecked(); expect(screen.queryByText('Chitra Das')).toBeNull(); expect(screen.getByText(/1 student with a cancelled admission left out/)).toBeInTheDocument();
  fireEvent.click(screen.getByLabelText('Select Bharat Rao')); await click('Choose where they go'); expect(within(screen.getByRole('group', { name: 'New semester' })).getByRole('button', { name: /Semester 2/ })).toHaveAttribute('aria-pressed', 'true');
  await click('Check'); await click(/^Promote 1 student$/); expect(await screen.findByText('1 student promoted')).toBeInTheDocument();
  expect(saved()).toEqual([{ semester: '2', section: '', academicyear: '', includecancelled: false, allowlower: false, students: [{ id: '1', semester: '1' }] }]);
});
test('including cancelled students needs a confirmation', async () => {
  show(); await click(/Semester 1/); fireEvent.click(screen.getByRole('radio', { name: 'Include cancelled students' })); await click('See the students'); expect(await screen.findByLabelText('Select Chitra Das')).toBeChecked();
  await click('Choose where they go'); await click('Check'); const go = await screen.findByRole('button', { name: /^Promote 3 students$/ }); expect(go).toBeDisabled(); expect(screen.getByText(/Chitra Das \(R3\)/)).toBeInTheDocument();
  fireEvent.click(screen.getByLabelText(/Yes, include the 1 cancelled student/)); fireEvent.click(go); await waitFor(() => expect(saved()[0]).toMatchObject({ includecancelled: true })); expect(saved()[0].students).toHaveLength(3);
});
test('excluding them again in step 2 takes them out of the selection', async () => {
  show(); await click(/Semester 1/); await click('See the students'); await click('Include them'); expect(await screen.findByLabelText('Select Chitra Das')).toBeChecked(); await click('Exclude them'); expect(screen.queryByText('Chitra Das')).toBeNull(); expect(screen.getByText('2 students selected')).toBeInTheDocument();
});
test('a typed section survives going back', async () => {
  show(); await click(/Semester 1/); await click('See the students'); await click('Choose where they go'); fireEvent.change(screen.getByLabelText('New section'), { target: { value: 'C' } }); await click('Check'); await click('Back'); expect(await screen.findByLabelText('New section')).toHaveValue('C');
});
test('without the page in Menu access nothing can be promoted', async () => {
  options = { ...OPTIONS, canedit: false }; show(); await click(/Semester 1/); await click('See the students'); await click('Choose where they go'); await click('Check'); expect(await screen.findByRole('button', { name: /^Promote 2 students$/ })).toBeDisabled();
});
