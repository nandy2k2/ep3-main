import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import ep1 from '../api/ep1';
import { ExamAttendance, UfmFlags } from './ExamConductDay';
import { dayOf, flagsFrom, marksFrom, reasonErrors } from './examConductDayModel';

jest.setTimeout(30000);
jest.mock('../api/ep1', () => ({ __esModule: true, default: Object.assign(jest.fn(), { get: jest.fn(), post: jest.fn() }) }));
jest.mock('./global1', () => ({ __esModule: true, default: { token: 't', colid: 7 } }));
jest.mock('./menuall', () => () => null);
const e = (id, mark, x = {}) => ({ id, regno: id, student: `Student ${id}`, section: 'A', program: 'Commerce', programcode: 'BCOM', semester: '1', exam: 'Ex', examcode: 'E1', course: 'Law', coursecode: 'C1', date: '2026-01-10', slot: '', room: '', seat: '', mark, by: '', eligible: true, hold: '', ufm: '', reason: '', details: '', caseno: '', decided: false, ...x });
const ROWS = [e('1', ''), e('2', 'Yes', { hold: 'Has an answer book' }), e('3', '', { eligible: false }), e('4', 'No'), e('5', 'Yes', { ufm: 'Flagged', hold: 'Has a UFM case', reason: 'Impersonation', caseno: 'UFM-00001' })], WHY = ['Impersonation', 'Other'];
const sent = p => ep1.post.mock.calls.filter(c => c[0].endsWith(p)).map(c => c[1]);
beforeEach(() => { ep1.post.mockReset(); ep1.post.mockImplementation(async url => ({ data: url.endsWith('/open') ? { today: '2026-02-01', incidents: WHY, rows: ROWS } : { message: 'Saved now' } })); });

test('attendance: the rest are marked Yes, one is changed to No, only changes are saved', async () => {
  const done = jest.fn(), close = jest.fn(); render(<ExamAttendance scope={{ type: 'External' }} rows={[{ id: 'a' }]} onClose={close} onDone={done} />); expect(await screen.findByText('Student 1')).toBeInTheDocument(); expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  const of = id => screen.getByRole('radiogroup', { name: `Attendance of ${id} in C1` }), pick = (id, i) => of(id).querySelectorAll('[role=radio]')[i]; expect(pick('2', 1)).toBeDisabled(); expect(pick('3', 0)).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'Mark the other 1 Yes' })); fireEvent.click(pick('4', 0)); fireEvent.click(pick('1', 1)); fireEvent.click(screen.getByRole('button', { name: 'Cancel' })); expect(close).not.toHaveBeenCalled(); expect(screen.getByText(/2 changes are not saved/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Save 2 changes' })); await waitFor(() => expect(done).toHaveBeenCalled()); expect(sent('/day/attendance')[0]).toMatchObject({ ids: ['a'], rows: [{ id: '1', mark: 'No' }, { id: '4', mark: 'Yes' }] });
});
test('UFM: students are selected and flagged with a reason', async () => {
  const changed = jest.fn(); render(<UfmFlags scope={{}} rows={[{ id: 'a' }]} onClose={jest.fn()} onChanged={changed} />); expect(await screen.findByText('UFM-00001')).toBeInTheDocument(); expect(screen.getByRole('checkbox', { name: 'Select 4 in C1' })).toBeDisabled();
  fireEvent.click(screen.getByRole('checkbox', { name: 'Select 1 in C1' })); fireEvent.click(screen.getByRole('checkbox', { name: 'Select 2 in C1' })); fireEvent.click(screen.getByRole('button', { name: 'Flag for UFM' })); fireEvent.click(await screen.findByRole('button', { name: 'Flag 2 students' })); expect(await screen.findByText('Choose the reason')).toBeInTheDocument(); expect(sent('/day/ufm')).toHaveLength(0);
  fireEvent.mouseDown(screen.getByLabelText('Reason *')); fireEvent.click(await screen.findByRole('option', { name: 'Impersonation' })); fireEvent.change(screen.getByLabelText('Details *'), { target: { value: 'Another person was writing' } }); fireEvent.click(screen.getByRole('button', { name: 'Flag 2 students' }));
  await waitFor(() => expect(changed).toHaveBeenCalled()); expect(sent('/day/ufm')[0].rows).toEqual(['1', '2'].map(id => ({ id, incidenttype: 'Impersonation', details: 'Another person was writing' })));
});
test('figures, Excel and checks', () => {
  const r = (day, n = 5) => ({ exam: { state: 'done' }, roll: { count: n }, day }); expect(dayOf([r({ present: 2, absent: 1, left: 2, ufm: 1 }), r(null, 0)])).toEqual({ state: 'ok', n: 5, present: 2, absent: 1, left: 2, ufm: 1 }); expect(dayOf([{ exam: { state: 'todo' }, roll: { count: 0 } }]).state).toBe('exam');
  const x = (regno, o) => ({ rowNumber: 2, regno, coursecode: 'c1', ...o }); let g = marksFrom([x('1', { mark: 'absent' }), x('1', { mark: 'yes' }), x('2', { mark: 'No' }), x('3', { mark: 'Yes' }), x('4', { mark: '' }), x('9', { mark: 'Yes' }), x('5', { mark: 'maybe' })], ROWS, '2026-02-01', d => d); expect(g.set).toEqual({ 1: 'No' }); expect(g.left).toHaveLength(5);
  g = flagsFrom([x('1', { incidenttype: 'impersonation', details: 'Another person was writing' }), x('4', { incidenttype: 'Other', details: 'Something happened' }), x('2', { incidenttype: 'Wrong', details: 'Something happened' }), x('3', {})], ROWS, WHY, '2026-02-01'); expect(g.list.map(l => [l.id, l.incidenttype])).toEqual([['1', 'Impersonation']]); expect(g.left).toHaveLength(2); expect(Object.keys(reasonErrors({ incidenttype: '', details: 'short' }))).toEqual(['incidenttype', 'details']);
});
