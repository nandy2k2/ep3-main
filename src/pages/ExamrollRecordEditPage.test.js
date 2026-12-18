import React from 'react';
import {render,screen,fireEvent} from '@testing-library/react';
import {ExamrollRecordEditor,changedExamrollFields} from './ExamrollRecordEditPage';
jest.mock('./MenuPageShell',()=>({children})=>children);
jest.mock('../api/ep1',()=>({get:jest.fn(),post:jest.fn()}));
const fields=[{key:'regulation',label:'Regulation',source:'regulation'},{key:'course',label:'Course',source:'course'},{key:'coursecode',label:'Course code'},{key:'fees',label:'Fees',options:['Yes','No']},{key:'examdate',label:'Exam date',inputType:'date'}];
const row={regulation:'R1',course:'Old course',coursecode:'C1',fees:'Yes',examdate:'2026-12-11T00:00:00Z',paymentstatus:'Paid'};
test('independent dropdown edits retain other fields, legacy dates and save only the latest changes',()=>{
 const save=jest.fn(),source=jest.fn();
 const view=render(<ExamrollRecordEditor row={row} fields={fields} options={{}} onSave={save} onSource={source}/>);
 fireEvent.change(screen.getByLabelText('Regulation'),{target:{value:'R2'}});
 expect(screen.getByLabelText('Course').value).toBe('Old course');
 expect(screen.getByLabelText('Course code').value).toBe('C1');
 expect(screen.getByLabelText('Exam date').value).toBe(row.examdate);
 view.rerender(<ExamrollRecordEditor row={row} fields={fields} options={{course:['New master course']}} onSave={save} onSource={source}/>);
 expect(screen.getByRole('combobox',{name:'Regulation'}).value).toBe('R2');
 fireEvent.click(screen.getByText('Save changes'));
 expect(save).toHaveBeenCalledWith({changes:{regulation:'R2'},expected:{regulation:'R1'}});
 fireEvent.click(screen.getByText('Reset changes'));
 expect(screen.getByRole('combobox',{name:'Regulation'}).value).toBe('R1');
});
test('patch ignores system fields and unchanged numeric representations',()=>{
 expect(changedExamrollFields({fees:'Yes',noofbacklogs:0},{fees:'No',noofbacklogs:'0',paymentstatus:'Unpaid'},[{key:'fees'},{key:'noofbacklogs'}])).toEqual({changes:{fees:'No'},expected:{fees:'Yes'}});
});
