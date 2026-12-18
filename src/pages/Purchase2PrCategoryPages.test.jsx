import React from 'react';
import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import ep1 from '../api/ep1';
import global1 from './global1';
import Shell from './MenuPageShell';
import {DataGrid} from '@mui/x-data-grid';
import {CategoryWorkflowEditor,PrCategoryReviewEditor,PrCategoryAssignmentDetails,Purchase2PrCategoryWorkflowPage} from './Purchase2PrCategoryPages';
jest.mock('../api/ep1',()=>({get:jest.fn(),post:jest.fn()}));
jest.mock('./MenuPageShell',()=>jest.fn(({children})=><div>{children}</div>));
jest.mock('@mui/x-data-grid',()=>({GridToolbar:()=>null,DataGrid:jest.fn(({rows,columns})=><div data-testid="grid">{rows.map(row=><div key={row._id}>{row.category}{columns.find(column=>column.field==='edit')?.renderCell({row})}</div>)}</div>)}));
const record={_id:'w1',category:'Stationery',active:'Yes',levels:[{level:1,title:'Manager',approvername:'First Reviewer',approveremail:'first@test.com'}]};
const options={categories:['Stationery'],users:[{name:'First Reviewer',email:'first@test.com'}]};
function MockGrid({rows,columns}) {return <div data-testid="grid">{rows.map(row=><div key={row._id}>{row.category}{columns.find(column=>column.field==='edit')?.renderCell({row})}</div>)}</div>;}
beforeEach(()=>{jest.clearAllMocks();Shell.mockImplementation(({children})=><div>{children}</div>);DataGrid.mockImplementation(MockGrid);global1.role='Faculty';global1.user='first@test.com';global1.token='test';global1.colid=42;});
test('workflow editor saves latest typing immediately and Reset restores defaults',async()=>{
 const save=jest.fn().mockResolvedValue(true);
 render(<CategoryWorkflowEditor record={record} options={options} onSave={save} onAdd={jest.fn()}/>);
 fireEvent.change(screen.getByLabelText('Level title'),{target:{value:'Department approval'}});
 fireEvent.click(screen.getByRole('button',{name:'Save workflow'}));
 await waitFor(()=>expect(save).toHaveBeenCalledWith(expect.objectContaining({levels:[expect.objectContaining({title:'Department approval'})]})));
 await waitFor(()=>expect(screen.getByLabelText('Level title').value).toBe(''));
 fireEvent.change(screen.getByLabelText('Level title'),{target:{value:'Draft'}});fireEvent.click(screen.getByRole('button',{name:'Reset'}));expect(screen.getByLabelText('Level title').value).toBe('');
});
test('typing in workflow editor does not rerender navigation or the populated result grid or request data',async()=>{
 ep1.get.mockImplementation(url=>Promise.resolve({data:url.endsWith('/options')?options:[record]}));
 render(<Purchase2PrCategoryWorkflowPage/>);await screen.findByText('Stationery',{selector:'div'});
 await waitFor(()=>expect(screen.queryByRole('progressbar')).toBeNull());
 const renders=DataGrid.mock.calls.length,nav=Shell.mock.calls.length,requests=ep1.get.mock.calls.length;
 fireEvent.change(screen.getByLabelText('Level title'),{target:{value:'Typed without page render'}});
 expect(DataGrid.mock.calls.length).toBe(renders);expect(Shell.mock.calls.length).toBe(nav);expect(ep1.get.mock.calls.length).toBe(requests);
 fireEvent.click(screen.getByTitle('Edit workflow'));expect(screen.getByLabelText('Level title').value).toBe('Manager');
});
const review={header:{_id:'pr1',prnumber:'PR1',category:'Stationery',categoryapprovalstatus:'Pending',categorylevel:1,categorylevels:record.levels},items:[{_id:'i1',itemname:'Paper',itemcode:'P',quantity:10,requestedquantity:12,unit:'Ream'}]};
test('reviewer saves changed quantities and both item and overall comments',async()=>{
 const onAction=jest.fn().mockResolvedValue();render(<PrCategoryReviewEditor data={review} onAction={onAction}/>);
 fireEvent.change(screen.getByLabelText('Quantity for Paper'),{target:{value:'7'}});
 fireEvent.change(screen.getByLabelText('Comments for Paper'),{target:{value:'Reduce requirement'}});
 fireEvent.change(screen.getByLabelText('Approval comments'),{target:{value:'Approved after review'}});
 fireEvent.click(screen.getByRole('button',{name:'Approve level'}));
 await waitFor(()=>expect(onAction).toHaveBeenCalledWith({action:'approve',level:1,comments:'Approved after review',items:[{id:'i1',quantity:'7',comments:'Reduce requirement'}]}));
});
test('invalid quantities disable approve and unassigned reviewers cannot edit',()=>{
 const {unmount}=render(<PrCategoryReviewEditor data={review} onAction={jest.fn()}/>);
 fireEvent.change(screen.getByLabelText('Quantity for Paper'),{target:{value:'0'}});expect(screen.getByRole('button',{name:'Approve level'}).disabled).toBe(true);expect(screen.getByRole('button',{name:'Reject PR'}).disabled).toBe(true);
 unmount();global1.user='someone@test.com';render(<PrCategoryReviewEditor data={review} onAction={jest.fn()}/>);
 expect(screen.getByLabelText('Quantity for Paper').disabled).toBe(true);expect(screen.queryByRole('button',{name:'Approve level'})).toBeNull();
});
test('PO assignment review details show original/final quantities and all review comments in IST',()=>{
 render(<PrCategoryAssignmentDetails header={{prnumber:'PR1',categoryapprovalhistory:[{level:1,approvername:'Reviewer',date:'2026-12-02T12:00:00Z',action:'approve',comments:'Use stock first',items:[{id:'i1',itemname:'Paper',previousquantity:12,quantity:7,comments:'Adjusted'}]}]}} items={[{_id:'i1',itemname:'Paper',requestedquantity:12,quantity:7,approvalcomments:'Reduce requirement'}]}/>);
 expect(screen.getByText('Use stock first')).toBeTruthy();expect(screen.getByText('Reduce requirement')).toBeTruthy();expect(screen.getByText('02-Dec-2026, 05:30 PM')).toBeTruthy();expect(screen.getByText(/12 → 7/)).toBeTruthy();
});
