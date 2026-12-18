import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import Breakdown, { applicationMeasures } from './Crm2ApplicationBreakdown';
import ep1 from '../api/ep1';
import { DataGrid } from '@mui/x-data-grid';
test.each(applicationMeasures.map(item => [item.key, item.label]))('utmsource %s card opens matching popup with lead editor link', async (metric, label) => {
  const onOpenLead = jest.fn(); render(<Breakdown dimension="utmsource" year="2026-27" onOpenLead={onOpenLead}/>); await load('utmsource');
  fireEvent.click(screen.getByRole('button', { name: `View utmsource ${label.toLowerCase()}` }));
  fireEvent.click(await screen.findByRole('button', { name: 'Applicant Ann' })); expect(onOpenLead).toHaveBeenCalledWith(lead);
  expect(ep1.get).toHaveBeenCalledWith('/api/v2/crm2-admin/application-breakdown/details', expect.objectContaining({ params: expect.objectContaining({ dimension: 'utmsource', metric, from: '2026-04-01', to: '2026-06-30' }) }));
});
test.each(['Applications paid bar Website', 'Website: Applications paid'])('utmsource action %s opens scoped details', async label => {
  render(<Breakdown dimension="utmsource" year="2026-27" onOpenLead={jest.fn()}/>); await load('utmsource');
  fireEvent.click(screen.getByRole('button', { name: label })); await screen.findByRole('button', { name: 'Applicant Ann' });
  expect(ep1.get).toHaveBeenCalledWith('/api/v2/crm2-admin/application-breakdown/details', expect.objectContaining({ params: expect.objectContaining({ dimension: 'utmsource', group: 'utmsource:website', metric: 'paid' }) }));
});
jest.mock('../api/ep1', () => ({ get: jest.fn() }));
jest.mock('./global1', () => ({ colid: 42, token: 'token', user: 'admin@example.com' }));
jest.mock('@mui/x-data-grid', () => ({ GridToolbar: () => null, DataGrid: jest.fn() }));
jest.mock('recharts', () => {
  const React = require('react'), Context = React.createContext([]), Empty = () => null;
  return {
    ResponsiveContainer: ({ children }) => <div>{children}</div>, BarChart: ({ data, children }) => <Context.Provider value={data}>{children}</Context.Provider>,
    Bar: ({ name, onClick }) => React.useContext(Context).map(row => <button key={row.id} onClick={() => onClick({ payload: row })}>{name} bar {row.label}</button>),
    PieChart: ({ children }) => <div>{children}</div>, Pie: ({ data, onClick }) => <div>{data.map(row => <button key={row.id} onClick={() => onClick({ payload: row })}>Form segment {row.label}</button>)}</div>,
    Cell: Empty, XAxis: Empty, YAxis: Empty, CartesianGrid: Empty, Tooltip: Empty, Legend: Empty
  };
});
test.each(applicationMeasures.map(item => [item.key, item.label]))('publisher %s summary opens matching details and clicking a lead opens edit', async (metric, label) => {
  const onOpenLead = jest.fn(); render(<Breakdown dimension="publisher" year="2026-27" onOpenLead={onOpenLead}/>); await load('publisher');
  fireEvent.click(screen.getByRole('button', { name: `View publisher ${label.toLowerCase()}` }));
  fireEvent.click(await screen.findByRole('button', { name: 'Applicant Ann' })); expect(onOpenLead).toHaveBeenCalledWith(lead);
  expect(ep1.get).toHaveBeenCalledWith('/api/v2/crm2-admin/application-breakdown/details', expect.objectContaining({ params: expect.objectContaining({ dimension: 'publisher', metric, from: '2026-04-01', to: '2026-06-30' }) }));
});
test.each(['Applications paid bar Asha (asha@example.com)', 'Asha (asha@example.com): Applications paid'])('publisher action %s opens the selected publisher group', async label => {
  render(<Breakdown dimension="publisher" year="2026-27" onOpenLead={jest.fn()}/>); await load('publisher');
  fireEvent.click(screen.getByRole('button', { name: label })); await screen.findByRole('button', { name: 'Applicant Ann' });
  expect(ep1.get).toHaveBeenCalledWith('/api/v2/crm2-admin/application-breakdown/details', expect.objectContaining({ params: expect.objectContaining({ dimension: 'publisher', group: 'publisher:asha@example.com', metric: 'paid' }) }));
});
const grid = ({ rows, columns }) => <div>{rows.map(row => <div key={row._id || row.id}>{columns.filter(column => column.renderCell).map(column => <span key={column.field}>{column.renderCell({ row })}</span>)}</div>)}</div>;
const counts = { total: 2, submitted: 1, paid: 1, initiatedUnpaid: 0, notInitiatedUnpaid: 1 };
const lead = { _id: 'lead1', name: 'Ann', email: 'ann@example.com' };
test.each(applicationMeasures.map(item => [item.key, item.label]))('source %s card opens matching popup with lead editor link', async (metric, label) => {
  const onOpenLead = jest.fn(); render(<Breakdown dimension="source" year="2026-27" onOpenLead={onOpenLead}/>); await load('source');
  fireEvent.click(screen.getByRole('button', { name: `View source ${label.toLowerCase()}` }));
  fireEvent.click(await screen.findByRole('button', { name: 'Applicant Ann' })); expect(onOpenLead).toHaveBeenCalledWith(lead);
  expect(ep1.get).toHaveBeenCalledWith('/api/v2/crm2-admin/application-breakdown/details', expect.objectContaining({ params: expect.objectContaining({ dimension: 'source', metric, from: '2026-04-01', to: '2026-06-30' }) }));
});
test.each(['Applications paid bar Website', 'Website: Applications paid'])('source action %s opens scoped details', async label => {
  render(<Breakdown dimension="source" year="2026-27" onOpenLead={jest.fn()}/>); await load('source');
  fireEvent.click(screen.getByRole('button', { name: label })); await screen.findByRole('button', { name: 'Applicant Ann' });
  expect(ep1.get).toHaveBeenCalledWith('/api/v2/crm2-admin/application-breakdown/details', expect.objectContaining({ params: expect.objectContaining({ dimension: 'source', group: 'source:website', metric: 'paid' }) }));
});
beforeEach(() => {
  jest.clearAllMocks(); DataGrid.mockImplementation(grid);
  ep1.get.mockImplementation((url, config) => Promise.resolve({ data: url.endsWith('/details') ? { rows: [{ _id: 'app1', name: 'Applicant Ann', linkedlead: lead }] } : {
    dimension: config.params.dimension, academicyear: '2026-27', from: '2026-04-01', to: '2026-06-30', summary: counts,
    rows: [{ id: config.params.dimension === 'utmsource' ? 'utmsource:website' : config.params.dimension === 'source' ? 'source:website' : config.params.dimension === 'publisher' ? 'publisher:asha@example.com' : config.params.dimension === 'agent' ? 'agent:asha@example.com' : config.params.dimension === 'counsellor' ? 'counsellor:asha@example.com' : config.params.dimension === 'form' ? 'form:f1' : 'code:012', label: ['source', 'utmsource'].includes(config.params.dimension) ? 'Website' : ['agent', 'counsellor', 'publisher'].includes(config.params.dimension) ? 'Asha (asha@example.com)' : config.params.dimension === 'form' ? 'Form One' : 'BCA (012)', ...counts }, { id: 'empty', label: 'Empty master', total: 0, submitted: 0, paid: 0, initiatedUnpaid: 0, notInitiatedUnpaid: 0 }]
  } }));
});
async function load(dimension = 'form') {
  fireEvent.click(screen.getByRole('button', { name: `Load ${dimension} report` })); await screen.findByText('Empty master', { selector: 'button' });
}
test.each(['form', 'program', 'counsellor', 'agent', 'publisher', 'source', 'utmsource'])('%s report loads separately on request using institution and academic year', async dimension => {
  render(<Breakdown dimension={dimension} year="2026-27"/>); expect(ep1.get).not.toHaveBeenCalled(); await load(dimension);
  expect(ep1.get).toHaveBeenCalledWith('/api/v2/crm2-admin/application-breakdown', expect.objectContaining({ params: expect.objectContaining({ colid: 42, academicyear: '2026-27', dimension }) }));
});
test.each(applicationMeasures.map(item => [item.key, item.label]))('summary %s opens exactly that metric and the loaded date range', async (metric, label) => {
  render(<Breakdown dimension="form" year="2026-27" onOpenLead={jest.fn()}/>); await load();
  fireEvent.change(screen.getByLabelText(/Form-wise from date/), { target: { value: '2025-01-01' } });
  fireEvent.click(screen.getByRole('button', { name: `View form ${label.toLowerCase()}` }));
  await screen.findByRole('button', { name: 'Applicant Ann' });
  expect(ep1.get).toHaveBeenCalledWith('/api/v2/crm2-admin/application-breakdown/details', expect.objectContaining({ params: expect.objectContaining({ dimension: 'form', metric, from: '2026-04-01', to: '2026-06-30' }) }));
});
test.each(['Applications paid bar Form One', 'Form One: Applications paid'])('group action %s loads the group and opens edit lead from the popup', async label => {
  const onOpenLead = jest.fn(); render(<Breakdown dimension="form" year="2026-27" onOpenLead={onOpenLead}/>); await load();
  fireEvent.click(screen.getByRole('button', { name: label })); fireEvent.click(await screen.findByRole('button', { name: 'Applicant Ann' }));
  expect(onOpenLead).toHaveBeenCalledWith(lead);
  expect(ep1.get).toHaveBeenCalledWith('/api/v2/crm2-admin/application-breakdown/details', expect.objectContaining({ params: expect.objectContaining({ group: 'form:f1', metric: 'paid' }) }));
});
test.each(['program', 'counsellor', 'agent', 'publisher', 'source', 'utmsource'])('typing %s date controls does not rerender the populated result grid or send requests', async dimension => {
  render(<Breakdown dimension={dimension} year="2026-27"/>); await load(dimension);
  const grids = DataGrid.mock.calls.length, requests = ep1.get.mock.calls.length;
  fireEvent.change(screen.getByLabelText(new RegExp(`${dimension === 'utmsource' ? 'UTM source' : dimension === 'source' ? 'Source' : dimension === 'publisher' ? 'Publisher' : dimension === 'agent' ? 'Agent' : dimension === 'counsellor' ? 'Counsellor' : 'Program'}-wise from date`)), { target: { value: '2026-02-01' } });
  fireEvent.change(screen.getByLabelText(new RegExp(`${dimension === 'utmsource' ? 'UTM source' : dimension === 'source' ? 'Source' : dimension === 'publisher' ? 'Publisher' : dimension === 'agent' ? 'Agent' : dimension === 'counsellor' ? 'Counsellor' : 'Program'}-wise to date`)), { target: { value: '2026-08-01' } });
  expect(DataGrid).toHaveBeenCalledTimes(grids); expect(ep1.get).toHaveBeenCalledTimes(requests);
});
test.each(applicationMeasures.map(item => [item.key, item.label]))('counsellor %s summary opens filtered application details with lead edit links', async (metric, label) => {
  const onOpenLead = jest.fn(); render(<Breakdown dimension="counsellor" year="2026-27" onOpenLead={onOpenLead}/>); await load('counsellor');
  fireEvent.click(screen.getByRole('button', { name: `View counsellor ${label.toLowerCase()}` }));
  fireEvent.click(await screen.findByRole('button', { name: 'Applicant Ann' })); expect(onOpenLead).toHaveBeenCalledWith(lead);
  expect(ep1.get).toHaveBeenCalledWith('/api/v2/crm2-admin/application-breakdown/details', expect.objectContaining({ params: expect.objectContaining({ dimension: 'counsellor', metric, from: '2026-04-01', to: '2026-06-30' }) }));
});
test.each(['Applications paid bar Asha (asha@example.com)', 'Asha (asha@example.com): Applications paid'])('counsellor action %s opens that counsellor and metric', async label => {
  render(<Breakdown dimension="counsellor" year="2026-27" onOpenLead={jest.fn()}/>); await load('counsellor');
  fireEvent.click(screen.getByRole('button', { name: label })); await screen.findByRole('button', { name: 'Applicant Ann' });
  expect(ep1.get).toHaveBeenCalledWith('/api/v2/crm2-admin/application-breakdown/details', expect.objectContaining({ params: expect.objectContaining({ dimension: 'counsellor', group: 'counsellor:asha@example.com', metric: 'paid' }) }));
});
test.each(applicationMeasures.map(item => [item.key, item.label]))('agent %s summary opens matching details and clicking a lead opens edit', async (metric, label) => {
  const onOpenLead = jest.fn(); render(<Breakdown dimension="agent" year="2026-27" onOpenLead={onOpenLead}/>); await load('agent');
  fireEvent.click(screen.getByRole('button', { name: `View agent ${label.toLowerCase()}` }));
  fireEvent.click(await screen.findByRole('button', { name: 'Applicant Ann' })); expect(onOpenLead).toHaveBeenCalledWith(lead);
  expect(ep1.get).toHaveBeenCalledWith('/api/v2/crm2-admin/application-breakdown/details', expect.objectContaining({ params: expect.objectContaining({ dimension: 'agent', metric, from: '2026-04-01', to: '2026-06-30' }) }));
});
test.each(['Applications paid bar Asha (asha@example.com)', 'Asha (asha@example.com): Applications paid'])('agent action %s opens the selected agent group', async label => {
  render(<Breakdown dimension="agent" year="2026-27" onOpenLead={jest.fn()}/>); await load('agent');
  fireEvent.click(screen.getByRole('button', { name: label })); await screen.findByRole('button', { name: 'Applicant Ann' });
  expect(ep1.get).toHaveBeenCalledWith('/api/v2/crm2-admin/application-breakdown/details', expect.objectContaining({ params: expect.objectContaining({ dimension: 'agent', group: 'agent:asha@example.com', metric: 'paid' }) }));
});
test('zero-count master rows can still open an empty detail report', async () => {
  render(<Breakdown dimension="form" year="2026-27"/>); await load();
  fireEvent.click(screen.getByRole('button', { name: 'Empty master: Total applications' }));
  await waitFor(() => expect(ep1.get).toHaveBeenCalledWith('/api/v2/crm2-admin/application-breakdown/details', expect.objectContaining({ params: expect.objectContaining({ group: 'empty', metric: 'total' }) })));
});
