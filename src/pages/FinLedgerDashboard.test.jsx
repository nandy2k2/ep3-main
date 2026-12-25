import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import FinLedgerDashboard from './FinLedgerDashboard';
import ep1 from '../api/ep1';
import MenuPageShell from './MenuPageShell';

jest.mock('../api/ep1', () => jest.fn());
jest.mock('./MenuPageShell', () => jest.fn(({ children }) => <div>{children}</div>));
jest.mock('./global1', () => ({ colid: 42, token: 'tok', user: 'a@test', name: 'Asha' }));
jest.mock('@mui/x-data-grid', () => ({ GridToolbar: () => null, DataGrid: ({ rows }) => <div>Grid {rows.length}</div> }));
jest.mock('recharts', () => { const Stub = ({ children }) => <div>{children}</div>; return { Area: Stub, AreaChart: Stub, Bar: Stub, BarChart: Stub, CartesianGrid: Stub, Cell: Stub, Legend: Stub, Pie: Stub, PieChart: Stub, ResponsiveContainer: Stub, Tooltip: Stub, XAxis: Stub, YAxis: Stub }; });

const options = { accounts: [], parties: [], costcentres: [], budgets: [], department: [], project: [], campus: [], program: [], financialyears: ['2026-27', '2025-26'] };
const pages = [{ view: 'dashboard', title: 'Dashboard', dashboard: true }, { view: 'vouchers', title: 'Voucher entry', setup: true }, { view: 'balance-sheet', title: 'Balance Sheet', setup: false }, { view: 'trial-balance', title: 'Trial Balance', setup: false }];
const summary = {
  period: { financialyear: '2026-27', from: '2026-04-01', to: '2027-03-31' },
  hero: [{ label: 'Surplus', value: 120000, currency: true }],
  tiles: [{ label: 'Vouchers this year', value: 2, icon: 'receipt', color: '#2563eb' }, { label: 'Cash and bank', value: 220000, currency: true, icon: 'bank', color: '#059669' }],
  trend: { title: 'Income and expenditure by month', series: [['income', 'Income', '#059669']], rows: [{ month: '2026-05', income: 200000 }] },
  alerts: ['Trial balance is out by 10: opening balances in the chart of accounts do not agree.'],
  areas: [
    { key: 'entries', title: 'Masters and vouchers', subtitle: 'Chart of accounts, parties and voucher entry', icon: 'edit', color: '#2563eb', add: 'vouchers', addLabel: 'New voucher', pages: ['vouchers'], stats: [{ label: 'vouchers', value: 2 }], preview: [{ label: 'PAY/1 · Payment', value: 80000, currency: true }] },
    { key: 'statements', title: 'Financial statements', subtitle: 'Balance sheet and more', icon: 'statements', color: '#7c3aed', pages: ['balance-sheet', 'trial-balance'], stats: [{ label: 'surplus', value: 120000, currency: true }], preview: [] }
  ]
};
let calls;
const Where = () => <div data-testid="where">{useLocation().search}</div>;
function setup(entry = '/fa-statements/dashboard') {
  calls = [];
  ep1.mockImplementation(config => {
    calls.push(config);
    const [, , , , , view, path] = config.url.split('/');
    if (path === 'summary') return Promise.resolve({ data: { ...summary, period: { ...summary.period, financialyear: config.data.financialyear } } });
    if (path === 'meta' && view === 'dashboard') return Promise.resolve({ data: { title: 'Dashboard', moduleTitle: 'Financial Accounting & Statements', dashboard: true, options, pages } });
    if (path === 'meta' && view === 'vouchers') return Promise.resolve({ data: { title: 'Voucher entry', moduleTitle: 'FA', kind: 'voucher', report: false, fields: [{ key: 'narration', label: 'Narration', type: 'text' }], lineFields: [{ key: 'account', label: 'Account' }], options, pages } });
    if (path === 'meta') return Promise.resolve({ data: { title: 'Balance Sheet', moduleTitle: 'FA', report: true, filters: [], options, pages } });
    if (path === 'list') return Promise.resolve({ data: { rows: [] } });
    return Promise.resolve({ data: {} });
  });
  return render(<MemoryRouter initialEntries={[entry]}><Routes><Route path="/fa-statements/dashboard" element={<><FinLedgerDashboard module="fa" /><Where /></>} /></Routes></MemoryRouter>);
}
beforeEach(() => { MenuPageShell.mockImplementation(({ children }) => <div>{children}</div>); });

test('dashboard shows the welcome hero, summary tiles, alerts and area cards for the latest year', async () => {
  setup();
  expect(await screen.findByText('Masters and vouchers')).toBeTruthy();
  expect(screen.getByText('Welcome, Asha')).toBeTruthy();
  expect(screen.getByText('Vouchers this year')).toBeTruthy();
  expect(screen.getByText(/Trial balance is out by 10/)).toBeTruthy();
  expect(screen.getByText('PAY/1 · Payment')).toBeTruthy();
  const request = calls.find(c => c.url.endsWith('/summary'));
  expect(request.url).toBe('/api/v2/fin-ledger/fa/dashboard/summary');
  expect(request.data).toEqual({ financialyear: '2026-27' });
  expect(request.data.colid).toBeUndefined();
});

test('clicking a card drills into its screens, and a screen opens inside the dashboard with a breadcrumb back', async () => {
  setup();
  fireEvent.click(await screen.findByRole('button', { name: 'Open Financial statements' }));
  expect(screen.getByTestId('where').textContent).toBe('?area=statements');
  fireEvent.click(await screen.findByRole('button', { name: 'Open Trial Balance' }));
  expect(screen.getByTestId('where').textContent).toBe('?area=statements&page=trial-balance');
  await waitFor(() => expect(calls.some(c => c.url === '/api/v2/fin-ledger/fa/trial-balance/meta')).toBe(true));
  fireEvent.click(screen.getByRole('button', { name: 'Financial statements' }));
  expect(screen.getByTestId('where').textContent).toBe('?area=statements');
  fireEvent.click(screen.getByRole('button', { name: 'Financial Accounting & Statements dashboard' }));
  expect(await screen.findByRole('button', { name: 'Open Masters and vouchers' })).toBeTruthy();
});

test('a card Add button opens the entry popup straight away', async () => {
  setup();
  fireEvent.click(await screen.findByRole('button', { name: 'New voucher' }));
  expect(screen.getByTestId('where').textContent).toBe('?area=entries&page=vouchers&add=1');
  expect(await screen.findByRole('dialog')).toBeTruthy();
  expect(screen.getByText('New voucher entry')).toBeTruthy();
});
