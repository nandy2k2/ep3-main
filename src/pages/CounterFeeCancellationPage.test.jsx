import React from 'react';
import {render,screen,fireEvent,within,waitFor} from '@testing-library/react';
import Page from './CounterFeeCancellationPage';
import ep1 from '../api/ep1';
import {DataGrid} from '@mui/x-data-grid';
import Shell from './MenuPageShell';
jest.mock('../api/ep1',()=>({post:jest.fn()}));
jest.mock('./MenuPageShell',()=>jest.fn(({children})=><div>{children}</div>));
jest.mock('@mui/x-data-grid',()=>({GridToolbar:()=>null,DataGrid:jest.fn()}));
const receipt={_id:'a',transactionid:'CF-1',student:'Student',regno:'R1',totalpaid:500,items:[{ledgerid:'b',feeitem:'Tuition',paidamount:500}]};
beforeEach(()=>{
  Shell.mockImplementation(({children})=><div>{children}</div>);
  DataGrid.mockImplementation(({rows,columns})=><div>{rows.map(row=><div key={row._id}>{row.transactionid}{columns[0].renderCell?.({row})}</div>)}</div>);
  ep1.post.mockImplementation(url=>Promise.resolve({data:url.endsWith('/list')?{data:[receipt]}:{message:'Receipt cancelled'}}));
});
test('explicit load, isolated typing, latest cancellation draft and immediate cancelled state',async()=>{
  render(<Page/>);expect(ep1.post).not.toHaveBeenCalled();fireEvent.click(screen.getByRole('button',{name:'Load'}));await screen.findByText('CF-1');
  fireEvent.click(screen.getByRole('button',{name:'Add filter'}));const gridRenders=DataGrid.mock.calls.length,shellRenders=Shell.mock.calls.length,requests=ep1.post.mock.calls.length;
  fireEvent.change(screen.getByLabelText('Contains'),{target:{value:'R1'}});expect(DataGrid.mock.calls.length).toBe(gridRenders);expect(Shell.mock.calls.length).toBe(shellRenders);expect(ep1.post.mock.calls.length).toBe(requests);
  fireEvent.click(screen.getByRole('button',{name:'Cancel',exact:true}));const dialog=within(screen.getByRole('dialog'));
  fireEvent.change(dialog.getByLabelText(/Cancel reason/),{target:{value:'Duplicate receipt'}});fireEvent.change(dialog.getByLabelText('Cancel note'),{target:{value:'Verified today'}});
  fireEvent.click(dialog.getByRole('button',{name:'Confirm cancellation'}));await waitFor(()=>expect(ep1.post).toHaveBeenCalledWith(expect.stringContaining('/cancel'),{id:'a',cancelreason:'Duplicate receipt',cancelnote:'Verified today'},expect.anything()));
  await waitFor(()=>expect(screen.queryByRole('dialog')).toBeNull());expect(screen.getByRole('button',{name:'Cancel',exact:true})).toBeDisabled();
});
test('report uses separate endpoint and contains required fields',async()=>{
  render(<Page report/>);fireEvent.click(screen.getByRole('button',{name:'Load'}));await waitFor(()=>expect(ep1.post).toHaveBeenCalledWith(expect.stringContaining('/report'),expect.anything(),expect.anything()));
  const columns=DataGrid.mock.calls.at(-1)[0].columns;for(const field of ['academicyear','student','regno','paiddate','transactionid','paidamount','institution','program','programcode','semester','feecategory','cancelreason','cancelnote'])expect(columns.some(c=>c.field===field)).toBe(true);
});
