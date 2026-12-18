import React from 'react';
import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import Page from './CancelledStudentsReportPage';
import ep1 from '../api/ep1';
import Shell from './MenuPageShell';
import {DataGrid} from '@mui/x-data-grid';
import {cancelledReportHtml,reportTotals} from './cancelledStudentsReportPrint';
jest.mock('../api/ep1',()=>({get:jest.fn(),post:jest.fn()}));
jest.mock('./MenuPageShell',()=>jest.fn(({children})=><div>{children}</div>));
jest.mock('@mui/x-data-grid',()=>({GridToolbar:()=>null,DataGrid:jest.fn()}));
jest.mock('recharts',()=>{const React=require('react');const Component=({children})=>React.createElement('div',null,children);return Object.fromEntries(['Bar','BarChart','CartesianGrid','Cell','Legend','ResponsiveContainer','Tooltip','XAxis','YAxis'].map(name=>[name,Component]));});
const row={id:'42-R1',regno:'R1',student:'Student One',program:'BCA',programcode:'P1',paid:1500,grossrefund:1000,administrativecharges:700,netrefund:800,refundmode:['NEFT'],refundrefno:['REF1'],items:[{_id:'i1',feeitem:'Tuition',paid:1500,netrefund:800}]};
beforeEach(()=>{
 Shell.mockImplementation(({children})=><div>{children}</div>);DataGrid.mockImplementation(({rows,columns})=><div>{rows.map(row=><div key={row.id}>{row.regno}{columns[0].renderCell?.({row})}</div>)}</div>);
 ep1.get.mockResolvedValue({data:{options:{academicyear:['2026-27']}}});ep1.post.mockResolvedValue({data:{rows:[row],institution:{institutionname:'College',address:'Address'}}});
});
test('load shows one student, isolates filter typing, exposes fee-item details and prints full report',async()=>{
 render(<Page/>);await waitFor(()=>expect(ep1.get).toHaveBeenCalled());expect(ep1.post).not.toHaveBeenCalled();
 fireEvent.click(screen.getByRole('button',{name:'Load report'}));await screen.findByText('1 unique students');
 fireEvent.click(screen.getByRole('button',{name:'Add filter'}));const renders=DataGrid.mock.calls.length,shellRenders=Shell.mock.calls.length,requests=ep1.post.mock.calls.length;
 fireEvent.change(screen.getByRole('combobox',{name:'Values'}),{target:{value:'2026'}});expect(DataGrid.mock.calls.length).toBe(renders);expect(Shell.mock.calls.length).toBe(shellRenders);expect(ep1.post.mock.calls.length).toBe(requests);
  fireEvent.click(screen.getByRole('button',{name:'Load report'}));await waitFor(()=>expect(ep1.post).toHaveBeenLastCalledWith('/api/v2/cancelled-students-report',expect.objectContaining({filters:[{field:'academicyear',operator:'equals',values:['2026']}]}),expect.anything()));
  fireEvent.click(await screen.findByRole('button',{name:'Fee items'}));expect(screen.getByRole('dialog').textContent).toContain('R1');fireEvent.click(screen.getByTitle('Close details'));
 const win={document:{write:jest.fn(),close:jest.fn()}};jest.spyOn(window,'open').mockReturnValue(win);fireEvent.click(await screen.findByRole('button',{name:'Print preview'}));expect(win.document.write.mock.calls[0][0]).toContain('College');expect(win.document.write.mock.calls[0][0]).toContain('Student One');window.open.mockRestore();
});
test('summary counts students and print escapes profile data while preserving zero refunds',()=>{
 expect(reportTotals([row]).count).toBe(1);const html=cancelledReportHtml({rows:[{...row,student:'<script>bad</script>',netrefund:0}],institution:{institutionname:'College',logolink:'javascript:alert(1)'}});
 expect(html).not.toContain('<script>');expect(html).toContain('&lt;script&gt;');expect(html).not.toContain('javascript:');expect(html).toContain('0.00');
});
