import React from 'react';
import {render,screen,fireEvent,waitFor,within} from '@testing-library/react';
import {MemoryRouter,Routes,Route,useLocation} from 'react-router-dom';
import Page from './ExamCoordinatorDashboard';
import {CoordinatorEntryEditor} from './ExamCoordinatorEntry';
import ep1 from '../api/ep1';
import * as XLSX from 'xlsx';
let mockShell=0,mockGrid=0;
jest.mock('../api/ep1',()=>jest.fn());
jest.mock('./MenuPageShell',()=>({children})=>{mockShell++;return <div>{children}</div>;});
jest.mock('@mui/x-data-grid',()=>({DataGrid:({rows,columns,onRowSelectionModelChange})=>{mockGrid++;return <div>{onRowSelectionModelChange&&<button onClick={()=>onRowSelectionModelChange([rows[0]._id])}>Select first mark</button>}{rows.map(row=><div key={row._id}><span>{row.student||row.course}</span>{columns.filter(c=>c.renderCell).map(c=><span key={c.field}>{c.renderCell({row})}</span>)}</div>)}</div>;}}));
jest.mock('xlsx',()=>({writeFile:jest.fn(),utils:{book_new:jest.fn(()=>({})),json_to_sheet:jest.fn(x=>x),book_append_sheet:jest.fn()}}));
const assignment={_id:'A',academicyear:'2026',regulation:'R',program:'B Pharm',programcode:'BP'};
const summary={students:2,rollentries:3,forms:2,submitted:1,drafts:1,distinctcourses:2,courses:2,timetable:1,unscheduled:1,fees:1,missingfees:1,fines:1,currentfines:0,marks:2,markstudents:2,markcourses:1,components:4,payments:{Paid:1,Waived:0,'Partially Paid':0,Unpaid:1,Unlinked:1}};
const rows=[{_id:'M1',student:'Alice',regno:'S1',status:'Pass',semester:'1',coursecode:'C',overallpercentage:75},{_id:'M2',student:'Bob',regno:'S2',status:'Fail',semester:'1',coursecode:'C',overallpercentage:20}];
beforeEach(()=>{jest.clearAllMocks();ep1.mockImplementation(async config=>{
 if(config.url.endsWith('/exam-coordinator-dashboard'))return {data:{data:[{...assignment,exams:1}]}};
 if(config.url.includes('/program?'))return {data:{assignment,exams:[{examcode:'E',exam:'Exam 2026',summary}]}};
 if(config.url.includes('/marks?'))return {data:{assignment,exam:{examcode:'E',exam:'Exam 2026'},rows,templates:[{_id:'T',templatedescription:'Standard'}]}};
 if(config.url.includes('/details?'))return {data:{assignment,exam:{examcode:'E'},rows:[{_id:'R1',student:'Roll student',regno:'S1',paymentstatus:'Paid'}]}};
 if(config.url.includes('/entry-options?'))return {data:{assignment,exam:{examcode:'E'},definition:{fields:{amount:'number',startdate:'date',enddate:'date',finetype:['flat','per day'],coursetype:['flat','per course']}},courses:[]}};
 if(config.url.endsWith('/entry'))return {data:{message:'Entry saved'}};
 if(config.url.endsWith('/process'))return {data:{updated:config.data.ids?.length||config.data.groups?.length||0,errors:[],skipped:[]}};
 if(config.url.endsWith('/interim'))return {data:{rows:[{_id:'G',key:'G',fingerprint:'F',student:'Alice',ready:true,issues:[]}],ready:1}};
 if(config.url.includes('/logs?'))return {data:{rows:[]}};
 return {data:{}};
 });});
