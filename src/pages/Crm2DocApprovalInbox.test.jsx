import React from 'react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import ep1 from '../api/ep1';
import Page, { LeadDocumentApprovals } from './Crm2DocApprovalInbox';

let mockShell = 0;
jest.mock('../api/ep1', () => { const fn = jest.fn(); fn.get = jest.fn(); fn.post = jest.fn(); return fn; });
jest.mock('./MenuPageShell', () => ({ children }) => { mockShell++; return <div>{children}</div>; });
jest.mock('./global1', () => ({ colid: 30, token: 't', user: 'ravi@x', name: 'Ravi' }));

const steps = [
  { order: 1, name: 'Counsellor check', approvertype: 'User', approver: 'ravi@x', approvername: 'Ravi', days: 1, mandatory: true, status: 'Pending', dueat: '2020-01-02' },
  { order: 2, name: 'Admission office', approvertype: 'Role', approver: 'Admission', days: 2, mandatory: false, status: 'Waiting' }];
const row = { _id: 'R1', leadid: 'L1', leadname: 'Asha Rao', leademail: 'asha@x', program: 'MBA', programcode: 'MBA', academicyear: '2026-27', documentname: 'Class 12 marksheet', url: 'https://s3/a.pdf',
  workflowname: 'UG docs', status: 'Pending', currentstep: 0, currentdue: '2020-01-02', steps };
let where;
const Where = () => { where = useLocation(); return null; };
const open = (url = '/crm2-doc-approvals') => render(<MemoryRouter initialEntries={[url]}><Routes><Route path="*" element={<><Page /><Where /></>} /></Routes></MemoryRouter>);

beforeEach(() => {
  jest.clearAllMocks();
  ep1.get.mockImplementation(async (url, cfg = {}) => {
    if (url.endsWith('/inbox')) return { data: { admin: cfg.params.box === 'all' || true, data: cfg.params.search === 'zzz' ? [] : [row], counts: { mine: 1, overdue: 1, done: 4, pending: 7 } } };
    if (url.endsWith('/requests/R1')) return { data: { admin: true, data: { ...row, emaillog: [{ event: 'step', to: ['ravi@x'], status: 'Failed', error: 'Invalid login', at: '2026-12-19T10:00:00Z' }] }, lead: { name: 'Asha Rao', email: 'asha@x', phone: '98' }, history: [], canAct: true, canSkip: false } };
    if (url.endsWith('/lead/L1/requests')) return { data: { data: [{ ...row, status: 'Sent back', steps: [{ ...steps[0], status: 'Sent back', remarks: 'Blurred scan' }, steps[1]] }] } };
    return { data: {} };
  });
});

test('inbox shows counts and documents waiting for me with step and overdue badge', async () => {
  open();
  const card = await screen.findByRole('button', { name: 'Review Class 12 marksheet of Asha Rao' });
  expect(within(card).getByText('Step 1 of 2')).toBeInTheDocument();
  expect(within(card).getByText(/overdue/)).toBeInTheDocument();
  expect(within(screen.getByRole('button', { name: 'Overdue' })).getByText('1')).toBeInTheDocument();
  expect(ep1.get).toHaveBeenCalledWith('/api/v2/crm2-doc-approval/inbox', expect.objectContaining({ params: expect.objectContaining({ box: 'mine', colid: 30 }) }));
  expect(screen.getByRole('tab', { name: 'All requests' })).toBeInTheDocument();
});

test('review popup approves, and send back requires remarks', async () => {
  ep1.post.mockResolvedValue({ data: { message: 'Sent back to the lead' } });
  open();
  fireEvent.click(await screen.findByRole('button', { name: 'Review Class 12 marksheet of Asha Rao' }));
  expect(where.search).toContain('request=R1');
  expect(await screen.findByTitle('Class 12 marksheet')).toBeInTheDocument(); // pdf preview
  fireEvent.click(screen.getByRole('button', { name: 'Send back' }));
  expect(screen.getByText('Write what the lead should fix before sending it back')).toBeInTheDocument();
  expect(ep1.post).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Remarks'), { target: { value: 'Blurred scan, upload again' } });
  fireEvent.click(screen.getByRole('button', { name: 'Send back' }));
  await waitFor(() => expect(ep1.post).toHaveBeenCalledWith('/api/v2/crm2-doc-approval/requests/R1/act', expect.objectContaining({ action: 'sendback', remarks: 'Blurred scan, upload again' })));
  await waitFor(() => expect(where.search).not.toContain('request='));
});

test('searching does not re-render the page shell and shows an empty state', async () => {
  open();
  await screen.findByRole('button', { name: 'Review Class 12 marksheet of Asha Rao' });
  const before = mockShell;
  fireEvent.change(screen.getByLabelText('Search approvals'), { target: { value: 'zzz' } });
  expect(await screen.findByText('Nothing matches your search')).toBeInTheDocument();
  expect(mockShell).toBe(before);
});

test('lead screens show each document with its approval status and remarks', async () => {
  render(<LeadDocumentApprovals lead={{ _id: 'L1' }} documents={[{ documentname: 'Class 12 marksheet', url: 'https://s3/a.pdf' }, { documentname: 'Photo', url: 'https://s3/p.jpg' }]} />);
  expect(await screen.findByText('Blurred scan')).toBeInTheDocument();
  expect(screen.getByText('Sent back')).toBeInTheDocument();
  expect(screen.getByText('No approval workflow for this document')).toBeInTheDocument();
});

test('review popup shows the email log and admins can resend', async () => {
  ep1.post.mockResolvedValue({ data: { message: 'Email sent to the approvers: ravi@x', result: { event: 'step', to: ['ravi@x'], status: 'Sent', error: '' } } });
  open('/crm2-doc-approvals?request=R1');
  expect(await screen.findByText(/Invalid login/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Resend email' }));
  expect(await screen.findByText('Email sent to the approvers: ravi@x')).toBeInTheDocument();
  expect(ep1.post).toHaveBeenCalledWith('/api/v2/crm2-doc-approval/requests/R1/resend', expect.objectContaining({ colid: 30 }));
});

test('admins can send overdue reminders now', async () => {
  ep1.post.mockResolvedValue({ data: { message: '2 reminder emails sent for 3 overdue documents' } });
  open();
  fireEvent.click(await screen.findByRole('button', { name: 'Send overdue reminders' }));
  expect(await screen.findByText('2 reminder emails sent for 3 overdue documents')).toBeInTheDocument();
  expect(ep1.post).toHaveBeenCalledWith('/api/v2/crm2-doc-approval/reminders/run', expect.objectContaining({ colid: 30 }));
});
