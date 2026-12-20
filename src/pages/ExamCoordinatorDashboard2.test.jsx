import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import Page from './ExamCoordinatorDashboard2';
import ep1 from '../api/ep1';

let mockShell = 0, mockGrid = 0;
jest.mock('../api/ep1', () => jest.fn());
jest.mock('./MenuPageShell', () => ({ children }) => { mockShell++; return <div>{children}</div>; });
jest.mock('@mui/x-data-grid', () => ({ DataGrid: ({ rows }) => { mockGrid++; return <div>{rows.map(r => <div key={r._id}>{r.student || r.course}</div>)}</div>; } }));
jest.mock('xlsx', () => ({ writeFile: jest.fn(), utils: { book_new: jest.fn(() => ({})), json_to_sheet: jest.fn(x => x), book_append_sheet: jest.fn() } }));

const assignment = { _id: 'A', academicyear: '2026-27', regulation: 'R', program: 'B Pharm', programcode: 'BP' };
const summary = { students: 2, rollentries: 3, forms: 2, submitted: 1, drafts: 1, distinctcourses: 2, courses: 2, timetable: 1, unscheduled: 1, fees: 1, missingfees: 1, fines: 1, currentfines: 0, marks: 2, markstudents: 2, markcourses: 1, components: 4, barcodes: 1, payments: { Paid: 1, Waived: 0, 'Partially Paid': 0, Unpaid: 1, Unlinked: 1 } };
const programs = [{ programcode: 'BP', program: 'B Pharm', exams: 3, bytype: { Regular: 2, Supplementary: 1 }, regulations: ['R'], years: [{ assignmentid: 'A', academicyear: '2026-27', regulation: 'R', exams: 3, bytype: { Regular: 2, Supplementary: 1 } }] }];

beforeEach(() => {
  jest.clearAllMocks();
  ep1.mockImplementation(async ({ url }) => {
    if (url.endsWith('/v2/programs')) return { data: { programs } };
    if (url.includes('/program?')) return { data: { assignment, exams: [{ examcode: 'E1', exam: 'End semester 2026', type: 'Regular', summary }] } };
    if (url.includes('/details?')) return { data: { assignment, exam: { examcode: 'E1', exam: 'End semester 2026' }, rows: [{ _id: 'R1', student: 'Asha', regno: 'S1', paymentstatus: 'Paid' }, { _id: 'R2', student: 'Ravi', regno: 'S2', paymentstatus: 'Unpaid' }] } };
    return { data: {} };
  });
});

function Location() { return <output data-testid="location">{useLocation().pathname}</output>; }
const mount = path => render(
  <MemoryRouter initialEntries={[path]}>
    <Location />
    <Routes>
      {['', '/:programcode', '/:programcode/:assignmentid', '/:programcode/:assignmentid/:examcode'].map(p => <Route key={p} path={'/exam-coordinator-dashboard-2' + p} element={<Page />} />)}
    </Routes>
  </MemoryRouter>
);

test('drills from programs to academic years, exams and exam metrics', async () => {
  mount('/exam-coordinator-dashboard-2');
  fireEvent.click(await screen.findByText('View academic years'));
  expect(screen.getByTestId('location')).toHaveTextContent('/exam-coordinator-dashboard-2/BP');
  expect(screen.getByText('Supplementary')).toBeInTheDocument();
  fireEvent.click(screen.getByText('View exams'));
  expect(screen.getByTestId('location')).toHaveTextContent('/exam-coordinator-dashboard-2/BP/A');
  fireEvent.click(await screen.findByText('Open exam'));
  expect(screen.getByTestId('location')).toHaveTextContent('/exam-coordinator-dashboard-2/BP/A/E1');
  for (const title of ['Examroll entries', 'Students', 'Exam forms', 'Barcodes']) expect(screen.getByText(title)).toBeInTheDocument();
});

test('metric popup loads colid-scoped details with tabs, search and a New button', async () => {
  mount('/exam-coordinator-dashboard-2/BP/A/E1');
  fireEvent.click((await screen.findByText('Examroll entries')).closest('button'));
  expect(await screen.findByText('Asha')).toBeInTheDocument();
  const call = ep1.mock.calls.map(c => c[0].url).find(u => u.includes('/details?'));
  expect(call).toContain('kind=roll');
  expect(screen.queryByText(/ATKT/)).not.toBeInTheDocument();
  expect(call).toContain('assignmentid=A');
  expect(screen.getByRole('button', { name: 'New' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('tab', { name: 'Unpaid (1)' }));
  expect(screen.queryByText('Asha')).not.toBeInTheDocument();
  expect(screen.getByText('Ravi')).toBeInTheDocument();
});

test('typing in popup search does not re-render the shell or grid until the debounce', async () => {
  jest.useFakeTimers();
  try {
    mount('/exam-coordinator-dashboard-2/BP/A/E1');
    await act(async () => { await Promise.resolve(); });
    fireEvent.click((await screen.findByText('Students')).closest('button'));
    await screen.findByText('Asha');
    const shell = mockShell, grid = mockGrid, requests = ep1.mock.calls.length;
    const box = screen.getByPlaceholderText(/Search name/);
    fireEvent.change(box, { target: { value: 'R' } });
    fireEvent.change(box, { target: { value: 'Ra' } });
    expect(box).toHaveValue('Ra');
    expect(mockShell).toBe(shell);
    expect(mockGrid).toBe(grid);
    act(() => { jest.advanceTimersByTime(250); });
    expect(screen.queryByText('Asha')).not.toBeInTheDocument();
    expect(ep1.mock.calls.length).toBe(requests);
  } finally { jest.useRealTimers(); }
});
