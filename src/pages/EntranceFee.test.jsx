import React from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import ep1 from '../api/ep1';
import { FEES } from './AdmissionFeesDesk';
import { feePreview } from './FeeReceiptSettingsPage';
import FeeReceiptSettingsPage from './FeeReceiptSettingsPage';
import EmailHtmlEditor, { setWidth } from './EmailHtmlEditor';
import FormEmails from './Crm2FormEmails';
import { cleanHtml, dropSpot, fromText, movePicture, stepPicture } from './emailHtmlTools';
import templates from './onboardingTemplates.json';
jest.mock('../api/ep1', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn(), defaults: { baseURL: 'http://s' } } }));
jest.mock('react-router-dom', () => ({ useNavigate: () => jest.fn() }), { virtual: false });
const T = 'a'.repeat(32), img = `<img src="image:${T}" alt="Logo" width="200">`;
const part = () => ({ counter: [], terms: { on: false, title: 'Terms', text: '' }, student: { admissionyear: false, label: 'Admission year' }, number: { on: false, format: '', digits: 5, reset: 'fy' }, next: { fy: 1, year: 1, month: 1, never: 1 } });
const settings = own => ({ ...part(), ledger: [], fees: { application: { own: false, heading: '', ...part() }, provisional: { own: false, heading: '', ...part() }, entrance: { own, heading: '', ...part() } } });
beforeEach(() => jest.clearAllMocks());

