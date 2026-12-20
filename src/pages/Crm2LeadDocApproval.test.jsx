import React from 'react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import ep1 from '../api/ep1';
import Page from './Crm2LeadDocApproval';

let mockShell = 0;
jest.mock('../api/ep1', () => { const fn = jest.fn(); fn.get = jest.fn(); fn.post = jest.fn(); return fn; });
jest.mock('./MenuPageShell', () => ({ children }) => { mockShell++; return <div>{children}</div>; });
jest.mock('./global1', () => ({ colid: 30, token: 't', user: 'boss@x', name: 'Boss' }));

const workflow = { _id: 'w1', name: 'UG documents', description: 'Undergraduate admission', status: 'Active', documenttypes: ['Class 12 marksheet'], stepcount: 2, programs: 3, assignments: 4, years: ['2026-27'],
  steps: [{ _id: 's1', order: 1, name: 'Counsellor check', approvertype: 'User', approver: 'ravi@x', approvername: 'Ravi', days: 1 }, { _id: 's2', order: 2, name: 'Admission office', approvertype: 'Role', approver: 'Admission', approvername: 'Admission', days: 2 }] };
const options = { years: ['2026-27', '2025-26'], programs: [{ program: 'MBA', programcode: 'MBA', years: ['2026-27'] }, { program: 'MCA', programcode: 'MCA', years: ['2026-27'] }],
  users: [{ email: 'ravi@x', name: 'Ravi', role: 'Counsellor' }, { email: 'meera@x', name: 'Meera', role: 'Admission' }], roles: ['Admission', 'Counsellor'], documenttypes: ['Class 12 marksheet', 'Aadhaar'] };
let where;
const Where = () => { where = useLocation(); return null; };
const open = (url = '/crm2-lead-doc-approval') => render(<MemoryRouter initialEntries={[url]}><Routes><Route path="*" element={<><Page /><Where /></>} /></Routes></MemoryRouter>);

beforeEach(() => {
  jest.clearAllMocks();
  ep1.get.mockImplementation(async url => {
    if (url.endsWith('/options')) return { data: options };
    if (url.endsWith('/assignments')) return { data: { data: [{ _id: 'a1', academicyear: '2026-27', program: 'MBA', programcode: 'MBA' }], others: [{ academicyear: '2026-27', programcode: 'MCA', workflowname: 'PG documents' }] } };
    return { data: { data: [workflow], summary: { workflows: 1, active: 1, programs: 3, assignments: 4 } } };
  });
});

test('workflow cards show steps and programs, and open into the two workflow cards', async () => {
  open();
  const cardButton = await screen.findByRole('button', { name: 'Open workflow UG documents' });
  expect(within(cardButton).getByText('approval steps')).toBeInTheDocument();
  expect(within(cardButton).getByText('programs assigned')).toBeInTheDocument();
  fireEvent.click(cardButton);
  expect(where.search).toBe('?wf=w1');
  expect(await screen.findByRole('button', { name: 'Workflow and steps' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Assigned programs' })).toBeInTheDocument();
  expect(screen.getByText('Counsellor check')).toBeInTheDocument();
});

test('the step editor adds a step with a person approver and saves the workflow', async () => {
  ep1.post.mockResolvedValue({ data: { message: 'Workflow saved', data: workflow } });
  open('/crm2-lead-doc-approval?wf=w1');
  fireEvent.click(await screen.findByRole('button', { name: 'Workflow and steps' }));
  expect(await screen.findByText('Edit approval workflow')).toBeInTheDocument();
  expect(screen.getAllByTestId('step-editor')).toHaveLength(2);
  fireEvent.click(screen.getByRole('button', { name: 'Add step' }));
  expect(screen.getByRole('button', { name: 'Save workflow' })).toBeDisabled();
  expect(screen.getByText(/Step 3: enter the step name/)).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Step 3 name'), { target: { value: 'Principal sign-off' } });
  const approver = screen.getAllByLabelText('Approver')[1];
  fireEvent.change(approver, { target: { value: 'Mee' } });
  fireEvent.click(await screen.findByText('Meera'));
  fireEvent.click(screen.getByRole('button', { name: 'Move step 3 up' }));
  fireEvent.click(screen.getByLabelText('Email the lead when approved or sent back'));
  fireEvent.click(screen.getByRole('button', { name: 'Save workflow' }));
  await waitFor(() => expect(ep1.post).toHaveBeenCalled());
  const [url, body] = ep1.post.mock.calls[0];
  expect(url).toBe('/api/v2/crm2-doc-approval/workflows/save');
  expect(body.steps.map(s => [s.name, s.approver])).toEqual([['Counsellor check', 'ravi@x'], ['Principal sign-off', 'meera@x'], ['Admission office', 'Admission']]);
  expect(body.colid).toBe(30); expect(body._id).toBe('w1');
  expect(body.notifyapprovers).toBe(true); expect(body.notifylead).toBe(false); expect(body.remindoverdue).toBe(true);
});

test('assign screen assigns years x programs and warns about programs moving from another workflow', async () => {
  ep1.post.mockResolvedValue({ data: { message: '1 added, 1 moved from another workflow' } });
  open('/crm2-lead-doc-approval?wf=w1&panel=assign');
  expect(await screen.findByText('MBA · MBA')).toBeInTheDocument();
  fireEvent.mouseDown(screen.getByLabelText('Academic years'));
  fireEvent.click(await screen.findByRole('option', { name: '2026-27' }));
  fireEvent.click(screen.getByRole('button', { name: 'Select all 2 programs' }));
  expect(screen.getByText(/will move here from PG documents/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Assign workflow' }));
  await waitFor(() => expect(ep1.post).toHaveBeenCalledWith('/api/v2/crm2-doc-approval/workflows/w1/assign', expect.objectContaining({ academicyears: ['2026-27'], programs: [{ programcode: 'MBA', program: 'MBA' }, { programcode: 'MCA', program: 'MCA' }] })));
});

test('typing in the workflow search does not re-render the page shell', async () => {
  open();
  await screen.findByRole('button', { name: 'Open workflow UG documents' });
  const before = mockShell;
  fireEvent.change(screen.getByLabelText('Search workflows'), { target: { value: 'zzz' } });
  expect(await screen.findByText(/No workflow matches/)).toBeInTheDocument();
  expect(mockShell).toBe(before);
});
