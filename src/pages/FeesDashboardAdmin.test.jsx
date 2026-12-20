import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import ep1 from '../api/ep1';
import Page from './FeesDashboardAdmin';

let mockShell = 0;
jest.mock('../api/ep1', () => ({ get: jest.fn(), post: jest.fn() }));
jest.mock('./MenuPageShell', () => ({ children }) => { mockShell++; return <div>{children}</div>; });
jest.mock('./global1', () => ({ colid: 30, token: 't', user: 'fees@x', name: 'Fee Admin' }));

const structure = { _id: 's1', name: 'UG regular', active: 'Yes', description: '', items: [{ feecategory: 'Tuition', feeitem: 'Tuition fee', amount: 50000 }, { feecategory: 'Exam', feeitem: 'Exam fee', amount: 2500 }], itemcount: 2, total: 52500, categories: ['Tuition', 'Exam'], programs: 1, programsemesters: 2, years: ['2026-27'], assignments: 2 };
const options = { years: ['2026-27', '2025-26'], programs: [{ _id: 'p1', year: '2026-27', program: 'Bachelor of Business Administration', programcode: 'BBA' }, { _id: 'p2', year: '2026-27', program: 'Bachelor of Computer Applications', programcode: 'BCA' }],
  feecategories: ['Tuition', 'Exam'], feeitems: ['Tuition fee', 'Exam fee'], quotas: ['Management', 'Government'], categories: ['General', 'SC', 'ST', 'OBC'],
  semesters: [{ academicyear: '2026-27', programid: 'p1', semester: '1' }, { academicyear: '2026-27', programid: 'p1', semester: '2' }], semesterOptions: ['1', '2', '3'] };
beforeAll(() => { window.confirm = () => true; });
beforeEach(() => {
  mockShell = 0; jest.clearAllMocks();
  ep1.get.mockImplementation(async url => {
    if (url.endsWith('/options')) return { data: options };
    if (url.endsWith('/summary')) return { data: { structures: 1, active: 1, assignments: 2, programs: 1, programsemesters: 2, unassignedprograms: 1 } };
    if (url.endsWith('/structures')) return { data: { data: [structure] } };
    if (url.endsWith('/programwise')) return { data: { data: [
      { program: 'Bachelor of Business Administration', programcode: 'BBA', rows: [{ _id: 'a1', semester: '1', category: 'SC', quota: 'Management', structureid: 's1', structurename: 'UG regular', total: 52500 }], semesters: ['1'], structures: ['UG regular'], assignments: 1, categories: ['SC'] },
      { program: 'Bachelor of Computer Applications', programcode: 'BCA', rows: [], semesters: [], structures: [], assignments: 0, categories: [] }] } };
    if (url.endsWith('/assignments')) return { data: { data: [{ _id: 'a1', academicyear: '2026-27', program: 'Bachelor of Business Administration', programcode: 'BBA', semester: '1', category: 'SC', quota: 'Management' }] } };
    return { data: {} };
  });
  ep1.post.mockImplementation(async (url, body) => {
    if (url.endsWith('/structures/save')) return { data: { data: { ...structure, _id: 's2', name: body.name }, synced: { assignments: 0 } } };
    if (url.endsWith('/assign/preview')) return { data: { counts: { total: 2, add: 2, same: 0, replace: 0 }, conflicts: [] } };
    if (url.endsWith('/assign')) return { data: { counts: { total: 2, add: 2, same: 0, replace: 0 }, keptfees: 0 } };
    return { data: {} };
  });
});
const renderAt = (path = '/fees-dashboard-admin') => render(<MemoryRouter initialEntries={[path]}><Page /></MemoryRouter>);

