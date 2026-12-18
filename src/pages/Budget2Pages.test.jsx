import React from 'react';
import {fireEvent,render,screen} from '@testing-library/react';
import * as XLSX from 'xlsx';
import {MasterEditor,RequestEditor,budgetTemplateHeaders,parseBudgetWorkbook} from './Budget2Editors';
import {group,reviewBatches} from './Budget2Reports';
const categories=[{_id:'c',name:'Equipment',parentid:'',active:'Yes'},{_id:'s',name:'Lab',parentid:'c',active:'Yes'}];
jest.mock('../api/ep1',()=>jest.fn());
beforeAll(()=>{Object.defineProperty(window,'crypto',{configurable:true,value:{randomUUID:require('crypto').randomUUID}});});
test('request typing does not rerender populated results and submission consumes the latest line/comment',()=>{
 const save=jest.fn(),results=jest.fn();function Results(){results();return <div>{Array.from({length:100},(_,i)=><span key={i}>Existing budget {i}</span>)}</div>;}
 render(<><Results/><RequestEditor budget={{_id:'b',name:'Budget',academicyear:'2026-27'}} me={{name:'Faculty',institution:'College',department:'Science'}} categories={categories} onSave={save} busy={false}/></>);const before=results.mock.calls.length;
 fireEvent.change(screen.getByLabelText('Submission comments'),{target:{value:'Latest submission reason'}});fireEvent.change(screen.getByLabelText('Amount'),{target:{value:'1250.50'}});expect(results).toHaveBeenCalledTimes(before);
 fireEvent.mouseDown(screen.getByRole('combobox',{name:'Category',exact:true}));fireEvent.click(screen.getByRole('option',{name:'Equipment'}));fireEvent.mouseDown(screen.getByRole('combobox',{name:'Subcategory',exact:true}));fireEvent.click(screen.getByRole('option',{name:'Lab'}));fireEvent.click(screen.getByRole('button',{name:'Submit and lock budget'}));expect(save).toHaveBeenCalledWith(expect.objectContaining({comment:'Latest submission reason',lines:[expect.objectContaining({categoryid:'c',subcategoryid:'s',amount:'1250.50'})]}));
});
test('master edit is preloaded and latest save does not discard the edited fields',()=>{
 const save=jest.fn();render(<MasterEditor view="budget" record={{_id:'b',revision:2,name:'Old',academicyear:'2026-27',startdate:'2026-04-01',enddate:'2027-03-31',active:'Yes'}} options={{years:['2026-27'],categories:[]}} busy={false} onSave={save}/>);fireEvent.change(screen.getByLabelText(/Budget name/),{target:{value:'Revised budget'}});fireEvent.click(screen.getByRole('button',{name:'Save',exact:true}));expect(save).toHaveBeenCalledWith(expect.objectContaining({name:'Revised budget',startdate:'2026-04-01',enddate:'2027-03-31',revision:2}));
});
test('bulk upload template and parser match, and bulk approval batches never split a request',()=>{
 expect(budgetTemplateHeaders).toEqual(['category','subcategory','amount','comment']);const workbook=XLSX.utils.book_new();XLSX.utils.book_append_sheet(workbook,XLSX.utils.aoa_to_sheet([budgetTemplateHeaders,['Equipment','Lab',1250,'Justification']]),'Budget lines');expect(parseBudgetWorkbook(workbook,categories)[0]).toEqual(expect.objectContaining({categoryid:'c',subcategoryid:'s',amount:'1250',comment:'Justification'}));
 const rows=[...Array.from({length:80},()=>({requestid:'a'})),...Array.from({length:60},()=>({requestid:'b'}))];expect(reviewBatches(rows).map(b=>b.length)).toEqual([80,60]);expect(group([{institution:'A',amount:100},{institution:'A',amount:200}],'institution')[0].amount).toBe(300);
});
