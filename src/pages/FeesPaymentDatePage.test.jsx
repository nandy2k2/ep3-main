import React from 'react';
import {render,screen,fireEvent,waitFor} from '@testing-library/react';
import FeesPaymentDatePage,{FeesPaymentDateEditor} from './FeesPaymentDatePage';
import ep1 from '../api/ep1';
const mockShell=jest.fn(),mockGrid=jest.fn();
jest.mock('../api/ep1',()=>jest.fn());
jest.mock('./MenuPageShell',()=>({children})=>{mockShell();return <div>{children}</div>;});
jest.mock('@mui/x-data-grid',()=>({GridToolbar:()=>null,DataGrid:props=>{mockGrid();return <div>{props.rows.map(r=><div key={r._id}>{r.program}<button onClick={()=>props.onRowSelectionModelChange([r._id])}>Select {r.program}</button></div>)}</div>;}}));
const options={years:['2026'],programs:[{year:'2026',program:'Science',programcode:'P1'},{year:'2026',program:'Arts',programcode:'P2'}],semesters:['1','2'],linked:[]};
const row={_id:'r1',academicyear:'2026',program:'Science',programcode:'P1',semester:'1',duedate:'2026-12-19T18:30:00Z',revision:2};
beforeEach(()=>{ep1.mockReset();mockShell.mockClear();mockGrid.mockClear();});
function choose(label,name){fireEvent.mouseDown(screen.getByRole('combobox',{name:label}));fireEvent.click(screen.getByRole('option',{name}));}
test('checkbox select all programs/semesters, immediate due-date save, reset and edit preserve values',()=>{
 const save=jest.fn();render(<FeesPaymentDateEditor record={row} options={options} onSave={save} onSource={()=>{}}/>);
 expect(screen.getByLabelText(/Due date/).value).toBe('2026-12-20');
 fireEvent.change(screen.getByLabelText(/Due date/),{target:{value:'2027-01-05'}});fireEvent.click(screen.getByText('Save changes'));
 expect(save).toHaveBeenCalledWith({id:'r1',revision:2,academicyear:'2026',programs:['P1'],semesters:['1'],duedate:'2027-01-05'});
 fireEvent.click(screen.getByText('Reset'));expect(screen.getByLabelText(/Due date/).value).toBe('2026-12-20');
 choose('Programs','Select all');expect(screen.getByText('P2')).toBeTruthy();
 fireEvent.keyDown(screen.getByRole('combobox',{name:'Programs'}),{key:'Escape'});choose('Semesters','Select all');fireEvent.keyDown(screen.getByRole('combobox',{name:'Semesters'}),{key:'Escape'});
 fireEvent.click(screen.getByText('Save changes'));expect(save.mock.calls.at(-1)[0].semesters).toEqual(['1','2']);
});
test('typing does not rerender the populated grid or navigation or fetch unrelated data',async()=>{
 ep1.mockImplementation(async config=>({data:config.url.endsWith('/options')?options:[row]}));render(<FeesPaymentDatePage/>);
 await screen.findByText('Science');await waitFor(()=>expect(screen.queryByRole('progressbar')).toBeNull());
 const before={shell:mockShell.mock.calls.length,grid:mockGrid.mock.calls.length,requests:ep1.mock.calls.length};
 fireEvent.change(screen.getByLabelText(/Due date/),{target:{value:'2027-01-06'}});
 expect({shell:mockShell.mock.calls.length,grid:mockGrid.mock.calls.length,requests:ep1.mock.calls.length}).toEqual(before);
});
test('apply previews selected rules and confirms the exact ids and revisions',async()=>{
 ep1.mockImplementation(async config=>({data:config.url.endsWith('/options')?options:config.url.endsWith('/preview')?[{...row,students:10,items:20}]:config.url.endsWith('/apply')?{message:'20 ledger fee items updated'}:[row]}));
 render(<FeesPaymentDatePage/>);fireEvent.click(await screen.findByText('Select Science'));fireEvent.click(screen.getByRole('button',{name:'Apply selected (1)'}));
 await screen.findByText('20 matching ledger fee items. Matching uses academic year, program code and semester within this institution account.');fireEvent.click(screen.getByText('Confirm and apply'));
 await waitFor(()=>expect(ep1).toHaveBeenCalledWith(expect.objectContaining({url:'/api/v2/fees-payment-date/apply',data:{ids:['r1'],revisions:{r1:2}}})));
});