test('drills from Fees setup to Structurewise / Programwise, then to a structure with its two cards', async () => {
  renderAt();
  fireEvent.click(await screen.findByRole('button', { name: 'Fees setup' }));
  expect(await screen.findByRole('button', { name: 'Structurewise' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Programwise' })).toHaveTextContent('without fees');
  fireEvent.click(screen.getByRole('button', { name: 'Structurewise' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Open UG regular' }));
  expect(await screen.findByRole('button', { name: 'Fee structure' })).toHaveTextContent('₹52,500');
  expect(screen.getByRole('button', { name: 'Assigned programs' })).toHaveTextContent('program-semesters');
  expect(screen.getByRole('button', { name: /Delete/ })).toBeDisabled();
});

test('programwise shows programs without fees and a popup of semesters, categories, quotas and structures', async () => {
  renderAt('/fees-dashboard-admin?view=programs');
  expect(await screen.findByText('No fee structure assigned')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Open Bachelor of Business Administration' }));
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getByText('Management')).toBeInTheDocument();
  expect(within(dialog).getByText('₹52,500')).toBeInTheDocument();
});

test('new structure: rows of fee category, fee item and amount, live total, and a clean save body', async () => {
  renderAt('/fees-dashboard-admin?view=structures');
  fireEvent.click(await screen.findByRole('button', { name: 'New fee structure' }));
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getByRole('button', { name: 'Save structure' })).toBeDisabled();
  fireEvent.change(within(dialog).getByLabelText(/Structure name/), { target: { value: 'PG regular' } });
  fireEvent.change(within(dialog).getByLabelText('Fee category row 1'), { target: { value: 'Tuition' } });
  fireEvent.change(within(dialog).getByLabelText('Fee item row 1'), { target: { value: 'Tuition fee' } });
  fireEvent.change(within(dialog).getByLabelText('Amount row 1'), { target: { value: '60000' } });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Add fee item' }));
  fireEvent.change(within(dialog).getByLabelText('Fee category row 2'), { target: { value: 'Tuition' } });
  fireEvent.change(within(dialog).getByLabelText('Fee item row 2'), { target: { value: 'tuition fee' } });
  fireEvent.change(within(dialog).getByLabelText('Amount row 2'), { target: { value: '100' } });
  expect(within(dialog).getByText('Already in this structure')).toBeInTheDocument();
  expect(within(dialog).getByRole('button', { name: 'Save structure' })).toBeDisabled();
  fireEvent.change(within(dialog).getByLabelText('Fee item row 2'), { target: { value: 'Library fee' } });
  expect(within(dialog).getAllByText('₹60,100').length).toBe(2); // total and Tuition subtotal
  fireEvent.click(within(dialog).getByRole('button', { name: 'Save structure' }));
  await waitFor(() => expect(ep1.post).toHaveBeenCalledWith('/api/v2/fee-structure-dashboard/structures/save', expect.objectContaining({ colid: 30, name: 'PG regular', active: 'Yes', items: [{ feecategory: 'Tuition', feeitem: 'Tuition fee', amount: 60000 }, { feecategory: 'Tuition', feeitem: 'Library fee', amount: 100 }] }), expect.anything()));
});

test('assign: programs (codes shown), semesters of those programs, category and quota, preview then assign', async () => {
  renderAt('/fees-dashboard-admin?view=structure&id=s1');
  fireEvent.click(await screen.findByRole('button', { name: 'Assigned programs' }));
  const dialog = await screen.findByRole('dialog');
  expect(await within(dialog).findByText('Currently assigned')).toBeInTheDocument();
  fireEvent.mouseDown(within(dialog).getByLabelText('Programs'));
  fireEvent.click(await screen.findByText('Bachelor of Business Administration', { selector: 'div' }));
  expect(within(dialog).getByText('Program codes: BBA')).toBeInTheDocument();
  expect(within(dialog).queryByRole('button', { name: 'Semester 3' })).not.toBeInTheDocument(); // only BBA's configured semesters
  fireEvent.click(within(dialog).getByRole('button', { name: 'Semester 1' }));
  fireEvent.click(within(dialog).getByRole('button', { name: 'Semester 2' }));
  fireEvent.click(within(dialog).getByRole('button', { name: 'OBC' }));
  fireEvent.mouseDown(within(dialog).getByLabelText('Quota'));
  fireEvent.click(await screen.findByRole('option', { name: 'Management' }));
  expect(await within(dialog).findByText('program-semesters')).toBeInTheDocument();
  const body = { colid: 30, structureid: 's1', academicyear: '2026-27', programids: ['p1'], semesters: ['1', '2'], categories: ['OBC'], quota: 'Management' };
  expect(ep1.post).toHaveBeenCalledWith('/api/v2/fee-structure-dashboard/assign/preview', body, expect.anything());
  fireEvent.click(within(dialog).getByRole('button', { name: 'Assign structure' }));
  expect(await within(dialog).findByText(/Assigned to 2 program-semesters/)).toBeInTheDocument();
  expect(ep1.post).toHaveBeenCalledWith('/api/v2/fee-structure-dashboard/assign', { ...body, replace: false }, expect.anything());
});

test('typing in the structure editor does not re-render the page shell or call the server', async () => {
  renderAt('/fees-dashboard-admin?view=structures');
  fireEvent.click(await screen.findByRole('button', { name: 'New fee structure' }));
  const dialog = await screen.findByRole('dialog');
  await new Promise(r => setTimeout(r, 50));
  const before = mockShell, gets = ep1.get.mock.calls.length;
  for (const v of ['5', '50', '500', '5000']) fireEvent.change(within(dialog).getByLabelText('Amount row 1'), { target: { value: v } });
  expect(within(dialog).getByLabelText('Amount row 1')).toHaveValue(5000);
  expect(mockShell).toBe(before);
  expect(ep1.get.mock.calls.length).toBe(gets);
});
