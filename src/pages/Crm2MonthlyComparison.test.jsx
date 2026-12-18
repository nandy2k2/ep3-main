import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import Comparison from './Crm2MonthlyComparison';
import ep1 from '../api/ep1';
import { DataGrid } from '@mui/x-data-grid';
import { BarChart, LineChart } from 'recharts';
jest.mock('../api/ep1', () => ({ get: jest.fn() }));
jest.mock('./global1', () => ({ colid: 42, token: 'test-token', user: 'admin@example.com' }));
jest.mock('@mui/x-data-grid', () => ({ GridToolbar: () => null, DataGrid: jest.fn(() => null) }));
jest.mock('recharts', () => {
  const React = require('react'), Empty = () => null, Container = ({ children }) => <div>{children}</div>;
  return { ResponsiveContainer: Container, BarChart: jest.fn(Container), LineChart: jest.fn(Container), Bar: ({ name, onClick }) => <button onClick={() => onClick({ payload: { id: '2026-04', month: '2026-04', label: 'Apr 2026' } })}>Monthly {name} bar</button>, Line: Empty, XAxis: Empty, YAxis: Empty, CartesianGrid: Empty, Tooltip: Empty, Legend: Empty };
});
const data = { academicyear: '2026-27', from: '2026-04-01', to: '2026-06-30', rows: [{ id: '2026-04', label: 'Apr 2026', leads: 20, applications: 12 }, { id: '2026-05', label: 'May 2026', leads: 0, applications: 0 }], summary: { leads: 20, applications: 12, averageLeads: 10, averageApplications: 6 } };
const mockGrid = ({ rows, columns }) => <div>{rows.map(row => <div key={row._id || row.id}>{columns.find(column => column.field === 'name')?.renderCell({ row })}</div>)}</div>;
beforeEach(() => {
  jest.clearAllMocks();
  DataGrid.mockImplementation(mockGrid); BarChart.mockImplementation(({ children }) => <div>{children}</div>); LineChart.mockImplementation(({ children }) => <div>{children}</div>);
  ep1.get.mockResolvedValue({ data });
});
test('only loads on request with the latest dates and loaded academic year', async () => {
  render(<Comparison year="2026-27"/>); expect(ep1.get).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText(/Comparison from date/), { target: { value: '2026-04-01' } });
  fireEvent.change(screen.getByLabelText(/Comparison to date/), { target: { value: '2026-06-30' } });
  fireEvent.click(screen.getByRole('button', { name: 'Load comparison' }));
  await waitFor(() => expect(ep1.get).toHaveBeenCalledWith('/api/v2/crm2-admin/monthly-comparison', expect.objectContaining({ params: { colid: 42, token: 'test-token', user: 'admin@example.com', academicyear: '2026-27', from: '2026-04-01', to: '2026-06-30' } })));
  await screen.findByText('Total applications'); expect(DataGrid.mock.calls.at(-1)[0].rows).toHaveLength(2);
});
test('editing dates leaves populated charts and grids untouched and sends no requests until Load', async () => {
  render(<Comparison year="2026-27"/>); fireEvent.click(screen.getByRole('button', { name: 'Load comparison' })); await screen.findByText('Total applications');
  const grids = DataGrid.mock.calls.length, bars = BarChart.mock.calls.length, lines = LineChart.mock.calls.length, requests = ep1.get.mock.calls.length;
  fireEvent.change(screen.getByLabelText(/Comparison from date/), { target: { value: '2025-01-01' } });
  fireEvent.change(screen.getByLabelText(/Comparison to date/), { target: { value: '2025-12-31' } });
  expect(DataGrid).toHaveBeenCalledTimes(grids); expect(BarChart).toHaveBeenCalledTimes(bars); expect(LineChart).toHaveBeenCalledTimes(lines); expect(ep1.get).toHaveBeenCalledTimes(requests);
});
test('reversed ranges show an error toast without querying', async () => {
  render(<Comparison year="2026-27"/>);
  fireEvent.change(screen.getByLabelText(/Comparison from date/), { target: { value: '2026-05-01' } });
  fireEvent.change(screen.getByLabelText(/Comparison to date/), { target: { value: '2026-04-01' } });
  fireEvent.click(screen.getByRole('button', { name: 'Load comparison' }));
  expect(await screen.findByText(/From date must not be after/)).toBeTruthy(); expect(ep1.get).not.toHaveBeenCalled();
});
test.each(['leads', 'applications'])('%s bar loads only its month using the saved range and opens the linked lead editor', async kind => {
  const onOpenLead = jest.fn(), lead = { _id: 'lead-a', name: 'Ann', email: 'ann@example.com' };
  ep1.get.mockImplementation((url, config) => Promise.resolve({ data: url.endsWith('/details') ? { rows: config.params.kind === 'leads' ? [lead] : [{ _id: 'app-a', name: 'Ann application', crmleadid: 'lead-a', linkedlead: lead }] } : data }));
  render(<Comparison year="2026-27" onOpenLead={onOpenLead}/>);
  fireEvent.click(screen.getByRole('button', { name: 'Load comparison' })); await screen.findByText('Total applications');
  fireEvent.change(screen.getByLabelText(/Comparison from date/), { target: { value: '2025-01-01' } });
  fireEvent.click(screen.getByRole('button', { name: kind === 'leads' ? 'Monthly Leads bar' : 'Monthly Applications bar' }));
  const button = await screen.findByRole('button', { name: kind === 'leads' ? 'Ann' : 'Ann application' });
  expect(ep1.get).toHaveBeenCalledWith('/api/v2/crm2-admin/monthly-comparison/details', expect.objectContaining({ params: expect.objectContaining({ kind, month: '2026-04', from: '2026-04-01', to: '2026-06-30', academicyear: '2026-27', colid: 42 }) }));
  fireEvent.click(button); expect(onOpenLead).toHaveBeenCalledWith(lead);
});
test('unlinked applications remain readable without opening an unrelated lead', async () => {
  ep1.get.mockImplementation(url => Promise.resolve({ data: url.endsWith('/details') ? { rows: [{ _id: 'app', name: 'Unlinked applicant' }] } : data }));
  render(<Comparison year="2026-27" onOpenLead={jest.fn()}/>);
  fireEvent.click(screen.getByRole('button', { name: 'Load comparison' })); await screen.findByText('Total applications');
  fireEvent.click(screen.getByRole('button', { name: 'Monthly Applications bar' }));
  await screen.findByText('Unlinked applicant'); expect(screen.queryByRole('button', { name: 'Unlinked applicant' })).not.toBeInTheDocument();
});
test.each(['leads', 'applications'])('total %s card opens the entire loaded date range without a month restriction', async kind => {
  ep1.get.mockImplementation(url => Promise.resolve({ data: url.endsWith('/details') ? { rows: [] } : data }));
  render(<Comparison year="2026-27"/>);
  fireEvent.click(screen.getByRole('button', { name: 'Load comparison' })); await screen.findByText('Total applications');
  fireEvent.click(screen.getByRole('button', { name: `View comparison total ${kind}` }));
  await waitFor(() => expect(ep1.get).toHaveBeenCalledWith('/api/v2/crm2-admin/monthly-comparison/details', expect.objectContaining({ params: expect.objectContaining({ kind, month: undefined, from: '2026-04-01', to: '2026-06-30' }) })));
});
