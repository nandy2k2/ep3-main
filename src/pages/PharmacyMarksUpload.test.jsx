import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import * as XLSX from 'xlsx';
import ep1 from '../api/ep1';
import { EntrySheet } from './PharmacyMarksEntryPage';
import { checkUpload, guideRows, markColumns, readBook, templateRows } from './PharmacyMarksUpload';

jest.mock('../api/ep1', () => jest.fn());
jest.mock('./MenuPageShell', () => ({ children }) => <div>{children}</div>);

const assignment = { _id: 'A1', course: 'Pharmaceutics', coursecode: 'BP101', exam: 'End', examcode: 'ES26', componentcode: 'E', window: 'Open' };
const subs = [{ _id: 'p', name: 'Paper', fullmarks: 80, questions: 2 }, { _id: 't', name: 'Test', fullmarks: 20, questions: 1 }];
const students = [{ regno: '1001', student: 'Asha' }, { regno: '1002', student: 'Ravi' }, { regno: '1003', student: 'Meera' }];
const saved = { 1001: { p: ['', ''], t: [''] }, 1002: { p: ['10', '20'], t: ['5'] }, 1003: { p: ['', ''], t: [''] } };
const ctx = { assignment, subs, students, current: r => saved[r], clearBlank: false };
const book = (rows, guide = guideRows(assignment, subs)) => { const b = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(b, XLSX.utils.aoa_to_sheet(rows), 'Marks'); XLSX.utils.book_append_sheet(b, XLSX.utils.aoa_to_sheet(guide), 'How to fill'); return b; };
const head = ['Enrollment no', 'Student', 'Paper Q1', 'Paper Q2', 'Test Q1'];
const file = b => new File([XLSX.write(b, { type: 'array', bookType: 'xlsx' })], 'marks.xlsx');

test('the template lists the students with saved marks, and uploads back without change', () => {
  const rows = templateRows(students, subs, ctx.current);
  expect(rows[0]).toEqual(head);
  expect(rows[2]).toEqual(['1002', 'Ravi', 10, 20, 5]);
  const again = checkUpload(readBook(book(rows)), ctx);
  expect(again).toMatchObject({ save: [], errors: [], same: 1, blank: 2, missing: [] });
  expect(markColumns([subs[1], { ...subs[1], _id: 'x' }]).map(c => c.header)).toEqual(['Test Q1', 'Test (2) Q1']);
});

test('numbers, blanks and zero are read correctly; a blank keeps the saved mark unless clearing is on', () => {
  const parsed = readBook(book([head, [1001, 'Asha', 30, 12.5, 0], ['1002', 'Ravi', 11, '', '']]));
  const keep = checkUpload(parsed, ctx);
  expect(keep.save.map(r => [r.regno, r.marks])).toEqual([['1001', { p: ['30', '12.5'], t: ['0'] }], ['1002', { p: ['11', '20'], t: ['5'] }]]);
  expect(checkUpload(parsed, { ...ctx, clearBlank: true }).save[1].marks).toEqual({ p: ['11', ''], t: [''] });
  expect(saved[1002].p).toEqual(['10', '20']);
});

test('wrong rows are listed with the Excel row number and left out', () => {
  const r = checkUpload(readBook(book([head, ['1001', '', 81, '', ''], ['9', '', 1, 1, 1], ['1002', '', 50, 40, ''], ['1003', '', 1, 1, 1], ['1003', '', 2, 2, 2], ['', 'x', 1, 1, 1]])), ctx);
  expect(r.save.map(x => x.regno)).toEqual(['1003']);
  expect(r.errors.map(e => [e.row, e.message])).toEqual([[2, 'Paper Q1: above 80 (81)'], [3, 'Not in this student list'], [4, 'Paper: total 90 is above 80'], [6, 'Repeated, already in row 5'], [7, 'Enrollment no is blank']]);
  expect(checkUpload(readBook(book([head, ['1001', '', 'AB', -1, 1.234]])), ctx).errors[0].message).toBe('Paper Q1: not a number (AB); Paper Q2: below 0 (-1); Test Q1: max 2 decimals (1.234)');
});

test('a file of another marks entry or without the right headings is refused', () => {
  expect(() => checkUpload(readBook(book([head], guideRows({ ...assignment, _id: 'B2' }, subs))), ctx)).toThrow('another marks entry');
  expect(() => checkUpload({ key: '', rows: [['Name', 'Marks']] }, ctx)).toThrow('Enrollment no');
  expect(() => checkUpload({ key: '', rows: [['Enrollment no', 'Marks']] }, ctx)).toThrow('No question columns');
  expect(checkUpload({ key: '', rows: [['Enrollment no', 'Test Q1'], ['1001', 4]] }, ctx)).toMatchObject({ missing: ['Paper Q1', 'Paper Q2'], save: [{ regno: '1001' }] });
});

test('uploading saves the good rows, shows them on the sheet and keeps unsaved typing', async () => {
  ep1.mockResolvedValue({ data: { message: 'Saved' } });
  const onSaved = jest.fn(), sheet = { assignment, subcomponents: subs, students, marks: { 1002: { p: { questions: [10, 20] }, t: { questions: [5] } } } };
  render(<MemoryRouter><EntrySheet sheet={sheet} onSaved={onSaved} /></MemoryRouter>);
  fireEvent.change(screen.getByLabelText('1003 Test Q1'), { target: { value: '7' } });
  fireEvent.click(screen.getByRole('button', { name: 'Bulk upload' }));
  fireEvent.change(screen.getByTestId('marks-file'), { target: { files: [file(book([head, ['1001', 'Asha', 40, 30, 15], ['1002', 'Ravi', 90, '', '']]))] } });
  fireEvent.click(await screen.findByRole('button', { name: 'Save marks of 1 student' }, { timeout: 8000 }));
  await waitFor(() => expect(onSaved).toHaveBeenCalled(), { timeout: 8000 });
  expect(ep1.mock.calls[0][0]).toMatchObject({ method: 'post', url: '/api/v2/pharmacy-marks/entry/sheet/A1', data: { rows: [{ regno: '1001', marks: { p: ['40', '30'], t: ['15'] } }] } });
  // onSaved runs just before the sheet is drawn again, so wait for the new values.
  await waitFor(() => expect(screen.getByLabelText('1001 Paper Q1')).toHaveValue('40'), { timeout: 8000 });
  expect(screen.getByLabelText('1002 Paper Q1')).toHaveValue('10');
  expect(screen.getByLabelText('1003 Test Q1')).toHaveValue('7');
  expect(await screen.findByText('Save 1 student')).toBeInTheDocument();
}, 30000);

test('bulk upload is hidden when the window is closed', () => {
  render(<MemoryRouter><EntrySheet sheet={{ assignment: { ...assignment, window: 'Closed', enddate: '2026-03-10' }, subcomponents: subs, students, marks: {} }} /></MemoryRouter>);
  expect(screen.queryByRole('button', { name: 'Bulk upload' })).not.toBeInTheDocument();
});
