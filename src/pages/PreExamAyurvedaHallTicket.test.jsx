import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ep1 from '../api/ep1';
import { printHtml } from './AyurvedaExamPrint';
import { hallTicketsHtml, hallTicketsPdf, ticketPapers, ticketTime } from './PreExamAyurvedaHallTicket';
import { PreExamHallTicketPage, ticketErrors } from './PreExamAyurvedaHallTicketPage';

// jsPDF needs these; browsers have them, the test environment does not.
beforeAll(() => { const util = require('util'); Object.assign(global, { TextEncoder: util.TextEncoder, TextDecoder: util.TextDecoder }); });
jest.mock('../api/ep1', () => jest.fn());
jest.mock('./global1', () => ({ colid: 42, token: 'tok', user: 'a@test', name: 'Asha' }));
jest.mock('./AyurvedaExamPrint', () => ({ ...jest.requireActual('./AyurvedaExamPrint'), printHtml: jest.fn() }));

const settings = { name: 'Test University', address: 'College Road', email: 'office@test.in', website: 'www.test.in', faculty: 'Ayurveda', instructions: ['Check the name', 'No mobiles'], logo: '', saved: true, revision: 2 };
const exam = (id, examname, extra) => ({ _id: id, examname, examcode: id, academicyear: '2026-27', program: `Fellowship in ${examname}`, programcode: id, semester: '', startdate: '2026-12-17', enddate: '2026-12-20', approved: 2, ...extra });
const exams = [exam('ST', 'Shalya'), exam('PK', 'Panchkarma', { ticketspeciality: 'PK special' })];
const papers = code => [{ coursecode: code, course: 'Tantra', type: 'Paper 1', examdate: '2026-12-17', examtime: '09:30', examendtime: '12:30' }, { coursecode: code, course: 'Tantra', type: 'Practical', examdate: '2026-12-18', examtime: '09:30' }];
const roll = code => [1, 2].map(n => ({ studentid: `s${n}`, seatno: `${code}-0${n}`, regno: `${code}R${n}`, name: `Student ${code} ${n}`, category: 'Regular', courses: [] }));
const sets = exams.map(e => ({ exam: e, noSeat: 0, schedule: papers(e._id), roll: roll(e._id) }));
// eslint-disable-next-line testing-library/no-node-access
const parse = html => [...new DOMParser().parseFromString(html, 'text/html').querySelectorAll('.page')];
let calls;
const open = async (ids = '') => {
  calls = [];
  ep1.mockImplementation(c => { calls.push(c); return Promise.resolve({ data: c.url.endsWith('/options') ? { academicyears: ['2026-27'] } : c.url.includes('/exams?') ? { exams } : c.url.endsWith('/settings') ? { ok: true } : { settings, sets: sets.filter(s => c.data.examids.includes(s.exam._id)) } }); });
  render(<MemoryRouter initialEntries={[`/pre-exam-ayurveda/hall-ticket?ay=2026-27${ids && `&exam=${ids}`}`]}><PreExamHallTicketPage /></MemoryRouter>);
  expect(await screen.findByRole('button', { name: 'Select all exams' })).toBeInTheDocument();
};
const loads = () => calls.filter(c => c.url.endsWith('/halltickets')).map(c => c.data.examids);

