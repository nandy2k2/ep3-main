import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ep1 from '../api/ep1';
import InvigilatorDashboardNew from './InvigilatorDashboardNew';
import MyInvigilationPage, { UfmApprovalsPage } from './MyInvigilationPage';
import { caseErrors, decideErrors, dutyMap, filterPlaces, readMarks, reason } from './invigilatorModel';

jest.mock('../api/ep1', () => ({ __esModule: true, default: Object.assign(jest.fn(), { get: jest.fn(), post: jest.fn() }) }));
jest.mock('./global1', () => ({ __esModule: true, default: { token: 't', colid: 7 } }));
jest.mock('./menuall', () => () => null);
jest.mock('./OnboardingKit', () => ({ ...jest.requireActual('./OnboardingKit'), Page: ({ title, actions, children }) => <div><h1>{title}</h1>{actions}{children}</div> }));
const layout = { rows: 1, columns: 3, cells: ['SSS'], door: 'right' }, sit = { key: '2099-01-05|600', date: '2099-01-05', slot: '10:00 AM - 1:00 PM', start: 600, end: 780 }, course = (coursecode, programcode) => ({ course: `Course ${coursecode}`, coursecode, program: programcode, programcode, semester: '1', semkey: '1', examcode: 'E1' });
const place = (id, c) => ({ id: `${sit.key}|${id}`, sitting: sit.key, room: id, seats: [['A1', c], ['A2', c]], present: 0, absent: 0, ufm: 0, people: [] }), who = (n, x = {}) => ({ email: `${n}@x.in`, name: n, department: 'Commerce', maxduties: 0, off: [], active: 'Yes', load: 0, ...x });
const BOARD = { sittings: [sit], rooms: ['r1', 'r2'].map(id => ({ id, campus: 'Main', building: 'Block A', floor: 'Ground', room: id === 'r1' ? '101' : '102', seats: 3, layout })), places: [place('r1', 0), place('r2', 1)], courses: [course('C1', 'BCOM'), course('C2', 'BBA')], eligible: 4, seated: 4, undated: 0, made: 1, today: '2026-12-25', people: [who('Asha'), who('Kabir'), who('Tara', { off: ['2099-01-05'] })], busy: [] };
const HOME = { years: ['2026-27'], academicyear: '2026-27', students: 4, present: 0, absent: 0, rooms: 2, covered: 1, days: [{ key: sit.key, date: sit.date, slot: sit.slot, students: 4, present: 0, absent: 0, rooms: 2, covered: 1, over: false, today: false }], people: 3, duties: 1, cases: { total: 1, waiting: 1, returned: 0, approved: 0, rejected: 0, older: 0 }, levels: 1, approvers: 1 };
const stu = (id, x = {}) => ({ id, seat: id, mine: true, regno: `R${id}`, student: `Student ${id}`, seatno: '', program: 'BCom', programcode: 'BCOM', semester: '1', course: 'Course C1', coursecode: 'C1', mark: '', by: '', locked: false, ufm: '', caseno: '', ...x }), ROOM = { sitting: sit, room: { id: 'r1', room: '101', layout }, today: sit.date, open: true, isToday: true, incidents: ['Copying', 'Mobile phone'], invigilators: [{ email: 'a', name: 'Asha', attendance: '' }], students: [stu('A1'), stu('A2'), stu('A3', { locked: true, mark: 'Present' })] };
const CASE = { id: 'c1', caseno: 'UFM-00001', approval: 'Pending', step: 0, steps: [{ level: 1, name: 'Centre', approvers: [{ email: 'z', name: 'Zoya' }], status: 'Pending' }], history: [], student: 'Student A1', regno: 'RA1', incidenttype: 'Copying', details: 'A chit was found', turn: true, decided: false, coursecode: 'C1', date: sit.date }, MY = { name: 'Asha', today: sit.date, incidents: ROOM.incidents, cases: [], duties: [{ id: 'd1', date: sit.date, slot: sit.slot, roomid: 'r1', campus: 'Main', building: 'Block A', room: '101', floor: 'Ground', layout, seats: [['A1', '', false]], students: 3, present: 1, absent: 0, ufm: 0, courses: ['C1'], attendance: '', state: 'today' }] };
beforeEach(() => { ep1.get.mockReset(); ep1.post.mockReset(); ep1.post.mockResolvedValue({ data: { message: 'Saved now' } }); ep1.get.mockImplementation(async url => ({ data: { '/home': HOME, '/board': BOARD, '/my/home': MY, '/my/room': ROOM, '/room': ROOM, '/ufm/list': { rows: [CASE], office: true, actions: ['Warning', 'Other'], levels: 1 }, '/levels': { rows: [], waiting: 0, idle: 0 } }[url.split('invigilator-dashboard-new')[1]] })); });
const show = (q, Page = InvigilatorDashboardNew) => render(<MemoryRouter initialEntries={[`/x${q}`]}><Page /></MemoryRouter>), sent = path => ep1.post.mock.calls.filter(c => c[0].endsWith(path)).map(c => c[1]);

