import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ep1 from '../api/ep1';
import templates from './onboardingTemplates.json';
import PayrollDashboard2 from './PayrollDashboard2';
import { slabErrors } from './PayrollProfessionalTax';
import { ptFor, withPt } from './payrollKit';

let mockShell = 0;
jest.mock('./MenuPageShell', () => ({ __esModule: true, default: ({ children }) => { mockShell++; return <div>{children}</div>; } }));
jest.mock('../api/ep1', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
jest.setTimeout(60000);
const slabs = [{ from: 25000, amount: 200, special: 300, who: 'All' }], on = { pt: true, ptmode: 'Slab', ptstate: 'Karnataka', ptnumber: '', ptmonth: '02', ptday: 20, ptslabs: slabs }, off = { pt: false, ptmode: 'Slab', ptstate: '', ptnumber: '', ptmonth: '', ptday: 15, ptslabs: [] };
const parts = [{ item: 'Basic', type: 'Earning', group: 'Basic pay', amount: 40000, percent: 0 }, { item: 'Professional tax', type: 'Deduction', group: 'Statutory deductions', amount: 150, percent: 0 }];
const row = { empid: 'a@x.in', employee: 'Asha Rao', department: 'Physics', structure: 'Lecturer', fixed: parts, variable: [], unpaiddays: 0, days: 31, lines: [parts[0], { ...parts[1], amount: 200, kind: 'Statutory' }], gross: 40000, deductions: 200, statutorydeductions: 200, net: 39800, ctc: 40000, status: 'Draft', paid: 0, problem: '' };
let pt = on; const API = () => ({ '/tax/pt': { pt, yearmax: 2500, states: [{ name: 'Karnataka', month: '02', day: 20, slabs }] }, '/structures': { rows: [{ _id: 's1', name: 'Lecturer', designation: 'Lecturer', components: parts, gross: 40000, deductions: 200, net: 39800, employer: 0, ctc: 40000, employees: 1 }], groups: ['Basic pay'], pt }, '/process': { period: '2026-12', label: 'December 2026', days: 31, rows: [row], items: [{ item: 'Professional tax', type: 'Deduction' }], groups: [], auto: pt.pt ? ['PT'] : [], pt }, '/statutory': { kind: 'PT', ready: true, today: '2026-12-23', institution: {}, challans: [], months: [{ period: '2026-11', label: 'November 2026', employees: 1, due: '2026-12-20', topay: 200, deposited: 0 }], rows: [{ _id: 'e1', empid: 'a@x.in', employee: 'Asha Rao', period: '2026-11', wages: 40000, share: 200, employer: 0, total: 200, duedate: '2026-12-20', state: 'To deposit', detail: { state: 'Karnataka' } }] } });
beforeEach(() => { pt = on; mockShell = 0; window.scrollTo = jest.fn(); ep1.post.mockReset(); ep1.post.mockResolvedValue({ data: { message: 'Saved' } }); ep1.get.mockReset(); ep1.get.mockImplementation(async url => { const d = API()[url.replace('/api/v2/payroll-dashboard-2', '')]; if (!d) throw Error(url); return { data: d }; }); });
const open = v => render(<MemoryRouter initialEntries={[`/payroll-dashboard-2?month=2026-12&view=${v}`]}><PayrollDashboard2 /></MemoryRouter>), dialog = () => within(screen.getByRole('dialog')), sent = p => ep1.post.mock.calls.filter(c => c[0].endsWith(p)).map(c => c[1]);
/* eslint-disable testing-library/prefer-screen-queries */

test('the slab matches the server and wrong slabs are refused', () => {
  expect([ptFor(24999, on), ptFor(24999.5, on), ptFor(30000, on, { period: '2027-02' }), ptFor(30000, on, { exempt: true })]).toEqual([0, 200, 300, 0]); expect(withPt(parts, on).map(c => c.amount)).toEqual([40000, 200]); expect(withPt(parts, off)).toBe(parts);
  expect(Object.keys(slabErrors({ ...on, ptstate: '', ptday: '40', ptslabs: [slabs[0], { ...slabs[0], amount: '900', special: '' }] })).sort()).toEqual(['1.amount', '1.from', 'ptday', 'ptstate']);
});
test('choosing a state fills in the slabs, typing does not draw the page again, and it is saved', async () => {
  pt = off; open('structures'); fireEvent.click(await screen.findByRole('button', { name: 'Professional tax settings' })); const state = await screen.findByRole('combobox', { name: /State/ }); const shell = mockShell;
  fireEvent.click(screen.getByRole('button', { name: 'Save professional tax' })); expect(await screen.findByText('Choose or type the state')).toBeTruthy(); expect(sent('/tax/pt')).toHaveLength(0);
  fireEvent.change(state, { target: { value: 'Kar' } }); fireEvent.click(await screen.findByRole('option', { name: 'Karnataka' })); const from = await screen.findByLabelText('Earnings from, slab 1'); for (const n of ['2', '26', '26000']) fireEvent.change(from, { target: { value: n } }); expect(mockShell).toBe(shell);
  expect(screen.getByTestId('try').textContent).toMatch(/200.*300 in February/); fireEvent.click(screen.getByRole('button', { name: 'Save professional tax' })); await waitFor(() => expect(sent('/tax/pt')[0]).toMatchObject({ pt: true, ptstate: 'Karnataka', ptmonth: '02', ptday: 20, ptslabs: [{ from: '26000', amount: 200, special: 300, who: 'All' }] }));
});
test('a structure shows professional tax as an automatic deduction', async () => {
  open('structures'); expect(await screen.findByText(/by slab/)).toBeTruthy(); fireEvent.click(screen.getByRole('button', { name: /^Edit/ })); const box = await screen.findByTestId('auto-pt'); expect(box.textContent).toMatch(/Karnataka slab.*not used/); expect(box.textContent).toMatch(/200/);
});
test('processing shows the column, and offers the setup when it is off', async () => {
  const { unmount } = open('process'); expect(await screen.findByText('Asha Rao')).toBeTruthy(); expect(screen.getAllByText('Professional tax').length).toBeGreaterThan(0); expect(screen.queryByText(/not worked out by itself/)).toBeNull(); unmount();
  pt = off; open('process'); fireEvent.click(await screen.findByRole('button', { name: 'Set up' })); await waitFor(() => expect(dialog().getByText('Deduct professional tax')).toBeTruthy());
});
test('it has its own ledger and is in the upload templates', async () => {
  open('statutory'); const tab = (await screen.findAllByText('Professional tax'))[0]; fireEvent.click(tab); await waitFor(() => expect(ep1.get.mock.calls.some(c => c[0].endsWith('/statutory') && c[1].params.kind === 'PT')).toBe(true)); expect((await screen.findAllByText('November 2026')).length).toBeGreaterThan(0);
  expect(templates.paytaxpeople.headers['Professional tax']).toBe('pt'); expect(templates.paydeductions.samples.some(s => s.Item === 'Professional tax')).toBe(true);
});
