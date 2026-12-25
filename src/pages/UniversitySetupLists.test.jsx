import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ep1 from '../api/ep1';
import UniversityRecordsPage, { VIEW, recordErrors } from './UniversityRecordsPage';
import BosApprovalPage from './BosApprovalPage';
import templates from './onboardingTemplates.json';

let mockShell = 0;
jest.mock('./MenuPageShell', () => ({ __esModule: true, default: ({ children }) => { mockShell++; return <div>{children}</div>; } }));
jest.mock('../api/ep1', () => { const f = jest.fn(); f.get = jest.fn(); f.post = jest.fn(); return { __esModule: true, default: f }; });
jest.mock('./global1', () => ({ __esModule: true, default: { user: 'a@x.in', colid: 1, token: 't' } }));
const F = (f, label, type = 'text', m = {}) => ({ f, label, type, section: 'A', ...m }), show = ui => render(<MemoryRouter>{ui}</MemoryRouter>);
const year = { one: 'program admission', many: 'program admissions', name: 'program', unique: ['academicyear', 'programcode'], at: 'program', same: 'Already set', also: [], order: [['opendate', 'closedate', 'Closing is before opening']], quick: 'status', fields: [F('academicyear', 'Admission year', 'acyear', { required: true, list: 'years' }), F('program', 'Program', 'program', { required: true }), F('programcode', 'Program code', 'text', { readonly: true }), F('status', 'Admission', 'choice', { options: ['Open', 'Closed'], initial: 'Open' }), F('opendate', 'Opens on', 'date'), F('closedate', 'Closes on', 'date'), F('active', 'Active', 'choice', { options: ['Yes', 'No'], initial: 'Yes' })],
  lists: { years: ['2026-27'], programs: [{ program: 'BSc', programcode: 'BSC' }, { program: 'BCom', programcode: 'BCOM' }, { program: 'BA', programcode: 'BA' }] }, rows: [{ _id: 'r1', academicyear: '2026-27', program: 'BSc', programcode: 'BSC', status: 'Open', state: 'Open now', applications: 4, seats: 60, active: 'Yes' }] };
const member = (id, name, x = {}) => ({ _id: id, name, board: 'BoS Physics', role: 'Member', email: `${id}@x.in`, fromdate: '2026-07-01', todate: '', approvalstatus: 'Pending', submittedby: 'z@x.in', active: 'Yes', ...x });
beforeEach(() => { mockShell = 0; ep1.get.mockReset(); ep1.post.mockReset(); ep1.get.mockImplementation(async url => ({ data: /bos$/.test(url) ? { rows: [member('m1', 'Asha Rao'), member('m2', 'Vikram Sen'), member('m3', 'Old One', { approvalstatus: 'Approved' }), member('m4', 'Draft One', { approvalstatus: 'Draft' })] } : year })); ep1.post.mockImplementation(async (url, b) => ({ data: /upload$/.test(url) ? { results: b.rows.map(r => ({ name: r.program, status: 'Saved' })) } : { message: 'Done' } })); });

test('client checks and templates of the new lists', () => {
  const e = (v, others = []) => recordErrors('admissionyear', year.fields, { academicyear: '2026-27', program: 'BSc', programcode: 'BSC', ...v }, others, year);
  expect(e({})).toEqual({}); expect(e({}, year.rows)).toEqual({ program: 'Already set' }); expect(e({ academicyear: '2026-28' }).academicyear).toBeTruthy(); expect(e({ opendate: '2026-05-02', closedate: '2026-05-01' }).closedate).toBe('Closing is before opening');
  for (const kind of Object.keys(VIEW)) expect(templates[`un-${kind}`].samples.length).toBeGreaterThan(1);
});
test('admission year: card, close from the card, and set many programs', async () => {
  show(<UniversityRecordsPage kind="admissionyear" />); await screen.findByText('BSc'); expect(screen.getByText('applications for 60 seats')).toBeInTheDocument();
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Close admission' })); }); expect(ep1.post.mock.calls[0][1]).toEqual({ ids: ['r1'], value: 'Closed' });
  fireEvent.click(screen.getByRole('button', { name: 'Set many programs' })); expect(screen.queryByLabelText('BSc')).toBeNull(); const n = mockShell;
  fireEvent.click(screen.getByRole('button', { name: 'Save' })); expect(screen.getByText('Tick at least one')).toBeInTheDocument();
  fireEvent.click(screen.getByLabelText('Tick all')); fireEvent.change(screen.getByLabelText('Closes on'), { target: { value: '2026-08-31' } }); expect(mockShell).toBe(n);
  fireEvent.click(screen.getByRole('button', { name: 'Save (2)' })); await waitFor(() => expect(ep1.post).toHaveBeenCalledTimes(2)); expect(ep1.post.mock.calls[1][1].rows.map(r => [r.programcode, r.closedate])).toEqual([['BCOM', '2026-08-31'], ['BA', '2026-08-31']]);
});
test('Approve BoS: only waiting members, reject needs a reason', async () => {
  show(<BosApprovalPage />); await screen.findByText('Asha Rao'); expect(screen.queryByText('Old One')).toBeNull(); expect(screen.queryByText('Draft One')).toBeNull();
  fireEvent.click(screen.getByLabelText('Select Asha Rao')); fireEvent.click(screen.getByRole('button', { name: 'Reject selected' })); fireEvent.click(screen.getByRole('button', { name: 'Reject' })); expect(screen.getByText('Enter the reason')).toBeInTheDocument(); expect(ep1.post).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Reason *'), { target: { value: 'No bio data' } }); fireEvent.click(screen.getByRole('button', { name: 'Reject' })); await waitFor(() => expect(ep1.post).toHaveBeenCalled()); expect(ep1.post.mock.calls[0][1]).toEqual({ ids: ['m1'], decision: 'reject', remarks: 'No bio data' });
});
