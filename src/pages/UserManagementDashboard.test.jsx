import React from 'react';
import { render, screen, fireEvent, waitFor, within, act } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import Page, { makePassword } from './UserManagementDashboard';
import { managementRequest } from './ManageAllUsersPages';

let mockShell = 0, mockGrid = 0;
jest.mock('./MenuPageShell', () => ({ children }) => { mockShell++; return <div>{children}</div>; });
jest.mock('./ManageAllUsersPages', () => ({
  managementRequest: jest.fn(),
  RoleEditor: ({ onSave }) => <><button onClick={() => onSave({ name: 'Librarian', description: '' })}>Save role</button><button onClick={() => onSave({ name: ' sysadmin ', description: '' })}>Save built-in role</button></>
}));
jest.mock('../api/ep1', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
jest.mock('./MenuAccessControlPage', () => ({ getActiveMenuPages: () => [
  { group: 'LMS', pages: [{ path: '/lms-a', title: 'LMS classes' }, { path: '/lms-b', title: 'LMS reports' }] },
  { group: 'Exams', pages: [{ path: '/exam-a', title: 'Exam timetable' }] }
] }));
jest.mock('../utils/effectiveMenuAccess', () => ({ invalidateEffectiveMenu: jest.fn() }));
jest.mock('./studentMenuData', () => ({
  studentMenuFlatItems: [
    { path: '/studentdashboard', title: 'Student Dashboard', menugroup: 'Dashboard', order: 0 },
    { path: '/studentprofile', title: 'Profile', menugroup: 'Profile', order: 100 },
    { path: '/studentdashboard', title: 'Student Dashboard', menugroup: 'Other', order: 200 }
  ],
  studentMenuTitle: (path, title) => title
}));
jest.mock('@mui/x-data-grid', () => ({ DataGrid: ({ rows }) => { mockGrid++; return <div>{rows.map(r => <div key={r._id}>{r.name}</div>)}</div>; } }));

const roles = [
  { name: 'Faculty', description: '', users: 8, groups: [{ group: 'Chemistry', count: 5 }, { group: 'Physics', count: 3 }], pages: 1, menugroups: 1, fullaccess: false },
  { name: 'Student', description: '', users: 50, groups: [{ group: 'B Pharm', count: 50 }], pages: 1, menugroups: 0, studentmenus: 1, fullaccess: false },
  { name: 'Sysadmin', description: '', users: 1, groups: [], pages: 0, menugroups: 0, fullaccess: true }
];

beforeEach(() => {
  jest.clearAllMocks();
  managementRequest.mockImplementation(async (path, body) => {
    if (path === '/umd/roles') return roles;
    if (path.startsWith('/menu2?')) return [{ role: 'Faculty', path: '/lms-a', title: 'LMS classes', menugroup: 'LMS', access: 'Allow' }];
    if (path === '/menu2') return { message: 'Saved' };
    if (path.startsWith('/umd/users?')) return { rows: [{ _id: 'U1', name: 'Meera Rao' }, { _id: 'U2', name: 'Ravi Kumar' }], total: 2 };
    if (path === '/umd/user-options') return { institutions: ['Main Campus'], departments: ['Chemistry'], designations: [], programs: [{ program: 'B Pharm', programcode: 'BP' }], academicyears: ['2026-27'], regulations: [], semesters: ['1'], sections: [], masters: { categories: ['General', 'SC'], institutions: ['Main Campus'], programs: [{ program: 'B Pharm', programcode: 'BP', label: 'B Pharm' }, { program: 'B Arch', programcode: 'BA', label: 'B Arch' }], academicyears: ['2026-27'], regulations: ['R1'], semesters: ['1', '2'], sections: [{ programcode: 'BP', semester: '1', section: 'A' }, { programcode: 'BP', semester: '1', section: 'B' }, { programcode: 'BP', semester: '2', section: 'C' }] } };
    if (path === '/umd/users') return { user: { name: body.draft.name } };
    if (path === '/roles') return { message: 'Role saved' };
    if (path === '/umd/student-menu/options') return { years: ['2026-27', '2025-26'], programs: [{ academicyear: '2026-27', program: 'B Pharm', programcode: 'BP' }, { academicyear: '2025-26', program: 'B Arch', programcode: 'BA' }] };
    if (path.startsWith('/umd/student-menu?')) return [{ path: '/studentdashboard', title: 'Student Dashboard', menugroup: 'Dashboard' }];
    if (path === '/umd/student-menu') return { message: 'Student menu saved' };
    return {};
  });
});

function Location() { return <output data-testid="location">{useLocation().pathname}</output>; }
const mount = path => render(
  <MemoryRouter initialEntries={[path]}><Location />
    <Routes><Route path="/user-management-dashboard" element={<Page />} /><Route path="/user-management-dashboard/:role" element={<Page />} /></Routes>
  </MemoryRouter>
);

test('role cards show users by group and open a role with access and user boxes', async () => {
  mount('/user-management-dashboard');
  expect(await screen.findByText('Chemistry')).toBeInTheDocument();
  fireEvent.click(screen.getAllByText('Add role')[0]);
  fireEvent.click(screen.getByText('Save role'));
  await waitFor(() => expect(managementRequest).toHaveBeenCalledWith('/roles', { name: 'Librarian', description: '' }));
  fireEvent.click(screen.getAllByText('Manage role')[0]);
  expect(screen.getByTestId('location')).toHaveTextContent('/user-management-dashboard/Faculty');
  expect(screen.getByText('Access control')).toBeInTheDocument();
  expect(screen.getByText('View and add users')).toBeInTheDocument();
});

test('access tree ticks and unticks pages and saves only the changes', async () => {
  mount('/user-management-dashboard/Faculty');
  fireEvent.click(await screen.findByText('Edit menu access'));
  const tree = await screen.findByRole('tree');
  fireEvent.click(within(tree).getByLabelText('Expand LMS'));
  fireEvent.click(within(tree).getByLabelText('Allow LMS classes'));
  fireEvent.click(within(tree).getByLabelText('Select group Exams'));
  expect(screen.getByText('+1 added')).toBeInTheDocument();
  expect(screen.getByText('−1 removed')).toBeInTheDocument();
  fireEvent.click(screen.getByText('Save access'));
  await waitFor(() => expect(managementRequest).toHaveBeenCalledWith('/menu2', expect.anything()));
  const sent = managementRequest.mock.calls.find(c => c[0] === '/menu2')[1];
  expect(sent.role).toBe('Faculty');
  expect(sent.pages.map(p => [p.path, p.access]).sort()).toEqual([['/exam-a', 'Allow'], ['/lms-a', 'Deny']]);
});

test('adding a staff user has no role dropdown and shows work fields', async () => {
  mount('/user-management-dashboard/Faculty');
  fireEvent.click(await screen.findByText('View and add users'));
  expect(await screen.findByText('Meera Rao')).toBeInTheDocument();
  fireEvent.click(screen.getAllByText('Add user')[0]);
  await screen.findByLabelText(/Department/);
  expect(screen.queryByLabelText(/^Role/)).not.toBeInTheDocument();
  expect(screen.queryByLabelText(/Enrollment no/)).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText(/Full name/), { target: { value: 'Asha' } });
  fireEvent.change(screen.getByLabelText(/Email/), { target: { value: 'asha@t.com' } });
  fireEvent.change(screen.getByLabelText(/Phone/), { target: { value: '9876543210' } });
  fireEvent.click(screen.getByRole('button', { name: 'Generate password' }));
  const generated = screen.getByLabelText(/^Password/).value;
  expect(generated).toHaveLength(12);
  expect(screen.getByLabelText(/^Password/)).toHaveAttribute('type', 'text');
  expect(screen.getByRole('button', { name: 'Copy password' })).toBeInTheDocument();
  expect(screen.getByLabelText(/Institution/)).toHaveValue('Main Campus');
  fireEvent.change(screen.getByLabelText(/Department/), { target: { value: 'Chemistry' } });
  fireEvent.click(screen.getAllByRole('button', { name: /Add user/ }).pop());
  await waitFor(() => expect(managementRequest).toHaveBeenCalledWith('/umd/users', expect.anything()));
  const sent = managementRequest.mock.calls.find(c => c[0] === '/umd/users')[1];
  expect(sent.role).toBe('Faculty');
  expect(sent.draft).toMatchObject({ name: 'Asha', email: 'asha@t.com', department: 'Chemistry', institution: 'Main Campus', password: generated });
});

