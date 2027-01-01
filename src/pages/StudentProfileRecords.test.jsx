import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ep1 from '../api/ep1';
import Page from './AcademicCoordinatorDashboard2';
import { tables } from './studentProfileModel';
import { addFiles, formErrors } from './studentProfileRules';
import templates from './onboardingTemplates.json';

let mockShell = 0;
jest.mock('./MenuPageShell', () => ({ __esModule: true, default: ({ children }) => { mockShell++; return <div>{children}</div>; } }));
jest.mock('../api/ep1', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
jest.setTimeout(60000);
const ID = 'a'.repeat(24), need = { need: true }, NEW = ['qualifying', 'achievement', 'project', 'health', 'social', 'activity', 'parent', 'guardian', 'experience', 'internship', 'expertise', 'membership', 'vaccine'];
const EXP = { kind: 'experience', title: 'Experience', note: 'Jobs', name: 'designation', fields: [{ key: 'organisation', label: 'Organisation', ...need }, { key: 'designation', label: 'Designation', ...need }, { key: 'type', label: 'Type', type: 'select', options: ['Full time', 'Part time'], ...need }, { key: 'startdate', label: 'Start date', type: 'date', past: true, ...need }, { key: 'enddate', label: 'End date', type: 'date' }] };
const KINDS = [...NEW.map(k => (k === 'experience' ? EXP : { kind: k, title: k, note: '', name: 'x', fields: [{ key: 'x', label: 'X' }] })), { kind: 'publication', old: true, section: 'publications', title: 'Publication or seminar', name: 'title', fields: [{ key: 'title', label: 'Title', ...need }] }];
const job = { _id: 'e1', organisation: 'ABC', designation: 'Tutor', type: 'Part time', startdate: '2025-01-01', enddate: '', username: 'Head', createdAt: '2026-01-01T00:00:00.000Z' }, file = { _id: 'f1', section: 'experience', recordid: 'e1', recordname: 'Tutor', title: 'Offer letter', filename: 'offer.docx', size: 2048, at: '2026-01-01T00:00:00.000Z', username: 'Head' };
const D = { student: { _id: ID, name: 'Asha Rao', regno: 'R1', state: 'Active' }, failed: [], profile: [{ title: 'Academic', facts: [['Reg no', 'R1']] }], documents: [], leads: [], applications: [], marks: { exam: [], viva: [], pharmacy: [], entries: [] }, publications: [], activities: [], mentoring: { mentors: [], timeline: [] }, records: { ...Object.fromEntries(NEW.map(k => [k, []])), experience: [job] }, files: [file], ids: { abcid: '', biometricid: 'B-1' } };
const DETAILS = { name: 'Asha Rao', programs: [], sections: [], groups: [{ title: 'Contact', fields: [{ key: 'email', label: 'Email', value: 'asha@test.in', readonly: true, note: 'Login' }, { key: 'city', label: 'City', value: 'Pune' }] }] };
let aws; beforeEach(() => { aws = true; mockShell = 0; ep1.post.mockReset(); ep1.post.mockResolvedValue({ data: { message: 'Saved fine' } }); ep1.get.mockReset(); ep1.get.mockImplementation(async url => ({ data: /forms$/.test(url) ? { kinds: KINDS } : /student-records\/options/.test(url) ? { aws, years: [], programs: [], sources: [], leads: [], courses: [] } : /details\//.test(url) ? DETAILS : /students\//.test(url) ? D : /options$/.test(url) ? { years: ['2026-27'], current: '2026-27' } : /overview$/.test(url) ? { academicyear: '2026-27', programs: [], courses: [] } : {} })); });
const show = part => render(<MemoryRouter initialEntries={[`/x?find=1&student=${ID}&part=${part}`]}><Page /></MemoryRouter>), body = i => JSON.parse(ep1.post.mock.calls[i][1].get('details'));

test('cards, then a record with its document; add shows errors, typing does not redraw the page, then saves with a file', async () => {
  show('records'); fireEvent.click(await screen.findByRole('button', { name: 'Experience: 1' })); const card = await screen.findByRole('article', { name: 'Tutor' }); expect(within(card).getByText('Offer letter')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Add experience' })); const box = screen.getByRole('dialog'); fireEvent.click(within(box).getByRole('button', { name: 'Save' })); expect(within(box).getByText('Enter the organisation')).toBeInTheDocument(); expect(within(box).getByText('Choose the type')).toBeInTheDocument(); expect(ep1.post).not.toHaveBeenCalled();
  const before = mockShell; for (const v of ['X', 'XY', 'XYZ']) fireEvent.change(within(box).getByLabelText('Organisation *'), { target: { value: v } }); expect(mockShell).toBe(before); fireEvent.change(within(box).getByLabelText('Designation *'), { target: { value: 'Dev' } }); fireEvent.mouseDown(within(box).getByLabelText('Type *')); fireEvent.click(await screen.findByRole('option', { name: 'Full time' })); fireEvent.change(within(box).getByLabelText('Start date *'), { target: { value: '2026-02-01' } });
  fireEvent.change(within(box).getByLabelText('Choose documents'), { target: { files: [new File(['a'], 'run.exe')] } }); expect(within(box).getByText(/run.exe: use PDF/)).toBeInTheDocument(); fireEvent.change(within(box).getByLabelText('Choose documents'), { target: { files: [new File(['a'], 'a.pdf')] } });
  ep1.post.mockRejectedValueOnce({ response: { status: 400, data: { message: 'x', errors: { startdate: 'The dates overlap with Tutor' } } } }); fireEvent.click(within(box).getByRole('button', { name: 'Save' })); expect(await within(box).findByText('The dates overlap with Tutor')).toBeInTheDocument();
  fireEvent.click(within(box).getByRole('button', { name: 'Save' })); expect(await screen.findByText('Saved fine')).toBeInTheDocument(); expect(body(1)).toMatchObject({ studentid: ID, kind: 'experience', values: { organisation: 'XYZ', designation: 'Dev', type: 'Full time', startdate: '2026-02-01' } }); expect(ep1.post.mock.calls[1][1].getAll('files')).toHaveLength(1);
});
test('closing with typed details asks first; delete confirms', async () => {
  show('experience'); fireEvent.click(await screen.findByRole('button', { name: 'Edit Tutor' })); fireEvent.change(screen.getByLabelText('Designation *'), { target: { value: 'Lead' } }); fireEvent.click(screen.getByRole('button', { name: 'Close' })); fireEvent.click(await screen.findByRole('button', { name: 'Discard' })); await waitFor(() => expect(screen.queryByText('Edit experience')).toBeNull());
  fireEvent.click(screen.getByRole('button', { name: 'Delete Tutor' })); expect(screen.getByText(/its 1 document/)).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'Delete' })); await waitFor(() => expect(ep1.post.mock.calls[0][1]).toEqual({ studentid: ID, kind: 'experience', id: 'e1' }));
});
test('older sections can be added to; without AWS the reason shows', async () => {
  aws = false; show('publications'); fireEvent.click(await screen.findByRole('button', { name: 'Publication or seminar' })); expect(screen.getByText(/Document upload needs AWS/)).toBeInTheDocument();
});
test('IDs are checked; personal details are edited without the email', async () => {
  show('ids'); fireEvent.click(await screen.findByRole('button', { name: 'Edit IDs' })); fireEvent.change(screen.getByLabelText('ABC ID'), { target: { value: '12' } }); fireEvent.click(screen.getByRole('button', { name: 'Save' })); expect(screen.getByText('Enter 12 digits')).toBeInTheDocument(); fireEvent.change(screen.getByLabelText('ABC ID'), { target: { value: '123456789012' } }); fireEvent.click(screen.getByRole('button', { name: 'Save' })); await waitFor(() => expect(ep1.post.mock.calls[0][1]).toEqual({ studentid: ID, abcid: '123456789012', biometricid: 'B-1' })); await waitFor(() => expect(screen.queryByText('Each ID can belong to only one student')).toBeNull());
  fireEvent.click(screen.getByRole('button', { name: /^Personal details/ })); fireEvent.click(await screen.findByRole('button', { name: 'Edit details' })); const city = await screen.findByLabelText('City'); expect(screen.queryByLabelText('Email')).toBeNull(); fireEvent.change(city, { target: { value: 'Surat' } }); fireEvent.click(screen.getByRole('button', { name: 'Save details' })); await waitFor(() => expect(ep1.post.mock.calls[1][1]).toEqual({ studentid: ID, values: { city: 'Surat' } }));
});
test('rules, templates and export', () => {
  expect(formErrors(EXP.fields, { organisation: 'A', designation: 'B', type: 'Full time', startdate: '2026-02-01', enddate: '2026-01-01' })).toEqual({ enddate: 'This is before the start date' }); expect(addFiles([], Array.from({ length: 6 }, (_, i) => ({ name: `${i}.pdf`, size: 9 }))).error).toMatch(/at most 5/);
  for (const k of NEW) expect(templates[`sp-${k}`].samples.length).toBeGreaterThan(0); const t = tables({ ...D, kinds: KINDS }, ['records', 'documents']); expect(t.map(x => x.title)).toEqual(['Experience', 'Biometric ID and ABC ID', 'Documents in this profile']); expect(t[2].rows[0][1]).toBe('Experience');
});
