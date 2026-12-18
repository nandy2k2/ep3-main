import React from 'react';
import {render,screen,waitFor} from '@testing-library/react';
import ep1 from '../api/ep1';
import Notice from './Purchase2PriorityNotice';
jest.mock('../api/ep1',()=>({get:jest.fn()}));
test('shows selected priority remaining allowance and refreshes after submission',async()=>{
 ep1.get.mockResolvedValue({data:{Urgent:{used:3,remaining:2},Critical:{used:2,remaining:0}}});
 const {rerender}=render(<Notice priority="Urgent" colid={42} email="buyer@example.com" refreshKey={0}/>);
 await screen.findByText(/You can create 2 more Urgent PRs/);
 rerender(<Notice priority="Critical" colid={42} email="buyer@example.com" refreshKey={0}/>);
 expect(screen.getByText(/You can create 0 more Critical PRs/)).toBeTruthy();expect(ep1.get).toHaveBeenCalledTimes(1);
 rerender(<Notice priority="Normal" colid={42} email="buyer@example.com" refreshKey={1}/>);
 expect(screen.getByText(/Unlimited PRs/)).toBeTruthy();await waitFor(()=>expect(ep1.get).toHaveBeenCalledTimes(2));
});
test('request failure does not misleadingly promise unused quota',async()=>{
 ep1.get.mockRejectedValue(new Error('offline'));render(<Notice priority="Urgent" colid={42} email="buyer@example.com"/>);
 await screen.findByText(/Unable to load remaining allowance/);
});
