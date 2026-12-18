import React from 'react';
import {render,screen,fireEvent,waitFor} from '@testing-library/react';
import Page from './ExamrollPaidReportPage';
import api from '../api/ep1';
import * as XLSX from 'xlsx';
let mockShell=0,mockGrid=0;
jest.mock('../api/ep1',()=>({get:jest.fn(),post:jest.fn()}));
jest.mock('./MenuPageShell',()=>({children})=>{mockShell++;return <div>{children}</div>;});
jest.mock('recharts',()=>({ResponsiveContainer:({children})=><div>{children}</div>,PieChart:({children})=><div>{children}</div>,Pie:()=>null,Cell:()=>null,Tooltip:()=>null}));
jest.mock('@mui/x-data-grid',()=>({GridToolbar:()=>null,DataGrid:({rows,onRowSelectionModelChange})=>{mockGrid++;return <div>{rows.map(r=><span key={r._id}>{r.student}</span>)}<button onClick={()=>onRowSelectionModelChange(rows.map(r=>r._id))}>Select students</button></div>;}}));
jest.mock('xlsx',()=>({utils:{book_new:jest.fn(()=>({})),json_to_sheet:jest.fn(x=>x),book_append_sheet:jest.fn()},writeFile:jest.fn()}));
beforeEach(()=>{
  jest.clearAllMocks();api.get.mockResolvedValue({data:{fields:['student','regno','email','paymentstatus'],configs:[{id:'config',mode:'smtp',label:'SMTP sample'}]}});
  api.post.mockImplementation(async(url,body)=>{
    if(url.endsWith('/send'))return {data:{sent:1,failed:0,results:[]}};
    if(url.endsWith('/values'))return {data:{values:['Alice']}};
    const group={key:JSON.stringify(['2026','E','BP','1','C','Theory']),course:'Course',coursecode:'C',papertype:'Theory',academicyear:'2026',examcode:'E',programcode:'BP',semester:'1',Paid:1,Unpaid:0,total:1};
    return {data:{groups:[group],rows:[{_id:'1',student:'Alice',email:'alice@test.edu',regno:'S1',paymentstatus:'Paid',paymentcategory:'Paid',academicyear:'2026',examcode:'E',programcode:'BP',semester:'1',coursecode:'C',papertype:'Theory'}]}};
  });
});
test('drilldown exports and isolated email typing sends latest values without rerendering grid or navigation',async()=>{
  render(<Page/>);await waitFor(()=>expect(api.get).toHaveBeenCalled());
  fireEvent.click(screen.getByRole('button',{name:'Load report'}));
  fireEvent.click(await screen.findByRole('button',{name:'Paid 1'}));
  expect(await screen.findByText('Alice')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button',{name:'Select students'}));
  fireEvent.mouseDown(screen.getByRole('combobox',{name:'Email configuration (Gmail / SMTP)'}));
  fireEvent.click(await screen.findByRole('option',{name:'SMTP sample'}));
  const shell=mockShell,grid=mockGrid,requests=api.post.mock.calls.length;
  fireEvent.change(screen.getByLabelText('Subject'),{target:{value:'Fees reminder'}});
  fireEvent.change(screen.getByLabelText('Message'),{target:{value:'Please pay your exam fees.'}});
  expect(mockShell).toBe(shell);expect(mockGrid).toBe(grid);expect(api.post).toHaveBeenCalledTimes(requests);
  fireEvent.click(screen.getByRole('button',{name:'Export selected students'}));expect(XLSX.utils.json_to_sheet).toHaveBeenCalledWith(expect.arrayContaining([expect.objectContaining({student:'Alice'})]));
  fireEvent.click(screen.getByRole('button',{name:'Send to selected students'}));
  await waitFor(()=>expect(api.post).toHaveBeenCalledWith(expect.stringContaining('/send'),expect.objectContaining({ids:['1'],subject:'Fees reminder',text:'Please pay your exam fees.',mode:'smtp'}),expect.anything()));
});
test('filter input stays local until Load and clearing resets filters',async()=>{
  render(<Page/>);await waitFor(()=>expect(api.get).toHaveBeenCalled());fireEvent.click(screen.getByRole('button',{name:'Add filter'}));
  fireEvent.mouseDown(screen.getByRole('combobox',{name:'Filter field'}));fireEvent.click(await screen.findByRole('option',{name:'student'}));
  fireEvent.mouseDown(screen.getByLabelText('Condition'));fireEvent.click(await screen.findByRole('option',{name:'contains'}));
  const shell=mockShell,requests=api.post.mock.calls.length;
  fireEvent.change(screen.getByRole('combobox',{name:'Value'}),{target:{value:'Alice'}});expect(mockShell).toBe(shell);expect(api.post).toHaveBeenCalledTimes(requests);
  fireEvent.click(screen.getByRole('button',{name:'Load report'}));await waitFor(()=>expect(api.post).toHaveBeenCalledWith(expect.stringContaining('/load'),{filters:[{field:'student',operator:'contains',value:'Alice'}]},expect.anything()));
  await waitFor(()=>expect(screen.getByRole('button',{name:'Load report'})).not.toBeDisabled());
  fireEvent.click(screen.getByRole('button',{name:'Clear',exact:true}));await waitFor(()=>expect(api.post).toHaveBeenLastCalledWith(expect.stringContaining('/load'),{filters:[]},expect.anything()));
});
