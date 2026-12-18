import React, { memo } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import * as XLSX from 'xlsx';
import { CompetitiveManualMarks, CompetitiveAssessmentPicker, competitiveMarksTemplate, competitiveMarkHeaders } from './AdmissionCompetitiveExamMarksPage';
import ep1 from '../api/ep1';
jest.mock('../api/ep1', () => jest.fn());
jest.mock('./MenuPageShell', () => ({ children }) => <div>{children}</div>);
const assessment = { _id: 'assessment', component: 'JEE score', maxmarks: 100, programcode: 'BT', academicyear: '2026-27' };
const context = { academicyear: '2026-27', assessmentid: 'assessment', competitiveexam: 'IIT JEE', filters: [] };
const rows = [{ _id: 'app1', applicationrecordid: 'app1', applicationid: 'A1', applicationnumber: '001', name: 'Applicant One', email: 'one@test', marks: 40 }, { _id: 'app2', applicationrecordid: 'app2', applicationid: 'A2', applicationnumber: '002', name: 'Applicant Two', email: 'two@test', marks: '', conflict: false }];
beforeEach(() => { jest.clearAllMocks(); ep1.mockResolvedValue({ data: { saved: 1, skipped: 0, errors: [] } }); });
test('template has the exact import headers, matching applicant IDs, blank new scores and clear scope/max instructions', () => {
  const book = competitiveMarksTemplate(rows, context, assessment);
  const roundtrip = XLSX.read(XLSX.write(book, { type: 'array', bookType: 'xlsx' }), { type: 'array' });
  const table = XLSX.utils.sheet_to_json(roundtrip.Sheets.Marks, { header: 1, defval: '' });
  expect(table[0]).toEqual(competitiveMarkHeaders); expect(table[1][0]).toBe('app1'); expect(table[1][1]).toBe('001'); expect(table[2][6]).toBe('');
  expect(JSON.stringify(XLSX.utils.sheet_to_json(roundtrip.Sheets.Instructions))).toContain('Scores are not automatically normalized');
});
test('manual grid uses latest in-progress mark when Save is clicked and does not rerender navigation/results siblings while typing', async () => {
  const counts = { menu: 0, result: 0 }, Menu = memo(() => { counts.menu++; return <div>Menu</div>; }), Results = memo(() => { counts.result++; return <div>Other loaded result grid</div>; });
  const done = jest.fn(), reload = jest.fn();
  render(<><Menu /><Results /><CompetitiveManualMarks rows={rows} context={context} assessment={assessment} onResult={done} onReload={reload} /></>);
  fireEvent.click(screen.getAllByRole('checkbox', { name: 'Select row' })[0]);
  fireEvent.focus(screen.getByLabelText('Marks app1')); const input = await screen.findByLabelText('Marks app1');
  const before = { ...counts }; fireEvent.change(input, { target: { value: '87.5' } }); expect(counts).toEqual(before);
  fireEvent.click(screen.getByRole('button', { name: 'Save selected marks (1)' }));
  await waitFor(() => expect(ep1).toHaveBeenCalledWith(expect.objectContaining({ url: '/api/v2/admission-competitive-marks/save', data: expect.objectContaining({ rows: [{ applicationrecordid: 'app1', marks: 87.5 }] }) })));
  await waitFor(() => expect(reload).toHaveBeenCalled()); expect(done).toHaveBeenCalledWith({ saved: 1, skipped: 0, errors: [] });
});
test('academic year is separate from assessments and selecting another year clears previous selection', async () => {
  const select = jest.fn(); ep1.mockResolvedValue({ data: { rows: [assessment] } });
  render(<CompetitiveAssessmentPicker options={{ academicyears: ['2026-27', '2027-28'], assessmentFields: ['programcode', 'component'] }} onSelect={select} />);
  fireEvent.mouseDown(screen.getByRole('combobox', { name: /Academic year/ })); fireEvent.click(screen.getByRole('option', { name: '2026-27' }));
  fireEvent.click(screen.getByText('Load assessments'));
  await waitFor(() => expect(screen.getByRole('combobox', { name: /Entrance assessment component/ })).toBeEnabled());
  fireEvent.mouseDown(screen.getByRole('combobox', { name: /Entrance assessment component/ })); fireEvent.click(await screen.findByRole('option', { name: /JEE score/ })); expect(select).toHaveBeenLastCalledWith(expect.objectContaining({ _id: 'assessment', academicyear: '2026-27' }));
  fireEvent.mouseDown(screen.getByRole('combobox', { name: /Academic year/ })); fireEvent.click(screen.getByRole('option', { name: '2027-28' })); expect(select).toHaveBeenLastCalledWith(null);
});
