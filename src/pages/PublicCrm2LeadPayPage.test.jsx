import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ep1 from '../api/ep1';
import Page from './PublicCrm2LeadPayPage';

jest.mock('../api/ep1', () => { const fn = jest.fn(); fn.get = jest.fn(); fn.post = jest.fn(); return fn; });
const TOKEN = 'c'.repeat(64);
const details = { institution: 'Inst', name: 'Asha Rao', purpose: 'Application fee', program: 'MBA', amount: 1500, status: 'Pending', expiresAt: '2026-12-30' };
beforeEach(() => { window.history.pushState({}, '', `/crm2-lead-pay?token=${TOKEN}`); delete window.Cashfree; });

test('shows the amount and purpose and opens Cashfree checkout with the session', async () => {
  const checkout = jest.fn();
  window.Cashfree = jest.fn(() => ({ checkout }));
  ep1.post.mockImplementation(async url => (url.endsWith('/verify') ? { data: { data: details } } : { data: { sessionid: 'sess1', mode: 'sandbox' } }));
  render(<Page />);
  expect(await screen.findByTestId('pay-amount')).toHaveTextContent('₹1,500');
  expect(screen.getByText('Hi Asha,')).toBeInTheDocument();
  expect(screen.getByText('Application fee')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /Pay ₹1,500 securely/ }));
  await waitFor(() => expect(checkout).toHaveBeenCalledWith({ paymentSessionId: 'sess1', redirectTarget: '_self' }));
  expect(ep1.post).toHaveBeenCalledWith(`/api/v2/public/crm2-lead-pay/${TOKEN}/start`, { origin: window.location.origin });
});

test('a paid link shows the receipt and no pay button; an expired one asks to contact the institution', async () => {
  ep1.post.mockResolvedValueOnce({ data: { data: { ...details, status: 'Paid', receiptno: 'LP-20261219-ABC123', paiddate: '2026-12-19T10:00:00Z' } } });
  const { unmount } = render(<Page />);
  expect(await screen.findByText('LP-20261219-ABC123')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /securely/ })).not.toBeInTheDocument();
  unmount();
  ep1.post.mockResolvedValueOnce({ data: { data: { ...details, status: 'Expired' } } });
  render(<Page />);
  expect(await screen.findByText(/link is expired/)).toBeInTheDocument();
});

test('a fee link offers every active gateway and sends only the link token', async () => {
  ep1.post.mockReset().mockImplementation(async url => (url.endsWith('/verify') ? { data: { data: { ...details, feekind: 'Application' } } } : url.endsWith('/options') ? { data: { fees: [{ kind: 'Application', amount: 1500, status: 'Pending' }], gateways: [{ key: 'cashfree', name: 'Cashfree' }, { key: 'easebuzz', name: 'Easebuzz' }] } } : { data: { settled: true } }));
  render(<Page />); expect(await screen.findAllByRole('radio')).toHaveLength(2); expect(screen.queryByRole('button', { name: /securely/ })).toBeNull();
  fireEvent.click(screen.getByRole('radio', { name: 'Easebuzz' })); fireEvent.click(screen.getByRole('button', { name: 'Pay ₹1,500' }));
  await waitFor(() => expect(ep1.post).toHaveBeenCalledWith('/api/v2/public/applicant-fee/start', expect.objectContaining({ token: TOKEN, kind: 'Application', gateway: 'easebuzz' })));
});
