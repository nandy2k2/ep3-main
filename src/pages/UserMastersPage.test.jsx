import React, { Profiler } from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ep1 from '../api/ep1';
import UserMastersPage, { LISTS, RecordForm, fieldErrors, namesError, optionsFor } from './UserMastersPage';
import templates from './onboardingTemplates.json';
jest.mock('../api/ep1', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
jest.mock('./MenuPageShell', () => ({ children }) => <div>{children}</div>);
const F = (key, label, o) => ({ key, label, max: 100, ...o }), choices = { years: ['2027-28', '2026-27'], institution: ['City', 'North'], faculty: ['Science', 'Arts'], department: ['Physics', 'History'], departments: [{ institution: 'City', faculty: 'Science', department: 'Physics' }, { institution: 'City', faculty: 'Arts', department: 'History' }], programs: [{ program: 'BSc', programcode: 'BSC', label: 'BSc (BSC)' }], semester: ['1', '2'], level: ['UG'], type: [] };
const quota = { kind: 'quota', label: 'Quota', many: 'Quotas', hasactive: true, unique: ['name'], fields: [F('name', 'Quota', { required: true }), F('description', 'Description')], rows: [{ _id: 'a', name: 'Sports', description: '', active: 'Yes', used: '2 students', n: 2 }, { _id: 'b', name: 'Staff', description: '', active: 'No', used: '', n: 0 }], missing: [{ name: 'Management', n: 3 }], choices, institution: {} };
const program = { kind: 'program', label: 'Program', many: 'Programs', hasactive: false, unique: ['year', 'programcode'], fields: [F('year', 'Academic year', { required: true, type: 'years' }), F('program', 'Program', { required: true }), F('programcode', 'Program code', { required: true }), F('institution', 'Institution', { from: 'institution' }), F('faculty', 'Faculty', { from: 'faculty' }), F('department', 'Department', { from: 'department' }), F('noofsemesters', 'No of semesters', { type: 'number', top: 20 })], rows: [], missing: [], choices, institution: {} };
const section = { kind: 'section', label: 'Section', many: 'Sections', hasactive: true, unique: ['programcode', 'semester', 'section'], fields: [F('program', 'Program', { from: 'program' }), F('programcode', 'Program code', { required: true, from: 'program' }), F('semester', 'Semester', { required: true, from: 'semester' }), F('section', 'Section', { required: true, max: 30 })], rows: [], missing: [], choices, institution: {} };
const show = path => render(<MemoryRouter initialEntries={[path]}><UserMastersPage /></MemoryRouter>);
beforeEach(() => { ep1.post.mockReset(); ep1.get.mockReset(); ep1.get.mockImplementation(async url => ({ data: url.endsWith('/summary') ? { kinds: Object.keys(LISTS).map(kind => ({ kind, label: kind, many: `${kind} list`, total: 3, active: 2 })) } : { quota, program, section }[url.split('/').pop()] })); ep1.post.mockResolvedValue({ data: { message: 'Saved' } }); });

test('checks: required, numbers, duplicates, and departments of the chosen faculty', () => {
  expect(Object.keys(fieldErrors(program, {}))).toEqual(['year', 'program', 'programcode']); expect(fieldErrors(program, { year: '2026-27', program: 'A', programcode: 'A', noofsemesters: '2.5' }).noofsemesters).toMatch(/whole/); expect(fieldErrors(quota, { name: ' sports ' }).name).toMatch(/already/); expect(fieldErrors(quota, { name: 'Sports' }, 'a')).toEqual({});
  expect(namesError(quota, quota.fields[0], ['NRI', 'nri'])).toMatch(/twice/); expect(namesError(quota, quota.fields[0], [])).toMatch(/at least one/); expect(optionsFor(program.fields[5], { institution: 'City', faculty: 'Arts' }, choices)).toEqual(['History']);
});
test('every list has its template beside the upload', async () => {
  for (const k of Object.keys(LISTS)) { const t = templates[`um-${k}`]; expect(t.samples.length).toBeGreaterThan(1); expect(t.required.every(h => t.headers[h])).toBe(true); }
  show('/user-management-masters?list=quota'); await screen.findByText('Sports'); fireEvent.click(screen.getByRole('button', { name: 'Bulk upload' })); expect(await screen.findByRole('button', { name: /Download template/ })).toBeInTheDocument();
});
test('ten cards, and a card opens its list', async () => { show('/user-management-masters'); expect(await screen.findByRole('button', { name: 'Open section list' })).toBeInTheDocument(); expect(screen.getAllByRole('button', { name: /^Open .* list$/ })).toHaveLength(10); fireEvent.click(screen.getByRole('button', { name: 'Open quota list' })); expect(await screen.findByText('Sports')).toBeInTheDocument(); expect(screen.queryByLabelText('Delete Sports')).toBeNull(); expect(screen.getByLabelText('Delete Staff')).toBeInTheDocument(); });
test('adds several names together', async () => {
  show('/user-management-masters?list=quota'); fireEvent.click(await screen.findByRole('button', { name: 'Add quotas' })); const box = await screen.findByRole('dialog'); fireEvent.click(within(box).getByRole('button', { name: 'Save' })); expect(within(box).getByText('Enter at least one quota')).toBeInTheDocument(); expect(ep1.post).not.toHaveBeenCalled();
  fireEvent.change(within(box).getByLabelText('Quota *'), { target: { value: 'NRI, Defence,' } }); fireEvent.click(within(box).getByRole('button', { name: 'Save 2 quotas' })); await waitFor(() => expect(ep1.post).toHaveBeenCalled()); expect(ep1.post.mock.calls[0][1].entries.map(e => e.name)).toEqual(['NRI', 'Defence']);
});
test('sections are made for every chosen semester', async () => {
  show('/user-management-masters?list=section'); fireEvent.click(await screen.findByRole('button', { name: 'Add sections' })); const box = await screen.findByRole('dialog'), pick = (label, option) => { fireEvent.mouseDown(within(box).getByLabelText(label)); fireEvent.click(screen.getByRole('option', { name: option })); };
  pick('Program *', 'BSc (BSC)'); pick('Semesters *', '1'); fireEvent.click(screen.getByRole('option', { name: '2' })); fireEvent.change(within(box).getByLabelText('Section *'), { target: { value: 'A,B,' } }); fireEvent.click(within(box).getByRole('button', { name: 'Save 4 sections' })); await waitFor(() => expect(ep1.post).toHaveBeenCalled()); expect(ep1.post.mock.calls[0][1].entries[3]).toEqual({ programcode: 'BSC', semester: '2', section: 'B', active: 'Yes' });
});
test('a server error is shown at its field; typing does not draw the page again', async () => {
  let drawn = 0; ep1.post.mockRejectedValue({ response: { status: 400, data: { message: 'x', errors: { programcode: 'This code is used' } } } }); render(<Profiler id="page" onRender={() => { drawn++; }}><MemoryRouter initialEntries={['/user-management-masters?list=quota']}><UserMastersPage /></MemoryRouter></Profiler>); await screen.findByText('Sports'); const before = drawn;
  render(<RecordForm d={program} onClose={() => {}} onSaved={() => {}} />); fireEvent.change(screen.getByLabelText('Program *'), { target: { value: 'BA' } }); fireEvent.change(screen.getByLabelText('Program code *'), { target: { value: 'BA' } }); expect(drawn).toBe(before); await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Save' })); }); expect(await screen.findByText('This code is used')).toBeInTheDocument();
});
