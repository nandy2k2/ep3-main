import React from 'react';
import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import NoDuesPage,{RequestEditor,ReviewEditor,SearchFilters} from './NoDuesPages';
import {certificateHtml,certificateStyles} from './noDuesCertificate';
import ep1 from '../api/ep1';
import {studentMenuFlatItems} from './studentMenuData';
jest.mock('../api/ep1',()=>jest.fn());
jest.mock('./MenuPageShell',()=>({children})=><div>{children}</div>);
jest.mock('recharts',()=>({}));
beforeEach(()=>ep1.mockReset());
test('request typing is isolated from populated grid/navigation and submit reads latest draft; existing pending requests lock',()=>{
 const menu=jest.fn(()=>null),grid=jest.fn(()=>null),Menu=React.memo(menu),Results=React.memo(grid),submit=jest.fn();
 const view=render(<><Menu/><RequestEditor year="2026" onSubmit={submit}/><Results rows={Array.from({length:100},(_,id)=>({id}))}/></>);
 const before=[menu.mock.calls.length,grid.mock.calls.length];
 fireEvent.change(screen.getByLabelText('Request reason (optional)'),{target:{value:'Completing my studies'}});fireEvent.click(screen.getByText('Request no dues certificate'));
 expect(submit).toHaveBeenCalledWith({academicyear:'2026',reason:'Completing my studies'});expect([menu.mock.calls.length,grid.mock.calls.length]).toEqual(before);expect(ep1).not.toHaveBeenCalled();
 view.unmount();render(<RequestEditor year="2026" row={{status:'Pending',reason:'Submitted'}} onSubmit={submit}/>);
 expect(screen.getByLabelText('Request reason (optional)').disabled).toBe(true);expect(screen.getByText('Request no dues certificate').disabled).toBe(true);
});
test('new year/editor key resets request state and rejected application submits a revision-checked resubmission',()=>{
 const submit=jest.fn(),confirm=jest.spyOn(window,'confirm').mockReturnValue(true),view=render(<RequestEditor key="2025" year="2025" onSubmit={submit}/>);
 fireEvent.change(screen.getByLabelText('Request reason (optional)'),{target:{value:'Old reason'}});
 view.rerender(<RequestEditor key="2026" year="2026" row={{_id:'app',revision:2,status:'Rejected',reason:'Resolved'}} onSubmit={submit}/>);
 expect(screen.getByLabelText('Request reason (optional)').value).toBe('Resolved');fireEvent.click(screen.getByText('Resubmit clearance request'));
 expect(submit).toHaveBeenCalledWith({academicyear:'2026',reason:'Resolved',id:'app',revision:2});confirm.mockRestore();
});
test('review notes stay local, rejection needs comments and latest comment is passed to approval',()=>{
 const save=jest.fn(),confirm=jest.spyOn(window,'confirm').mockReturnValue(true);render(<ReviewEditor onSave={save}/>);
 expect(screen.getByText('Reject clearance').disabled).toBe(true);
 fireEvent.change(screen.getByLabelText('Clearance comments'),{target:{value:'All verified'}});
 fireEvent.click(screen.getByText('Approve clearance'));expect(save).toHaveBeenCalledWith('Approved','All verified');
 fireEvent.click(screen.getByText('Reject clearance'));expect(save).toHaveBeenLastCalledWith('Rejected','All verified');expect(ep1).not.toHaveBeenCalled();confirm.mockRestore();
});
test('searchable year/filters and date range load only on explicit action; reset clears values',()=>{
 const load=jest.fn();render(<SearchFilters years={['2026']} options={{programcode:['BSC']}} onLoad={load}/>);
 expect(screen.getByText('Load applications').disabled).toBe(true);
 fireEvent.mouseDown(screen.getByLabelText('Academic year'));fireEvent.click(screen.getByRole('option',{name:'2026'}));
 fireEvent.click(screen.getByText('Add filter'));fireEvent.mouseDown(screen.getByLabelText('Filter values'));fireEvent.click(screen.getByRole('option',{name:'BSC'}));
 fireEvent.change(screen.getByLabelText('Submitted from'),{target:{value:'2026-12-01'}});fireEvent.change(screen.getByLabelText('Submitted to'),{target:{value:'2026-12-13'}});
 expect(ep1).not.toHaveBeenCalled();fireEvent.click(screen.getByText('Load applications'));
 expect(load).toHaveBeenCalledWith({academicyear:'2026',filters:[{field:'programcode',values:['BSC']}],from:'2026-12-01',to:'2026-12-13'});
 fireEvent.click(screen.getByText('Reset filters'));expect(screen.getByText('Load applications').disabled).toBe(true);expect(screen.getByLabelText('Submitted from').value).toBe('');
});
const approved={_id:'app',status:'Approved',student:'<script>alert(1)</script>',regno:'R1',academicyear:'2026',program:'Science',programcode:'BSC',semester:'6',stages:Object.fromEntries(['fees','library','hostel','hod'].map(s=>[s,{status:'Approved',reviewer:'Officer',date:'2026-12-13T05:00:00Z'}])),certificate:{number:'NDC-1',issuedat:'2026-12-13T05:00:00Z',institutionname:'Example College',address:'Campus',logolink:'https://files.test/logo.png'}};
test('certificate includes institutional identity, all departmental approvals, escapes HTML and blocks partial approval',()=>{
 const html=certificateHtml(approved);expect(html).toContain('Example College');expect(html).toContain('Campus');expect(html).toContain('Institution logo');expect(html).toContain('&lt;script&gt;');expect(html).not.toContain('<script>');expect(html).toContain('Head of Department');expect(html).toContain('electronically generated');expect(certificateStyles).toContain('size:A4 portrait');
 expect(()=>certificateHtml({...approved,stages:{...approved.stages,fees:{status:'Pending'}}})).toThrow();
 expect(certificateHtml({...approved,certificate:{...approved.certificate,logolink:'bad:link'}})).not.toContain('<img');
});
test('student catalog exposes request and certificate pages in No Dues Certificate group',()=>{
 for(const path of ['/student-no-dues','/student-no-dues-certificates'])expect(studentMenuFlatItems.find(r=>r.path===path)?.menugroup).toBe('No Dues Certificate');
 expect(studentMenuFlatItems.some(r=>r.path==='/no-dues-fees')).toBe(false);
});
test('student page loads own request endpoint without preloading department financial records',async()=>{
 ep1.mockResolvedValue({data:{student:{name:'Student',regno:'R1'},years:['2026'],rows:[]}});
 render(<NoDuesPage page="student"/>);await waitFor(()=>expect(screen.queryByRole('progressbar')).toBeNull());
 expect(ep1).toHaveBeenCalledTimes(1);expect(ep1.mock.calls[0][0].url).toBe('/api/v2/no-dues/mine');
});
