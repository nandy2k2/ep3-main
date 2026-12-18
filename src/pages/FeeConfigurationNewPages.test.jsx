import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import FeeNewMasterPage, { FeeConfigurationNewWizard, FeeNewGridEditor, FeeNewMasterEditor, selectedFeeSemesters } from './FeeConfigurationNewPages';
import ep1 from '../api/ep1';
import MenuPageShell from './MenuPageShell';
import { DataGrid } from '@mui/x-data-grid';
jest.mock('../api/ep1',()=>({get:jest.fn(),post:jest.fn()}));
jest.mock('./global1',()=>({token:'session'}));
jest.mock('./MenuPageShell',()=>jest.fn(({children})=><div>{children}</div>));
jest.mock('@mui/x-data-grid',()=>({DataGrid:jest.fn(()=> <div>Populated master grid</div>),GridToolbar:()=>null}));
const program={_id:'p1',year:'2026-27',institution:'College A',program:'Science',programcode:'BSC'};
const options={years:['2026-27'],institutions:['College A'],programs:[program],masters:[{_id:'q1',kind:'quotas',name:'General'},{_id:'c1',kind:'categories',name:'Tuition'},{_id:'i1',kind:'items',name:'Teaching'}],semesterOptions:['1','2','3','4']};
const row={id:'p1|q1|c1|i1',institution:'College A',program:'Science',programcode:'BSC',quota:'General',feecategory:'Tuition',feeitem:'Teaching',amount:1000,mode:'All Semesters',semesters:[],availableSemesters:['1','2','3','4'],existing:[{semester:'1',amount:1000}]};
const choose=(label,option)=>{fireEvent.mouseDown(screen.getByRole('combobox',{name:label}));fireEvent.click(screen.getByRole('option',{name:option}));};
beforeEach(()=>{jest.clearAllMocks();MenuPageShell.mockImplementation(({children})=><div>{children}</div>);DataGrid.mockImplementation(()=> <div>Populated master grid</div>);ep1.get.mockImplementation(url=>Promise.resolve({data:url.endsWith('/options')?options:{rows:[{_id:'r1',name:'Tuition',description:'Existing',active:'Yes'}]}}));ep1.post.mockImplementation(url=>Promise.resolve({data:url.endsWith('/preview')?{rows:[row]}:{saved:4}}));});
test('wizard cascades programs, carries codes, loads amounts and saves the latest edit without rendering navigation',async()=>{
 render(<FeeConfigurationNewWizard/>);await waitFor(()=>expect(ep1.get).toHaveBeenCalled());
 choose('Academic year','2026-27');choose('Institution','College A');choose('Programs','Science (BSC)');
 fireEvent.keyDown(screen.getByRole('combobox',{name:'Programs'}),{key:'Escape'});
 expect(screen.getByLabelText('Program codes')).toHaveValue('BSC');expect(screen.getByLabelText('Program codes')).toHaveAttribute('readonly');
 for(const [label,value] of [['Quota','General'],['Fee categories','Tuition'],['Fee items','Teaching']]){choose(label,value);fireEvent.keyDown(screen.getByRole('combobox',{name:label}),{key:'Escape'});}
 fireEvent.click(screen.getByText('Generate fee grid'));await screen.findByDisplayValue(1000);
 const shells=MenuPageShell.mock.calls.length,requests=ep1.get.mock.calls.length;
 fireEvent.change(screen.getByLabelText('Amount BSC General Tuition Teaching'),{target:{value:'1250'}});
 expect(MenuPageShell).toHaveBeenCalledTimes(shells);expect(ep1.get).toHaveBeenCalledTimes(requests);
 fireEvent.click(screen.getByText('Save fee configuration'));
 await waitFor(()=>expect(ep1.post).toHaveBeenCalledWith('/api/v2/fee-configuration-new/save',{academicyear:'2026-27',institution:'College A',programids:['p1'],quotaids:['q1'],categoryids:['c1'],itemids:['i1'],rows:[{id:row.id,amount:'1250',mode:'All Semesters',semesters:[]}]},expect.anything()));
 expect(await screen.findByText(/4 fee configuration entries saved/)).toBeInTheDocument();
});
test('master typing does not rerender the populated grid/menu and save consumes the latest value; reset restores fields',async()=>{
 render(<FeeNewMasterPage kind="categories"/>);await screen.findByText('Populated master grid');await waitFor(()=>expect(screen.getByRole('button',{name:'Add',exact:true})).toBeEnabled());
 fireEvent.click(screen.getByRole('button',{name:'Add',exact:true}));const menus=MenuPageShell.mock.calls.length,grids=DataGrid.mock.calls.length,calls=ep1.get.mock.calls.length;
 fireEvent.change(screen.getByLabelText('Name *'),{target:{value:'New category'}});fireEvent.change(screen.getByLabelText('Description'),{target:{value:'Latest description'}});
 expect(MenuPageShell).toHaveBeenCalledTimes(menus);expect(DataGrid).toHaveBeenCalledTimes(grids);expect(ep1.get).toHaveBeenCalledTimes(calls);
 fireEvent.click(screen.getByText('Reset'));expect(screen.getByLabelText('Name *')).toHaveValue('');
 fireEvent.change(screen.getByLabelText('Name *'),{target:{value:'Latest category'}});fireEvent.click(screen.getByRole('button',{name:'Save',exact:true}));
 await waitFor(()=>expect(ep1.post).toHaveBeenCalledWith('/api/v2/fee-configuration-new/masters/categories/save',expect.objectContaining({name:'Latest category'}),expect.anything()));
});
test('programwise semester editor preloads program and semester; Add source remains first during search',()=>{
 const add=jest.fn(),save=jest.fn();render(<FeeNewMasterEditor kind="semesters" initial={{id:'s1',academicyear:'2026-27',programids:['p1'],semesters:['2']}} options={options} onSave={save} onAdd={add}/>);
 expect(screen.getByLabelText('Program codes')).toHaveValue('BSC');
 fireEvent.change(screen.getByRole('combobox',{name:'Programs'}),{target:{value:'does not exist'}});
 fireEvent.click(screen.getByRole('option',{name:'+ Add new'}));expect(add).toHaveBeenCalledWith('/programmanagement');
 fireEvent.click(screen.getByText('Save'));expect(save).toHaveBeenCalledWith(expect.objectContaining({programids:['p1'],semesters:['2']}));
});
test('grid scope controls default All, validate specific selections, preserve latest amounts and reset',()=>{
 const save=jest.fn();render(<FeeNewGridEditor rows={[row]} onSave={save}/>);
 expect(screen.getByText('Semesters: 1, 2, 3, 4')).toBeInTheDocument();
 choose('Apply to','Specific Semester');fireEvent.click(screen.getByText('Save fee configuration'));expect(save).not.toHaveBeenCalled();
 choose('Specific semesters','2');fireEvent.keyDown(screen.getByRole('combobox',{name:'Specific semesters'}),{key:'Escape'});
 fireEvent.change(screen.getByLabelText('Amount BSC General Tuition Teaching'),{target:{value:'999'}});fireEvent.click(screen.getByText('Save fee configuration'));
 expect(save).toHaveBeenCalledWith([{id:row.id,amount:'999',mode:'Specific Semester',semesters:['2']}]);
 fireEvent.click(screen.getByText('Reset amounts'));expect(screen.getByLabelText('Amount BSC General Tuition Teaching')).toHaveValue(1000);
});
test('first/last semester and edit-mode reset retain actual configured values',()=>{
 expect(selectedFeeSemesters({...row,mode:'Enrollment time'})).toEqual(['1']);expect(selectedFeeSemesters({...row,mode:'Last semester'})).toEqual(['4']);
 const save=jest.fn();render(<FeeNewMasterEditor kind="items" initial={{id:'i1',name:'Teaching',description:'Original',active:'Yes'}} options={options} onSave={save}/>);
 fireEvent.change(screen.getByLabelText('Description'),{target:{value:'Edited'}});fireEvent.click(screen.getByText('Reset'));expect(screen.getByLabelText('Description')).toHaveValue('Original');
});
