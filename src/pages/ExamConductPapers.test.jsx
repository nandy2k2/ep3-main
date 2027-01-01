import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ep1 from '../api/ep1';
import AdmitCards, { detailErrors } from './ExamAdmitCards';
import RoomSheets from './ExamRoomSheets';
import { CARDS, admitHtml } from './examAdmitCardsPrint';
import { roomSheets } from './examRoomSheetsPrint';

jest.mock('../api/ep1', () => ({ __esModule: true, default: Object.assign(jest.fn(), { get: jest.fn(), post: jest.fn() }) }));
jest.mock('./global1', () => ({ __esModule: true, default: { token: 't', colid: 7 } }));
jest.mock('./menuall', () => () => null);
jest.setTimeout(30000);
const ticket = n => ({ id: `e|r${n}`, ticket: { institution: { institutionname: 'Demo University', address: 'City' }, student: { name: `<b>Student ${n}</b>`, regno: `R${n}`, fathername: 'Parent' }, exam: { exam: 'Winter', examcode: 'E', program: 'Commerce', programcode: 'BCOM' }, rows: [{ _id: `p${n}`, course: 'Lab', coursecode: 'C2', coursetype: 'Practical', examdate: '2026-12-07', examslot: '10:00 AM', semester: '1' }, { _id: `t${n}`, course: 'Law', coursecode: 'C1', coursetype: 'Theory', examdate: '2026-12-08', examslot: '10:00 AM', semester: '1' }] } });
const person = (n, x = {}) => ({ _id: `i${n}`, sitting: 'd1', roomid: 'r1', room: '101', examroom: '101', building: 'A', campus: 'M', blockno: '7', date: '2026-12-07', slot: '10 AM', examdate: '2026-12-07', examslot: '10 AM', regno: `R${n}`, student: `Student ${n}`, section: 'A', examseatno: `90${n}`, seatno: '', shortbarcode: '', payment: 'Unpaid', exam: 'Winter', examcode: 'E', program: 'Commerce', programcode: 'BCOM', semester: '1', course: 'Law', coursecode: 'C1', ...x });
const DATA = { hidden: 0, institution: { institutionname: 'Demo University', address: 'City' }, rooms: [], rows: [person(1, { payment: 'Paid' }), person(2), person(3, { roomid: 'r2', room: '102', examroom: '102', examseatno: '' })], rolls: ['r1', 'r2'].map(k => ({ sheet: `d1|${k}`, subjects: [{ coursecode: 'C1', course: 'Law', type: 'Th' }], rows: (k === 'r1' ? [1, 2] : [3]).map(n => ({ regno: `R${n}`, student: `<i>Student ${n}`, fathername: '', batch: '2026', course: 'Commerce', branch: 'BCOM', semesteryear: '1', status: 'Main', marks: [1] })), exam: { examname: 'Winter' }, institute: 'Demo', centre: 'Room' })) };
beforeEach(() => { ep1.get.mockReset(); ep1.post.mockReset(); });

