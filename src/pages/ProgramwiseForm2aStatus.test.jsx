import React from 'react';
import {render,screen,fireEvent} from '@testing-library/react';
import Status,{programwiseForm2aState} from './ProgramwiseForm2aStatus';
test('before submission Pay is disabled; submitted unpaid permits payment only',()=>{
  const onPay=jest.fn();const {rerender}=render(<Status context={{}} onPay={onPay}/>);
  expect(screen.getByRole('button',{name:'Pay fees'})).toBeDisabled();
  rerender(<Status context={{singleSubmission:{totalfee:1000}}} onPay={onPay}/>);
  expect(screen.getByText(/Submit is disabled/)).toBeTruthy();expect(screen.getByRole('button',{name:'Pay fees'})).not.toBeDisabled();
  fireEvent.click(screen.getByRole('button',{name:'Pay fees'}));expect(onPay).toHaveBeenCalledTimes(1);
});
test('submitted and paid disables repeat payment and notifies the student',()=>{
  const onPay=jest.fn();render(<Status context={{singleSubmission:{totalfee:1000},paidSubmissionLocked:true}} onPay={onPay}/>);
  expect(screen.getByText(/Submit and Pay fees are disabled/)).toBeTruthy();fireEvent.click(screen.getByRole('button',{name:'Pay fees'}));expect(onPay).not.toHaveBeenCalled();
});
test('free forms have no payment; duplicate submission response still locks Submit',()=>{
  expect(programwiseForm2aState({singleSubmission:{totalfee:0}})).toMatchObject({submitted:true,payDisabled:true});
  expect(programwiseForm2aState({singleSubmissionLocked:true})).toMatchObject({submitted:true,payDisabled:false});
});
