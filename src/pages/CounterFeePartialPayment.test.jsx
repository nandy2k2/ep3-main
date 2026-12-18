import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import Editor, { allocatePartialPayment } from './CounterFeePartialPayment';

test('partial amount pays selected items in order and leaves the remainder outstanding', () => {
  expect(allocatePartialPayment([{ _id: 'a', balance: 1000 }, { _id: 'b', balance: 500 }], 1200)).toEqual({ a: 1000, b: 200 });
  expect(allocatePartialPayment([{ _id: 'a', balance: 1000 }, { _id: 'b', balance: 500 }], 400)).toEqual({ a: 400, b: 0 });
  expect(allocatePartialPayment([{ _id: 'a', balance: 0.1 }, { _id: 'b', balance: 0.2 }], 0.3)).toEqual({ a: 0.1, b: 0.2 });
  for (const amount of [0, -1, 1501, NaN]) expect(() => allocatePartialPayment([{ _id: 'a', balance: 1500 }], amount)).toThrow();
});
test('typing stays local and Apply uses the latest value; confirmed amounts stay synchronized', () => {
  const onApply = jest.fn();
  const { rerender } = render(<Editor balance={1500} amount={1500} onApply={onApply} />);
  fireEvent.change(screen.getByLabelText('Amount to pay now'), { target: { value: '450.50' } });
  expect(onApply).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Apply payment amount' }));
  expect(onApply).toHaveBeenCalledWith(450.5);
  rerender(<Editor balance={1500} amount={300} onApply={onApply} />);
  expect(screen.getByLabelText('Amount to pay now')).toHaveValue(300);
  fireEvent.change(screen.getByLabelText('Amount to pay now'), { target: { value: '1600' } });
  fireEvent.click(screen.getByRole('button', { name: 'Apply payment amount' }));
  expect(onApply).toHaveBeenCalledTimes(1);
  expect(screen.getByText(/within the selected balance/)).toBeTruthy();
});
