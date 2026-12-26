import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ep1 from '../api/ep1';
import RoomMaster from './ExamConductRooms';
import AllotSeats from './ExamConductAllot';
import { seatingHtml, seatingSheets } from './examSeatingPrint';
import { addColumn, count, draw, floorRank, paint, placesOf, sizeErrors, sizeOf, suggest } from './examConductRoomsModel';

jest.mock('../api/ep1', () => ({ __esModule: true, default: Object.assign(jest.fn(), { get: jest.fn(), post: jest.fn() }) }));
jest.mock('./global1', () => ({ __esModule: true, default: { token: 't', colid: 7 } }));
jest.mock('./menuall', () => () => null);
const ROOM = { id: 'r1', campus: 'Main', building: 'Block A', floor: 'Ground', room: '101', blockno: '', seats: 4, layout: draw({ rows: 2, seats: 2, group: 1 }), ready: true, status: 'Approved' }, S1 = { key: 'd1', date: '2026-12-07', slot: '10:00 AM - 1:00 PM', start: '10:00', end: '13:00' };
const st = (id, code, x = {}) => ({ id, regno: `R${id}`, student: `Student ${id}`, section: '', program: 'Commerce', programcode: 'BCOM', semester: '1', course: code, coursecode: code, examcode: 'E', room: '', seat: '', locked: false, sitting: 'd1', ...x });
beforeEach(() => { ep1.get.mockReset(); ep1.post.mockReset(); });

