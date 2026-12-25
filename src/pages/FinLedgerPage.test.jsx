import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import * as XLSX from 'xlsx';
import FinLedgerPage from './FinLedgerPage';
import { parseWorkbook, templateWorkbook } from './FinLedgerControls';
import ep1 from '../api/ep1';
import MenuPageShell from './MenuPageShell';
import { DataGrid } from '@mui/x-data-grid';

jest.mock('../api/ep1', () => jest.fn());
jest.mock('./MenuPageShell', () => jest.fn(({ children }) => <div>{children}</div>));
jest.mock('./global1', () => ({ colid: 42, token: 'tok', user: 'a@test' }));
jest.mock('@mui/x-data-grid', () => ({ GridToolbar: () => null, DataGrid: jest.fn(({ rows, columns }) => <div>Grid {rows.length}{rows[0] && columns[0].renderCell ? columns[0].renderCell({ row: rows[0] }) : null}</div>) }));
jest.mock('recharts', () => { const Stub = ({ children }) => <div>{children}</div>; return { Area: Stub, AreaChart: Stub, Bar: Stub, BarChart: Stub, CartesianGrid: Stub, Cell: Stub, Pie: Stub, PieChart: Stub, ResponsiveContainer: Stub, Tooltip: Stub, XAxis: Stub, YAxis: Stub }; });

const options = { accounts: [{ code: 'BANK', name: 'Bank', subtype: 'Bank' }, { code: 'SAL', name: 'Salaries' }], parties: [], costcentres: [], budgets: [], department: [], project: [], campus: [], program: [], financialyears: ['2026-27'] };
const voucherFields = [{ key: 'vouchertype', label: 'Voucher type', type: 'select', options: ['Journal', 'Payment'], required: true }, { key: 'voucherno', label: 'Voucher number', type: 'text' }, { key: 'date', label: 'Voucher date', type: 'date', required: true }, { key: 'narration', label: 'Narration', type: 'text' }];
const voucherRows = Array.from({ length: 500 }, (_, i) => ({ _id: `v${i}`, revision: 0, vouchertype: 'Payment', voucherno: `PAY/${i}`, date: '2026-05-01', narration: 'Salary', amount: 100, lines: [{ account: 'SAL', debit: 100, credit: 0 }, { account: 'BANK', debit: 0, credit: 100 }] }));
let calls;
function mockApi(handlers) {
  calls = [];
  ep1.mockImplementation(config => { calls.push(config); const path = config.url.split('/').slice(-1)[0]; const value = handlers(config, path); return value instanceof Error ? Promise.reject(value) : Promise.resolve({ data: value }); });
}
const renderAt = (path, module) => render(<MemoryRouter initialEntries={[path]}><Routes><Route path={`/${path.split('/')[1]}/:view`} element={<FinLedgerPage module={module} />} /></Routes></MemoryRouter>);

beforeEach(() => {
  MenuPageShell.mockClear(); MenuPageShell.mockImplementation(({ children }) => <div>{children}</div>);
  DataGrid.mockClear(); DataGrid.mockImplementation(({ rows, columns }) => <div>Grid {rows.length}{rows[0] && columns[0].renderCell ? columns[0].renderCell({ row: rows[0] }) : null}</div>);
});

