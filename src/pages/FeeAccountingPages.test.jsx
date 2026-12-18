import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import Page from './FeeAccountingPages';
import ep1 from '../api/ep1';
import MenuPageShell from './MenuPageShell';
import { DataGrid } from '@mui/x-data-grid';
import * as XLSX from 'xlsx';
jest.mock('xlsx', () => ({ ...jest.requireActual('xlsx'), writeFile: jest.fn() }));

jest.mock('../api/ep1', () => ({ get: jest.fn(), post: jest.fn() }));
jest.mock('./global1', () => ({ colid: 42 }));
jest.mock('./MenuPageShell', () => jest.fn(({ children }) => <div>{children}</div>));
jest.mock('recharts', () => ({ ResponsiveContainer: ({ children }) => <div>{children}</div>, BarChart: () => null, Bar: () => null, CartesianGrid: () => null, Legend: () => null, Tooltip: () => null, XAxis: () => null, YAxis: () => null }));
jest.mock('@mui/x-data-grid', () => ({ GridToolbar: () => null, DataGrid: jest.fn(({ rows, columns, checkboxSelection, onRowSelectionModelChange }) => <div>{rows.map(row => <div key={row.id}>{row.feeitem}{columns.find(column => column.field === 'actions')?.renderCell({ row })}</div>)}{checkboxSelection && <button onClick={() => onRowSelectionModelChange(rows.map(row => row.id))}>Select mappings</button>}</div>) }));
const mapping = { _id: 'm1', feeitem: 'Tuition', feecategory: 'General', receivableAccount: 'Debtors', incomeAccount: 'Income', collectionAccount: 'Bank', concessionAccount: 'Discount', enabled: true };
beforeEach(() => {
  jest.clearAllMocks();
  MenuPageShell.mockImplementation(({ children }) => <div>{children}</div>);
  // This invokes a column renderer, not a Testing Library render in setup.
  // eslint-disable-next-line testing-library/no-render-in-setup
  DataGrid.mockImplementation(({ rows, columns, checkboxSelection, onRowSelectionModelChange }) => <div>{rows.map(row => <div key={row.id}>{row.feeitem}{columns.find(column => column.field === 'actions')?.renderCell({ row })}</div>)}{checkboxSelection && <button onClick={() => onRowSelectionModelChange(rows.map(row => row.id))}>Select mappings</button>}</div>);
  ep1.get.mockResolvedValue({ data: { accounts: ['Debtors', 'Income', 'Bank', 'Discount'].map(account => ({ account })), institution: { institutionname: 'Test University', address: 'Test campus' }, values: { institution: ['Main'] } } });
  ep1.post.mockImplementation(url => Promise.resolve({ data: url.endsWith('/run') ? { processed: 1, failed: 1, errors: ['Missing mapping'] } : { rows: [mapping] } }));
});
test('isolates typing from navigation and populated results, saves latest names and boolean, and resets', async () => {
  render(<Page mode="mapping" />);
  fireEvent.click(await screen.findByRole('button', { name: 'Edit Tuition' }));
  const shells = MenuPageShell.mock.calls.length, grids = DataGrid.mock.calls.length, requests = ep1.post.mock.calls.length;
  fireEvent.change(screen.getByRole('combobox', { name: 'Fee item (all)' }), { target: { value: 'Updated tuition' } });
  expect(MenuPageShell).toHaveBeenCalledTimes(shells); expect(DataGrid).toHaveBeenCalledTimes(grids); expect(ep1.post).toHaveBeenCalledTimes(requests);
  fireEvent.click(screen.getByLabelText('Enabled'));
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(ep1.post).toHaveBeenCalledWith('/api/v2/fee-accounting/mappings/save', expect.objectContaining({ id: 'm1', colid: 42, feeitem: 'Updated tuition', receivableAccount: 'Debtors', enabled: false })));
  await screen.findByText('Mapping saved.');
  await waitFor(() => expect(screen.getByRole('combobox', { name: 'Fee item (all)' })).toHaveValue(''));
  fireEvent.click(screen.getByRole('button', { name: 'Edit Tuition' }));
  fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
  expect(screen.getByRole('combobox', { name: 'Fee item (all)' })).toHaveValue('');
});
test('bulk deletion sends selected mapping ids only after confirmation', async () => {
  render(<Page mode="mapping" />); await screen.findByText('Tuition');
  fireEvent.click(screen.getByRole('button', { name: 'Select mappings' }));
  fireEvent.click(screen.getByRole('button', { name: 'Delete selected (1)' }));
  expect(ep1.post).not.toHaveBeenCalledWith(expect.stringContaining('/delete'), expect.anything());
  fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
  await waitFor(() => expect(ep1.post).toHaveBeenCalledWith('/api/v2/fee-accounting/mappings/delete', { colid: 42, ids: ['m1'] }));
});
test('development strict remount does not strand the mapping grid in loading state', async () => {
  render(<React.StrictMode><Page mode="mapping" /></React.StrictMode>);
  await screen.findByRole('button', { name: 'Edit Tuition' });
  expect(screen.getByRole('button', { name: 'Load', exact: true })).toBeEnabled();
});
test('posting uses previewed filters and exposes partial failure without enabling a duplicate run', async () => {
  render(<Page mode="posting" />);
  expect(screen.getByRole('button', { name: 'Post previewed scope' })).toBeDisabled();
  fireEvent.change(screen.getByRole('combobox', { name: 'Registration number' }), { target: { value: 'R001' } });
  fireEvent.click(screen.getByRole('button', { name: 'Preview' })); await screen.findByText('Tuition');
  expect(ep1.post).toHaveBeenCalledWith('/api/v2/fee-accounting/posting/preview', { colid: 42, filters: [{ field: 'regno', value: 'R001' }] });
  fireEvent.change(screen.getByRole('combobox', { name: 'Registration number' }), { target: { value: 'R002' } });
  fireEvent.click(screen.getByRole('button', { name: 'Post previewed scope' }));
  fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
  await screen.findByText('Processed: 1. Failed: 1.');
  expect(ep1.post).toHaveBeenCalledWith('/api/v2/fee-accounting/posting/run', { colid: 42, filters: [{ field: 'regno', value: 'R001' }] });
  expect(screen.getByText('Missing mapping')).toBeTruthy();
  await waitFor(() => expect(screen.getByRole('button', { name: 'Post previewed scope' })).toBeDisabled());
});
test('audit logs are read only and include the full audit columns', async () => {
  render(<Page mode="log" />); fireEvent.click(screen.getByRole('button', { name: 'Load' })); await screen.findByText('Tuition');
  expect(ep1.post).toHaveBeenCalledWith('/api/v2/fee-accounting/log/list', { colid: 42, filters: [] });
  expect(screen.queryByRole('button', { name: /Save|Delete|Edit/ })).toBeNull();
  const props = DataGrid.mock.calls.at(-1)[0];
  expect(props.checkboxSelection).toBe(false);
  expect(props.columns.map(column => column.field)).toEqual(['ledgerid', 'regno', 'student', 'feeitem', 'state', 'error', 'revision', 'debitTotal', 'creditTotal', 'updatedAt', 'entries']);
});
test('new mappings default disabled and enabled saves require explicit historical posting confirmation', async () => {
  render(<Page mode="mapping" />); await screen.findByText('Tuition');
  expect(screen.getByLabelText('Enabled')).not.toBeChecked();
  fireEvent.click(screen.getByRole('button', { name: 'Edit Tuition' }));
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  expect(await screen.findByText('Enable automatic posting (includes existing matching ledger balances)')).toBeTruthy();
  expect(screen.getByText(/Manual journals are not automatically matched/)).toBeTruthy();
  expect(ep1.post.mock.calls.some(([url]) => url.endsWith('/save'))).toBe(false);
  fireEvent.click(screen.getByRole('button', { name: 'Enable and save' }));
  await waitFor(() => expect(ep1.post).toHaveBeenCalledWith('/api/v2/fee-accounting/mappings/save', expect.objectContaining({ enabled: true, refundAccount: '', costcenter: '' })));
});
test('exports loaded rows as CSV', async () => {
  render(<Page mode="mapping" />); await screen.findByText('Tuition');
  fireEvent.click(screen.getByRole('button', { name: 'CSV' }));
  expect(XLSX.writeFile).toHaveBeenCalledWith(expect.anything(), 'fee-accounting-mapping.csv', { bookType: 'csv' });
  const book = XLSX.writeFile.mock.calls[0][0];
  expect(XLSX.utils.sheet_to_json(book.Sheets['Fee accounting'])[0]).toEqual(expect.objectContaining({ feeitem: 'Tuition', receivableAccount: 'Debtors' }));
});
test('blank category and item save as intentional wildcards', async () => {
  render(<Page mode="mapping" />); await screen.findByText('Tuition');
  fireEvent.click(screen.getByRole('button', { name: 'Edit Tuition' }));
  fireEvent.change(screen.getByRole('combobox', { name: 'Fee item (all)' }), { target: { value: '' } });
  fireEvent.change(screen.getByRole('combobox', { name: 'Fee category (all)' }), { target: { value: '' } });
  fireEvent.click(screen.getByLabelText('Enabled'));
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  await screen.findByText('Mapping saved.');
  expect(ep1.post).toHaveBeenCalledWith('/api/v2/fee-accounting/mappings/save', expect.objectContaining({ feeitem: '', feecategory: '', enabled: false }));
});
test('all optional filters reach reconciliation as array entries', async () => {
  render(<Page mode="reconciliation" />);
  for (const [name, value] of [['Academic year', '2026-27'], ['Student', 'Student A'], ['Program code', 'P1'], ['Semester', '2'], ['Institution', 'Main']]) fireEvent.change(screen.getByRole('combobox', { name }), { target: { value } });
  fireEvent.click(screen.getByRole('button', { name: 'Load' })); await screen.findByText('Tuition');
  expect(ep1.post).toHaveBeenCalledWith('/api/v2/fee-accounting/reconciliation', { colid: 42, filters: [{ field: 'academicyear', value: '2026-27' }, { field: 'student', value: 'Student A' }, { field: 'programcode', value: 'P1' }, { field: 'semester', value: '2' }, { field: 'institution', value: 'Main' }] });
});
test('reconciliation includes all balances and summary', async () => {
  ep1.post.mockResolvedValue({ data: { rows: [{ _id: 'r1', feeitem: 'Tuition', amount: 100, paid: 20, concession: 5, balance: 75, postedReceivable: 70, expectedReceivable: 75, difference: -5 }], summary: { mismatched: 1 } } });
  render(<Page mode="reconciliation" />); fireEvent.click(screen.getByRole('button', { name: 'Load' })); await screen.findByText('Tuition');
  expect(screen.getByText('Mismatched')).toBeTruthy();
  expect(DataGrid.mock.calls.at(-1)[0].columns.map(column => column.field)).toEqual(expect.arrayContaining(['amount', 'paid', 'concession', 'balance', 'postedReceivable', 'expectedReceivable', 'difference']));
});
