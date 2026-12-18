import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import Page, { exportDashboard, exportValue } from './ManagementOverviewDashboard';
import ep1 from '../api/ep1';
import MenuPageShell from './MenuPageShell';
import * as XLSX from 'xlsx';
jest.mock('../api/ep1', () => ({ get: jest.fn() }));
jest.mock('./global1', () => ({ token: 'test-token' }));
jest.mock('./MenuPageShell', () => jest.fn(({ children }) => <div>{children}</div>));
jest.mock('xlsx', () => ({ ...jest.requireActual('xlsx'), writeFile: jest.fn() }));
jest.mock('recharts', () => ({ ...jest.requireActual('recharts'), ResponsiveContainer: ({ children }) => require('react').cloneElement(children, { width: 650, height: 300 }) }));
jest.mock('@mui/x-data-grid', () => ({ GridToolbar: () => null, DataGrid: ({ rows }) => <div>{rows.map(row => <div key={row._id}>{row.name || row.student}</div>)}</div> }));
const data = { asof: '2026-12-15', summary: { students: 1, faculties: 1, programs: 1, due: 100, overdue: 100, credits: 0 }, students: [{ _id: 's', name: 'Sample Student', programcode: 'P1' }], faculties: [{ _id: 'f', name: 'Faculty', department: 'Science' }], programs: [{ _id: 'p', programcode: 'P1' }], fees: [{ _id: 'l', student: 'Sample Student', balance: 100, aging: '1–30 days', overdueDays: 10 }], studentPrograms: [{ label: 'P1', count: 1 }], facultyDepartments: [{ label: 'Science', count: 1 }], feePrograms: [], aging: [{ label: '1–30 days', count: 1, amount: 100 }] };
beforeEach(() => { jest.clearAllMocks(); MenuPageShell.mockImplementation(({ children }) => <div>{children}</div>); ep1.get.mockImplementation(url => Promise.resolve({ data: url.endsWith('/options') ? { years: ['2026-27'] } : data })); });
test('loads only options initially; dashboard load is authenticated and explicit', async () => {
  render(<Page />); await waitFor(() => expect(ep1.get).toHaveBeenCalledTimes(1));
  expect(ep1.get.mock.calls[0][1].headers.Authorization).toBe('Bearer test-token');
  fireEvent.click(screen.getByRole('button', { name: 'Load dashboard' }));
  await screen.findByRole('button', { name: /Total students/ });
  expect(ep1.get.mock.calls[1][1].params.asof).toMatch(/^\d{4}-\d{2}-\d{2}$/);
});
test('cards and aging rows drill into matching records in modal; export includes scope and all rows', async () => {
  render(<Page />); fireEvent.click(screen.getByRole('button', { name: 'Load dashboard' }));
  fireEvent.click(await screen.findByRole('button', { name: /Total students/ }));
  expect(await screen.findByRole('dialog')).toHaveTextContent('Sample Student'); fireEvent.click(screen.getByRole('button', { name: 'Close' }));
  fireEvent.click(screen.getByRole('button', { name: '1–30 days' }));
  expect(await screen.findByRole('dialog')).toHaveTextContent('Sample Student');
  fireEvent.click(screen.getByRole('button', { name: 'Export Excel' }));
  const book = XLSX.writeFile.mock.calls[0][0]; expect(book.SheetNames).toEqual(['Details', 'Report scope']); expect(XLSX.utils.sheet_to_json(book.Sheets.Details)[0].Student).toBe('Sample Student');
});
test('filter typing with loaded report does not rerender shell or trigger requests; load uses latest date', async () => {
  render(<Page />); fireEvent.click(screen.getByRole('button', { name: 'Load dashboard' })); await screen.findByRole('button', { name: /Total students/ });
  const calls = ep1.get.mock.calls.length, shells = MenuPageShell.mock.calls.length;
  fireEvent.change(screen.getByLabelText('Aging date'), { target: { value: '2026-12-20' } });
  expect(ep1.get).toHaveBeenCalledTimes(calls); expect(MenuPageShell).toHaveBeenCalledTimes(shells);
  fireEvent.click(screen.getByRole('button', { name: 'Load dashboard' }));
  await waitFor(() => expect(ep1.get.mock.calls.at(-1)[1].params.asof).toBe('2026-12-20'));
});
test('Excel export prevents formula injection and includes summary, aging and underlying datasets', () => {
  expect(exportValue('=1+1')).toBe("'=1+1"); exportDashboard({ ...data, filters: { academicyear: '2026-27' } });
  expect(XLSX.writeFile.mock.calls[0][0].SheetNames).toEqual(['Summary', 'Aging', 'Students', 'Faculties', 'Programs', 'Outstanding fees', 'Report scope']);
});
