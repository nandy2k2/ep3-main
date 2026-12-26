import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import ep1 from '../api/ep1';
import { Eligibility } from './ExamConductEligibility';
import { decide, fromSheet, merged, payload } from './examConductEligibilityModel';

jest.mock('../api/ep1', () => ({ __esModule: true, default: Object.assign(jest.fn(), { get: jest.fn(), post: jest.fn() }) }));
jest.mock('./global1', () => ({ __esModule: true, default: { token: 't', colid: 7 } }));
jest.mock('./menuall', () => () => null);
const e = (id, percent, x = {}) => ({ id, regno: id, student: `Student ${id}`, email: '', section: 'A', program: 'Commerce', programcode: 'BCOM', semester: '1', examcode: 'E1', course: 'Law', coursecode: 'C1', held: 10, present: 5, computed: percent, typed: null, percent, fee: 'paid', feestatus: 'Paid', eligible: 'Yes', reason: '', checked: false, locked: false, ...x });
const ROWS = [e('1', 90), e('2', 50), e('3', null), e('4', 40, { locked: true }), e('5', 95, { fee: 'unpaid', feestatus: 'Not paid' })];

test('the rule fills the list, one student is changed by hand, and only then it is saved', async () => {
  const done = jest.fn(), keep = jest.fn(); ep1.post.mockImplementation(async url => ({ data: url.endsWith('/open') ? { rows: ROWS } : { message: 'Saved' } }));
  render(<Eligibility scope={{ type: 'External' }} rows={[{ id: 'a' }]} minimum={75} onMinimum={keep} onClose={jest.fn()} onDone={done} />); expect(await screen.findByText('Student 1')).toBeInTheDocument();
  const min = screen.getByLabelText('Minimum attendance % *'); fireEvent.change(min, { target: { value: '0' } }); expect(screen.getByText('Enter 1 to 100')).toBeInTheDocument(); expect(screen.getByRole('button', { name: /^Apply to/ })).toBeDisabled(); fireEvent.change(min, { target: { value: '60' } }); fireEvent.click(screen.getByLabelText('Exam fee must be paid')); fireEvent.click(screen.getByRole('button', { name: 'Apply to these 5' }));
  expect(screen.getByText(/1 eligible, 2 not eligible, 1 without a record left as they are, 1 already sat the exam/)).toBeInTheDocument(); expect(keep).toHaveBeenCalledWith(60); expect(ep1.post).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole('button', { name: 'Edit 3 in C1' })); fireEvent.change(screen.getByLabelText('Attendance %'), { target: { value: '101' } }); expect(screen.getByRole('button', { name: 'Apply' })).toBeDisabled(); fireEvent.change(screen.getByLabelText('Attendance %'), { target: { value: '80' } }); fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Save 4 changes' })); await waitFor(() => expect(done).toHaveBeenCalled());
  expect(ep1.post).toHaveBeenLastCalledWith(expect.stringContaining('/eligibility/save'), expect.objectContaining({ ids: ['a'], rows: [{ id: '1', eligible: 'Yes', reason: '' }, { id: '2', eligible: 'No', reason: 'Attendance 50% is below 60%' }, { id: '3', percent: '80', eligible: 'Yes', reason: '' }, { id: '5', eligible: 'No', reason: 'Exam fee not paid' }] }), expect.anything());
});
test('rule, Excel and changes', () => {
  expect(decide(ROWS[2], { minimum: 75, none: 'keep' })).toBeNull(); expect(decide(ROWS[2], { minimum: 75, none: 'No' }).eligible).toBe('No'); expect(merged(ROWS[1], { percent: '88' }).percent).toBe(88); expect(payload(ROWS, { 1: { percent: '' } })).toEqual([]);
  const x = (regno, o) => ({ rowNumber: 2, regno, coursecode: 'c1', ...o }), r = fromSheet([x('1', { percent: '91%', eligible: 'no', reason: 'Late' }), x('1', {}), x('2', { percent: '0.5' }), x('4', { eligible: 'No' }), x('9', {}), x('5', { eligible: 'maybe' })], ROWS);
  expect(r.set).toEqual({ 1: { percent: '91', eligible: 'No', reason: 'Late' } }); expect(r.left).toHaveLength(5);
});
