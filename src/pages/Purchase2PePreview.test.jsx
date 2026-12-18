import React from 'react';
import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import ep1 from '../api/ep1';
import {Purchase2PeWorkbenchPage,Purchase2PoAssignmentPage} from './Purchase2WorkflowPages';
import {openPurchase2PrintWindow} from './Purchase2PrintTemplates';
jest.mock('../api/ep1',()=>({get:jest.fn(),post:jest.fn()}));
jest.mock('./global1',()=>({colid:42,user:'me@test.com',name:'Me',token:'test'}));
jest.mock('./MenuPageShell',()=>({children})=><div>{children}</div>);
jest.mock('./PlacementCoordinatorShell',()=>({children})=><div>{children}</div>);
jest.mock('./Purchase2DeadlineAlerts',()=>()=>null);
jest.mock('./Purchase2PrintTemplates',()=>({openPurchase2PrintWindow:jest.fn()}));
jest.mock('@mui/x-data-grid',()=>({GridToolbar:()=>null,DataGrid:({rows,columns,onRowSelectionModelChange})=><div>{onRowSelectionModelChange&&<button onClick={()=>onRowSelectionModelChange(rows.map(row=>row._id))}>Select PRs</button>}{rows.map(row=><div key={row._id}>{row.prnumber||row.poid}{columns.filter(col=>col.renderCell).map(col=><div key={col.field}>{col.renderCell({row})}</div>)}</div>)}</div>}));
const pr={_id:'pr1',prnumber:'PR1',storeid:'s1',status:'Submitted',categoryapprovalstatus:'Pending',requestedby:'Buyer'};
const po={_id:'po1',poid:'PO1',prnumber:'PR1',storeid:'s1',creatorEmail:'me@test.com',postatus:'Draft'};
const items=[{_id:'i1',prnumber:'PR1',poid:'PO1',itemname:'Paper',quantity:5}];
let win;
beforeEach(()=>{
 jest.clearAllMocks();win={document:{body:{},write:jest.fn(),close:jest.fn()},close:jest.fn(),closed:false};jest.spyOn(window,'open').mockReturnValue(win);
 ep1.get.mockImplementation(async url=>({data:url.endsWith('/api/institution')?{institutionname:'Test College',address:'Campus Road',logolink:'https://example.com/logo.png'}:url.endsWith('/store-unit')?{data:{institutionname:'Unit College',unitcode:'UNIT',address:'Unit Road',logolink:'https://example.com/unit.png'}}:url.endsWith('/pr-availability')?{data:[{prnumber:'PR1',allowed:true,complete:false,remaining:[{}],ordered:0}]}:url.endsWith('/storepoassignmentds2')?{data:[{_id:'a1',prnumber:'PR1',assignedtoemail:'me@test.com',status:'Assigned'}]}:url.endsWith('/storeprrequestds2')?{data:[pr]}:url.endsWith('/storepoorderds2')?{data:[po]}:url.endsWith('/storeprrequestitemsds2')||url.endsWith('/storepoitemsds2')?{data:items}:url.endsWith('/operations/executives')?{data:[{name:'Executive',email:'exec@test.com'}]}:{data:[]}}));
});
afterEach(()=>window.open.mockRestore());
test('both workbench grids open row print previews with saved items and mapped institution branding',async()=>{
 render(<Purchase2PeWorkbenchPage/>);fireEvent.click(await screen.findByRole('button',{name:'Preview PR PR1'}));
 await waitFor(()=>expect(openPurchase2PrintWindow).toHaveBeenCalledWith('pr',expect.objectContaining({header:pr,items,institution:expect.objectContaining({institutionname:'Unit College',address:'Unit Road',logolink:'https://example.com/unit.png'})}),win));
 fireEvent.click(screen.getByRole('tab',{name:'Manage PO'}));fireEvent.click(await screen.findByRole('button',{name:'Preview PO PO1'}));
 await waitFor(()=>expect(openPurchase2PrintWindow).toHaveBeenCalledWith('po',expect.objectContaining({header:expect.objectContaining({poid:'PO1'}),items,institution:expect.objectContaining({institutionname:'Unit College'})}),win));
 expect(window.open).toHaveBeenCalledTimes(2);
});
test('popup blockers show an error rather than fetching a document without a preview window',async()=>{
 window.open.mockReturnValue(null);render(<Purchase2PeWorkbenchPage/>);fireEvent.click(await screen.findByRole('button',{name:'Preview PR PR1'}));await screen.findByText('Allow popups to open the print preview');expect(openPurchase2PrintWindow).not.toHaveBeenCalled();
});
test('assignment grid includes PRs awaiting category approval and assigns them without a manual approve action',async()=>{
 ep1.post.mockResolvedValue({data:{assigned:1,warnings:[]}});render(<Purchase2PoAssignmentPage/>);await screen.findByText('PR1');expect(screen.queryByRole('button',{name:'Approve PR'})).toBeNull();
 fireEvent.click(screen.getByRole('button',{name:'Select PRs'}));fireEvent.mouseDown(screen.getByRole('combobox',{name:'Purchase Executive'}));fireEvent.click(await screen.findByRole('option',{name:'Executive'}));fireEvent.change(screen.getByLabelText('Deadline Date *'),{target:{value:'2026-12-10'}});fireEvent.click(screen.getByRole('button',{name:'Assign',exact:true}));
 await waitFor(()=>expect(ep1.post).toHaveBeenCalledWith('/api/v2/purchase2/operations/assign',expect.objectContaining({ids:['pr1'],email:'exec@test.com'}),expect.any(Object)));await screen.findByText(/Approved and assigned 1 PRs/);
});
