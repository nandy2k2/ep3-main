import React, { useState } from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import ep1 from '../api/ep1';
import { CampusVisitCard, CampusVisitDashboard, SCREENS } from './Crm2CampusVisit';

jest.mock('../api/ep1', () => ({ get: jest.fn(), post: jest.fn() }));
jest.mock('./global1', () => ({ colid: 30, token: 't', user: 'admin@x' }));
jest.mock('./MenuPageShell', () => ({ children }) => <div>{children}</div>);
jest.mock('./Crm2ProgramPages', () => ({ ProgramChoice: ({ title, onChange }) => <button type="button" onClick={() => onChange(title === 'Campus counsellor' ? { _id: 'u9', name: 'New Person', email: 'n@x' } : title === 'Lead' ? { _id: 'lead1', name: 'Asha' } : { program: 'BBA', programcode: 'BBA' })}>{title}</button> }));
jest.mock('qrcode', () => ({ toDataURL: () => Promise.resolve('data:image/png;base64,x') }));

let access;
const data = () => ({ day: '2026-12-22', today: '2026-12-22', access, queue: { issued: 3, Waiting: 2, Serving: 0, Completed: 1, programs: [{ programcode: 'BBA', program: 'BBA', Waiting: 2, Serving: 0, Completed: 1 }] },
  levels: { active: 4, inactive: 0, programs: 2, unassigned: 1 }, counters: null, bookings: { booked: 1, notBooked: 3 }, forms: { active: 1, inactive: 0 }, tokens: [{ _id: 't1', lead: 'Asha', status: 'Waiting' }, { _id: 't2', lead: 'Ravi', status: 'Completed' }] });
const setup = { fields: ['name', 'email', 'phone', 'city'], sources: [{ name: 'Visit' }], utmsources: [{ name: 'Campus' }], forms: [{ _id: 'f1', key: 'k', colid: 30, title: 'Open day', source: 'Visit', utmsource: 'Campus', fields: ['name', 'email', 'phone'], active: true }] };
beforeEach(() => {
  jest.clearAllMocks(); access = Object.fromEntries(Object.keys(SCREENS).map(k => [k, k !== 'counters']));
  ep1.get.mockImplementation(async url => ({ data: url.endsWith('/dashboard') ? data() : url.endsWith('/setup') ? setup : { data: [] } })); ep1.post.mockResolvedValue({ data: {} });
});
function Host({ start = '' }) { const [s, set] = useState(start); return <CampusVisitDashboard crumbs={[['Form setup', () => {}]]} screen={s} onScreen={set} />; }

