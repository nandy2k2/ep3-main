import React from 'react';
import {render,screen,fireEvent,waitFor,act} from '@testing-library/react';
import HrAppraisalPage,{CycleEditor,Questionnaire,SelfEditor,FilterPanel} from './HrAppraisalPages';
import {Documents} from './HrAppraisalControls';
import {incrementLetters,incrementLetterStyles} from './hrIncrementLetter';
import ep1 from '../api/ep1';
jest.mock('../api/ep1',()=>jest.fn());
jest.mock('./MenuPageShell',()=>({children})=><div>{children}</div>);
jest.mock('recharts',()=>({}));
beforeEach(()=>ep1.mockReset());
test('cycle typing is isolated from a populated result grid and menu, saves latest values, supports reset and edit',()=>{
 const menu=jest.fn(()=>null),grid=jest.fn(()=>null),save=jest.fn(),Menu=React.memo(menu),Grid=React.memo(grid),record={name:'Annual',academicyear:'2026',roles:['Faculty'],active:'Yes'};
 const view=render(<><Menu/><CycleEditor record={record} setup={{years:['2026'],roles:['Faculty']}} onSave={save}/><Grid rows={Array.from({length:100},(_,id)=>({id}))}/></>);
 const before=[menu.mock.calls.length,grid.mock.calls.length];
 fireEvent.change(screen.getByLabelText(/^Cycle name/),{target:{value:'Latest annual'}});
 fireEvent.click(screen.getByText('Save cycle'));expect(save).toHaveBeenCalledWith({...record,name:'Latest annual',id:undefined});
 expect([menu.mock.calls.length,grid.mock.calls.length]).toEqual(before);expect(ep1).not.toHaveBeenCalled();
 fireEvent.click(screen.getByText('Reset'));expect(screen.getByLabelText(/^Cycle name/).value).toBe('Annual');
 view.unmount();render(<CycleEditor record={{...record,name:'Edited cycle'}} setup={{years:['2026'],roles:['Faculty']}} onSave={save}/>);
 expect(screen.getByLabelText(/^Cycle name/).value).toBe('Edited cycle');
});
test('questionnaire saves latest section and question without unrelated requests',()=>{
 const save=jest.fn();render(<Questionnaire config={{sections:[]}} onSave={save}/>);
 fireEvent.change(screen.getByLabelText('Section 1'),{target:{value:'Teaching'}});
 fireEvent.change(screen.getByLabelText('Question 1'),{target:{value:'Describe outcomes'}});
 fireEvent.click(screen.getByText('Save questionnaire'));
 expect(save.mock.calls[0][0].sections[0].questions[0].question).toBe('Describe outcomes');
 expect(ep1).not.toHaveBeenCalled();
});
const sections=[{id:'0',title:'Teaching',questions:[{id:'0:0',question:'Contribution',type:'Description',maxscore:10,required:true}]}];
const config={revision:3,sections,startdate:'2000-01-01',enddate:'2099-01-01'},cycle={active:'Yes'};
test('self form keeps existing answers after dates/workflow changes, draft saves newest data and approved form is locked',()=>{
 const save=jest.fn(),row={status:'Draft',configrevision:2,sections,answers:[{questionid:'0:0',value:'Previous',selfscore:7,documents:[]}]};
 const view=render(<SelfEditor config={config} cycle={cycle} row={row} onSave={save}/>);
 expect(screen.getByLabelText('Response').value).toBe('Previous');
 fireEvent.change(screen.getByLabelText('Response'),{target:{value:'Improved contribution'}});
 fireEvent.change(screen.getByLabelText('Self score / 10'),{target:{value:'8'}});
 fireEvent.click(screen.getByText('Save draft'));
 expect(save).toHaveBeenCalledWith([{questionid:'0:0',value:'Improved contribution',selfscore:'8',documents:[]}],false);
 expect(ep1).not.toHaveBeenCalled();view.unmount();
 render(<SelfEditor config={config} cycle={cycle} row={{...row,status:'Approved'}} onSave={save}/>);
 expect(screen.getByLabelText('Response').disabled).toBe(true);expect(screen.queryByText('Submit appraisal')).toBeNull();
});
test('self form cannot save outside configured dates',()=>{
 render(<SelfEditor config={{...config,enddate:'2000-01-02'}} cycle={cycle} onSave={()=>{}}/>);
 expect(screen.getByText('Save draft').disabled).toBe(true);expect(screen.getByText('Submit appraisal').disabled).toBe(true);
 expect(screen.getByText(/Self appraisal dates/).textContent).toContain('closed');
});
test('saving waits for evidence upload and retains its result',async()=>{
 let resolve;ep1.mockImplementation(()=>new Promise(r=>{resolve=r;}));
 const save=jest.fn();render(<SelfEditor config={config} cycle={cycle} onSave={save}/>);
 const input=screen.getByLabelText('Upload evidence files');
 fireEvent.change(input,{target:{files:[new File(['test'],'proof.pdf',{type:'application/pdf'})]}});
 expect(screen.getByText('Save draft').disabled).toBe(true);
 await act(async()=>resolve({data:{name:'proof.pdf',url:'https://files.test/proof.pdf'}}));
 await waitFor(()=>expect(screen.getByText('Save draft').disabled).toBe(false));
 fireEvent.click(screen.getByText('Save draft'));expect(save.mock.calls[0][0][0].documents[0].name).toBe('proof.pdf');
});
test('link evidence uses only HTTP or HTTPS',()=>{
 const save=jest.fn();render(<Documents value={[]} onChange={save}/>);
 fireEvent.change(screen.getByLabelText('Supporting document link'),{target:{value:'javascript:alert(1)'}});
 fireEvent.click(screen.getByText('Add link'));expect(save).not.toHaveBeenCalled();
 expect(screen.getByText('Enter a valid HTTP or HTTPS link')).toBeTruthy();
});
test('dynamic filters only fetch on explicit load and include current selections',()=>{
 const load=jest.fn();render(<FilterPanel options={{institution:['College']}} onLoad={load}/>);
 fireEvent.click(screen.getByText('Add filter'));
 fireEvent.mouseDown(screen.getByLabelText('Filter field'));fireEvent.click(screen.getByRole('option',{name:'Institution'}));
 fireEvent.mouseDown(screen.getByLabelText('Values'));fireEvent.click(screen.getByRole('option',{name:'College'}));
 fireEvent.click(document.body);fireEvent.click(screen.getByText('Load report'));
 expect(load).toHaveBeenCalledWith({filters:[{field:'institution',values:['College']}]});expect(ep1).not.toHaveBeenCalled();
});
test('increment letters escape data and separate each employee on print pages',()=>{
 const row={_id:'i',name:'<script>alert(1)</script>',email:'a@test',percentage:10,effectivedate:'2026-12-20',components:[{component:'Basic',type:'Earning',before:100,after:110,increase:10}],before:100,after:110,increase:10,status:'Scheduled'};
 const html=incrementLetters({rows:[row,{...row,_id:'i2'}],institution:{institutionname:'College',address:'Campus',logolink:'javascript:alert(1)'}});
 expect(html.match(/<article>/g)).toHaveLength(2);expect(html).not.toContain('<script>');expect(html).toContain('&lt;script&gt;');
 expect(html).toContain('20 December 2026');expect(html).toContain('110.00');expect(html).not.toContain('<img');
 expect(incrementLetterStyles).toContain('size:A4 portrait');expect(incrementLetterStyles).toContain('break-after:page');
});
test('questionnaire selection cascades academic year then cycle then role and clears dependent fields',async()=>{
 const cycles=[{_id:'one',name:'Annual 2026',academicyear:'2026',roles:['Faculty']},{_id:'two',name:'Annual 2025',academicyear:'2025',roles:['Staff']}];
 ep1.mockImplementation(async r=>({data:r.url.endsWith('/setup')?{cycles,years:['2026','2025'],roles:['Faculty','Staff']}:{sections:[],approvers:[],revision:0}}));
 render(<HrAppraisalPage page="questions"/>);
 await waitFor(()=>expect(ep1).toHaveBeenCalled());
 expect(screen.getByLabelText('Appraisal cycle').disabled).toBe(true);expect(screen.getByLabelText('Role').disabled).toBe(true);
 fireEvent.mouseDown(screen.getByLabelText('Academic year'));fireEvent.click(screen.getByRole('option',{name:'2026',exact:true}));
 fireEvent.mouseDown(screen.getByLabelText('Appraisal cycle'));expect(screen.queryByRole('option',{name:'Annual 2025'})).toBeNull();fireEvent.click(screen.getByRole('option',{name:'Annual 2026'}));
 fireEvent.mouseDown(screen.getByLabelText('Role'));fireEvent.click(screen.getByRole('option',{name:'Faculty'}));await screen.findByText('Generate appraisal questions');
 fireEvent.mouseDown(screen.getByLabelText('Academic year'));fireEvent.click(screen.getByRole('option',{name:'2025',exact:true}));
 expect(screen.getByLabelText('Appraisal cycle').value).toBe('');expect(screen.getByLabelText('Role').disabled).toBe(true);expect(screen.queryByText('Generate appraisal questions')).toBeNull();
 fireEvent.mouseDown(screen.getByLabelText('Appraisal cycle'));expect(screen.queryByRole('option',{name:'Annual 2026'})).toBeNull();expect(screen.getByRole('option',{name:'Annual 2025'})).toBeTruthy();
});
test('AI prompt typing is isolated, generation uses selected model and appends draft sections without autosaving',async()=>{
 let resolve;ep1.mockImplementation(()=>new Promise(r=>{resolve=r;}));const save=jest.fn(),menu=jest.fn(()=>null),grid=jest.fn(()=>null),Menu=React.memo(menu),Results=React.memo(grid);
 const config={sections:[{title:'Manual section',questions:[{question:'Manual question',type:'Description',maxscore:5,required:true}]}]};
 render(<><Menu/><Questionnaire config={config} context={{cycleid:'one',academicyear:'2026',role:'Faculty'}} onSave={save}/><Results rows={Array.from({length:100},(_,id)=>({id}))}/></>);
 const before=[menu.mock.calls.length,grid.mock.calls.length];fireEvent.change(screen.getByLabelText('Additional AI prompt (optional)'),{target:{value:'Focus on research output'}});
 fireEvent.mouseDown(screen.getByLabelText('AI provider'));fireEvent.click(screen.getByRole('option',{name:'Claude'}));
 fireEvent.change(screen.getByLabelText('AI model'),{target:{value:'custom-model'}});
 expect([menu.mock.calls.length,grid.mock.calls.length]).toEqual(before);expect(ep1).not.toHaveBeenCalled();
 fireEvent.click(screen.getByText('Generate appraisal questions'));expect(screen.getByText('Save questionnaire').disabled).toBe(true);
 expect(ep1.mock.calls[0][0]).toMatchObject({url:'/api/v2/hr-appraisal/config/ai',data:{cycleid:'one',academicyear:'2026',role:'Faculty',provider:'Claude',model:'custom-model',prompt:'Focus on research output'}});
 await act(async()=>resolve({data:{sections:[{title:'AI section',questions:[{question:'Generated question',type:'Rating',maxscore:5,required:true}]}]}}));
 expect(screen.getByLabelText('Section 2').value).toBe('AI section');expect(save).not.toHaveBeenCalled();
 fireEvent.click(screen.getByText('Save questionnaire'));expect(save.mock.calls[0][0].sections).toHaveLength(2);expect(save.mock.calls[0][0].sections[0].questions[0].question).toBe('Manual question');
});
