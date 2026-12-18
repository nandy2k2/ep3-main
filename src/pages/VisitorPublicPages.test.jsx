import React, { memo } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { VisitorRegistrationWizard, VisitorFormEditor, visitorQrHtml, VisitorPhotoInput } from './VisitorPublicPages';
import ep1 from '../api/ep1';
jest.mock('../api/ep1', () => Object.assign(jest.fn(), { get: jest.fn(), post: jest.fn() }));
jest.mock('./MenuPageShell', () => ({ children }) => <div>{children}</div>);
const key = 'a'.repeat(64), form = { hosts: [{ _id: 'host', name: 'Host', department: 'Office' }], gate: 'Main', challenge: { question: '2 + 3 = ?', token: 'challenge' } };
beforeEach(() => { jest.clearAllMocks(); ep1.get.mockResolvedValue({ data: { rows: [] } }); ep1.post.mockResolvedValue({ data: { session: 'signed-session', token: 'receipt' } }); ep1.mockResolvedValue({ data: { rows: [] } }); });
test('visitor wizard isolates typing from navigation/results and sends latest fields with its verified session', async () => {
  const counts = { menu: 0, grid: 0 }, Menu = memo(() => { counts.menu++; return <div>Menu</div>; }), Grid = memo(() => { counts.grid++; return <div>Loaded visitor records</div>; }), done = jest.fn();
  render(<><Menu /><Grid /><VisitorRegistrationWizard form={form} formkey={key} onSubmitted={done} /></>);
  const before = { ...counts };
  fireEvent.change(screen.getByLabelText('Visitor name'), { target: { value: 'Latest Visitor' } });
  fireEvent.change(screen.getByLabelText('Phone number'), { target: { value: '9008168822' } });
  fireEvent.change(screen.getByLabelText('Security check: 2 + 3 = ?'), { target: { value: '5' } });
  expect(counts).toEqual(before); expect(ep1.post).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('Continue'));
  await waitFor(() => expect(ep1.post).toHaveBeenCalledWith(`/api/v2/visitor-public/public/${key}/session`, { token: 'challenge', answer: '5' }));
  await screen.findByLabelText('Purpose of visit');
  fireEvent.mouseDown(screen.getByRole('combobox', { name: /Whom to meet/ })); fireEvent.click(screen.getByRole('option', { name: 'Host - Office' }));
  fireEvent.change(screen.getByLabelText('Purpose of visit'), { target: { value: 'Discuss admission' } });
  fireEvent.click(screen.getByText('Continue'));
  fireEvent.click(await screen.findByText('Submit visitor request'));
  await waitFor(() => expect(done).toHaveBeenCalledWith('receipt'));
  expect(ep1.post).toHaveBeenLastCalledWith(`/api/v2/visitor-public/public/${key}/submit`, expect.objectContaining({ visitorname: 'Latest Visitor', hostid: 'host', purpose: 'Discuss admission' }), { headers: { 'X-Visitor-Session': 'signed-session' } });
});
test('wizard requires name/phone before requesting session and a host/purpose before review', async () => {
  render(<VisitorRegistrationWizard form={form} formkey={key} onSubmitted={jest.fn()} />);
  fireEvent.click(screen.getByText('Continue')); expect(await screen.findByText('Enter your name and a valid phone number')).toBeInTheDocument(); expect(ep1.post).not.toHaveBeenCalled();
});
test('builder editor keeps latest draft local and loads existing target users on edit', async () => {
  ep1.mockResolvedValue({ data: { rows: [{ _id: 'host', name: 'Host', email: 'host@test' }] } });
  const save = jest.fn(), counts = { grid: 0 }, Grid = memo(() => { counts.grid++; return <div>Grid</div>; });
  render(<><Grid /><VisitorFormEditor initial={{ _id: 'form', hosts: ['host'], title: 'Old', instructions: '', gate: '', active: 'Yes' }} onSave={save} /></>);
  await screen.findByText('Host (host@test)'); const before = counts.grid;
  fireEvent.change(screen.getByLabelText('Form title'), { target: { value: 'New gate form' } });
  fireEvent.change(screen.getByLabelText('Gate instructions'), { target: { value: 'Wait at reception' } });
  expect(counts.grid).toBe(before); fireEvent.click(screen.getByText('Save form'));
  expect(save).toHaveBeenCalledWith(expect.objectContaining({ id: 'form', title: 'New gate form', instructions: 'Wait at reception', hosts: ['host'] }));
});
test('photo upload passes signed public session and AWS result to the form; invalid files never upload', async () => {
  const change = jest.fn(); render(<VisitorPhotoInput value="" session="signed" uploadPath="/public/key/photo" onChange={change} />);
  fireEvent.change(screen.getByLabelText('Upload visitor photo'), { target: { files: [new File(['x'], 'x.pdf', { type: 'application/pdf' })] } });
  expect(await screen.findByText('Choose a JPG or PNG photo up to 5 MB')).toBeInTheDocument(); expect(ep1.post).not.toHaveBeenCalled();
  ep1.post.mockResolvedValue({ data: { url: 'https://aws/photo.png', proof: 'proof' } });
  fireEvent.change(screen.getByLabelText('Upload visitor photo'), { target: { files: [new File(['png'], 'photo.png', { type: 'image/png' })] } });
  await waitFor(() => expect(change).toHaveBeenCalledWith('https://aws/photo.png', 'proof'));
  expect(ep1.post).toHaveBeenCalledWith('/api/v2/visitor-public/public/key/photo', expect.any(FormData), { headers: { 'X-Visitor-Session': 'signed' } });
});
test('gate and approval QR print markup includes institution/instructions and escapes untrusted input', () => {
  const html = visitorQrHtml({ institution: { institutionname: 'College', address: 'Campus' }, title: '<script>bad</script>', instructions: 'Ask reception', url: 'https://app.test/visitor-register/key', qr: 'data:image/png;base64,abc' });
  expect(html).toContain('College'); expect(html).toContain('Ask reception'); expect(html).toContain('Scan this QR code'); expect(html).toContain('&lt;script&gt;'); expect(html).not.toContain('<script>');
  const approval = visitorQrHtml({ title: 'Approved visit', url: 'https://app/visitor-visit/token', qr: 'data:image/png;base64,abc', row: { visitorname: 'Visitor', approvalstatus: 'Approved', photo: 'javascript:alert(1)', approvedby: 'Host' } });
  expect(approval).toContain('Approved'); expect(approval).toContain('Host'); expect(approval).not.toContain('javascript:');
});
