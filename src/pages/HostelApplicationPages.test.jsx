import React from 'react';
import {render,screen,fireEvent,waitFor,within} from '@testing-library/react';
import Page from './HostelApplicationPages';
import ep1 from '../api/ep1';
let mockShell=0,mockGrid=0;
jest.mock('../api/ep1',()=>jest.fn());
jest.mock('./MenuPageShell',()=>({children})=>{mockShell++;return <div>{children}</div>;});
jest.mock('@mui/x-data-grid',()=>({GridToolbar:()=>null,DataGrid:({rows,columns})=>{mockGrid++;return <div>{rows.map(row=><div key={row._id}>{columns.filter(c=>c.renderCell).map(c=><span key={c.field}>{c.renderCell({row})}</span>)}<span>{row.student||row.name}</span></div>)}</div>;}}));
const room={_id:'R',buildingname:'Campus hostel',block:'A',floor:'1',roomno:'101',roomtype:'Single',available:1,noofbeds:2,roomrentpermonth:1000};
const levels=[{userid:'A',name:'Warden',email:'warden@test',title:'Warden approval'},{userid:'B',name:'Registrar',email:'registrar@test',title:'Final approval'}];
const app={_id:'APP',student:'Alice',regno:'S1',roomid:'R',roomtype:'Single',buildingname:room.buildingname,roomno:'101',block:'A',floor:'1',status:'Pending',revision:0,step:0,levels,history:[{action:'Submitted',actor:'Alice',date:'2026-01-01T00:00:00Z'}],canreview:true};
beforeEach(()=>{jest.clearAllMocks();let applied=false;ep1.mockImplementation(async config=>{
  if(config.url.includes('/workflows'))return {data:{rows:[{_id:'W',name:'Hostel flow',active:'Yes',revision:3,levels}]}};
  if(config.url.endsWith('/workflow'))return {data:{message:'Saved'}};
  if(config.url.includes('/rooms'))return {data:{roomtypes:['Single','Double'],workflowready:true,rooms:config.url.includes('Single')?[room]:[]}};
  if(config.url.endsWith('/mine'))return {data:{rows:applied?[app]:[],assignments:[]}};
  if(config.url.endsWith('/apply')){applied=true;return {data:{message:'Hostel application submitted',row:app}};}
  if(config.url.includes('/requests'))return {data:{rows:[app]}};
  if(config.url.endsWith('/review'))return {data:{message:'Allocated',row:{...app,status:'Approved',bedno:1,canreview:false}}};
  return {data:{rows:[]}};
});});
test('workflow typing is isolated from navigation and existing grid; save uses latest values and reopening resets',async()=>{
  render(<Page page="workflow"/>);fireEvent.click((await screen.findAllByRole('button',{name:'Edit hostel workflow'}))[0]);
  const dialog=await screen.findByRole('dialog'),grid=mockGrid,shell=mockShell,requests=ep1.mock.calls.length;
  fireEvent.change(within(dialog).getByLabelText(/^Workflow name/),{target:{value:'Revised hostel flow'}});
  fireEvent.change(within(dialog).getByLabelText('Level 1 title'),{target:{value:'First review'}});
  expect(mockGrid).toBe(grid);expect(mockShell).toBe(shell);expect(ep1).toHaveBeenCalledTimes(requests);
  fireEvent.click(within(dialog).getByRole('button',{name:'Save workflow'}));
  await waitFor(()=>expect(ep1).toHaveBeenCalledWith(expect.objectContaining({url:expect.stringMatching(/\/workflow$/),data:expect.objectContaining({id:'W',revision:3,name:'Revised hostel flow',levels:[{userid:'A',title:'First review'},{userid:'B',title:'Final approval'}]})})));
  await waitFor(()=>expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  fireEvent.click(screen.getByRole('button',{name:'Edit hostel workflow'}));expect(await screen.findByLabelText(/^Workflow name/)).toHaveValue('Hostel flow');
});
test('room selection submits latest comments once and tracking shows application',async()=>{
  render(<Page page="student"/>);
  await waitFor(()=>expect(screen.getByRole('button',{name:'Refresh availability'})).not.toBeDisabled());
  fireEvent.mouseDown(await screen.findByRole('combobox',{name:'Room type'}));fireEvent.click(await screen.findByRole('option',{name:'Single'}));
  fireEvent.click(await screen.findByRole('button',{name:'Apply for room'}));
  const dialog=await screen.findByRole('dialog'),shell=mockShell,requests=ep1.mock.calls.length;
  fireEvent.change(within(dialog).getByLabelText('Application comments (optional)'),{target:{value:'Ground floor preferred'}});
  expect(mockShell).toBe(shell);expect(ep1).toHaveBeenCalledTimes(requests);
  fireEvent.click(within(dialog).getByRole('button',{name:'Submit application'}));
  await waitFor(()=>expect(ep1).toHaveBeenCalledWith(expect.objectContaining({url:expect.stringMatching(/\/apply$/),data:expect.objectContaining({roomid:'R',comments:'Ground floor preferred',requestkey:expect.any(String)})})));
  expect(await screen.findByText('Alice')).toBeInTheDocument();
  await waitFor(()=>expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  fireEvent.click(screen.getByRole('button',{name:'View hostel application'}));
  expect(await screen.findByText('Awaiting review')).toBeInTheDocument();expect(screen.getByText('Warden approval — Warden')).toBeInTheDocument();
});
test('review comments remain local and final approval replaces controls with allocated bed',async()=>{
  render(<Page page="review"/>);fireEvent.click(await screen.findByRole('button',{name:'View hostel application'}));
  const dialog=await screen.findByRole('dialog');fireEvent.click(within(dialog).getByRole('button',{name:'Reject'}));expect(await screen.findByText('Enter rejection comments')).toBeInTheDocument();
  const shell=mockShell,grid=mockGrid,requests=ep1.mock.calls.length;
  fireEvent.change(within(dialog).getByLabelText('Review comments'),{target:{value:'Approved after verification'}});
  expect(mockShell).toBe(shell);expect(mockGrid).toBe(grid);expect(ep1).toHaveBeenCalledTimes(requests);
  fireEvent.click(within(dialog).getByRole('button',{name:'Approve'}));
  await waitFor(()=>expect(ep1).toHaveBeenCalledWith(expect.objectContaining({url:expect.stringMatching(/\/review$/),data:{id:'APP',revision:0,decision:'Approved',comments:'Approved after verification'}})));
  expect(await screen.findByText(/Allocated bed: 1/)).toBeInTheDocument();expect(within(dialog).queryByRole('button',{name:'Approve'})).not.toBeInTheDocument();
});
