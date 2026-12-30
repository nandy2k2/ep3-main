import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import ExamFormsPopup from './ExamFormsPopup';
import ep1 from '../api/ep1';

jest.mock('../api/ep1', () => jest.fn());
jest.mock('./global1', () => ({ colid: 42, token: 't', user: 'c@example.com' }));
jest.mock('./MenuPageShell', () => ({ children }) => <div>{children}</div>);
jest.mock('@mui/x-data-grid', () => ({ DataGrid: ({ rows, onRowClick, checkboxSelection, rowSelectionModel = [], onRowSelectionModelChange }) => <div>{rows.map(r => <div key={r._id}>{checkboxSelection && <input type="checkbox" aria-label={`Select ${r.student}`} checked={rowSelectionModel.includes(r._id)} onChange={() => onRowSelectionModelChange(rowSelectionModel.includes(r._id) ? rowSelectionModel.filter(x => x !== r._id) : [...rowSelectionModel, r._id])} />}<button onClick={() => onRowClick({ row: r })}>{r.student}</button></div>)}</div> }));

const sub = (id, student) => ({ _id: id, student, regno: `R-${student}`, formid: 'X1', formname: 'Main form', status: 'Submitted', data: { remarks: 'All good' }, courses: [{ coursecode: 'C1', course: 'Maths', fee: 300 }], documents: [], totalfee: 300 });
const line = (id, student, x) => ({ id, student, regno: `R-${student}`, fee: 300, paid: 0, credit: 0, ledger: 1, roll: 2, kept: 0, seats: 0, barcodes: 0, stops: [], ...x });
const archived = { _id: 'A1', student: 'Dev', regno: 'R-Dev', formname: 'Main form', submission: sub('S9', 'Dev'), labels: { remarks: 'Your remarks' }, ledger: [{ _id: 'L', feeitem: 'Exam Fee', feetype: 'Regular', amount: 300 }], rolls: [{ _id: 'r', coursecode: 'C1', course: 'Maths' }], keptrolls: [], reason: 'Wrong subject', deletedby: 'c@example.com', deletedat: '2026-12-28T10:00:00.000Z', again: true };
let deleted;
beforeEach(() => {
  deleted = { message: '1 submission moved to Archived', left: [] };
  ep1.mockReset();
  ep1.mockImplementation(async ({ url, data }) => ({ data: url.endsWith('/check') ? { rows: [line('S1', 'Asha'), line('S2', 'Bela', { stops: ['Marks are entered'] })].filter(r => data.ids.includes(r.id)), missing: 0 } : url.endsWith('/submissions/delete') ? deleted : url.endsWith('/archived') ? { rows: [archived] } : url.endsWith('/submissions') ? { rows: [sub('S1', 'Asha'), sub('S2', 'Bela')], labels: {} } : { assignment: { program: 'BSc', programcode: 'P1', academicyear: '2026-27' }, exam: { exam: 'Nov exam', examcode: 'E1', type: 'Regular' }, totals: { submissions: 2, archived: 1 }, forms: [], others: [] } }));
});
const posts = end => ep1.mock.calls.map(c => c[0]).filter(c => c.url.endsWith(end));
const open = async tab => { render(<ExamFormsPopup assignmentid="A" examcode="E1" onClose={jest.fn()} />); fireEvent.click(await screen.findByRole('tab', { name: tab })); };

test('ticked submissions are checked, need a reason, and only those that can go are deleted', async () => {
  await open('Submissions (2)');
  expect(await screen.findByRole('button', { name: 'Delete selected' })).toBeDisabled();
  fireEvent.click(screen.getByLabelText('Select Asha')); fireEvent.click(screen.getByLabelText('Select Bela'));
  fireEvent.click(screen.getByRole('button', { name: 'Delete selected (2)' }));
  expect(await screen.findByText(/Marks are entered/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Delete 1 submission' }));
  expect(await screen.findByText('Enter the reason')).toBeInTheDocument(); expect(posts('/submissions/delete')).toHaveLength(0);
  fireEvent.change(screen.getByLabelText(/^Reason/), { target: { value: 'Wrong subject chosen' } });
  fireEvent.click(screen.getByRole('button', { name: 'Delete 1 submission' }));
  await waitFor(() => expect(posts('/submissions/delete')[0].data).toEqual({ assignmentid: 'A', examcode: 'E1', ids: ['S1'], reason: 'Wrong subject chosen' }));
  await waitFor(() => expect(screen.queryByLabelText(/^Reason/)).toBeNull());
  expect(posts('/submissions').length).toBeGreaterThan(1);
});
test('a filter never hides a ticked submission that would be deleted', async () => {
  await open('Submissions (2)');
  fireEvent.click(await screen.findByLabelText('Select Asha'));
  fireEvent.change(screen.getByLabelText('Search student, reg no or form'), { target: { value: 'bela' } });
  await waitFor(() => expect(screen.getByRole('button', { name: 'Delete selected' })).toBeDisabled());
});
test('students left out by the server are listed', async () => {
  deleted = { message: '1 submission moved to Archived, 1 not deleted', left: [{ id: 'S1', student: 'Asha', regno: 'R-Asha', reason: 'Marks are entered' }] };
  await open('Submissions (2)'); fireEvent.click(await screen.findByLabelText('Select Asha')); fireEvent.click(screen.getByRole('button', { name: 'Delete selected (1)' }));
  fireEvent.change(await screen.findByLabelText(/^Reason/), { target: { value: 'Sent twice' } }); fireEvent.click(screen.getByRole('button', { name: 'Delete 1 submission' }));
  expect(await screen.findByText('Marks are entered')).toBeInTheDocument();
});
test('paid money is shown as credit before deleting and in the archive', async () => {
  const base = ep1.getMockImplementation(), paid = { ...archived, ledger: [{ ...archived.ledger[0], paid: 300 }], closed: ['L'], credited: 300, creditno: 'CR-1' };
  ep1.mockImplementation(async o => (o.url.endsWith('/check') ? { data: { rows: [line('S1', 'Asha', { paid: 300, credit: 300 })], missing: 0 } } : o.url.endsWith('/archived') ? { data: { rows: [paid] } } : base(o)));
  await open('Submissions (2)'); fireEvent.click(await screen.findByLabelText('Select Asha')); fireEvent.click(screen.getByRole('button', { name: 'Delete selected (1)' }));
  expect(await screen.findByText('moved to the credit ledger')).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  fireEvent.click(screen.getByRole('tab', { name: 'Archived (1)', hidden: true })); fireEvent.click(await screen.findByRole('button', { name: 'Dev', hidden: true }));
  expect(await screen.findByText('CR-1')).toBeInTheDocument(); expect(screen.getByText('Closed in the student ledger (1)')).toBeInTheDocument(); expect(screen.queryByText(/Removed from the student ledger/)).toBeNull();
});
test('the Archived tab shows what was reversed', async () => {
  await open('Archived (1)'); fireEvent.click(await screen.findByRole('button', { name: 'Dev' }));
  const box = within(screen.getAllByRole('dialog').pop());
  expect(box.getByText('Wrong subject')).toBeInTheDocument(); expect(box.getByText('Removed from the student ledger (1)')).toBeInTheDocument(); expect(box.getByText('Removed from the exam roll (1)')).toBeInTheDocument(); expect(box.getByText('Your remarks')).toBeInTheDocument();
});
