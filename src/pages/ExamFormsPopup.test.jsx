import React from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import ExamFormsPopup from './ExamFormsPopup';
import ep1 from '../api/ep1';
import { DataGrid } from '@mui/x-data-grid';
import { addRows, blank, check, moveField, newField, newSection, readRows, serverIssues, toPayload } from './examFormModel';

jest.mock('../api/ep1', () => jest.fn());
jest.mock('./global1', () => ({ colid: 42, token: 't', user: 'c@example.com' }));
jest.mock('./MenuPageShell', () => ({ children }) => <div>{children}</div>);
jest.mock('@mui/x-data-grid', () => ({ DataGrid: jest.fn(({ rows, onRowClick }) => <div>{rows.map(r => <button key={r._id} onClick={() => onRowClick({ row: r })}>{r.student}</button>)}</div>) }));

const saved = { _id: 'F1', formid: 'X1', formname: 'Main form', status: 'Active', exam: 'Nov exam', examcode: 'E1', updatedAt: '2026-12-01T00:00:00.000Z', submissions: 0, submitted: 0, tabs: [{ title: 'Details', order: 1, fields: [{ fieldname: 'remarks', label: 'Remarks', fieldtype: 'Text', required: 'No', order: 1 }] }], documents: [] };
let data;
beforeEach(() => {
  data = { assignment: { program: 'BSc', programcode: 'P1', academicyear: '2026-27' }, exam: { exam: 'Nov exam', examcode: 'E1', type: 'Regular' }, forms: [saved], others: [{ ...saved, _id: 'O1', formname: 'Older form', exam: '', examcode: '', linkable: true }] };
  ep1.mockReset();
  ep1.mockImplementation(async ({ url, method }) => ({ data: url.endsWith('/submissions') ? { rows: [{ _id: 'S1', student: 'Asha', regno: 'R1', formid: 'X1', formname: 'Main form', status: 'Submitted', data: { remarks: 'All good' }, courses: [], documents: [] }], labels: { X1: { remarks: 'Remarks' } } } : method === 'post' ? { message: 'Done', form: saved } : data }));
  DataGrid.mockImplementation(({ rows, onRowClick }) => <div>{rows.map(r => <button key={r._id} onClick={() => onRowClick({ row: r })}>{r.student}</button>)}</div>);
});
const mount = () => render(<ExamFormsPopup assignmentid="A" examcode="E1" onClose={jest.fn()} />);
const posts = () => ep1.mock.calls.map(c => c[0]).filter(c => c.method === 'post');

test('shows only the forms of the exam and links an older one', async () => {
  mount();
  expect(await screen.findByText('Main form')).toBeInTheDocument();
  expect(ep1.mock.calls[0][0]).toMatchObject({ params: { assignmentid: 'A', examcode: 'E1' }, headers: { Authorization: 'Bearer t' } });
  expect(screen.queryByText('Older form')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'View and link' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Link' }));
  await waitFor(() => expect(posts()[0]).toMatchObject({ url: '/api/v2/exam-coordinator-dashboard/forms/link', data: { assignmentid: 'A', examcode: 'E1', id: 'O1' } }));
});

test('clicking a form opens the builder; blank questions block saving until fixed', async () => {
  mount();
  fireEvent.click(await screen.findByRole('button', { name: 'Configure Main form' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Add Dropdown' }));
  fireEvent.click(screen.getByRole('button', { name: 'Save form' }));
  expect(await screen.findByText(/Correct 1 highlighted item/)).toBeInTheDocument();
  expect(posts()).toHaveLength(0);
  fireEvent.change(screen.getByLabelText(/^Question/), { target: { value: 'Medium' } });
  fireEvent.change(screen.getByLabelText('Add option'), { target: { value: 'English, Hindi' } });
  fireEvent.click(screen.getByRole('button', { name: 'Add' }));
  fireEvent.click(screen.getByRole('button', { name: 'Save form' }));
  await waitFor(() => expect(posts()).toHaveLength(1));
  const sent = posts()[0].data;
  expect(sent).toMatchObject({ id: 'F1', updatedAt: saved.updatedAt, assignmentid: 'A', examcode: 'E1' });
  expect(sent.form.tabs[0].fields).toEqual([expect.objectContaining({ fieldname: 'remarks' }), expect.objectContaining({ fieldname: '', label: 'Medium', fieldtype: 'Dropdown', options: ['English', 'Hindi'] })]);
});

test('a new form needs a unique name and starts ready-made', async () => {
  mount();
  fireEvent.click(await screen.findByRole('button', { name: 'New form' }));
  const box = within(screen.getAllByRole('dialog').pop());
  fireEvent.change(box.getByLabelText(/Form name/), { target: { value: 'main FORM' } });
  fireEvent.click(box.getByRole('button', { name: 'Open builder' }));
  expect(await screen.findByText('This exam already has a form with this name')).toBeInTheDocument();
  fireEvent.change(box.getByLabelText(/Form name/), { target: { value: 'Second' } });
  fireEvent.click(box.getByRole('button', { name: 'Open builder' }));
  expect(await screen.findByTestId("item-Father's name")).toBeInTheDocument();
  expect(screen.getByTestId('item-Photograph')).toBeInTheDocument();
});

test('fields of a submitted form cannot be removed, and leaving with changes asks first', async () => {
  data.forms = [{ ...saved, submissions: 3 }];
  mount();
  fireEvent.click(await screen.findByRole('button', { name: 'Configure Main form' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Remove Remarks' }));
  expect(await screen.findByText(/cannot be removed/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Add section' }));
  fireEvent.click(screen.getByRole('button', { name: 'All forms' }));
  expect(await screen.findByText('Leave without saving?')).toBeInTheDocument();
});

test('submissions show answers with their questions', async () => {
  mount();
  fireEvent.click(await screen.findByRole('tab', { name: /Submissions/ }));
  await act(async () => {});
  fireEvent.click(await screen.findByRole('button', { name: 'Asha' }));
  expect(await screen.findByText('Remarks')).toBeInTheDocument();
  expect(screen.getByText('All good')).toBeInTheDocument();
});

test('model: moving, Excel rows and server errors keep their place', () => {
  const a = newField('Text', { label: 'A' }), b = newField('Date', { label: 'B' }), one = newSection('One', [a]), two = newSection('Two', [b]), draft = { ...blank('F'), tabs: [one, two] };
  const moved = moveField(draft, a.uid, two.uid, 0);
  expect(moved.tabs.map(t => t.fields.map(f => f.label))).toEqual([[], ['A', 'B']]);
  expect(serverIssues(draft, { 'tabs.1.fields.0': 'x', 'tabs.0': 'y', formname: 'z' })).toEqual({ [b.uid]: 'x', [one.uid]: 'y', formname: 'z' });
  const rows = readRows([{ Section: 'One', Question: 'a', Type: 'Short text' }, { Section: 'New', Question: 'Pick', Type: 'Dropdown', Options: 'x, y', Required: 'Yes' }, { Section: 'New', Question: 'Q', Type: 'Picture' }], draft);
  expect(rows.map(r => Boolean(r.error))).toEqual([true, false, true]);
  const next = addRows(draft, rows.filter(r => !r.error));
  expect(toPayload(next).tabs[2]).toEqual({ title: 'New', fields: [expect.objectContaining({ label: 'Pick', required: 'Yes', options: ['x', 'y'] })] });
  expect(check(next)).toEqual({});
});