test('rules: free people, filters, attendance file and forms', () => {
  const p = BOARD.places[0], q = BOARD.places[1], d = dutyMap(BOARD, { [q.id]: ['Asha@x.in'] });
  expect(reason(BOARD.people[0], p, sit, d)).toBe('Has another room at this time'); expect(reason(BOARD.people[1], p, sit, d)).toBe(''); expect(reason(BOARD.people[2], p, sit, d)).toBe('Not available on this day'); expect(reason(who('Kabir', { maxduties: 1 }), p, sit, new Map([['Kabir@x.in', [{ sitting: { ...sit, key: 'k', date: '2099-01-06' }, room: 'r2' }]]]))).toMatch(/most duties/);
  expect(filterPlaces(BOARD, { programs: [{ programcode: 'BBA' }], semesters: [], courses: [], query: '' }).map(x => x.room)).toEqual(['r2']);
  expect(readMarks([{ regno: 'ra1', attendance: 'A' }, { regno: 'RA1', attendance: 'P' }, { regno: 'zz', attendance: 'P' }, { regno: 'RA3', attendance: 'Absent' }, { regno: 'RA2', attendance: 'x' }], ROOM.students).map(r => r.error)).toEqual(['', 'This student is in the file twice', 'This student is not in this room', expect.stringMatching(/answer book/), 'Enter Present or Absent']);
  expect(Object.keys(caseErrors({ incidenttype: '', details: 'short' }))).toEqual(['incidenttype', 'details']); expect(decideErrors({ decision: 'Approve' }).action).toBeTruthy(); expect(decideErrors({ decision: 'Reject', remarks: '' }).remarks).toBeTruthy(); expect(decideErrors({ decision: 'Approve', action: 'Warning' })).toEqual({});
});
test('the cards show the figures and open their screens', async () => {
  show(''); expect(await screen.findByRole('button', { name: 'Allot invigilators' })).toBeInTheDocument(); expect(screen.getByText('1 of 2 rooms covered')).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'UFM approval steps' })); expect(await screen.findByText('No approval steps yet')).toBeInTheDocument();
});
test('a room is filled by hand and saved', async () => {
  show('?view=rooms&session=Odd&type=External'); fireEvent.click((await screen.findAllByRole('button', { name: 'Add invigilator' }))[0]); fireEvent.click(screen.getByRole('button', { name: /^Tara,.*Not available on this day/ })); expect(screen.getByRole('button', { name: 'Save invigilators' })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: /^Asha, 0 duties/ })); expect(screen.getByRole('button', { name: 'Remove Asha from room 101' })).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'Save invigilators' })); await waitFor(() => expect(sent('/save')[0]).toMatchObject({ session: 'Odd', type: 'External', rows: [{ id: BOARD.places[0].id, emails: ['Asha@x.in'] }] }));
});
test('random allotment is a suggestion until it is saved', async () => {
  ep1.post.mockResolvedValue({ data: { rows: [{ id: BOARD.places[1].id, emails: ['Kabir@x.in'] }], gaps: [{ id: BOARD.places[0].id, short: 1 }], message: '1 room filled' } }); show('?view=rooms&session=Odd&type=External'); fireEvent.click(await screen.findByRole('button', { name: 'Allot at random' })); fireEvent.click(await screen.findByRole('button', { name: 'Suggest invigilators' }));
  expect(await screen.findByRole('button', { name: 'Remove Kabir from room 102' })).toBeInTheDocument(); expect(sent('/plan')[0]).toMatchObject({ mode: 'room', count: '1', keep: true, places: BOARD.places.map(p => p.id) }); expect(screen.getByText(/Not enough free invigilators/)).toBeInTheDocument(); expect(sent('/save')).toHaveLength(0);
});
test('the invigilator marks attendance by tapping seats', async () => {
  show('', MyInvigilationPage); fireEvent.click(await screen.findByRole('button', { name: /^Open room 101/ })); fireEvent.click(await screen.findByRole('button', { name: /^A1 Student A1/ })); fireEvent.click(screen.getByRole('button', { name: /^A1 Student A1, Present/ })); expect(screen.getByRole('button', { name: /^A1 Student A1, Absent/ })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /^A3 Student A3, Present/ })); expect(screen.getByRole('button', { name: /^A3 Student A3, Present/ })).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'Mark the rest present' })); fireEvent.click(screen.getByRole('button', { name: 'Save attendance' }));
  await waitFor(() => expect(sent('/my/attendance')[0]).toEqual({ date: sit.date, slot: sit.slot, room: 'r1', marks: [{ id: 'A1', mark: 'Absent' }, { id: 'A2', mark: 'Present' }] }));
});
test('selected students are flagged for UFM', async () => {
  show('', MyInvigilationPage); fireEvent.click(await screen.findByRole('button', { name: /^Open room 101/ })); fireEvent.click(await screen.findByRole('radio', { name: 'Select for UFM' })); fireEvent.click(screen.getByRole('button', { name: /^A1 Student A1/ })); fireEvent.click(screen.getByRole('button', { name: /^A2 Student A2/ })); fireEvent.click(screen.getByRole('button', { name: 'Flag UFM (2)' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Report UFM case' })); expect(await screen.findByText('Choose what happened')).toBeInTheDocument(); expect(sent('/my/ufm')).toHaveLength(0); fireEvent.mouseDown(screen.getByLabelText('What happened *')); fireEvent.click(await screen.findByRole('option', { name: 'Copying' })); fireEvent.change(screen.getByLabelText('Details *'), { target: { value: 'A chit was found at 11' } }); fireEvent.click(screen.getByRole('button', { name: 'Report UFM case' }));
  await waitFor(() => expect(sent('/my/ufm')[0]).toMatchObject({ ids: ['A1', 'A2'], incidenttype: 'Copying' }));
});
test('an approver decides a case', async () => {
  show('', UfmApprovalsPage); fireEvent.click(await screen.findByRole('button', { name: 'Open UFM-00001 of Student A1' })); fireEvent.click(await screen.findByRole('button', { name: 'Decide' })); fireEvent.click(await screen.findByRole('button', { name: 'Approve' })); expect(await screen.findByText('Choose the action')).toBeInTheDocument(); fireEvent.mouseDown(screen.getByLabelText('Action *')); fireEvent.click(await screen.findByRole('option', { name: 'Warning' })); fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
  await waitFor(() => expect(sent('/ufm/decide')[0]).toEqual({ ids: ['c1'], decision: 'Approve', action: 'Warning', remarks: '' }));
});
