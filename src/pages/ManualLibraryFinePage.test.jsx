import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import Page from './ManualLibraryFinePage';
import ep1 from '../api/ep1';
import Shell from './MenuPageShell';
jest.mock('../api/ep1', () => ({ get: jest.fn(), post: jest.fn() }));
jest.mock('./global1', () => ({ token: 'token' }));
jest.mock('./MenuPageShell', () => jest.fn());
beforeEach(() => { jest.clearAllMocks(); global.crypto = { randomUUID: () => '12345678-1234-1234-1234-123456789012' }; Shell.mockImplementation(({ children }) => <div>{children}</div>); ep1.get.mockResolvedValue({ data: { student: { _id: 's', name: 'Test Student', regno: 'R1', academicyear: '2026-27', programcode: 'P1' }, dueDate: '2026-12-14' } }); ep1.post.mockResolvedValue({ data: { amount: 50.25, ledgerid: 'ledger', feeid: 'fee', dueDate: '2026-12-14', message: 'Library fine added to student ledger' } }); });
async function load() { fireEvent.change(screen.getByLabelText('Regno / Enrollment no'), { target: { value: 'R1' } }); fireEvent.click(screen.getByRole('button', { name: 'Load' })); await screen.findByText('Test Student'); }
test('nothing loads initially, lookup is authenticated, typing does not rerender navigation', async () => {
  render(<Page />); expect(ep1.get).not.toHaveBeenCalled(); const calls = Shell.mock.calls.length; await load();
  expect(ep1.get).toHaveBeenCalledWith('/api/v2/manual-library-fine/student', expect.objectContaining({ params: { regno: 'R1' }, headers: { Authorization: 'Bearer token' } }));
  expect(Shell).toHaveBeenCalledTimes(calls);
  fireEvent.change(screen.getByLabelText('Amount (INR)'), { target: { value: '50.25' } }); expect(Shell).toHaveBeenCalledTimes(calls); expect(ep1.get).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole('button', { name: 'Add to student ledger' })); await waitFor(() => expect(ep1.post).toHaveBeenCalledWith('/api/v2/manual-library-fine/save', expect.objectContaining({ studentid: 's', regno: 'R1', amount: '50.25' }), expect.anything()));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Add to student ledger' })).toBeDisabled());
  fireEvent.click(await screen.findByRole('button', { name: 'Add another fine' })); expect(screen.getByLabelText('Regno / Enrollment no')).toHaveValue(''); expect(screen.queryByLabelText('Amount (INR)')).not.toBeInTheDocument();
});
test('failed lookup shows an error and never exposes amount entry', async () => {
  ep1.get.mockRejectedValue({ response: { data: { message: 'No student found' } } }); render(<Page />); fireEvent.change(screen.getByLabelText('Regno / Enrollment no'), { target: { value: 'missing' } }); fireEvent.click(screen.getByRole('button', { name: 'Load' })); await screen.findByText('No student found'); expect(screen.queryByLabelText('Amount (INR)')).not.toBeInTheDocument();
});
