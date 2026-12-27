import React from 'react';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { managementRequest } from './ManageAllUsersPages';
import { UserProfileDialog, UserQuickSearch, buildTabs, randomPassword } from './UserProfileDialog';

jest.mock('../api/ep1', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
jest.mock('./ManageAllUsersPages', () => ({ managementRequest: jest.fn() }));
const types = { name: 'String', email: 'String', phone: 'String', role: 'String', status: 'Number', city: 'String', regno: 'String', programcode: 'String', department: 'String', birthdate: 'Date', feecategory: 'String' };
const student = { _id: 'u1', name: 'Asha Rao', email: 'asha@x.com', phone: '98765', role: 'Student', status: 1, regno: 'MBA20260001', programcode: 'MBA', city: 'Pune', graduationinstitution: 'Fergusson', education: [{ level: 'Graduation', institution: 'Fergusson', marks: 72 }] };

beforeAll(() => { if (!window.crypto?.getRandomValues) Object.defineProperty(window, 'crypto', { configurable: true, value: require('crypto').webcrypto }); });
beforeEach(() => jest.clearAllMocks());

test('student tabs group fields, with education and account tabs', () => {
  const labels = buildTabs(student, types).map(t => t.label);
  expect(labels).toEqual(['Personal', 'Academic', 'Admission & fees', 'Family & address', 'Education', 'Account']);
  expect(buildTabs({ ...student, role: 'Faculty', regno: 'NA', programcode: 'NA', education: undefined, graduationinstitution: undefined }, types).map(t => t.label)).toEqual(['Personal', 'Work', 'Family & address', 'Account']);
  const p = randomPassword();
  expect(p).toHaveLength(12); expect(p).toMatch(/[A-Z]/); expect(p).toMatch(/[a-z]/); expect(p).toMatch(/\d/); expect(p).toMatch(/[@#$%&*!?]/);
});

test('search shows matching users and opens the picked one', async () => {
  managementRequest.mockResolvedValue({ rows: [student, { _id: 'u2', name: 'Ravi Kumar', email: 'ravi@x.com', role: 'Faculty', department: 'CS' }] });
  const onPick = jest.fn();
  render(<UserQuickSearch onPick={onPick} />);
  fireEvent.change(screen.getByLabelText('Search users'), { target: { value: 'ra' } });
  const option = await screen.findByText('Ravi Kumar', {}, { timeout: 2000 });
  expect(managementRequest).toHaveBeenCalledWith('/umd/search?q=ra', undefined, expect.anything());
  fireEvent.click(option);
  expect(onPick).toHaveBeenCalledWith('u2');
});

test('view, edit and save only the changed fields', async () => {
  managementRequest.mockImplementation(async (path, body) => (body ? { message: 'Asha Rao updated', user: { ...student, city: 'Mumbai' }, password: true } : { user: student, types, readonly: [], canedit: true, self: false }));
  render(<UserProfileDialog id="u1" roles={['Admin', 'Faculty']} onClose={jest.fn()} />);
  expect(await screen.findByText('98765')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('tab', { name: /Family & address/ }));
  expect(screen.getByText('Pune')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
  fireEvent.change(screen.getByLabelText('City'), { target: { value: 'Mumbai' } });
  fireEvent.click(screen.getByRole('tab', { name: /Account/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Generate password' }));
  fireEvent.click(screen.getByRole('button', { name: 'Save (2)' }));
  expect(await screen.findByText('Asha Rao updated · password changed')).toBeInTheDocument();
  const [, body] = managementRequest.mock.calls.at(-1);
  expect(Object.keys(body.changes).sort()).toEqual(['city', 'password']);
  expect(body.changes.city).toBe('Mumbai'); expect(body.changes.password).toHaveLength(12);
});

test('a Sysadmin user cannot be edited by others', async () => {
  managementRequest.mockResolvedValue({ user: { ...student, role: 'Sysadmin', regno: 'NA' }, types, readonly: [], canedit: false, self: false });
  render(<UserProfileDialog id="u1" onClose={jest.fn()} />);
  expect(await screen.findByText(/Only All or Sysadmin users can edit a Sysadmin user/)).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument();
});
