import React from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ep1 from '../api/ep1';
import UniversityRecordsPage, { recordErrors } from './UniversityRecordsPage';
import UniversityReportsPage from './UniversityReportsPage';
import { ApprovalsPage, BookingPage, levelErrors } from './BookingPages';
import TeachingSchemes, { schemeErrors, suggested } from './TeachingSchemes';
import { FacultyBookings, FacultyMarks } from './FacultyBookings';
import { bookingErrors, byDay, rangeOf } from './bookingModel';

let mockShell = 0;
jest.mock('./MenuPageShell', () => ({ __esModule: true, default: ({ children }) => { mockShell++; return <div>{children}</div>; } }));
jest.mock('../api/ep1', () => { const f = jest.fn(); f.get = jest.fn(); f.post = jest.fn(); return { __esModule: true, default: f }; });
jest.mock('./global1', () => ({ __esModule: true, default: { user: 'a@x.in', colid: 1, token: 't' } }));
const show = ui => render(<MemoryRouter>{ui}</MemoryRouter>), type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const F = (f, label, t = 'text', m = {}) => ({ f, label, type: t, section: 'A', ...m }), fields = [F('name', 'Trust name', 'text', { required: true }), F('registrationno', 'Registration number', 'text', { required: true }), F('pan', 'PAN', 'pan'), F('active', 'Active', 'choice', { options: ['Yes', 'No'], initial: 'Yes' })];
const room = { id: 'r1', type: 'Classroom', name: 'S-101', note: 'Block A', capacity: 60 }, room2 = { id: 'r2', type: 'Classroom', name: 'S-102', note: 'Block A', capacity: 30 };
const step = { level: 1, approvers: [{ name: 'Vikram', email: 'v@x.in' }], status: 'Pending' }, req = { _id: 'q1', kind: 'room', requestno: 'RB-1', resourceid: 'r1', resourcename: 'S-101', resourcetype: 'Classroom', when: '05/01/2099, 10:00 to 12:00', startat: '2099-01-05T10:00', endat: '2099-01-05T12:00', reason: 'Guest lecture', participants: 40, requestername: 'Asha', status: 'Pending', step: 0, steps: [step], turn: true };
let busy;
beforeEach(() => { mockShell = 0; busy = {}; ep1.mockReset(); ep1.get.mockReset(); ep1.post.mockReset();
  ep1.get.mockImplementation(async url => ({ data: /\/trust$/.test(url) ? { one: 'trust', many: 'trusts', name: 'name', fields, lists: {}, rows: [{ _id: 't1', name: 'Demo Trust', registrationno: 'E1', active: 'Yes' }] } : /report\/intake/.test(url) ? { columns: [{ key: 'program', label: 'Program' }, { key: 'level', label: 'Level', filter: true }, { key: 'y0', label: '2025-26', num: true, sum: true, year: true }, { key: 'y1', label: '2026-27', num: true, sum: true, year: true }], matrix: true, chart: 'level', rows: [{ _id: 1, program: 'BSc', level: 'UG', y0: 50, y1: 60 }, { _id: 2, program: 'MSc', level: 'PG', y1: 30 }] } : /home$/.test(url) ? { resources: [room, room2], mine: [], ready: ['Classroom'], phone: '' } : /calendar/.test(url) ? { rows: [] } : /approvals$/.test(url) ? { rows: [req], resources: [] } : /schemes\/regulations/.test(url) ? { rows: [{ academicyear: '2026-27', regulation: 'R1', courses: 2 }] } : /schemes\/courses/.test(url) ? { rows: [{ _id: 'c1', program: 'BSc', programcode: 'B', semester: '1', course: 'Optics', coursecode: 'P1', coursetype: 'Theory', credit: 3 }, { _id: 'c2', program: 'BSc', programcode: 'B', semester: '1', course: 'Lab', coursecode: 'P2', coursetype: 'Practical', credit: 1 }] } : /schemes$/.test(url) ? { rows: [{ _id: 's1', name: 'Theory 3-1-0', l: 3, t: 1, p: 0, s: 0, c: 4, code: '3-1-0-0-4', coursetype: 'Theory', active: 'Yes', courses: 0, programs: 0 }] } : {} }));
  ep1.post.mockImplementation(async url => ({ data: /free$/.test(url) ? { busy } : { message: 'Done' } })); });
const wait = ms => act(async () => { await new Promise(r => setTimeout(r, ms)); });

