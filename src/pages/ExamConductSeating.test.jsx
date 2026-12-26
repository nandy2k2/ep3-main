import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import ep1 from '../api/ep1';
import { Barcodes, SeatNumbers, Timetable } from './ExamConductSeating';
import { bars, stickerOps, stickersOf } from './examBarcodeSheets';
import { readSheet, seatErrors, toDate, toTime } from './examConductSeatingModel';

jest.mock('../api/ep1', () => ({ __esModule: true, default: Object.assign(jest.fn(), { get: jest.fn(), post: jest.fn() }) }));
jest.mock('./global1', () => ({ __esModule: true, default: { token: 't', colid: 7 } }));
jest.mock('./examBarcodeSheets', () => ({ ...jest.requireActual('./examBarcodeSheets'), measurer: async () => (v, size) => String(v).length * size * 0.55 }));
const scope = { academicyear: '2026-27', session: 'Odd', type: 'External', examtype: 'Regular' }, chosen = [{ id: 'A' }, { id: 'B' }], done = jest.fn(), noop = () => {};
const c = (id, x = {}) => ({ id, course: `Course ${id}`, coursecode: id, program: 'Commerce', programcode: 'BCOM', semester: '1', regulation: '', examcode: 'E1', exam: 'Exam', count: 5, from: '', to: '', date: '', start: '', end: '', slot: '', attended: false, ...x });
const answer = map => ep1.post.mockImplementation(async (url, body) => { const k = Object.keys(map).find(x => url.endsWith(x)); return { data: typeof map[k] === 'function' ? map[k](body) : map[k] }; });
const last = path => ep1.post.mock.calls.filter(x => x[0].endsWith(path)).at(-1)?.[1];
beforeEach(() => { ep1.post.mockReset(); done.mockReset(); });

