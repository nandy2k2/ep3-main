import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import ep1 from '../api/ep1';
import { FormProgramsBox } from './admissionFormPrograms';
import { FormBuilder } from './Crm2FormSetup';
jest.mock('../api/ep1', () => { const fn = jest.fn(); fn.get = jest.fn(); fn.post = jest.fn(); return fn; });
jest.mock('./global1', () => ({ colid: 30, token: 't', user: 'admin@x' }));
const rows = [{ academicyear: '2027-28', programcode: 'BCA', program: 'BCA program', level: 'UG', problem: '' }, { academicyear: '2027-28', programcode: 'OLD', program: 'Old program', problem: 'No program type in Program master' }];

test('the box shows linked programs per year and warns about empty years and hidden programs', async () => {
  const onChange = jest.fn(), onAssign = jest.fn(), load = jest.fn(async () => rows), years = ['2027-28', '2028-29'], props = { onChange, onAssign, load, years, saved: true };
  const { rerender } = render(<FormProgramsBox {...props} value="All" />); expect(screen.getByRole('radio', { name: 'All programs' })).toBeChecked(); expect(load).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('radio', { name: 'Only linked programs' })); expect(onChange).toHaveBeenCalledWith({ programchoice: 'Linked' });
  rerender(<FormProgramsBox {...props} value="Linked" />); const year = await screen.findByTestId('linked-2027-28'); expect(within(year).getByText('2027-28: 1 linked program')).toBeInTheDocument(); expect(within(year).getByText('BCA program (BCA) · UG')).toBeInTheDocument();
  expect(screen.getByText(/No program is linked for 2028-29/)).toBeInTheDocument(); expect(screen.getByText(/Old program, 2027-28 \(no program type in Program master\)/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Link or remove programs' })); expect(onAssign).toHaveBeenCalled();
  rerender(<FormProgramsBox {...props} value="Linked" saved={false} />); expect(screen.getByText(/Save the form first/)).toBeInTheDocument();
});

test('the builder loads and saves the choice, and typing a title does not load programs again', async () => {
  const linked = () => ep1.get.mock.calls.filter(c => /linked-programs/.test(c[0])).length;
  ep1.get.mockImplementation(async url => (url.endsWith('/linked-programs') ? { data: { rows } } : url.endsWith('/forms/ug') ? { data: { form: { formid: 'ug', title: 'UG', isactive: 'Yes', academicyears: ['2027-28'] }, criteria: {}, mappings: [], documents: [], fields: [{ _id: 'a', fieldname: 'n', label: 'Name', type: 'text', page: 'P', section: 'S', isactive: 'Yes' }] } } : url.endsWith('/programs') ? { data: { years: ['2027-28'], programs: [] } } : { data: {} }));
  ep1.post.mockResolvedValue({ data: { message: 'Saved', formid: 'ug' } }); const onSaved = jest.fn(); render(<FormBuilder formid="ug" onClose={jest.fn()} onSaved={onSaved} />);
  const pick = await screen.findByRole('radio', { name: 'Only linked programs' }); expect(pick).not.toBeChecked(); fireEvent.click(pick); await screen.findByTestId('linked-2027-28'); expect(linked()).toBe(1);
  fireEvent.change(screen.getByLabelText(/Form title/), { target: { value: 'UG 2027' } }); expect(linked()).toBe(1);
  fireEvent.click(screen.getByRole('button', { name: 'Link or remove programs' })); expect(await screen.findByText('Assign UG 2027')).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'Close' })); await waitFor(() => expect(linked()).toBe(2));
  await waitFor(() => expect(screen.queryByText('Assign UG 2027')).toBeNull()); fireEvent.click(screen.getByRole('button', { name: 'Save form' })); await waitFor(() => expect(onSaved).toHaveBeenCalled()); expect(ep1.post.mock.calls.find(c => /forms\/save/.test(c[0]))[1].form.programchoice).toBe('Linked');
});
