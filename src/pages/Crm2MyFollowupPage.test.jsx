import React from 'react';
import {fireEvent,render,screen,waitFor,within} from '@testing-library/react';
import ep1 from '../api/ep1';
import Page,{Crm2AdminFollowupPage,FollowupLeadGrid,followupBreakdown} from './Crm2MyFollowupPage';
import {DataGrid} from '@mui/x-data-grid';
jest.mock('../api/ep1',()=>({get:jest.fn()}));
jest.mock('./MenuPageShell',()=>({children})=><div>{children}</div>);
jest.mock('./Crm2Pages',()=>({Crm2Content:({initialLead})=><div>Lead editor: {initialLead.name}</div>}));
jest.mock('./TelecallerLeads',()=>({TelecallerLeadDetails:()=>null}));
jest.mock('@mui/x-data-grid',()=>({GridToolbar:()=>null,DataGrid:jest.fn()}));
jest.mock('recharts',()=>({ResponsiveContainer:({children})=><div>{children}</div>,BarChart:({children})=><div>{children}</div>,Bar:()=>null,Cell:()=>null,Tooltip:()=>null,CartesianGrid:()=>null,XAxis:()=>null,YAxis:()=>null}));
const lead=(id,name,source,pipeline)=>({_id:id,name,source,pipeline,email:`${name}@example.com`,dueat:'2026-12-02T10:00:00Z',reasons:[]});
const ann=lead('a','Ann','Website','Interested'),bob=lead('b','Bob','Walk-in','New'),cam=lead('c','Cam','Website','New');
const days=[{key:'today',label:'Today',date:'2026-12-02',count:2,rows:[ann,bob]},{key:'tomorrow',label:'Tomorrow',date:'2026-12-03',count:1,rows:[cam]},{key:'dayAfter',label:'Day after tomorrow',date:'2026-12-04',count:0,rows:[]}];
function MockGrid({rows,columns}){return <div data-testid="lead-grid">{rows.map(row=><div key={row._id}>{columns[0].renderCell({row})}</div>)}</div>;}
beforeEach(()=>{jest.clearAllMocks();DataGrid.mockImplementation(MockGrid);ep1.get.mockImplementation(url=>Promise.resolve({data:url.endsWith('/options')?{years:['2026-27']}:url.includes('/lead/')?{data:{...ann,academicyear:'2026-27'}}:{days,ownership:'counsellor'}}));});
test('day cards and three tabs show corresponding due leads',async()=>{
 render(<Page/>);await screen.findByRole('button',{name:'Today: 2 follow-ups'});expect(screen.getByRole('button',{name:'Ann'})).toBeTruthy();expect(screen.getByRole('button',{name:'Bob'})).toBeTruthy();
 fireEvent.click(screen.getByRole('button',{name:'Tomorrow: 1 follow-ups'}));expect(screen.getByRole('button',{name:'Cam'})).toBeTruthy();expect(screen.queryByRole('button',{name:'Ann'})).toBeNull();
 fireEvent.click(screen.getByRole('tab',{name:'Day after tomorrow (0)'}));expect(screen.getByText('0 leads')).toBeTruthy();
});
test('analysis drilldown shows matching day/source leads and opens the existing lead editor',async()=>{
 render(<Page/>);await screen.findByRole('button',{name:'Today: 2 follow-ups'});
 fireEvent.click(screen.getByRole('button',{name:'Source-wise follow-ups: Website, 1 leads'}));
 const popup=screen.getByRole('dialog');expect(within(popup).getByRole('button',{name:'Ann'})).toBeTruthy();expect(within(popup).queryByRole('button',{name:'Bob'})).toBeNull();
 fireEvent.click(within(popup).getByRole('button',{name:'Ann'}));await screen.findByText('Lead editor: Ann');
 const calls=ep1.get.mock.calls.length;fireEvent.click(screen.getByTitle('Close lead'));await waitFor(()=>expect(ep1.get.mock.calls.length).toBeGreaterThan(calls));
});
test('source and pipeline summaries count blank groups and match exact chart conditions',()=>{
 expect(followupBreakdown([ann,bob,cam],'source')).toEqual([{value:'Website',name:'Website',count:2},{value:'Walk-in',name:'Walk-in',count:1}]);expect(followupBreakdown([{}],'pipeline')).toEqual([{value:'',name:'Not specified',count:1}]);
});
test('typing in search does not rerender the result grid or send requests until Search',()=>{
 const open=jest.fn();render(<FollowupLeadGrid rows={[ann,bob]} onOpen={open}/>);const renders=DataGrid.mock.calls.length;
 fireEvent.change(screen.getByLabelText('Search follow-up leads'),{target:{value:'Ann'}});expect(DataGrid.mock.calls.length).toBe(renders);expect(ep1.get).not.toHaveBeenCalled();
 fireEvent.click(screen.getByRole('button',{name:'Search'}));expect(screen.queryByRole('button',{name:'Bob'})).toBeNull();expect(screen.getByRole('button',{name:'Ann'})).toBeTruthy();
});
test('admin copy uses its separate endpoint and shows assignment details for all users',async()=>{
 render(<Crm2AdminFollowupPage/>);await screen.findByRole('button',{name:'Today: 2 follow-ups'});expect(screen.getByText('CRM Admin followup')).toBeTruthy();expect(ep1.get.mock.calls.every(([url])=>url.startsWith('/api/v2/crm2-admin-followups'))).toBe(true);
 const grid=DataGrid.mock.calls.map(([props])=>props).find(props=>props.rows.length===2);expect(grid.columns.some(column=>column.field==='counselloremail')).toBe(true);expect(grid.columns.some(column=>column.field==='telecalleremail')).toBe(true);
 fireEvent.click(screen.getByRole('button',{name:'Ann'}));await screen.findByText('Lead editor: Ann');expect(ep1.get).toHaveBeenCalledWith('/api/v2/crm2-admin-followups/lead/a',expect.any(Object));
});
test('my page never switches to the admin endpoint and has no all-user assignment columns',async()=>{
 render(<Page/>);await screen.findByRole('button',{name:'Today: 2 follow-ups'});expect(ep1.get.mock.calls.every(([url])=>url.startsWith('/api/v2/crm2-my-followups'))).toBe(true);const grid=DataGrid.mock.calls.map(([props])=>props).find(props=>props.rows.length===2);expect(grid.columns.some(column=>column.field==='counselloremail')).toBe(false);
});
test('admin counsellor selection reloads all summaries automatically and All restores all users',async()=>{
 ep1.get.mockImplementation((url,config)=>Promise.resolve({data:url.endsWith('/options')?{years:['2026-27'],counsellors:[{name:'Counsellor A',email:'a@example.com'},{name:'Counsellor B',email:'b@example.com'}]}:{days:config.params?.counselloremail?days.map(day=>day.key==='today'?{...day,count:1,rows:[ann]}:{...day,count:0,rows:[]}):days,ownership:'admin'}}));
 render(<Crm2AdminFollowupPage/>);await screen.findByRole('button',{name:'Today: 2 follow-ups'});
 fireEvent.mouseDown(screen.getByRole('combobox',{name:'Counsellor (user)'}));fireEvent.click(await screen.findByRole('option',{name:'Counsellor A (a@example.com)'}));
 await screen.findByRole('button',{name:'Today: 1 follow-ups'});expect(screen.queryByRole('button',{name:'Bob'})).toBeNull();expect(ep1.get).toHaveBeenCalledWith('/api/v2/crm2-admin-followups',expect.objectContaining({params:expect.objectContaining({counselloremail:'a@example.com'})}));
 fireEvent.mouseDown(screen.getByRole('combobox',{name:'Counsellor (user)'}));fireEvent.click(await screen.findByRole('option',{name:'All',exact:true}));await screen.findByRole('button',{name:'Today: 2 follow-ups'});expect(screen.getByRole('button',{name:'Bob'})).toBeTruthy();
});
