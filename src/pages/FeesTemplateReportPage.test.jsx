import React from 'react';
import {render,screen,fireEvent,waitFor} from '@testing-library/react';
import Page from './FeesTemplateReportPage';
import {reportPrint,reportSheetData} from './FeesTemplateReportPrint';
import ep1 from '../api/ep1';
import Shell from './MenuPageShell';
import {DataGrid} from '@mui/x-data-grid';
jest.mock('../api/ep1',()=>({get:jest.fn(),post:jest.fn()}));
jest.mock('./global1',()=>({token:'mock',name:'Accounts Officer',user:'staff@test'}));
jest.mock('./MenuPageShell',()=>jest.fn());
jest.mock('@mui/x-data-grid',()=>({GridToolbar:()=>null,DataGrid:jest.fn()}));
jest.mock('recharts',()=>{const Empty=()=>null;return {Bar:Empty,BarChart:Empty,CartesianGrid:Empty,Cell:Empty,ResponsiveContainer:Empty,Tooltip:Empty,XAxis:Empty,YAxis:Empty};});
const columns={admissionyear:'AdmissionYear',program:'CourseName',feeitem:'FeeDisplayText',sem1:'Sem-I',total:'Total'},row={_id:'r1',admissionyear:'2026',program:'Science',programcode:'P1',feeitem:'Tuition',sem1:100,total:100};
beforeEach(()=>{
 Shell.mockImplementation(({children})=><div>{children}</div>);
 DataGrid.mockImplementation(({rows,columns})=><div>{rows.map(row=><div key={row._id}>{row.feeitem||row.student}{columns[0]?.renderCell?.({row})}</div>)}</div>);
 ep1.get.mockImplementation(url=>Promise.resolve({data:url.endsWith('/values')?{values:['Science']}:{years:['2026'],columns,fields:{program:'Program',programcode:'Program code',feeitem:'Fee item'},options:{program:['Science']},programs:[{year:'2026',program:'Science',programcode:'P1'}],amountfield:'total',note:'Source notes'}}));
 ep1.post.mockResolvedValue({data:{rows:[row],details:[row],columns,institution:{institutionname:'College',address:'Campus Road',logolink:'https://example.com/logo.png'}}});
});
async function load(kind='admission-structure'){
 render(<Page kind={kind}/>);await waitFor(()=>expect(ep1.get).toHaveBeenCalled());
 if(kind.startsWith('admission-')){fireEvent.mouseDown(screen.getByRole('combobox',{name:/Admission year/}));fireEvent.click(await screen.findByRole('option',{name:'2026'}));}
 fireEvent.click(screen.getByRole('button',{name:'Load report'}));await screen.findByText('Tuition');
}
test('admission reports require year and do not load rows during initial rendering',async()=>{
 render(<Page kind="admission-structure"/>);await waitFor(()=>expect(ep1.get).toHaveBeenCalled());expect(screen.getByRole('button',{name:'Load report'})).toBeDisabled();expect(ep1.post).not.toHaveBeenCalled();
});
test('typing with a populated result does not rerender menu/grid and Load consumes the latest draft',async()=>{
 await load();fireEvent.click(screen.getByRole('button',{name:'Add filter'}));
 const shells=Shell.mock.calls.length,grids=DataGrid.mock.calls.length,requests=ep1.get.mock.calls.length;
 fireEvent.change(screen.getByRole('combobox',{name:'Filter values'}),{target:{value:'Science'}});
 expect(Shell.mock.calls.length).toBe(shells);expect(DataGrid.mock.calls.length).toBe(grids);expect(ep1.get.mock.calls.length).toBe(requests);
 fireEvent.click(screen.getByRole('button',{name:'Load report'}));await waitFor(()=>expect(ep1.post).toHaveBeenLastCalledWith('/api/v2/fees-template-reports/admission-structure/search',expect.objectContaining({year:'2026',filters:[{field:'program',operator:'equals',values:['Science']}]}),expect.anything()));
});
test('program selection automatically adds its program-code filter',async()=>{
 await load();fireEvent.click(screen.getByRole('button',{name:'Add filter'}));
 fireEvent.mouseDown(screen.getByRole('combobox',{name:'Filter values'}));fireEvent.click(await screen.findByRole('option',{name:'Science'}));
 fireEvent.click(screen.getByRole('button',{name:'Load report'}));await waitFor(()=>expect(ep1.post).toHaveBeenLastCalledWith(expect.anything(),expect.objectContaining({filters:expect.arrayContaining([{field:'programcode',operator:'equals',values:['P1']}])}),expect.anything()));
});
test('branded preview includes selected report columns and details open in a modal',async()=>{
 await load();fireEvent.click(screen.getByTitle('View report details'));await screen.findByRole('dialog');fireEvent.click(screen.getByTitle('Close details'));await waitFor(()=>expect(screen.queryByRole('dialog')).toBeNull());
 fireEvent.click(screen.getByRole('button',{name:'Print preview'}));const html=screen.getByTitle('Fees report print preview').getAttribute('srcdoc');expect(html).toContain('College');expect(html).toContain('Campus Road');expect(html).toContain('logo.png');expect((html.match(/<th>/g)||[]).length).toBe(5);
});
test('collection range defaults to full day in India and is sent as timezone-aware instants',async()=>{
 await load('daily-student');const body=ep1.post.mock.calls[0][1];expect(body.from).toMatch(/T18:30:00.000Z$/);expect(body.to).toMatch(/T18:29:59.999Z$/);expect(body.receiptstatus).toBe('Active');
});
test('Excel row 4 matches headers, amounts stay numeric, and printable values are escaped',()=>{
 const data=reportSheetData({rows:[row],columns,title:'Report',institution:{institutionname:'College'}});expect(data[3]).toEqual(Object.values(columns));expect(data[4][4]).toBe(100);
 const html=reportPrint({kind:'admission-structure',rows:[{...row,program:'<script>bad</script>'}],columns,title:'Report'});expect(html).not.toContain('<script>bad');expect(html).toContain('@page{size:A3 landscape');
});
test('user-wise export includes the matching total row with numeric mode totals',()=>{
 const columns={collectedbyname:'CollectedBy',CASH:'CASH','ONLINE PAYMENT':'ONLINE PAYMENT',total:'Total'},rows=[{collectedbyname:'Cashier',CASH:100,'ONLINE PAYMENT':50,total:150}];
 const data=reportSheetData({kind:'daily-user',rows,columns,title:'Collection'});expect(data.at(-2)).toEqual(['Total',100,50,150]);
});
