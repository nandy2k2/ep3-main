import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import Page from './DbBackupPage';
import api from '../api/ep1';
jest.mock('../api/ep1', () => ({ post: jest.fn() }));
jest.mock('./MenuPageShell', () => ({ children }) => <div>{children}</div>);
beforeEach(() => { jest.clearAllMocks(); URL.createObjectURL = jest.fn(() => 'blob:test'); URL.revokeObjectURL = jest.fn(); jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {}); });
afterEach(() => jest.restoreAllMocks());
test('download is explicit, includes all datasets and uses authenticated blob request without client colid', async () => {
  api.post.mockResolvedValue({ data: new Blob(['zip']), headers: { 'content-disposition': 'attachment; filename="backup-30.zip"' } });
  render(<Page />); expect(api.post).not.toHaveBeenCalled();
  for (const file of ['users.sql', 'fees_ledger.sql', 'fee_configuration.sql', 'examroll.sql']) expect(screen.getByText(file)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Download backup ZIP' }));
  expect(await screen.findByText('backup-30.zip')).toBeInTheDocument();
  expect(api.post).toHaveBeenCalledWith('/api/v2/db-backup/download', {}, expect.objectContaining({ responseType: 'blob', headers: expect.objectContaining({ Authorization: expect.any(String) }) }));
  expect(URL.createObjectURL).toHaveBeenCalledTimes(1);
});
test('cancel aborts request and errors never download a file', async () => {
  api.post.mockImplementation((url, body, config) => new Promise((resolve, reject) => config.signal.addEventListener('abort', () => reject(Error('cancelled')))));
  render(<Page />); fireEvent.click(screen.getByRole('button', { name: 'Download backup ZIP' }));
  expect(screen.getByRole('button', { name: 'Download backup ZIP' })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(await screen.findByText('Backup cancelled')).toBeInTheDocument();
  expect(URL.createObjectURL).not.toHaveBeenCalled();
  api.post.mockRejectedValue({ response: { data: { message: 'Backup unavailable' } } });
  fireEvent.click(screen.getByRole('button', { name: 'Download backup ZIP' }));
  expect(await screen.findByText('Backup unavailable')).toBeInTheDocument();
  expect(URL.createObjectURL).not.toHaveBeenCalled();
});
