import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import ep1 from '../api/ep1';
import PdfColoursCard, { LAYOUT, PdfColoursPopup, RECEIPT_SCHEMES, SCHEMES, colourErrors, hexOf, layoutErrors } from './Crm2PdfColours';
jest.mock('../api/ep1', () => { const fn = jest.fn(); fn.get = jest.fn(); fn.post = jest.fn(); return fn; });
jest.mock('./global1', () => ({ colid: 7, token: 't', user: 'admin@example.com' }));
const original = SCHEMES[0][1], slip = RECEIPT_SCHEMES[0][1], data = { colours: original, original, receipt: { colours: slip, original: slip, layout: LAYOUT }, saved: false, institution: { name: 'Demo College', address: 'Pune' } };
beforeEach(() => { ep1.get.mockReset().mockResolvedValue({ data: { data } }); ep1.post.mockReset().mockResolvedValue({ data: {} }); });
test('ready colours are readable, and the rules match the server', () => {
  RECEIPT_SCHEMES.forEach(([name, c]) => expect([name, colourErrors(c, 'receipt')]).toEqual([name, {}])); expect(Object.keys(colourErrors({ ...slip, total: '#eee' }, 'receipt'))).toEqual(['total']);
  SCHEMES.forEach(([name, c]) => expect([name, colourErrors(c)]).toEqual([name, {}])); expect(hexOf('0AF')).toBe('#00aaff'); expect(hexOf('red')).toBe('');
  expect(Object.keys(colourErrors({ ...original, value: '#eee', sectiontext: '#4338ca', label: '' }))).toEqual(['label', 'sectiontext', 'value']);
});
test('choose a ready colour, change one, wrong ones stop saving', async () => {
  const onSaved = jest.fn(); render(<PdfColoursCard onSaved={onSaved} />); expect(await screen.findAllByText('Original')).toHaveLength(2); fireEvent.click(screen.getByRole('button', { name: 'Set the form and receipt design' }));
  expect(await screen.findByTestId('pdf-sheet')).toHaveTextContent('Demo College'); fireEvent.click(screen.getByRole('button', { name: 'Maroon' })); expect(screen.getByLabelText('Section heading code')).toHaveValue('#9f1239');
  const code = screen.getByLabelText('Answers code'); fireEvent.change(code, { target: { value: '#fff' } }); expect(screen.getByRole('alert')).toHaveTextContent('Too light'); expect(screen.getByRole('button', { name: 'Save design' })).toBeDisabled(); expect(screen.getByRole('button', { name: 'Open sample PDF' })).toBeDisabled();
  fireEvent.change(screen.getByLabelText('Answers colour'), { target: { value: '#123456' } }); fireEvent.click(screen.getByRole('button', { name: 'Save design' }));
  await waitFor(() => expect(onSaved).toHaveBeenCalledWith('Form PDF colours saved')); expect(ep1.post.mock.calls[0].slice(0, 2)).toEqual(['/api/v2/crm2-form-setup/pdf-colours', { colours: { ...SCHEMES[3][1], value: '#123456' } }]);
});
test('a refused save keeps the popup open; original colours come back', async () => {
  ep1.post.mockRejectedValue({ response: { data: { message: 'No access' } } }); render(<PdfColoursCard />); fireEvent.click(await screen.findByRole('button', { name: 'Set the form and receipt design' })); fireEvent.click(await screen.findByRole('button', { name: 'Ocean' })); fireEvent.click(screen.getByRole('button', { name: 'Save design' }));
  expect(await screen.findByText('No access')).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'Original colours' })); expect(screen.getByLabelText('Section heading code')).toHaveValue('#4338ca');
});
test('the fees receipt has its own tab; both changed sets are saved together, a wrong one stops the save', async () => {
  const onSaved = jest.fn(); render(<PdfColoursPopup kind="receipt" onSaved={onSaved} onClose={jest.fn()} />); expect(await screen.findByTestId('receipt-sheet')).toHaveTextContent('Demo College'); expect(screen.queryByLabelText('Section heading code')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Maroon' })); fireEvent.change(screen.getByLabelText('Total paid code'), { target: { value: '#fafafa' } }); fireEvent.click(screen.getByRole('tab', { name: 'Application form' }));
  expect(screen.getByTestId('pdf-sheet')).toBeInTheDocument(); expect(screen.getByLabelText('Section heading code')).toHaveValue('#4338ca'); expect(screen.getByRole('button', { name: 'Save design' })).toBeDisabled(); fireEvent.click(screen.getByRole('button', { name: 'Ocean' }));
  fireEvent.click(screen.getByRole('tab', { name: 'Fees receipt (needs correction)' })); fireEvent.change(screen.getByLabelText('Total paid code'), { target: { value: '#123456' } });
  ep1.post.mockRejectedValueOnce({ response: { data: { message: 'Busy' } } }); fireEvent.click(screen.getByRole('button', { name: 'Open sample PDF' })); expect(await screen.findByText('Busy')).toBeInTheDocument(); const mine = { ...RECEIPT_SCHEMES[4][1], total: '#123456' }; expect(ep1.post.mock.calls[0][1]).toEqual({ kind: 'receipt', colours: mine, layout: LAYOUT });
  fireEvent.click(screen.getByRole('button', { name: 'Save design' })); await waitFor(() => expect(onSaved).toHaveBeenCalledWith('Form and receipt design saved')); expect(ep1.post.mock.calls[1][1]).toEqual({ colours: SCHEMES[1][1], receipt: mine });
});
test('receipt logo, header and footer: shown at once, checked, and saved alone', async () => {
  expect(layoutErrors(LAYOUT)).toEqual({}); expect(Object.keys(layoutErrors({ ...LAYOUT, logo: 'link', logolink: 'http://x.in/a.png', header: 'शुल्क', footer: '1\n2\n3\n4\n5' }))).toEqual(['logolink', 'header', 'footer']);
  const onSaved = jest.fn(); render(<PdfColoursPopup kind="receipt" onSaved={onSaved} onClose={jest.fn()} />); const sheet = await screen.findByTestId('receipt-sheet'); expect(screen.getByText(/No logo is saved/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Logo link' })); expect(screen.getByText('Enter the logo link')).toBeInTheDocument(); expect(screen.getByRole('button', { name: 'Save design' })).toBeDisabled(); fireEvent.change(screen.getByLabelText(/Logo link \*/), { target: { value: 'https://x.in/a.png' } });
  expect(screen.getByAltText('Logo')).toHaveAttribute('src', 'https://x.in/a.png'); fireEvent.click(screen.getByRole('button', { name: 'Right' })); fireEvent.click(screen.getByRole('button', { name: 'Large' })); expect(screen.getByTestId('receipt-head')).toHaveAttribute('data-position', 'right');
  fireEvent.click(screen.getByLabelText('Show the institution name and address')); expect(sheet).not.toHaveTextContent('Demo College'); fireEvent.change(screen.getByLabelText('Header text'), { target: { value: 'GST 27' } }); fireEvent.change(screen.getByLabelText('Footer text'), { target: { value: 'Not refundable' } }); expect(sheet).toHaveTextContent(/GST 27.*Not refundable/); expect(ep1.get).toHaveBeenCalledTimes(1);
  ep1.post.mockRejectedValueOnce({ response: { data: { message: 'Fees receipt: no picture', errors: { layout: { logolink: 'This link does not open a picture' } } } } }); fireEvent.click(screen.getByRole('button', { name: 'Save design' })); expect(await screen.findByText('This link does not open a picture')).toBeInTheDocument();
  fireEvent.error(screen.getByAltText('Logo')); expect(sheet).toHaveTextContent('Demo College'); fireEvent.click(screen.getByRole('button', { name: 'Save design' })); await waitFor(() => expect(onSaved).toHaveBeenCalledWith('Fees receipt design saved')); expect(ep1.post.mock.calls[1][1]).toEqual({ layout: { logo: 'link', logolink: 'https://x.in/a.png', position: 'right', size: 'large', showname: false, header: 'GST 27', footer: 'Not refundable' } });
});