const card = async f => { const html = await admitHtml(f, [ticket(1), ticket(2)], { centre: 'North Centre', term: 'semester', details: { school: 'School of Law' } }); return { html, text: new DOMParser().parseFromString(html, 'text/html').body.textContent }; };
test.each(CARDS.map(c => c[0]))('admit card %s draws every student and escapes names', async f => { const { html, text } = await card(f); expect(text).toContain('R1'); expect(text).toContain('R2'); expect(html).not.toContain('<b>Student'); expect(html).toContain('position:static!important'); });
test.each(['2', '2a', '2b', '3'])('admit card %s carries its own styles', async f => { expect((await card(f)).html).toMatch(/\.card-[^{]+\{[^}]*210mm/); });
test('what differs between the formats', async () => {
  const b = (await card('2b')).text; expect(b).toContain('North Centre'); expect(b.indexOf('Law')).toBeLessThan(b.indexOf('Lab')); expect((await card('3')).text).toContain('Semester'); const s = await card('S1'); expect(s.html.match(/class="s1-sheet"/g)).toHaveLength(2); expect(s.text).toContain('School of Law'); expect((await card('S2')).text).toContain('(Deputy COE)'); expect((await card('S3')).text).toContain('(Deputy Registrar)');
});
test('admit cards: centre is needed for 2b, preview asks for the chosen students only', async () => {
  const s = n => ({ id: `e|r${n}`, regno: `R${n}`, student: `Student ${n}`, email: '', section: '', program: 'Commerce', programcode: 'BCOM', semester: '1', exam: 'Winter', examcode: 'E', courses: 2, undated: n === 2 ? 1 : 0 });
  ep1.post.mockImplementation(async (url, b) => ({ data: url.endsWith('/open') ? { students: [s(1), s(2)], left: 1, centers: [{ name: 'North Centre', code: 'N' }] } : { tickets: b.students.map(k => ticket(k.slice(-1))) } }));
  render(<MemoryRouter><AdmitCards scope={{ type: 'External' }} rows={[{ id: 'a' }]} title="Commerce" onClose={jest.fn()} /></MemoryRouter>); expect(await screen.findByText(/1 student is not eligible/)).toBeInTheDocument(); expect(screen.getAllByRole('radio')).toHaveLength(7); expect(screen.getByText(/papers without an exam date/)).toBeInTheDocument();
  fireEvent.click(screen.getByLabelText('Select R2')); fireEvent.click(screen.getByRole('radio', { name: 'Admit card 2b' })); fireEvent.click(screen.getByRole('button', { name: 'Preview' })); expect((await screen.findAllByText('Choose or type the examination centre')).length).toBeGreaterThan(0); expect(ep1.post).toHaveBeenCalledTimes(1);
  fireEvent.change(screen.getByLabelText(/Examination centre/), { target: { value: 'North Centre' } }); fireEvent.click(screen.getByRole('button', { name: 'Preview' })); const frame = await screen.findByTitle('Preview'); expect(frame.getAttribute('srcdoc')).toContain('North Centre'); expect(ep1.post).toHaveBeenLastCalledWith(expect.stringContaining('/admit-cards/make'), expect.objectContaining({ format: '2b', students: ['e|r1'], ids: ['a'] }), expect.anything());
  expect(detailErrors({ email: 'x', phone: 'ab' })).toEqual({ email: 'Enter a correct email', phone: 'Enter a correct phone number' }); expect(detailErrors({ email: '', phone: '' })).toEqual({});
});
test('room sheets in all formats', () => {
  const on = new Set(['d1|r1', 'd1|r2']), one = new Set(['d1|r1']); let o = roomSheets(DATA, { format: 'rolllist', on }); expect([o.sheets, o.landscape]).toEqual([2, true]); expect(o.html).toContain('&lt;i&gt;Student 1'); expect(roomSheets(DATA, { format: 'rolllist', on: one }).html).not.toContain('Student 3');
  for (const f of ['s2', 's2a']) { o = roomSheets(DATA, { format: f, on, identifier: 'regno', payment: 'All' }); expect(o.sheets).toBe(4); expect(o.html).toContain('R3'); } o = roomSheets(DATA, { format: 's2b', on, identifier: 'regno', payment: 'Paid' }); expect(o.sheets).toBe(2); expect(o.html).not.toContain('>R2<'); o = roomSheets(DATA, { format: 's3', on: one, identifier: 'seatno', payment: 'All' }); expect(o.sheets).toBe(1); expect(o.html).toContain('901 - 902'); expect(roomSheets(DATA, { format: 's3', on: new Set() }).html).toBe('');
});
test('the opened room is ticked, and Excel gets the format and rooms', async () => {
  global.URL.createObjectURL = jest.fn(() => 'blob:x'); global.URL.revokeObjectURL = jest.fn(); const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  ep1.post.mockImplementation(async url => ({ data: url.endsWith('/excel') ? { file: 'QQ==' } : DATA })); render(<RoomSheets body={{ ids: ['a'] }} title="Commerce" roomId="r2" onClose={jest.fn()} />); expect(await screen.findByRole('button', { name: /A 102: 1/, pressed: true })).toBeInTheDocument(); expect(screen.getByRole('button', { name: /A 101: 2/, pressed: false })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('radio', { name: 'Supervisor report 3' })); expect(await screen.findByText(/1 student has no seat number yet/)).toBeInTheDocument(); fireEvent.click(screen.getByRole('radio', { name: 'Supervisor sheet 2b' })); expect(screen.getByLabelText('Exam fee')).toBeInTheDocument(); fireEvent.mouseDown(screen.getByLabelText('Students of one room')); fireEvent.click(await screen.findByRole('option', { name: /Separate sheet/ })); fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Excel' })); await waitFor(() => expect(click).toHaveBeenCalled());
  expect(ep1.post).toHaveBeenLastCalledWith(expect.stringContaining('/seating/papers/excel'), expect.objectContaining({ ids: ['a'], format: 's2b', identifier: 'seatno', payment: 'All', lists: 'split', sheets: ['d1|r2'] }), expect.anything()); click.mockRestore();
});
