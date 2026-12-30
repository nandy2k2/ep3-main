import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import ep1 from '../api/ep1';
import PdfColoursCard, { SCHEMES, colourErrors, hexOf } from './Crm2PdfColours';
jest.mock('../api/ep1', () => { const fn = jest.fn(); fn.get = jest.fn(); fn.post = jest.fn(); return fn; });
jest.mock('./global1', () => ({ colid: 7, token: 't', user: 'admin@example.com' }));
const original = SCHEMES[0][1], data = { colours: original, original, saved: false, institution: { name: 'Demo College', address: 'Pune' } };
beforeEach(() => { ep1.get.mockReset().mockResolvedValue({ data: { data } }); ep1.post.mockReset().mockResolvedValue({ data: {} }); });
test('ready colours are readable, and the rules match the server', () => {
  SCHEMES.forEach(([name, c]) => expect([name, colourErrors(c)]).toEqual([name, {}])); expect(hexOf('0AF')).toBe('#00aaff'); expect(hexOf('red')).toBe('');
  expect(Object.keys(colourErrors({ ...original, value: '#eee', sectiontext: '#4338ca', label: '' }))).toEqual(['label', 'sectiontext', 'value']);
});
test('choose a ready colour, change one, wrong ones stop saving', async () => {
  const onSaved = jest.fn(); render(<PdfColoursCard onSaved={onSaved} />); expect(await screen.findByText('Original')).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'Set the form PDF colours' }));
  expect(await screen.findByTestId('pdf-sheet')).toHaveTextContent('Demo College'); fireEvent.click(screen.getByRole('button', { name: 'Maroon' })); expect(screen.getByLabelText('Section heading code')).toHaveValue('#9f1239');
  const code = screen.getByLabelText('Answers code'); fireEvent.change(code, { target: { value: '#fff' } }); expect(screen.getByRole('alert')).toHaveTextContent('Too light'); expect(screen.getByRole('button', { name: 'Save colours' })).toBeDisabled(); expect(screen.getByRole('button', { name: 'Open sample PDF' })).toBeDisabled();
  fireEvent.change(screen.getByLabelText('Answers colour'), { target: { value: '#123456' } }); fireEvent.click(screen.getByRole('button', { name: 'Save colours' }));
  await waitFor(() => expect(onSaved).toHaveBeenCalledWith('Form PDF colours saved')); expect(ep1.post.mock.calls[0].slice(0, 2)).toEqual(['/api/v2/crm2-form-setup/pdf-colours', { colours: { ...SCHEMES[3][1], value: '#123456' } }]);
});
test('a refused save keeps the popup open; original colours come back', async () => {
  ep1.post.mockRejectedValue({ response: { data: { message: 'No access' } } }); render(<PdfColoursCard />); fireEvent.click(await screen.findByRole('button', { name: 'Set the form PDF colours' })); fireEvent.click(await screen.findByRole('button', { name: 'Ocean' })); fireEvent.click(screen.getByRole('button', { name: 'Save colours' }));
  expect(await screen.findByText('No access')).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'Original colours' })); expect(screen.getByLabelText('Section heading code')).toHaveValue('#4338ca');
});
