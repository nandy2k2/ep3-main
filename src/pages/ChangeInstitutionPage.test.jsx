import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import * as XLSX from 'xlsx';
import Page, { sendRows } from './ChangeInstitutionPage';
import templates from './onboardingTemplates.json';
import ep1 from '../api/ep1';
jest.mock('../api/ep1', () => ({ post: jest.fn(), get: jest.fn() }));
jest.mock('./MenuPageShell', () => ({ children }) => <div>{children}</div>);
const summary = { colid: 30, institution: 'Main Campus', users: 120, transferred: 1, movedin: 1, movedout: 0, history: [{ _id: 'h1', createdAt: '2026-12-01T05:00:00Z', name: 'Old Mover', email: 'old@x.in', role: 'Faculty', oldcolid: 45, newcolid: 30, from: 'City', to: 'Main Campus', direction: 'In', mode: 'Bulk', actor: 'boss@x.in' }] };
const user = { _id: 'u1', name: 'Asha Rao', email: 'asha@x.in', role: 'Faculty', colid: 45, institutionname: 'City' };
let answers;
beforeEach(() => { answers = { '/summary': summary, '/search': { rows: [user], targetcolid: 30 }, '/move': { message: 'Asha Rao is now in this institution' } }; ep1.post.mockReset(); ep1.post.mockImplementation(async path => { const a = answers[path.replace('/api/v2/change-institution', '')]; if (a instanceof Error) throw a; return { data: a }; }); });
const unlock = async () => { render(<Page />); fireEvent.change(screen.getByLabelText('Access password'), { target: { value: 'pw' } }); fireEvent.click(screen.getByRole('button', { name: 'Open' })); await screen.findByText('Old Mover'); };
test('asks for the password first and shows a wrong one beside the box', async () => {
  answers['/summary'] = Object.assign(Error('x'), { response: { status: 403, data: { message: 'Incorrect access password' } } }); render(<Page />); fireEvent.click(screen.getByRole('button', { name: 'Open' })); expect(screen.getAllByText('Enter the access password')).toHaveLength(2); expect(ep1.post).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Access password'), { target: { value: 'no' } }); fireEvent.click(screen.getByRole('button', { name: 'Open' })); expect(await screen.findByText('Incorrect access password')).toBeTruthy(); expect(screen.queryByText('Bulk transfer')).toBeNull();
});
test('one user: finds, shows from and to, and transfers', async () => {
  await unlock(); fireEvent.click(screen.getByRole('button', { name: 'Transfer one user' })); fireEvent.click(screen.getByRole('button', { name: 'Find' })); expect(screen.getByText('Enter a valid username (email)')).toBeTruthy();
  fireEvent.change(screen.getByLabelText('Username (email)'), { target: { value: 'asha@x.in' } }); fireEvent.click(screen.getByRole('button', { name: 'Find' })); await screen.findByText('Asha Rao'); fireEvent.click(screen.getByRole('button', { name: 'Transfer user' }));
  expect(await screen.findByText('Asha Rao is now in this institution')).toBeTruthy(); expect(ep1.post).toHaveBeenCalledWith('/api/v2/change-institution/move', { userid: 'u1', oldcolid: 45, password: 'pw' });
});
test('bulk: template, checked rows, only good rows move', async () => {
  expect(templates.institutiontransfer.samples.length).toBeGreaterThan(1); expect(Object.keys(templates.institutiontransfer.headers)).toEqual(['Username', 'Old colid']);
  answers['/bulk/check'] = { rows: [{ rowNumber: 2, username: 'asha@x.in', name: 'Asha Rao', id: 'u1', oldcolid: 45, institution: 'City', role: 'Faculty' }, { rowNumber: 3, username: 'no@x.in', error: 'No user has this username' }], warnings: [] }; answers['/bulk/transfer'] = { results: [{ rowNumber: 2, username: 'asha@x.in', name: 'Asha Rao', status: 'Saved' }] };
  await unlock(); fireEvent.click(screen.getByRole('button', { name: 'Bulk transfer' })); expect(screen.getByRole('button', { name: 'Download template' })).toBeTruthy();
  const book = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet([{ Username: 'asha@x.in' }, { Username: 'no@x.in' }]), 'Upload'); const bytes = XLSX.write(book, { type: 'array', bookType: 'xlsx' }), file = new File([bytes], 'a.xlsx'); file.arrayBuffer = async () => bytes;
  fireEvent.change(screen.getByLabelText('Excel file'), { target: { files: [file] } }); expect(await screen.findByText('No user has this username')).toBeTruthy(); fireEvent.click(screen.getByRole('button', { name: 'Upload 1 row' }));
  await waitFor(() => expect(ep1.post).toHaveBeenCalledWith('/api/v2/change-institution/bulk/transfer', { rows: [{ rowNumber: 2, id: 'u1', oldcolid: 45, username: 'asha@x.in', name: 'Asha Rao' }], password: 'pw' })); expect(await screen.findByText(/1 saved, 0 not saved, 1 left out/)).toBeTruthy();
});
test('a failed group is reported and the next group still goes', async () => {
  let n = 0; ep1.post.mockImplementation(async (p, b) => { if (!n++) throw Object.assign(Error('x'), { response: { status: 409, data: { message: 'Check again' } } }); return { data: { results: b.rows.map(r => ({ ...r, status: 'Saved' })) } }; });
  const out = await sendRows('pw', Array.from({ length: 201 }, (_, i) => ({ rowNumber: i + 2, id: `${i}` })), () => {}); expect(out.filter(r => r.status === 'Not moved')).toHaveLength(200); expect(out[200].status).toBe('Saved');
});
