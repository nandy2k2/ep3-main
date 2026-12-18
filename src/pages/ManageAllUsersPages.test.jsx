import React from 'react';
import {render,screen,fireEvent,waitFor} from '@testing-library/react';
import Page,{MenuSelection} from './ManageAllUsersPages';
import ep1 from '../api/ep1';
import MenuPageShell from './MenuPageShell';
import {DataGrid} from '@mui/x-data-grid';
jest.mock('../api/ep1',()=>({__esModule:true,default:jest.fn()}));
jest.mock('./global1',()=>({token:'test'}));
jest.mock('./MenuPageShell',()=>({__esModule:true,default:jest.fn()}));
jest.mock('./MenuAccessControlPage',()=>({getActiveMenuPages:()=>[]}));
jest.mock('@mui/x-data-grid',()=>({DataGrid:jest.fn(),GridToolbar:()=>null}));
jest.mock('@mui/material',()=>{
 const actual=jest.requireActual('@mui/material');
 return {...actual,Autocomplete:({options,value,onChange,multiple,renderInput,getOptionLabel})=>{
  const label=renderInput({}).props.label;
  return <select aria-label={label} value="" onChange={e=>{const item=options[Number(e.target.value)];onChange(null,multiple?[...(value||[]),item]:item);}}><option value="">Choose</option>{options.map((option,index)=><option key={index} value={index}>{getOptionLabel?getOptionLabel(option):option}</option>)}</select>;
 }};
});
const gridView=({rows,columns})=><div>{rows.map(row=><div key={row._id}>{columns.map(column=><div key={column.field}>{column.renderCell?column.renderCell({row}):row[column.field]}</div>)}</div>)}</div>;
beforeEach(()=>{
 MenuPageShell.mockImplementation(({children})=><div>{children}</div>);DataGrid.mockImplementation(gridView);
 ep1.mockImplementation(async config=>({data:config.url.endsWith('/role-options')?['Faculty']:config.url.includes('/users?')?[{_id:'u1',name:'User',email:'u@example.com',password:'old',status:1}]:config.url.endsWith('/users/update')?{_id:'u1',name:'User',email:'u@example.com',password:config.data.value,status:1}:[]}));
});
test('password is read only until Edit; typing stays local and saves latest value',async()=>{
 render(<Page/>);await screen.findByRole('option',{name:'Faculty'});fireEvent.change(screen.getByLabelText('Role'),{target:{value:'1'}});
 const input=await screen.findByLabelText('Password');expect(input).toHaveAttribute('readonly');expect(screen.queryByRole('button',{name:'Save password'})).not.toBeInTheDocument();
 fireEvent.click(screen.getAllByLabelText('Edit')[0]);expect(input).not.toHaveAttribute('readonly');
 const renders=DataGrid.mock.calls.length,shells=MenuPageShell.mock.calls.length,requests=ep1.mock.calls.length;
 fireEvent.change(input,{target:{value:'latest password'}});
 expect(DataGrid.mock.calls.length).toBe(renders);expect(MenuPageShell.mock.calls.length).toBe(shells);expect(ep1.mock.calls.length).toBe(requests);
 fireEvent.click(screen.getByRole('button',{name:'Save password'}));
 await waitFor(()=>expect(ep1).toHaveBeenCalledWith(expect.objectContaining({url:'/api/v2/manage-all-users/users/update',data:{id:'u1',role:'Faculty',field:'password',value:'latest password'}})));
 await waitFor(()=>expect(screen.getByLabelText('Password')).toHaveAttribute('readonly'));
 fireEvent.click(screen.getAllByLabelText('Edit')[0]);fireEvent.change(screen.getByLabelText('Password'),{target:{value:'discard'}});fireEvent.click(screen.getAllByLabelText('Edit')[0]);expect(screen.getByLabelText('Password')).toHaveValue('latest password');
});
test('groups auto-select their pages and select all/deselect all controls work',()=>{
 const catalog=[{group:'First',pages:[{group:'First',title:'One',path:'/one'},{group:'First',title:'Two',path:'/two'}]},{group:'Second',pages:[{group:'Second',title:'Three',path:'/three'}]}],save=jest.fn();
 render(<MenuSelection catalog={catalog} busy={false} onSave={save}/>);
 fireEvent.change(screen.getByLabelText('Menu groups'),{target:{value:'0'}});fireEvent.click(screen.getByRole('button',{name:'Save access'}));expect(save).toHaveBeenLastCalledWith(catalog[0].pages);
 fireEvent.click(screen.getByRole('button',{name:'Deselect all pages'}));expect(screen.getByRole('button',{name:'Save access'})).toBeDisabled();
 fireEvent.click(screen.getByRole('button',{name:'Select all groups'}));fireEvent.click(screen.getByRole('button',{name:'Save access'}));expect(save).toHaveBeenLastCalledWith(catalog.flatMap(row=>row.pages));
 fireEvent.click(screen.getByRole('button',{name:'Deselect all groups'}));expect(screen.getByRole('button',{name:'Save access'})).toBeDisabled();
});
