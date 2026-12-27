import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import ep1 from '../api/ep1';
import templates from './onboardingTemplates.json';
import { getActiveMenuPages } from './MenuAccessControlPage';
import CategoryMasterPage, { listError } from './CategoryMasterPage';

let mockShell = 0;
jest.mock('./MenuPageShell', () => ({ __esModule: true, default: ({ children }) => { mockShell++; return <div>{children}</div>; } }));
jest.mock('../api/ep1', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
const data = { rows: [{ _id: 'a', category: 'General', description: '', active: 'Yes', students: 30 }, { _id: 'b', category: 'SC', description: '', active: 'No', students: 0 }], fromstudents: [{ category: 'Obc', students: 4 }, { category: 'Genral', students: 1 }], usual: ['EWS'] };
beforeEach(() => { mockShell = 0; ep1.get.mockReset(); ep1.get.mockResolvedValue({ data }); ep1.post.mockReset(); ep1.post.mockResolvedValue({ data: { message: 'Saved' } }); });
const box = () => within(screen.getByRole('dialog'));

test('names are checked for repeats and special words', () => {
  expect(listError(['sc'], data.rows)).toMatch(/not active/); expect(listError(['X', 'x'], [])).toMatch(/twice/); expect(listError(['All'], [])).toMatch(/special/); expect(listError([], [])).toMatch(/at least one/); expect(listError(['EWS', 'ST'], data.rows)).toBe('');
});
test('several categories are saved together, and typing does not draw the page again', async () => {
  render(<CategoryMasterPage />); await screen.findByText('General'); fireEvent.click(screen.getByRole('button', { name: 'Add categories' })); const shell = mockShell; fireEvent.click(box().getByRole('button', { name: 'Save categories' })); expect(box().getByText('Enter at least one category')).toBeTruthy(); expect(ep1.post).not.toHaveBeenCalled();
  fireEvent.change(box().getByLabelText('Category *'), { target: { value: 'ST, EWS,' } }); expect(mockShell).toBe(shell); fireEvent.click(box().getByRole('button', { name: 'Save categories' })); await waitFor(() => expect(ep1.post.mock.calls[0].slice(0, 2)).toEqual(['/api/v2/category-master/save', { categories: ['ST', 'EWS'], description: '', active: 'Yes' }]));
});
test('a wrong spelling can be left out when adding from students', async () => {
  render(<CategoryMasterPage />); fireEvent.click(await screen.findByRole('button', { name: 'Add from students' })); fireEvent.click(box().getByRole('checkbox', { name: 'Genral' })); fireEvent.click(box().getByRole('button', { name: 'Add 1 category' })); await waitFor(() => expect(ep1.post.mock.calls[0][1]).toEqual({ categories: ['Obc'], active: 'Yes' }));
});
test('a category with students keeps its name and cannot be deleted', async () => {
  render(<CategoryMasterPage />); fireEvent.click(await screen.findByRole('button', { name: 'Edit General' })); expect(box().getByLabelText('Category *').disabled).toBe(true); expect(screen.queryByLabelText('Delete General')).toBeNull(); expect(screen.getByLabelText('Delete SC')).toBeTruthy();
});
test('the page is once in University setup and its template fits the upload', () => {
  expect(getActiveMenuPages().filter(g => g.pages.some(p => p.path === '/category-master')).map(g => g.group)).toEqual(['University setup']); const t = templates.studentcategories; for (const s of t.samples) expect(Object.keys(s)).toEqual(Object.keys(t.headers));
});
