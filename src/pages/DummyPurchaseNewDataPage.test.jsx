import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import Page, { walkthroughHtml } from './DummyPurchaseNewDataPage';
import ep1 from '../api/ep1';
import Shell from './MenuPageShell';
import { DataGrid } from '@mui/x-data-grid';
jest.mock('../api/ep1', () => ({ get: jest.fn(), post: jest.fn() }));
jest.mock('./global1', () => ({ colid: 30, token: 'token' }));
jest.mock('./MenuPageShell', () => jest.fn());
jest.mock('@mui/x-data-grid', () => ({ GridToolbar: () => null, DataGrid: jest.fn() }));
const user = { _id: '507f1f77bcf86cd799439011', name: 'Existing User', email: 'existing@example.com', role: 'All' };
const batch = { _id: 'batch', label: 'Training', prefix: 'DUMMY-batch', colid: 30, academicyear: '2026-27', actors: { requester: user }, records: [{ kind: 'Vendor', id: 'v', label: 'Vendor', details: { companyname: 'Vendor', username: 'vendor-login' } }], scenarios: [{ _id: 's', scenario: 'Pending approval', id: 's' }], workflow: {}, walkthrough: [{ step: 1, title: 'Create indent', login: user.email, name: user.name, path: '/purchasenewindent', instructions: 'Open seeded draft' }] };
const options = { users: [user], roles: ['requester', 'store1'], batches: [{ _id: 'batch', label: 'Training', prefix: 'DUMMY-batch' }] };
beforeEach(() => { jest.clearAllMocks(); global.crypto = { randomUUID: () => '12345678-1234-1234-1234-123456789012' }; Shell.mockImplementation(({ children }) => <div>{children}</div>); DataGrid.mockImplementation(({ rows }) => <div>{rows.map((r, i) => <span key={i}>{r.scenario || r.label}</span>)}</div>); ep1.get.mockImplementation(path => Promise.resolve({ data: path.endsWith('/options') ? options : batch })); ep1.post.mockResolvedValue({ data: { id: 'batch', message: 'Created' } }); });
async function choose(label, value) { fireEvent.mouseDown(await screen.findByRole('combobox', { name: label })); fireEvent.click(await screen.findByRole('option', { name: value })); }
test('initial load is readonly, uses authentication, and never retrieves passwords automatically', async () => {
  render(<Page />); await waitFor(() => expect(ep1.get).toHaveBeenCalledTimes(1)); expect(ep1.get.mock.calls[0][1].headers.Authorization).toBe('Bearer token'); expect(ep1.post).not.toHaveBeenCalled();
});
test('populated summary and navigation do not rerender on draft typing; confirmation submits latest values', async () => {
  render(<Page />); await choose('Previously created batches', 'Training · DUMMY-batch'); await screen.findByText('Pending approval');
  const shells = Shell.mock.calls.length, grids = DataGrid.mock.calls.length, reads = ep1.get.mock.calls.length;
  fireEvent.change(screen.getByLabelText('Batch label'), { target: { value: 'Latest batch' } }); fireEvent.change(screen.getByLabelText('Academic year'), { target: { value: '2026-27' } });
  expect(Shell).toHaveBeenCalledTimes(shells); expect(DataGrid).toHaveBeenCalledTimes(grids); expect(ep1.get).toHaveBeenCalledTimes(reads);
  await choose('Use an existing user for all steps', 'Existing User (existing@example.com) · All');
  fireEvent.click(screen.getByRole('button', { name: 'Create sample batch' })); fireEvent.change(screen.getByLabelText('Administrator confirmation password'), { target: { value: 'confirmation' } }); fireEvent.click(screen.getByRole('checkbox', { name: 'I confirm this institution may contain these training records' })); fireEvent.click(screen.getByRole('button', { name: 'Create', exact: true }));
  await waitFor(() => expect(ep1.post).toHaveBeenCalledWith('/api/v2/purchase-new-sample-data/create', expect.objectContaining({ label: 'Latest batch', academicyear: '2026-27', actors: { requester: user._id, store1: user._id }, confirm: true }), expect.anything())); await screen.findByText('Created');
});
test('reset clears controlled configuration and does not create anything', async () => {
  render(<Page />); fireEvent.change(screen.getByLabelText('Academic year'), { target: { value: '2027-28' } }); fireEvent.click(screen.getByRole('button', { name: 'Reset / new batch' })); expect(screen.getByLabelText('Academic year')).toHaveValue(''); expect(screen.getByLabelText('Batch label')).toHaveValue('Purchase New training'); expect(ep1.post).not.toHaveBeenCalled();
});
test('walkthrough includes page references and vendor login, escapes markup and excludes passwords by default', () => {
  const credentials = [{ step: 'requester', name: '<script>alert(1)</script>', login: user.email, role: 'All', password: 'CONFIDENTIAL' }];
  const html = walkthroughHtml(batch, credentials, false, 'https://campustechnology.me'); expect(html).toContain('https://campustechnology.me/purchasenewindent'); expect(html).toContain('&lt;script&gt;'); expect(html).not.toContain('CONFIDENTIAL');
  expect(walkthroughHtml(batch, credentials, true, 'https://campustechnology.me')).toContain('CONFIDENTIAL'); expect(walkthroughHtml(batch, [], false, 'https://campustechnology.me')).toContain('vendor-login');
});
