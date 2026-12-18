import React from 'react';
import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import Page from './ChangeInstitutionPage';
import ep1 from '../api/ep1';
jest.mock('../api/ep1',()=>({post:jest.fn()}));
jest.mock('./MenuPageShell',()=>({children})=><div>{children}</div>);
let mockGridCount=0;
jest.mock('@mui/x-data-grid',()=>({DataGrid:({rows})=>{mockGridCount++;return <div>{rows.map(row=><span key={row._id}>{row.name}</span>)}</div>;}}));
test('typing remains isolated from results; search uses latest email and password',async()=>{
 ep1.post.mockResolvedValue({data:{rows:[{_id:'1',name:'Existing User',colid:45}],targetcolid:30}});
 render(<Page/>);fireEvent.change(screen.getByLabelText(/^Access password/),{target:{value:'test-password'}});fireEvent.change(screen.getByLabelText(/^Email/),{target:{value:'first@test'}});fireEvent.click(screen.getByRole('button',{name:'Search user'}));await screen.findByText('Existing User');await waitFor(()=>expect(screen.getByRole('button',{name:'Search user'}).disabled).toBe(false));
 const before=mockGridCount;fireEvent.change(screen.getByLabelText(/^Email/),{target:{value:'latest@test'}});expect(mockGridCount).toBe(before);fireEvent.click(screen.getByRole('button',{name:'Search user'}));expect(ep1.post).toHaveBeenLastCalledWith('/api/v2/change-institution/search',{email:'latest@test',password:'test-password'});await waitFor(()=>expect(screen.getByRole('button',{name:'Search user'}).disabled).toBe(false));
});
