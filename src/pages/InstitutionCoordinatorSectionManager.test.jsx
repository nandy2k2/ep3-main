import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import Manager from './InstitutionCoordinatorSectionManager';
import api from '../api/ep1';
import * as XLSX from 'xlsx';
let mockGridUpdates = 0;
jest.mock('../api/ep1', () => ({ get: jest.fn(), post: jest.fn() }));
jest.mock('xlsx', () => ({ read: jest.fn(() => ({ SheetNames: ['Data'], Sheets: { Data: {} } })), writeFile: jest.fn(), utils: { sheet_to_json: jest.fn(), json_to_sheet: jest.fn(value => value), book_new: jest.fn(() => ({})), book_append_sheet: jest.fn() } }));
jest.mock('@mui/x-data-grid', () => ({ GridToolbar: () => null, DataGrid: ({ rows, columns }) => { mockGridUpdates++; return <div>{rows.map(row => <div key={row._id}>{row.title}{columns[0].renderCell({ row })}</div>)}</div>; } }));
const scope = { assignmentid: 'A', courseid: 'C' };
const metadata = { title: 'Course material', fields: [{ name: 'title', label: 'Title', type: 'text', required: true }], options: {}, data: [{ _id: 'one', title: 'Existing material' }], template: { id: '', title: 'Introduction' } };
const props = { kind: 'material', program: { _id: 'A', program: 'BSc', programcode: 'P', academicyear: '2026', regulation: 'R' }, course: { _id: 'C', course: 'Physics', coursecode: 'PHY', semester: '1', coursetype: 'Theory' }, onClose: jest.fn(), onChanged: jest.fn(), onSection: jest.fn() };
beforeEach(() => { jest.clearAllMocks(); api.get.mockResolvedValue({ data: metadata }); api.post.mockResolvedValue({ data: { success: true } }); XLSX.read.mockReturnValue({ SheetNames: ['Data'], Sheets: { Data: {} } }); XLSX.utils.book_new.mockReturnValue({}); XLSX.utils.json_to_sheet.mockImplementation(value => value); });
test('typing keeps populated grid stable and latest-value save, edit and reset are synchronized', async () => {
  render(<Manager {...props} />);
  await screen.findByText('Existing material');
  expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Add entry' }));
  const count = mockGridUpdates, requests = api.get.mock.calls.length;
  fireEvent.change(screen.getByLabelText(/Title/), { target: { value: 'Latest content' } });
  expect(mockGridUpdates).toBe(count); expect(api.get).toHaveBeenCalledTimes(requests);
  fireEvent.click(screen.getByRole('button', { name: 'Save', exact: true }));
  await waitFor(() => expect(props.onChanged).toHaveBeenCalledTimes(1));
  expect(api.post).toHaveBeenCalledWith(expect.stringContaining('/material/save'), expect.objectContaining({ ...scope, title: 'Latest content' }), expect.anything());
  fireEvent.click(screen.getByLabelText('Edit entry'));
  expect(screen.getByLabelText(/Title/).value).toBe('Existing material');
  fireEvent.click(screen.getByRole('button', { name: 'Cancel', exact: true }));
  fireEvent.click(screen.getByRole('button', { name: 'Add entry' }));
  expect(screen.getByLabelText(/Title/).value).toBe('');
});
test('bulk template follows metadata; uploads batch by 50 and report saved/failed counts', async () => {
  render(<Manager {...props} />);
  await screen.findByText('Existing material');
  fireEvent.click(screen.getByRole('button', { name: 'Template' }));
  expect(XLSX.utils.json_to_sheet).toHaveBeenCalledWith([metadata.template]);
  const rows = Array.from({ length: 51 }, (_, index) => ({ title: `Row ${index}` }));
  XLSX.utils.sheet_to_json.mockReturnValue(rows);
  api.post.mockImplementation(async (_, body) => ({ data: { saved: body.rows.length - (body.rows.length === 50 ? 1 : 0), failed: body.rows.length === 50 ? 1 : 0, errors: body.rows.length === 50 ? [{ row: 3, message: 'Invalid row' }] : [] } }));
  const file = new File(['test'], 'materials.xlsx'); file.arrayBuffer = async () => new ArrayBuffer(8);
  fireEvent.change(screen.getByLabelText('Bulk upload file'), { target: { files: [file] } });
  expect(await screen.findByText(/100%.*51\/51 processed.*50 saved.*1 failed/)).toBeInTheDocument();
  expect(api.post).toHaveBeenCalledTimes(2);
  expect(api.post.mock.calls[0][1].rows).toHaveLength(50); expect(api.post.mock.calls[1][1].rows).toHaveLength(1);
  expect(api.post.mock.calls[0][1]).toEqual(expect.objectContaining(scope));
  expect(await screen.findByText('Row 3: Invalid row')).toBeInTheDocument();
});
test('delete uses scoped endpoint and refreshes saved data', async () => {
  const confirm = jest.spyOn(window, 'confirm').mockReturnValue(true);
  try {
    render(<Manager {...props} />);
    await screen.findByText('Existing material');
    fireEvent.click(screen.getByLabelText('Delete entry'));
    await waitFor(() => expect(props.onChanged).toHaveBeenCalledTimes(1));
    expect(api.post).toHaveBeenCalledWith(expect.stringContaining('/material/delete'), { ...scope, ids: ['one'] }, expect.anything());
  } finally { confirm.mockRestore(); }
});
