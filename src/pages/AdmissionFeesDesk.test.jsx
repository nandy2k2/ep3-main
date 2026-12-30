import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import ep1 from '../api/ep1';
import templates from './onboardingTemplates.json';
import Desk, { AdmissionFeeBoxes, feeErrors } from './AdmissionFeesDesk';
jest.mock('../api/ep1', () => ({ get: jest.fn(), post: jest.fn() }));
jest.mock('./global1', () => ({ colid: 30, token: 't', name: 'Fee Admin' }));
let renders = 0; jest.mock('./FeesReportParts', () => { const real = jest.requireActual('./FeesReportParts'); return { ...real, Kpis: p => { mockCount(); return <real.Kpis {...p} />; } }; }); const mockCount = () => { renders += 1; };
const programs = [['BBA', 'Business'], ['BCA', 'Computer'], ['BSC', 'Science']].map(([programcode, program]) => ({ academicyear: '2026-27', program, programcode }));
const rows = [{ _id: 'f1', ...programs[0], amount: 500, active: 'Yes', paidcount: 3, paidamount: 1500 }];
beforeEach(() => { jest.clearAllMocks(); ep1.get.mockImplementation(async url => ({ data: url.endsWith('/summary') ? { application: { programs: 1, missing: 2, min: 500, max: 500 }, provisional: { programs: 0, missing: 3 } } : url.endsWith('/payments') ? { rows: [{ _id: 'p1', student: 'Asha', program: 'Business', programcode: 'BBA', academicyear: '2026-27', amount: 500, status: 'Review', gateway: 'ICICI', ref: 'R1', problem: 'Paid twice', createdAt: '2026-12-01' }] } : { rows, programs } })); ep1.post.mockResolvedValue({ data: { saved: 2 } }); });
const show = view => render(<MemoryRouter><Desk view={view} year="2026-27" onChanged={jest.fn()} onToast={jest.fn()} /></MemoryRouter>);
test('two cards with details open the two fees', async () => {
  const go = jest.fn(); render(<AdmissionFeeBoxes year="2026-27" go={go} />); expect(await screen.findByText('₹500')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Provisional admission fee' })); expect(go).toHaveBeenCalledWith({ view: 'provisional-fee' });
});
test('adds one amount for many programs; typing does not redraw the page', async () => {
  show('application-fee'); expect((await screen.findAllByText('3')).length).toBe(2); fireEvent.click(screen.getByRole('button', { name: 'Add fee' })); const d = within(await screen.findByRole('dialog'));
  fireEvent.click(d.getByRole('button', { name: 'Save' })); expect(d.getByText('Choose at least one program')).toBeInTheDocument();
  fireEvent.click(d.getByRole('button', { name: 'Select all 2 without a fee' })); const before = renders; fireEvent.change(d.getByLabelText(/Amount/), { target: { value: '750' } }); expect(renders).toBe(before);
  fireEvent.click(d.getByRole('button', { name: 'Save for 2 programs' })); await waitFor(() => expect(ep1.post).toHaveBeenCalled()); expect(ep1.post.mock.calls[0][0]).toMatch(/admission-fees\/application\/save$/); expect(ep1.post.mock.calls[0][1]).toMatchObject({ academicyear: '2026-27', programcodes: ['BCA', 'BSC'], amount: '750', active: 'Yes' });
});
test('lists programs without a fee, and payments that need checking', async () => {
  show('provisional-fee'); fireEvent.click(await screen.findByRole('tab', { name: 'Without a fee (2)' })); expect(screen.getByRole('button', { name: 'Add fee for Science' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('tab', { name: 'Online payments' })); expect(await screen.findByText('Needs checking (1)')).toBeInTheDocument();
});
test('Excel template and amount rules', async () => {
  for (const k of ['application-fee', 'provisional-fee']) expect(templates[k].required.every(h => templates[k].headers[h])).toBe(true);
  expect(feeErrors({ academicyear: 'y', programs: [1], amount: '0' }).amount).toBeTruthy(); expect(feeErrors({ academicyear: 'y', programs: [1], amount: '1.234' }).amount).toMatch(/2 decimals/); expect(feeErrors({ academicyear: 'y', programs: [1], amount: '500' })).toEqual({});
  show('application-fee'); fireEvent.click(await screen.findByRole('button', { name: 'Upload from Excel' })); expect(await screen.findByRole('button', { name: 'Download template' })).toBeInTheDocument();
});
