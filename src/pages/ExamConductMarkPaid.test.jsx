import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import ep1 from '../api/ep1';
import { PaymentStudents } from './ExamConductPayments';
import { bestMatch, checkRows } from './ExamConductMarkPaid';
jest.mock('../api/ep1', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
const s = (regno, bucket, x) => ({ id: `E1|${regno}`, regno, student: `Student ${regno}`, email: '', phone: '', section: 'A', photo: '', program: 'Commerce', programcode: 'BCOM', semester: '1', semkey: '1', status: bucket === 'paid' ? 'Paid' : 'Not paid', bucket, fee: 100, paid: 0, balance: 100, notes: [], examcode: 'E1', exam: 'Exam 1', marked: null, ...x });
const e = (ledgerid, x) => ({ ledgerid, feeid: `FEE-${ledgerid}`, feeitem: 'Exam Fee', academicyear: '2026-27', amount: 100, paid: 100, balance: 0, sameyear: true, settled: true, blocked: '', ...x });
const calls = end => ep1.post.mock.calls.filter(c => c[0].endsWith(end)).map(c => c[1]);
const scope = { academicyear: '2026-27' }, ids = ['C1'];
let reply;
beforeEach(() => { reply = {}; ep1.post.mockReset(); ep1.post.mockImplementation(async (url, body) => { const end = url.split('/').pop(); if (reply[end]) return reply[end](body); return { data: end === 'students' ? { senders: [], students: [s('1', 'unpaid'), s('2', 'unpaid'), s('3', 'paid', { marked: { by: 'office@x.in', at: '2026-11-01', reference: 'EX-1' } })] } : end === 'match' ? { rows: body.students.map(x => ({ id: `E1|${x.regno}`, entries: x.regno === '1' ? [e('a')] : [] })) } : { message: 'Done well' } }; }); });
const open = async (changed = jest.fn()) => { render(<PaymentStudents scope={scope} ids={ids} title="Commerce" onClose={() => {}} onChanged={changed} />); await screen.findByText('Student 1'); return changed; };

test('only one clear match is filled, and typed ids are checked', () => {
  expect(bestMatch([e('a'), e('b', { blocked: 'x' })]).ledgerid).toBe('a'); expect(bestMatch([e('a'), e('b')])).toBeNull(); expect(bestMatch([e('a', { sameyear: false })])).toBeNull(); expect(bestMatch([e('a', { settled: false })])).toBeNull();
  const r = checkRows([{ id: 'x' }, { id: 'y' }, { id: 'z' }], { x: { mode: 'type', text: 'Ab' }, y: { mode: 'type', text: 'ab ' }, z: { mode: 'type', text: '' } }); expect(Object.keys(r.errors)).toEqual(['z']); expect(Object.keys(r.warn)).toEqual(['x', 'y']);
});
test('selected students are marked as paid with a matching and a typed fee id', async () => {
  const changed = await open(); fireEvent.click(screen.getByLabelText('Select E1|1')); fireEvent.click(screen.getByLabelText('Select E1|2')); fireEvent.click(screen.getByRole('button', { name: 'Mark 2 as paid' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Use matching entries' })); expect(screen.getByText(/1 of 2 have a reference/)).toBeInTheDocument();
  fireEvent.mouseDown(screen.getByLabelText('Ledger fee id of Student 2')); fireEvent.click(await screen.findByRole('option', { name: 'Type it myself' }));
  const save = () => fireEvent.click(screen.getAllByRole('button', { name: 'Mark 2 as paid' }).pop()); save(); expect(await screen.findByText(/Enter the ledger fee id/)).toBeInTheDocument(); expect(screen.getByText('Tick this box to continue')).toBeInTheDocument(); expect(calls('/mark')).toHaveLength(0);
  fireEvent.change(screen.getByLabelText('Type the fee id for Student 2'), { target: { value: ' R-55 ' } }); fireEvent.change(screen.getByLabelText('Note (optional)'), { target: { value: 'Bank' } }); fireEvent.click(screen.getByLabelText(/I checked that/)); save();
  await waitFor(() => expect(changed).toHaveBeenCalled()); expect(calls('/mark')[0]).toEqual({ academicyear: '2026-27', note: 'Bank', students: [{ regno: '1', examcode: 'E1', ledgerid: 'a' }, { regno: '2', examcode: 'E1', reference: 'R-55' }] }); await waitFor(() => expect(calls('/students')).toHaveLength(2)); expect(screen.queryByText('Mark exam fee as paid')).toBeNull();
});
test('no reference is needed, and a server error is shown beside the student', async () => {
  reply.mark = async () => { throw Object.assign(Error('x'), { response: { status: 400, data: { message: 'Check it', errors: { 'E1|2': 'Already paid, or no fee is due' } } } }); };
  await open(); fireEvent.click(screen.getByLabelText('Select E1|2')); fireEvent.click(screen.getByRole('button', { name: 'Mark 1 as paid' })); fireEvent.click(await screen.findByLabelText(/I checked that/)); fireEvent.click(screen.getAllByRole('button', { name: 'Mark 1 as paid' }).pop());
  expect(await screen.findByText('Already paid, or no fee is due')).toBeInTheDocument(); expect(calls('/mark')[0].students).toEqual([{ regno: '2', examcode: 'E1' }]);
});
test('a paid mark can be removed', async () => {
  const changed = await open(); fireEvent.click(screen.getByRole('button', { name: 'Paid (1)' })); expect(await screen.findByText('Marked by office')).toBeInTheDocument(); expect(screen.getByText('EX-1')).toBeInTheDocument(); fireEvent.click(screen.getByLabelText('Select E1|3')); expect(screen.queryByRole('button', { name: /as paid$/ })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Remove paid mark (1)' })); fireEvent.click(await screen.findByRole('button', { name: 'Remove paid mark' })); await waitFor(() => expect(changed).toHaveBeenCalled()); expect(calls('/unmark')[0].students).toEqual([{ regno: '3', examcode: 'E1' }]);
});
