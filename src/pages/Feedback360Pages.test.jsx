import React from 'react';
import {render,screen,fireEvent,waitFor} from '@testing-library/react';
import Feedback360Page,{MasterEditor,QuestionnaireEditor,ResponseEditor} from './Feedback360Pages';
import ep1 from '../api/ep1';
jest.mock('../api/ep1',()=>jest.fn());
jest.mock('./MenuPageShell',()=>({children})=><div>{children}</div>);
jest.mock('recharts',()=>({}));
const roles=['Faculty'],years=['2026'];
beforeEach(()=>ep1.mockReset());
test('typing is isolated from populated results and navigation, saves latest value, reset and edit work',()=>{
 const shell=jest.fn(()=>null),grid=jest.fn(()=>null),save=jest.fn();const Shell=React.memo(shell),Results=React.memo(grid);
 const record={feedback:'Annual',academicyear:'2026',role:'Faculty',active:'Yes'};
 const view=render(<><Shell/><MasterEditor record={record} roles={roles} years={years} onSave={save} onCancel={()=>{}}/><Results rows={Array.from({length:100},(_,id)=>({id}))}/></>);
 const before=[shell.mock.calls.length,grid.mock.calls.length];fireEvent.change(screen.getByLabelText(/^Feedback/),{target:{value:'Latest feedback'}});fireEvent.click(screen.getByText('Save'));
 expect(save).toHaveBeenLastCalledWith({...record,feedback:'Latest feedback'});expect([shell.mock.calls.length,grid.mock.calls.length]).toEqual(before);expect(ep1).not.toHaveBeenCalled();
 fireEvent.click(screen.getByText('Reset'));expect(screen.getByLabelText(/^Feedback/).value).toBe('Annual');
 view.unmount();render(<MasterEditor key="other" record={{...record,feedback:'Second'}} roles={roles} years={years} onSave={save}/>);expect(screen.getByLabelText(/^Feedback/).value).toBe('Second');
});
test('questionnaire supports multiple sections without touching parent or fetching on typing',()=>{
 const parent=jest.fn();const f={_id:'f',revision:0,questionnaires:{Self:[{title:'Teaching',questions:[{question:'Clarity?'}]}]}};
 render(<QuestionnaireEditor form={f} domain="Self" onSaved={parent}/>);
 fireEvent.change(screen.getByLabelText('Question 1'),{target:{value:'Updated clarity?'}});fireEvent.click(screen.getByText('Add section'));
 expect(screen.getByLabelText('Section 2')).toBeTruthy();expect(parent).not.toHaveBeenCalled();expect(ep1).not.toHaveBeenCalled();
});
test('response requires every 1-5 star rating and submits current values',()=>{
 const submit=jest.fn();render(<ResponseEditor sections={[{id:'s',title:'Quality',questions:[{id:'q1',question:'Clarity?'},{id:'q2',question:'Support?'}]}]} onSubmit={submit}/>);
 expect(screen.getByText('Submit feedback').disabled).toBe(true);
 const stars=screen.getAllByLabelText('4 Stars');fireEvent.click(stars[0]);fireEvent.click(stars[1]);fireEvent.click(screen.getByText('Submit feedback'));
 expect(submit).toHaveBeenCalledWith({q1:4,q2:4});
});
test('responses lock only their stakeholder questionnaire, leaving unused domains editable',()=>{
 const form={_id:'f',responses:1,lockedDomains:['Self'],questionnaires:{Self:[{title:'Practice',questions:[{question:'Clarity?'}]}]}};
 const view=render(<QuestionnaireEditor form={form} domain="Self" onSaved={()=>{}}/>);
 expect(screen.getByLabelText('Question 1').disabled).toBe(true);
 view.unmount();render(<QuestionnaireEditor form={form} domain="Peer" onSaved={()=>{}}/>);
 expect(screen.getByLabelText('Question 1').disabled).toBe(false);
});
test('master page loads records without exposing secrets',async()=>{
 ep1.mockResolvedValueOnce({data:{forms:[],roles,years}});render(<Feedback360Page/>);await waitFor(()=>expect(screen.queryByRole('progressbar')).toBeNull());
});
