import React, { memo } from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import Page, { OpenPoSummary, ReportFilterEditor, openPoReportHtml } from './Purchase2OpenPoReport';
import ep1 from '../api/ep1';
import MenuPageShell from './MenuPageShell';
import { DataGrid } from '@mui/x-data-grid';
jest.mock('../api/ep1', () => jest.fn());
jest.mock('./MenuPageShell', () => jest.fn());
jest.mock('@mui/x-data-grid', () => ({ DataGrid: jest.fn(), GridToolbar: () => null }));
jest.mock('recharts', () => ({ ResponsiveContainer: ({ children }) => <div>{children}</div>, BarChart: jest.fn(({ children }) => <div>{children}</div>), PieChart: ({ children }) => <div>{children}</div>, Pie: () => null, Bar: () => null, Cell: () => null, CartesianGrid: () => null, XAxis: () => null, YAxis: () => null, Tooltip: () => null }));
const rows = [{ _id: 'a', poid: 'PO_1', vendor: 'Vendor A', executive: 'Executive', value: 1000, pendingvalue: 500, status: 'Partially received', partial: true, overdue: true }, { _id: 'b', poid: 'PO_2', vendor: 'Vendor B', executive: 'Executive', value: 2000, pendingvalue: 2000, status: 'Not received' }];
const report = { rows, review: [], summary: { count: 2, value: 3000, pendingvalue: 2500, overdue: 1, partial: 1, awaiting: 0, review: 0, unknownPendingValue: 0 }, charts: { status: [{ name: 'Partially received', count: 1, value: 1000 }, { name: 'Not received', count: 1, value: 2000 }], vendor: [{ name: 'Vendor A', count: 1, value: 1000 }], executive: [{ name: 'Executive', count: 2, value: 3000 }], ageband: [] }, fields: [{ field: 'vendor', label: 'Vendor' }, { field: 'value', label: 'PO value', numeric: true }], options: { vendor: ['Vendor A', 'Vendor B'] }, institution: { institutionname: 'Campus', address: 'Campus Road' }, generatedAt: '2026-12-14T06:30:00Z' };
const detail = { row: { ...rows[0], isOpen: true, warnings: [], postatus: 'Approved', approvalstatus: 'Approved' }, header: { deliveryaddress: 'Store building' }, items: [{ _id: 'item', itemname: 'Laptop', quantity: 10, pendingquantity: 5 }], institution: report.institution, approvals: [{ _id: 'approval', approver: 'Principal', decision: 'Approved' }], grns: [{ _id: 'grn', grnNo: 'GRN_1' }] };
const gridMock = ({ rows, columns }) => <div>{rows.map(row => <div key={row._id}>{columns[0]?.renderCell ? columns[0].renderCell({ row }) : row.itemname || row.approver || row.grnNo}</div>)}</div>;
beforeEach(() => { jest.clearAllMocks(); MenuPageShell.mockImplementation(({ children }) => <div>{children}</div>); DataGrid.mockImplementation(gridMock); ep1.mockImplementation(config => Promise.resolve({ data: config.url.endsWith('/search') ? report : detail })); });
test('every summary card opens the appropriate drilldown action', () => {
  const select = jest.fn(); render(<OpenPoSummary summary={report.summary} onSelect={select} />);
  fireEvent.click(screen.getByRole('button', { name: 'Open POs: 2' })); expect(select).toHaveBeenLastCalledWith({ metric: 'count', title: 'Open POs' });
  fireEvent.click(screen.getByRole('button', { name: 'Delivery overdue: 1' })); expect(select).toHaveBeenLastCalledWith({ metric: 'overdue', title: 'Delivery overdue' });
  fireEvent.click(screen.getByRole('button', { name: /^Open PO value:/ })); expect(select).toHaveBeenLastCalledWith({ metric: 'value', title: 'Open PO value' });
});
test('card drilldown lists matching POs and selecting one opens its read-only item, approval and GRN details', async () => {
  render(<Page />); fireEvent.click(await screen.findByRole('button', { name: 'Delivery overdue: 1' }));
  const drill = screen.getByRole('dialog'); expect(within(drill).getByRole('button', { name: 'PO_1' })).toBeInTheDocument(); expect(within(drill).queryByRole('button', { name: 'PO_2' })).not.toBeInTheDocument();
  fireEvent.click(within(drill).getByRole('button', { name: 'PO_1' }));
  await screen.findByText('Laptop'); expect(ep1).toHaveBeenCalledWith(expect.objectContaining({ url: '/api/v2/purchase2/open-po-report/a' }));
  fireEvent.click(screen.getByRole('tab', { name: 'Approvals' })); expect(await screen.findByText('Principal')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('tab', { name: 'GRNs' })); expect(await screen.findByText('GRN_1')).toBeInTheDocument();
});
test('filter typing stays local; Load consumes latest filter/date drafts and updates the request', async () => {
  const calls = { menu: 0, grid: 0 }, Menu = memo(() => { calls.menu++; return <div>Menu</div>; }), Grid = memo(() => { calls.grid++; return <div>Populated report grid</div>; }), load = jest.fn();
  render(<><Menu /><Grid /><ReportFilterEditor fields={report.fields} options={report.options} onLoad={load} /></>); fireEvent.click(screen.getByText('Add filter'));
  const before = { ...calls };
  fireEvent.change(screen.getByLabelText('Filter value'), { target: { value: 'Vendor A' } }); fireEvent.change(screen.getByLabelText('From date'), { target: { value: '2026-12-01' } });
  expect(calls).toEqual(before); expect(ep1).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('Load report')); expect(load).toHaveBeenLastCalledWith({ filters: [{ field: 'vendor', operator: 'contains', value: 'Vendor A', values: [] }], from: '2026-12-01', to: '', dateField: 'podate' });
});
test('chart breakdown labels open the same filtered PO list', async () => {
  render(<Page />); await screen.findByRole('button', { name: 'Open POs: 2' }); fireEvent.click(screen.getByRole('button', { name: 'Open PO value by vendor: Vendor A, 1 POs' }));
  const dialog = screen.getByRole('dialog'); expect(within(dialog).getByRole('button', { name: 'PO_1' })).toBeInTheDocument(); expect(within(dialog).queryByRole('button', { name: 'PO_2' })).not.toBeInTheDocument();
});
test('cancelling an obsolete detail request does not display an error when the current request succeeds', async () => {
  ep1.mockImplementation(config => config.url.endsWith('/search') ? Promise.resolve({ data: report }) : new Promise((resolve, reject) => {
    config.signal.addEventListener('abort', () => reject(Error('canceled')));
    setTimeout(() => resolve({ data: detail }), 0);
  }));
  render(<React.StrictMode><Page /></React.StrictMode>);
  fireEvent.click(await screen.findByRole('button', { name: 'Open POs: 2' }));
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'PO_1' }));
  await screen.findByText('Laptop'); expect(screen.queryByText('canceled')).not.toBeInTheDocument();
});
test('print includes institution, summary, per-PO values, IST timestamp and escaped content', () => {
  const html = openPoReportHtml({ ...report, institution: { institutionname: '<script>Campus</script>', address: 'Campus Road' } }, { filters: [], from: '', to: '' });
  expect(html).toContain('&lt;script&gt;Campus&lt;/script&gt;'); expect(html).not.toContain('<script>'); expect(html).toContain('PO_1'); expect(html).toContain('PO_2'); expect(html).toContain('12:00 PM'); expect(html).toContain('not a payment balance'); expect(html).toContain('Campus Road');
});
