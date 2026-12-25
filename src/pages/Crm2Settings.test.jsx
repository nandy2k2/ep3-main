import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ep1 from '../api/ep1';
import { SettingsCard, SettingsFlow } from './Crm2Settings';
import { errorsOf } from './Crm2SettingsLists';
import { agentErrors, mailboxErrors } from './Crm2LeadsFromEmail';

jest.mock('../api/ep1', () => ({ get: jest.fn(), post: jest.fn() }));
jest.mock('./global1', () => ({ colid: 30, token: 't', user: 'admin@x' }));
jest.mock('./MenuPageShell', () => ({ children }) => <div>{children}</div>);

const root = '/api/v2/crm2-settings', { LISTS } = jest.requireActual('./Crm2SettingsLists');
const summary = { lists: Object.fromEntries(Object.keys(LISTS).map(k => [k, { total: 3, active: 2 }])), mapping: { year: '2026-27', programs: 5, mapped: 3 }, mail: { pending: 4, approved: 2, rejected: 1, mailboxes: 1, agents: 1, on: 1, failing: [] }, applications: { linked: 9, waiting: 2 } };
const options = { years: ['2026-27'], programs: [{ year: '2026-27', program: 'Arts', programcode: 'BA' }, { year: '2026-27', program: 'Science', programcode: 'BSC' }], forms: [], addresses: [], sources: [], agents: [], publishers: [], publisherusers: [] };
const maps = [{ _id: 'm1', program: 'Arts', programcode: 'BA', counsellorname: 'Cora', counselloremail: 'cora@x', used: 6 }], sources = [{ _id: 's1', name: 'Fair', status: 'Active', used: 2 }, { _id: 's2', name: 'Radio', status: 'Inactive', used: 0 }];
const agent = { _id: 'a1', name: 'Enquiries', configid: 'b1', matchMode: 'any', subject: 'admission', body: '', days: 7, everyhours: 6, enabled: false, pending: 1, approved: 2, rejected: 0, mailbox: { _id: 'b1', name: 'Inbox', username: 'box@x' } };
const mail = { counts: { pending: 1, created: 2, duplicate: 0, approved: 2, rejected: 0 }, mailboxes: [{ _id: 'b1', name: 'Inbox', username: 'box@x', active: true, imapHost: 'imap.x.in', agents: ['Enquiries'] }], agents: [agent], runs: [{ _id: 'r1', agent: 'Enquiries', mailbox: 'Inbox', by: 'admin@x', status: 'Failed', error: 'Wrong password', scanned: 0, matched: 0, added: 0, createdAt: '2026-12-25T05:00:00Z' }] };
const emails = { rows: [{ _id: 'e1', name: 'Farah', email: 'farah@x', phone: '9876500011', subject: 'Admission', body: 'Hello', status: 'Pending' }, { _id: 'e2', name: 'Gita', email: 'gita@x', phone: '', subject: 'Fees', body: 'Hi', status: 'Pending' }], total: 2, pages: 1, counts: mail.counts };
const apps = { total: 2, linked: 9, rows: [{ _id: 'p1', name: 'Asha', email: 'asha@x', phone: '1', state: 'create' }, { _id: 'p2', name: 'Bela', email: 'bela@x', phone: '2', state: 'conflict', reason: 'A lead has this email with another mobile', lead: { name: 'Bela S', email: 'bela@x', phone: '3' } }] };
beforeEach(() => { jest.clearAllMocks(); ep1.post.mockResolvedValue({ data: { message: 'Saved it', results: [] } }); ep1.get.mockImplementation(async url => ({ data: { '/summary': summary, '/options': options, '/lists/mapping': { rows: maps }, '/lists/source': { rows: sources }, '/mail': mail, '/mail/emails': emails, '/applications': apps }[url.replace(root, '')] })); });
const flow = (section = '') => render(<MemoryRouter initialEntries={[`/x?view=settings${section && `&section=${section}`}`]}><SettingsFlow rootCrumb={['Lead funnel', () => {}]} /></MemoryRouter>);

