import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Page, { examLabel, examMatchesType } from './StudentProgramwiseExamForm2bPage';
import ep1 from '../api/ep1';
import MenuPageShell from './MenuPageShell';
import { DataGrid } from '@mui/x-data-grid';

jest.mock('../api/ep1', () => ({ get: jest.fn(), post: jest.fn() }));
jest.mock('./MenuPageShell', () => jest.fn(({ children }) => <div>{children}</div>));
jest.mock('./global1', () => ({ colid: 42, regno: 'R1', user: 'r1@example.com', name: 'Asha', program: 'BSc', programcode: 'P1', token: 't' }));
jest.mock('@mui/x-data-grid', () => ({ GridToolbar: () => null, DataGrid: jest.fn(({ rows }) => <div>Grid rows {rows.length}</div>) }));

const examCourses = [
  { academicyear: '2026-27', examcode: 'REG1', exam: 'reg1', program: 'BSc', programcode: 'P1', semester: '1' },
  { academicyear: '2026-27', examcode: 'SUP1', exam: 'sup1', program: 'BSc', programcode: 'P1', semester: '1' },
  { academicyear: '2026-27', examcode: 'OFF1', exam: 'off1', program: 'BSc', programcode: 'P1', semester: '1' }
];
const activeExams = [
  { academicyear: '2026-27', examcode: 'REG1', examname: 'Semester 1 Regular Nov 2026', type: 'Regular', formactive: 'Yes' },
  { academicyear: '2026-27', examcode: 'SUP1', examname: 'Semester 1 Supplementary Dec 2026', type: 'Supplementary', formactive: 'Yes' }
];
const form = { formid: 'F1', formname: 'Main form', tabs: [{ title: 'Details', order: 1, fields: [{ fieldname: 'remarks', label: 'Remarks', fieldtype: 'Text', order: 1 }] }], documents: [] };
const makeContext = (count = 2) => ({
  student: { name: 'Asha', regno: 'R1', program: 'BSc', programcode: 'P1', regulation: 'R2024', semester: '1' },
  forms: [form],
  regularCourses: [],
  supplementaryCourses: Array.from({ length: count }, (_, i) => ({ coursecode: `C${i}`, course: `Course ${i}`, examtype: 'Supplementary', fee: 100 }))
});

let context;
beforeEach(() => {
  context = makeContext();
  MenuPageShell.mockClear();
  MenuPageShell.mockImplementation(({ children }) => <div>{children}</div>);
  DataGrid.mockClear();
  DataGrid.mockImplementation(({ rows }) => <div>Grid rows {rows.length}</div>);
  ep1.get.mockReset();
  ep1.post.mockReset();
  ep1.get.mockImplementation((url) => {
    if (url === '/api/v2/getuserds') return Promise.resolve({ data: { program: 'BSc', programcode: 'P1' } });
    if (url === '/api/v2/conductexam/examcourses') return Promise.resolve({ data: { data: examCourses } });
    if (url === '/api/v2/conductexam/exams') return Promise.resolve({ data: { data: activeExams } });
    if (url === '/api/v2/conductexam/student-exam-form-context') return Promise.resolve({ data: { data: context } });
    return Promise.resolve({ data: {} });
  });
  ep1.post.mockResolvedValue({ data: { ledgerCreated: 1, examRollCreated: 2, data: { formid: 'F1', totalfee: 200 } } });
});

const renderPage = () => render(<MemoryRouter><Page /></MemoryRouter>);
const openExamList = async () => {
  const combo = await screen.findByRole('combobox', { name: 'Exam' });
  fireEvent.mouseDown(combo);
  return screen.findByRole('listbox');
};
const loadSupplementary = async (count = 2) => {
  renderPage();
  fireEvent.click(await screen.findByRole('button', { name: 'Supplementary' }));
  const list = await openExamList();
  fireEvent.click(within(list).getByText('Semester 1 Supplementary Dec 2026'));
  fireEvent.click(screen.getByRole('button', { name: 'Load form' }));
  await screen.findByLabelText('Remarks');
  await screen.findByText(`${count} of ${count} course(s) selected`);
};

