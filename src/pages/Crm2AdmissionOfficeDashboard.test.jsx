import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import ep1 from '../api/ep1';
import Page from './Crm2AdmissionOfficeDashboard';

let mockShell = 0;
jest.mock('../api/ep1', () => { const fn = jest.fn(); fn.get = jest.fn(); fn.post = jest.fn(); return fn; });
jest.mock('./MenuPageShell', () => ({ children }) => { mockShell++; return <div>{children}</div>; });
jest.mock('./global1', () => ({ colid: 30, token: 't', user: 'officer@x', name: 'Officer' }));

const row = (id, name, bucket, extra = {}) => ({ _id: id, name, email: `${name.split(' ')[0].toLowerCase()}@x.com`, phone: '98', bucket,
  fee: { state: 'Paid', program: { academicyear: '2026-27', program: 'MBA', programcode: 'MBA', paidamount: 50000 }, programs: [] },
  docs: { state: bucket === 'documents' ? 'Under review' : 'Verified' }, profile: { done: 15, total: 15, complete: true, verified: bucket === 'ready' }, ...extra });
const rows = [row('L1', 'Asha Rao', 'ready'), row('L2', 'Vikram Singh', 'ready'), row('L3', 'Neha Gupta', 'documents'), row('L4', 'Imran Khan', 'admitted', { regno: 'MBA20260001', admittedat: '2026-12-01' })];
const detail = { lead: { _id: 'L1', name: 'Asha Rao', email: 'asha@x.com', phone: '98', admitted: 'No', education: [] }, bucket: 'ready',
  fee: { state: 'Paid', paid: true, programs: [{ academicyear: '2026-27', program: 'MBA', programcode: 'MBA', state: 'Paid', paidamount: 50000, dueamount: 0, upcoming: 0, items: [] }] },
  docs: { state: 'Verified', verified: true, list: [] }, profile: { done: 15, total: 15, complete: true, verified: true, missing: [], verifiedby: 'Officer' }, payments: [], ledger: [] };

beforeEach(() => {
  jest.clearAllMocks(); mockShell = 0;
  ep1.get.mockImplementation(async url => {
    if (url.endsWith('/dashboard')) return { data: { rows, counts: { ready: 2, documents: 1, profile: 0, fees: 0, admitted: 1 }, years: ['2026-27'] } };
    if (url.endsWith('/lead/L1')) return { data: detail };
    if (url.endsWith('/regno/next')) return { data: { regno: 'MBA20260002' } };
    return { data: {} };
  });
});
const open = (url = '/crm2-admission-office-dashboard') => render(<MemoryRouter initialEntries={[url]}><Page /></MemoryRouter>);

test('stage cards show counts and open the list of leads at that stage', async () => {
  open();
  const card = await screen.findByRole('button', { name: 'Ready to admit' });
  await waitFor(() => expect(within(card).getByText('2')).toBeInTheDocument());
  fireEvent.click(card);
  expect(await screen.findByText('Vikram Singh')).toBeInTheDocument();
  expect(screen.queryByText('Neha Gupta')).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Admit selected/ })).toBeDisabled();
});

test('bulk admit posts the selected leads and shows each result', async () => {
  ep1.post.mockResolvedValue({ data: { message: '1 of 2 admitted', results: [{ id: 'L1', ok: true, data: { name: 'Asha Rao', regno: 'MBA20260002', program: 'MBA', password: 'Pw1!abcdefgh' } }, { id: 'L2', ok: false, name: 'Vikram Singh', code: 'EMAIL_EXISTS', message: 'vikram@x.com is already used' }] } });
  open('/crm2-admission-office-dashboard?stage=ready');
  fireEvent.click(await screen.findByRole('button', { name: 'Select all 2' }));
  fireEvent.click(screen.getByRole('button', { name: 'Admit 2 selected' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Admit 2' }));
  expect(await screen.findByText('1 of 2 admitted')).toBeInTheDocument();
  expect(ep1.post).toHaveBeenCalledWith('/api/v2/crm2-admission-office/admit-bulk', expect.objectContaining({ ids: ['L1', 'L2'], semester: '1', section: 'A', colid: 30 }));
  expect(screen.getByText('vikram@x.com is already used')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Resolve' })).toBeInTheDocument();
});

test('admitting one lead: automatic regno preview, then a taken email asks for a new one', async () => {
  ep1.post.mockRejectedValueOnce({ response: { data: { message: 'asha@x.com is already used by a user of this institution.', code: 'EMAIL_EXISTS' } } })
    .mockResolvedValueOnce({ data: { message: 'Asha Rao admitted as MBA20260002', data: { name: 'Asha Rao', regno: 'MBA20260002', email: 'asha.rao@x.com', alternateemail: 'asha@x.com', password: 'Pw1!abcdefgh', program: 'MBA', academicyear: '2026-27', semester: '1', section: 'A', ledgerupdated: 2, createdfields: [] } } });
  open('/crm2-admission-office-dashboard?lead=L1');
  fireEvent.click(await screen.findByRole('button', { name: 'Admit student' }));
  await waitFor(() => expect(screen.getByTestId('regno-preview')).toHaveTextContent('MBA20260002'));
  const admit = screen.getAllByRole('button', { name: 'Admit student' }).at(-1);
  fireEvent.click(admit);
  expect(await screen.findByText(/Already used in this institution/)).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Student login email'), { target: { value: 'asha.rao@x.com' } });
  fireEvent.click(screen.getAllByRole('button', { name: 'Admit student' }).at(-1));
  expect(await screen.findByText('Asha Rao is admitted')).toBeInTheDocument();
  expect(ep1.post).toHaveBeenLastCalledWith('/api/v2/crm2-admission-office/lead/L1/admit', expect.objectContaining({ email: 'asha.rao@x.com', regnomode: 'auto', academicyear: '2026-27', programcode: 'MBA' }));
  expect(screen.getByText(/asha@x.com was saved as the student's alternate email/)).toBeInTheDocument();
});

test('typing in the list search does not re-render the page shell', async () => {
  open('/crm2-admission-office-dashboard?stage=ready');
  await screen.findByText('Vikram Singh');
  const before = mockShell;
  fireEvent.change(screen.getByLabelText('Search leads'), { target: { value: 'asha' } });
  await waitFor(() => expect(screen.queryByText('Vikram Singh')).not.toBeInTheDocument());
  expect(mockShell).toBe(before);
});