test('student add form shows student fields', async () => {
  mount('/user-management-dashboard/Student');
  fireEvent.click(await screen.findByText('View and add users'));
  fireEvent.click((await screen.findAllByText('Add user'))[0]);
  expect(await screen.findByLabelText(/Enrollment no/)).toBeInTheDocument();
  for (const label of [/^Program \*/, /Program code/, /Admission year/, /Semester/]) expect(screen.getByLabelText(label)).toBeInTheDocument();
  expect(screen.queryByLabelText(/Department/)).not.toBeInTheDocument();
  const institution = screen.getByRole('combobox', { name: /Institution/ });
  await waitFor(() => expect(institution).toHaveValue('Main Campus'));
  // A typed value that is not in the master is not kept.
  fireEvent.change(institution, { target: { value: 'Typed College' } }); fireEvent.blur(institution);
  expect(institution).toHaveValue('Main Campus');
  const pick = async (name, option) => { const box = screen.getByRole('combobox', { name }); fireEvent.mouseDown(box); fireEvent.click(await screen.findByRole('option', { name: option })); };
  expect(screen.getByRole('combobox', { name: /^Section/ })).toBeDisabled();
  await pick(/^Program/, /B Pharm/); expect(screen.getByLabelText('Program code')).toHaveValue('BP'); expect(screen.getByLabelText('Program code')).toHaveAttribute('readonly');
  await pick(/^Semester/, '1'); fireEvent.mouseDown(screen.getByRole('combobox', { name: /^Section/ })); expect(screen.getAllByRole('option').map(o => o.textContent)).toEqual(['A', 'B']); fireEvent.click(screen.getByRole('option', { name: 'B' }));
  await pick(/^Category/, 'SC'); expect(screen.getByRole('combobox', { name: /^Category/ })).toHaveValue('SC');
  await pick(/^Semester/, '2'); expect(screen.getByRole('combobox', { name: /^Section/ })).toHaveValue('C');
});

