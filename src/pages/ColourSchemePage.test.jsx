import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import ep1 from '../api/ep1';
import ColourSchemePage, { PARTS, schemeFrom } from './ColourSchemePage';
import { defaultColourScheme } from '../utils/colourScheme';
import { SECTIONS, sectionErrors } from '../utils/colourSkin';
jest.mock('../api/ep1', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
jest.mock('./global1', () => ({ __esModule: true, default: { colid: 7, token: 't' } }));
jest.mock('./MenuPageShell', () => ({ children }) => <div>{children}</div>);
jest.setTimeout(30000);
beforeEach(() => { localStorage.clear(); ep1.get.mockResolvedValue({ data: { data: null } }); ep1.post.mockImplementation(async (u, body) => ({ data: { data: { ...defaultColourScheme, ...body } } })); });
afterEach(() => jest.clearAllMocks());
const ready = async () => { render(<ColourSchemePage />); await waitFor(() => expect(screen.queryByRole('progressbar')).toBeNull()); };
test('every ready scheme can be read in every section', () => {
  for (const [a, b] of [['#1d4ed8', '#4f46e5'], ['#ffff00', '#00ffff'], ['#000000', '#ffffff'], ['#c2410c', '#b45309']]) { const s = schemeFrom('x', a, b); for (const p of SECTIONS) expect(sectionErrors(p, s)).toEqual({}); for (const p of PARTS) for (const f of p.fields) expect(s[f[0]]).toMatch(/^#[0-9a-f]{6}$/i); }
});
test('a card opens its colours, bad ones cannot be saved, and only that part is sent', async () => {
  await ready(); for (const p of PARTS) expect(screen.getByLabelText(`${p.title}: change colours`)).toBeTruthy();
  fireEvent.click(screen.getByLabelText('Fees receipts: change colours'));
  const d = within(screen.getByRole('dialog')), save = d.getByRole('button', { name: 'Save and apply' }), field = d.getByLabelText('Table heading background');
  fireEvent.change(field, { target: { value: 'blue' } }); expect(d.getByText('Write the colour like #1d4ed8')).toBeTruthy(); expect(save.disabled).toBe(true);
  fireEvent.change(field, { target: { value: '#ffffff' } }); expect(d.getByText('Hard to read on table heading background')).toBeTruthy();
  fireEvent.change(field, { target: { value: '#123456' } }); fireEvent.click(save); await screen.findByText('Fees receipts colours saved');
  const [url, body, config] = ep1.post.mock.calls[0]; expect(url).toBe('/api/v2/colour-scheme'); expect(body.receiptOn).toBe(true); expect(body.receiptHeadBg).toBe('#123456'); expect(Object.keys(body)).toHaveLength(7); expect(config.headers.Authorization).toBe('Bearer t');
  expect(document.documentElement.getAttribute('data-campus-receipt')).toBe('on');
});
test('a server refusal stays in the popup', async () => {
  ep1.post.mockRejectedValueOnce({ response: { status: 403, data: { message: 'You do not have access' } } });
  await ready(); fireEvent.click(screen.getByLabelText('Tables: change colours')); fireEvent.click(screen.getByRole('button', { name: 'Save and apply' })); expect(await screen.findByText('You do not have access')).toBeTruthy(); expect(screen.getByRole('dialog')).toBeTruthy();
});
test('a ready scheme and the starting colours change everything after a confirmation', async () => {
  await ready(); fireEvent.click(screen.getByLabelText('Use Emerald')); expect(ep1.post).not.toHaveBeenCalled(); fireEvent.click(screen.getByRole('button', { name: 'Use everywhere' })); await screen.findByText('Emerald is now used everywhere');
  expect(ep1.post.mock.calls[0][1]).toMatchObject({ name: 'Emerald', bannerOn: true, formOn: true, leadOn: true, printOn: true });
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull()); fireEvent.click(screen.getByRole('button', { name: 'Starting colours' })); fireEvent.click(await screen.findByRole('button', { name: 'Use starting colours' })); await screen.findByText('The starting colours are back');
  expect(ep1.post.mock.calls[1][1]).toMatchObject({ bannerOn: false, printOn: false });
});
