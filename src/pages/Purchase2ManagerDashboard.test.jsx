import React from 'react';
import {fireEvent,render,screen,waitFor,within} from '@testing-library/react';
import ep1 from '../api/ep1';
import Page,{ManagerDetailGrid} from './Purchase2ManagerDashboard';
import {DataGrid} from '@mui/x-data-grid';
jest.mock('../api/ep1',()=>({get:jest.fn()}));
jest.mock('./MenuPageShell',()=>({children})=><div>{children}</div>);
jest.mock('./Purchase2BulkPrPrintButton',()=>()=>null);
jest.mock('@mui/x-data-grid',()=>({GridToolbar:()=>null,DataGrid:jest.fn()}));
jest.mock('recharts',()=>({ResponsiveContainer:({children})=><div>{children}</div>,BarChart:({children})=><div>{children}</div>,Bar:()=>null,Cell:()=>null,CartesianGrid:()=>null,Tooltip:()=>null,XAxis:()=>null,YAxis:()=>null}));
const executives=[{email:'a@test.com',name:'Executive A'},{email:'b@test.com',name:'Executive B'}];
const prs=[{_id:'p1',prnumber:'PR1',executiveemail:'a@test.com',executivename:'Executive A'},{_id:'p2',prnumber:'PR2',executiveemail:'b@test.com',executivename:'Executive B'}];
const report={summary:{pendingPr:2,pendingPo:1,near:1,overdue:0},executives,breakdown:[{...executives[0],pendingPr:1,pendingPo:1,near:1,overdue:0},{...executives[1],pendingPr:1,pendingPo:0,near:0,overdue:0}],rows:{pendingPr:prs,pendingPo:[{_id:'po1',poid:'PO1',executiveemail:'a@test.com'}],near:[prs[0]],overdue:[]},generatedAt:'2026-12-02T10:00:00Z',nearDeadlineEnd:'2026-12-04T18:29:59Z',selected:''};
function MockGrid({rows}){return <div>{rows.map(row=><div key={row._id}>{row.prnumber||row.poid}</div>)}</div>;}
beforeEach(()=>{jest.clearAllMocks();DataGrid.mockImplementation(MockGrid);ep1.get.mockResolvedValue({data:report});});
test('all four cards open matching details and chart counts filter executive exactly',async()=>{
 render(<Page/>);await screen.findByRole('button',{name:'Pending PRs: 2'});fireEvent.click(screen.getByRole('button',{name:'Pending PRs: 2'}));expect(within(screen.getByRole('dialog')).getByText('PR1')).toBeTruthy();expect(within(screen.getByRole('dialog')).getByText('PR2')).toBeTruthy();fireEvent.click(screen.getByTitle('Close details'));
 fireEvent.click(await screen.findByRole('button',{name:'Pending PRs: Executive A, 1'}));expect(within(screen.getByRole('dialog')).getByText('PR1')).toBeTruthy();expect(within(screen.getByRole('dialog')).queryByText('PR2')).toBeNull();fireEvent.click(screen.getByTitle('Close details'));
 fireEvent.click(await screen.findByRole('button',{name:'Pending POs: 1'}));expect(within(screen.getByRole('dialog')).getByText('PO1')).toBeTruthy();fireEvent.click(screen.getByTitle('Close details'));
 fireEvent.click(await screen.findByRole('button',{name:'PRs near deadline: 1'}));expect(within(screen.getByRole('dialog')).getByText('PR1')).toBeTruthy();fireEvent.click(screen.getByTitle('Close details'));fireEvent.click(await screen.findByRole('button',{name:'PRs overdue: 0'}));expect(within(screen.getByRole('dialog')).getByText('0 records')).toBeTruthy();
});
test('searchable executive filter loads only on explicit Load and supports All',async()=>{
 render(<Page/>);await screen.findByRole('button',{name:'Pending PRs: 2'});fireEvent.mouseDown(screen.getByRole('combobox',{name:'Executive'}));fireEvent.click(await screen.findByRole('option',{name:'Executive A (a@test.com)'}));expect(ep1.get).toHaveBeenCalledTimes(1);fireEvent.click(screen.getByRole('button',{name:'Load'}));await waitFor(()=>expect(ep1.get).toHaveBeenLastCalledWith('/api/v2/purchase2/manager-dashboard',expect.objectContaining({params:{executive:'a@test.com'}})));
 await waitFor(()=>expect(screen.queryByRole('progressbar')).toBeNull());fireEvent.mouseDown(screen.getByRole('combobox',{name:'Executive'}));fireEvent.click(await screen.findByRole('option',{name:'All executives'}));fireEvent.click(screen.getByRole('button',{name:'Load'}));await waitFor(()=>expect(ep1.get).toHaveBeenLastCalledWith('/api/v2/purchase2/manager-dashboard',expect.objectContaining({params:{executive:''}})));
});
test('details search stays local and does not rerender results until Search',()=>{
 render(<ManagerDetailGrid rows={prs} metric="pendingPr"/>);const count=DataGrid.mock.calls.length;fireEvent.change(screen.getByLabelText('Search details'),{target:{value:'PR1'}});expect(DataGrid.mock.calls.length).toBe(count);expect(ep1.get).not.toHaveBeenCalled();fireEvent.click(screen.getByRole('button',{name:'Search'}));expect(screen.queryByText('PR2')).toBeNull();
});
