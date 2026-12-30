import React, { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { FormYearsBox, formYears, yearError } from './admissionFormYears';
const load = async () => ['2026-27', '2027-28'];
function Host({ onChange }) { const [m, setM] = useState({ academicyears: [], defaultacademicyear: '' }); const [change] = useState(() => p => { onChange(p); setM(v => ({ ...v, ...p })); }); return <FormYearsBox years={m.academicyears} chosen={m.defaultacademicyear} onChange={change} loadYears={load} />; }
test('add years, choose the default and remove one', async () => {
  const seen = jest.fn(); render(<Host onChange={seen} />); expect(screen.getByText(/Applicants see only/)).toHaveTextContent('2027-28');
  const add = v => { fireEvent.change(screen.getByRole('combobox'), { target: { value: v } }); fireEvent.click(screen.getByRole('button', { name: 'Add' })); };
  add('2027'); expect(screen.getByText('Write the year like 2027-28')).toBeInTheDocument(); expect(seen).not.toHaveBeenCalled();
  add('2027-28'); add('2028-29'); add('2027-2028'); expect(screen.getByText('2027-2028 is already added')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: '2027-28 is the default' })).toBeInTheDocument(); expect(await screen.findByText(/no programs for 2028-29/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Make 2028-29 the default' })); expect(seen).toHaveBeenLastCalledWith({ academicyears: ['2027-28', '2028-29'], defaultacademicyear: '2028-29' });
  fireEvent.click(screen.getByRole('button', { name: 'Remove 2028-29' })); expect(seen).toHaveBeenLastCalledWith({ academicyears: ['2027-28'], defaultacademicyear: '2027-28' });
});
test('years offered to applicants', () => {
  expect(formYears(null)).toEqual({ years: ['2027-28'], defaultYear: '2027-28' }); expect(formYears({ academicyears: ['2026-27', '2028-29'], defaultacademicyear: '2028-29' }).defaultYear).toBe('2028-29');
  expect(yearError('2027-29', [])).toBeTruthy(); expect(yearError('2026', [], ['2026'])).toBe('');
});
