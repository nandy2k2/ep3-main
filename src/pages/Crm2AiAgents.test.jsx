import React from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import ep1 from '../api/ep1';
import { AiAgentsCard, AiAgentsFlow } from './Crm2AiAgents';
import { voiceErrors } from './Crm2AiVoice';
import { KIND, followupErrors } from './Crm2AiFollowups';
import Crm2AiChatPage from './Crm2AiChatPage';

jest.mock('../api/ep1', () => { const fn = jest.fn(); fn.get = jest.fn(); fn.post = jest.fn(); return fn; });
jest.mock('./global1', () => ({ colid: 30, token: 't', user: 'admin@x' }));
jest.mock('qrcode', () => ({ toDataURL: jest.fn(async () => 'data:image/png;base64,x') }));
const base = { name: 'Name', institution: 'Institution name', items: 'What is pending', link: 'Link' }, app = { ...base, program: 'Program', form: 'Form title', applicationno: 'Application number', amount: 'Amount due' };
const options = { providers: ['Claude', 'OpenAI', 'Gemini'], models: { Claude: ['claude-sonnet-5-6'], OpenAI: ['gpt-5'], Gemini: ['gemini-3.7-flash'] }, keys: [{ _id: 'k1', name: 'Main', provider: 'Claude', last4: 'abcd' }], senders: [{ type: 'smtp', id: 's1', username: 'crm@x.in' }], automatic: 'auto@x.in', forms: [{ id: 'ug', title: 'UG form', active: true }], years: ['2026-27'], documents: ['Aadhaar card'], checks: ['Address'], placeholders: { profile: base, documents: base, application: app, applicationfee: app, payment: app }, languages: ['en-IN', 'hi-IN'] };
const V = { _id: 'v1', publicid: 'p1', name: 'Helper', active: true, provider: 'Claude', model: 'claude-sonnet-5-6', keyid: 'k1', keyname: 'Main', color: '#4f46e5', language: 'en-IN', documents: 0, visitors: 1, questions: 2 };
const F = { _id: 'f1', kind: 'application', name: 'Drafts', enabled: false, provider: 'Claude', model: 'claude-sonnet-5-6', keyid: 'k1', keyname: 'Main', sender: 'auto@x.in', hour: 10, dailylimit: 100, forms: ['ug'], steps: KIND.application.steps, sent: 3, failed: 0 };
let followups;
beforeEach(() => {
  jest.clearAllMocks(); require('qrcode').toDataURL.mockImplementation(async () => 'data:image/png;base64,x'); followups = [F]; Element.prototype.scrollIntoView = jest.fn();
  ep1.get.mockImplementation(async url => ({ data: url.endsWith('/summary') ? { voices: [{ name: 'Helper', active: true }], agents: [{ name: 'Drafts', enabled: false }], keys: 1, chats: 2, sent: 3 } : url.endsWith('/options') ? options : url.endsWith('/voice') ? { rows: [V] } : url.endsWith('/followups') ? { rows: followups } : url.includes('/public/') ? { name: 'Helper', greeting: 'Hi there', suggestions: ['Fees?'], language: 'en-IN', color: '#4f46e5', voice: true, institution: 'C' } : { rows: [] } }));
  ep1.post.mockImplementation(async url => ({ data: url.endsWith('/check') ? { due: 1, today: 1, waiting: 0, finished: 0, stopped: 0, noemail: 0, rows: [{ record: 'r', name: 'Asha', email: 'a@x.in', step: 1, items: ['Gender'], program: 'Nursing' }] } : url.endsWith('/chat') ? { answer: 'The fee is 1000' } : { _id: 'n', message: 'done' } }));
});
const flow = section => render(<MemoryRouter initialEntries={[`/x?view=agents${section ? `&section=${section}` : ''}`]}><AiAgentsFlow rootCrumb={['Lead funnel', jest.fn()]} /></MemoryRouter>);
const posted = end => ep1.post.mock.calls.filter(c => c[0].endsWith(end));

