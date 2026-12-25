import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import ep1 from '../api/ep1';
import { TEMPLATE, WalkinCard, WalkinFlow, checkRows } from './Crm2WalkinLeads';

jest.mock('../api/ep1', () => ({ get: jest.fn(), post: jest.fn() }));
jest.mock('./global1', () => ({ colid: 30, token: 't', user: 'admin@x' }));
jest.mock('./Crm2ProgramPages', () => ({ ProgramChoice: ({ title, onChange }) => <button type="button" onClick={() => onChange(/Program/.test(title) ? { program: 'BBA', programcode: 'BBA', year: '2026-27' } : { name: 'Cara', email: 'cara@x' })}>Pick {title}</button> }));

const root = '/api/v2/crm2-walkin-leads', lead = (id, name, more) => ({ _id: id, name, email: `${id}@x.in`, phone: '9876543210', active: 'Yes', dateadded: '2026-12-22T05:00:00Z', programsinterested: [{ program: 'BBA', programcode: 'BBA' }], tokens: [], ...more });
const summary = { today: '2026-12-22', counts: { all: 40, unassigned: 7, today: 3, followup: 2, admitted: 1, inactive: 0 }, queue: { Waiting: 4, Serving: 1, Completed: 0 }, programs: [{ programcode: 'BBA', program: 'BBA', n: 30 }], sources: [{ name: 'Visit', n: 40 }], daily: [{ day: '2026-12-22', n: 3 }] };
const lastList = () => ep1.get.mock.calls.filter(c => c[0].endsWith('/list')).at(-1)[1].params;
beforeEach(() => {
  jest.clearAllMocks(); ep1.post.mockResolvedValue({ data: {} });
  ep1.get.mockImplementation(async url => ({ data: url.endsWith('/summary') ? summary : url.endsWith('/list') ? { data: [lead('a', 'Asha', { tokens: [{ _id: 't', number: 5, status: 'Waiting' }] }), lead('b', 'Ravi', { counselloremail: 'dev@x', counsellorname: 'Dev' })], total: 40, pages: 2, today: '2026-12-22' } : url.endsWith('/options') ? { sources: ['Visit'], pipelines: ['Hot'], types: [], ratings: [], countries: ['India'], counsellors: [] } : { data: [] } }));
});
const flow = (props = {}) => render(<WalkinFlow rootCrumb={['Lead funnel', () => {}]} onOpenLead={() => {}} {...props} />);

