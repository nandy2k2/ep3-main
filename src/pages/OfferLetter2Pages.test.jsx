import React from 'react';
import {fireEvent,render,screen,waitFor,within} from '@testing-library/react';
import {OfferLetterTemplates2Page,GenerateOfferLetter2Page,AccessPasswordPage} from './OfferLetter2Pages';
import ep1 from '../api/ep1';
import MenuPageShell from './MenuPageShell';
import {DataGrid} from '@mui/x-data-grid';
jest.mock('../api/ep1',()=>({get:jest.fn(),post:jest.fn()}));
jest.mock('./global1',()=>({colid:42,user:'admin@test',token:'login-token'}));
jest.mock('./MenuPageShell',()=>jest.fn());
jest.mock('@mui/x-data-grid',()=>({DataGrid:jest.fn(),GridToolbar:()=>null}));
const template={_id:'t1',templateid:'test',templatename:'Test Letter',jobrole:'Faculty',htmlcontent:'<p>{{name}}</p><p>{{salaryclause}}</p>',status:'Active'};
const options={jobs:[{jobid:'J1',title:'Lecturer'}],templates:[template],structures:[{_id:'s1',struture:'Standard'}]};
const candidate={_id:'c1',applicantname:'Candidate One',email:'candidate@test',phone:'9000000000',status:'Approved'};
beforeEach(()=>{
 jest.clearAllMocks();sessionStorage.clear();sessionStorage.setItem('offerLetter2Access:42:admin@test','page-proof');
 MenuPageShell.mockImplementation(({children})=><div>{children}</div>);
 DataGrid.mockImplementation(({rows,columns})=>{const cell=columns[0]?.renderCell;return <div>Grid rows {rows.length}{rows[0]&&cell?.({row:rows[0]})}</div>;});
 ep1.get.mockImplementation(url=>Promise.resolve({data:url.endsWith('/options')?options:url.endsWith('/candidates')?{rows:[candidate]}:url.endsWith('/passwords')?{rows:[{_id:'p1',active:'Yes',updatedAt:'2026-12-11'}]}:{rows:[template]}}));
 ep1.post.mockImplementation(url=>Promise.resolve({data:url.endsWith('/unlock')?{token:'new-proof'}:url.endsWith('/generate')?{html:'<p>Generated offer</p>',styles:'body{}',template:'Test Letter',summary:{monthlyctc:50000,annualctc:600000}}:{message:'Saved'}}));
});
const choose=(label,value)=>{fireEvent.mouseDown(screen.getByLabelText(label));fireEvent.click(screen.getByRole('option',{name:value,exact:true}));};
test('both pages show a password gate before loading any protected data',async()=>{
 sessionStorage.clear();const {unmount}=render(<OfferLetterTemplates2Page/>);expect(screen.getByText('Access password required')).toBeInTheDocument();expect(ep1.get).not.toHaveBeenCalled();
 const menus=MenuPageShell.mock.calls.length;fireEvent.change(screen.getByLabelText(/Access password/),{target:{value:'Configured123'}});expect(MenuPageShell).toHaveBeenCalledTimes(menus);fireEvent.click(screen.getByText('Unlock'));
 await screen.findByText('Grid rows 1');expect(ep1.post).toHaveBeenCalledWith('/api/v2/offer-letter-2/unlock',{page:'templates',password:'Configured123'},expect.anything());
 expect(ep1.get).toHaveBeenCalledWith('/api/v2/offer-letter-2/templates',expect.objectContaining({headers:expect.objectContaining({'X-Page-Access-Token':'new-proof'})}));
 unmount();sessionStorage.clear();render(<GenerateOfferLetter2Page/>);expect(screen.getByText('Access password required')).toBeInTheDocument();
});
test('template editing remains responsive with a populated grid and saves latest draft; reset restores original',async()=>{
 render(<OfferLetterTemplates2Page/>);await screen.findByText('Grid rows 1');fireEvent.click(screen.getByTitle('Edit template'));
 const dialog=screen.getByRole('dialog'),menus=MenuPageShell.mock.calls.length,grids=DataGrid.mock.calls.length,requests=ep1.get.mock.calls.length;
 fireEvent.change(within(dialog).getByLabelText('Template HTML'),{target:{value:'<p>Latest {{name}}</p>'}});
 expect(MenuPageShell).toHaveBeenCalledTimes(menus);expect(DataGrid).toHaveBeenCalledTimes(grids);expect(ep1.get).toHaveBeenCalledTimes(requests);
 fireEvent.click(within(dialog).getByText('Reset'));expect(within(dialog).getByLabelText('Template HTML')).toHaveValue(template.htmlcontent);
 fireEvent.change(within(dialog).getByLabelText('Template HTML'),{target:{value:'<p>Latest {{name}}</p>'}});fireEvent.click(within(dialog).getByText('Save'));
 await waitFor(()=>expect(ep1.post).toHaveBeenCalledWith('/api/v2/offer-letter-2/templates/save',expect.objectContaining({id:'t1',htmlcontent:'<p>Latest {{name}}</p>'}),expect.anything()));
});
test('CTC mode hides salary-template selection, keeps typing isolated and submits the latest CTC',async()=>{
 render(<GenerateOfferLetter2Page/>);await waitFor(()=>expect(ep1.get).toHaveBeenCalledWith('/api/v2/offer-letter-2/options',expect.anything()));
 choose('Job','Lecturer (J1)');await screen.findByText('Grid rows 1');choose('Candidate','Candidate One - candidate@test');choose('Offer letter template','Test Letter');choose('Salary option','CTC');
 expect(screen.queryByLabelText('Salary template')).not.toBeInTheDocument();
 const menus=MenuPageShell.mock.calls.length,grids=DataGrid.mock.calls.length,requests=ep1.get.mock.calls.length;
 fireEvent.change(screen.getByLabelText(/Monthly CTC/),{target:{value:'50000'}});fireEvent.change(screen.getByLabelText(/Joining date/),{target:{value:'2027-01-01'}});
 expect(MenuPageShell).toHaveBeenCalledTimes(menus);expect(DataGrid).toHaveBeenCalledTimes(grids);expect(ep1.get).toHaveBeenCalledTimes(requests);
 fireEvent.click(screen.getByRole('button',{name:'Generate offer letter',exact:true}));
 await waitFor(()=>expect(ep1.post).toHaveBeenCalledWith('/api/v2/offer-letter-2/generate',expect.objectContaining({applicationid:'c1',jobid:'J1',templateid:'t1',salarymode:'CTC',ctc:'50000',structureid:''}),expect.anything()));
 expect(await screen.findByTitle('Generated offer letter')).toBeInTheDocument();
});
test('Not mentioned hides both salary inputs; Add source opens embedded popup and refreshes options',async()=>{
 render(<GenerateOfferLetter2Page/>);await waitFor(()=>expect(ep1.get).toHaveBeenCalled());choose('Salary option','Not mentioned');
 expect(screen.queryByLabelText('Salary template')).not.toBeInTheDocument();expect(screen.queryByLabelText(/Monthly CTC/)).not.toBeInTheDocument();
 fireEvent.change(screen.getByLabelText('Offer letter template'),{target:{value:'unmatched'}});fireEvent.click(screen.getByRole('option',{name:'+ Add new'}));
 expect(screen.getByTitle('Source page')).toHaveAttribute('src','/recruitment-offer-templates-2?embedded=1');const before=ep1.get.mock.calls.length;fireEvent.click(screen.getByTitle('Close source'));await waitFor(()=>expect(ep1.get.mock.calls.length).toBeGreaterThan(before));
});
test('password settings never preload stored secrets; password typing does not render the grid',async()=>{
 render(<AccessPasswordPage/>);expect(screen.getByText('Access password required')).toBeInTheDocument();expect(ep1.get).not.toHaveBeenCalled();fireEvent.change(screen.getByLabelText(/Access password/),{target:{value:'Pablo1803'}});fireEvent.click(screen.getByText('Unlock'));await screen.findByText('Grid rows 1');expect(ep1.post).toHaveBeenCalledWith('/api/v2/offer-letter-2/unlock',{page:'settings',password:'Pablo1803'},expect.anything());fireEvent.click(screen.getByTitle('Edit password'));expect(screen.getByLabelText('New password (optional)')).toHaveValue('');
 const menus=MenuPageShell.mock.calls.length,grids=DataGrid.mock.calls.length;
 fireEvent.change(screen.getByLabelText('New password (optional)'),{target:{value:'NewAccess123'}});expect(MenuPageShell).toHaveBeenCalledTimes(menus);expect(DataGrid).toHaveBeenCalledTimes(grids);fireEvent.click(screen.getByRole('button',{name:'Save',exact:true}));
 await waitFor(()=>expect(ep1.post).toHaveBeenCalledWith('/api/v2/offer-letter-2/passwords/save',{id:'p1',password:'NewAccess123',active:'Yes'},expect.anything()));
});
