import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ep1 from '../api/ep1';
import { formErrors, GstDataGenerator } from './GstDataGeneratorPage';
jest.mock('../api/ep1', () => jest.fn());
jest.mock('./MenuPageShell', () => ({ children }) => children);
jest.mock('./global1', () => ({ colid: 42, token: 'tok' }));
const info = { run: null, steps: [{ title: 'Step one', pages: 'P1' }, { title: 'Step two', pages: 'P2' }], years: { list: ['2026-27', '2025-26'], suggested: '2026-27' }, vouchers: { '2026-27': 7 }, institutions: ['City'], statecode: '29', states: [{ code: '29', name: 'Karnataka' }], own: { records: 0, journals: 0 }, treatments: ['Leave out', 'Exempt', 'GST 18%', 'Reverse charge 18%'], itc: ['Eligible', 'Blocked'], limit: { permonth: [2, 40], lines: 5000 } };
const accounts = [{ code: 'RENT', name: 'Hall rent', group: '', direction: 'Sales', amount: 1180, lines: 1, treatment: 'GST 18%', hsn: '9972', itc: 'Eligible' }, { code: 'NET', name: 'Internet', group: '', direction: 'Purchase', amount: 590, lines: 2, treatment: 'GST 18%', hsn: '9984', itc: 'Eligible' }];
const base = { _id: 'r1', tag: 'DUMMY1234', gstin: '29DUMMY1234T1Z5', source: 'sample', status: 'Running', financialyear: '2026-27', institution: 'City', done: [], createdBy: 'a@x.in' }, done = [{ title: 'Step one', message: 'One made' }, { title: 'Step two', message: 'Two made' }];
const finished = { ...base, status: 'Completed', done, result: { sales: 900, purchases: 700, output: 90, credit: 50, paid: 40, months: [{ period: '2026-04', output: 90, credit: 50 }], checks: [{ label: 'Ledger', ok: true }], reports: [{ view: 'sales', title: 'GST Sales Register', count: 5 }], counts: [{ label: 'Book entries', count: 9 }] } };
let calls;
const open = (extra = {}) => { calls = []; let n = 0; ep1.mockImplementation(async c => { const path = c.url.replace('/api/v2/gst-data-generator', ''); calls.push({ ...c, path }); return { data: path === '/' ? { ...info, ...extra } : path === '/accounts' ? { accounts } : path === '/start' ? { run: base } : path.endsWith('/next') ? { run: ++n === 1 ? { ...base, done: done.slice(0, 1) } : finished } : { deleted: 300 } }; }); render(<MemoryRouter><GstDataGenerator /></MemoryRouter>); };
const click = name => fireEvent.click(screen.getByRole('button', { name })), sent = p => calls.find(c => c.path === p);

test('sample figures: generates step by step and shows progress, checks and report links', async () => {
  open(); expect(await screen.findByRole('radio', { name: 'Sample figures' })).toBeChecked(); click('Generate GST data'); expect(await screen.findByText('100%')).toBeInTheDocument();
  expect(sent('/start').data).toEqual({ source: 'sample', financialyear: '2026-27', institution: 'City', statecode: '29', acknowledge: false, permonth: 12 }); expect(calls.filter(c => c.path.endsWith('/next'))).toHaveLength(2); expect(calls.every(c => c.headers.Authorization === 'Bearer tok' && !JSON.stringify(c.data || {}).includes('colid'))).toBe(true);
  expect(screen.getByText('Agrees')).toBeInTheDocument(); expect(screen.getByLabelText('Open GST Sales Register')).toHaveAttribute('href', '/gst/sales');
});
test('from financial accounting: accounts are loaded, checked and sent as chosen', async () => {
  open(); fireEvent.click(await screen.findByRole('radio', { name: 'From Financial Accounting' })); const hsn = await screen.findByLabelText('HSN or SAC of Internet'); expect(sent('/accounts').data).toEqual({ financialyear: '2026-27' });
  fireEvent.change(hsn, { target: { value: '99x' } }); expect(hsn).toHaveValue('99'); click('Generate GST data'); expect(screen.getByText('Enter the HSN or SAC of 1 account')).toBeInTheDocument(); expect(sent('/start')).toBeUndefined();
  fireEvent.mouseDown(screen.getByLabelText('GST treatment of Hall rent')); expect(within(screen.getByRole('listbox')).queryByText('Reverse charge 18%')).toBeNull(); fireEvent.click(screen.getByRole('option', { name: 'Exempt' }));
  fireEvent.change(hsn, { target: { value: '9984' } }); click('Generate GST data'); await waitFor(() => expect(sent('/start')).toBeTruthy());
  expect(sent('/start').data).toMatchObject({ source: 'accounts', inclusive: true, extras: true, choices: [{ code: 'RENT', treatment: 'Exempt', hsn: '9972', itc: 'Eligible' }, { code: 'NET', treatment: 'GST 18%', hsn: '9984', itc: 'Eligible' }] }); await screen.findByText('100%');
});
test('own data needs a tick, and wrong numbers are shown', async () => {
  open({ own: { records: 3, journals: 0 } }); fireEvent.change(await screen.findByLabelText(/Entries for each month/), { target: { value: '99' } }); click('Generate GST data'); expect(screen.getByText('Enter a whole number from 2 to 40')).toBeInTheDocument(); expect(screen.getByText('Tick this box to go on')).toBeInTheDocument(); expect(sent('/start')).toBeUndefined();
  const f = { source: 'accounts', financialyear: '2026-27', institution: 'City', statecode: '29' }; expect(formErrors(f, info, []).accounts).toMatch(/no income/); expect(formErrors(f, info, accounts.map(a => ({ ...a, treatment: 'Leave out' }))).accounts).toMatch(/at least one/); expect(formErrors(f, info, accounts)).toEqual({});
});
test('a stopped run can be continued, and deleting asks for the code', async () => {
  open({ run: { ...base, done: done.slice(0, 1) } }); fireEvent.click(await screen.findByRole('button', { name: 'Continue' })); await screen.findByText('100%'); click('Delete generated data'); click('Delete for good'); expect(screen.getByText('Type DUMMY1234 exactly')).toBeInTheDocument(); expect(calls.some(c => c.path.endsWith('/delete'))).toBe(false);
  fireEvent.change(screen.getByLabelText(/Type DUMMY1234/), { target: { value: 'DUMMY1234' } }); click('Delete for good'); expect(await screen.findByText(/deleted \(300 records\)/)).toBeInTheDocument();
});
