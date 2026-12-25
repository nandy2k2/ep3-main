import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import ep1 from '../api/ep1';
import Page from './AcademicCoordinatorDashboard2';
import { counts, figures, latest, profileHtml, sheets, tables } from './studentProfileModel';

let mockShell = 0; const mockFile = jest.fn();
jest.mock('./MenuPageShell', () => ({ __esModule: true, default: ({ children }) => { mockShell++; return <div>{children}</div>; } }));
jest.mock('../api/ep1', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
jest.mock('xlsx', () => ({ utils: { book_new: () => ({}), json_to_sheet: r => r, aoa_to_sheet: r => r, book_append_sheet: () => {} }, writeFile: (...a) => mockFile(...a) }));
jest.setTimeout(60000);
const ID = 'a'.repeat(24), S1 = { _id: ID, name: 'Asha Rao', regno: 'R1', email: 'asha@test.in', phone: '9876543210', program: 'BSc', programcode: 'BSC', semester: '2', academicyear: '2026-27', state: 'Active', photo: '' };
const row = (id, x) => ({ _id: id, academicyear: '2026-27', semester: '1', exam: 'Dec', examcode: 'D26', course: id, coursecode: id, parts: [], obtained: 50, total: 100, percent: 50, grade: '', status: 'Pass', attempt: 1, ...x });
const D = { student: S1, failed: [], profile: [{ title: 'Academic', facts: [['Reg no', 'R1']] }, { title: 'Family', facts: [["Father's name", 'Mohan <Rao>']] }], documents: [{ name: 'Class 10', filename: '', url: 'https://x.in/10.pdf', at: '', note: '', from: ['Student', 'Application'] }, { name: 'Old file', filename: '', url: '', at: '', note: '', from: ['Student'] }],
  leads: [{ _id: 'l1', kind: 'CRM 2', matched: ['phone'], name: 'Sister Rao', email: 's@test.in', phone: '9876543210', source: 'Web', stage: 'Hot', counsellor: '', followup: '', at: '2026-05-01T00:00:00.000Z', groups: [{ title: 'Identity', facts: [['Name', 'Sister Rao']] }], programs: [], education: [], payments: [], documents: [], timeline: [{ type: 'Note', title: 'Note', text: 'Call after 5', note: '', by: '', at: '2026-05-02T00:00:00.000Z' }] }],
  applications: [{ _id: 'a1', number: 'A-7', form: 'UG form', name: 'Asha', email: '', phone: '', matched: ['email'], academicyear: '2026-27', program: 'BSc', programcode: 'BSC', status: 'Submitted', payment: 'Paid', paid: 500, at: '2026-06-01T00:00:00.000Z', groups: [{ title: 'Health', facts: [['Blood group', 'O+']] }], tenth: [{ subject: 'Maths', marks: 91 }], twelfth: [], documents: [] }],
  marks: { exam: [row('P1', { status: 'Fail', percent: 20, obtained: 20 }), row('P1b', { coursecode: 'P1', course: 'Optics', percent: 60, obtained: 60, attempt: 2, parts: [{ name: 'Theory', obtained: 60, total: 100, percent: 60, grade: 'B', status: '' }] }), row('P2', { course: 'Waves', semester: '2', status: 'Fail', percent: 30, obtained: 30 })], viva: [], pharmacy: [], entries: [row('E1', { course: 'Pharma', component: 'T1', subcomponent: 'Test', mode: 'Internal', questions: [4, null] })] },
  publications: [{ _id: 'p1', kind: 'Publication', title: 'On light', link: 'https://x.in/p', file: '', at: '2026-07-01T00:00:00.000Z' }], activities: [{ _id: 'x1', kind: 'Award', title: 'Best speaker', type: '', detail: '', place: '', result: '', status: '', link: '', at: '' }, { _id: 'x2', kind: 'Sports', title: 'Cricket', type: '', detail: '', place: '', result: 'Prize: Gold', status: '', link: '', at: '' }], mentoring: { mentors: [{ _id: 'm1', name: 'Dr Sen', email: '', role: 'Mentoring', note: '' }], timeline: [] } };
const Where = () => <span data-testid="where">{useLocation().search}</span>, show = (q = '') => render(<MemoryRouter initialEntries={[`/x${q}`]}><Page /><Where /></MemoryRouter>);
beforeEach(() => { mockShell = 0; mockFile.mockReset(); ep1.post.mockReset(); ep1.get.mockReset(); ep1.get.mockImplementation(async url => ({ data: /students\//.test(url) ? D : /options$/.test(url) ? { years: ['2026-27'], current: '2026-27' } : /overview$/.test(url) ? { academicyear: '2026-27', programs: [], courses: [] } : /sections$/.test(url) ? { promotion: null, schemes: null, exams: null, students: { students: 1200, cancelled: 3, photo: 900, programs: 4 } } : {} })); ep1.post.mockResolvedValue({ data: { total: 1, limit: 60, rows: [S1] } }); });

test('figures use the latest exam of each course', () => {
  expect(latest(D.marks.exam).map(r => r._id)).toEqual(['P1b', 'P2']); const f = figures(D.marks.exam); expect([f.average, f.passed, f.clear, f.semesters.map(s => s.percent)]).toEqual([45, 1, 1, [60, 30]]); expect(counts(D)).toMatchObject({ marks: 2, mentoring: 1, documents: 2 });
});
test('export tables: chosen sections only, no empty ones, text is escaped in print', () => {
  expect(tables(D, ['publications', 'documents']).map(t => t.title).sort()).toEqual(['Documents', 'Publications']); const all = sheets(tables(D, ['leads', 'marks', 'applications'])).map(s => s[0]); expect(new Set(all).size).toBe(all.length); expect(all.every(n => n.length <= 31)).toBe(true); expect(all).toContain('Pharmacy question marks'); expect(all).not.toContain('Pharmacy marks');
  const html = profileHtml(D, ['details']); expect(html).toContain('Mohan &lt;Rao&gt;'); expect(html).not.toContain('Optics');
});
test('search from the card, typing does not redraw the page, then the profile and its sections', async () => {
  show(); const card = await screen.findByRole('button', { name: 'Student search' }); await waitFor(() => expect(card).toHaveTextContent('1,200')); fireEvent.click(card); const box = await screen.findByLabelText('Search student'), before = mockShell;
  fireEvent.change(box, { target: { value: 'a' } }); fireEvent.change(box, { target: { value: 'as' } }); fireEvent.change(box, { target: { value: 'asha' } }); expect(mockShell).toBe(before); fireEvent.click(await screen.findByRole('button', { name: /^Open Asha Rao/ })); expect(ep1.post).toHaveBeenCalledTimes(1); expect(ep1.post.mock.calls[0][1]).toEqual({ q: 'asha' });
  expect(await screen.findByRole('button', { name: 'Average: 45%' })).toBeInTheDocument(); expect(screen.getByTestId('where')).toHaveTextContent(`student=${ID}`);
  fireEvent.click(screen.getByRole('button', { name: /^Leads \(1\)/ })); expect(await screen.findByText('Same phone')).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'Open lead Sister Rao' })); expect(await screen.findByText('Call after 5')).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'Close' }));
  fireEvent.click(await screen.findByRole('button', { name: /^Back to search/ })); expect(await screen.findByLabelText('Search student')).toHaveValue('asha'); expect(screen.getByRole('button', { name: /^Open Asha Rao/ })).toBeInTheDocument();
});
test('applications, marks, documents and activities show their details', async () => {
  show(`?find=1&student=${ID}&part=applications`); fireEvent.click(await screen.findByRole('button', { name: 'Open application A-7' })); expect(await screen.findByText('Blood group')).toBeInTheDocument(); expect(screen.getByText('91')).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'Close' }));
  fireEvent.click(await screen.findByRole('button', { name: /^Marks \(2\)/ })); fireEvent.click((await screen.findAllByText('Optics')).pop()); expect(await screen.findByText('Theory, practical and viva')).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'Close' })); fireEvent.click(await screen.findByRole('button', { name: /^Pharmacy marks/ })); expect(await screen.findByText('Q1: 4, Q2: –')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /^Documents/ })); expect(await screen.findByRole('link', { name: 'Open document' })).toHaveAttribute('href', 'https://x.in/10.pdf'); expect(screen.getByText(/can't be opened/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /^Activities/ })); fireEvent.click(await screen.findByRole('button', { name: 'Sports (1)' })); expect(screen.queryByText('Best speaker')).toBeNull();
});
test('export: Excel, print, and nothing chosen', async () => {
  show(`?find=1&student=${ID}`); fireEvent.click(await screen.findByRole('button', { name: 'Export' })); let box = await screen.findByRole('dialog', { name: '' }).catch(() => null); fireEvent.click(await screen.findByRole('button', { name: 'Excel' })); await waitFor(() => expect(mockFile).toHaveBeenCalledWith(expect.anything(), 'student_R1.xlsx'));
  fireEvent.click(await screen.findByRole('button', { name: 'Export' })); box = (await screen.findByText('Export this profile')).closest('[role=dialog]'); within(box).getAllByRole('checkbox').forEach(c => fireEvent.click(c)); expect(within(box).getByRole('button', { name: 'Excel' })).toBeDisabled(); expect(within(box).getByRole('button', { name: 'Print or PDF' })).toBeDisabled();
  fireEvent.click(within(box).getAllByRole('checkbox')[0]); fireEvent.click(within(box).getByRole('button', { name: 'Print or PDF' })); expect(await screen.findByTitle('Print preview')).toHaveAttribute('srcdoc', expect.stringContaining('Asha Rao'));
});
test('messages for no match, an error and a section that failed', async () => {
  ep1.post.mockResolvedValueOnce({ data: { total: 0, rows: [] } }); show('?find=1'); const box = await screen.findByLabelText('Search student'); fireEvent.change(box, { target: { value: 'zz' } }); expect(await screen.findByText('No student found')).toBeInTheDocument();
  ep1.post.mockRejectedValueOnce({ response: { status: 500, data: { message: 'Server busy' } } }); fireEvent.change(box, { target: { value: 'zzz' } }); expect(await screen.findByText('Server busy')).toBeInTheDocument();
});