test('card shows today and opens the dashboard', async () => {
  const onOpen = jest.fn(); render(<CampusVisitCard onOpen={onOpen} />);
  const card = screen.getByRole('button', { name: 'Campus visit form' });
  expect((await within(card).findByText('waiting')).previousSibling).toHaveTextContent('2'); expect(within(card).queryByText(/walk-in/i)).toBeNull(); fireEvent.click(card); expect(onOpen).toHaveBeenCalled();
});
test('every queue screen has a card except Select queue counter; cards open screens and respect access', async () => {
  render(<Host />);
  expect(await screen.findByText('1 without a counsellor')).toBeInTheDocument();
  for (const s of Object.values(SCREENS)) expect(screen.getByRole('button', { name: s.title })).toBeInTheDocument();
  for (const gone of [/Select queue counter/i, /walk-in/i, /^Queue counsellor$/i]) expect(screen.queryByText(gone)).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Queue counter master' })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'Campus queue' }));
  expect(within(await screen.findByRole('region', { name: 'Completed' })).getByText('Ravi')).toBeInTheDocument(); expect(within(screen.getByRole('region', { name: 'Waiting' })).getByText('Asha')).toBeInTheDocument();
  const gets = ep1.get.mock.calls.length; fireEvent.change(screen.getByLabelText('Search token, visitor or counter'), { target: { value: 'ash' } });
  await waitFor(() => expect(screen.queryByText('Ravi')).toBeNull()); expect(screen.getByText('Asha')).toBeInTheDocument(); expect(ep1.get.mock.calls.length).toBe(gets);
});
test('a screen opened by link without access shows a message, not the screen', async () => {
  render(<Host start="counters" />); expect(await screen.findByText(/You do not have access to this page/)).toBeInTheDocument();
});
test('visit form popup validates, refuses a repeated title and saves as a campus form', async () => {
  render(<Host start="forms" />);
  fireEvent.click(await screen.findByRole('button', { name: 'Edit Open day' })); fireEvent.click(screen.getByRole('button', { name: 'Cancel' })); await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  fireEvent.click(screen.getByRole('button', { name: 'New campus visit form' }));
  const dialog = within(await screen.findByRole('dialog')), save = () => fireEvent.click(dialog.getByRole('button', { name: 'Save form' }));
  save(); expect(dialog.getByText('Enter the form title')).toBeInTheDocument(); expect(dialog.getByText('Choose a source')).toBeInTheDocument();
  const gets = ep1.get.mock.calls.length; fireEvent.change(dialog.getByLabelText('Form title *'), { target: { value: 'open DAY' } }); expect(dialog.getByText('Another campus visit form has this title')).toBeInTheDocument(); expect(ep1.get.mock.calls.length).toBe(gets);
  fireEvent.change(dialog.getByLabelText('Form title *'), { target: { value: 'Reception' } });
  for (const [label, option] of [['Source *', 'Visit'], ['UTM source *', 'Campus']]) { fireEvent.mouseDown(dialog.getByLabelText(label)); fireEvent.click(await screen.findByRole('option', { name: option })); }
  expect(ep1.post).not.toHaveBeenCalled(); save();
  await waitFor(() => expect(ep1.post).toHaveBeenCalledWith('/api/v2/crm2-lead-forms/save', expect.objectContaining({ title: 'Reception', source: 'Visit', utmsource: 'Campus', active: true, campus: true, fields: ['name', 'email', 'phone'] }), expect.anything()));
});

const LEVELS = [{ _id: 'l1', program: 'BBA', programcode: 'BBA', level: 1, title: 'Reception', active: 'Yes', campuscounselorid: 'u1', campuscounselor: 'Ann Roy', campuscounseloremail: 'ann@x' }, { _id: 'l2', program: 'BBA', programcode: 'BBA', level: 2, title: 'Counselling', active: 'Yes', campuscounselorid: null }];
const serve = map => ep1.get.mockImplementation(async url => { const key = Object.keys(map).find(k => url.endsWith(k)); return { data: key ? map[key] : url.endsWith('/dashboard') ? data() : { data: [] } }; });
const root = '/api/v2/crm2-campus-queue';