function Location(){return <output data-testid="location">{useLocation().pathname}</output>;}
function mount(path){render(<MemoryRouter initialEntries={[path]}><Location/><Routes><Route path="/exam-coordinator-dashboard" element={<Page/>}/><Route path="/exam-coordinator-dashboard/:assignmentid" element={<Page/>}/><Route path="/exam-coordinator-dashboard/:assignmentid/:examcode" element={<Page/>}/><Route path="/exam-coordinator-dashboard/:assignmentid/:examcode/marks" element={<Page marks/>}/></Routes></MemoryRouter>);}
test('program and exam drilldowns stay on the dashboard; only section cards open popups',async()=>{
 mount('/exam-coordinator-dashboard?embedded=1');fireEvent.click(await screen.findByRole('button',{name:/B Pharm.*1.*Exams/}));await screen.findByText('Exam 2026');expect(screen.getByTestId('location').textContent).toBe('/exam-coordinator-dashboard/A');expect(screen.queryByRole('dialog')).not.toBeInTheDocument();expect(screen.queryByRole('button',{name:/Examroll 2/})).not.toBeInTheDocument();
 fireEvent.click(screen.getByRole('button',{name:/Exam 2026.*Open exam/}));await screen.findByRole('button',{name:/Barcode 3/});expect(screen.getByTestId('location').textContent).toBe('/exam-coordinator-dashboard/A/E');expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
 fireEvent.click(screen.getByRole('button',{name:/Examroll 2/}));const dialog=await screen.findByRole('dialog');expect(await within(dialog).findByText('Roll student')).toBeInTheDocument();expect(ep1).toHaveBeenCalledWith(expect.objectContaining({url:expect.stringContaining('assignmentid=A&examcode=E&kind=roll')}));
 fireEvent.click(within(dialog).getByRole('button',{name:'Close exam dialog'}));await waitFor(()=>expect(screen.queryByText('Roll student')).not.toBeInTheDocument());
 fireEvent.click(screen.getByRole('button',{name:/Marks entry 2/}));expect(await screen.findByText('Alice')).toBeInTheDocument();expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
 expect(screen.getByTestId('location').textContent).toBe('/exam-coordinator-dashboard/A/E');
});
test('New entry has no selected-context dropdowns, typing is local and save uses the latest amount',async()=>{
 const onSaved=jest.fn(),scope={assignmentid:'A',examcode:'E'};render(<CoordinatorEntryEditor scope={scope} kind="fines" onSaved={onSaved}/>);
 const amount=await screen.findByLabelText('amount');const requests=ep1.mock.calls.length,shell=mockShell,grid=mockGrid;
 for(const name of ['Academic year','Exam','Regulation','Program','Program code'])expect(screen.queryByRole('combobox',{name})).not.toBeInTheDocument();
 fireEvent.change(amount,{target:{value:'125'}});expect(ep1).toHaveBeenCalledTimes(requests);expect(mockShell).toBe(shell);expect(mockGrid).toBe(grid);
 fireEvent.change(screen.getByLabelText('Start date'),{target:{value:'2026-01-01'}});fireEvent.change(screen.getByLabelText('End date'),{target:{value:'2026-01-31'}});fireEvent.click(screen.getByRole('button',{name:'Save',exact:true}));
 await waitFor(()=>expect(ep1).toHaveBeenCalledWith(expect.objectContaining({url:expect.stringMatching(/\/entry$/),data:expect.objectContaining({assignmentid:'A',examcode:'E',kind:'fines',draft:expect.objectContaining({amount:'125'})})})));expect(onSaved).toHaveBeenCalledTimes(1);
});
test('section New opens a fixed-context editor and refreshes after save',async()=>{
 mount('/exam-coordinator-dashboard/A/E');fireEvent.click(await screen.findByRole('button',{name:/Exam fines 1/}));fireEvent.click(await screen.findByRole('button',{name:'New',exact:true}));expect(await screen.findByLabelText('amount')).toBeInTheDocument();expect(screen.queryByRole('combobox',{name:'Academic year'})).not.toBeInTheDocument();fireEvent.change(screen.getByLabelText('amount'),{target:{value:'50'}});fireEvent.click(screen.getByRole('button',{name:'Save',exact:true}));await waitFor(()=>expect(ep1.mock.calls.filter(([c])=>c.url.includes('/details?')).length).toBe(2));
});
test('Pass/Fail filter drives selected processing and export without academic dropdowns',async()=>{
 mount('/exam-coordinator-dashboard/A/E/marks');await screen.findByText('Bob');fireEvent.click(screen.getByRole('button',{name:'Fail',exact:true}));expect(screen.queryByText('Alice')).not.toBeInTheDocument();
 fireEvent.click(screen.getByRole('button',{name:'Percentage calculation'}));const dialog=await screen.findByRole('dialog');fireEvent.click(within(dialog).getByRole('button',{name:'Confirm processing'}));
 await waitFor(()=>expect(ep1).toHaveBeenCalledWith(expect.objectContaining({url:expect.stringMatching(/\/process$/),data:expect.objectContaining({assignmentid:'A',examcode:'E',action:'percentage',result:'Fail',ids:['M2']})})));
 await waitFor(()=>expect(screen.queryByRole('dialog')).not.toBeInTheDocument());fireEvent.click(screen.getByRole('button',{name:'Export marks'}));expect(XLSX.utils.json_to_sheet).toHaveBeenCalledWith(expect.arrayContaining([expect.objectContaining({'Enrollment no':'S2'})]));expect(XLSX.utils.json_to_sheet.mock.calls.at(-1)[0]).toHaveLength(1);
});
test('grading template search stays local and confirmed action uses the current template and context',async()=>{
 mount('/exam-coordinator-dashboard/A/E/marks');await screen.findByText('Alice');fireEvent.click(screen.getByRole('button',{name:'Process grading template'}));const dialog=await screen.findByRole('dialog'),shell=mockShell,grid=mockGrid,requests=ep1.mock.calls.length;
 fireEvent.change(within(dialog).getByRole('combobox',{name:'Grading template'}),{target:{value:'Stand'}});expect(mockShell).toBe(shell);expect(mockGrid).toBe(grid);expect(ep1).toHaveBeenCalledTimes(requests);
 fireEvent.click(await screen.findByRole('option',{name:'Standard'}));fireEvent.click(within(dialog).getByRole('button',{name:'Confirm processing'}));
 await waitFor(()=>expect(ep1).toHaveBeenCalledWith(expect.objectContaining({data:expect.objectContaining({action:'grade',templateid:'T',ids:['M1','M2'],assignmentid:'A',examcode:'E'})})));
});
test('interim transfer sends source fingerprints to regular-marks processing',async()=>{
 mount('/exam-coordinator-dashboard/A/E/marks');await screen.findByText('Alice');fireEvent.click(screen.getByRole('button',{name:'Interim processing'}));
 const preview=await screen.findByRole('dialog');expect(await within(preview).findByText('1 ready')).toBeInTheDocument();fireEvent.click(within(preview).getByRole('button',{name:'Transfer approved totals'}));
 const dialogs=await screen.findAllByRole('dialog');const confirm=dialogs.find(d=>within(d).queryByRole('button',{name:'Confirm transfer'}));fireEvent.click(within(confirm).getByRole('button',{name:'Confirm transfer'}));
 await waitFor(()=>expect(ep1).toHaveBeenCalledWith(expect.objectContaining({data:expect.objectContaining({action:'transfer',assignmentid:'A',examcode:'E',groups:[{key:'G',fingerprint:'F'}]})})));
});
