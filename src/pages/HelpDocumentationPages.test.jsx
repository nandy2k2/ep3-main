import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ExaminationHelpPage, UserManagementHelpPage } from './HelpDocumentationPages';

jest.mock('./MenuPageShell', () => ({ children }) => <div>{children}</div>);
beforeAll(() => { global.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} }; });

test('examination help covers exam coordinator dashboard 2 and MCA marksheet 2 with screen details and troubleshooting', () => {
  render(<MemoryRouter><ExaminationHelpPage /></MemoryRouter>);
  expect(screen.getByText('Exam Coordinator Dashboard 2')).toBeTruthy();
  expect(screen.getByText('Generate MCA Marksheet 2 (PDF, ZIP, Blockchain QR)')).toBeTruthy();
  expect(screen.getAllByText('Screen Details').length).toBeGreaterThanOrEqual(2);
  expect(screen.getByText(/choose the Marksheet semester that has marks/)).toBeTruthy();
  expect(screen.getByText('Examination Marks')).toBeTruthy();
});

test('user management help covers the user management dashboard in the existing guide', () => {
  render(<MemoryRouter><UserManagementHelpPage /></MemoryRouter>);
  expect(screen.getByText('User Management Dashboard (Roles, Access And Users)')).toBeTruthy();
  expect(screen.getByText(/Student card missing/)).toBeTruthy();
  expect(screen.getByText('User And Student Master Data')).toBeTruthy();
});