test('card shows the figures and opens the screen', async () => {
  const onOpen = jest.fn(); render(<WalkinCard onOpen={onOpen} />); const card = screen.getByRole('button', { name: 'Walk-in leads' });
  expect(await within(card).findByText('7 without a counsellor')).toBeInTheDocument(); expect(within(card).getByText('waiting now').previousSibling).toHaveTextContent('4'); fireEvent.click(card); expect(onOpen).toHaveBeenCalled();
});
test('figures filter the list, typing asks nothing until Search, and a lead opens', async () => {
  const onOpenLead = jest.fn(); flow({ onOpenLead }); fireEvent.click(await screen.findByRole('button', { name: 'Asha' })); expect(onOpenLead.mock.calls[0][0]._id).toBe('a'); expect(screen.getByText('Token 5 · Waiting')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'To assign (7)' })); await waitFor(() => expect(lastList()).toEqual({ view: 'unassigned', page: 1 }));
  const n = ep1.get.mock.calls.length, box = screen.getByLabelText('Name, mobile or email'); fireEvent.change(box, { target: { value: 'ash' } }); expect(ep1.get.mock.calls.length).toBe(n);
  fireEvent.click(screen.getByRole('button', { name: 'Search leads' })); await waitFor(() => expect(lastList()).toEqual({ view: 'unassigned', search: 'ash', page: 1 }));
  fireEvent.click(screen.getByRole('button', { name: 'Filters' })); fireEvent.change(screen.getByLabelText('Came from'), { target: { value: '2026-12-20' } }); await waitFor(() => expect(lastList().from).toBe('2026-12-20'));
  const m = ep1.get.mock.calls.length; fireEvent.change(screen.getByLabelText('Came to'), { target: { value: '2026-12-01' } }); expect(screen.getByText('Must be on or before the to date')).toBeInTheDocument(); expect(ep1.get.mock.calls.length).toBe(m);
});
test('selected leads are assigned together', async () => {
  flow(); fireEvent.click(await screen.findByLabelText('Select this page')); fireEvent.click(within(screen.getByRole('region', { name: 'Selected leads' })).getByRole('button', { name: 'Assign counsellor' }));
  const dialog = within(await screen.findByRole('dialog')), save = dialog.getByRole('button', { name: 'Assign' }); expect(save).toBeDisabled(); fireEvent.click(dialog.getByText('Pick Counsellor')); expect(dialog.getByText(/1 lead already has a counsellor/)).toBeInTheDocument();
  ep1.post.mockResolvedValue({ data: { updated: 2 } }); fireEvent.click(save); await waitFor(() => expect(ep1.post).toHaveBeenCalledWith(`${root}/update`, { ids: ['a', 'b'], field: 'counselloremail', value: 'cara@x' }, expect.anything()));
  expect(await screen.findByText('2 leads assigned to Cara')).toBeInTheDocument();
});
test('add shows inline errors, and an existing lead can be marked as a walk-in', async () => {
  flow(); await screen.findByText('Asha'); fireEvent.click(screen.getByRole('button', { name: 'Add walk-in lead' })); const dialog = within(await screen.findByRole('dialog'));
  fireEvent.click(dialog.getByRole('button', { name: 'Save lead' })); for (const t of ['Enter the name', 'Enter the email', 'Enter the mobile number', 'Choose the program']) expect(dialog.getByText(t)).toBeInTheDocument(); expect(ep1.post).not.toHaveBeenCalled();
  for (const [l, v] of [['Name *', 'Web Lead'], ['Mobile number *', '9000000099'], ['Email *', 'web@x.in']]) fireEvent.change(dialog.getByLabelText(l), { target: { value: v } }); fireEvent.click(dialog.getByText('Pick Program *'));
  ep1.post.mockRejectedValueOnce({ response: { status: 409, data: { message: 'This visitor is already a lead.', existing: { id: 'w', name: 'Web Lead', phone: '9', email: 'web@x.in', walkin: false } } } }).mockResolvedValue({ data: { name: 'Web Lead' } });
  fireEvent.click(dialog.getByRole('button', { name: 'Save lead' })); fireEvent.click(await dialog.findByRole('button', { name: 'Mark this lead as a walk-in' }));
  await waitFor(() => expect(ep1.post).toHaveBeenLastCalledWith(`${root}/mark`, { id: 'w', programcode: 'BBA', academicyear: '2026-27' }, expect.anything()));
});
test('follow-up needs notes and a stage; delete needs a tick and says what was kept', async () => {
  flow(); fireEvent.click(await screen.findByRole('button', { name: 'Follow up with Asha' })); let dialog = within(await screen.findByRole('dialog')); fireEvent.click(dialog.getByRole('button', { name: 'Save follow-up' }));
  expect(dialog.getByText('Write what was discussed')).toBeInTheDocument(); expect(dialog.getByText('Choose the pipeline stage')).toBeInTheDocument(); fireEvent.click(dialog.getByRole('button', { name: 'Cancel' })); await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  fireEvent.click(screen.getByRole('button', { name: 'Delete Asha' })); dialog = within(await screen.findByRole('dialog')); expect(dialog.getByRole('button', { name: 'Delete' })).toBeDisabled(); fireEvent.click(dialog.getByRole('checkbox'));
  ep1.post.mockResolvedValue({ data: { deleted: 0, kept: [{ name: 'Asha', reason: "is in today's queue" }] } }); fireEvent.click(dialog.getByRole('button', { name: 'Delete' })); expect(await dialog.findByText("Asha: is in today's queue")).toBeInTheDocument();
});
test('Excel rows are checked before upload; the template uses the same columns', () => {
  const row = { name: 'A', email: 'a@x.in', phone: '9876543210', programcode: 'BBA' }; expect(Object.keys(row).every(k => TEMPLATE.includes(k))).toBe(true);
  const { rows, errors } = checkRows([{ ' Name ': 'A', EMAIL: 'a@x.in', phone: 9876543210, programcode: 'BBA', secret: 'x' }, { ...row, phone: '98765 43210', email: 'b@x.in' }, { name: '', email: '' }, { ...row, email: 'bad', phone: '12', programcode: '' }]);
  expect(rows).toHaveLength(3); expect(rows[0]).toEqual({ row: 2, ...row }); expect(errors.map(e => e.row)).toEqual([3, 5]); expect(errors[0].message).toBe('Same phone as row 2');
});