test('report page loads with the token, shows totals and grid, and never sends colid', async () => {
  mockApi((config, path) => (path === 'meta' ? { title: 'Trial Balance', moduleTitle: 'Financial Accounting & Statements', report: true, filters: ['department'], options } : { period: { financialyear: '2026-27', from: '2026-04-01', to: '2027-03-31' }, columns: [{ field: 'code', headerName: 'Code' }, { field: 'debit', headerName: 'Debit', type: 'number', money: true }], rows: [{ id: '1', code: 'SAL', debit: 100 }], totals: [{ label: 'Period debit', value: 100, currency: true }], notes: [] }));
  renderAt('/fa-statements/trial-balance', 'fa');
  expect(await screen.findByText('Trial Balance')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Load' }));
  expect(await screen.findByText('Period debit')).toBeTruthy();
  expect(screen.getByText('Grid 1')).toBeTruthy();
  const report = calls.find(c => c.url.endsWith('/report'));
  expect(report.url).toBe('/api/v2/fin-ledger/fa/trial-balance/report');
  expect(report.headers.Authorization).toBe('Bearer tok');
  expect(report.data).toEqual(expect.objectContaining({ financialyear: '2026-27' }));
  expect(report.data.colid).toBeUndefined();
});

test('typing in the voucher editor does not re-render the menu or the 500-row grid, and Save sends the latest values', async () => {
  mockApi((config, path) => (path === 'meta' ? { title: 'Voucher entry', moduleTitle: 'Financial Accounting & Statements', kind: 'voucher', report: false, fields: voucherFields, lineFields: [{ key: 'account', label: 'Account', type: 'text' }, { key: 'debit', label: 'Debit', type: 'number' }, { key: 'credit', label: 'Credit', type: 'number' }], options } : path === 'list' ? { rows: voucherRows } : { row: {} }));
  renderAt('/fa-statements/vouchers', 'fa');
  await screen.findByText(/Grid 500/);
  fireEvent.click(screen.getByRole('button', { name: 'Edit PAY/0' }));
  const narration = await screen.findByLabelText('Narration');
  const shells = MenuPageShell.mock.calls.length, grids = DataGrid.mock.calls.length, requests = calls.length;
  for (const value of ['S', 'Sa', 'Sal', 'Salary May']) fireEvent.change(narration, { target: { value } });
  fireEvent.change(screen.getByLabelText('Line 1 debit'), { target: { value: '150' } });
  expect(screen.getByText(/Difference/)).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  fireEvent.change(screen.getByLabelText('Line 2 credit'), { target: { value: '150' } });
  expect(MenuPageShell).toHaveBeenCalledTimes(shells); expect(DataGrid).toHaveBeenCalledTimes(grids); expect(calls.length).toBe(requests);
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(calls.some(c => c.url.endsWith('/save'))).toBe(true));
  const body = calls.find(c => c.url.endsWith('/save')).data;
  expect(body).toEqual(expect.objectContaining({ id: 'v0', revision: 0 }));
  expect(body.data.narration).toBe('Salary May');
  expect(body.data.lines.map(l => [l.debit, l.credit])).toEqual([['150', ''], ['', '150']]);
});

test('voucher delete requires a reason before it is sent', async () => {
  mockApi((config, path) => (path === 'meta' ? { title: 'Voucher entry', moduleTitle: 'FA', kind: 'voucher', report: false, fields: voucherFields, lineFields: [{ key: 'account', label: 'Account' }], options } : path === 'list' ? { rows: voucherRows.slice(0, 1) } : { ok: true }));
  renderAt('/fa-statements/vouchers', 'fa');
  await screen.findByText(/Grid 1/);
  fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
  const dialog = await screen.findByRole('dialog');
  const confirm = within(dialog).getByRole('button', { name: 'Delete' });
  expect(confirm).toBeDisabled();
  fireEvent.change(within(dialog).getByLabelText(/Reason/), { target: { value: 'Duplicate entry' } });
  fireEvent.click(confirm);
  await waitFor(() => expect(calls.find(c => c.url.endsWith('/delete'))?.data).toEqual({ id: 'v0', revision: 0, reason: 'Duplicate entry' }));
});

