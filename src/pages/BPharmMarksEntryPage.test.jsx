import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import Page from './BPharmMarksEntryPage';
import api from '../api/ep1';
let mockShellUpdates = 0;
jest.mock('../api/ep1', () => ({ get: jest.fn(), post: jest.fn() }));
jest.mock('./MenuPageShell', () => ({ children }) => { mockShellUpdates++; return <div>{children}</div>; });
jest.mock('@mui/x-data-grid', () => ({ GridToolbar: () => null, DataGrid: ({ rows, columns }) => <table><thead><tr>{columns.map(col => <th key={col.field}>{col.headerName}</th>)}</tr></thead><tbody>{rows.map(row => <tr key={row.studentid}>{columns.map(col => <td key={col.field}>{col.renderCell ? col.renderCell({ row }) : row[col.field]}</td>)}</tr>)}</tbody></table> }));
const setup = { _id: 'S', coursemapid: 'C', academicyear: '2026-27', regulation: 'R26', program: 'B Pharm', programcode: 'BP', semester: '1', course: 'Pharmaceutics', coursecode: 'BP101T', coursetype: 'Theory', component: 'Internal', subcomponent: 'Mid', noofquestions: 3, subcomponenttotal: 10 };
const entry = { setup, setupToken: 'token', rows: [{ studentid: 'one', student: 'Alice', regno: 'SAME', marks: [2, null, 0], revision: 1 }, { studentid: 'two', student: 'Bob', regno: 'SAME', marks: [null, null, null], revision: null }] };
beforeEach(() => {
  jest.clearAllMocks();
  api.get.mockResolvedValue({ data: { setups: [setup, { ...setup, _id: 'T', subcomponent: 'Final' }] } });
  api.post.mockImplementation(async (url, body) => ({ data: url.endsWith('/load') ? JSON.parse(JSON.stringify(entry)) : { saved: body.rows.length, errors: [], data: body.rows.map(row => ({ ...row, marks: row.marks.map(value => value === '' || value == null ? null : Number(value)), revision: (row.revision ?? -1) + 1 })) } }));
});
async function selectSetup() {
  for (const [label, value] of [['Academic year', '2026-27'], ['Regulation', 'R26'], ['Program', 'B Pharm (BP)'], ['Semester', '1'], ['Course', 'Pharmaceutics (BP101T) · Theory'], ['Component', 'Internal'], ['Subcomponent', 'Mid']]) {
    const input = await screen.findByRole('combobox', { name: new RegExp(`^${label}`) });
    await waitFor(() => expect(input).toBeEnabled());
    fireEvent.mouseDown(input); fireEvent.click(await screen.findByRole('option', { name: value, exact: true }));
  }
  fireEvent.click(screen.getByRole('button', { name: 'Load marks' }));
  await screen.findByLabelText('Alice Q1');
}
test('question columns follow setup, saved marks preload, typing leaves navigation stable and latest marks save', async () => {
  render(<Page />); await selectSetup();
  expect(screen.getByRole('columnheader', { name: 'Q3' })).toBeInTheDocument();
  expect(screen.getByLabelText('Alice Q1').value).toBe('2'); expect(screen.getByLabelText('Alice Q3').value).toBe('0'); expect(screen.getByLabelText('Bob Q1').value).toBe('');
  const count = mockShellUpdates, requests = api.post.mock.calls.length;
  fireEvent.change(screen.getByLabelText('Alice Q2'), { target: { value: '3' } });
  expect(mockShellUpdates).toBe(count); expect(api.post).toHaveBeenCalledTimes(requests);
  fireEvent.click(screen.getByRole('button', { name: 'Save marks (1)' }));
  expect(await screen.findByText('1 student mark record(s) saved')).toBeInTheDocument();
  expect(api.post).toHaveBeenLastCalledWith(expect.stringContaining('/save'), { setupid: 'S', setupToken: 'token', rows: [{ studentid: 'one', marks: [2, '3', 0], revision: 1 }] }, expect.anything());
  expect(screen.getByRole('button', { name: 'Save marks', exact: true })).toBeDisabled();
  fireEvent.change(screen.getByLabelText('Alice Q1'), { target: { value: '30' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save marks (1)' }));
  expect(await screen.findByText(/total no greater than 10/)).toBeInTheDocument();
  fireEvent.click(document.body);
  expect(screen.getByText(/total no greater than 10/)).toBeInTheDocument();
});
test('excess total is blocked before save and cancelling selection changes retains the draft', async () => {
  const confirm = jest.spyOn(window, 'confirm').mockReturnValue(false);
  try {
    render(<Page />); await selectSetup();
    fireEvent.change(screen.getByLabelText('Alice Q2'), { target: { value: '9' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save marks (1)' }));
    expect(await screen.findByText(/total no greater than 10/)).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledTimes(1);
    const previousInput = screen.getByRole('combobox', { name: /^Subcomponent/ });
    fireEvent.mouseDown(previousInput); fireEvent.click(await screen.findByRole('option', { name: 'Final', exact: true }));
    expect(confirm).toHaveBeenCalled(); expect(screen.getByRole('combobox', { name: /^Subcomponent/ }).value).toBe('Mid'); expect(screen.getByLabelText('Alice Q2').value).toBe('9');
    expect(previousInput.isConnected).toBe(false);
    confirm.mockReturnValue(true); fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.queryByLabelText('Alice Q1')).not.toBeInTheDocument(); expect(screen.getByRole('combobox', { name: /^Academic year/ }).value).toBe('');
  } finally { confirm.mockRestore(); }
});
test('failed student rows remain editable while successful rows receive saved revisions', async () => {
  render(<Page />); await selectSetup();
  fireEvent.change(screen.getByLabelText('Alice Q2'), { target: { value: '3' } });
  fireEvent.change(screen.getByLabelText('Bob Q1'), { target: { value: '4' } });
  api.post.mockResolvedValueOnce({ data: { saved: 1, data: [{ studentid: 'one', marks: [2, 3, 0], revision: 2 }], errors: [{ studentid: 'two', message: 'Record changed; reload' }] } });
  fireEvent.click(screen.getByRole('button', { name: 'Save marks (2)' }));
  expect(await screen.findByText('Bob: Record changed; reload')).toBeInTheDocument();
  expect(screen.getByLabelText('Bob Q1').value).toBe('4');
  expect(screen.getByRole('button', { name: 'Save marks (1)' })).toBeEnabled();
});
