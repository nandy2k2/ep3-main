import React from 'react';
import {fireEvent,render,screen} from '@testing-library/react';
import {ActionEditor,RecordEditor,WorkflowEditor} from './HrManagementPages';
import {dateValue,FilterEditor} from './HrManagementControls';
import {certificatesHtml} from './hrEmployeeCertificate';
jest.mock('./MenuPageShell',()=>({children})=><div>{children}</div>);
jest.mock('../api/ep1',()=>jest.fn());
test('workflow editing saves latest text and reset restores original without parent renders',()=>{
 const save=jest.fn(),record={name:'Original',levels:[{userid:'a',name:'A',email:'a@test',title:'HR'}]};
 render(<WorkflowEditor record={record} options={{roles:[],institutions:[],departments:[]}} onSave={save}/>);
 fireEvent.change(screen.getByLabelText(/Workflow name/),{target:{value:'Latest workflow'}});
 fireEvent.click(screen.getByText('Save workflow'));expect(save.mock.calls[0][0].name).toBe('Latest workflow');
 fireEvent.click(screen.getByText('Reset'));expect(screen.getByLabelText(/Workflow name/)).toHaveValue('Original');
});
test('filters load explicitly and retain latest query',()=>{
 const load=jest.fn();render(<FilterEditor fields={['name']} employeeMode onLoad={load}/>);
 fireEvent.change(screen.getByLabelText('Search name or email'),{target:{value:'Employee latest'}});expect(load).not.toHaveBeenCalled();
 fireEvent.click(screen.getByText('Load employees'));expect(load).toHaveBeenCalledWith({filters:[],search:'Employee latest'});
});
test('clarification and rejection require details and submit latest values',()=>{
 jest.spyOn(window,'confirm').mockReturnValue(true);const save=jest.fn();
 const {unmount}=render(<ActionEditor mode="clarify" view="discMine" onSave={save}/>);
 expect(screen.getByText('Submit clarification')).toBeDisabled();fireEvent.change(screen.getByLabelText('Employee clarification'),{target:{value:'My latest explanation'}});
 fireEvent.click(screen.getByText('Submit clarification'));expect(save.mock.calls[0][0].text).toBe('My latest explanation');unmount();
 render(<ActionEditor mode="review" onSave={save}/>);expect(screen.getByText('Reject')).toBeDisabled();
 fireEvent.change(screen.getByLabelText('Approval comments'),{target:{value:'Reason'}});fireEvent.click(screen.getByText('Reject'));expect(save.mock.calls.at(-1)[0].decision).toBe('Rejected');window.confirm.mockRestore();
});
test('India datetime inputs preserve seconds',()=>expect(dateValue('2026-12-13T10:20:30')).toBe('2026-12-13T04:50:30.000Z'));
test('service editor saves only explicit latest fields and reset keeps original evidence',()=>{
 const save=jest.fn(),record={_id:'service',revision:3,title:'Original record',details:'Original details',eventdate:'2026-12-13T04:50:30Z',documents:[{url:'https://files.test/original.pdf',name:'Original file'}]};
 render(<RecordEditor service employee={{_id:'employee',name:'Employee',email:'employee@test'}} record={record} onSave={save}/>);
 fireEvent.change(screen.getByLabelText(/Title/),{target:{value:'Updated title'}});fireEvent.change(screen.getByLabelText(/Service record details/),{target:{value:'Updated details'}});expect(save).not.toHaveBeenCalled();
 fireEvent.click(screen.getByText('Save service record'));expect(save.mock.calls[0][0]).toMatchObject({id:'service',revision:3,title:'Updated title',details:'Updated details',documents:record.documents});
 fireEvent.click(screen.getByText('Reset'));expect(screen.getByLabelText(/Title/)).toHaveValue('Original record');expect(screen.getByText('Original file')).toBeVisible();
});
test('certificate escapes employee data and requires all approval history',()=>{
 const row={kind:'NoDues',status:'Approved',employee:'<script>alert(1)</script>',attempt:1,certificate:{number:'CERT',institutionname:'College',issuedat:'2026-12-13T00:00:00Z'},levels:[{userid:'a',title:'HR'}],history:[{attempt:1,event:'Reviewed',decision:'Approved',level:1,actorid:'a',actor:'Manager',date:'2026-12-13T00:00:00Z'}]};
 const html=certificatesHtml([row]);expect(html).toContain('&lt;script&gt;');expect(html).not.toContain('<script>');expect(()=>certificatesHtml([{...row,history:[]}])).toThrow();expect(()=>certificatesHtml([{...row,status:'Pending approval'}])).toThrow();
});
