import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import Funnel from './Crm2LeadFunnel';
jest.mock('recharts', () => ({
  ResponsiveContainer: ({ children }) => <div>{children}</div>, FunnelChart: ({ children }) => <div>{children}</div>,
  Funnel: ({ data, onClick }) => <div>{data.map(row => <button key={row.key} onClick={() => onClick({ payload: row })}>Funnel chart {row.label}</button>)}</div>,
  Cell: () => null, Tooltip: () => null, LabelList: () => null
}));
const data = { stages: [
  { key: 'leads', label: 'Total leads', value: 100 }, { key: 'started', label: 'Applications started', value: 80 },
  { key: 'submitted', label: 'Applications Submitted', value: 60 }, { key: 'paid', label: 'Applications paid', value: 40 }, { key: 'enrolled', label: 'Enrolled', value: 20 }
] };
test('renders the ordered five-stage funnel with actual counts and conversion percentages', () => {
  render(<Funnel data={data} onSelect={jest.fn()}/>);
  const buttons = screen.getAllByRole('button', { name: /^View funnel/ });
  expect(buttons).toHaveLength(5); expect(buttons[0]).toHaveTextContent('100'); expect(buttons[4]).toHaveTextContent('20');
  expect(screen.getByText('80% of leads')).toBeTruthy(); expect(screen.getByText('20% of leads')).toBeTruthy();
});
test.each(['View funnel applications paid', 'Funnel chart Applications paid'])('funnel action %s opens paid lead details', label => {
  const onSelect = jest.fn(); render(<Funnel data={data} onSelect={onSelect}/>);
  fireEvent.click(screen.getByRole('button', { name: label })); expect(onSelect).toHaveBeenCalledWith('paid');
});
test('empty data does not generate invalid percentages or a misleading funnel', () => {
  render(<Funnel data={{ stages: data.stages.map(row => ({ ...row, value: 0 })) }} onSelect={jest.fn()}/>);
  expect(screen.getByText('No lead data for this academic year.')).toBeTruthy(); expect(screen.queryByText(/NaN/)).not.toBeInTheDocument();
});