test('the entrance test fee has its upload template and both extra columns', () => {
  expect(FEES['entrance-fee']).toMatchObject({ slug: 'entrance', active: true, description: true }); expect(Object.keys(templates['entrance-fee'].headers)).toEqual(['Academic Year', 'Program', 'Program Code', 'Amount', 'Active', 'Description']);
  expect(feePreview('entrance', { heading: 'Test <b>', terms: null })).toMatch(/test &lt;b&gt;/i);
});
test('an admission receipt follows the fees receipt or gets its own settings', async () => {
  ep1.get.mockResolvedValue({ data: settings(false) }); ep1.post.mockResolvedValue({ data: { data: settings(true) } }); render(<FeeReceiptSettingsPage embedded />);
  fireEvent.click(await screen.findByLabelText('Change Entrance test fee receipt')); const box = within(await screen.findByRole('dialog'));
  expect(box.getByRole('radio', { name: 'Use the Fees receipt settings' })).toHaveAttribute('aria-checked', 'true'); expect(box.queryByLabelText('Change columns')).toBeNull();
  fireEvent.click(box.getByRole('radio', { name: 'Own settings' })); await waitFor(() => expect(ep1.post.mock.calls[0][1]).toEqual({ part: 'own', value: true, scope: 'entrance' })); await box.findByLabelText('Change columns');
  fireEvent.click(box.getByLabelText('Change receipt number')); expect(await screen.findByDisplayValue('ENT/{FY}/{NO}')).toBeInTheDocument();
});
test('pictures move between paragraphs and into table cells, and keep their link', () => {
  const box = document.createElement('div'); box.innerHTML = `<p>One</p><p style="text-align:center"><a href="https://x.in">${img}</a></p><p>Two</p><table><tbody><tr><td><br></td></tr></tbody></table>`; document.body.append(box); const pic = box.querySelector('img');
  expect(stepPicture(box, pic, -1)).toBe(true); expect(box.firstChild.innerHTML).toContain('https://x.in'); expect(box.firstChild.style.textAlign).toBe('center'); expect(stepPicture(box, pic, -1)).toBe(false);
  const td = box.querySelector('td'); expect(movePicture(box, pic, { host: td, ref: td.firstChild })).toBe(true); expect(td.querySelectorAll('img')).toHaveLength(1); expect(td.querySelector('br')).toBeNull(); expect(box.children).toHaveLength(3);
  const p = box.querySelector('p'); p.innerHTML = `Hi ${img} there`; const inline = p.querySelector('img'); expect(movePicture(box, inline, { host: box, ref: null })).toBe(true); expect(p.textContent).toBe('Hi  there'); expect(box.lastChild.querySelector('img')).toBe(inline);
  expect(dropSpot(box, 5, 5).host).toBe(box); expect(setWidth(inline, 312.4)).toBe('312'); expect(setWidth(inline, 9999)).toBe('100%'); expect(setWidth(inline, 1)).toBe('24'); expect(cleanHtml(box.innerHTML)).toContain('width="24"'); box.remove();
});
test('a picked image shows sizes, resizes by dragging a corner and can be undone', async () => {
  const onChange = jest.fn(), event = { id: 'welcome', fields: { name: 'N', loginlink: 'L', applicationlink: 'A' }, body: '' }; render(<EmailHtmlEditor value={`<p>Hi</p><p>${img}</p>`} event={event} base="http://s" onChange={onChange} onFocus={() => {}} onUpload={jest.fn()} />);
  const box = screen.getByRole('textbox', { name: 'Message' }), pic = box.querySelector('img'); pic.getBoundingClientRect = () => ({ left: 0, top: 0, width: Number(pic.getAttribute('width')), height: 50, right: 200, bottom: 50 }); fireEvent.click(pic);
  const corner = await screen.findByLabelText('Resize from the bottom right'); fireEvent.pointerDown(corner, { clientX: 200, pointerId: 1 }); fireEvent(corner, new MouseEvent('pointermove', { bubbles: true, clientX: 260 })); fireEvent(corner, new MouseEvent('pointerup', { bubbles: true }));
  await waitFor(() => expect(onChange).toHaveBeenCalled()); expect(onChange.mock.calls.at(-1)[0]).toContain('width='); expect(onChange.mock.calls.at(-1)[0]).not.toContain('slider');
  fireEvent.click(screen.getByLabelText('Small image')); expect(onChange.mock.calls.at(-1)[0]).toContain('width="120"'); fireEvent.click(screen.getByRole('button', { name: 'Undo' })); expect(onChange.mock.calls.at(-1)[0]).not.toContain('width="120"'); expect(screen.queryByLabelText('Image tools')).toBeNull();
  fireEvent.click(box.querySelector('img')); fireEvent.click(await screen.findByLabelText('Remove image')); expect(onChange.mock.calls.at(-1)[0]).toBe('<p>Hi</p>');
  fireEvent.click(screen.getByRole('button', { name: 'Button' })); fireEvent.change(await screen.findByLabelText(/Text to show/), { target: { value: 'Open form' } }); fireEvent.click(screen.getByText('Application form')); fireEvent.click(screen.getByText('Insert')); expect(onChange.mock.calls.at(-1)[0]).toContain('href="{{applicationlink}}"'); expect(fromText('{{applicationlink}}')).toContain('<a href="{{applicationlink}}">');
});
test('emails: link choice, and the same emails for other forms', async () => {
  const names = { welcome: 'Welcome email', entrance: 'Entrance test fee paid' }, ev = id => ({ id, title: names[id], when: 'Sent', fields: { name: 'N', loginlink: 'L', applicationlink: 'A' }, on: id === 'welcome', subject: 'S', body: 'B', html: '<p>B</p>', attach: [], showlogin: false, showapply: false, sent: 0, failed: 0 }), data = { form: { formid: 'ug', title: 'UG form' }, saved: true, events: ['welcome', 'entrance'].map(ev), senders: [], automatic: 'a@b.in', mailtype: '', configid: '' };
  ep1.get.mockImplementation(async url => (url.endsWith('/targets') ? { data: { data: { saved: true, forms: [{ formid: 'pg', title: 'PG form', active: true, on: 2 }, { formid: 'phd', title: 'PhD form', active: true, on: null }] } } } : { data: { data } })); ep1.post.mockImplementation(async (url, b) => ({ data: url.endsWith('/apply') ? { message: 'done' } : { message: 'saved', data: { ...data, events: data.events.map(e => ({ ...e, on: b[e.id].on })) } } }));
  const saved = jest.fn(); render(<FormEmails form={{ formid: 'ug', title: 'UG form' }} onClose={() => {}} onSaved={saved} />); fireEvent.click(await screen.findByLabelText('Add Application form button'));
  await act(async () => { fireEvent.click(screen.getByText('Use for other forms')); }); expect(ep1.post.mock.calls[0][1].welcome).toMatchObject({ showapply: true, showlogin: false });
  fireEvent.click(await screen.findByText('Apply')); expect(screen.getByText('Choose at least one form.')).toBeInTheDocument(); fireEvent.click(screen.getByLabelText('PG form')); fireEvent.click(screen.getByText('Apply to 1 form')); expect(screen.getByText(/Tick the box to replace/)).toBeInTheDocument();
  fireEvent.click(screen.getByLabelText(/Replace the chosen emails/)); await act(async () => { fireEvent.click(screen.getByText('Apply to 1 form')); }); expect(ep1.post.mock.calls.at(-1)[1]).toEqual({ formids: ['pg'], events: ['welcome'], sender: true }); expect(saved).toHaveBeenCalledWith('done');
});