test('card shows the gaps; the home opens a master', async () => {
  const open = jest.fn(), { unmount } = render(<SettingsCard onOpen={open} />); expect(await screen.findByText('2 programs without a counselor')).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'Settings' })); expect(open).toHaveBeenCalled(); unmount();
  flow(); for (const l of Object.values(LISTS)) expect(await screen.findByRole('button', { name: l.title })).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'Sources' })); expect(await screen.findByText('Radio')).toBeInTheDocument();
});
test('mapping shows programs without a counselor and opens the form for that program', async () => {
  flow('mapping'); expect(await screen.findByText('Cora')).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'Without a counselor (1)' })); expect(screen.queryByText('Cora')).toBeNull(); fireEvent.click(screen.getByRole('button', { name: 'Add a counselor to Science' }));
  const d = within(await screen.findByRole('dialog')); expect(d.getByLabelText('Program *')).toHaveValue('Science (BSC)'); fireEvent.click(d.getByRole('button', { name: 'Save' })); expect(await d.findByText('Choose the counselor from the list')).toBeInTheDocument(); expect(ep1.post).not.toHaveBeenCalled();
});
test('a master refuses a repeated name, shows server errors on the field, and saves', async () => {
  flow('source'); fireEvent.click(await screen.findByRole('button', { name: 'Add source' })); const d = within(await screen.findByRole('dialog')), name = d.getByLabelText('Name *'); fireEvent.change(name, { target: { value: 'fair' } }); expect(d.getByText('This name already exists')).toBeInTheDocument();
  fireEvent.change(name, { target: { value: 'Expo' } }); ep1.post.mockRejectedValueOnce({ response: { status: 400, data: { message: 'Check', errors: { name: 'Taken on the server' } } } }); fireEvent.click(d.getByRole('button', { name: 'Save' })); expect(await d.findByText('Taken on the server')).toBeInTheDocument(); fireEvent.click(d.getByRole('button', { name: 'Save' })); expect(await screen.findByText('Saved it')).toBeInTheDocument(); expect(ep1.post.mock.calls[1].slice(0, 2)).toEqual([`${root}/lists/source/save`, { name: 'Expo', status: 'Active', order: '', description: '', id: undefined }]);
});
test('leads from email: run, review and results', async () => {
  flow('email'); fireEvent.click(await screen.findByRole('button', { name: 'Run now' })); let d = within(await screen.findByRole('dialog')); ep1.post.mockResolvedValueOnce({ data: { run: { status: 'Done', scanned: 9, matched: 3, added: 2 } } }); fireEvent.click(d.getByRole('button', { name: 'Run now' })); expect(await d.findByText('2 new emails waiting for your approval.')).toBeInTheDocument(); fireEvent.click(d.getByRole('button', { name: 'Done' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull()); fireEvent.click(await screen.findByRole('tab', { name: /Run results/ })); expect(await screen.findByText('Wrong password')).toBeInTheDocument(); fireEvent.click(screen.getByRole('tab', { name: /Emails to review/ })); expect(await screen.findByText('Farah')).toBeInTheDocument(); const [a, b] = screen.getAllByRole('button', { name: 'Approve' }); expect(a).toBeEnabled(); expect(b).toBeDisabled(); fireEvent.click(a);
  d = within(await screen.findByRole('dialog')); ep1.post.mockResolvedValueOnce({ data: { message: '1 email approved', results: [{ id: 'e1' }] } }); fireEvent.click(d.getByRole('button', { name: 'Approve' })); expect(await screen.findByText('1 email approved')).toBeInTheDocument(); expect(ep1.post.mock.calls.at(-1)[1]).toMatchObject({ ids: ['e1'], action: 'approve' });
});
test('applications: ready ones are linked together, a doubtful one needs a yes', async () => {
  flow('applications'); fireEvent.click(await screen.findByRole('button', { name: 'Link all ready (1)' })); await waitFor(() => expect(ep1.post).toHaveBeenCalledWith(`${root}/applications/link`, { ids: ['p1'], force: undefined }, expect.anything())); fireEvent.click(await screen.findByRole('button', { name: 'Same person' })); fireEvent.click(await screen.findByRole('button', { name: 'Yes, link them' })); await waitFor(() => expect(ep1.post).toHaveBeenLastCalledWith(`${root}/applications/link`, { ids: ['p2'], force: true }, expect.anything()));
});
test('form checks', () => {
  expect(errorsOf('mapping', { programcode: 'BA', counselloremail: 'CORA@x' }, maps)).toHaveProperty('counselloremail'); expect(errorsOf('capacity', { academicyear: 'y', programcode: 'BA', capacity: '1.5' }, [])).toHaveProperty('capacity'); expect(errorsOf('agent', { name: 'A', email: 'bad', phone: '12', password: 'x' }, [])).toEqual(expect.objectContaining({ email: expect.any(String), phone: expect.any(String), password: expect.any(String) }));
  expect(Object.keys(agentErrors({ matchMode: 'both', days: 100, academicyear: 'y' }))).toEqual(['name', 'configid', 'subject', 'body', 'days', 'programcode']); expect(Object.keys(mailboxErrors({ username: 'x', imapHost: 'localhost', imapPort: 0, smtpPort: 465 }))).toEqual(['name', 'username', 'imapHost', 'imapPort', 'password']);
});
