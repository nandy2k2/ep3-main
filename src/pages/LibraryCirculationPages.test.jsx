import React from 'react';
import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import {LibraryIssuePage,LibraryReturnPage,CirculationFilters} from './LibraryCirculationPages';
import ep1 from '../api/ep1';
jest.mock('../api/ep1',()=>({get:jest.fn(),post:jest.fn()}));
jest.mock('./MenuPageShell',()=>({children})=><div>{children}</div>);
const mockGrid=jest.fn();
jest.mock('@mui/x-data-grid',()=>({GridToolbar:()=>null,DataGrid:props=>{mockGrid(props);return <div>{props.rows.map(r=><div key={r._id}>{r.title}{props.checkboxSelection&&<input type="checkbox" aria-label="Select issued book" onChange={()=>props.onRowSelectionModelChange([r._id])}/>}</div>)}<button onClick={()=>props.onPaginationModelChange({page:1,pageSize:25})}>Next page</button></div>;}}));
const issue={_id:'issue',title:'Physics',student:'Anita',regno:'R1',accessionno:'B1'};
beforeEach(()=>{mockGrid.mockClear();ep1.get.mockReset();ep1.post.mockReset();ep1.get.mockImplementation(async url=>({data:url.endsWith('/libraries/accessible')?{data:[{_id:'lib',libraryname:'Main'}]}:url.endsWith('/issues')?{data:[issue],total:1}:{data:[]}}));});
async function chooseLibrary(){await waitFor(()=>expect(ep1.get).toHaveBeenCalled());fireEvent.mouseDown(screen.getByLabelText(/^Library/));fireEvent.click(await screen.findByRole('option',{name:'Main'}));}
test('issue opens with only library options; library selection and opening lookups do not load lists',async()=>{
 render(<LibraryIssuePage/>);await chooseLibrary();
 expect(ep1.get.mock.calls.every(([url])=>url.endsWith('/libraries/accessible'))).toBe(true);
 expect(screen.getByLabelText('Select student').disabled).toBe(true);expect(screen.getByLabelText('Select or scan accession no').disabled).toBe(true);
 fireEvent.click(screen.getByText('Load books'));await waitFor(()=>expect(ep1.get.mock.calls.some(([url])=>url.endsWith('/books'))).toBe(true));
 expect(ep1.get.mock.calls.some(([url])=>url.endsWith('/students')||url.endsWith('/issues'))).toBe(false);
 fireEvent.click(screen.getByText('Load students'));await waitFor(()=>expect(ep1.get.mock.calls.some(([url])=>url.endsWith('/students'))).toBe(true));
 expect(ep1.get.mock.calls.some(([url])=>url.endsWith('/issues'))).toBe(false);
 fireEvent.click(screen.getByText('Load issued books'));await screen.findByText('Physics');expect(ep1.get.mock.calls.filter(([url])=>url.endsWith('/issues'))).toHaveLength(1);
});
test('return stays unloaded until explicit load and requires fine preview confirmation',async()=>{
 ep1.post.mockImplementation(async(url)=>({data:url.endsWith('/return-preview')?{id:'issue',quote:'verified',returndate:'2026-12-13',duedate:'2026-12-10',latedays:3,graceperioddays:1,billabledays:2,fineperday:10,maxfine:100,fineamount:20,rulefound:true}:{fineamount:20,ledgerid:'ledger'}}));
 render(<LibraryReturnPage/>);await chooseLibrary();expect(ep1.get.mock.calls.some(([url])=>url.endsWith('/issues'))).toBe(false);
 fireEvent.click(screen.getByText('Load issued books'));await screen.findByText('Physics');fireEvent.click(screen.getByLabelText('Select issued book'));fireEvent.click(screen.getByText('Return selected book'));
 await screen.findByText('Fine to add to student ledger: Rs. 20.00');expect(ep1.post.mock.calls.filter(([url])=>url.endsWith('/return'))).toHaveLength(0);
 fireEvent.click(screen.getByText('Confirm return'));await waitFor(()=>expect(ep1.post.mock.calls.some(([url])=>url.endsWith('/return'))).toBe(true));
 expect(ep1.post.mock.calls.find(([url])=>url.endsWith('/return'))[1]).toMatchObject({id:'issue',quote:'verified'});
});
test('typing filters does not rerender populated results or navigation; Load uses latest value and reset clears it',async()=>{
 const nav=jest.fn(()=>null),Nav=React.memo(nav),load=jest.fn();
 const Grid=React.memo(()=>{mockGrid();return <div>{Array.from({length:100},(_,i)=><span key={i}>Record {i}</span>)}</div>;});
 render(<><Nav/><CirculationFilters kind="issues" libraryid="lib" onLoad={load} label="Load"/><Grid/></>);
 fireEvent.click(screen.getByText('Add filter'));const before=[nav.mock.calls.length,mockGrid.mock.calls.length];
 fireEvent.change(screen.getByLabelText('Filter value'),{target:{value:'2026-27'}});await waitFor(()=>expect(ep1.get).toHaveBeenCalledTimes(1));fireEvent.click(screen.getByText('Load'));
 expect(load).toHaveBeenCalledWith({academicyear:'2026-27'});expect([nav.mock.calls.length,mockGrid.mock.calls.length]).toEqual(before);expect(ep1.get.mock.calls.every(([url])=>url.endsWith('/circulation-options'))).toBe(true);
 fireEvent.click(screen.getByText('Clear filters'));fireEvent.click(screen.getByText('Load'));expect(load).toHaveBeenLastCalledWith({});
});
test('changing library clears previous issued records without fetching new records automatically',async()=>{
 render(<LibraryReturnPage/>);await chooseLibrary();fireEvent.click(screen.getByText('Load issued books'));await screen.findByText('Physics');
 fireEvent.click(screen.getByTitle('Clear'));await waitFor(()=>expect(screen.queryByText('Physics')).toBeNull());
 expect(ep1.get.mock.calls.filter(([url])=>url.endsWith('/issues'))).toHaveLength(1);
});
test('filter names and every filter value use searchable autocomplete backed by the selected source',async()=>{
 ep1.get.mockResolvedValue({data:{data:['1','2']}});
 const load=jest.fn();render(<CirculationFilters kind="issues" libraryid="lib" onLoad={load} label="Load"/>);
 fireEvent.click(screen.getByText('Add filter'));
 fireEvent.change(screen.getByLabelText('Filter field'),{target:{value:'semester'}});
 fireEvent.click(screen.getByRole('option',{name:'Semester'}));
 fireEvent.mouseDown(screen.getByLabelText('Filter value'));await screen.findByRole('option',{name:'2',exact:true});
 expect(ep1.get.mock.calls[0][1].params).toMatchObject({libraryid:'lib',kind:'issues',field:'semester'});
 fireEvent.click(screen.getByRole('option',{name:'2',exact:true}));fireEvent.click(screen.getByText('Load'));
 expect(load).toHaveBeenCalledWith({semester:'2'});
});
