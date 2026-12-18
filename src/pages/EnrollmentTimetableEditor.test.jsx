import React from 'react';
import {render,screen,fireEvent,waitFor} from '@testing-library/react';
import {NepLmsEnrollmentTimetablePage} from './NepLmsProxyEnrollmentPages';
import Editor,{enrollmentTimetableTemplate,enrollmentTimetableRow} from './EnrollmentTimetableEditor';
import MenuPageShell from './MenuPageShell';
import ep1 from '../api/ep1';
import {DataGrid} from '@mui/x-data-grid';
jest.mock('../api/ep1',()=>({get:jest.fn(),post:jest.fn()}));
jest.mock('./global1',()=>({colid:42,user:'faculty@test',name:'Faculty'}));
jest.mock('./MenuPageShell',()=>jest.fn());
jest.mock('@mui/x-data-grid',()=>({DataGrid:jest.fn(),GridToolbar:()=>null}));
jest.mock('../localization/Localized',()=>({__esModule:true,default:({element})=>element,UiText:({text})=><>{text}</>}));
jest.mock('./AttendanceDiagnosticHelp',()=>()=>null);
const group={groupid:'g1',groupname:'Group A',academicyear:'2026-27',regulation:'R1'},course={_id:'c1',academicyear:'2026-27',regulation:'R1',course:'Mathematics',coursecode:'M1',program:'Science',programcode:'BSC',semester:'1'};
beforeEach(()=>{jest.clearAllMocks();MenuPageShell.mockImplementation(({children})=><div>{children}</div>);DataGrid.mockImplementation(({rows})=><div>{rows.length} rows</div>);ep1.get.mockImplementation(url=>Promise.resolve({data:{data:url.includes('/assigned')?[group]:url.includes('regulationcoursemap')?[course]:Array.from({length:30},(_,i)=>({_id:String(i),classdate:'2026-12-10',classtime:'10:00',course:'Mathematics'}))}}));ep1.post.mockResolvedValue({data:{success:true}});});
test('course options use master academic year/regulation, code auto-selects and typing never rerenders populated grid/menu',async()=>{
 render(<NepLmsEnrollmentTimetablePage/>);expect(ep1.get.mock.calls.some(([url])=>url==='/api/v2/neplms/timetable')).toBe(false);
 fireEvent.mouseDown(screen.getByRole('combobox',{name:'Assigned group'}));fireEvent.click(await screen.findByRole('option',{name:'Group A'}));await screen.findByText('30 rows');
 fireEvent.mouseDown(screen.getByRole('combobox',{name:'Course',exact:true}));fireEvent.click(await screen.findByRole('option',{name:/Mathematics \(M1\)/}));expect(screen.getByLabelText('Course code')).toHaveValue('M1');
 const menus=MenuPageShell.mock.calls.length,grids=DataGrid.mock.calls.length,requests=ep1.get.mock.calls.length;fireEvent.change(screen.getByLabelText('Start time'),{target:{value:'11:00'}});fireEvent.change(screen.getByLabelText('End time'),{target:{value:'12:00'}});expect(MenuPageShell).toHaveBeenCalledTimes(menus);expect(DataGrid).toHaveBeenCalledTimes(grids);expect(ep1.get).toHaveBeenCalledTimes(requests);
 fireEvent.click(screen.getByRole('button',{name:'Schedule class'}));await waitFor(()=>expect(ep1.post).toHaveBeenCalledWith('/api/v2/neplms/timetable',expect.objectContaining({course:'Mathematics',coursecode:'M1',coursemapid:'c1',programcode:'BSC',semester:'1',enrollmentgroupid:'g1',classtime:'11:00-12:00'})));
 expect(ep1.get).toHaveBeenCalledWith('/api/v2/regulationcoursemap',expect.objectContaining({params:expect.objectContaining({colid:42,academicyear:'2026-27',regulation:'R1'})}));
});
test('course Add stays visible while searching and opens its master in an embedded popup',async()=>{
 render(<Editor group={group} onSaved={jest.fn()} onNotice={jest.fn()}/>);fireEvent.mouseDown(screen.getByRole('combobox',{name:'Course',exact:true}));fireEvent.change(screen.getByRole('combobox',{name:'Course',exact:true}),{target:{value:'Unknown'}});fireEvent.click(await screen.findByRole('option',{name:'+ Add course'}));expect(screen.getByTitle('Course master')).toHaveAttribute('src','/regulationcoursemap?embedded=1');
});
test('bulk template and importer preserve course context and allow per-row course code overrides',()=>{
 const template=enrollmentTimetableTemplate(course),row=enrollmentTimetableRow(template,group,course);expect(row.coursecode).toBe('M1');expect(row.course).toBe('Mathematics');expect(row.enrollmentgroupid).toBe('g1');expect(row.coursemapid).toBe('c1');expect(row.classdate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
 const override=enrollmentTimetableRow({course:'Other',coursecode:'M2'},group,course);expect(override.coursecode).toBe('M2');expect(override.coursemapid).toBeUndefined();
});
