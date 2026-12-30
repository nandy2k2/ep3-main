import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import ep1 from '../api/ep1';
import FeeDropdowns, { namesError, splitNames } from './FeeDropdowns';
import AssignStructureAdvanced from './AssignStructureAdvanced';
import { AssignDialog } from './FeesDashboardAdmin';
import templates from './onboardingTemplates.json';
jest.mock('../api/ep1', () => { const fn = jest.fn(); fn.get = jest.fn(); fn.post = jest.fn(); return fn; });
jest.mock('./global1', () => ({ colid: 7, token: 't', user: 'admin@example.com' }));
const row = (kind, name, more = {}) => ({ _id: name, kind, name, description: '', active: 'Yes', always: false, students: 0, structures: 0, used: '', ...more });
const lists = { quotas: ['Management'], categories: ['General', 'EWS'], institution: {}, quota: { rows: [row('quota', 'Management', { students: 2, used: '2 students' }), row('quota', 'NRI', { active: 'No' })], missing: [{ name: 'Govt', students: 3 }] }, category: { rows: [row('category', 'General', { always: true }), row('category', 'EWS')], missing: [] } };
const options = { structures: [{ _id: 's1', name: 'UG', active: 'Yes', items: 1, total: 100 }], years: ['2026-27'], admissionyears: ['2026-27'], programs: [], semesters: [], semesterOptions: ['1'], categories: ['General'], quotas: ['Management'] };
beforeEach(() => {
  ep1.get.mockReset().mockImplementation(async url => ({ data: url.endsWith('/dropdowns/list') ? lists : url.endsWith('/advanced/list') ? { rows: [], options, institution: {} } : { data: [] } }));
  ep1.post.mockReset().mockImplementation(async (url, b) => ({ data: { message: 'Saved', added: b.names, quotas: ['Management', 'NRI'], categories: ['General', 'EWS'] } }));
});
const posted = end => ep1.post.mock.calls.filter(c => c[0].endsWith(end)).map(c => c[1]);
test('names: several at once, repeats and special words', () => {
  expect(splitNames(' NRI ,  Sports  quota\nGovt;')).toEqual(['NRI', 'Sports quota', 'Govt']); expect(namesError('quota', 'NRI, nri')).toMatch(/twice/); expect(namesError('quota', 'management', ['Management'])).toMatch(/already/); expect(namesError('category', 'All')).toMatch(/special/); expect(namesError('category', '')).toMatch(/at least one/); expect(namesError('category', 'EWS')).toBe('');
});
test('page: add, switch off, protected names and names found on students', async () => {
  const onToast = jest.fn(), onChanged = jest.fn(); render(<MemoryRouter><FeeDropdowns onToast={onToast} onChanged={onChanged} /></MemoryRouter>); const quotas = within(await screen.findByRole('region', { name: 'Quotas' })), categories = within(screen.getByRole('region', { name: 'Categories' }));
  expect(categories.getByText('Always there')).toBeInTheDocument(); expect(screen.queryByLabelText('Edit General')).toBeNull(); expect(quotas.getByRole('button', { name: 'Delete Management' })).toBeDisabled(); expect(quotas.getByRole('button', { name: 'Delete NRI' })).toBeEnabled();
  fireEvent.click(quotas.getByRole('checkbox', { name: 'Show NRI in the dropdown' })); await waitFor(() => expect(posted('/dropdowns/update')[0]).toMatchObject({ kind: 'quota', id: 'NRI', active: 'Yes' }));
  fireEvent.click(quotas.getByText('Govt (3)')); const box = within(await screen.findByRole('dialog')); expect(box.getByLabelText(/^Quotas/)).toHaveValue('Govt'); fireEvent.click(box.getByRole('button', { name: 'Add' })); await waitFor(() => expect(posted('/dropdowns/add')[0]).toMatchObject({ kind: 'quota', names: ['Govt'] })); await waitFor(() => expect(onChanged).toHaveBeenCalledTimes(2));
});
test('adding while assigning keeps the form and ticks the new name: advanced', async () => {
  render(<MemoryRouter><AssignStructureAdvanced structureid="s1" year="2026-27" onChanged={() => {}} onToast={() => {}} go={() => {}} /></MemoryRouter>); await waitFor(() => expect(screen.getAllByRole('button', { name: 'Assign structure' })[0]).toBeEnabled()); fireEvent.click(screen.getAllByRole('button', { name: 'Assign structure' })[0]); const box = within(await screen.findByRole('dialog'));
  fireEvent.click(box.getByRole('button', { name: 'General' })); fireEvent.click(box.getByRole('button', { name: 'Add category' })); const gets = ep1.get.mock.calls.length, input = await screen.findByLabelText(/^Categories \*/); for (const v of ['E', 'EW', 'EWS']) fireEvent.change(input, { target: { value: v } }); expect(ep1.get.mock.calls.length).toBe(gets); fireEvent.click(screen.getByRole('button', { name: 'Add' }));
  await waitFor(() => expect(box.getByRole('button', { name: 'EWS' })).toHaveAttribute('aria-pressed', 'true')); expect(box.getByRole('button', { name: 'General' })).toHaveAttribute('aria-pressed', 'true');
});
test('adding while assigning: the usual Assigned programs popup', async () => {
  const Host = () => { const [o, setO] = React.useState(options); return <AssignDialog open structure={{ _id: 's1', name: 'UG', items: [] }} options={o} year="2026-27" onClose={() => {}} onChanged={() => {}} onLists={d => setO(x => ({ ...x, quotas: d.quotas, categories: d.categories }))} />; };
  render(<Host />); const box = within(await screen.findByRole('dialog')); fireEvent.click(box.getByRole('button', { name: 'Add quota' })); fireEvent.change(await screen.findByLabelText(/^Quotas \*/), { target: { value: 'NRI' } }); fireEvent.click(screen.getByRole('button', { name: 'Add' })); await waitFor(() => expect(box.getByLabelText('Quota')).toHaveValue('NRI')); expect(box.getByRole('button', { name: 'EWS' })).toBeInTheDocument();
});
test('the Excel template has every column', () => { expect(Object.keys(templates['fee-lists'].headers)).toEqual(['List', 'Name', 'Description', 'Active']); });
