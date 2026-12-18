import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import Page from './BPharmAssessmentPage';
import api from '../api/ep1';
import * as XLSX from 'xlsx';
let mockGridUpdates = 0, mockShellUpdates = 0;
jest.mock('../api/ep1', () => ({ get: jest.fn(), post: jest.fn() }));
jest.mock('./MenuPageShell', () => ({ children }) => { mockShellUpdates++; return <div>{children}</div>; });
jest.mock('@mui/x-data-grid', () => ({ GridToolbar: () => null, DataGrid: ({ rows, columns }) => { mockGridUpdates++; return <div>{rows.map(row => <div key={row._id}>{row.subcomponent}{columns[0].renderCell({ row })}</div>)}</div>; } }));
jest.mock('xlsx', () => ({ read: jest.fn(), writeFile: jest.fn(), utils: { sheet_to_json: jest.fn(), json_to_sheet: jest.fn(), book_new: jest.fn(), book_append_sheet: jest.fn() } }));
const numericFields = [
  { name: 'noofquestions', label: 'No. of questions', min: 1, integer: true, sample: 20 },
  { name: 'subcomponenttotal', label: 'Subcomponent total', min: 0, sample: 20 },
  { name: 'weightage', label: 'Weightage (%)', min: 0, max: 100, sample: 20 },
  { name: 'componenttotal', label: 'Component total', min: 0, sample: 100 },
  { name: 'componentweightage', label: 'Component weightage (%)', min: 0, max: 100, sample: 50 }
];
const course = { _id: 'C', academicyear: '2026-27', regulation: 'R26', program: 'B Pharm', programcode: 'BP', semester: '1', course: 'Pharmaceutics', coursecode: 'BP101T', coursetype: 'Theory' };
const row = { ...course, _id: 'M', coursemapid: 'C', component: 'Internal', subcomponent: 'Mid semester', ...Object.fromEntries(numericFields.map(field => [field.name, field.sample])) };
const template = { id: '', coursemapid: 'C', academicyear: '2026-27', regulation: 'R26', programcode: 'BP', semester: '1', coursecode: 'BP101T', component: 'Internal', subcomponent: 'Mid semester', ...Object.fromEntries(numericFields.map(field => [field.name, field.sample])) };
const options = { years: ['2026-27'], regulations: ['R26'], programs: [{ program: 'B Pharm', programcode: 'BP', year: '2026-27' }], courses: [course, { ...course, _id: 'D', semester: '2', course: 'Analysis', coursecode: 'BP201T' }], numericFields, template };
beforeEach(() => {
  jest.clearAllMocks(); window.scrollTo = jest.fn();
  api.get.mockImplementation(async url => ({ data: url.endsWith('/options') ? options : { data: [row] } }));
  api.post.mockImplementation(async (_, body) => ({ data: { data: { ...row, ...body, _id: 'M' } } }));
  XLSX.utils.book_new.mockReturnValue({}); XLSX.utils.json_to_sheet.mockImplementation(value => value); XLSX.read.mockReturnValue({ SheetNames: ['Data'], Sheets: { Data: {} } });
});
test('editor is responsive with populated results and saves latest values; edit and clear synchronize', async () => {
  render(<Page />);
  await screen.findByText('Mid semester');
  fireEvent.click(screen.getByLabelText('Edit assessment'));
  expect(screen.getByLabelText('Program code').value).toBe('BP');
  expect(screen.getByLabelText('Course code').value).toBe('BP101T');
  const gridCount = mockGridUpdates, shellCount = mockShellUpdates, requests = api.get.mock.calls.length;
  fireEvent.change(screen.getByRole('textbox', { name: /^Subcomponent/ }), { target: { value: 'Final test' } });
  fireEvent.change(screen.getByRole('spinbutton', { name: /^No\. of questions/ }), { target: { value: '25' } });
  expect(mockGridUpdates).toBe(gridCount); expect(mockShellUpdates).toBe(shellCount); expect(api.get).toHaveBeenCalledTimes(requests);
  fireEvent.click(screen.getByRole('button', { name: 'Update' }));
  expect(await screen.findByText('Assessment setup saved')).toBeInTheDocument();
  expect(api.post).toHaveBeenCalledWith(expect.stringContaining('/save'), expect.objectContaining({ id: 'M', coursemapid: 'C', coursecode: 'BP101T', subcomponent: 'Final test', noofquestions: '25' }), expect.anything());
  expect(screen.getByLabelText('Course code').value).toBe('');
  fireEvent.click(screen.getByLabelText('Edit assessment'));
  fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
  expect(screen.getByRole('textbox', { name: /^Component/ }).value).toBe('');
});
test('cascaded master selections fill codes and reset downstream course on semester change', async () => {
  render(<Page />);
  await screen.findByText('Mid semester');
  fireEvent.mouseDown(screen.getByRole('combobox', { name: /^Academic year/ })); fireEvent.click(await screen.findByRole('option', { name: '2026-27' }));
  fireEvent.mouseDown(screen.getByRole('combobox', { name: /^Regulation/ })); fireEvent.click(await screen.findByRole('option', { name: 'R26' }));
  fireEvent.mouseDown(screen.getByRole('combobox', { name: /^Program/ })); fireEvent.click(await screen.findByRole('option', { name: 'B Pharm (BP)' }));
  fireEvent.mouseDown(screen.getByRole('combobox', { name: /^Semester/ })); fireEvent.click(await screen.findByRole('option', { name: '1' }));
  fireEvent.mouseDown(screen.getByRole('combobox', { name: /^Course/ })); fireEvent.click(await screen.findByRole('option', { name: 'Pharmaceutics (BP101T) · Theory' }));
  expect(screen.getByLabelText('Program code')).toHaveAttribute('readonly'); expect(screen.getByLabelText('Course code').value).toBe('BP101T');
  fireEvent.mouseDown(screen.getByRole('combobox', { name: /^Semester/ })); fireEvent.click(await screen.findByRole('option', { name: '2' }));
  expect(screen.getByLabelText('Course code').value).toBe('');
});
test('template uses API contract and bulk upload reports invalid rows while loading saved records', async () => {
  render(<Page />);
  await screen.findByText('Mid semester');
  fireEvent.click(screen.getByRole('button', { name: 'Template' }));
  expect(XLSX.utils.json_to_sheet).toHaveBeenCalledWith([template]);
  XLSX.utils.sheet_to_json.mockReturnValue([template, { ...template, subcomponent: '' }]);
  api.post.mockResolvedValue({ data: { saved: 1, failed: 1, errors: [{ row: 3, message: 'Subcomponent required' }] } });
  const file = new File(['data'], 'assessment.xlsx'); file.arrayBuffer = async () => new ArrayBuffer(8);
  fireEvent.change(screen.getByLabelText('Bulk upload file'), { target: { files: [file] } });
  expect(await screen.findByText(/100%.*2\/2 processed.*1 saved.*1 failed/)).toBeInTheDocument();
  await waitFor(() => expect(api.post).toHaveBeenCalledTimes(1));
  expect(await screen.findByText('Row 3: Subcomponent required')).toBeInTheDocument();
});
