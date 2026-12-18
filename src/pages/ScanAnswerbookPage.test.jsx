import React from 'react';
import {render,screen,fireEvent,waitFor} from '@testing-library/react';
import Page from './ScanAnswerbookPage';
import ep1 from '../api/ep1';
import Shell from './MenuPageShell';
import {DataGrid} from '@mui/x-data-grid';
import {ScanPagesWorkspace} from './ScanPagesPage';
jest.mock('../api/ep1',()=>({get:jest.fn(),post:jest.fn()}));
jest.mock('./MenuPageShell',()=>jest.fn(({children})=><div>{children}</div>));
jest.mock('@mui/x-data-grid',()=>({GridToolbar:()=>null,DataGrid:jest.fn()}));
jest.mock('./ScanPagesPage',()=>({ScanPagesWorkspace:jest.fn(({onUploaded})=><button onClick={()=>onUploaded({url:'https://example.com/scanned.pdf'})}>Upload scanned PDF</button>)}));
jest.mock('./global1',()=>({colid:42,user:'staff@test',token:'mock'}));
const row={_id:'111111111111111111111111',academicyear:'2026-27',exam:'Final',examcode:'E1',program:'Pharmacy',programcode:'P1',course:'Chemistry',coursecode:'C1',student:'Student One',regno:'R1',shortbarcode:'00123',semester:'1',answerbooklink:''};
const options={years:['2026-27'],exams:[{examname:'Final',examcode:'E1'}],programs:[{program:'Pharmacy',programcode:'P1'}],courses:[{course:'Chemistry',coursecode:'C1'}]};
beforeEach(()=>{
 ScanPagesWorkspace.mockImplementation(({onUploaded})=><button onClick={()=>onUploaded({url:'https://example.com/scanned.pdf'})}>Upload scanned PDF</button>);
 Shell.mockImplementation(({children})=><div>{children}</div>);DataGrid.mockImplementation(({rows,columns})=>{const view=columns[0].renderCell;return <div>{rows.map(row=><div key={row._id}>{row.regno}{view({row})}</div>)}</div>;});
 ep1.get.mockImplementation(url=>Promise.resolve({data:url.endsWith('/options')?options:url.endsWith('/lookup')?{rows:[row]}:[{_id:'aws1',name:'Campus AWS'}]}));
 ep1.post.mockImplementation((url,body)=>Promise.resolve({data:url.endsWith('/upload')?{url:'https://example.com/upload.pdf'}:{row:{...row,answerbooklink:body.answerbooklink}}}));
});
async function select(label,text){fireEvent.mouseDown(screen.getByRole('combobox',{name:label}));fireEvent.click(await screen.findByRole('option',{name:text}));await waitFor(()=>expect(screen.getByRole('combobox',{name:label})).not.toBeDisabled());}
async function prepare(automatic=false){render(<Page automatic={automatic}/>);await waitFor(()=>expect(screen.getByRole('combobox',{name:'Academic year'})).not.toBeDisabled());await select('Academic year','2026-27');await select('Exam','Final (E1)');await select('Program','Pharmacy (P1)');await select('Course','Chemistry (C1)');fireEvent.change(screen.getByLabelText('Shortcode'),{target:{value:'00123'}});fireEvent.click(screen.getByRole('button',{name:'Load answerbook entry'}));await screen.findByText('Student One (R1)');}
test('master cascades auto-select codes and exact lookup preserves barcode zeroes',async()=>{
 await prepare();expect(screen.getByLabelText('Exam code').value).toBe('E1');expect(screen.getByLabelText('Program code').value).toBe('P1');expect(screen.getByLabelText('Course code').value).toBe('C1');
 expect(ep1.get).toHaveBeenCalledWith('/api/v2/conductexam/scan-answerbook/lookup',expect.objectContaining({params:{academicyear:'2026-27',examcode:'E1',programcode:'P1',coursecode:'C1',shortbarcode:'00123',regno:'',mongodbid:''}}));
});
test('link and identifier typing are isolated, and Save consumes the latest link for the selected row',async()=>{
 await prepare();const shellCalls=Shell.mock.calls.length,requests=ep1.get.mock.calls.length;
 fireEvent.change(screen.getByLabelText('Answerbook link'),{target:{value:'https://example.com/new.pdf'}});expect(Shell.mock.calls.length).toBe(shellCalls);expect(ep1.get.mock.calls.length).toBe(requests);
 fireEvent.change(screen.getByLabelText('Regno'),{target:{value:'R2'}});expect(ep1.get.mock.calls.length).toBe(requests);expect(Shell.mock.calls.length).toBe(shellCalls);expect(screen.getByLabelText('Shortcode').value).toBe('');
 fireEvent.click(screen.getByRole('button',{name:'Save link'}));await waitFor(()=>expect(ep1.post).toHaveBeenCalledWith('/api/v2/conductexam/scan-answerbook/link',expect.objectContaining({id:row._id,coursecode:'C1',expectedLink:'',answerbooklink:'https://example.com/new.pdf'}),expect.anything()));await screen.findByRole('link',{name:'Current answerbook'});
});
test('manual file upload uses existing AWS API and then saves its URL',async()=>{
 await prepare();await select('AWS configuration','Campus AWS');fireEvent.change(screen.getByLabelText('Choose answerbook'),{target:{files:[new File(['PDF'],'book.pdf',{type:'application/pdf'})]}});fireEvent.click(screen.getByRole('button',{name:'Upload and save'}));
 await waitFor(()=>expect(ep1.post).toHaveBeenCalledWith('/api/v2/conductexam/scan-answerbook/link',expect.objectContaining({answerbooklink:'https://example.com/upload.pdf'}),expect.anything()));
 const body=ep1.post.mock.calls.find(([url])=>url.endsWith('/upload'))[1];expect(body.get('colid')).toBe('42');expect(body.get('awsconfigid')).toBe('aws1');
});
test('webcam callback saves to the selected examroll and prompts before replacing an existing link',async()=>{
 ep1.get.mockImplementation(url=>Promise.resolve({data:url.endsWith('/options')?options:url.endsWith('/lookup')?{rows:[{...row,answerbooklink:'https://example.com/old.pdf'}]}:[]}));
 await prepare();fireEvent.click(screen.getByRole('button',{name:'Scan with webcam'}));fireEvent.click(await screen.findByRole('button',{name:'Upload scanned PDF'}));await screen.findByText('Replace existing answerbook?');expect(ep1.post).not.toHaveBeenCalled();fireEvent.click(screen.getByRole('button',{name:'Replace answerbook'}));
 await waitFor(()=>expect(ep1.post).toHaveBeenCalledWith('/api/v2/conductexam/scan-answerbook/link',expect.objectContaining({id:row._id,expectedLink:'https://example.com/old.pdf',answerbooklink:'https://example.com/scanned.pdf'}),expect.anything()));
});
test('ambiguous regno matches require an explicit row selection',async()=>{
 ep1.get.mockImplementation(url=>Promise.resolve({data:url.endsWith('/options')?options:url.endsWith('/lookup')?{rows:[row,{...row,_id:'222222222222222222222222',semester:'2'}]}:[]}));
 render(<Page/>);await waitFor(()=>expect(screen.getByRole('combobox',{name:'Academic year'})).not.toBeDisabled());await select('Academic year','2026-27');await select('Exam','Final (E1)');await select('Program','Pharmacy (P1)');await select('Course','Chemistry (C1)');fireEvent.change(screen.getByLabelText('Regno'),{target:{value:'R1'}});fireEvent.click(screen.getByRole('button',{name:'Load answerbook entry'}));
 await screen.findAllByRole('button',{name:'Select',exact:true});expect(screen.queryByLabelText('Answerbook link')).toBeNull();fireEvent.click(screen.getAllByRole('button',{name:'Select',exact:true})[1]);await screen.findByLabelText('Answerbook link');expect(ep1.post).not.toHaveBeenCalled();
});
test('automatic copy has its own endpoints and enables the automatic camera while retaining the same AWS/link flow',async()=>{
 await prepare(true);expect(ep1.get).toHaveBeenCalledWith('/api/v2/conductexam/scan-answerbook-auto/lookup',expect.anything());
 fireEvent.click(screen.getByRole('button',{name:'Scan with webcam'}));await screen.findByRole('button',{name:'Upload scanned PDF'});
 expect(ScanPagesWorkspace).toHaveBeenLastCalledWith(expect.objectContaining({automatic:true,CameraComponent:expect.anything()}),expect.anything());
 fireEvent.click(screen.getByRole('button',{name:'Upload scanned PDF'}));await waitFor(()=>expect(ep1.post).toHaveBeenCalledWith('/api/v2/conductexam/scan-answerbook-auto/link',expect.objectContaining({id:row._id,answerbooklink:'https://example.com/scanned.pdf'}),expect.anything()));
});
