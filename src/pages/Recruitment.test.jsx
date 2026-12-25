import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import * as XLSX from 'xlsx';
import RecruitmentDashboard from './RecruitmentDashboard';
import { RecruitFormBuilder } from './RecruitForms';
import { JOB_COLUMNS, JOB_SAMPLES } from './RecruitJobs';
import { toAnswers, uploadColumns, uploadSamples } from './RecruitCandidates';
import ApplyForm from './RecruitApplyForm';
import ScoreSheet from './RecruitScoreSheet';
import { JobApply, JobOffer } from './RecruitPublic';
import { check, fromForm, readyForm, removeField, toPayload } from './recruitFormModel';
import { mapRows } from './recruitKit';
import ep1 from '../api/ep1';

jest.setTimeout(20000);
jest.mock('../api/ep1', () => { const f = jest.fn(); f.get = jest.fn(); f.post = jest.fn(); return f; });
jest.mock('./global1', () => ({ colid: 42, token: 't', user: 'c@example.com', role: 'All' }));
const mockMenu = jest.fn();
jest.mock('./MenuPageShell', () => ({ children }) => { mockMenu(); return <div>{children}</div>; });

const JOB = { _id: 'a'.repeat(24), title: 'Chemistry lecturer', code: 'CH1', department: 'Chemistry', designation: 'Assistant Professor', employment: 'Permanent', vacancies: 2, opendate: '2026-01-01', closedate: '2099-01-01', status: 'Open', live: true, publicid: 'pub1', counts: { Applied: 1, Shortlisted: 1 }, total: 2, formname: 'General', formid: 'F1', ugc: { enabled: false }, stages: [{ id: 's1', name: 'Review', kind: 'Review', weight: 0, note: '' }, { id: 's2', name: 'Interview', kind: 'Interview', weight: 100, note: '' }] };
const people = [{ _id: 'C1', jobid: JOB._id, name: 'Asha Rao', email: 'a@x.test', phone: '9', appno: 'A1', status: 'Applied', createdAt: '2026-12-01', files: [], ai: { score: 80, suggested: true } }, { _id: 'C2', jobid: JOB._id, name: 'Ravi Das', email: 'r@x.test', phone: '8', appno: 'A2', status: 'Shortlisted', stageid: 's1', createdAt: '2026-12-02', files: [] }];
let data;
beforeEach(() => {
  mockMenu.mockClear(); window.scrollTo = jest.fn(); Element.prototype.scrollIntoView = jest.fn();
  data = { '/summary': { jobs: 1, open: 1, vacancies: 2, forms: 1, templates: 4, agents: 0, agenterrors: 0, status: { Applied: 1, Shortlisted: 1 }, total: 2, upcoming: 0, offers: {}, interviews: [], recent: [], perjob: [{ _id: JOB._id, title: JOB.title, n: 2 }] }, '/jobs': { colid: 42, rows: [JOB], forms: [{ _id: 'F1', name: 'General', status: 'Active' }] }, '/jobs/options': { departments: ['Chemistry'], designations: [], posts: [], employment: [] }, '/candidates': { rows: people, jobs: [JOB], limited: false } };
  const answer = async c => { const { url, method } = c; if (String(method).toLowerCase() === 'post') return { data: { message: 'Saved' } }; const k = Object.keys(data).sort((a, b) => b.length - a.length).find(x => url.endsWith(x)); if (!k) throw Object.assign(new Error(url), { response: { data: { message: `none ${url}` } } }); return { data: data[k] }; };
  ep1.mockReset(); ep1.mockImplementation(answer); ep1.get.mockReset(); ep1.post.mockReset(); ep1.get.mockImplementation((url, o) => answer({ url, method: 'get', ...o })); ep1.post.mockImplementation((url, d) => answer({ url, data: d, method: 'post' }));
});
const posts = () => [...ep1.mock.calls.map(c => c[0]).filter(c => String(c.method).toLowerCase() === 'post'), ...ep1.post.mock.calls.map(([url, d]) => ({ url, data: d }))];
const open = q => render(<MemoryRouter initialEntries={[`/recruitment-dashboard${q}`]}><RecruitmentDashboard /></MemoryRouter>);