test('typing in the add form or user search does not re-render the shell or user grid', async () => {
  mount('/user-management-dashboard/Faculty');
  fireEvent.click(await screen.findByText('View and add users'));
  await screen.findByText('Meera Rao');
  jest.useFakeTimers();
  try {
    const shell = mockShell, grid = mockGrid, calls = managementRequest.mock.calls.length;
    const search = screen.getByPlaceholderText(/Search name/);
    fireEvent.change(search, { target: { value: 'Me' } });
    expect(search).toHaveValue('Me');
    expect(mockShell).toBe(shell); expect(mockGrid).toBe(grid);
    expect(managementRequest.mock.calls.length).toBe(calls);
    act(() => { jest.advanceTimersByTime(300); });
    expect(managementRequest.mock.calls.slice(calls).map(c => c[0])).toEqual(['/umd/users?role=Faculty&search=me']);
  } finally { jest.useRealTimers(); }
});

test('Student access uses academic year then program and saves student menu changes', async () => {
  mount('/user-management-dashboard/Student');
  fireEvent.click(await screen.findByText('Edit student menu'));
  expect(await screen.findByText('Choose an academic year and program')).toBeInTheDocument();
  const programBox = screen.getByLabelText('Program');
  fireEvent.mouseDown(programBox);
  expect(screen.queryByText('B Arch (BA)')).not.toBeInTheDocument();
  fireEvent.click(await screen.findByText('B Pharm (BP)'));
  const tree = await screen.findByRole('tree', { name: 'Student menu access' });
  expect(within(tree).queryByText('Other')).not.toBeInTheDocument();
  fireEvent.click(within(tree).getByLabelText('Select group Profile'));
  fireEvent.click(within(tree).getByLabelText('Select group Dashboard'));
  fireEvent.click(screen.getByText('Save student menu'));
  await waitFor(() => expect(managementRequest).toHaveBeenCalledWith('/umd/student-menu', expect.anything()));
  const sent = managementRequest.mock.calls.find(c => c[0] === '/umd/student-menu')[1];
  expect(sent).toMatchObject({ academicyear: '2026-27', programcode: 'BP', remove: ['/studentdashboard'] });
  expect(sent.add.map(a => a.path)).toEqual(['/studentprofile']);
  expect(managementRequest.mock.calls.some(c => c[0] === '/menu2')).toBe(false);
});

test('Sysadmin access is locked and opens no access popup', async () => {
  mount('/user-management-dashboard/Sysadmin');
  expect(await screen.findByText('Controlled by the app')).toBeInTheDocument();
  expect(screen.queryByText('Edit menu access')).not.toBeInTheDocument();
  fireEvent.click(screen.getByText('Controlled by the app'));
  expect(screen.queryByRole('tree')).not.toBeInTheDocument();
});

test('adding a built-in role name is refused before calling the server', async () => {
  mount('/user-management-dashboard');
  await screen.findByText('Chemistry');
  fireEvent.click(screen.getAllByText('Add role')[0]);
  fireEvent.click(screen.getByText('Save built-in role'));
  expect(await screen.findByText('sysadmin is a built-in role and cannot be added')).toBeInTheDocument();
  expect(managementRequest.mock.calls.some(c => c[0] === '/roles')).toBe(false);
});

beforeAll(() => { if (!window.crypto?.getRandomValues) Object.defineProperty(window, 'crypto', { configurable: true, value: require('crypto').webcrypto }); });

test('generated passwords are 12 characters with upper, lower, digit and symbol, and differ each time', () => {
  const seen = new Set();
  for (let i = 0; i < 200; i++) {
    const p = makePassword();
    expect(p).toHaveLength(12);
    expect(p).toMatch(/[A-Z]/); expect(p).toMatch(/[a-z]/); expect(p).toMatch(/[2-9]/); expect(p).toMatch(/[@#$%&*!?]/);
    expect(p).not.toMatch(/[0O1lI]/);
    seen.add(p);
  }
  expect(seen.size).toBe(200);
});
