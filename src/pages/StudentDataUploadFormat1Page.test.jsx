import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import Page, { format1ImportPayload } from './StudentDataUploadFormat1Page';
import ep1 from '../api/ep1';
import MenuPageShell from './MenuPageShell';
import { DataGrid } from '@mui/x-data-grid';
jest.mock('../api/ep1', () => ({ get: jest.fn(), post: jest.fn() }));
jest.mock('./global1', () => ({ colid: 42 }));
jest.mock('./MenuPageShell', () => jest.fn(({ children }) => <div>{children}</div>));
jest.mock('@mui/x-data-grid', () => ({ GridToolbar: () => null, DataGrid: jest.fn(({ rows, columns }) => <div>{rows[0] && columns.find(column => column.field === 'actions')?.renderCell({ row: rows[0] })}</div>) }));
jest.mock('xlsx', () => ({ utils: { book_new: jest.fn(), book_append_sheet: jest.fn(), json_to_sheet: jest.fn() }, writeFile: jest.fn() }));
const mockGrid = ({ rows, columns }) => <div>{rows[0] && columns.find(column => column.field === 'actions')?.renderCell({ row: rows[0] })}</div>;
beforeEach(() => {
  jest.clearAllMocks();
  MenuPageShell.mockImplementation(({ children }) => <div>{children}</div>);
  DataGrid.mockImplementation(mockGrid);
  ep1.get.mockImplementation(url => Promise.resolve({ data: url.endsWith('/filter-options') ? { options: ['R1', 'R2'] } : url.endsWith('/options') ? { regulations: ['2026'], semesters: ['1','2'], sections: ['A','B'], institutionname: 'Sample College' } : url === '/api/v2/mprograms-management' ? { data: [{ _id: 'p1', year: '2026-27', program: 'BCA', programcode: '012' }] } : { rows: Array.from({ length: 500 }, (_, i) => ({ _id: `s${i}`, name: `Student ${i}`, regno: `R${i}`, contact: '9000000000' })), total: 500 } }));
  ep1.post.mockResolvedValue({ data: { action: 'Updated' } });
});
test('typing with a populated grid does not rerender navigation/results or send requests', async () => {
  render(<Page/>); fireEvent.click(screen.getByRole('button', { name: 'Load' }));
  await screen.findByTitle('Edit Student 0');
  const shells = MenuPageShell.mock.calls.length, grids = DataGrid.mock.calls.length, requests = ep1.get.mock.calls.length;
  for (const value of ['R', 'R1', 'R12']) fireEvent.change(screen.getByLabelText('Contains'), { target: { value } });
  fireEvent.change(screen.getByLabelText('Initial password for new students'), { target: { value: 'Latest123!' } });
  expect(screen.getByLabelText('Contains')).toHaveValue('R12');
  expect(MenuPageShell).toHaveBeenCalledTimes(shells); expect(DataGrid).toHaveBeenCalledTimes(grids); expect(ep1.get).toHaveBeenCalledTimes(requests);
});
test('editing saves the latest value and reopening restores the stored row', async () => {
  render(<Page/>); fireEvent.click(screen.getByRole('button', { name: 'Load' })); fireEvent.click(await screen.findByTitle('Edit Student 0'));
  const grids = DataGrid.mock.calls.length, shells = MenuPageShell.mock.calls.length;
  fireEvent.change(screen.getByLabelText('Permanent Address'), { target: { value: 'Latest address' } });
  expect(DataGrid).toHaveBeenCalledTimes(grids); expect(MenuPageShell).toHaveBeenCalledTimes(shells);
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(ep1.post).toHaveBeenCalledWith('/api/v2/student-data-upload-format-1/save', expect.objectContaining({ id: 's0', colid: 42, permanentaddress: 'Latest address' })));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  fireEvent.click(screen.getByTitle('Edit Student 0')); expect(screen.getByLabelText('Permanent Address')).toHaveValue('');
});
test('regulation, semester and section are searchable dropdowns loaded from scoped options', async () => {
  render(<Page/>);
  await waitFor(() => expect(ep1.get).toHaveBeenCalledWith('/api/v2/student-data-upload-format-1/options', { params: { colid: 42 } }));
  fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Regulation' }));
  fireEvent.click(await screen.findByRole('option', { name: '2026' }));
  expect(screen.getByRole('combobox', { name: 'Regulation' })).toHaveValue('2026');
  fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Semester' })); fireEvent.click(await screen.findByRole('option', { name: '2' }));
  expect(screen.getByRole('combobox', { name: 'Semester' })).toHaveValue('2');
  fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Section' })); fireEvent.click(await screen.findByRole('option', { name: 'B' }));
  expect(screen.getByRole('combobox', { name: 'Section' })).toHaveValue('B');
  expect(screen.getByText(/regno@samplecollege/)).toBeTruthy();
});
test('import payload excludes worksheet IDs without losing the embedded photo', () => {
  const payload = format1ImportPayload({ id: '1-2', _id: 'preview', rowNumber: 2, sheet: 'BCA', error: '', name: 'Student', regno: 'R1', embeddedPhoto: { base64: 'photo' } }, { programcode: '012' }, 'Password123!');
  expect(payload.id).toBeUndefined(); expect(payload._id).toBeUndefined(); expect(payload.rowNumber).toBeUndefined();
  expect(payload.regno).toBe('R1'); expect(payload.embeddedPhoto.base64).toBe('photo');
});
test('selected filter shows searchable values and selecting one is used by Load', async () => {
  render(<Page/>);
  fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Contains' }));
  fireEvent.click(await screen.findByRole('option', { name: 'R2' }));
  fireEvent.click(screen.getByRole('button', { name: 'Load' }));
  await waitFor(() => expect(ep1.get).toHaveBeenCalledWith('/api/v2/student-data-upload-format-1', expect.objectContaining({ params: expect.objectContaining({ filters: JSON.stringify([{ field: 'regno', value: 'R2' }]) }) })));
});
test('failed imports display the precise row error above the grid', async () => {
  window.confirm = jest.fn(() => true);
  ep1.post.mockImplementation(url => url.endsWith('/preview') ? Promise.resolve({ data: { rows: [{ id: '1-2', rowNumber: 2, regno: 'R1', name: 'Student', error: '' }], warnings: [] } }) : Promise.reject({ response: { data: { message: 'Default AWS configuration is missing or incomplete' } } }));
  render(<Page/>);
  fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Academic year' })); fireEvent.click(await screen.findByRole('option', { name: '2026-27' }));
  fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Program' })); fireEvent.click(await screen.findByRole('option', { name: 'BCA (012)' }));
  fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Semester' })); fireEvent.click(await screen.findByRole('option', { name: '1' }));
  fireEvent.change(screen.getByLabelText('Enrollment workbook'), { target: { files: [new File(['test'], 'students.xlsx')] } });
  fireEvent.click(screen.getByRole('button', { name: 'Preview' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Upload selected (1)' }));
  expect(await screen.findByText('Row 2 (R1): Default AWS configuration is missing or incomplete')).toBeTruthy();
  const payload = ep1.post.mock.calls.find(([url]) => url.endsWith('/save'))[1]; expect(payload.id).toBeUndefined();
});
async function openManualStudent() {
  fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Academic year' })); fireEvent.click(await screen.findByRole('option', { name: '2026-27' }));
  fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Program' })); fireEvent.click(await screen.findByRole('option', { name: 'BCA (012)' }));
  fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Semester' })); fireEvent.click(await screen.findByRole('option', { name: '1' }));
  fireEvent.change(screen.getByLabelText('Initial password for new students'), { target: { value: 'Initial123!' } });
  fireEvent.click(screen.getByRole('button', { name: 'Add student', exact: true }));
}
test('adds students one at a time using latest values without rerendering the loaded grid', async () => {
  ep1.post.mockResolvedValue({ data: { action: 'Created' } });
  render(<Page/>); fireEvent.click(screen.getByRole('button', { name: 'Load' })); await screen.findByTitle('Edit Student 0');
  await openManualStudent();
  const grids = DataGrid.mock.calls.length, shells = MenuPageShell.mock.calls.length;
  fireEvent.change(screen.getByLabelText('Name of the Student as per Qualifying Marksheet'), { target: { value: 'New Student' } });
  fireEvent.change(screen.getByRole('textbox', { name: 'Regno' }), { target: { value: 'NEW001' } });
  fireEvent.change(screen.getByLabelText('Contact Number'), { target: { value: '9000000000' } });
  expect(DataGrid).toHaveBeenCalledTimes(grids); expect(MenuPageShell).toHaveBeenCalledTimes(shells);
  fireEvent.click(screen.getByRole('button', { name: 'Save', exact: true }));
  await waitFor(() => expect(ep1.post).toHaveBeenCalledWith('/api/v2/student-data-upload-format-1/save', expect.objectContaining({ name: 'New Student', regno: 'NEW001', contact: '9000000000', createOnly: true, defaultPassword: 'Initial123!', context: expect.objectContaining({ academicyear: '2026-27', programcode: '012', semester: '1', section: 'A' }) })));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  fireEvent.click(screen.getByRole('button', { name: 'Add student', exact: true })); expect(screen.getByRole('textbox', { name: 'Regno' })).toHaveValue('');
});
test('manual entry shows duplicate errors in the form and retains the draft for correction', async () => {
  ep1.post.mockRejectedValue({ response: { data: { message: 'A student with this Regno already exists' } } });
  render(<Page/>); await openManualStudent();
  fireEvent.change(screen.getByLabelText('Name of the Student as per Qualifying Marksheet'), { target: { value: 'Student' } });
  fireEvent.change(screen.getByRole('textbox', { name: 'Regno' }), { target: { value: 'EXISTS' } });
  fireEvent.change(screen.getByLabelText('Contact Number'), { target: { value: '9000000000' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save', exact: true }));
  await screen.findAllByText('A student with this Regno already exists'); expect(screen.getByRole('textbox', { name: 'Regno' })).toHaveValue('EXISTS');
});
