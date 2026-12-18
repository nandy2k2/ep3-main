import React,{useState} from 'react';
import {render,screen,fireEvent,waitFor} from '@testing-library/react';
import Select from './ExaminationCenterSelect';
import Master,{examinationCenterFields,examinationCenterTemplate} from './ExaminationCenterMasterPage';
import ep1 from '../api/ep1';
import Shell from './MenuPageShell';
import {DataGrid} from '@mui/x-data-grid';
jest.mock('../api/ep1',()=>({get:jest.fn(),post:jest.fn()}));
jest.mock('./global1',()=>({token:'mock'}));
jest.mock('./MenuPageShell',()=>jest.fn());
jest.mock('@mui/x-data-grid',()=>({GridToolbar:()=>null,DataGrid:jest.fn()}));
const center={_id:'a'.repeat(24),centername:'Main Center',centercode:'EC1',institution:'College',active:'Yes'};
beforeEach(()=>{Shell.mockImplementation(({children})=><div>{children}</div>);DataGrid.mockImplementation(({rows,columns})=><div>{rows.map(row=><div key={row._id}>{row.centername}{columns[0]?.renderCell?.({row})}</div>)}</div>);ep1.get.mockResolvedValue({data:{rows:[center],institutions:['College']}});ep1.post.mockResolvedValue({data:{message:'Examination center saved'}});});
async function choose(label,name){fireEvent.mouseDown(screen.getByRole('combobox',{name:label}));fireEvent.click(await screen.findByRole('option',{name}));}
test('center dropdown has Add first, searches name/code, opens an embedded popup, and refreshes the selected center on close',async()=>{
 function Wrapper(){const [value,setValue]=useState(null);return <Select value={value} onChange={setValue}/>;}render(<Wrapper/>);
 await choose(/Examination center/,'Main Center (EC1)');
 fireEvent.mouseDown(screen.getByRole('combobox',{name:/Examination center/}));expect(screen.getAllByRole('option')[0]).toHaveTextContent('+ Add examination center');fireEvent.click(screen.getByRole('option',{name:'+ Add examination center'}));expect(await screen.findByTitle('Examination center master')).toHaveAttribute('src','/conduct-exam-examination-center-master?embedded=1');
 ep1.get.mockResolvedValue({data:{rows:[{...center,centername:'Updated Center'}]}});fireEvent.click(screen.getByTitle('Close center master'));await waitFor(()=>expect(screen.getByRole('combobox',{name:/Examination center/})).toHaveValue('Updated Center (EC1)'));expect(ep1.get).toHaveBeenCalledTimes(2);
});
test('master inputs remain local with a populated grid and immediate Save uses the latest values',async()=>{
 render(<Master/>);await screen.findByText('Main Center');const shells=Shell.mock.calls.length,grids=DataGrid.mock.calls.length,requests=ep1.get.mock.calls.length;
 fireEvent.change(screen.getByLabelText(/Center name/),{target:{value:'New Center'}});fireEvent.change(screen.getByLabelText(/Center code/),{target:{value:'NEW'}});expect(Shell.mock.calls.length).toBe(shells);expect(DataGrid.mock.calls.length).toBe(grids);expect(ep1.get).toHaveBeenCalledTimes(requests);
 await choose(/Institution/,'College');fireEvent.click(screen.getByRole('button',{name:'Save',exact:true}));await waitFor(()=>expect(ep1.post).toHaveBeenCalledWith('/api/v2/conductexam/examination-centers/save',expect.objectContaining({centername:'New Center',centercode:'NEW',institution:'College',active:'Yes'}),expect.anything()));await screen.findByText('Examination center saved');
 fireEvent.click(screen.getByTitle('Edit center'));await waitFor(()=>expect(screen.getByLabelText(/Center name/)).toHaveValue('Main Center'));fireEvent.click(screen.getByRole('button',{name:'Reset'}));await waitFor(()=>expect(screen.getByLabelText(/Center name/)).toHaveValue(''));
});
test('bulk upload template includes every writable field with the same default Active and institution',()=>{
 expect(Object.keys(examinationCenterTemplate('College')[0])).toEqual(Object.keys(examinationCenterFields));expect(examinationCenterTemplate('College')[0]).toMatchObject({institution:'College',active:'Yes'});
});