test('same checks as the server: records, bookings, levels and schemes', () => {
  expect(recordErrors('trust', fields, { name: 'demo trust', registrationno: 'E2', pan: '1' }, [{ name: 'Demo Trust', registrationno: 'E1' }])).toEqual({ name: 'This is already added', pan: 'PAN looks like AAATA1234A' });
  const v = { fromdate: '2027-01-05', todate: '2027-01-05', fromtime: '10:00', totime: '12:00', reason: 'Lecture', participants: '61' }, now = '2026-12-24T10:00'; expect(Object.keys(bookingErrors('room', v, room, now))).toEqual(['participants']); expect(bookingErrors('room', { ...v, totime: '09:00', participants: 2 }, room, now).totime).toBeTruthy(); expect(bookingErrors('vehicle', { ...v, participants: 2 }, room, now).pickup).toBeTruthy();
  expect(rangeOf({ fromdate: '2099-01-01', todate: '2099-01-01', wholeday: true })).toBeNull(); expect(byDay([{ startat: '2027-01-05T22:00', endat: '2027-01-07T00:00' }]).get('2027-01-06')[0]).toMatchObject({ from: '00:00', to: '24:00' }); expect(byDay([{ startat: '2027-01-05T22:00', endat: '2027-01-07T00:00' }]).has('2027-01-07')).toBe(false);
  expect(levelErrors({ level: 0 }, [])).toEqual({ level: expect.any(String), approveremail: expect.any(String) }); expect(suggested({ l: 3, t: 1, p: 3 })).toBe(5.5); expect(schemeErrors({ name: 'A', l: 3, c: 3, coursetype: 'Practical' }).p).toBeTruthy();
});
test('trust editor: inline errors, no page redraw while typing, saves the latest values', async () => {
  show(<UniversityRecordsPage kind="trust" />); await screen.findByText('Demo Trust'); fireEvent.click(screen.getByRole('button', { name: 'Add trust' })); const calls = ep1.get.mock.calls.length, shells = mockShell;
  fireEvent.click(screen.getByRole('button', { name: 'Save' })); expect(screen.getByText('Enter the trust name')).toBeInTheDocument(); expect(ep1.post).not.toHaveBeenCalled();
  type('Trust name *', 'New Trust'); type('Registration number *', 'E9'); expect(mockShell).toBe(shells); expect(ep1.get.mock.calls.length).toBe(calls);
  fireEvent.click(screen.getByRole('button', { name: 'Save' })); await waitFor(() => expect(ep1.post).toHaveBeenCalled()); expect(ep1.post.mock.calls[0][1].data).toMatchObject({ name: 'New Trust', registrationno: 'E9', active: 'Yes' });
});
test('intake matrix shows seats, change and total', async () => { show(<UniversityReportsPage name="intake" />); const table = await screen.findByRole('table', { name: 'Intake matrix' }); expect(within(table).getByText('+10')).toBeInTheDocument(); expect(within(table).getByText('90')).toBeInTheDocument(); });
test('booking: typing does not reload the list, a clash blocks sending, a free time is sent', async () => {
  busy = { r1: 'S-101 is booked on 05/01/2027, 10:00 to 11:00 (Class: Optics)' };
  show(<BookingPage kind="room" />); await screen.findByText('S-101'); const homes = () => ep1.get.mock.calls.filter(c => /home$/.test(c[0])).length, n = homes(), shells = mockShell;
  const d = new Date(Date.now() + 20 * 864e5).toISOString().slice(0, 10); type('From date', d); type('From time', '10:00'); type('To time', '12:00'); expect(mockShell).toBe(shells); await screen.findByText('Busy'); expect(homes()).toBe(n);
  fireEvent.click(screen.getByRole('button', { name: 'See calendar of S-101' })); expect(await screen.findByText('Not free.')).toBeInTheDocument(); expect(screen.getByRole('button', { name: 'Send for approval' })).toBeDisabled();
  busy = {}; const dialog = screen.getByRole('dialog'); fireEvent.change(within(dialog).getByLabelText('To time'), { target: { value: '13:00' } }); await within(dialog).findByText('S-101 is free at this time.');
  type('Reason *', 'Guest lecture'); type('Number of participants *', '40'); type('Special requests', 'Projector'); fireEvent.click(screen.getByRole('button', { name: 'Send for approval' })); await waitFor(() => expect(ep1.post.mock.calls.some(c => /save$/.test(c[0]))).toBe(true));
  expect(ep1.post.mock.calls.find(c => /save$/.test(c[0]))[1]).toMatchObject({ resourceid: 'r1', fromdate: d, todate: d, fromtime: '10:00', totime: '13:00', reason: 'Guest lecture', participants: '40', specialrequests: 'Projector' });
});
test('approvals: a reason is needed to reject', async () => {
  show(<ApprovalsPage kind="room" />); fireEvent.click(await screen.findByRole('button', { name: 'Open RB-1' })); await wait(20); fireEvent.click(screen.getByRole('button', { name: 'Reject' })); expect(screen.getByText('Enter the reason for rejecting')).toBeInTheDocument(); expect(ep1.post).not.toHaveBeenCalled();
  type('Remarks (required to reject)', 'Repairs'); fireEvent.click(screen.getByRole('button', { name: 'Reject' })); await waitFor(() => expect(ep1.post).toHaveBeenCalled()); expect(ep1.post.mock.calls[0][1]).toEqual({ id: 'q1', decision: 'Reject', remarks: 'Repairs' });
});
test('teaching scheme: a theory scheme cannot go to a practical course', async () => {
  show(<TeachingSchemes year="2026-27" onClose={() => {}} />); fireEvent.click(await screen.findByRole('button', { name: 'Apply Theory 3-1-0' })); await screen.findByText('Optics'); fireEvent.click(screen.getByRole('button', { name: 'Select all 2' })); expect(screen.getByRole('button', { name: 'Apply' })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'Leave them out' })); fireEvent.click(screen.getByRole('button', { name: 'Apply' })); await waitFor(() => expect(ep1.post).toHaveBeenCalled()); expect(ep1.post.mock.calls[0][1]).toEqual({ schemeid: 's1', courseids: ['c1'] });
});
test('faculty dashboard: booking cards and marks entry', async () => {
  const go = jest.fn(); const { unmount } = show(<FacultyBookings area="" go={go} />); fireEvent.click(screen.getByRole('button', { name: 'Open Meeting room booking' })); expect(go).toHaveBeenCalledWith({ area: 'meeting' }); unmount();
  ep1.mockResolvedValue({ data: { rows: [{ _id: 'a1', course: 'Optics', component: 'Internal', window: 'Open', percent: 20, startdate: '2026-12-01', enddate: '2026-12-31', exam: 'Winter' }] } }); show(<FacultyMarks id="" go={go} onToast={() => {}} />); fireEvent.click(await screen.findByRole('button', { name: 'Open Optics Internal' })); expect(go).toHaveBeenCalledWith({ sheet: 'a1' });
});
