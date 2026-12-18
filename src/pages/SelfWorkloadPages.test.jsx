import React, { memo } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { WorkloadEditor, ReviewEditor } from './SelfWorkloadPages';
import { api } from './SelfWorkloadControls';
jest.mock('../api/ep1', () => jest.fn());
jest.mock('./MenuPageShell', () => ({ children }) => <div>{children}</div>);
jest.mock('./SelfWorkloadControls', () => {
  const original = jest.requireActual('./SelfWorkloadControls');
  return { ...original, api: jest.fn() };
});
const course = { _id: 'c1', coursemapid: 'c1', academicyear: '2026-27', regulation: 'R1', programcode: 'BSC', type: 'Major', subject: 'Computing', semester: '1', course: 'Computer science', coursecode: 'C101', coursetype: 'Theory', modules: ['M1'], hoursperweek: 3 };
const options = { years: ['2026-27'], regulations: ['R1'], programs: [{ _id: 'BSC', name: 'BSc (BSC)', programcode: 'BSC' }], types: ['Major'], subjects: ['Computing'], semesters: ['1'], courses: [{ ...course, name: 'Computer science (C101) - Theory' }], modules: { c1: ['M1'] }, faculty: { name: 'Logged Faculty', email: 'faculty@test', department: 'Science' }, workflow: { _id: 'w', name: 'Department approval' } };
const record = { _id: 'r1', requestkey: 'key', revision: 1, rows: [course] };
beforeEach(() => { api.mockReset(); api.mockResolvedValue(options); });
test('typing hours is local, saves the latest value and never sends faculty identity', async () => {
  let navigation = 0, results = 0; const Nav = memo(() => { navigation++; return <div>Menu</div>; }), Results = memo(() => { results++; return <div>{Array.from({ length: 100 }, (_, i) => <div key={i}>Assignment {i}</div>)}</div>; });
  const save = jest.fn(); render(<><Nav /><WorkloadEditor record={record} onSave={save} /><Results /></>);
  await waitFor(() => expect(screen.getByLabelText('Faculty email (login)').value).toBe('faculty@test'));
  const before = { navigation, results, requests: api.mock.calls.length };
  fireEvent.change(screen.getByLabelText('Hours per week - C101'), { target: { value: '4.5' } });
  fireEvent.click(screen.getByText('Submit for approval'));
  expect(save).toHaveBeenCalledWith({ id: 'r1', revision: 1, requestkey: 'key', submit: true, rows: [{ coursemapid: 'c1', hoursperweek: '4.5', modules: ['M1'] }] });
  expect({ navigation, results, requests: api.mock.calls.length }).toEqual(before);
  expect(screen.getByLabelText('Faculty email (login)').readOnly).toBe(true);
});
test('edit/reset synchronize state, fixing invalid hours allows immediate save', async () => {
  const save = jest.fn(), ui = r => <WorkloadEditor key={r._id} record={r} onSave={save} />;
  const { rerender } = render(ui(record)); await screen.findByText('Approval required: Department approval');
  fireEvent.change(screen.getByLabelText('Hours per week - C101'), { target: { value: '-1' } }); fireEvent.click(screen.getByText('Save draft')); expect(save).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Hours per week - C101'), { target: { value: '7' } }); fireEvent.click(screen.getByText('Save draft')); expect(save.mock.calls[0][0].rows[0].hoursperweek).toBe('7');
  rerender(ui({ ...record, _id: 'r2', rows: [{ ...course, hoursperweek: 6 }] })); await waitFor(() => expect(screen.getByLabelText('Hours per week - C101').value).toBe('6'));
});
test('approval comments are latest and rejection is disabled until comments or documents exist', () => {
  const save = jest.fn(); render(<ReviewEditor onSave={save} />); expect(screen.getByText('Reject').disabled).toBe(true);
  fireEvent.change(screen.getByLabelText('Approval comments'), { target: { value: 'Hours and syllabus checked' } }); fireEvent.click(screen.getByText('Approve'));
  expect(save).toHaveBeenCalledWith({ decision: 'Approved', text: 'Hours and syllabus checked', documents: [] });
});
test('without a matching workflow the form offers direct activation', async () => {
  api.mockResolvedValue({ ...options, workflow: null }); render(<WorkloadEditor record={record} onSave={jest.fn()} />);
  expect(await screen.findByText(/No matching enabled workflow/)).toBeTruthy(); expect(screen.getByText('Add workload')).toBeTruthy();
});
