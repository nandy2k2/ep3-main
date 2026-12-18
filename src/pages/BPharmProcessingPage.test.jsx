import React from 'react';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import Page from './BPharmProcessingPage';
import api from '../api/ep1';
import * as XLSX from 'xlsx';
let mockGridUpdates = 0, mockShellUpdates = 0;
jest.mock('../api/ep1', () => ({ get: jest.fn(), post: jest.fn() }));
jest.mock('./MenuPageShell', () => ({ children }) => { mockShellUpdates++; return <div>{children}</div>; });
jest.mock('xlsx', () => ({ writeFile: jest.fn(), utils: { json_to_sheet: jest.fn(), book_new: jest.fn(), book_append_sheet: jest.fn() } }));
jest.mock('@mui/x-data-grid', () => ({ GridToolbar: () => null, DataGrid: ({ rows, columns, onRowSelectionModelChange }) => { mockGridUpdates++; return <div><button onClick={() => onRowSelectionModelChange(rows.length ? [rows[0]._id] : [])}>Select first result</button>{rows.map(row => <div key={row._id}>{row.student} <span>{row.processingstatus}</span>{columns[0].renderCell({ row })}</div>)}</div>; } }));
const common = [{ name: 'student', label: 'Student', type: 'text' }, { name: 'regno', label: 'Regno', type: 'text' }, { name: 'coursecode', label: 'Course code', type: 'select' }, { name: 'status', label: 'Row status', type: 'select', options: ['Complete', 'Pending'] }, { name: 'processingstatus', label: 'Processing status', type: 'select', options: ['Not processed', 'Processed', 'Outdated'] }];
const metadata = { years: ['2026'], options: { coursecode: ['BP1'], component: ['Internal'], subcomponent: ['Mid', 'Quiz'] }, fieldsByView: {
  courses: [...common, { name: 'weightedtotal', label: 'Final weighted total (%)', type: 'number' }],
  components: [...common, { name: 'component', label: 'Component', type: 'select' }, { name: 'weightedmarks', label: 'Component marks', type: 'number' }],
  subcomponents: [...common, { name: 'component', label: 'Component', type: 'select' }, { name: 'subcomponent', label: 'Subcomponent', type: 'select' }, { name: 'weightedmarks', label: 'Weighted subcomponent marks', type: 'number' }]
} };
const alice = { _id: 'a', groupkey: 'GA', fingerprint: 'FA', coursemapid: 'C', studentid: 'U', student: 'Alice', regno: 'SAME', coursecode: 'BP1', status: 'Complete', weightedtotal: 75.8, issues: [] };
const bob = { ...alice, _id: 'b', groupkey: 'GB', fingerprint: 'FB', studentid: 'V', student: 'Bob', status: 'Pending', weightedtotal: null };
beforeEach(() => {
  jest.clearAllMocks(); api.get.mockResolvedValue({ data: metadata }); XLSX.utils.book_new.mockReturnValue({}); XLSX.utils.json_to_sheet.mockImplementation(value => value);
  let processed = false;
  api.post.mockImplementation(async (url, body) => {
    if (url.endsWith('/process')) { processed = true; return { data: { processed: body.targets.length, errors: [] } }; }
    if (url.endsWith('/detail')) return { data: { data: { ...alice, key: 'GA', programcode: 'BP', course: 'Course', semester: '1', academicyear: '2026', regulation: 'R', processingstatus: 'Not processed', components: [{ component: 'Internal', weightedmarks: 66, componenttotal: 100, componentweightage: 30, contribution: 19.8, status: 'Complete' }], subcomponents: [{ setupid: 'S', component: 'Internal', subcomponent: 'Mid', marks: [10, 5], rawtotal: 15, rawmaximum: 20, noofquestions: 2, answeredquestions: 2, weightage: 40, weightedmarks: 30, componenttotal: 100, status: 'Complete' }] } } };
    let rows = body.view === 'subcomponents' ? [{ ...alice, _id: 'as1', setupid: 'S1', component: 'Internal', subcomponent: 'Mid', weightedmarks: 30, marks: [10, 5], noofquestions: 2 }, { ...alice, _id: 'as2', setupid: 'S2', component: 'Internal', subcomponent: 'Quiz', weightedmarks: 36, marks: [10, 20], noofquestions: 2 }] : [alice, bob];
    rows = rows.filter(row => (body.filters || []).every(filter => filter.field !== 'student' || row.student.toLowerCase().includes(String(filter.value).toLowerCase()))).map(row => ({ ...row, processingstatus: processed ? 'Processed' : 'Not processed' }));
    return { data: { rows, view: body.view, fields: metadata.fieldsByView[body.view], summary: { rows: rows.length, students: new Set(rows.map(row => row.studentid)).size, complete: rows.filter(row => row.status === 'Complete').length, pending: rows.filter(row => row.status === 'Pending').length, invalid: 0, outdated: 0 }, scope: { view: body.view, academicyear: body.academicyear, filters: body.filters || [] } } };
  });
});
async function load() {
  fireEvent.mouseDown(await screen.findByRole('combobox', { name: /^Academic year/ })); fireEvent.click(await screen.findByRole('option', { name: '2026', exact: true }));
  fireEvent.click(screen.getByRole('button', { name: 'Load results' })); await screen.findByText('Alice');
}
test('dynamic filter typing does not rerender navigation or loaded results and unapplied filters cannot process', async () => {
  render(<Page />); await load();
  fireEvent.click(screen.getByRole('button', { name: 'Add filter' }));
  fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Filter field' })); fireEvent.click(await screen.findByRole('option', { name: 'Student', exact: true }));
  const gridCount = mockGridUpdates, shellCount = mockShellUpdates, requests = api.post.mock.calls.length;
  fireEvent.change(screen.getByRole('textbox', { name: 'Value' }), { target: { value: 'Alice' } });
  expect(mockGridUpdates).toBe(gridCount); expect(mockShellUpdates).toBe(shellCount); expect(api.post).toHaveBeenCalledTimes(requests);
  fireEvent.click(screen.getByRole('button', { name: 'Process matching' }));
  expect(await screen.findByText(/Load results to apply changed filters before processing/)).toBeInTheDocument(); expect(api.post).toHaveBeenCalledTimes(requests);
  fireEvent.click(screen.getByRole('button', { name: 'Load results' }));
  await waitFor(() => expect(screen.queryByText('Bob')).not.toBeInTheDocument());
  expect(api.post).toHaveBeenLastCalledWith(expect.stringContaining('/load'), expect.objectContaining({ filters: [{ field: 'student', operator: 'contains', value: 'Alice' }] }), expect.anything());
});
test('selected processing uses loaded fingerprints, reloads results and exports nulls as blanks', async () => {
  render(<Page />); await load();
  fireEvent.click(screen.getByRole('button', { name: 'Select first result' }));
  fireEvent.click(screen.getByRole('button', { name: 'Process selected (1)' }));
  expect(await screen.findByText('1 course result(s) processed')).toBeInTheDocument();
  const processCall = api.post.mock.calls.find(([url]) => url.endsWith('/process'));
  expect(processCall[1].targets).toEqual([{ key: 'GA', fingerprint: 'FA', coursemapid: 'C', studentid: 'U' }]);
  expect(await screen.findAllByText('Processed')).toHaveLength(2);
  fireEvent.click(screen.getByRole('button', { name: 'Export Excel' }));
  const exported = XLSX.utils.json_to_sheet.mock.calls.at(-1)[0];
  expect(exported[0]['Final weighted total (%)']).toBe(75.8); expect(exported[1]['Final weighted total (%)']).toBe(''); expect(exported[0]['Student ID']).toBe('U');
});
test('subcomponent view deduplicates course processing targets, exports questions and shows details', async () => {
  render(<Page />); await load();
  fireEvent.click(screen.getByRole('tab', { name: 'Subcomponents' }));
  await waitFor(() => expect(screen.queryByText('Bob')).not.toBeInTheDocument());
  fireEvent.click(screen.getByRole('button', { name: 'Process matching' }));
  expect(await screen.findByText('1 course result(s) processed')).toBeInTheDocument();
  expect(api.post.mock.calls.find(([url]) => url.endsWith('/process'))[1].targets).toHaveLength(1);
  fireEvent.click(screen.getByRole('button', { name: 'Export Excel' }));
  const exported = XLSX.utils.json_to_sheet.mock.calls.at(-1)[0]; expect(exported[0].Q1).toBe(10); expect(exported[0].Q2).toBe(5);
  fireEvent.click(screen.getAllByLabelText('View result details')[0]);
  const dialog = await screen.findByRole('dialog'); expect(await within(dialog).findByText('Q1: 10')).toBeInTheDocument();
  expect(within(dialog).queryByRole('combobox')).not.toBeInTheDocument();
});