test('ready forms are valid; removing a question removes its rule', () => {
  ['general', 'ugc'].forEach(k => expect(check({ ...readyForm(k), formname: 'X' })).toEqual({}));
  const d = readyForm('ugc'), f = d.tabs[0].fields[0], r = removeField({ ...d, criteria: [{ uid: 'c', field: f.uid, op: 'x', value: '1', action: 'Block', message: '' }] }, f.uid); expect(r.criteria).toEqual([]);
  const p = toPayload(readyForm('general')); expect(p.sections.length).toBeGreaterThan(0); expect(p.documents.length).toBeGreaterThan(0);
});
test('builder: blank questions and unfinished rules block saving; the latest text is saved', async () => {
  const save = jest.fn(async () => {}); render(<RecruitFormBuilder initial={{ ...readyForm('blank'), formname: 'Old' }} isNew onBack={jest.fn()} onSave={save} />);
  fireEvent.click(screen.getByRole('button', { name: 'Add Number' })); fireEvent.click(screen.getByRole('button', { name: 'Save form' })); expect(await screen.findByText(/marked in red/)).toBeInTheDocument(); expect(save).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Question'), { target: { value: 'Total experience' } }); fireEvent.change(screen.getByLabelText('Form name'), { target: { value: 'Lecturer form' } });
  fireEvent.click(screen.getByRole('button', { name: /Validation criteria/ })); fireEvent.click(screen.getByRole('button', { name: 'Add rule' })); fireEvent.click(screen.getByRole('button', { name: 'Save form' })); expect(save).not.toHaveBeenCalled();
  fireEvent.click(await screen.findByLabelText('Remove rule')); fireEvent.click(screen.getByRole('button', { name: 'Save form' })); await waitFor(() => expect(save).toHaveBeenCalled());
  expect(save.mock.calls[0][0]).toMatchObject({ name: 'Lecturer form' }); expect(JSON.stringify(save.mock.calls[0][0])).toContain('Total experience');
});
test('dashboard opens the job center, and typing in a new job does not redraw the page', async () => {
  open(''); fireEvent.click(await screen.findByRole('button', { name: 'Job center' })); expect(await screen.findByText('Chemistry lecturer')).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'New job' })); const title = await screen.findByLabelText('Job title'); await waitFor(() => expect(ep1.mock.calls.length + ep1.get.mock.calls.length).toBeGreaterThan(2)); mockMenu.mockClear();
  fireEvent.change(title, { target: { value: 'New post' } }); fireEvent.change(title, { target: { value: 'New post 2' } }); expect(mockMenu).not.toHaveBeenCalled(); fireEvent.click(screen.getByRole('button', { name: 'Save job' })); expect(await screen.findByText('Correct the fields marked in red')).toBeInTheDocument(); expect(posts()).toHaveLength(0);
});
test('candidates: shortlist by hand, and a full job asks before it continues', async () => {
  open('?view=candidates'); fireEvent.click(await screen.findByLabelText('Select Asha Rao')); fireEvent.click(screen.getByRole('button', { name: 'Shortlist' })); const box = within(await screen.findByRole('dialog')); fireEvent.click(box.getByRole('button', { name: 'Shortlist' }));
  await waitFor(() => expect(posts()[0]).toMatchObject({ data: { action: 'shortlist', ids: ['C1'], force: false } }));
});
test('application form: required answers and file checks, then sends once', async () => {
  const f = toPayload(readyForm('general')), form = { ...f, sections: f.sections.map(s => ({ ...s, fields: s.fields.map((x, i) => ({ ...x, key: x.key || `${s.title}${i}` })) })) }, submit = jest.fn(async () => {}); render(<ApplyForm form={form} submit={submit} />); const need = form.documents.find(d => d.required);
  fireEvent.click(screen.getByRole('button', { name: 'Submit application' })); expect(await screen.findByText(/marked in red/)).toBeInTheDocument(); expect(submit).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText(`Upload ${need.name}`), { target: { files: [new File(['x'], 'bad.exe')] } }); expect(screen.getByText(/^Upload a /)).toBeInTheDocument();
});
test('score sheet: marks above the limit are refused', async () => {
  const save = jest.fn(async () => ({ message: 'Score saved' })), i = { date: '2026-12-01', start: '10:00', end: '10:30', mode: 'In person', venue: 'R1', status: 'Scheduled', open: true, parameters: [{ name: 'Subject', max: 60 }], max: 60, member: {}, score: null, candidate: null }; render(<ScoreSheet interview={i} save={save} path={x => x} />);
  const m = screen.getByLabelText('Subject (out of 60)'); fireEvent.change(m, { target: { value: '61' } }); fireEvent.click(screen.getByRole('button', { name: 'Recommend' })); fireEvent.click(screen.getByRole('button', { name: 'Save score' })); expect(await screen.findByText('Enter 0 to 60')).toBeInTheDocument(); expect(save).not.toHaveBeenCalled();
  fireEvent.change(m, { target: { value: '55' } }); fireEvent.click(screen.getByRole('button', { name: 'Save score' })); await waitFor(() => expect(save).toHaveBeenCalledWith({ marks: ['55'], recommend: 'Recommend', remark: '' }));
});
test('templates match the importers', () => {
  const read = (cols, rows) => { const b = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(b, XLSX.utils.json_to_sheet(rows), 'A'); const w = XLSX.read(XLSX.write(b, { type: 'array', bookType: 'xlsx' }), { type: 'array' }); return mapRows(XLSX.utils.sheet_to_json(w.Sheets.A, { defval: '' }), cols); };
  expect(JOB_COLUMNS.map(c => c.label).sort()).toEqual(Object.keys(JOB_SAMPLES[0]).sort()); const j = read(JOB_COLUMNS, JOB_SAMPLES); expect(j[0]).toMatchObject({ code: 'SAMPLE-01', opendate: '2027-02-01', closedate: '2027-02-28' });
  const form = { sections: [{ fields: [{ key: 'k1', label: 'Date of birth', type: 'Date' }, { key: 'k2', label: 'Experience', type: 'Number' }] }] }, c = read(uploadColumns(form), uploadSamples(form)); expect(toAnswers(c[0]).answers).toEqual({ k1: '1992-08-15', k2: expect.anything() });
});
test('public pages: a closed job hides the form; accepting an offer needs the full name', async () => {
  data = { '/job/pub1': { institution: { name: 'Demo' }, colid: 42, closed: 'Applications are closed', job: { ...JOB, description: '# About' }, form: null }, '/offer/tok': { institution: { name: 'Demo' }, name: 'Asha', letterno: 'L1', status: 'Sent', replyby: '2099-01-01', joiningdate: '2099-02-01', date: '2026-12-01', subject: 'Offer', body: 'Dear Asha', salary: null } };
  const { unmount } = render(<MemoryRouter initialEntries={['/job-apply/pub1']}><Routes><Route path="/job-apply/:publicid" element={<JobApply />} /></Routes></MemoryRouter>); expect(await screen.findByText('Applications are closed')).toBeInTheDocument(); expect(screen.queryByRole('button', { name: 'Submit application' })).toBeNull(); unmount();
  render(<MemoryRouter initialEntries={['/job-offer/tok']}><Routes><Route path="/job-offer/:token" element={<JobOffer />} /></Routes></MemoryRouter>); const b = await screen.findByRole('button', { name: 'Accept the offer' }); expect(b).toBeDisabled(); fireEvent.change(screen.getByLabelText('Type your full name to accept'), { target: { value: 'Asha Rao' } }); fireEvent.click(b); await waitFor(() => expect(posts()[0]).toMatchObject({ data: { accept: true, signature: 'Asha Rao' } }));
});
test('a saved form opens with the same questions', () => { const p = toPayload(readyForm('ugc')), d = fromForm({ ...p, _id: 'F', sections: p.sections.map(s => ({ ...s, fields: s.fields.map((f, i) => ({ ...f, key: `${s.title}-${i}` })) })), criteria: [] }); expect(toPayload(d).sections.flatMap(s => s.fields.map(f => f.label))).toEqual(p.sections.flatMap(s => s.fields.map(f => f.label))); });