test('helpers label exams by name and match type', () => {
  expect(examLabel({ examname: 'Nov exam', examcode: 'X' })).toBe('Nov exam');
  expect(examLabel({ examcode: 'X' })).toBe('X');
  expect(examMatchesType({ type: 'Supplementary' }, 'Regular')).toBe(false);
  expect(examMatchesType({ type: 'Regular' }, 'regular')).toBe(true);
});

test('exam list is filtered by Regular / Supplementary and shows exam names with codes', async () => {
  renderPage();
  await waitFor(() => expect(ep1.get).toHaveBeenCalledWith('/api/v2/conductexam/exams', { params: { colid: 42, formactive: 'Yes' } }));
  let list = await openExamList();
  expect(within(list).getByText('Semester 1 Regular Nov 2026')).toBeTruthy();
  expect(within(list).getByText(/REG1/)).toBeTruthy();
  expect(within(list).queryByText('Semester 1 Supplementary Dec 2026')).toBeNull();
  expect(within(list).queryByText(/OFF1/)).toBeNull();
  fireEvent.keyDown(list, { key: 'Escape' });
  await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
  fireEvent.click(screen.getByRole('button', { name: 'Supplementary' }));
  list = await openExamList();
  expect(within(list).getByText('Semester 1 Supplementary Dec 2026')).toBeTruthy();
  expect(within(list).queryByText('Semester 1 Regular Nov 2026')).toBeNull();
});

test('loads the colid-scoped context with the chosen type and submits the latest typed value once', async () => {
  await loadSupplementary();
  expect(ep1.get).toHaveBeenCalledWith('/api/v2/conductexam/student-exam-form-context', { params: expect.objectContaining({ colid: 42, regno: 'R1', academicyear: '2026-27', examcode: 'SUP1', examtype: 'Supplementary', singleSubmission: 'Yes', examFine: 'Yes' }) });
  expect(screen.getAllByText('Rs. 200')).toHaveLength(2);
  fireEvent.change(screen.getByLabelText('Remarks'), { target: { value: 'Latest remark' } });
  fireEvent.click(screen.getByRole('button', { name: 'Submit exam form' }));
  await waitFor(() => expect(ep1.post).toHaveBeenCalledTimes(1));
  const [url, body] = ep1.post.mock.calls[0];
  expect(url).toBe('/api/v2/conductexam/student-programwise-exam-form-2a-submit');
  expect(body).toEqual(expect.objectContaining({ colid: 42, regno: 'R1', formid: 'F1', examcode: 'SUP1', examtype: 'Supplementary', exam: 'Semester 1 Supplementary Dec 2026', data: { remarks: 'Latest remark' } }));
  expect(body.courses).toHaveLength(2);
  expect(await screen.findByText(/Exam form submitted. Ledger rows: 1, examroll rows: 2/)).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Submit exam form' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Pay fees' })).not.toBeDisabled();
});

test('shows an empty state when no exam of the chosen type is open', async () => {
  ep1.get.mockImplementation((url) => Promise.resolve(url === '/api/v2/conductexam/exams' ? { data: { data: [activeExams[0]] } } : url === '/api/v2/conductexam/examcourses' ? { data: { data: examCourses } } : { data: {} }));
  renderPage();
  fireEvent.click(await screen.findByRole('button', { name: 'Supplementary' }));
  expect(await screen.findByText(/No Supplementary exam is open for form fill-up in 2026-27/)).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Load form' })).toBeDisabled();
});

test('typing does not re-render the menu, the populated course grid or send requests', async () => {
  context = makeContext(1000);
  await loadSupplementary(1000);
  expect(screen.getByText('Grid rows 1000')).toBeTruthy();
  const shells = MenuPageShell.mock.calls.length, grids = DataGrid.mock.calls.length, requests = ep1.get.mock.calls.length;
  for (const value of ['L', 'La', 'Lat', 'Late', 'Latest']) fireEvent.change(screen.getByLabelText('Remarks'), { target: { value } });
  expect(screen.getByLabelText('Remarks')).toHaveValue('Latest');
  expect(MenuPageShell).toHaveBeenCalledTimes(shells);
  expect(DataGrid).toHaveBeenCalledTimes(grids);
  expect(ep1.get).toHaveBeenCalledTimes(requests);
});
