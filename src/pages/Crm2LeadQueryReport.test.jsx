import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import Report from './Crm2LeadQueryReport';
import ep1 from '../api/ep1';
const mockChart = jest.fn();
jest.mock('../api/ep1', () => ({ get: jest.fn() }));
jest.mock('./global1', () => ({ token: 'token' }));
jest.mock('./MenuPageShell', () => ({ children }) => <div>{children}</div>);
jest.mock('./Crm2LeadQueries', () => ({ initialQueryId }) => <div>Conversation {initialQueryId}</div>);
jest.mock('@mui/x-data-grid', () => ({ GridToolbar: () => null, DataGrid: ({ rows, columns }) => <div>{rows.map(row => <div key={row._id}>{columns[0].renderCell({ row })}</div>)}</div> }));
jest.mock('recharts', () => {
  const React = require('react'), C = React.createContext([]), Empty = () => null;
  return { ResponsiveContainer: ({ children }) => <div>{children}</div>, BarChart: ({ data, children }) => { mockChart(); return <C.Provider value={data}>{children}</C.Provider>; }, Bar: ({ onClick }) => React.useContext(C).map(row => <button key={row.name} onClick={() => onClick({ payload: row })}>Chart {row.name}: {row.count}</button>), XAxis: Empty, YAxis: Empty, Tooltip: Empty, Cell: Empty };
});
const rows = [{ _id: 'q1', subject: 'First query', status: 'Open', counselloremail: 'sam@example.com', counsellorname: 'Sam', unreadStaff: true }, { _id: 'q2', subject: 'Second query', status: 'Closed', counselloremail: 'sam@example.com', counsellorname: 'Sam', unreadStaff: false }];
beforeEach(() => { jest.clearAllMocks(); ep1.get.mockImplementation(async url => ({ data: { data: url.endsWith('/report-options') ? [{ name: 'Sam', email: 'sam@example.com' }] : rows } })); });
test('report loads explicit filters, counts drill into query lists and subjects open conversations', async () => {
  render(<Report/>);
  fireEvent.change(screen.getByLabelText('From date'), { target: { value: '2026-11-01' } });
  fireEvent.change(screen.getByLabelText('To date'), { target: { value: '2026-11-30' } });
  fireEvent.click(screen.getByRole('button', { name: 'Load report' }));
  fireEvent.click(await screen.findByRole('button', { name: /Total queries/ }));
  fireEvent.click(screen.getByRole('button', { name: 'First query' }));
  expect(screen.getByText('Conversation q1')).toBeInTheDocument();
  expect(ep1.get).toHaveBeenCalledWith('/api/v2/crm2-lead-queries/report', expect.objectContaining({ params: { from: '2026-11-01', to: '2026-11-30', counsellor: '', status: '' } }));
});
test('chart counts open the matching queries and typing dates does not rerender loaded charts or fetch', async () => {
  render(<Report/>); fireEvent.click(screen.getByRole('button', { name: 'Load report' }));
  await screen.findByRole('button', { name: 'Chart Open: 1' });
  const renders = mockChart.mock.calls.length, requests = ep1.get.mock.calls.length;
  fireEvent.change(screen.getByLabelText('From date'), { target: { value: '2026-10-01' } });
  expect(mockChart).toHaveBeenCalledTimes(renders); expect(ep1.get).toHaveBeenCalledTimes(requests);
  fireEvent.click(screen.getByRole('button', { name: 'Chart Open: 1' }));
  expect(screen.getByRole('button', { name: 'First query' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Second query' })).not.toBeInTheDocument();
});
