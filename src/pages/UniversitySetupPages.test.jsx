import React from 'react';
import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import UniversitySetupPage,{uploadSample,instituteProgramFields,contactFields} from './UniversitySetupPages';
import {getActiveMenuPages} from './MenuAccessControlPage';
import ep1 from '../api/ep1';
import MenuPageShell from './MenuPageShell';
import {DataGrid} from '@mui/x-data-grid';
jest.mock('../api/ep1',()=>({get:jest.fn(),post:jest.fn()}));
jest.mock('./global1',()=>({colid:42,user:'admin@test',token:'session'}));
jest.mock('./ProgramManagementPage',()=>({programAdditionalFields:[{field:'semestertype',label:'Semester type',options:['Annual','Semester','Trimester'],sample:'Semester'}]}));
jest.mock('./MenuPageShell',()=>jest.fn());
jest.mock('@mui/x-data-grid',()=>({DataGrid:jest.fn(),GridToolbar:()=>null}));
beforeEach(()=>{
 jest.clearAllMocks();MenuPageShell.mockImplementation(({children})=><div>{children}</div>);
 DataGrid.mockImplementation(({rows,columns})=>{const cell=columns[0]?.renderCell;return <div>Rows {rows.length}{rows[0]&&cell?.({row:rows[0]})}</div>;});
 ep1.get.mockImplementation(url=>Promise.resolve({data:url.endsWith('/options')?{institutions:['College A'],designations:['Registrar']}:{rows:[{_id:'one',name:'Existing Person',designation:'Registrar',active:'Yes'}]}}));ep1.post.mockResolvedValue({data:{message:'Saved'}});
});
test('University setup groups all moved pages exactly once and registers the new pages',()=>{
 const groups=getActiveMenuPages(),group=groups.find(g=>g.group==='University setup');expect(group).toBeTruthy();
 for(const path of ['/academic-master-institutions','/academic-master-faculties','/academic-designations','/academic-master-departments','/programmanagement','/semester-master','/fee-configuration-new-semesters','/crm2-seat-capacity','/university-institute-program','/university-officer-list','/university-mis-coordinators']){expect(group.pages.some(p=>p.path===path)).toBe(true);expect(groups.filter(g=>g.pages.some(p=>p.path===path))).toHaveLength(1);}
});
test('every bulk importer has a matching downloadable sample schema',()=>{
 for(const kind of ['programs','officers','mis']){const sample=uploadSample(kind,'College A'),fields=kind==='programs'?instituteProgramFields:contactFields;expect(Object.keys(sample)).toEqual(fields.map(f=>f.field));expect(sample.institution).toBe('College A');expect(kind==='programs'?sample.program:sample.name).toBeTruthy();}
 expect(uploadSample('programs').programcode).toBeTruthy();
});
test('typing with populated grid does not rerender menu or grid; latest save, edit and reset work',async()=>{
 render(<UniversitySetupPage kind="officers"/>);await screen.findByText('Rows 1');fireEvent.click(screen.getByTitle('Edit'));
 const menus=MenuPageShell.mock.calls.length,grids=DataGrid.mock.calls.length,requests=ep1.get.mock.calls.length;
 fireEvent.change(screen.getByLabelText(/Name/),{target:{value:'Changed Person'}});fireEvent.change(screen.getByLabelText('Location'),{target:{value:'Campus B'}});
 expect(MenuPageShell).toHaveBeenCalledTimes(menus);expect(DataGrid).toHaveBeenCalledTimes(grids);expect(ep1.get).toHaveBeenCalledTimes(requests);
 fireEvent.click(screen.getByText('Reset'));expect(screen.getByLabelText(/Name/)).toHaveValue('Existing Person');
 fireEvent.change(screen.getByLabelText(/Name/),{target:{value:'Latest Person'}});fireEvent.click(screen.getByRole('button',{name:'Save',exact:true}));
 await waitFor(()=>expect(ep1.post).toHaveBeenCalledWith('/api/v2/university-setup/officers/save',expect.objectContaining({id:'one',name:'Latest Person'}),expect.anything()));
});
test('programs are not fetched before an institute is selected and Add institute opens embedded modal',async()=>{
 render(<UniversitySetupPage kind="programs"/>);await waitFor(()=>expect(ep1.get).toHaveBeenCalledTimes(1));expect(ep1.get.mock.calls[0][0]).toMatch(/options$/);
 fireEvent.mouseDown(screen.getByRole('combobox',{name:'Institute'}));fireEvent.click(screen.getByRole('option',{name:'+ Add institute'}));expect(screen.getByTitle('Source master')).toHaveAttribute('src','/academic-master-institutions?embedded=1');
});
