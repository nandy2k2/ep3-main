import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ep1 from '../api/ep1';
import MenuAccessControlPage from './MenuAccessControlPage';

jest.mock('../api/ep1', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
jest.setTimeout(60000);
test('every text box has room for its text, and path, role and order are on separate lines', async () => {
  ep1.get.mockImplementation(async url => ({ data: { data: url.includes('roles') ? ['Admin', 'Faculty'] : [] } }));
  const css = document.createElement('style'); css.textContent = 'input[type=text] { padding: 12px 20px; margin: 8px 0; box-sizing: border-box; }'; document.head.append(css);
  render(<MemoryRouter><MenuAccessControlPage embedded /></MemoryRouter>); await screen.findByText(/Showing 0 of 0/);
  for (const label of ['Display Group Name', 'Path']) { const s = getComputedStyle(screen.getByLabelText(label, { selector: 'input' })); expect(s.boxSizing).toBe('content-box'); expect(s.margin).toBe('0px'); expect(s.padding).toBe('16.5px 14px'); }
  const line = label => screen.getByLabelText(label, { selector: 'input' }).closest('.MuiFormControl-root').parentElement;
  expect(line('Order (optional)')).toBe(line('Group order (optional)')); expect(line('Order (optional)')).not.toBe(line('Path'));
  expect(getComputedStyle(line('Order (optional)')).display).toBe('grid');
  fireEvent.change(screen.getByLabelText('Display Group Name', { selector: 'input' }), { target: { value: 'My group' } }); expect(screen.getByLabelText('Display Group Name', { selector: 'input' }).value).toBe('My group'); css.remove();
});
