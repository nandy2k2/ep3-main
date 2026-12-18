import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import Section from './FeeRefundAttendance';
import ep1 from '../api/ep1';
jest.mock('../api/ep1',()=>({get:jest.fn()}));
jest.mock('./global1',()=>({token:'token'}));
jest.mock('../localization/Localized',()=>({__esModule:true,default:({element})=>element,UiText:({text})=><>{text}</>}));
jest.mock('@mui/x-data-grid',()=>({GridToolbar:()=>null,DataGrid:({rows,onRowClick})=><div>{rows.map(r=><button key={r._id} onClick={()=>onRowClick({row:r})}>{r.course} {r.status||`${r.percentage}%`}</button>)}</div>}));
const group={_id:JSON.stringify(['NEP LMS','2026-27','P1','1','PHY','Regular']),source:'NEP LMS',academicyear:'2026-27',programcode:'P1',semester:'1',course:'Physics',coursecode:'PHY',type:'Regular',total:2,present:1,absent:1,percentage:50};
beforeEach(()=>{jest.clearAllMocks();ep1.get.mockResolvedValue({data:{student:{name:'Test',regno:'R1'},courses:[group],records:[{...group,_id:'r1',attendance:1,status:'Present'},{...group,_id:'r2',attendance:0,status:'Absent'}],warnings:[]}});});
test('attendance loads only on button click using authenticated student identity, then course drilldown works',async()=>{
 render(<Section studentid="s" name="Test" regno="R1"/>);expect(ep1.get).not.toHaveBeenCalled();fireEvent.click(screen.getByRole('button',{name:'View course attendance'}));await screen.findByRole('button',{name:'Physics 50%'});
 expect(ep1.get).toHaveBeenCalledWith('/api/v2/fee-refund/requests/student-attendance',expect.objectContaining({params:{studentid:'s'},headers:{Authorization:'Bearer token'}}));fireEvent.click(screen.getByRole('button',{name:'Physics 50%'}));expect(await screen.findByRole('button',{name:'Physics Present'})).toBeInTheDocument();expect(screen.getByRole('button',{name:'Physics Absent'})).toBeInTheDocument();
});
test('refund review resolves attendance by request ID and shows errors visibly in popup',async()=>{
 ep1.get.mockRejectedValue({response:{data:{message:'Attendance unavailable'}}});render(<Section section="approvals" requestid="request"/>);fireEvent.click(screen.getByRole('button',{name:'View course attendance'}));await screen.findByText('Attendance unavailable');expect(ep1.get.mock.calls[0][1].params).toEqual({requestid:'request'});expect(screen.getByRole('dialog')).toBeInTheDocument();
});
test('switching students aborts an old lookup and closes stale attendance',async()=>{
 const {rerender}=render(<Section studentid="one"/>);fireEvent.click(screen.getByRole('button',{name:'View course attendance'}));await screen.findByRole('button',{name:'Physics 50%'});const signal=ep1.get.mock.calls[0][1].signal;rerender(<Section studentid="two"/>);await waitFor(()=>expect(signal.aborted).toBe(true));expect(ep1.get).toHaveBeenCalledTimes(1);
});
