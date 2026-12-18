import React from 'react';
import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import * as XLSX from 'xlsx';
import ep1 from '../api/ep1';
import Shell from './MenuPageShell';
import {DataGrid} from '@mui/x-data-grid';
import Page,{MessageTemplateEditor,TEMPLATE_HEADERS} from './MessageTemplatesPage';
jest.mock('../api/ep1',()=>({get:jest.fn(),post:jest.fn()}));
jest.mock('./MenuPageShell',()=>jest.fn());
jest.mock('@mui/x-data-grid',()=>({GridToolbar:()=>null,DataGrid:jest.fn()}));
jest.mock('xlsx',()=>({...jest.requireActual('xlsx'),writeFile:jest.fn()}));
const record={_id:'t1',name:'Welcome',mode:'email',subject:'Greetings',message:'Welcome aboard'};
function MockGrid({rows,columns}){return <div>{rows.map(row=><div key={row._id}>{row.name}{columns[0].renderCell({row})}</div>)}</div>;}
beforeEach(()=>{jest.clearAllMocks();Shell.mockImplementation(({children})=><div>{children}</div>);DataGrid.mockImplementation(MockGrid);ep1.get.mockResolvedValue({data:{data:[record]}});ep1.post.mockResolvedValue({data:{saved:1,errors:[]}});});
test('editor uses latest typing on save and resets fields',async()=>{
 const save=jest.fn().mockResolvedValue(true);render(<MessageTemplateEditor record={record} onSave={save}/>);
 fireEvent.change(screen.getByLabelText('Message *'),{target:{value:'Latest message'}});fireEvent.click(screen.getByRole('button',{name:'Save changes'}));
 await waitFor(()=>expect(save).toHaveBeenCalledWith({...record,message:'Latest message'}));
 await waitFor(()=>expect(screen.getByLabelText('Message *').value).toBe(''));
});
test('typing does not rerender menu or populated result grid; editing and reset synchronize fields',async()=>{
 render(<Page/>);await screen.findByText('Welcome');await waitFor(()=>expect(screen.queryByRole('progressbar')).toBeNull());const grids=DataGrid.mock.calls.length,nav=Shell.mock.calls.length,requests=ep1.get.mock.calls.length;
 fireEvent.change(screen.getByLabelText('Template name *'),{target:{value:'New name'}});fireEvent.change(screen.getByLabelText('Message *'),{target:{value:'New body'}});
 expect(DataGrid.mock.calls.length).toBe(grids);expect(Shell.mock.calls.length).toBe(nav);expect(ep1.get.mock.calls.length).toBe(requests);
 fireEvent.click(screen.getByTitle('Edit template'));expect(screen.getByLabelText('Template name *').value).toBe('Welcome');expect(screen.getByLabelText('Message *').value).toBe('Welcome aboard');
 fireEvent.click(screen.getByRole('button',{name:'New / reset'}));expect(screen.getByLabelText('Template name *').value).toBe('');
});
test('downloadable upload template has the exact importer headers and a valid sample',async()=>{
 render(<Page/>);await screen.findByText('Welcome');fireEvent.click(screen.getByRole('button',{name:'Upload template'}));
 const book=XLSX.writeFile.mock.calls[0][0],sheet=book.Sheets[book.SheetNames[0]];
 expect(XLSX.utils.sheet_to_json(sheet,{header:1})[0]).toEqual(TEMPLATE_HEADERS);
 expect(XLSX.utils.sheet_to_json(sheet)[0]).toEqual({name:'Welcome',mode:'email',subject:'Welcome to campus',message:'Thank you for joining us.'});
 const buffer=XLSX.write(book,{type:'array',bookType:'xlsx'}),file={arrayBuffer:async()=>buffer};
 fireEvent.change(screen.getByLabelText('Upload templates'),{target:{files:[file]}});
 await waitFor(()=>expect(ep1.post).toHaveBeenCalledWith('/api/v2/message-templates/bulk',{rows:[{name:'Welcome',mode:'email',subject:'Welcome to campus',message:'Thank you for joining us.'}]},expect.any(Object)));
});