test('the dashboard card and the section show the cards, and a card opens its screen', async () => {
  const onOpen = jest.fn(), { unmount } = render(<AiAgentsCard onOpen={onOpen} />); await screen.findByText('voice agents'); fireEvent.click(screen.getByRole('button', { name: 'AI agents' })); expect(onOpen).toHaveBeenCalled(); unmount();
  flow(); fireEvent.click(await screen.findByRole('button', { name: 'Voice AI agents' })); const card = within(await screen.findByTestId('voice-Helper')); expect(await card.findByAltText('QR code for Helper')).toBeInTheDocument(); expect(card.getByRole('link', { name: 'Open chat' })).toHaveAttribute('href', expect.stringContaining('/ai-chat/p1'));
});
test('a follow-up agent starts off, needs the AI choice, and sends the typed message', async () => {
  followups = []; flow('followups'); const pick = await screen.findByRole('button', { name: `Create: ${KIND.application.title}` }); await waitFor(() => expect(pick).toBeEnabled()); fireEvent.click(pick);
  fireEvent.click(await screen.findByRole('button', { name: 'Save agent' })); expect(await screen.findByText('Choose Claude, OpenAI or Gemini')).toBeInTheDocument(); expect(posted('/followups/save')).toHaveLength(0);
  fireEvent.click(screen.getByRole('radio', { name: 'Claude' })); const gets = ep1.get.mock.calls.length, subject = screen.getAllByLabelText(/Subject/)[0]; fireEvent.change(subject, { target: { value: 'Hello {{nmae}}' } }); expect(screen.getByText('{{nmae}} cannot be used here')).toBeInTheDocument(); fireEvent.change(subject, { target: { value: 'Hello {{name}}' } }); expect(ep1.get.mock.calls.length).toBe(gets);
  fireEvent.click(screen.getByRole('button', { name: 'Save agent' })); await waitFor(() => expect(posted('/followups/save')).toHaveLength(1)); const body = posted('/followups/save')[0][1]; expect(body).toMatchObject({ kind: 'application', provider: 'Claude', keyid: 'k1', model: 'claude-sonnet-5-6', mailtype: '' }); expect(body.steps[0].subject).toBe('Hello {{name}}');
});
test('turning on asks first; the due list sends nothing until confirmed', async () => {
  flow('followups'); const card = within(await screen.findByTestId('agent-Drafts')); fireEvent.click(card.getByRole('checkbox', { name: 'Drafts on or off' })); expect(await screen.findByText('Turn on Drafts?')).toBeInTheDocument(); expect(posted('/enable')).toHaveLength(0);
  fireEvent.click(screen.getByRole('button', { name: 'See who is due' })); expect(await screen.findByText('Asha')).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'Send now' })); expect(posted('/run')).toHaveLength(0); fireEvent.click(screen.getByRole('button', { name: 'Yes, email up to 1 person' })); await waitFor(() => expect(posted('/run')).toHaveLength(1));
});
test('field checks', () => {
  const a = { ...F, kind: 'documents', checks: [], sentback: false, instructions: '', name: 'drafts', _id: undefined, dailylimit: 0, steps: [{ afterdays: '', subject: '', body: 'x' }] }, e = followupErrors(a, [F], base); for (const k of ['name', 'checks', 'dailylimit', 'steps.0.afterdays', 'steps.0.subject']) expect(e[k]).toBeTruthy();
  expect(voiceErrors({ ...V, _id: 'x', name: 'helper', description: '', greeting: '', instructions: '', suggestions: [], dailylimit: 5 }, [V]).name).toMatch(/Another/);
});
const chat = () => render(<MemoryRouter initialEntries={['/ai-chat/p1']}><Routes><Route path="/ai-chat/:publicid" element={<Crm2AiChatPage />} /></Routes></MemoryRouter>);
test('the public page is only a chat: type, or talk where the browser can listen', async () => {
  let r; window.webkitSpeechRecognition = function R() { r = this; this.start = jest.fn(); this.stop = jest.fn(); this.abort = jest.fn(); }; chat(); expect(await screen.findByText('Hi there')).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Your question'), { target: { value: 'What is the fee?' } }); fireEvent.click(screen.getByRole('button', { name: 'Send' })); expect(await screen.findByText('The fee is 1000')).toBeInTheDocument(); expect(posted('/chat')[0][1]).toMatchObject({ message: 'What is the fee?', spoken: false }); expect(posted('/chat')[0][2]).toBeUndefined();
  await waitFor(() => expect(screen.getByRole('button', { name: 'Talk' })).toBeEnabled()); fireEvent.click(screen.getByRole('button', { name: 'Talk' })); expect(r.lang).toBe('en-IN'); act(() => { r.onresult({ results: [[{ transcript: 'And hostel' }]] }); }); await act(async () => { r.onend(); }); expect(posted('/chat')[1][1]).toMatchObject({ message: 'And hostel', spoken: true, session: posted('/chat')[0][1].session }); delete window.webkitSpeechRecognition;
});
test('a failed answer keeps the question', async () => { chat(); await screen.findByText('Hi there'); ep1.post.mockRejectedValueOnce({ response: { data: { message: 'Sorry, I cannot answer right now.' } } }); fireEvent.click(screen.getByText('Fees?')); expect(await screen.findByText('Sorry, I cannot answer right now.')).toBeInTheDocument(); expect(screen.getByLabelText('Your question')).toHaveValue('Fees?'); });
