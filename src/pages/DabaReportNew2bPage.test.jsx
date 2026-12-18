import React from 'react';
import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import DabaReportPage from './DabaReportPage';
import ep1 from '../api/ep1';
jest.mock('../api/ep1',()=>({get:jest.fn()}));
jest.mock('./global1',()=>({colid:42}));
jest.mock('./MenuPageShell',()=>({children})=><div>{children}</div>);
jest.mock('./ExaminationCenterSelect',()=>({onChange,pagePath})=><button onClick={()=>onChange({_id:'c1',centername:'Center A'})}>Select center {pagePath}</button>);
const options={exams:[{_id:'e1',academicyear:'2026-27',examcode:'E1',examname:'Final'}],courses:[{_id:'course1',program:'Science',programcode:'BSC',course:'Maths',coursecode:'M1'}]};
beforeEach(()=>{jest.clearAllMocks();ep1.get.mockImplementation(url=>Promise.resolve({data:url.endsWith('/options')?options:{institution:{},exam:{},course:{},rows:[{_id:'r1',regno:'R1',student:'Sample',photo:'https://example.com/photo.jpg'}]}}));});
const choose=(label,value)=>{fireEvent.mouseDown(screen.getByLabelText(label));fireEvent.click(screen.getByRole('option',{name:value,exact:true}));};
async function selectContext(){await waitFor(()=>expect(screen.getByLabelText('Academic year')).toBeEnabled());choose('Academic year','2026-27');await waitFor(()=>expect(screen.getByLabelText('Exam')).toBeEnabled());choose('Exam','Final (E1)');await waitFor(()=>expect(screen.getByLabelText('Program')).toBeEnabled());choose('Program','Science (BSC)');choose('Course','Maths (M1)');fireEvent.click(screen.getByText(/Select center/));}
test('new copy defaults All and sends selected eligibility; changing it clears stale print data',async()=>{
 render(<DabaReportPage new2b/>);await selectContext();expect(screen.getByText('All')).toBeInTheDocument();
 fireEvent.click(screen.getByText('Load sheet'));await waitFor(()=>expect(ep1.get).toHaveBeenCalledWith('/api/v2/conductexam/daba-report-2b/sheet',expect.objectContaining({params:expect.objectContaining({consider:'All',examcode:'E1',coursecode:'M1'})})));
 await screen.findByText('1 students | 1 print pages');expect(screen.getByRole('button',{name:'Print',exact:true})).toBeEnabled();
 choose('Consider','Admit Eligible');expect(screen.getByRole('button',{name:'Print',exact:true})).toBeDisabled();
 fireEvent.click(screen.getByText('Load sheet'));await waitFor(()=>expect(ep1.get).toHaveBeenLastCalledWith('/api/v2/conductexam/daba-report-2b/sheet',expect.objectContaining({params:expect.objectContaining({consider:'Admit Eligible'})})));
});
test('original DABA New 2 retains the original endpoint and has no Consider control',async()=>{
 render(<DabaReportPage new2/>);await selectContext();expect(screen.queryByLabelText('Consider')).not.toBeInTheDocument();
 fireEvent.click(screen.getByText('Load sheet'));await waitFor(()=>expect(ep1.get).toHaveBeenCalledWith('/api/v2/conductexam/daba-report/sheet',expect.objectContaining({params:expect.not.objectContaining({consider:expect.anything()})})));
});
test('New 2c uses original data matching and appends the summary in preview',async()=>{
 render(<DabaReportPage new2c/>);await selectContext();expect(screen.queryByLabelText('Consider')).not.toBeInTheDocument();
 expect(screen.getByText('Select center /conduct-exam-daba-report-new-2c')).toBeInTheDocument();
 fireEvent.click(screen.getByText('Load sheet'));
 await screen.findByText('1 students | 1 print pages');
 const frame=screen.getByTitle('Daba new 2c print preview');expect(frame.getAttribute('srcdoc')).toContain('Total students appeared:');expect(frame.getAttribute('srcdoc')).toContain('daba2c-summary-value">1</strong>');
 expect(ep1.get).toHaveBeenCalledWith('/api/v2/conductexam/daba-report/sheet',expect.objectContaining({params:expect.objectContaining({colid:42,examcode:'E1',coursecode:'M1'})}));
});
test('2c1 uses the 2b-style filter and recalculates the final summary from filtered rows',async()=>{
 ep1.get.mockImplementation((url,config)=>Promise.resolve({data:url.endsWith('/options')?options:{institution:{},exam:{},course:{},rows:Array.from({length:config.params.consider==='Admit Eligible'?1:3},(_,i)=>({_id:String(i),regno:'DUPLICATE',student:'Student '+i}))}}));
 render(<DabaReportPage new2c1/>);await selectContext();expect(screen.getByText('Select center /conduct-exam-daba-report-new-2c1')).toBeInTheDocument();
 fireEvent.click(screen.getByText('Load sheet'));await screen.findByText('3 students | 1 print pages');expect(screen.getByTitle('Daba new 2c1 print preview').getAttribute('srcdoc')).toContain('daba2c-summary-value">3</strong>');
 choose('Consider','Admit Eligible');expect(screen.queryByTitle('Daba new 2c1 print preview')).not.toBeInTheDocument();
 fireEvent.click(screen.getByText('Load sheet'));await screen.findByText('1 students | 1 print pages');expect(screen.getByTitle('Daba new 2c1 print preview').getAttribute('srcdoc')).toContain('daba2c-summary-value">1</strong>');
 expect(ep1.get).toHaveBeenLastCalledWith('/api/v2/conductexam/daba-report-2c1/sheet',expect.objectContaining({params:expect.objectContaining({consider:'Admit Eligible',programcode:'BSC',coursecode:'M1'})}));
});