test('levels: program journey, next step number, duplicate step refused, counsellor assigned', async () => {
  serve({ '/levels': { data: LEVELS } }); render(<Host start="levels" />);
  expect(await screen.findByText('Ann Roy')).toBeInTheDocument(); expect(screen.getByText('1 without a counsellor')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Add step to BBA' }));
  let dialog = within(await screen.findByRole('dialog')); const level = dialog.getByLabelText('Step number *'); expect(level).toHaveValue(3);
  fireEvent.change(level, { target: { value: '2' } }); expect(dialog.getByText('Step 2 already exists for this program')).toBeInTheDocument();
  fireEvent.click(dialog.getByRole('button', { name: 'Save step' })); expect(dialog.getByText('Enter what happens at this step')).toBeInTheDocument(); expect(ep1.post).not.toHaveBeenCalled();
  fireEvent.change(level, { target: { value: '3' } }); fireEvent.change(dialog.getByLabelText('Title *'), { target: { value: 'Fees' } }); fireEvent.click(dialog.getByRole('button', { name: 'Save step' }));
  await waitFor(() => expect(ep1.post).toHaveBeenCalledWith(`${root}/levels`, expect.objectContaining({ level: 3, title: 'Fees', active: 'Yes', programcode: 'BBA' }), expect.anything()));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  fireEvent.click(screen.getByRole('button', { name: 'Need a counsellor (1)' })); expect(screen.queryByText('Ann Roy')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Assign counsellor for BBA step 2' })); dialog = within(await screen.findByRole('dialog')); expect(dialog.getByRole('button', { name: 'Save counsellor' })).toBeDisabled();
  fireEvent.click(dialog.getByRole('button', { name: 'Campus counsellor' })); fireEvent.click(dialog.getByRole('button', { name: 'Save counsellor' }));
  await waitFor(() => expect(ep1.post).toHaveBeenCalledWith(`${root}/levels/l2/counsellor`, { userid: 'u9' }, expect.anything()));
});
test('counters: grouped by step, missing ones flagged, repeated number refused, server errors stay in the popup', async () => {
  access.counters = true; serve({ '/counter-master': { levels: LEVELS, counters: [{ _id: 'c1', levelid: 'l1', number: 'A1', building: 'Main', floor: '1', active: 'Yes' }] } }); render(<Host start="counters" />);
  expect(await screen.findByText('Main · Floor 1')).toBeInTheDocument(); expect(screen.getByText('No active counter')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Add counter to BBA step 1' })); const dialog = within(await screen.findByRole('dialog')), number = dialog.getByLabelText('Counter number *');
  fireEvent.change(number, { target: { value: 'a1' } }); expect(dialog.getByText('This step already has a counter with this number')).toBeInTheDocument();
  fireEvent.click(dialog.getByRole('button', { name: 'Save counter' })); expect(ep1.post).not.toHaveBeenCalled();
  ep1.post.mockRejectedValueOnce({ response: { status: 400, data: { message: 'Level not found' } } }); fireEvent.change(number, { target: { value: 'A2' } }); fireEvent.click(dialog.getByRole('button', { name: 'Save counter' })); expect(await dialog.findByText('Level not found')).toBeInTheDocument();
  fireEvent.click(dialog.getByRole('button', { name: 'Save counter' })); await waitFor(() => expect(ep1.post).toHaveBeenLastCalledWith(`${root}/counter-master`, expect.objectContaining({ levelid: 'l1', number: 'A2', active: 'Yes' }), expect.anything()));
});
test('bookings: shows booked and unbooked steps and moves by day', async () => {
  serve({ '/counter-admin': { data: [{ _id: 'b1', program: 'BBA', programcode: 'BBA', level: 1, title: 'Reception', counter: 'A1', user: 'Ann Roy' }], missing: [{ _id: 'l2', program: 'BBA', programcode: 'BBA', level: 2, title: 'Counselling', user: 'Raj Sen' }] } }); render(<Host start="bookings" />);
  expect(await screen.findByText('Ann Roy')).toBeInTheDocument(); expect(screen.getByText('No counter booked')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Not booked (1)' })); expect(screen.queryByText('Ann Roy')).toBeNull(); expect(screen.getByText('Raj Sen')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Next day' })); await waitFor(() => expect(ep1.get).toHaveBeenLastCalledWith(`${root}/counter-admin`, expect.objectContaining({ params: { day: '2026-12-23' } })));
});
test('generates a token ticket, and a display link with a live preview', async () => {
  serve({ '/public-display': { program: 'BBA', data: [{ number: 7, level: 1, title: 'Reception', counter: 'A1', status: 'Serving' }] } });
  ep1.post.mockResolvedValueOnce({ data: { data: { number: 12, program: 'BBA', level: 1, lead: 'Asha' } } }).mockResolvedValueOnce({ data: { colid: 30, programcode: 'BBA', permission: 'signed' } });
  const view = render(<Host start="tokens" />); fireEvent.click(await screen.findByRole('button', { name: 'Generate token' }));
  const dialog = within(await screen.findByRole('dialog')); expect(dialog.getByRole('button', { name: 'Generate token' })).toBeDisabled(); fireEvent.click(dialog.getByRole('button', { name: 'Program' })); fireEvent.click(dialog.getByRole('button', { name: 'Lead' })); fireEvent.click(dialog.getByRole('button', { name: 'Generate token' }));
  expect(await dialog.findByText('12')).toBeInTheDocument(); expect(ep1.post).toHaveBeenCalledWith(`${root}/tokens`, { programcode: 'BBA', leadid: 'lead1' }, expect.anything()); view.unmount();
  render(<Host start="display" />); fireEvent.click(await screen.findByRole('button', { name: 'Program' })); fireEvent.click(screen.getByRole('button', { name: 'Generate display link' }));
  expect((await screen.findByRole('link', { name: 'Open display' })).href).toContain('permission=signed'); expect(within(await screen.findByRole('table', { name: 'Campus queue' })).getByText('A1')).toBeInTheDocument();
});
