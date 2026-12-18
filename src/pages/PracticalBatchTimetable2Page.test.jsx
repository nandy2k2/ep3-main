import React from 'react';
import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import Page from './PracticalBatchTimetable2Page';
import ep1 from '../api/ep1';
import MenuPageShell from './MenuPageShell';
import {DataGrid} from '@mui/x-data-grid';
import {getActiveMenuPages} from './MenuAccessControlPage';
jest.mock('../api/ep1',()=>({__esModule:true,default:jest.fn()}));
jest.mock('./global1',()=>({token:'test',colid:42}));
jest.mock('./MenuPageShell',()=>jest.fn());
jest.mock('@mui/x-data-grid',()=>({DataGrid:jest.fn(),GridToolbar:()=>null}));
const members=[{_id:'m1',student:'Student One',regno:'S1',examrollstatus:'Matched',examrollcount:1},{_id:'m2',student:'Student Two',regno:'S2',examrollstatus:'No matching examroll entry',examrollcount:0}];
beforeEach(()=>{
 jest.clearAllMocks();MenuPageShell.mockImplementation(({children})=><div>{children}</div>);
 DataGrid.mockImplementation(({rows})=><div>{rows.map(r=><div key={r._id}>{r.student}: {r.examrollstatus}</div>)}</div>);
 ep1.mockImplementation(async c=>({data:c.method==='post'?{message:'Updated 1 examroll entries',updated:1,unmatched:[{student:'Student Two',regno:'S2'}]}:c.url.includes('/timetable-2/members?')?{rows:members,total:2}:{years:['2026-27'],exams:[{_id:'e1',examname:'Final',examcode:'E1'}],batches:[{_id:'b1',batch:'Batch A'}],programs:[{_id:'p1',program:'Science',programcode:'SCI'}],courses:[{_id:'c1',course:'Physics Practical',coursecode:'PHY',regulation:'R26',semester:'1'}]}}));
});
async function choose(label,option){fireEvent.mouseDown(screen.getByRole('combobox',{name:label,exact:true}));fireEvent.click(await screen.findByRole('option',{name:option,exact:true}));}
test('new timetable page is registered in Conduct examination',()=>{
 expect(getActiveMenuPages().flatMap(g=>g.pages)).toEqual(expect.arrayContaining([expect.objectContaining({path:'/conduct-exam-practical-batch-timetable-2',title:'Practical batch timetable 2'})]));
});
test('all assigned members including unmatched entries load, default selected; slot typing stays local and saves latest values',async()=>{
 render(<Page/>);await choose('Academic year','2026-27');await choose('Exam','Final (E1)');await choose('Practical batch','Batch A');await choose('Program','Science (SCI)');await choose('Practical course','Physics Practical (PHY) · R26 · Semester 1');
 fireEvent.click(screen.getByRole('button',{name:'Load assigned students'}));await screen.findByText('Student Two: No matching examroll entry');expect(screen.getByText('2 assigned students · 2 selected')).toBeInTheDocument();
 const grids=DataGrid.mock.calls.length,menus=MenuPageShell.mock.calls.length,requests=ep1.mock.calls.length;
 fireEvent.change(screen.getByLabelText(/Exam date/),{target:{value:'2026-12-20'}});fireEvent.change(screen.getByLabelText(/Exam slot/),{target:{value:'2 PM - 4 PM'}});
 expect(DataGrid).toHaveBeenCalledTimes(grids);expect(MenuPageShell).toHaveBeenCalledTimes(menus);expect(ep1).toHaveBeenCalledTimes(requests);
 fireEvent.click(screen.getByRole('button',{name:'Save timetable'}));await waitFor(()=>expect(ep1).toHaveBeenCalledWith(expect.objectContaining({url:'/api/v2/practical-batch/timetable-2',method:'post',data:expect.objectContaining({memberids:['m1','m2'],batchid:'b1',examdate:'2026-12-20',examslot:'2 PM - 4 PM'})})));
 await screen.findByText(/No matching examroll entry for the selected program\/course/);
});
