import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import Setup from './AuthenticatorSetupPage';
import ep1 from '../api/ep1';
import QRCode from 'qrcode';
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({ useNavigate: () => mockNavigate }));
jest.mock('../api/ep1', () => ({ post: jest.fn() }));
jest.mock('qrcode', () => ({ toDataURL: jest.fn(async () => 'data:image/png;base64,AAA') }));
jest.mock('../utils/loginSession', () => ({ applyLoginSession: jest.fn(async () => '/dashboard') }));
jest.mock('../utils/twoFactorLogin', () => ({ readPendingAuthenticatorLogin: () => ({ responseData: { token: 'primary-token', colid: 42, user: 'staff@example.com', twofa: { setupComplete: false } } }), clearPendingAuthenticatorLogin: jest.fn(), getAuthenticatorDeviceId: () => 'device', saveTrustedAuthenticatorDevice: jest.fn() }));
beforeEach(() => { jest.clearAllMocks(); QRCode.toDataURL.mockResolvedValue('data:image/png;base64,AAA'); ep1.post.mockResolvedValue({ data: { secret: 'JBSWY3DPEHPK3PXP', otpauth: 'otpauth://totp/Test?secret=JBSWY3DPEHPK3PXP', twofa: { setupComplete: false, required: false, skipAllowed: true } } }); });
test('unverified staff see QR and setup key even while enrollment is optional', async () => {
  render(<Setup/>);
  expect(await screen.findByAltText('Authenticator QR code')).toHaveAttribute('src', 'data:image/png;base64,AAA');
  expect(screen.getByText('JBSWY3DPEHPK3PXP')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Skip for now' })).toBeEnabled();
  expect(ep1.post).toHaveBeenCalledWith('/api/v2/authenticator/setup', { colid: 42, email: 'staff@example.com' }, { headers: { Authorization: 'Bearer primary-token' } });
  expect(QRCode.toDataURL).toHaveBeenCalledWith(expect.stringMatching(/^otpauth:/), expect.objectContaining({ margin: 4, width: 260 }));
});
test('failed verification remains retryable and does not complete login', async () => {
  render(<Setup/>); await screen.findByAltText('Authenticator QR code');
  ep1.post.mockRejectedValueOnce({ response: { data: { message: 'Invalid authenticator code' } } });
  fireEvent.change(screen.getByLabelText('Authenticator code'), { target: { value: '123456' } });
  fireEvent.click(screen.getByRole('button', { name: 'Verify and continue' }));
  await screen.findByText('Invalid authenticator code');
  await waitFor(() => expect(screen.getByRole('button', { name: 'Verify and continue' })).toBeEnabled());
  expect(mockNavigate).not.toHaveBeenCalled();
});
