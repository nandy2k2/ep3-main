import React from 'react';
import {render,screen,fireEvent,waitFor} from '@testing-library/react';
import Page,{CentralAiTicketProcessingPage} from './CentralAiHelpPage';
import Composer from './CentralAiHelpComposer';
import {ticketUserDetails} from './centralTicketUserDetails';
import ep1 from '../api/ep1';
import MenuPageShell from './MenuPageShell';
import {DataGrid} from '@mui/x-data-grid';
jest.mock('../api/ep1',()=>({get:jest.fn(),post:jest.fn()}));
jest.mock('./global1',()=>({colid:42,user:'staff@test',role:'All',token:'login-token'}));
jest.mock('./MenuPageShell',()=>jest.fn());
jest.mock('@mui/x-data-grid',()=>({GridToolbar:()=>null,DataGrid:jest.fn()}));
beforeEach(()=>{jest.clearAllMocks();HTMLElement.prototype.scrollIntoView=jest.fn();MenuPageShell.mockImplementation(({children})=><div>{children}</div>);DataGrid.mockImplementation(({rows})=><div data-testid="results-grid">{rows.length} rows</div>);ep1.get.mockResolvedValue({data:{tools:Array.from({length:200},(_,i)=>({name:`Tool ${i}`})),rules:{fees:Array(200).fill('Rule')}}});ep1.post.mockResolvedValue({data:{assistantMessage:'Answer',steps:[]}});});
test('typing with populated tools/rules does not rerender menu/results or trigger requests, then sends latest draft',async()=>{
 render(<Page/>);await screen.findAllByText('200 rows');expect(screen.queryByText('Complete result')).not.toBeInTheDocument();const menus=MenuPageShell.mock.calls.length,grids=DataGrid.mock.calls.length,requests=ep1.get.mock.calls.length;
 for(const value of ['N','Ne','Newest question'])fireEvent.change(screen.getByLabelText('Type a message'),{target:{value}});
 expect(screen.getByLabelText('Type a message')).toHaveValue('Newest question');expect(MenuPageShell).toHaveBeenCalledTimes(menus);expect(DataGrid).toHaveBeenCalledTimes(grids);expect(ep1.get).toHaveBeenCalledTimes(requests);
 fireEvent.click(screen.getByRole('button',{name:'Send',exact:true}));await waitFor(()=>expect(ep1.post).toHaveBeenCalledWith('/api/v2/central-tickets/ai-help',expect.objectContaining({query:'Newest question'}),{headers:{Authorization:'Bearer login-token'}}));await screen.findByText('Answer');await waitFor(()=>expect(screen.getByLabelText('Type a message')).toHaveValue(''));
 fireEvent.change(screen.getByLabelText('Type a message'),{target:{value:'Unsent'}});fireEvent.click(screen.getByRole('button',{name:'New',exact:true}));expect(screen.getByLabelText('Type a message')).toHaveValue('');
});
test('sample prompts still populate and failed sends preserve the editable draft',async()=>{
 ep1.post.mockRejectedValue({response:{data:{message:'Try again'}}});render(<Page/>);fireEvent.click(screen.getByRole('button',{name:'Show sample prompts'}));fireEvent.click(screen.getByRole('button',{name:'Fee receipt download check'}));await waitFor(()=>expect(screen.getByLabelText('Type a message').value).toContain('REG001'));
 fireEvent.change(screen.getByLabelText('Type a message'),{target:{value:'Retry this message'}});fireEvent.click(screen.getByRole('button',{name:'Send',exact:true}));await screen.findAllByText('Try again');expect(screen.getByLabelText('Type a message')).toHaveValue('Retry this message');
});
test('an in-flight reply cannot erase the next draft, and model password uses latest local state',async()=>{
 let resolve;const send=jest.fn(()=>new Promise(r=>{resolve=r;}));render(<Composer model="gemini-2.5-flash-lite" initialModel="gemini-2.5-flash" onSend={send} onNew={jest.fn()} onModelChange={jest.fn()}/>);
 fireEvent.change(screen.getByLabelText('Type a message'),{target:{value:'First'}});fireEvent.change(screen.getByLabelText('Password'),{target:{value:'Latest password'}});fireEvent.click(screen.getByRole('button',{name:'Send',exact:true}));expect(send).toHaveBeenCalledWith({query:'First',model:'gemini-2.5-flash-lite',password:'Latest password'});
 fireEvent.change(screen.getByLabelText('Type a message'),{target:{value:'Next draft'}});resolve(true);await waitFor(()=>expect(screen.getByLabelText('Type a message')).toHaveValue('Next draft'));
});
test('ticket user column includes available profile details with a snapshot fallback and no password',()=>{
 const text=ticketUserDetails({raisedby:'Snapshot',raisedbyemail:'old@test',ticketuser:{name:'Faculty Name',email:'faculty@test',role:'Faculty',phone:'00123',department:'Science',programcode:'BSC',regno:'R1',password:'never display'}});expect(text).toContain('Faculty Name');expect(text).toContain('faculty@test');expect(text).toContain('00123');expect(text).toContain('Science');expect(text).not.toContain('never display');expect(ticketUserDetails({raisedby:'Original',raisedbyemail:'original@test',raisedbyrole:'Staff'})).toContain('original@test');
});
test('pending and completed ticket grids request and render the same safe raiser profile column',async()=>{
 const tickets=[{_id:'pending',status:'Open',raisedby:'Old pending',ticketuser:{name:'Pending Faculty',email:'pending@test',role:'Faculty',phone:'123',department:'Science'}},{_id:'closed',status:'Closed',raisedby:'Old closed',ticketuser:{name:'Completed Faculty',email:'closed@test',role:'Faculty',phone:'456',department:'Arts'}}];
 ep1.get.mockResolvedValue({data:{data:tickets}});DataGrid.mockImplementation(({rows,columns})=><div>{rows.map(row=><span key={row._id}>{columns.find(c=>c.field==='ticketuser')?.valueGetter({row})}</span>)}</div>);
 render(<CentralAiTicketProcessingPage/>);fireEvent.change(screen.getByLabelText('Password'),{target:{value:'kumropatash'}});fireEvent.click(screen.getByRole('button',{name:'Unlock'}));await screen.findByText(/Pending Faculty/);expect(screen.queryByText(/Completed Faculty/)).not.toBeInTheDocument();expect(ep1.get).toHaveBeenCalledWith('/api/v2/central-tickets/all-institutions',expect.objectContaining({params:expect.objectContaining({includeUserDetails:1,status:'All'})}));
 fireEvent.click(screen.getByRole('tab',{name:'Closed'}));await screen.findByText(/Completed Faculty/);expect(screen.queryByText(/Pending Faculty/)).not.toBeInTheDocument();expect(ep1.get).toHaveBeenLastCalledWith('/api/v2/central-tickets/all-institutions',expect.objectContaining({params:expect.objectContaining({includeUserDetails:1,status:'Closed'})}));
});
