import { continueAfterPrimaryLogin, isTwoFactorApplicable, readPendingAuthenticatorLogin } from './twoFactorLogin';
import { applyLoginSession } from './loginSession';
import ep1 from '../api/ep1';
jest.mock('../api/ep1', () => ({ post: jest.fn() }));
jest.mock('./loginSession', () => ({ applyLoginSession: jest.fn(async () => '/dashboard') }));
beforeEach(() => { jest.clearAllMocks(); sessionStorage.clear(); localStorage.clear(); });
test('unconfigured staff see QR setup even before the mandatory date; students remain exempt', async () => {
  const response = { status: 'Success', role: 'Faculty', twofa: { applicable: true, required: false, setupComplete: false, skipAllowed: true } };
  const navigate = jest.fn(); await continueAfterPrimaryLogin(response, navigate);
  expect(navigate).toHaveBeenCalledWith('/authenticator-setup'); expect(applyLoginSession).not.toHaveBeenCalled();
  expect(readPendingAuthenticatorLogin().responseData).toEqual(response);
  expect(isTwoFactorApplicable({ ...response, role: 'Student' })).toBe(false);
});
test('a generated but unverified secret never uses a trusted-device shortcut', async () => {
  await continueAfterPrimaryLogin({ status: 'Success', role: 'All', twofa: { required: true, setupComplete: false } }, jest.fn());
  expect(ep1.post).not.toHaveBeenCalled(); expect(applyLoginSession).not.toHaveBeenCalled();
});