test('papers and times read like the university format', () => {
  expect(papers('ST').map(ticketTime)).toEqual(['9:30 to 12:30', '9:30 Onwards']); expect(ticketTime({ examtime: '14:00', examendtime: '17:00' })).toBe('2:00 to 5:00 PM');
  expect(ticketPapers(papers('ST'), { category: 'Regular' })[1]).toEqual({ code: 'ST Pr.', name: 'Tantra_ Practical', date: '18/12/2026', time: '9:30 Onwards' });
  expect(ticketPapers([...papers('ST'), { ...papers('ST')[0], type: 'Paper 2' }], {}).map(p => p.code)).toEqual(['ST Th. 1', 'ST Pr.', 'ST Th. 2']);
  expect(ticketPapers(papers('ST'), { category: 'Remedial', courses: [{ coursecode: 'XX' }] })).toHaveLength(0);
});
test('print page and PDF: one landscape page per student of every exam, text escaped', async () => {
  const list = sets.map(s => ({ ...s, students: s.roll })); list[0].students = [{ ...list[0].students[0], name: '<b>X' }, list[0].students[1]];
  const html = await hallTicketsHtml({ settings, sets: list }), pages = parse(html); expect(pages).toHaveLength(4); expect(html).toContain('A4 landscape'); expect(html).not.toContain('<b>X');
  ['Test University', 'Examination Hall Ticket', 'Faculty of', 'Roll No/Seat No. : PK-01', 'Speciality: PK special', 'Fellowship in Panchkarma Examination December 2026', 'Month: December', 'PK Th.', '17/12/2026', 'Supervisor', 'Sign. of Dean/Principal'].forEach(t => expect(pages[2].textContent).toContain(t));
  const { pdf, missing } = await hallTicketsPdf({ settings, sets: list }); expect(pdf.getNumberOfPages()).toBe(4); expect(missing).toBe(0); expect(pdf.internal.pageSize.getWidth()).toBeCloseTo(297, 0);
  const many = Array.from({ length: 20 }, (_, i) => ({ ...papers(`C${i}`)[0] })); expect(parse(await hallTicketsHtml({ settings, sets: [{ exam: exams[0], schedule: many, students: [roll('ST')[0]] }] }))).toHaveLength(2);
});
test('all exams together, then only a ticked student', async () => {
  await open(); await waitFor(() => expect(screen.getByRole('button', { name: 'Select all exams' })).toBeEnabled()); fireEvent.click(screen.getByRole('button', { name: 'Select all exams' }));
  expect(await screen.findByRole('button', { name: 'Generate 4 hall tickets (PDF)' })).toBeInTheDocument(); expect(loads()).toEqual([['ST', 'PK']]);
  fireEvent.click(screen.getByRole('button', { name: 'Print' })); await waitFor(() => expect(printHtml).toHaveBeenCalledTimes(1)); expect(parse(printHtml.mock.calls[0][0])).toHaveLength(4);
  await waitFor(() => expect(screen.getByRole('button', { name: 'Print' })).toBeEnabled());
  // The same student in two exams is ticked per exam.
  fireEvent.click(screen.getByRole('button', { name: /^S?.*PK-02/, pressed: false })); expect(screen.getByRole('button', { name: 'Generate 1 hall ticket (PDF)' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('checkbox', { name: 'Select all of Shalya' })); expect(screen.getByRole('button', { name: 'Generate 3 hall tickets (PDF)' })).toBeInTheDocument();
  const before = calls.length; fireEvent.change(screen.getByPlaceholderText(/Search seat no/), { target: { value: 'ST-01' } }); expect(screen.queryByText('PK-01')).toBeNull(); expect(calls).toHaveLength(before);
});
test('details popup: inline errors block saving, then the typed values are sent', async () => {
  expect(Object.keys(ticketErrors({ name: 'A', address: '', email: 'x', website: 'x', faculty: '', instructions: 'a\nA' }))).toEqual(['name', 'address', 'faculty', 'email', 'website', 'instructions']);
  await open('PK'); fireEvent.click(await screen.findByRole('button', { name: 'Hall ticket details' })); const d = within(screen.getByRole('dialog'));
  fireEvent.change(d.getByLabelText(/^Faculty of/), { target: { value: '' } }); expect(d.getByText('Faculty is required')).toBeInTheDocument(); expect(d.getByRole('button', { name: 'Save details' })).toBeDisabled();
  fireEvent.change(d.getByLabelText(/^Faculty of/), { target: { value: 'Ayurveda, City' } }); fireEvent.change(d.getByLabelText('Speciality of Panchkarma'), { target: { value: 'Panch' } }); fireEvent.click(d.getByRole('button', { name: 'Save details' }));
  await screen.findByText('Hall ticket details saved.'); const body = calls.find(c => c.url.endsWith('/settings')).data; expect(body.revision).toBe(2); expect(body.settings.faculty).toBe('Ayurveda, City'); expect(body.exams).toEqual([{ id: 'PK', speciality: 'Panch', standard: '' }]); await waitFor(() => expect(loads()).toHaveLength(2));
});
