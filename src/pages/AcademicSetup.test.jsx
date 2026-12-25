import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ep1 from '../api/ep1';
import templates from './onboardingTemplates.json';
import Page from './AcademicCoordinatorDashboard2';
import { nextYear, programErrors } from './AcademicSetup';
import { draftErrors, newDraft, toDraft } from './AcademicStructures';

let mockShell = 0;
jest.mock('./MenuPageShell', () => ({ __esModule: true, default: ({ children }) => { mockShell++; return <div>{children}</div>; } }));
jest.mock('../api/ep1', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
jest.setTimeout(60000);
const P = { _id: 'p1', year: '2026-27', program: 'BSc Physics', programcode: 'BSC', level: 'UG', status1: 'Active', excluded: 'No', totalcredits: 120, courses: 2, coursecredits: 8, students: 5 };
const S = { _id: 's1', kind: 'general', name: 'Theory 100', description: '', fullmarks: 100, scaledfullmarks: 100, courses: 1, others: 0, issues: [], remedialsubcomponents: 0, locked: ['x1'], given: [], editable: true, updatedAt: 'u1', allocation: [{ code: 'C1', name: 'Internal', fullmarks: 30 }, { code: 'C2', name: 'External', fullmarks: 70 }], maps: [{ _id: 'm1', course: 'Optics', coursecode: 'C1', program: 'BSc', regulation: 'R1', semester: '1', academicyear: '2026-27' }],
  structure: { kind: 'general', name: 'Theory 100', fullmarks: 100, scaledfullmarks: 100, components: [{ code: 'C1', name: 'Internal', fullmarks: 30, subcomponents: [{ _id: 'x1', name: 'Test', fullmarks: 30, scaledmarks: 30, questions: 3 }], remedial: { maxmarks: null, subcomponents: [] } }, { code: 'C2', name: 'External', fullmarks: 70, subcomponents: [{ _id: 'x2', name: 'Paper', fullmarks: 70, scaledmarks: 70, questions: 7 }], remedial: { maxmarks: null, subcomponents: [] } }] } };
let can = true;
const DATA = { options: () => ({ years: ['2026-27'], current: '2026-27' }), overview: () => ({ academicyear: '2026-27', programs: [], courses: [] }), insights: () => ({ minimum: 75, streak: 3, classes: 0, held: 0, present: 0, percentage: 0, students: 0, short: 0, absent: 0, risk: 0, courses: [], weeks: [], rows: [] }), programs: () => ({ canedit: can, restricted: false, lists: { year: ['2026-27'], level: ['UG'], department: ['Science'] }, rows: [P] }), structures: () => ({ canedit: { general: can, pharmacy: can }, rows: [S] }), regulation: () => ({ canedit: can, rows: [{ _id: 'r1', name: 'R1', description: '', active: true, courses: 3 }] }) };
beforeEach(() => { can = true; mockShell = 0; ep1.post.mockReset(); ep1.get.mockReset(); ep1.get.mockImplementation(async url => { const d = DATA[url.split('/').pop()]; if (!d) throw Error(url); return { data: d() }; }); });
const open = async item => { render(<MemoryRouter><Page /></MemoryRouter>); fireEvent.click(await screen.findByRole('button', { name: 'Setup' })); fireEvent.click(await screen.findByRole('menuitem', { name: item })); return screen.findByRole('dialog', { name: item }); };
const type = (box, label, value) => fireEvent.change(within(box).getByLabelText(label), { target: { value } }), popup = () => { const l = screen.getAllByRole('dialog'); return l[l.length - 1]; };

test('rules of programs and structures', () => {
  expect(programErrors({ year: '2026-28', programcode: 'X', program: 'a' }, []).year).toMatch(/2026-27/); expect(programErrors({ year: '2026-27', programcode: 'bsc', program: 'a' }, [P]).programcode).toMatch(/BSc Physics already/); expect(programErrors({ ...P, id: 'p1' }, [P])).toEqual({});
  expect([nextYear('2026-27'), nextYear('2099-2100'), nextYear('2026'), nextYear('x')]).toEqual(['2027-28', '2100-2101', '2027', '']);
  const d = { ...newDraft('general'), name: 'A' }; expect(draftErrors(d)).toEqual({ fields: {}, issues: [] }); expect(draftErrors(d, ['a']).fields.name).toMatch(/exists/); d.components[0].subcomponents[0].scaledmarks = 20; expect(draftErrors(d).issues[0]).toMatch(/20 of 30/);
  expect(toDraft(S.structure, true).components[0].subcomponents[0]._id).toBeUndefined(); expect(toDraft(S.structure).components[0].subcomponents[0]._id).toBe('x1');
});
test('Program master: inline errors, typing does not redraw the dashboard, latest values are saved', async () => {
  const box = await open('Program master'); expect(await within(box).findByText('BSc Physics')).toBeInTheDocument(); fireEvent.click(within(box).getAllByRole('button', { name: 'Add program' })[0]); const p = await waitFor(() => { const x = popup(); within(x).getByText('Belongs to'); return x; });
  fireEvent.click(within(p).getByRole('button', { name: 'Save program' })); expect(within(p).getByText('Enter the program name')).toBeInTheDocument(); expect(ep1.post).not.toHaveBeenCalled();
  type(p, 'Program code *', 'bsc'); expect(within(p).getByText(/already uses this code/)).toBeInTheDocument(); const before = mockShell; for (const v of ['M', 'MA', 'MA English']) type(p, 'Program name *', v); expect(mockShell).toBe(before); type(p, 'Program code *', 'MAE'); type(p, 'Total credits', '80');
  ep1.post.mockResolvedValueOnce({ data: { message: 'MA English saved' } }); fireEvent.click(within(p).getByRole('button', { name: 'Save program' })); expect(await screen.findByText('MA English saved')).toBeInTheDocument(); expect(ep1.post.mock.calls[0][0]).toMatch(/setup\/programs\/save$/); expect(ep1.post.mock.calls[0][1]).toMatchObject({ year: '2026-27', programcode: 'MAE', program: 'MA English', totalcredits: '80' });
});
test('ticked programs are copied to the next year', async () => {
  const box = await open('Program master'); fireEvent.click(await within(box).findByRole('checkbox', { name: 'Select BSc Physics 2026-27' })); fireEvent.click(within(box).getByRole('button', { name: 'Copy to another year' })); ep1.post.mockResolvedValueOnce({ data: { message: '1 program copied to 2027-28' } }); fireEvent.click(await screen.findByRole('button', { name: 'Copy' })); await screen.findByText('1 program copied to 2027-28'); expect(ep1.post.mock.calls[0][1]).toEqual({ ids: ['p1'], year: '2027-28' });
});
test('structures: card to details to editor; parts with marks stay, totals must add up', async () => {
  const box = await open('Marks structures'); fireEvent.click(await within(box).findByRole('button', { name: 'Open Theory 100' })); expect(within(box).getByText(/Optics/)).toBeInTheDocument(); fireEvent.click(within(box).getByRole('button', { name: 'Edit' })); const p = await waitFor(() => { const x = popup(); within(x).getByText('All marks add up'); return x; });
  expect(within(p).getByRole('button', { name: 'Remove part Test' })).toBeDisabled(); expect(within(p).getByRole('button', { name: 'Remove part Paper' })).toBeEnabled(); type(p, 'Counts as of Paper', '60'); expect(within(p).getByText(/60 of 70$/)).toBeInTheDocument(); fireEvent.click(within(p).getByRole('button', { name: 'Save structure' })); expect(ep1.post).not.toHaveBeenCalled();
  type(p, 'Counts as of Paper', '70'); ep1.post.mockResolvedValueOnce({ data: { message: 'Theory 100 saved' } }); fireEvent.click(within(p).getByRole('button', { name: 'Save structure' })); await screen.findByText('Theory 100 saved'); expect(ep1.post.mock.calls[0][1]).toMatchObject({ id: 's1', updatedAt: 'u1', components: [{ code: 'C1', subcomponents: [{ _id: 'x1' }] }, { fullmarks: 70 }] });
});
test('without Menu access the screens are look only; a used regulation keeps its name', async () => {
  can = false; let box = await open('Program master'); expect(await within(box).findByText(/You can look/)).toBeInTheDocument(); expect(within(box).getByRole('button', { name: 'Add program' })).toBeDisabled(); expect(within(box).queryByRole('button', { name: /^Edit/ })).toBeNull();
  can = true; fireEvent.click(within(box).getByRole('button', { name: 'Back to dashboard' })); await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull()); fireEvent.click(screen.getByRole('button', { name: 'Setup' })); fireEvent.click(await screen.findByRole('menuitem', { name: 'Regulations' })); fireEvent.click(await screen.findByRole('button', { name: 'Edit R1' })); expect(await screen.findByLabelText('Regulation *')).toBeDisabled();
});
test('templates match the importer', () => { for (const k of ['ac-programs', 'ac-structures', 'ac-masters']) { const x = templates[k]; for (const s of x.samples) expect(Object.keys(s).sort()).toEqual(Object.keys(x.headers).sort()); for (const r of x.required) expect(x.headers[r]).toBeTruthy(); } });
