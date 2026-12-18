import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { mainListItems } from './menustud1';
import ep1 from '../api/ep1';
import { loadEffectiveMenu } from '../utils/effectiveMenuAccess';
jest.mock('../api/ep1', () => ({ get: jest.fn() }));
jest.mock('../utils/effectiveMenuAccess', () => ({ loadEffectiveMenu: jest.fn() }));
jest.mock('./global1', () => ({ role: 'Student', colid: 42, user: 'student@example.com' }));
test('student menus never append Additional Access and hide it from custom groups', async () => {
  ep1.get.mockResolvedValue({ data: { custom: true, data: [{ group: 'Additional Access', items: [{ path: '/temporary-access-request', title: 'Request access' }] }, { group: 'Profile', items: [{ path: '/profile', title: 'My profile' }] }] } });
  loadEffectiveMenu.mockResolvedValue([]);
  render(<MemoryRouter>{mainListItems({ open: true })}</MemoryRouter>);
  await screen.findByText('My profile');
  expect(screen.queryByText('Additional Access')).toBeNull(); expect(screen.queryByText('Request access')).toBeNull();
});
