import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { McaMarksheetEntryPage } from './McaMarksheetPages';
import ep1 from '../api/ep1';
import { DataGrid } from '@mui/x-data-grid';
jest.mock('../api/ep1', () => ({ get: jest.fn(), post: jest.fn() }));
jest.mock('./global1', () => ({ colid: 42 }));
jest.mock('./MenuPageShell', () => ({ children }) => <div>{children}</div>);
jest.mock('@mui/x-data-grid', () => ({ DataGrid: jest.fn(() => null), GridToolbar: () => null, GridActionsCellItem: () => null }));
test('entry explicitly requests unlimited filtered rows and retains more than 500 records', async () => {
  const rows = Array.from({ length: 1250 }, (_, index) => ({ _id: String(index), regno: `R${index}` }));
  ep1.get.mockImplementation(url => Promise.resolve({ data: url.endsWith('/options') ? { options: {} } : { data: rows } }));
  render(<McaMarksheetEntryPage/>);
  fireEvent.click(screen.getByRole('button', { name: 'Load', exact: true }));
  await waitFor(() => expect(ep1.get).toHaveBeenCalledWith('/api/v2/mca-marksheet/rows', { params: { colid: 42, limit: 0 } }));
  expect(await screen.findByText('1250 matching records loaded')).toBeTruthy();
  expect(DataGrid.mock.calls.at(-1)[0].rows).toHaveLength(1250);
});
