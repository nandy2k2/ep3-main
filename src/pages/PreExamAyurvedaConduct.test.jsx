import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ep1 from '../api/ep1';
import { downloadPdf, marksheetHtml, printHtml } from './AyurvedaExamPrint';
import { saveWorkbook } from './AyurvedaExamUi';
import { barcodeBars } from './PreExamAyurvedaBarcode';
import { mathHtml, questionPaperHtml, richHtml } from './PreExamAyurvedaPrint';
import { PreExamBarcodePage, PreExamSeatPage, seatErrors } from './PreExamAyurvedaSeats';
import { suggestValue, whatsappErrors } from './PreExamAyurvedaMessages';
import { inviteCsv, invitePdf } from './PreExamAyurvedaInvites';
import { fileProblem, inviteErrors, PreExamApprovePage, PreExamCourseFilesPage, PreExamInvitePage, PreExamOrderPage } from './PreExamAyurvedaExaminers';
import { PreExamSelectionPage, PreExamSubmitPaperPage, questionReady } from './PreExamAyurvedaPapers';
import { markError, parseMarksSheet, PreExamMarksPage } from './PreExamAyurvedaMarks';

jest.mock('../api/ep1', () => jest.fn());
jest.mock('./global1', () => ({ colid: 42, token: 'tok', user: 'a@test', name: 'Asha' }));
jest.mock('./AyurvedaExamUi', () => ({ ...jest.requireActual('./AyurvedaExamUi'), saveWorkbook: jest.fn() }));
jest.mock('./AyurvedaExamPrint', () => ({ ...jest.requireActual('./AyurvedaExamPrint'), printHtml: jest.fn(), downloadPdf: jest.fn() }));

const exam = { _id: 'e1', examname: 'Winter', examcode: 'W26', academicyear: '2025-26', program: 'Ayurveda', programcode: 'BAMS', semester: '1', startdate: '2026-05-01', enddate: '2026-05-20' };
const options = { types: ['Paper 1', 'Practical'], programs: [], semesters: ['1'], academicyears: ['2025-26'], today: '2026-04-01' };
const course = { course: 'Kriya Sharira', coursecode: 'KS', coursetype: 'Theory', deliverytype: 'Compulsory', papers: [{ type: 'Paper 1', examdate: '2026-05-02', examtime: '10:00' }], sheet: '' };
const students = [{ studentid: 's1', seatno: 'W26-0001', regno: 'R1', rollno: '1', name: 'Asha', category: 'Regular' }, { studentid: 's2', seatno: 'W26-0002', regno: 'R2', rollno: '2', name: 'Bala', category: 'Remedial', courses: [{ coursecode: 'RS' }] }];
let calls;
beforeAll(() => { const util = require('util'); Object.assign(global, { TextEncoder: util.TextEncoder, TextDecoder: util.TextDecoder }); });
const open = (node, page, extra, search = '?ay=2025-26&exam=e1') => {
  calls = [];
  ep1.mockImplementation(c => { calls.push(c); const path = c.url.replace(`/api/v2/pre-exam-ayurveda/${page}`, '').replace(/\?.*$/, ''); return Promise.resolve({ data: path === '/options' ? options : path === '/exams' ? { exams: [exam] } : extra(path, c.data) || {} }); });
  return render(<MemoryRouter initialEntries={[`/pre-exam-ayurveda/${page}${search}`]}>{node}</MemoryRouter>);
};
const pickExam = async () => { const box = await screen.findByLabelText(/^Exam \*/); await waitFor(() => expect(box.value).toMatch(/Winter/)); };
const pickCourse = async (name = 'Kriya') => { fireEvent.change(await screen.findByLabelText(/^Course \*/), { target: { value: name } }); fireEvent.click(await screen.findByRole('option', { name: /Kriya/ })); };
const sent = part => calls.filter(c => c.url.includes(part) && c.method === 'post').map(c => c.data);
beforeEach(() => { downloadPdf.mockResolvedValue({ missing: 0 }); });

