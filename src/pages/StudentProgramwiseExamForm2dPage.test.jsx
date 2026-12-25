import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Page from './StudentProgramwiseExamForm2dPage';
import ep1 from '../api/ep1';

jest.mock('../api/ep1', () => ({ get: jest.fn(), post: jest.fn() }));
jest.mock('./MenuPageShell', () => ({ children }) => <div>{children}</div>);
jest.mock('./global1', () => ({ colid: 42, regno: 'R1', user: 'r1@example.com', program: 'BSc', programcode: 'P1', token: 't' }));
jest.mock('@mui/x-data-grid', () => ({ GridToolbar: () => null, DataGrid: ({ rows, columns }) => <div>Grid rows {rows.length}{columns.map(c => <span key={c.field}>{c.headerName}</span>)}</div> }));

const exam = { academicyear: '2026-27', examcode: 'REG1', examname: 'Nov 2026', type: 'Regular', formactive: 'Yes' };
const form = { formid: 'F1', formname: 'Nov form', tabs: [{ title: 'Details', order: 1, fields: [{ fieldname: 'remarks', label: 'Remarks', fieldtype: 'Text', order: 1 }] }], documents: [] };
let forms;
beforeEach(() => {
  forms = [form]; ep1.get.mockReset(); ep1.post.mockReset();
  ep1.get.mockImplementation(async url => ({ data: url === '/api/v2/getuserds' ? { program: 'BSc', programcode: 'P1' } : url.endsWith('/examcourses') ? { data: [{ academicyear: '2026-27', examcode: 'REG1', exam: 'Nov 2026', program: 'BSc', programcode: 'P1', semester: '1' }] } : url.endsWith('/exams') ? { data: [exam] } : url === '/api/v2/programwise-form-2c/context' ? { data: { student: { programcode: 'P1' }, forms, regularCourses: [{ coursecode: 'C1', course: 'One', fee: 10 }], supplementaryCourses: [] } } : {} }));
  ep1.post.mockResolvedValue({ data: { data: { formid: 'F1', totalfee: 10 } } });
});
const load = async () => {
  render(<MemoryRouter><Page /></MemoryRouter>);
  fireEvent.mouseDown(await screen.findByRole('combobox', { name: 'Exam' }));
  fireEvent.click(within(await screen.findByRole('listbox')).getByText('Nov 2026'));
  fireEvent.click(screen.getByRole('button', { name: 'Load form' }));
};
test('opens the form of the chosen exam by itself and submits through the 2c endpoint', async () => {
  await load();
  fireEvent.change(await screen.findByLabelText('Remarks'), { target: { value: 'Ok' } });
  expect(screen.getByText('Programwise form 2c')).toBeInTheDocument();
  expect(screen.getByText('Nov form')).toBeInTheDocument();
  expect(screen.queryByRole('combobox', { name: 'Form' })).toBeNull();
  expect(ep1.get).toHaveBeenCalledWith('/api/v2/programwise-form-2c/context', { params: { academicyear: '2026-27', examcode: 'REG1', examtype: 'Regular' }, headers: { Authorization: 'Bearer t' } });
  await screen.findByText('1 of 1 course(s) selected');
  await waitFor(() => expect(screen.getAllByText('Fee')).toHaveLength(1)); await screen.findByText('Balance');
  expect(screen.queryAllByText('Semester').filter(x => !x.className)).toHaveLength(2);
  fireEvent.click(screen.getByRole('button', { name: 'Submit exam form' }));
  await waitFor(() => expect(ep1.post).toHaveBeenCalledTimes(1));
  expect(ep1.post.mock.calls[0][0]).toBe('/api/v2/programwise-form-2c/submit');
  expect(ep1.post.mock.calls[0][1]).toMatchObject({ formid: 'F1', examcode: 'REG1', data: { remarks: 'Ok' } });
});
test('says so when the exam has no form', async () => {
  forms = []; await load();
  expect(await screen.findByText(/No form has been set up yet for Nov 2026 \(REG1\)/)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Submit exam form' })).toBeDisabled();
});
test('remedial: shows the fee of the selected exam and warns when one is not set', async () => {
  const base = ep1.get.getMockImplementation();
  ep1.get.mockImplementation(async (url, o) => { const r = await base(url, o); if (url.endsWith('/context')) r.data.data.supplementaryCourses = [{ coursecode: 'S1', course: 'Anatomy', fee: 500, feenote: '' }, { coursecode: 'S2', course: 'Botany', fee: 0, feenote: 'No entry for this course' }]; if (url.endsWith('/exams')) r.data.data = [{ ...exam, type: 'Supplementary' }]; return r; });
  render(<MemoryRouter><Page /></MemoryRouter>);
  fireEvent.click(await screen.findByRole('button', { name: 'Supplementary' }));
  fireEvent.mouseDown(await screen.findByRole('combobox', { name: 'Exam' }));
  fireEvent.click(within(await screen.findByRole('listbox')).getByText('Nov 2026'));
  fireEvent.click(screen.getByRole('button', { name: 'Load form' }));
  expect(await screen.findByText(/The fee is not set for Botany \(S2\): No entry for this course\./)).toBeInTheDocument();
  expect((await screen.findAllByText(/Rs\. 500/)).length).toBeGreaterThan(0);
});
