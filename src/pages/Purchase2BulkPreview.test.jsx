import React from 'react';
import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import ep1 from '../api/ep1';
import BulkPreview from './Purchase2BulkPrPrintButton';
import Deadlines from './Purchase2DeadlineAlerts';
import {Purchase2PeWorkbenchPage} from './Purchase2WorkflowPages';
import {DataGrid} from '@mui/x-data-grid';
import {openPurchase2PrintWindow} from './Purchase2PrintTemplates';
jest.mock('../api/ep1',()=>({get:jest.fn(),post:jest.fn()}));
jest.mock('./global1',()=>({colid:42,user:'me@test.com',token:'test'}));
jest.mock('./MenuPageShell',()=>({children})=><div>{children}</div>);
jest.mock('./PlacementCoordinatorShell',()=>({children})=><div>{children}</div>);
jest.mock('./Purchase2PrintTemplates',()=>({openPurchase2PrintWindow:jest.fn()}));
jest.mock('@mui/x-data-grid',()=>({GridToolbar:()=>null,DataGrid:jest.fn()}));
const assigned=[{_id:'a1',prnumber:'PR1',assignedto:'Purchase Executive One',assigneddate:'2026-12-02T09:44:00Z',assignedtoemail:'me@test.com',status:'Assigned',urgency:'Overdue'},{_id:'a2',prnumber:'PR2',assignedtoemail:'me@test.com',status:'Assigned',urgency:'Due within 2 days'}];
const unit={unitcode:'UNIT',institutionname:'Unit College',address:'Campus Road',logolink:'https://example.com/logo.png'};
let win;
function MockGrid({rows,columns,onRowSelectionModelChange}){return <div>{onRowSelectionModelChange&&<button onClick={()=>onRowSelectionModelChange(rows.map(row=>row._id))}>Select all {columns.some(column=>column.headerName==='Select')?'requests':'deadlines'}</button>}{rows.map(row=><div key={row._id}>{row.prnumber}{columns.filter(column=>column.renderCell).map(column=><div key={column.field}>{column.renderCell({row})}</div>)}</div>)}</div>;}
beforeEach(()=>{
 jest.clearAllMocks();DataGrid.mockImplementation(MockGrid);win={document:{body:{}},closed:false,close:jest.fn()};jest.spyOn(window,'open').mockReturnValue(win);
 ep1.get.mockImplementation(async(url,config)=>{
  const filters=config?.params?.filters?JSON.parse(config.params.filters):[],number=filters[0]?.value;
  return {data:url.endsWith('/storeprrequestds2')?{data:number?[{_id:number,prnumber:number,storeid:'store'}]:assigned.map(row=>({_id:row.prnumber,prnumber:row.prnumber,storeid:'store'}))}:url.endsWith('/storeprrequestitemsds2')?{data:[{_id:'item',prnumber:number,itemname:'Paper',quantity:5}]}:url.endsWith('/store-unit')?{data:unit}:url.endsWith('/operations/deadlines')?{data:assigned}:url.endsWith('/storepoassignmentds2')?{data:assigned}:url.endsWith('/pr-availability')?{data:assigned.map(row=>({prnumber:row.prnumber,allowed:true,complete:false,remaining:[{}]}))}:url.endsWith('/email-configuration')?[]:{data:[]}};
 });
});
afterEach(()=>window.open.mockRestore());
test('bulk preview loads canonical PRs and branding, prints selected unique PRs only and caches shared store lookup',async()=>{
 render(<BulkPreview rows={[assigned[0],assigned[1],assigned[0]]} label="Bulk preview"/>);fireEvent.click(screen.getByRole('button',{name:'Bulk preview (2)'}));
 await waitFor(()=>expect(openPurchase2PrintWindow).toHaveBeenCalled());
 const [type,payload,previewWindow]=openPurchase2PrintWindow.mock.calls[0];expect(type).toBe('bulkPr');expect(previewWindow).toBe(win);expect(payload.requisitions.map(row=>row.header.prnumber)).toEqual(['PR1','PR2']);expect(payload.requisitions[0].header.storeunit).toEqual(unit);expect(payload.requisitions[1].items[0].itemname).toBe('Paper');expect(ep1.get.mock.calls.filter(([url])=>url.endsWith('/store-unit')).length).toBe(1);
 expect(payload.requisitions[0].header).toMatchObject({assignedexecutivename:'Purchase Executive One',assigneddate:'2026-12-02T09:44:00Z'});expect(payload.requisitions[1].header).toMatchObject({assignedexecutivename:'Unassigned',assigneddate:null});
});
test('individual workbench PR preview includes canonical assignment details',async()=>{
 render(<Purchase2PeWorkbenchPage/>);fireEvent.click(await screen.findByRole('button',{name:'Preview PR PR1'}));
 await waitFor(()=>expect(openPurchase2PrintWindow).toHaveBeenCalledWith('pr',expect.objectContaining({header:expect.objectContaining({assignedexecutivename:'Purchase Executive One',assigneddate:'2026-12-02T09:44:00Z'})}),win));
});
test('Store Requests has checkboxes, bulk preview, and Preview immediately before Select',async()=>{
 render(<Purchase2PeWorkbenchPage/>);await screen.findByRole('button',{name:'Preview PR PR1'});
 const grid=DataGrid.mock.calls.map(([props])=>props).find(props=>props.columns.some(column=>column.headerName==='Select'));
 expect(grid.checkboxSelection).toBe(true);const index=grid.columns.findIndex(column=>column.field==='preview');expect(grid.columns[index+1].headerName).toBe('Select');
 const buttons=screen.getAllByRole('button',{name:'Bulk preview (0)'});expect(buttons.every(button=>button.disabled)).toBe(true);fireEvent.click(screen.getByRole('button',{name:'Select all requests'}));fireEvent.click(screen.getByRole('button',{name:'Bulk preview (2)'}));
 await waitFor(()=>expect(openPurchase2PrintWindow).toHaveBeenCalledWith('bulkPr',expect.objectContaining({requisitions:expect.arrayContaining([expect.objectContaining({header:expect.objectContaining({prnumber:'PR1'})})])}),win));
});
test('deadline rows have individual and bulk previews using their selected PRs',async()=>{
 render(<Deadlines/>);fireEvent.click(await screen.findByRole('button',{name:'Preview deadline PR PR1'}));await waitFor(()=>expect(openPurchase2PrintWindow).toHaveBeenCalledTimes(1));expect(openPurchase2PrintWindow.mock.calls[0][1].requisitions).toHaveLength(1);
 fireEvent.click(screen.getByRole('button',{name:'Select all deadlines'}));fireEvent.click(screen.getByRole('button',{name:'Bulk preview (2)'}));await waitFor(()=>expect(openPurchase2PrintWindow).toHaveBeenCalledTimes(2));expect(openPurchase2PrintWindow.mock.calls[1][1].requisitions).toHaveLength(2);
});
test('no selection disables bulk preview and a blocked popup shows a toast',async()=>{
 const {rerender}=render(<BulkPreview rows={[]} label="Bulk preview"/>);expect(screen.getByRole('button',{name:'Bulk preview (0)'}).disabled).toBe(true);window.open.mockReturnValue(null);rerender(<BulkPreview rows={[assigned[0]]} label="Bulk preview"/>);fireEvent.click(screen.getByRole('button',{name:'Bulk preview (1)'}));await screen.findByText('Allow popups to print PRs');expect(openPurchase2PrintWindow).not.toHaveBeenCalled();
});
