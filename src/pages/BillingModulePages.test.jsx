import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { BillingInvoicesPage } from './BillingModulePages';
import ep1 from '../api/ep1';

jest.mock('../api/ep1', () => ({ get: jest.fn(), post: jest.fn() }));
jest.mock('./global1', () => ({ colid: 42, user: 'admin@test', name: 'Admin' }));
jest.mock('./MenuPageShell', () => ({ children }) => <div>{children}</div>);
jest.mock('@mui/x-data-grid', () => ({
  GridToolbar: () => null,
  DataGrid: ({ rows, columns, onRowSelectionModelChange }) => <div>{rows.map(row => <div key={row.id}>
    <button onClick={() => onRowSelectionModelChange([row.id])}>Select invoice</button>
    {columns.find(column => column.field === 'edit').renderCell({ row })}
  </div>)}</div>
}));
beforeEach(() => {
  jest.clearAllMocks();
  ep1.get.mockResolvedValue({ data: { data: [{ _id: 'invoice1', item: 'Annual fee', status: 'Pending' }] } });
  ep1.post.mockResolvedValue({ data: { success: true } });
});
test('billing deletes while editing is locked and sends no password', async () => {
  render(<MemoryRouter><BillingInvoicesPage /></MemoryRouter>);
  fireEvent.click(await screen.findByRole('button', { name: 'Select invoice' }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Bulk delete' })).toBeEnabled());
  expect(screen.getByRole('button', { name: 'Edit' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  expect(screen.getByLabelText('Password for add/edit')).toHaveValue('');
  fireEvent.click(screen.getByRole('button', { name: 'Bulk delete' }));
  await waitFor(() => expect(ep1.post).toHaveBeenCalledWith('/api/v2/billing/invoices/delete', { colid: 42, ids: ['invoice1'] }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Bulk delete' })).toBeDisabled());
});
test('billing still requires the editing password for save', async () => {
  render(<MemoryRouter><BillingInvoicesPage /></MemoryRouter>);
  await screen.findByRole('button', { name: 'Select invoice' });
  fireEvent.change(screen.getByLabelText('Password for add/edit'), { target: { value: 'wrong' } });
  fireEvent.click(screen.getByRole('button', { name: 'Unlock editing' }));
  expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  fireEvent.change(screen.getByLabelText('Password for add/edit'), { target: { value: 'kumropatash' } });
  fireEvent.click(screen.getByRole('button', { name: 'Unlock editing' }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled());
  fireEvent.change(screen.getByLabelText('Item'), { target: { value: 'New invoice' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(ep1.post).toHaveBeenCalledWith('/api/v2/billing/invoices', expect.objectContaining({ item: 'New invoice', password: 'kumropatash' })));
  await screen.findByText('Invoice saved.');
});
