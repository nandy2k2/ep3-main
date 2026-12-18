import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import Overview from './Crm2AdminOverview';
jest.mock('@mui/x-data-grid', () => ({ GridToolbar: () => null, DataGrid: ({ rows }) => <div>{rows.map(row => <span key={row._id}>{row.name}</span>)}</div> }));
jest.mock('recharts', () => {
  const React = require('react'), Context = React.createContext([]), Empty = () => null;
  return {
    ResponsiveContainer: ({ children }) => <div>{children}</div>, PieChart: ({ children }) => <div>{children}</div>,
    Pie: ({ data, onClick }) => <div>{data.map(row => <button key={row.name} onClick={() => onClick(row)}>Chart {row.name}</button>)}</div>,
    BarChart: ({ data, children }) => <Context.Provider value={data}>{children}</Context.Provider>,
    Bar: ({ onClick }) => React.useContext(Context).map(row => <button key={row.label} onClick={() => onClick({ payload: row })}>Payment chart {row.label}</button>),
    Cell: Empty, Tooltip: Empty, XAxis: Empty, YAxis: Empty, CartesianGrid: Empty
  };
});
const data = { leads: [{ _id: 'l1' }], leadVerification: { total: 3, verified: 1, unverified: 1, noRecords: 1 }, paidApplications: [
  { _id: 'a1', name: 'UPI Applicant', paymentmode: 'UPI', paidamount: 500 },
  { _id: 'a2', name: 'Cash Applicant', paymentmode: 'Cash', paidamount: 500 }
], applicationPaymentModes: [{ label: 'UPI', total: 1 }, { label: 'Cash', total: 1 }] };
test.each([['total', 'All'], ['verified', 'Verified'], ['unverified', 'Unverified'], ['no records', 'No records']])('opens %s lead details from its count', (label, selected) => {
  const onLeads = jest.fn(); render(<Overview data={data} onLeads={onLeads}/>);
  fireEvent.click(screen.getByRole('button', { name: `View ${label} leads` })); expect(onLeads).toHaveBeenCalledWith(selected);
});
test('verification donut segments are clickable', () => {
  const onLeads = jest.fn(); render(<Overview data={data} onLeads={onLeads}/>);
  fireEvent.click(screen.getByRole('button', { name: 'Chart Verified' })); expect(onLeads).toHaveBeenCalledWith('Verified');
});
test.each(['View UPI paid applications', 'Payment chart UPI'])('payment mode %s opens only matching applicants', label => {
  render(<Overview data={data} onLeads={jest.fn()}/>); fireEvent.click(screen.getByRole('button', { name: label }));
  expect(screen.getByRole('dialog')).toHaveTextContent('UPI Applicant'); expect(screen.getByRole('dialog')).not.toHaveTextContent('Cash Applicant');
});
test('total paid applications opens all paid records', () => {
  render(<Overview data={data} onLeads={jest.fn()}/>); fireEvent.click(screen.getByRole('button', { name: 'View total paid applications' }));
  expect(screen.getByRole('dialog')).toHaveTextContent('UPI Applicant'); expect(screen.getByRole('dialog')).toHaveTextContent('Cash Applicant');
});
const expanded = { ...data, unpaidApplications: [
  { _id: 'u1', name: 'Started BCA', program: 'BCA', programcode: '012', paymentattempt: 'Initiated' },
  { _id: 'u2', name: 'Not started MCA', program: 'MCA', programcode: '013', paymentattempt: 'Not initiated' },
  { _id: 'u3', name: 'Started MCA', program: 'MCA', programcode: '013', paymentattempt: 'Initiated' }
], enrollments: [
  { _id: 'e1', name: 'Enrolled BCA one', program: 'BCA', programcode: '012' },
  { _id: 'e2', name: 'Enrolled BCA two', program: 'BCA', programcode: '012' },
  { _id: 'e3', name: 'Enrolled MCA', program: 'MCA', programcode: '013' }
] };
test.each(['View initiated unpaid applications', 'Chart Initiated'])('unpaid %s drills down programwise and can filter the list by program', label => {
  render(<Overview data={expanded} onLeads={jest.fn()}/>); fireEvent.click(screen.getByRole('button', { name: label }));
  expect(screen.getByRole('dialog')).toHaveTextContent('Started BCA'); expect(screen.getByRole('dialog')).not.toHaveTextContent('Not started MCA');
  fireEvent.click(screen.getByRole('button', { name: 'BCA (012): 1' }));
  expect(screen.getByRole('dialog')).toHaveTextContent('Started BCA'); expect(screen.getByRole('dialog')).not.toHaveTextContent('Started MCA');
});
test('not initiated and total unpaid counts open their matching details', () => {
  render(<Overview data={expanded} onLeads={jest.fn()}/>); fireEvent.click(screen.getByRole('button', { name: 'View not initiated unpaid applications' }));
  expect(screen.getByRole('dialog')).toHaveTextContent('Not started MCA'); expect(screen.getByRole('dialog')).not.toHaveTextContent('Started BCA');
});
test('total enrollments shows program summary and a program click filters the details', () => {
  render(<Overview data={expanded} onLeads={jest.fn()}/>); fireEvent.click(screen.getByRole('button', { name: 'View total enrollments' }));
  expect(screen.getByRole('dialog')).toHaveTextContent('Enrolled BCA one'); expect(screen.getByRole('dialog')).toHaveTextContent('Enrolled MCA');
  fireEvent.click(screen.getByRole('button', { name: 'BCA (012): 2' }));
  expect(screen.getByRole('dialog')).toHaveTextContent('Enrolled BCA two'); expect(screen.getByRole('dialog')).not.toHaveTextContent('Enrolled MCA');
});
