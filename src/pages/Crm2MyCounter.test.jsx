import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import ep1 from '../api/ep1';
import { MyCounterCard, MyCounterFlow } from './Crm2MyCounter';

jest.mock('../api/ep1', () => ({ get: jest.fn(), post: jest.fn() }));
jest.mock('./global1', () => ({ token: 't' }));
const counters = [{ _id: 'c1', number: 'A1', building: 'Main', floor: '1', active: 'Yes' }, { _id: 'c2', number: 'B7', building: 'Annex', floor: '2', active: 'Yes' }];
let booked, today;
beforeEach(() => {
  jest.clearAllMocks(); booked = null; today = '2026-12-22';
  ep1.get.mockImplementation(async (url, { params }) => ({ data: { day: params.day || today, today, data: [{ _id: 'l1', program: 'BBA', programcode: 'BBA', level: 1, title: 'Reception', counters, booked, waiting: 3, serving: 1 }] } }));
  ep1.post.mockImplementation(async (url, body) => { booked = counters.find(c => c._id === body.counterid); return { data: { message: 'Counter saved' } }; });
});
const flow = () => render(<MemoryRouter><MyCounterFlow rootCrumb={['Lead funnel', () => {}]} /></MemoryRouter>);

test('card shows today, the missing counter and opens the screen', async () => {
  const onOpen = jest.fn(); render(<MyCounterCard onOpen={onOpen} />);
  const card = screen.getByRole('button', { name: 'Select queue counter' });
  expect(await within(card).findByText('1 level without a counter today')).toBeInTheDocument(); expect(within(card).getByText('waiting').previousSibling).toHaveTextContent('3');
  fireEvent.click(card); expect(onOpen).toHaveBeenCalled();
});
test('books a counter in the popup for the chosen day and shows it', async () => {
  flow(); fireEvent.change(await screen.findByLabelText('Day'), { target: { value: '2026-12-25' } });
  await waitFor(() => expect(ep1.get.mock.calls.at(-1)[1].params).toEqual({ day: '2026-12-25' }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Select counter for BBA level 1' })).toBeEnabled()); fireEvent.click(screen.getByRole('button', { name: 'Select counter for BBA level 1' }));
  const dialog = within(await screen.findByRole('dialog')), save = dialog.getByRole('button', { name: 'Save counter' }); expect(save).toBeDisabled();
  fireEvent.mouseDown(dialog.getByLabelText('Building')); fireEvent.click(await screen.findByRole('option', { name: 'Annex' })); expect(dialog.queryByRole('radio', { name: 'Counter A1' })).toBeNull();
  fireEvent.click(dialog.getByRole('radio', { name: 'Counter B7' })); fireEvent.click(save);
  await waitFor(() => expect(ep1.post).toHaveBeenCalledWith('/api/v2/crm2-campus-queue/book-counter', { levelid: 'l1', day: '2026-12-25', counterid: 'c2' }, expect.anything()));
  expect(await screen.findByText('Counter B7')).toBeInTheDocument();
});
test('a refused change stays in the popup; past days are view only', async () => {
  booked = counters[0]; ep1.post.mockRejectedValue({ response: { status: 400, data: { message: 'Complete your token before changing counters' } } });
  flow(); fireEvent.click(await screen.findByRole('button', { name: 'Change counter for BBA level 1' }));
  const dialog = within(await screen.findByRole('dialog')); fireEvent.click(dialog.getByRole('radio', { name: 'Counter B7' })); fireEvent.click(dialog.getByRole('button', { name: 'Save counter' }));
  expect(await dialog.findByText('Complete your token before changing counters')).toBeInTheDocument();
  fireEvent.click(dialog.getByRole('button', { name: 'Cancel' })); await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  fireEvent.change(screen.getByLabelText('Day'), { target: { value: '2026-12-01' } });
  expect(await screen.findByText(/This day is over/)).toBeInTheDocument(); expect(screen.queryByRole('button', { name: /Change counter/ })).toBeNull();
});
