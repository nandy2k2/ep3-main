import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import ep1 from '../api/ep1';
import templates from './onboardingTemplates.json';
import { getActiveMenuPages } from './MenuAccessControlPage';
import { continueAfterPrimaryLogin } from '../utils/twoFactorLogin';
import LinkedUsernameLoginPage from './LinkedUsernameLoginPage';
import LinkedUsernameMappingPage, { linkErrors, loginLink } from './LinkedUsernameMappingPage';

jest.mock('./MenuPageShell', () => ({ __esModule: true, default: ({ children }) => <div>{children}</div> }));
jest.mock('../api/ep1', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
jest.mock('../utils/twoFactorLogin', () => ({ continueAfterPrimaryLogin: jest.fn() }));
const institutions = [{ colid: 7, name: 'Main Campus', own: true }, { colid: 9, name: 'City Campus' }], open = q => render(<MemoryRouter initialEntries={[`/linked-username-login${q}`]}><LinkedUsernameLoginPage /></MemoryRouter>);
beforeEach(() => { ep1.get.mockReset(); ep1.post.mockReset(); continueAfterPrimaryLogin.mockReset(); });
test('the login page sends username, password and institution, then follows the regular login', async () => {
  ep1.get.mockResolvedValue({ data: { name: 'Main Campus', institutions } }); ep1.post.mockRejectedValueOnce({ response: { data: { message: 'The username or password is not correct' } } }); open('?colid=7');
  const go = screen.getByRole('button', { name: 'Log in' }); await waitFor(() => expect(go.disabled).toBe(false)); fireEvent.click(go); expect(screen.getByText('Select the institution')).toBeTruthy(); expect(ep1.post).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Username'), { target: { value: ' asha@x.in ' } }); fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'pw' } }); fireEvent.mouseDown(screen.getByLabelText('Institution')); fireEvent.click(await screen.findByRole('option', { name: 'City Campus' })); fireEvent.click(go); await screen.findByText('The username or password is not correct');
  const data = { status: 'Success', statuslog: 1, colid: 9 }; ep1.post.mockResolvedValue({ data }); fireEvent.click(screen.getByRole('button', { name: 'Log in' })); await waitFor(() => expect(continueAfterPrimaryLogin.mock.calls[0]?.[0]).toBe(data)); expect(ep1.post).toHaveBeenLastCalledWith('/api/v2/linked-usernames/login', { colid: 7, username: 'asha@x.in', password: 'pw', targetcolid: 9 });
});
test('a link without colid is explained', () => { open(''); expect(screen.getByText(/link is not complete/)).toBeTruthy(); expect(ep1.get).not.toHaveBeenCalled(); });
test('the mapping page shows the login link and links, never passwords', async () => {
  ep1.get.mockResolvedValue({ data: { colid: 7, institutions, rows: [{ _id: 'a', name: 'Asha', username: 'asha@x.in', role: 'Faculty', colid: 7, targetinstitution: 'City Campus', targetcolid: 9, targetusername: 'asha47@x.in', targetrole: 'Faculty', state: 'Password changed' }] } }); render(<LinkedUsernameMappingPage />);
  expect((await screen.findByTestId('login-link')).textContent).toBe(loginLink(7)); expect(screen.getByText('asha47@x.in')).toBeTruthy(); fireEvent.click(screen.getByRole('button', { name: 'List' })); expect(screen.getAllByText('••••••••')).toHaveLength(2); fireEvent.click(screen.getByRole('button', { name: 'Ready (0)' })); expect(screen.getByText('No links match')).toBeTruthy();
});
test('rules, menu and template', () => {
  const v = { username: 'asha@x.in', password: 'a', targetcolid: 9, targetusername: 'asha47@x.in', targetpassword: 'b' }; expect(linkErrors(v, 7, [])).toEqual({}); expect(linkErrors(v, 7, [{ _id: '1', username: 'asha@x.in', targetcolid: 9 }]).targetcolid).toMatch(/already/); expect(linkErrors({ ...v, targetcolid: 7 }, 7, []).targetusername).toMatch(/same username/);
  expect(getActiveMenuPages().filter(g => g.group === 'Settings').flatMap(g => g.pages.map(p => p.path))).toContain('/settings-linked-username-mapping'); const t = templates.linkedusernames; expect(t.samples).toHaveLength(2); expect(Object.keys(t.samples[0])).toEqual(Object.keys(t.headers));
});
