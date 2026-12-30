import React, { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import EmailColoursTile, { EMAIL_ORIGINAL, EMAIL_SCHEMES, emailColourErrors } from './EmailColours';
jest.mock('../api/ep1', () => { const fn = jest.fn(); fn.get = jest.fn(); fn.post = jest.fn(); return fn; });
jest.mock('./global1', () => ({ colid: 7, token: 't' }));
const used = jest.fn();
const Host = p => { const [v, setV] = useState(null); return <EmailColoursTile value={v} onChange={(c, all) => { used(c, all); setV(c); }} {...p} />; };
beforeEach(() => used.mockReset());
test('every ready colour is easy to read', () => { EMAIL_SCHEMES.forEach(([n, c]) => expect([n, emailColourErrors(c)]).toEqual([n, {}])); expect(Object.keys(emailColourErrors({ ...EMAIL_ORIGINAL, page: 'x', text: '#fff' }))).toEqual(['page', 'text']); });
test('choose, correct, use for all, and go back to the original', () => {
  render(<Host all="Use for all five" />); expect(screen.getByText('Email colours: Original')).toBeInTheDocument(); const open = () => fireEvent.click(screen.getByRole('button', { name: 'Change email colours' }));
  open(); fireEvent.click(screen.getByRole('button', { name: 'Maroon' })); fireEvent.change(screen.getByLabelText('Message text code'), { target: { value: '#ffffff' } }); expect(screen.getByRole('alert')).toHaveTextContent('Hard to read on: message background'); expect(screen.getByRole('button', { name: 'Use these colours' })).toBeDisabled();
  fireEvent.change(screen.getByLabelText('Message text colour'), { target: { value: '#111827' } }); fireEvent.click(screen.getByLabelText('Use for all five')); fireEvent.click(screen.getByRole('button', { name: 'Use these colours' }));
  expect(used).toHaveBeenLastCalledWith({ ...EMAIL_SCHEMES[3][1], text: '#111827' }, true); expect(screen.getByText('Email colours: My colours')).toBeInTheDocument();
});
test('the original look is kept as no choice', () => { render(<Host />); fireEvent.click(screen.getByRole('button', { name: 'Change email colours' })); fireEvent.click(screen.getByRole('button', { name: 'Ocean' })); fireEvent.click(screen.getByRole('button', { name: 'Original colours' })); fireEvent.click(screen.getByRole('button', { name: 'Use these colours' })); expect(used).toHaveBeenLastCalledWith(null, false); });
