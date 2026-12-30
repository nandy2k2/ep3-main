import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import ep1 from '../api/ep1';
import AssignStructureAdvanced, { assignErrors } from './AssignStructureAdvanced';
import AdvancedMatchPanel from './AdvancedMatchPanel';
import FormEmails, { emailErrors } from './Crm2FormEmails';
import templates from './onboardingTemplates.json';
jest.mock('../api/ep1', () => { const fn = jest.fn(); fn.get = jest.fn(); fn.post = jest.fn(); return fn; });
jest.mock('./global1', () => ({ colid: 7, token: 't', user: 'admin@example.com' }));
const structure = { _id: 's1', name: 'BCA 2025 batch', active: 'Yes', items: 2, total: 60000 };
const options = { structures: [structure], years: ['2026-27'], admissionyears: ['2026-27', '2025-26'], programs: [{ _id: 'p1', year: '2026-27', program: 'Bachelor of Computer Applications', programcode: 'BCA' }], semesters: [], semesterOptions: ['1', '3'], categories: ['General', 'SC'], quotas: ['Management'] };
const event = (id, title, fields) => ({ id, title, when: `Sent for ${id}`, fields: { name: 'Applicant name', ...fields }, on: true, subject: `${title} {{name}}`, body: 'Dear {{name}}', showlogin: true, sent: 0, failed: 0 });
const mail = { form: { formid: 'ug', title: 'UG form' }, saved: false, mailtype: '', configid: '', senders: [{ type: 'smtp', id: 'm1', username: 'admissions@example.com' }], automatic: 'office@example.com', events: [event('welcome', 'Welcome email'), event('submitted', 'Form submitted'), event('application', 'Application fee paid', { amount: 'Amount paid' }), event('provisional', 'Provisional admission fee paid', { amount: 'Amount paid' })] };
beforeEach(() => {
  ep1.get.mockReset().mockImplementation(async url => ({ data: url.endsWith('/emails') ? { data: mail } : url.endsWith('/email-log') ? { rows: [{ _id: 'l1', event: 'welcome', title: 'Welcome email', name: 'Asha', to: 'asha@example.com', status: 'Failed', error: 'Mailbox not found', createdAt: '2026-12-29' }] } : { rows: [], options, institution: {} } }));
  ep1.post.mockReset().mockImplementation(async url => ({ data: url.endsWith('/preview') && url.includes('advanced') ? { counts: { total: 1, add: 1, same: 0, replace: 0, skipped: 0 }, conflicts: [] } : url.endsWith('/assign') ? { counts: { total: 1 } } : { message: 'Email setup saved', data: { to: 'admin@example.com', from: 'office@example.com', subject: 'S', html: '<p>x</p>' } } }));
});
test('every detail is checked, and the admission year cannot be after the academic year', () => {
  const none = { structure: null, admissionyears: [], academicyear: '', programs: [], semesters: [], categories: [], quotas: [] }; expect(Object.keys(assignErrors(none)).sort()).toEqual(['academicyear', 'admissionyear', 'category', 'programcode', 'quota', 'semester', 'structure']);
  expect(assignErrors({ structure, admissionyears: ['2026-27'], academicyear: '2025-26', programs: [1], semesters: ['1'], categories: ['SC'], quotas: ['M'] })).toEqual({ admissionyear: expect.stringMatching(/after/) });
  expect(assignErrors({ ...none, structure: { ...structure, active: 'No' } }).structure).toMatch(/inactive/);
});
test('assigning: choices, server preview, then save', async () => {
  const onToast = jest.fn(); render(<MemoryRouter><AssignStructureAdvanced structureid="s1" year="2026-27" onChanged={() => {}} onToast={onToast} go={() => {}} /></MemoryRouter>);
  await waitFor(() => expect(screen.getAllByRole('button', { name: 'Assign structure' })[0]).toBeEnabled()); fireEvent.click(screen.getAllByRole('button', { name: 'Assign structure' })[0]); const box = within(await screen.findByRole('dialog'));
  const choose = (label, option) => { const input = box.getByLabelText(label); fireEvent.mouseDown(input); fireEvent.change(input, { target: { value: option.slice(0, 6) } }); fireEvent.click(screen.getByRole('option', { name: new RegExp(option.replace(/[()]/g, '.')) })); };
  choose(/^Admission year/, '2025-26'); choose(/^Programs/, 'Bachelor of Computer'); for (const c of ['Semester 3', 'General', 'Management']) fireEvent.click(box.getByRole('button', { name: c }));
  fireEvent.click(await box.findByRole('button', { name: 'Assign 1' })); await waitFor(() => expect(onToast).toHaveBeenCalledWith('BCA 2025 batch assigned to 1 combination'));
  expect(ep1.post.mock.calls.find(c => c[0].endsWith('/assign'))[1]).toMatchObject({ structureid: 's1', admissionyears: ['2025-26'], academicyear: '2026-27', programcodes: ['BCA'], semesters: ['3'], categories: ['General'], quotas: ['Management'] });
});
test('the Excel template has every column with sample rows', () => {
  const t = JSON.stringify(templates['fee-structure-advanced']); for (const h of ['Structure', 'Admission Year', 'Academic Year', 'Program Code', 'Semester', 'Category', 'Quota']) expect(t).toContain(h);
});
test('matching: untick one detail, choose between structures, create the ledger', () => {
  const calls = { onMatch: jest.fn(), onChoose: jest.fn(), onCreate: jest.fn() }, match = { admissionyear: true, quota: true }, fields = [{ key: 'admissionyear', label: 'Admission year', value: '2025', on: true }, { key: 'quota', label: 'Quota', value: '', on: true }], s = (id, name) => ({ structureid: id, name, total: 100, count: 1, assignment: {} });
  const { rerender } = render(<AdvancedMatchPanel plan={{ fields, structures: [s('a', 'One'), s('b', 'Two')], fees: [], structureid: '', problem: '' }} match={match} {...calls} />);
  fireEvent.click(screen.getByRole('button', { name: 'Quota: not set' })); expect(calls.onMatch).toHaveBeenCalledWith({ admissionyear: true, quota: false }); fireEvent.click(screen.getByRole('button', { name: 'Use Two' })); expect(calls.onChoose).toHaveBeenCalledWith('b'); expect(screen.queryByRole('button', { name: 'Create ledger' })).toBeNull();
  rerender(<AdvancedMatchPanel plan={{ fields, structures: [s('a', 'One')], fees: [{ _id: 'f', feeitem: 'Tuition fee', feegroup: 'Tuition', amount: 100 }], structureid: 'a', problem: '' }} match={match} {...calls} />); fireEvent.click(screen.getByRole('button', { name: 'Create ledger' })); expect(calls.onCreate).toHaveBeenCalled();
});
test('email setup: placeholders are checked, wrong fields stop saving, and the sender is sent', async () => {
  expect(emailErrors(mail.events[0], { on: true, subject: '', body: '{{amount}}' })).toEqual({ subject: 'Enter the subject', body: '{{amount}} cannot be used in this email' }); expect(emailErrors(mail.events[2], { on: true, subject: '{{Amount}}', body: 'x' })).toEqual({});
  const onSaved = jest.fn(); render(<FormEmails form={{ formid: 'ug', title: 'UG form' }} onClose={() => {}} onSaved={onSaved} />);
  fireEvent.click(await screen.findByRole('button', { name: 'Edit Form submitted' })); const subject = screen.getByLabelText(/^Subject/); fireEvent.change(subject, { target: { value: '' } }); fireEvent.click(screen.getByRole('button', { name: 'Edit Welcome email' })); fireEvent.click(screen.getByRole('button', { name: 'Save email setup' }));
  expect(await screen.findByText('Correct the fields marked in red.')).toBeInTheDocument(); expect(ep1.post).not.toHaveBeenCalled(); fireEvent.change(screen.getByLabelText(/^Subject/), { target: { value: 'Got it {{name}}' } });
  const sender = screen.getAllByRole('combobox')[0]; fireEvent.mouseDown(sender); fireEvent.click(await screen.findByRole('option', { name: /admissions@example.com/ })); fireEvent.click(screen.getByLabelText('Send Provisional admission fee paid')); fireEvent.click(screen.getByRole('button', { name: 'Save email setup' }));
  await waitFor(() => expect(onSaved).toHaveBeenCalledWith('Email setup saved')); expect(ep1.post.mock.calls[0][1]).toMatchObject({ mailtype: 'smtp', configid: 'm1', submitted: { on: true, subject: 'Got it {{name}}' }, provisional: { on: false } });
});
test('sent emails show the reason and can be sent again', async () => {
  render(<FormEmails form={{ formid: 'ug', title: 'UG form' }} onClose={() => {}} onSaved={() => {}} />); fireEvent.click(await screen.findByRole('tab', { name: 'Sent emails' })); expect(await screen.findByText('Mailbox not found')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Send again' })); await waitFor(() => expect(ep1.post.mock.calls[0][0]).toMatch(/email-log\/l1\/resend$/));
});