test('rules: seats, invites, files, marks and Excel rows', () => {
  expect(seatErrors({ prefix: 'A-', start: '1', digits: '4' }, 10)).toEqual({});
  expect(Object.keys(seatErrors({ prefix: 'A B', start: '0', digits: '9' }, 10))).toEqual(['prefix', 'start', 'digits']);
  const person = { name: 'R', email: 'Rao@x.in' }, f = { course, person, fromdate: '2026-04-02', todate: '2026-04-01' };
  expect(inviteErrors(f, [{ _id: 'x', coursecode: 'ks', email: 'rao@x.in' }])).toEqual({ todate: 'Cannot be before the from date', person: expect.stringMatching(/^Already invited for this course/) });
  expect(fileProblem({ name: 'a.exe', size: 1 })).toMatch(/PDF or Word/); expect(fileProblem({ name: 'a.pdf', size: 9e6 })).toMatch(/8 MB/);
  expect(markError({ status: 'Present', marks: '51' }, 50)).toBe('Maximum is 50'); expect(markError({ status: 'Present', marks: '7.5' }, 50)).toBe('');
  const r = parseMarksSheet([['Seat no', 'Student', 'Reg no', 'Roll no', 'Attendance', 'Marks'], ['', '', 'R1', '', 'present', 40], ['', '', 'R2', '', 'Absent', ''], ['', '', 'R9', '', 'Present', 1], ['', '', 'R1', '', 'Present', 99]], students, ['Present', 'Absent'], 50);
  expect(r.entries).toEqual({ s1: { status: 'Present', marks: '40' }, s2: { status: 'Absent', marks: '' } }); expect(r.errors).toEqual(['Row 4: Reg no R9 is not in this course', 'Row 5: Maximum is 50']);
});
test('print layouts: safe equations, BAMS paper and combined marksheet', () => {
  expect(mathHtml('\\frac{a}{b}')).toContain('border-bottom'); expect(mathHtml('x^{2}')).toContain('<sup'); expect(richHtml('<img src=x onerror=1> $<b>$')).not.toMatch(/<img|<b>/); expect(mathHtml('{'.repeat(500))).toBeTruthy();
  const pattern = [{ no: 1, title: 'Multiple Choice Questions', count: 1, marks: 1 }, { no: 2, title: 'Short', count: 1, marks: 5 }], questions = [{ no: '1.1', section: 1, marks: 1, text: 'MCQ', options: ['w', 'x', 'y', 'z'], images: [] }, { no: '2.1', section: 2, marks: 5, text: 'Explain', options: [], images: ['i'] }];
  const paper = questionPaperHtml({ paper: { ...course, type: 'Paper 1', pattern, questions, instructions: 'One' }, exam, institution: {}, images: { i: 'data:image/png;base64,AA' } }); expect(paper.match(/class="page"/g)).toHaveLength(2); expect(paper).toContain('OMR'); expect(paper).toContain('data:image/png');
  expect(questionReady(questions[0])).toBe(true); expect(questionReady({ ...questions[0], options: ['w', '', '', ''] })).toBe(false);
  expect(barcodeBars('32308')).toMatch(/^100010111011101[01]+100010111011101$/); expect(barcodeBars('32308')).toHaveLength(7 * 16 - 1);
  const m = { studentid: 's1', name: 'A', regno: 'R1', total: 75, max: 150, percentage: 50, result: 'Pass', failed: [], subjects: [{ coursecode: 'KS', course: 'K', max: 150, pass: 75, external: 45, internal: 30, obtained: 75, result: 'Pass' }] };
  const base = { exam: { title: 'W' }, program: 'A', programcode: 'B', semester: '1', academicyear: '2025-26', issued: '2026-05-30' }; expect(marksheetHtml({ ...base, sheets: [m] })).toContain('Internal / Practical'); expect(marksheetHtml({ ...base, sheets: [{ ...m, subjects: [{ ...m.subjects[0], internal: undefined }] }] })).not.toContain('Internal / Practical');
});
test('seat numbers: generates for eligible students', async () => {
  open(<PreExamSeatPage />, 'seat-numbers', p => (p.endsWith('/generate') ? { generated: 1 } : { exam, roll: [students[0], { ...students[1], seatno: '' }], waiting: 1, suggest: { prefix: 'W26-', start: 2, digits: 4 } })); await pickExam();
  fireEvent.click(await screen.findByRole('button', { name: 'Generate seat numbers' })); expect(screen.getByText('W26-0002')).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'Generate for 1' }));
  await screen.findByText('1 seat number(s) generated'); expect(sent('/generate')[0]).toEqual({ prefix: 'W26-', start: 2, digits: 4, regenerate: false });
});
test('barcodes load per course and paper', async () => {
  open(<PreExamBarcodePage />, 'barcodes', p => (p.endsWith('/courses') ? { exam, courses: [course] } : { exam, course, paper: course.papers[0], noSeat: 0, created: 2, labels: students.map((s, i) => ({ ...s, code: `123456789${i}` })) })); await pickExam(); await pickCourse();
  expect(screen.getByLabelText('Course code')).toHaveValue('KS'); fireEvent.click(screen.getByRole('button', { name: 'Generate barcodes' })); const label = await screen.findByRole('img', { name: 'Barcode 1234567890' }); expect(label.querySelector('svg').textContent).toBe('Ayurveda - BAMS02/05/2026Kriya Sharira - Paper 1Kriya Sharira - Paper 1Exam : MaySeat No. : W26-0001'); expect(label.querySelector('svg').textContent).not.toMatch(/Asha/);
  fireEvent.click(screen.getByRole('button', { name: 'Print preview' })); const html = (await screen.findByTitle('Barcode print preview')).getAttribute('srcdoc'); expect(html.match(/Seat No\. : /g)).toHaveLength(2); expect(html).not.toMatch(/Asha/); fireEvent.click(screen.getByRole('button', { name: 'Print' })); expect(printHtml).toHaveBeenCalledWith(html);
   expect(sent('/barcodes')[0]).toEqual({ coursecode: 'KS', type: 'Paper 1' });
});
test('invite: inline errors, then sent for approval', async () => {
  open(<PreExamInvitePage />, 'invite-examiner', p => (p.endsWith('/save') ? { invite: {} } : { exam, invites: [], courses: [course], staff: [{ _id: 'u', name: 'Dr Rao', email: 'rao@x.in' }] })); await pickExam();
  fireEvent.click((await screen.findAllByRole('button', { name: 'New invite' }))[0]); const d = within(screen.getByRole('dialog')); fireEvent.click(d.getByRole('button', { name: 'Send for approval' })); expect(d.getByText('Choose a course')).toBeInTheDocument(); expect(sent('/save')).toHaveLength(0);
  await pickCourse(); fireEvent.change(d.getByLabelText(/^Practical examiner/), { target: { value: 'Rao' } }); fireEvent.click(await screen.findByRole('option', { name: /Rao/ })); fireEvent.change(d.getByLabelText(/^From date/), { target: { value: '2026-04-01' } }); fireEvent.change(d.getByLabelText(/^To date/), { target: { value: '2026-04-09' } }); fireEvent.click(d.getByRole('button', { name: 'Send for approval' }));
  await screen.findByText(/Invite sent for approval/); expect(sent('/save')[0].data).toEqual({ coursecode: 'KS', email: 'rao@x.in', type: 'External', fromdate: '2026-04-01', todate: '2026-04-09', status: 'Sent for approval', notify: true });
});
test('invite: WhatsApp through Ping, message log and cancel', async () => {
  const row = { _id: 'i1', name: 'Dr Rao', email: 'rao@x.in', type: 'External', course: 'Kriya Sharira', coursecode: 'KS', fromdate: '2026-04-01', todate: '2026-04-09', status: 'Approved', notify: true, revision: 3 };
  expect(['Examiner name', 'Course', 'Subject code', 'Exam name', 'From date', 'To date', 'Venue'].map(l => suggestValue(l, row, exam))).toEqual(['Dr Rao', 'Kriya Sharira', 'KS', 'Winter', '01 Apr 2026', '09 Apr 2026', '']);
  expect(whatsappErrors({ config: null, template: null, phone: '12', language: 'E', values: [''] })).toEqual({ config: expect.any(String), template: expect.any(String), phone: expect.any(String), language: expect.any(String), v0: 'Fill this value' });
  const log = [{ _id: 'm1', inviteid: 'i1', channel: 'Email', kind: 'Invitation', to: 'rao@x.in', name: 'Dr Rao', coursecode: 'KS', subject: 'Invitation: Kriya', status: 'Failed', error: 'Mailbox full', createdAt: '2026-04-01T05:00:00Z', createdBy: 'a@test' }, { _id: 'm2', inviteid: 'i2', channel: 'WhatsApp', kind: 'Invitation', to: '91', name: 'Dr Sen', coursecode: 'RS', subject: 'T', status: 'Sent', createdAt: '2026-04-01T05:00:00Z' }];
  open(<PreExamInvitePage />, 'invite-examiner', (p, body) => (p.endsWith('/message-log') ? { messages: log } : p.startsWith('/message/') ? { message: { ...log[0], body: '<p>Hello</p>' } } : p.endsWith('/cancel') ? { invite: { ...row, status: 'Cancelled', reason: body.reason }, emailed: true } : p.endsWith('/whatsapp') ? (body ? { status: 'Sent', to: '919876543210', balance: 4 } : { configs: [{ _id: 'c1', phoneid: 'P1' }], templates: [{ _id: 't1', templatename: 'Exam invite', templatecode: 'inv', noofvariables: 2, variablenames: 'Examiner name,Venue' }], balance: 5, phone: '9876543210' }) : { exam, invites: [row], courses: [course], staff: [] })); await pickExam();
  fireEvent.click(await screen.findByRole('button', { name: 'WhatsApp Dr Rao KS' })); fireEvent.change(await screen.findByLabelText(/^Ping template/), { target: { value: 'Exam' } }); fireEvent.click(await screen.findByRole('option', { name: /Exam invite/ })); expect(screen.getByLabelText('1. Examiner name *')).toHaveValue('Dr Rao');
  fireEvent.click(screen.getByRole('button', { name: 'Send WhatsApp' })); expect(screen.getByText('Fill this value')).toBeInTheDocument(); expect(sent('/whatsapp')).toHaveLength(0);
  const before = calls.length; fireEvent.change(screen.getByLabelText('2. Venue *'), { target: { value: 'Hall 2' } }); expect(calls).toHaveLength(before); fireEvent.click(screen.getByRole('button', { name: 'Send WhatsApp' }));
  await screen.findByText(/WhatsApp sent to 919876543210/); expect(sent('/whatsapp')).toEqual([{ configid: 'c1', templateid: 't1', language: 'en', phone: '9876543210', values: ['Dr Rao', 'Hall 2'] }]);
  fireEvent.click(await screen.findByRole('button', { name: 'Message log Dr Rao KS' })); expect(await screen.findByText('Mailbox full')).toBeInTheDocument(); expect(screen.queryByText('Dr Sen')).toBeNull(); fireEvent.click(screen.getByRole('button', { name: 'View Email to Dr Rao' })); expect(await screen.findByTitle('Email text')).toHaveAttribute('sandbox', ''); fireEvent.click(screen.getByRole('button', { name: 'Close dialog' }));
  fireEvent.click(screen.getByRole('button', { name: 'Message log' })); expect(await screen.findByText('Dr Sen')).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'Close dialog' }));
  fireEvent.click(screen.getByRole('button', { name: 'Cancel Dr Rao KS' })); fireEvent.click(screen.getByRole('button', { name: 'Cancel invite' })); expect(screen.getByText('At least 5 characters')).toBeInTheDocument(); expect(sent('/cancel')).toHaveLength(0);
  fireEvent.change(screen.getByLabelText(/^Reason/), { target: { value: 'Not available' } }); fireEvent.click(screen.getByRole('checkbox', { name: /Also send a WhatsApp/ })); fireEvent.click(screen.getByRole('button', { name: 'Cancel invite' }));
  expect(await screen.findByText('WhatsApp the cancellation')).toBeInTheDocument(); expect(sent('/cancel')).toEqual([{ reason: 'Not available', revision: 3, email: true }]);
});
test('invite theory examiner: grid, search, sort and export', async () => {
  localStorage.clear(); const row = o => ({ type: 'External', course: 'Kriya Sharira', coursecode: 'KS', coursetype: 'Theory', fromdate: '2026-04-01', todate: '2026-04-09', status: 'Approved', notify: true, revision: 1, ...o });
  const invites = [row({ _id: 'i1', name: 'Dr Rao', email: 'rao@x.in' }), row({ _id: 'i2', name: 'Dr Amin', email: 'amin@x.in', status: 'Rejected', reason: '=HYPERLINK("x")' })];
  open(<PreExamInvitePage page="invite-theory-examiner" />, 'invite-theory-examiner', () => ({ exam, invites, courses: [course], staff: [], ok: true })); await pickExam(); expect(await screen.findByText('Invite theory examiner')).toBeInTheDocument();
  await screen.findByText('Dr Rao'); expect(screen.queryByRole('table')).toBeNull(); fireEvent.click(screen.getByRole('button', { name: 'Grid' })); expect(localStorage.getItem('preexam-invite-view')).toBe('grid');
  const names = () => within(screen.getByRole('table')).getAllByText(/^Dr /).map(e => e.textContent); expect(names()).toEqual(['Dr Rao', 'Dr Amin']); fireEvent.click(screen.getByRole('button', { name: 'Examiner' })); expect(names()).toEqual(['Dr Amin', 'Dr Rao']);
  const exportAs = async name => { fireEvent.click(screen.getByRole('button', { name: 'Export' })); fireEvent.click(await screen.findByRole('menuitem', { name })); await screen.findByRole('button', { name: 'Export' }); };
  await exportAs('Excel'); let [sheets, file] = saveWorkbook.mock.calls.pop(); expect(file).toMatch(/Theory.examiners\.xlsx$/); expect(sheets[0].rows.map(r => r[1])).toEqual(['Examiner', 'Dr Amin', 'Dr Rao']); expect(sheets[0].rows[0]).toHaveLength(sheets[0].widths.length);
  const before = calls.length; fireEvent.change(screen.getByLabelText('Search examiners'), { target: { value: 'rao' } }); expect(calls).toHaveLength(before); expect(names()).toEqual(['Dr Rao']); await exportAs('Print'); const html = printHtml.mock.calls.pop()[0]; expect(html).toMatch(/Dr Rao/); expect(html).not.toMatch(/Dr Amin/);
  fireEvent.click(screen.getByRole('button', { name: 'Email Dr Rao KS' })); await waitFor(() => expect(sent('/invites/i1/notify')).toHaveLength(1)); expect(calls.every(c => c.url.includes('/invite-theory-examiner/'))).toBe(true);
  expect(inviteCsv(invites)).toContain('"\'=HYPERLINK(""x"")"'); expect((await invitePdf({ list: Array.from({ length: 60 }, () => invites[0]), exam, title: 'Theory examiners' })).getNumberOfPages()).toBeGreaterThan(1); localStorage.clear();
});
const invite = { _id: 'i1', name: 'Dr Rao', email: 'rao@x.in', type: 'External', course: 'Kriya Sharira', coursecode: 'KS', fromdate: '2026-04-01', todate: '2026-04-09', status: 'Sent for approval', notify: true, revision: 3 };
test('approve shows when the email failed', async () => {
  open(<PreExamApprovePage />, 'approve-examiner', p => (p.endsWith('/decide') ? { status: 'Approved', emailed: false, emailError: 'No configuration' } : { invites: [invite] })); fireEvent.click(await screen.findByRole('button', { name: 'Approve' }));
  expect(await screen.findByText(/is approved, but the email was not sent: No configuration/)).toBeInTheDocument(); expect(sent('/decide')[0]).toMatchObject({ decision: 'Approve', revision: 3 });
});
test('course files upload and setter order notification', async () => {
  const view = open(<PreExamCourseFilesPage />, 'course-files', p => (p.endsWith('/save') ? { ok: true } : { exam, courses: [course], files: [] })); await pickExam(); fireEvent.click(await screen.findByRole('button', { name: 'Upload Syllabus KS' })); fireEvent.change(screen.getByTestId('course-file'), { target: { files: [new File(['%PDF'], 's.pdf', { type: 'application/pdf' })] } });
  await screen.findByText('Syllabus of KS uploaded'); expect(sent('/save')[0]).toMatchObject({ coursecode: 'KS', kind: 'syllabus' }); view.unmount();
  open(<PreExamOrderPage />, 'setter-order', p => (p.endsWith('/notify') ? { sent: 1, errors: [] } : { exam, orders: [{ ...invite, files: [], dates: course.papers, papers: [] }] })); await pickExam(); expect(await screen.findByText(/Paper 1: 02 May 2026/)).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'Send notification to Dr Rao KS' })); await screen.findByText('Notification sent to 1 paper setter(s)'); expect(sent('/notify')[0]).toEqual({ ids: ['i1'] });
});
const paper = { _id: 'p1', course: 'Kriya Sharira', coursecode: 'KS', type: 'Paper 1', name: 'Dr Rao', email: 'rao@x.in', status: 'Draft', revision: 2, instructions: 'x', pattern: [{ no: 1, title: 'Short', count: 2, marks: 5 }], questions: ['1.1', '1.2'].map(no => ({ no, section: 1, marks: 5, text: '', options: [], images: [] })) };
test('submit paper: symbols and equations, no request while typing, latest text saved, blank questions block submit', async () => {
  open(<PreExamSubmitPaperPage />, 'submit-paper', p => (p === '/mine' ? { items: [{ ...invite, examname: 'Winter', files: [], papers: [{ type: 'Paper 1', status: 'Draft', closed: '' }] }] } : p.endsWith('/save') ? { revision: 3, status: 'Draft' } : { exam, institution: {}, closed: '', examdate: '', paper }));
  fireEvent.click(await screen.findByRole('button', { name: 'Open KS Paper 1' })); const box = await screen.findByLabelText('Question 1.1'), before = calls.length; expect(box.tagName).toBe('TEXTAREA');
  fireEvent.change(box, { target: { value: 'Define ' } }); box.setSelectionRange(7, 7); fireEvent.click(screen.getByRole('button', { name: 'Symbols for question 1.1' })); fireEvent.click(screen.getByRole('button', { name: 'Insert α' })); expect(box).toHaveValue('Define α');
  fireEvent.click(screen.getByLabelText('Equation for question 1.1')); fireEvent.click(await screen.findByLabelText('Add Fraction')); fireEvent.click(screen.getByRole('button', { name: 'Insert equation' })); expect(box.value).toContain('$\\frac{a}{b}$'); expect(calls).toHaveLength(before);
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull()); await waitFor(() => expect(screen.queryByRole('presentation')).toBeNull(), { timeout: 3000 }).catch(() => fireEvent.keyDown(document.activeElement, { key: 'Escape' }));
  fireEvent.click(screen.getByText('Submit paper', { selector: 'button' })); expect(await screen.findByText(/1 question\(s\) are not complete: 1.2/)).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'Cancel' })); fireEvent.click(screen.getByText('Save draft', { selector: 'button' }));
  await screen.findByText('Draft saved'); expect(sent('/save')[0].questions[0].text).toBe(box.value); expect(sent('/save')[0].revision).toBe(2);
}, 20000);
test('paper selection moves an accepted paper to the Accepted tab', async () => {
  let status = 'Submitted'; open(<PreExamSelectionPage />, 'paper-selection', p => (p.endsWith('/courses') ? { exam, courses: [course] } : p.endsWith('/decide') ? { status: (status = 'Accepted') } : { exam, institution: {}, papers: [{ ...paper, status, invite }], waiting: [] })); await pickExam(); await pickCourse();
  fireEvent.click(await screen.findByRole('button', { name: 'Accept' })); fireEvent.click(await screen.findByText('Accepted · 1')); expect(await screen.findByRole('button', { name: 'Undo accept' })).toBeInTheDocument(); expect(sent('/decide')[0]).toMatchObject({ decision: 'Accept', revision: 2 });
});
test('marks entry: absent disables marks, typing sends nothing, over-maximum blocks saving, template matches upload', async () => {
  open(<PreExamMarksPage page="internal-marks" />, 'internal-marks', p => (p.endsWith('/courses') ? { exam, courses: [course] } : p.endsWith('/save') ? { revision: 1, submitted: true } : { exam, course, students, sheet: { maxmarks: '', entries: {}, submitted: false, revision: 0 } })); await pickExam(); await pickCourse();
  const mark = await screen.findByLabelText('Marks R1'), before = calls.length; expect(mark).toBeDisabled(); fireEvent.change(screen.getByLabelText(/Maximum marks/), { target: { value: '50' } }); fireEvent.click(screen.getByLabelText('R1 Present')); fireEvent.click(screen.getByLabelText('R2 Absent')); expect(screen.getByLabelText('Marks R2')).toBeDisabled();
  fireEvent.change(mark, { target: { value: '60' } }); expect(screen.getByRole('alert', { name: '' })).toBeTruthy(); fireEvent.click(screen.getByRole('button', { name: /Submit marks/ })); expect(screen.getByText('Correct the marks of R1')).toBeInTheDocument(); expect(calls).toHaveLength(before);
  fireEvent.change(mark, { target: { value: '44.5' } }); fireEvent.click(screen.getByRole('button', { name: 'Excel template' })); const rows = saveWorkbook.mock.calls[0][0][0].rows; expect(parseMarksSheet(rows, students, ['Present', 'Absent'], 50)).toEqual({ entries: { s1: { status: 'Present', marks: '44.5' }, s2: { status: 'Absent', marks: '' } }, errors: [] });
  fireEvent.click(screen.getByRole('button', { name: /Submit marks/ })); fireEvent.click(await screen.findByRole('button', { name: 'Submit' })); await screen.findByText(/Marks submitted/); expect(sent('/save')[0]).toEqual({ revision: 0, submit: true, maxmarks: 50, entries: { s1: { status: 'Present', marks: 44.5 }, s2: { status: 'Absent', marks: null } } });
});
test('drawing popup opens with a white canvas and uploads the figure to the question', async () => {
  const c = { fillRect: jest.fn(), getImageData: () => 'before', putImageData: jest.fn(), beginPath() {}, moveTo() {}, lineTo() {}, stroke: jest.fn() }, proto = window.HTMLCanvasElement.prototype, old = [proto.getContext, proto.toDataURL, proto.setPointerCapture];
  proto.getContext = () => c; proto.toDataURL = () => 'data:image/png;base64,AA'; proto.setPointerCapture = () => {};
  try {
    open(<PreExamSubmitPaperPage />, 'submit-paper', p => (p === '/mine' ? { items: [{ ...invite, examname: 'Winter', files: [], papers: [{ type: 'Paper 1', status: 'Draft', closed: '' }] }] } : p.endsWith('/image') ? { id: 'img1' } : { exam, institution: {}, closed: '', examdate: '', paper }));
    fireEvent.click(await screen.findByRole('button', { name: 'Open KS Paper 1' })); fireEvent.click(await screen.findByLabelText('Drawing for question 1.1'));
    const canvas = await screen.findByTestId('drawing'); expect([canvas.width, canvas.height]).toEqual([900, 460]); expect(c.fillRect).toHaveBeenCalled(); expect(screen.getByRole('button', { name: 'Add drawing' })).toBeDisabled();
    fireEvent.pointerDown(canvas); fireEvent.pointerMove(canvas); fireEvent.pointerUp(canvas); expect(c.stroke).toHaveBeenCalled(); fireEvent.click(screen.getByRole('button', { name: 'Add drawing' }));
    expect(await screen.findByAltText('Question 1.1 figure 1')).toHaveAttribute('src', 'data:image/png;base64,AA'); expect(sent('/image')).toHaveLength(1);
  } finally { [proto.getContext, proto.toDataURL, proto.setPointerCapture] = old; }
});
