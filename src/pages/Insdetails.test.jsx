import React from 'react';
import {render,screen,fireEvent,waitFor} from '@testing-library/react';
import Page from './Insdetails';
import ep1 from '../api/ep1';
import {DataGrid} from '@mui/x-data-grid';
jest.mock('../api/ep1',()=>({get:jest.fn(),post:jest.fn()}));
jest.mock('./global1',()=>({colid:42,name:'Admin'}));
jest.mock('./menucas1',()=>({mainListItems:()=>null}));
jest.mock('./TopMenuSearch',()=>()=>null);
jest.mock('@mui/x-data-grid',()=>({DataGrid:jest.fn(),GridToolbar:()=>null}));
beforeEach(()=>{
 window.history.replaceState({},'', '/insdetails?embedded=1');window.scrollTo=jest.fn();
 ep1.get.mockResolvedValue({data:[{_id:'i1',institutionname:'College',university:'Original University'}]});ep1.post.mockResolvedValue({});
 DataGrid.mockImplementation(({rows,columns})=><div>{rows.map(row=><div key={row.id}>{columns.find(column=>column.field==='edit').renderCell({row})}</div>)}</div>);
});
test('University is shown in the grid, preloaded for edit and saved with latest value',async()=>{
 render(<Page/>);fireEvent.click(await screen.findByRole('button',{name:'Edit'}));expect(screen.getByLabelText('University')).toHaveValue('Original University');
 expect(DataGrid.mock.calls.some(([props])=>props.columns.some(column=>column.field==='university'))).toBe(true);
 fireEvent.change(screen.getByLabelText('University'),{target:{value:'Updated University'}});fireEvent.click(screen.getByRole('button',{name:'Update'}));
 await waitFor(()=>expect(ep1.post).toHaveBeenCalledWith('/api/institutionup/i1',expect.objectContaining({colid:42,university:'Updated University',institutionname:'College'})));
});
test('new institution includes university in the create payload',async()=>{
 render(<Page/>);fireEvent.change(screen.getByLabelText('Institution name'),{target:{value:'New College'}});fireEvent.change(screen.getByLabelText('University'),{target:{value:'New University'}});fireEvent.click(screen.getByRole('button',{name:'Save'}));
 await waitFor(()=>expect(ep1.post).toHaveBeenCalledWith('/api/institution',expect.objectContaining({colid:42,institutionname:'New College',university:'New University'})));
});
