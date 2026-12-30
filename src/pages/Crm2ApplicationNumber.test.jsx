import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import ep1 from '../api/ep1';
import ApplicationNumberCard, { example, numberErrors } from './Crm2ApplicationNumber';
import { emailErrors } from './Crm2FormEmails';
jest.mock('../api/ep1', () => { const fn = jest.fn(); fn.get = jest.fn(); fn.post = jest.fn(); return fn; });
jest.mock('./global1', () => ({ colid: 7, token: 't', user: 'admin@example.com' }));
const data = { on: false, format: '', digits: 5, reset: 'ay', next: { ay: { '2027-28': 1, '2026-27': 8 }, year: 1, month: 1, never: 1 }, years: ['2027-28', '2026-27'], year: '2027-28' };
beforeEach(() => { ep1.get.mockReset().mockResolvedValue({ data: { data } }); ep1.post.mockReset().mockResolvedValue({ data: {} }); });
test('format rules match the server', () => {
  const d = { format: 'APP/{AY}/{NO}', digits: 5, reset: 'ay', next: '1' }; expect(numberErrors(d)).toEqual({}); expect(example(d, 7)).toBe('APP/2027-28/00007');
  for (const o of [{ format: '{AY}{NO}' }, { format: 'A-{NO}' }, { format: 'A' }, { format: '{X}-{NO}' }, { format: 'A-{NO}', reset: 'month' }]) expect(numberErrors({ ...d, ...o }).format).toBeTruthy(); expect(numberErrors({ ...d, next: '0' }).next).toBeTruthy();
  expect(emailErrors({ fields: { password: 'Password' } }, { on: true, subject: 'Your {{password}}', body: '{{password}}' })).toEqual({ subject: 'Do not put the password in the subject' });
});
test('the card opens the settings; wrong formats stop saving; the next number goes with its year', async () => {
  const onSaved = jest.fn(); render(<ApplicationNumberCard onSaved={onSaved} />); fireEvent.click(await screen.findByRole('button', { name: 'Set the application number' }));
  expect(await screen.findByTestId('next-number')).toHaveTextContent('APP/2027-28/00001'); const format = screen.getByLabelText('Format');
  fireEvent.change(format, { target: { value: 'APP-{NO}' } }); expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled(); fireEvent.change(format, { target: { value: 'ADM/{AY}/{NO}' } });
  fireEvent.mouseDown(screen.getByLabelText('Academic year')); fireEvent.click(await screen.findByRole('option', { name: '2026-27' })); expect(screen.getByTestId('next-number')).toHaveTextContent('ADM/2026-27/00008');
  fireEvent.change(screen.getByLabelText('Next number'), { target: { value: '50' } }); fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(onSaved).toHaveBeenCalledWith('Application number format saved')); expect(ep1.post.mock.calls[0][1]).toEqual({ on: true, format: 'ADM/{AY}/{NO}', digits: 5, reset: 'ay', next: 50, academicyear: '2026-27' });
});