test('Excel template headers match the importer fields and round-trip', () => {
  const fields = [{ key: 'code', label: 'Account code', type: 'text', required: true }, { key: 'name', label: 'Account name', type: 'text', required: true }, { key: 'opening', label: 'Opening', type: 'number' }, { key: 'nature', label: 'Nature', type: 'select', options: ['Asset', 'Income'], required: true }];
  const wb = templateWorkbook(fields, 'Chart of accounts');
  expect(XLSX.utils.sheet_to_json(wb.Sheets.Data, { header: 1 })[0]).toEqual(['code', 'name', 'opening', 'nature']);
  expect(XLSX.utils.sheet_to_json(wb.Sheets['Field guide']).map(r => r.example)).toEqual(['', '', 1000, 'Asset']);
  XLSX.utils.sheet_add_aoa(wb.Sheets.Data, [['CASH', 'Cash', 500, 'Asset']], { origin: 'A2' });
  const buffer = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
  expect(parseWorkbook(buffer, fields)).toEqual([{ code: 'CASH', name: 'Cash', opening: 500, nature: 'Asset' }]);
  const missing = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(missing, XLSX.utils.aoa_to_sheet([['code']]), 'Data');
  expect(() => parseWorkbook(XLSX.write(missing, { type: 'array', bookType: 'xlsx' }), fields)).toThrow('Missing required column: name');
});

test('editor shows inline errors from the field rules and does not save until they are fixed', async () => {
  const accountFields = [{ key: 'code', label: 'Account code', type: 'text', required: true, pattern: '^[A-Za-z0-9][A-Za-z0-9_./-]{0,29}$', message: 'Use 1 to 30 letters, numbers, - _ / or . (no spaces)', upper: true }, { key: 'name', label: 'Account name', type: 'text', required: true, minLength: 2 }, { key: 'nature', label: 'Nature', type: 'select', options: ['Asset', 'Expenditure'], required: true }, { key: 'subtype', label: 'Sub type', type: 'select', options: ['General', 'Bank'], required: true }, { key: 'opening', label: 'Opening balance', type: 'number', min: 0 }];
  mockApi((config, path) => (path === 'meta' ? { title: 'Chart of accounts', moduleTitle: 'FA', kind: 'account', report: false, fields: accountFields, options } : path === 'list' ? { rows: [] } : { row: {} }));
  renderAt('/fa-statements/accounts', 'fa');
  fireEvent.click((await screen.findAllByRole('button', { name: 'Add record' }))[0]);
  const code = await screen.findByLabelText(/Account code/);
  fireEvent.change(code, { target: { value: 'CASH IN HAND' } });
  fireEvent.blur(code);
  expect(await screen.findByText(/no spaces/)).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  expect(await screen.findByText(/Fix 2 fields to save/)).toBeTruthy();
  expect(screen.getByText('Account name is required')).toBeTruthy();
  expect(calls.some(c => c.url.endsWith('/save'))).toBe(false);
  fireEvent.change(code, { target: { value: 'CASH' } });
  fireEvent.change(screen.getByLabelText(/Account name/), { target: { value: 'Cash in hand' } });
  await waitFor(() => expect(screen.getByRole('button', { name: 'Save' })).not.toBeDisabled());
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(calls.find(c => c.url.endsWith('/save'))?.data.data).toEqual(expect.objectContaining({ code: 'CASH', name: 'Cash in hand' })));
});

test('report filters block dates outside the financial year or in the wrong order', async () => {
  mockApi((config, path) => (path === 'meta' ? { title: 'Day Book', moduleTitle: 'FA', report: true, filters: [], options } : { rows: [] }));
  renderAt('/fa-statements/day-book', 'fa');
  const from = await screen.findByLabelText('From date');
  fireEvent.change(from, { target: { value: '2026-03-01' } });
  expect(screen.getByText('Must be inside 2026-27')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Load' })).toBeDisabled();
  fireEvent.change(from, { target: { value: '2026-09-01' } });
  fireEvent.change(screen.getByLabelText('To date'), { target: { value: '2026-05-01' } });
  expect(screen.getByText('Must be on or after From date')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Load' })).toBeDisabled();
  expect(calls.some(c => c.url.endsWith('/report'))).toBe(false);
});