test('drawing: size, walkway, paint and names', () => {
  expect(count(ROOM.layout)).toBe(4); expect(ROOM.layout.cells).toEqual(['SGS', 'SGS']); const l = paint(ROOM.layout, [[0, 0]], 'X'); expect(count(l)).toBe(3); expect(placesOf(l)[0].map(p => p.seat)).toEqual(['A1', '', 'A2']); expect(addColumn(l, 3, 'S').cells[0]).toBe('XGSS'); expect(sizeErrors({ rows: '41', seats: '0', group: '' })).toEqual({ rows: '1 to 40', seats: '1 to 40' }); expect(suggest([ROOM, { ...ROOM, id: 'r2' }], new Map(), 5, 1)).toEqual(['r1', 'r2']);
});
test('a room is drawn and saved with its layout', async () => {
  ep1.get.mockResolvedValue({ data: { rooms: [ROOM], buildings: [{ id: 'b', campus: 'Main', building: 'Block A', floors: ['Ground'] }], sources: 0 } }); ep1.post.mockResolvedValue({ data: { message: '1 room added' } });
  render(<MemoryRouter><RoomMaster onClose={jest.fn()} /></MemoryRouter>); expect(await screen.findByRole('button', { name: 'Room 101, 4 seats' })).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'Add rooms' })); expect(await screen.findByLabelText('Room numbers *')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Add' })); expect(screen.getByText('Enter the room number')).toBeInTheDocument(); fireEvent.change(screen.getByLabelText('Room numbers *'), { target: { value: '201 to 202' } }); fireEvent.click(screen.getByRole('radio', { name: 'Not in use' })); fireEvent.click(screen.getByRole('button', { name: 'Seat A1' })); expect(screen.getByRole('button', { name: 'Seat A1, not in use' })).toBeInTheDocument(); expect(screen.getByText('35 seats')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Add' })); await waitFor(() => expect(ep1.post).toHaveBeenCalledWith(expect.stringContaining('/rooms/save'), expect.objectContaining({ building: 'Block A', floor: 'Ground', room: '201 to 202', layout: expect.objectContaining({ cells: expect.arrayContaining(['XSGSSGSS']) }) }), expect.anything()));
});
test('students are placed by clicking a seat, swapped, and only then saved', async () => {
  const open = { left: 1, undated: 0, sittings: [S1], rooms: [ROOM], students: [st('1', 'C1'), st('2', 'C2'), st('3', 'C1', { room: 'r1', seat: 'B1', locked: true })], taken: [{ sitting: 'd1', room: 'r1', seat: 'B2', coursecode: 'Z', regno: '' }], ollama: [] }, done = jest.fn();
  ep1.post.mockImplementation(async url => ({ data: url.endsWith('/open') ? open : { message: 'Seats saved for 2 students' } })); render(<AllotSeats scope={{ type: 'External' }} rows={[{ id: 'a' }]} title="Commerce" onClose={jest.fn()} onDone={done} onDates={jest.fn()} />);
  fireEvent.click(await screen.findByRole('radio', { name: /Visually/ })); expect(screen.getByText(/1 entry left out: not eligible/)).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'Seat B2, another exam' })); expect(await screen.findByText('This seat is used by another exam at this time')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Seat A1, empty' })); fireEvent.click(await screen.findByLabelText('Choose R1')); fireEvent.click(screen.getByLabelText('Choose R2')); fireEvent.click(screen.getByRole('button', { name: 'Place 2 students' })); expect(await screen.findByRole('button', { name: 'Seat A2, Student 2', hidden: true })).toBeInTheDocument();
  await waitFor(() => expect(screen.queryByText('Seat A1, room 101')).toBeNull()); fireEvent.click(screen.getByRole('button', { name: 'Seat A1, Student 1' })); fireEvent.click(screen.getByRole('button', { name: 'Seat A2, Student 2' })); expect(screen.getByRole('button', { name: 'Seat A1, Student 2' })).toBeInTheDocument(); expect(ep1.post).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole('button', { name: 'Save seating' })); await waitFor(() => expect(done).toHaveBeenCalled()); expect(ep1.post).toHaveBeenCalledWith(expect.stringContaining('/seating/save'), expect.objectContaining({ ids: ['a'], rows: [{ id: '1', room: 'r1', seat: 'A2' }, { id: '2', room: 'r1', seat: 'A1' }] }), expect.anything());
});
test('the automatic plan fills the map but does not save', async () => {
  ep1.post.mockImplementation(async url => ({ data: url.endsWith('/open') ? { left: 0, undated: 0, sittings: [S1], rooms: [ROOM], students: [st('1', 'C1'), st('2', 'C2')], taken: [], ollama: [] } : { rows: [{ id: '1', room: 'r1', seat: 'A1' }, { id: '2', room: 'r1', seat: 'A2' }], clear: ['1', '2'], near: 0, left: 0, notes: [], message: '2 students placed in 1 room' } }));
  render(<AllotSeats scope={{}} rows={[{ id: 'a' }]} title="Commerce" onClose={jest.fn()} onDone={jest.fn()} onDates={jest.fn()} />); fireEvent.click(await screen.findByRole('button', { name: 'Place 2 students' })); expect(await screen.findByText(/2 students placed in 1 room. Check the map/)).toBeInTheDocument(); expect(screen.getByRole('button', { name: 'Seat A1, Student 1' })).toBeInTheDocument(); expect(screen.getByText('2 changes not saved')).toBeInTheDocument(); expect(ep1.post).toHaveBeenLastCalledWith(expect.stringContaining('/seating/plan'), expect.objectContaining({ rooms: ['r1'], mode: 'auto', sitting: 'd1' }), expect.anything());
});
test('print and Excel', () => {
  const row = { sitting: 'd1', date: S1.date, slot: S1.slot, roomid: 'r1', campus: 'Main', building: 'Block A', floor: 'Ground', room: '101', seat: 'A1', regno: 'R1', student: '<b>Asha</b>', section: '', seatno: '7', program: 'Commerce', programcode: 'BCOM', semester: '1', course: 'Law', coursecode: 'C1', exam: 'E', examcode: 'E' }, data = { rows: [row], rooms: [ROOM], institution: { institutionname: 'Demo' } };
  const html = seatingHtml(data, ['plan', 'list', 'sheet', 'rooms']); expect(html.match(/class="page"/g)).toHaveLength(4); expect(html).toContain('&lt;b&gt;Asha'); expect(html).not.toContain('<b>Asha'); expect(seatingHtml(data, ['list'], { names: false })).not.toContain('Asha'); const s = seatingSheets(data); expect(s.map(x => x[0])).toEqual(['Student list', 'Room summary', 'Seating plans']); expect(s[2][1][2][0]).toBe('A1: R1 (C1)');
});
test('floors run from the ground up and the size boxes match the drawing', () => { expect(['First', 'Lab wing', 'Ground', '2nd'].sort((a, b) => floorRank(a) - floorRank(b))).toEqual(['Ground', 'First', '2nd', 'Lab wing']); expect(sizeOf({ cells: ['SSSGSSS', 'SSSGSSS'] })).toEqual({ rows: '2', seats: '6', group: '3' }); });