test('a timetable is entered by hand, checked, and a holiday needs a second click', async () => {
  answer({ '/timetable/open': { rows: [c('A'), c('B')], from: '', to: '', holidays: [], ollama: [] }, '/timetable/save': b => (b.confirm ? { saved: true, message: 'ok' } : { saved: false, warnings: ['Course A is on a holiday'] }) }); render(<Timetable scope={scope} rows={chosen} onClose={noop} onDone={done} />);
  fireEvent.change(await screen.findByLabelText('Exam date of A'), { target: { value: '2026-12-08' } }); fireEvent.click(screen.getByRole('button', { name: 'Save 1 course' })); expect(await screen.findByText('Enter the start time')).toBeInTheDocument(); expect(last('/timetable/save')).toBeUndefined();
  fireEvent.change(screen.getByLabelText('Start time of A'), { target: { value: '10:00' } }); fireEvent.change(screen.getByLabelText('End time of A'), { target: { value: '09:00' } }); expect(screen.getByText('Must be after the start')).toBeInTheDocument(); fireEvent.change(screen.getByLabelText('End time of A'), { target: { value: '13:00' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save 1 course' })); fireEvent.click(await screen.findByRole('button', { name: 'Save anyway' })); await waitFor(() => expect(done).toHaveBeenCalled()); expect(last('/timetable/save')).toMatchObject({ confirm: true, rows: [{ id: 'A', date: '2026-12-08', start: '10:00', end: '13:00' }] });
});
test('AI needs a model, fills the list and saves nothing by itself', async () => {
  answer({ '/timetable/open': { rows: [c('A'), c('B')], from: '2026-12-07', to: '2026-12-20', holidays: [], ollama: [] }, '/timetable/plan': { message: '2 courses planned', rows: [{ id: 'A', date: '2026-12-08', start: '10:00', end: '13:00', by: 'ai', note: 'Hard paper first' }, { id: 'B', date: '2026-12-09', start: '10:00', end: '13:00', by: 'auto', note: '' }] } }); render(<Timetable scope={scope} rows={chosen} onClose={noop} onDone={done} />);
  fireEvent.click(await screen.findByRole('radio', { name: /With AI/ })); fireEvent.click(screen.getByRole('button', { name: 'Plan with AI' })); expect(await screen.findByText('Hard paper first')).toBeInTheDocument(); expect(last('/timetable/plan')).toMatchObject({ mode: 'ai', ids: ['A', 'B'], from: '2026-12-07' }); expect(last('/timetable/plan').model).toBeTruthy(); expect(screen.getByLabelText('Exam date of B')).toHaveValue('2026-12-09'); expect(screen.getByRole('button', { name: 'Save 2 courses' })).toBeEnabled(); expect(last('/timetable/save')).toBeUndefined();
});
const p = (n, x = {}) => ({ key: `e1|r${n}`, examcode: 'E1', programcode: 'BCOM', semester: '1', regno: `R${n}`, student: `Student ${n}`, section: 'A', coursecode: '', seatno: '', missing: 2, courses: 2, locked: false, mixed: false, ...x });
test('seat numbers are given automatically or typed without repeats', async () => {
  answer({ '/seats/open': { left: 2, rows: [p(1, { seatno: '1001', missing: 0 }), p(2), p(3)] }, '/seats/auto': { fresh: 2, kept: 1, locked: 0, first: '1002', last: '1003', sample: [{ seatno: '1002', regno: 'R2', student: 'Student 2' }], message: 'ok' }, '/seats/save': { message: 'ok' } }); render(<SeatNumbers scope={scope} rows={chosen} onClose={noop} onDone={done} />); expect(await screen.findByText('2 students are left out: not eligible for an admit card.')).toBeInTheDocument();
  expect(await screen.findByText('1002 to 1003', {}, { timeout: 3000 })).toBeInTheDocument(); fireEvent.change(screen.getByLabelText('First number *'), { target: { value: '0' } }); expect(screen.getByText('Enter a number from 1')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('tab', { name: 'Enter by hand' })); fireEvent.change(screen.getByLabelText('Seat no of R2'), { target: { value: '1001' } }); expect(screen.getByText('Also given to Student 1')).toBeInTheDocument(); expect(screen.getByRole('button', { name: 'Save 1 number' })).toBeDisabled(); fireEvent.change(screen.getByLabelText('Seat no of R2'), { target: { value: 'b7' } }); fireEvent.click(screen.getByRole('button', { name: 'Save 1 number' })); await waitFor(() => expect(done).toHaveBeenCalled()); expect(last('/seats/save')).toMatchObject({ by: 'exam', rows: [{ key: 'e1|r2', seatno: 'b7' }] });
});
const s = (n, x = {}) => ({ id: `s${n}`, regno: `R${n}`, student: `Student ${n}`, section: 'A', program: 'Commerce', programcode: 'BCOM', semester: '1', course: 'Law', coursecode: 'C1', examcode: 'E1', exam: 'Exam', examdate: '2026-12-08', blockno: '4', seatno: '1001', code: `1234567${n}`, locked: false, ...x });
test('short codes are made first, then stickers appear in the chosen format', async () => {
  let made = false; const changed = jest.fn(); answer({ '/codes/open': () => ({ left: 1, rows: [s(1), s(2, made ? {} : { code: '' })] }), '/codes/generate': () => { made = true; return { message: 'Short codes made for 1 student entry', made: 1 }; } }); render(<Barcodes scope={scope} rows={chosen} onClose={noop} onChanged={changed} />); expect(await screen.findByText('1 entry is left out: not eligible for an admit card.')).toBeInTheDocument();
  expect(await screen.findByRole('button', { name: 'Download 1 sticker as PDF' })).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'Make 1 short code' })); expect(await screen.findByRole('button', { name: 'Download 2 stickers as PDF' })).toBeEnabled(); expect(changed).toHaveBeenCalled(); fireEvent.click(screen.getByLabelText('Section 2')); expect(screen.getByRole('button', { name: 'Download 4 stickers as PDF' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('radio', { name: /Format 5c/ })); expect(screen.getByRole('button', { name: 'Download 2 stickers as PDF' })).toBeInTheDocument(); expect(screen.getAllByRole('img', { name: /Barcode/ })).toHaveLength(2); expect(screen.getAllByText('1001 :Seat No')).toHaveLength(2);
});
test('stickers keep the sizes of the original pages', () => {
  const m = (v, size) => String(v).length * size * 0.55, inside = l => l.every(o => (o.t === 'bars' ? o.list.every(b => b.x >= 0 && b.x + b.w <= 100) && o.y >= 0 && o.y + o.h <= 26 : o.t === 'dash' || (o.x >= 0 && o.x <= 100 && o.y > 0 && o.y <= 26))); expect(bars('12345678')).toHaveLength(79);
  for (const f of ['5a', '5b', '5c']) { const l = stickerOps({ ...s(1), course: 'A very long course name that goes on and on for more than two lines of the label', section: 'Section 1' }, f, m); expect(inside(l)).toBe(true); expect(l.filter(o => o.t === 'bars')).toHaveLength(f === '5c' ? 2 : 1); } expect(stickersOf([s(1)], '5a', ['Section 1', 'Section 2'], 1).map(x => x.section)).toEqual(['Section 1', 'Section 2']);
});
test('Excel values are read as dates, times and seat numbers', async () => {
  expect([toDate('08/12/2026'), toDate('31/02/2026'), toDate('46364')]).toEqual(['2026-12-08', '', '2026-12-08']); expect([toTime('2:30 pm'), toTime('0.4375')]).toEqual(['14:30', '10:30']); expect(seatErrors([p(1), p(2)], { 'e1|r1': 'x*' })).toEqual({ 'e1|r1': 'Use letters, numbers, - _ . / only' });
  const file = t => ({ name: 'a.csv', size: 10, arrayBuffer: async () => Uint8Array.from(Buffer.from(t)).buffer }), cols = { regno: 'Reg No', seatno: 'Seat No' }; expect(await readSheet(file('Reg No,Seat No\n001,08/12\n'), cols, ['regno', 'seatno'])).toEqual([{ rowNumber: 2, regno: '001', seatno: '08/12' }]); await expect(readSheet(file('Reg No\n1\n'), cols, ['regno', 'seatno'])).rejects.toThrow('Seat No');
});
