import React from 'react';
import {render,screen,fireEvent,waitFor} from '@testing-library/react';
import Page,{ScanPagesWorkspace} from './ScanPagesPage';
import ep1 from '../api/ep1';
import Shell from './MenuPageShell';
import PageList from './ScanPageList';
import {createScanPdf,scanSource} from '../utils/scanPages';
jest.mock('../api/ep1',()=>({get:jest.fn(),post:jest.fn()}));
jest.mock('./global1',()=>({colid:42,user:'staff@test',token:'token'}));
jest.mock('./MenuPageShell',()=>jest.fn(({children})=><div>{children}</div>));
jest.mock('./ScanCamera',()=>({onCapture})=><button onClick={()=>onCapture(new Blob(['image']))}>Capture page</button>);
jest.mock('./ScanPageEditor',()=>({page,onSave,onClose})=><div role="dialog"><button onClick={()=>onSave(page)}>Save page</button><button onClick={onClose}>Cancel edit</button></div>);
jest.mock('./ScanPageList',()=>jest.fn());
jest.mock('../utils/scanPages',()=>({...jest.requireActual('../utils/scanPages'),scanSource:jest.fn(),createScanPdf:jest.fn(),releaseScanPage:jest.fn()}));
beforeEach(()=>{
 Shell.mockImplementation(({children})=><div>{children}</div>);PageList.mockImplementation(({pages})=><div>{pages.length} queued pages</div>);
 ep1.get.mockResolvedValue({data:[{_id:'aws1',name:'Campus AWS',type:'AWS'}]});ep1.post.mockResolvedValue({data:{url:'https://bucket.example/scan.pdf'}});
 scanSource.mockResolvedValue({id:'p1',source:new Blob(['image']),sourceUrl:'blob:source',previewUrl:'blob:source',blob:new Blob(['image']),width:800,height:1000,edit:{rotation:0,crop:{x:0,y:0,width:1,height:1},mode:'colour'}});
 createScanPdf.mockResolvedValue(new Blob(['pdf'],{type:'application/pdf'}));URL.createObjectURL=jest.fn(()=> 'blob:preview');URL.revokeObjectURL=jest.fn();jest.spyOn(HTMLAnchorElement.prototype,'click').mockImplementation(()=>{});
});
afterEach(()=>jest.restoreAllMocks());
async function capture(){fireEvent.click(screen.getByRole('button',{name:'Capture page'}));await screen.findByRole('dialog');fireEvent.click(screen.getByRole('button',{name:'Save page'}));await screen.findByText('1 queued pages');}
test('filename typing leaves populated queue and shell unchanged, and download uses the latest name',async()=>{
 render(<Page/>);await capture();const renders=PageList.mock.calls.length,shellRenders=Shell.mock.calls.length,calls=ep1.get.mock.calls.length;
 fireEvent.change(screen.getByLabelText('PDF filename'),{target:{value:'My Document'}});expect(PageList.mock.calls.length).toBe(renders);expect(Shell.mock.calls.length).toBe(shellRenders);expect(ep1.get.mock.calls.length).toBe(calls);
 fireEvent.click(screen.getByRole('button',{name:'Download PDF'}));await waitFor(()=>expect(createScanPdf).toHaveBeenCalledWith(expect.any(Array),'My Document.pdf','a4',expect.any(Function)));expect(ep1.post).not.toHaveBeenCalled();
});
test('AWS sends generated PDF through the existing scoped upload API; add configuration opens embedded modal',async()=>{
 render(<Page/>);await capture();fireEvent.mouseDown(screen.getByRole('combobox',{name:'AWS configuration'}));fireEvent.click(await screen.findByRole('option',{name:'Campus AWS'}));
 fireEvent.change(screen.getByLabelText('PDF filename'),{target:{value:'Campus scan'}});fireEvent.click(screen.getByRole('button',{name:'Upload to AWS'}));await waitFor(()=>expect(ep1.post).toHaveBeenCalled());
 const [url,body]=ep1.post.mock.calls[0];expect(url).toBe('/api/v2/aws-file-library/upload');expect(body.get('colid')).toBe('42');expect(body.get('file').name).toBe('Campus scan.pdf');expect(body.get('file').type).toBe('application/pdf');expect(body.get('awsconfigid')).toBe('aws1');
 await screen.findByRole('link',{name:'Open PDF'});fireEvent.mouseDown(screen.getByRole('combobox',{name:'AWS configuration'}));fireEvent.click(await screen.findByRole('option',{name:'+ Add AWS configuration'}));expect(screen.getByTitle('AWS configuration')).toHaveAttribute('src','/awsconfigcrudpage?embedded=1');
});
test('automatic captures append without editor, support drag/delete, and export final page order',async()=>{
 const ActualList=jest.requireActual('./ScanPageList').default;
 PageList.mockImplementation(props=><ActualList {...props}/>);
 let number=0;scanSource.mockImplementation(async()=>{const id='auto'+(++number);return {id,sourceUrl:'blob:'+id,previewUrl:'blob:'+id,blob:new Blob([id]),width:800,height:1000};});
 const Camera=({onCapture,pageCount,currentPage})=><><button onClick={()=>onCapture(new Blob(['camera']),{automatic:true})}>Auto capture</button><span>{pageCount} added, current {currentPage}</span></>;
 render(<ScanPagesWorkspace automatic CameraComponent={Camera}/>);
 for(let n=1;n<=3;n++){fireEvent.click(screen.getByText('Auto capture'));await screen.findByText(`${n} added, current ${n}`);}
 expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
 const payload={},transfer={setData:(key,value)=>{payload[key]=value;},getData:key=>payload[key]};
 const first=screen.getByRole('group',{name:'Document page 1'}),third=screen.getByRole('group',{name:'Document page 3'});
 fireEvent.dragStart(first,{dataTransfer:transfer});fireEvent.dragOver(third,{dataTransfer:transfer});fireEvent.drop(third,{dataTransfer:transfer});
 expect(screen.getByRole('group',{name:'Document page 1'})).toHaveAttribute('data-page-id','auto2');
 fireEvent.click(screen.getByRole('button',{name:'Delete page 2'}));await screen.findByText('2 added, current 2');
 const listRenders=PageList.mock.calls.length;fireEvent.change(screen.getByLabelText('PDF filename'),{target:{value:'Final order'}});expect(PageList).toHaveBeenCalledTimes(listRenders);
 fireEvent.click(screen.getByRole('button',{name:'Download PDF'}));await waitFor(()=>expect(createScanPdf).toHaveBeenCalled());
 expect(createScanPdf.mock.calls.at(-1)[0].map(p=>p.id)).toEqual(['auto2','auto1']);
});
