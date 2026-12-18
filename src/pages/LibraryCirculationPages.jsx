import React,{memo,useCallback,useEffect,useRef,useState} from 'react';
import {Alert,Autocomplete,Box,Button,createFilterOptions,Dialog,DialogContent,DialogTitle,IconButton,MenuItem,Snackbar,Stack,TextField,Typography} from '@mui/material';
import {Add,Close,Delete,Logout,Save} from '@mui/icons-material';
import {DataGrid,GridToolbar} from '@mui/x-data-grid';
import MenuPageShell from './MenuPageShell';
import LibraryIssueLookup from './LibraryIssueLookup';
import ep1 from '../api/ep1';
import global1 from './global1';
const root='/api/v2/librarynew';
const identity=()=>({colid:global1.colid,user:global1.user,role:global1.role});
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const date=v=>v?new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',dateStyle:'medium'}).format(new Date(v)):'-';
const amount=v=>Number(v||0).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
const labels={borrowerrole:'Borrower role',academicyear:'Academic year',programcode:'Program code',regno:'Enrollment no',accessionno:'Accession no',issuetype:'Issue type',classificationnumber:'Classification number',publicationyear:'Publication year',rackno:'Rack',shelfno:'Shelf',invoiceno:'Invoice no'};
const filterOptions=createFilterOptions({limit:100});
const title=f=>labels[f]||f.charAt(0).toUpperCase()+f.slice(1);
const fields={
 books:['accessionno','title','author','classification','classificationnumber','publisher','isbn','category','subject','edition','publicationyear','language','rackno','shelfno','location','supplier','invoiceno','keywords','status'],
 students:['academicyear','regulation','program','programcode','semester','section','institution','name','email','phone','regno','major','minor'],
 issues:['academicyear','program','programcode','semester','section','student','regno','email','accessionno','title','category','classification','publisher','keywords','issuetype','borrowerrole']
};
function useNotice(){const [notice,setNotice]=useState(null);const notify=useCallback((message,error=false)=>setNotice({message,error}),[]);return {notify,toast:<Snackbar open={!!notice} anchorOrigin={{vertical:'top',horizontal:'center'}} autoHideDuration={7000} onClose={()=>setNotice(null)}><Alert severity={notice?.error?'error':'success'} variant="filled" onClose={()=>setNotice(null)}>{notice?.message}</Alert></Snackbar>};}
function useLibraries(notify){const [rows,setRows]=useState([]);useEffect(()=>{const c=new AbortController();ep1.get(root+'/libraries/accessible',{params:identity(),signal:c.signal}).then(r=>setRows(r.data.data||[])).catch(e=>{if(!c.signal.aborted)notify(e.response?.data?.message||e.message,true);});return()=>c.abort();},[notify]);return rows;}
const Library=memo(function Library({rows,value,onChange}){return <Autocomplete size="small" sx={{maxWidth:500}} options={rows} value={rows.find(r=>r._id===value)||null} isOptionEqualToValue={(a,b)=>a._id===b._id} getOptionLabel={r=>r.libraryname||''} onChange={(_,r)=>onChange(r?._id||'')} renderInput={p=><TextField {...p} label="Library" required/>}/>;});

export const CirculationFilters=memo(function CirculationFilters({kind,libraryid,onLoad,busy,label}){
 const [draft,setDraft]=useState([]),[options,setOptions]=useState({}),[error,setError]=useState('');
 const change=(i,patch)=>setDraft(p=>p.map((v,j)=>j===i?{...v,...patch}:v));
 const loadOptions=async field=>{if(!field||options[field])return;try{const r=await ep1.get(root+'/circulation-options',{params:{...identity(),libraryid,kind,field}});setOptions(p=>({...p,[field]:r.data.data||[]}));setError('');}catch(e){setError(e.response?.data?.message||e.message);}};
 return <Stack spacing={1.5}>{error&&<Alert severity="error">{error}</Alert>}{draft.map((f,i)=><Box key={i} sx={{display:'grid',gridTemplateColumns:{xs:'1fr 1fr 40px',md:'220px minmax(0,1fr) 40px'},gap:1}}>
  <Autocomplete size="small" options={fields[kind]} value={f.field||null} getOptionLabel={title} onChange={(_,v)=>change(i,{field:v||'',value:''})} renderInput={p=><TextField {...p} label="Filter field"/>}/>
  <Autocomplete freeSolo size="small" disabled={!f.field||!libraryid} filterOptions={filterOptions} options={options[f.field]||[]} value={f.value} onOpen={()=>loadOptions(f.field)} onInputChange={(_,v,reason)=>{if(reason==='input'||reason==='clear')change(i,{value:v});}} onChange={(_,v)=>change(i,{value:v||''})} renderInput={p=><TextField {...p} label="Filter value"/>}/>
  <IconButton title="Remove filter" onClick={()=>setDraft(p=>p.filter((_,j)=>j!==i))}><Delete/></IconButton>
 </Box>)}<Stack direction="row" gap={1} flexWrap="wrap"><Button startIcon={<Add/>} onClick={()=>setDraft(p=>[...p,{field:fields[kind][0],value:''}])}>Add filter</Button><Button variant="contained" disabled={!libraryid||busy} onClick={()=>onLoad(Object.fromEntries(draft.filter(f=>f.field&&String(f.value).trim()).map(f=>[f.field,f.value])))}>{busy?'Loading...':label}</Button><Button onClick={()=>setDraft([])}>Clear filters</Button></Stack></Stack>;
});
const Lookup=memo(function Lookup({kind,libraryid,value,onChange}){
 const [search,setSearch]=useState({filters:{},revision:0});
 return <Stack spacing={1}><Typography variant="h6">{kind==='books'?'Books':'Students'}</Typography><CirculationFilters kind={kind} libraryid={libraryid} label={kind==='books'?'Load books':'Load students'} onLoad={filters=>{onChange(null);setSearch(p=>({filters,revision:p.revision+1}));}}/><LibraryIssueLookup key={search.revision} kind={kind} enabled={!!libraryid&&search.revision>0} filters={{...search.filters,...(kind==='books'?{libraryid}:{})}} revision={search.revision} value={value} onChange={onChange}/></Stack>;
});
const IssueForm=memo(function IssueForm({book,student,onSaved,notify}){
 const [draft,setDraft]=useState({issuetype:'Regular',issuedate:today(),duedate:''}),[busy,setBusy]=useState(false);
 const submit=async e=>{e.preventDefault();if(!book||!student)return;setBusy(true);try{const r=await ep1.post(root+'/issue',{...identity(),...draft,libraryid:book.libraryid,accessionno:book.accessionno,regno:student.regno,student:student.name,email:student.email});notify('Book issued: '+r.data.data.accessionno);onSaved();}catch(e){notify(e.response?.data?.message||e.message,true);}finally{setBusy(false);}};
 return <Stack component="form" spacing={2} onSubmit={submit}><Typography variant="h6">Issue details</Typography><Box sx={{display:'grid',gridTemplateColumns:{xs:'1fr',md:'repeat(3,minmax(0,1fr))'},gap:2}}><TextField select label="Issue type" value={draft.issuetype} onChange={e=>setDraft(p=>({...p,issuetype:e.target.value}))}>{['Regular','Reference','Reading Room','Faculty Issue','Special'].map(v=><MenuItem key={v} value={v}>{v}</MenuItem>)}</TextField><TextField required type="date" label="Issue date" InputLabelProps={{shrink:true}} value={draft.issuedate} onChange={e=>setDraft(p=>({...p,issuedate:e.target.value}))}/><TextField required type="date" label="Return due date" InputLabelProps={{shrink:true}} inputProps={{min:draft.issuedate}} value={draft.duedate} onChange={e=>setDraft(p=>({...p,duedate:e.target.value}))}/></Box><Box><Button startIcon={<Save/>} type="submit" variant="contained" disabled={busy||!book||!student||!/^Available$/i.test(book.status||'')}>{busy?'Issuing...':'Issue book'}</Button></Box></Stack>;
});
const columns=[
 {field:'libraryname',headerName:'Library',width:160},{field:'accessionno',headerName:'Accession no',width:140},{field:'title',headerName:'Book',minWidth:200,flex:1},
 {field:'student',headerName:'Student',width:180},{field:'regno',headerName:'Enrollment no',width:160},{field:'email',headerName:'Email',width:220},
 {field:'academicyear',headerName:'Academic year',width:140},{field:'programcode',headerName:'Program code',width:140},{field:'semester',headerName:'Semester',width:100},
 {field:'issuedate',headerName:'Issue date',width:140,valueFormatter:p=>date(p.value)},{field:'duedate',headerName:'Due date',width:140,valueFormatter:p=>date(p.value)}
];
const IssueGrid=memo(function IssueGrid(props){return <Box sx={{height:450,minWidth:0}}><DataGrid {...props} columns={columns} getRowId={r=>r._id} paginationMode="server" pageSizeOptions={[25,50,100]} disableRowSelectionOnClick slots={{toolbar:GridToolbar}} getRowHeight={()=>'auto'} sx={{'& .MuiDataGrid-cell':{whiteSpace:'normal',overflowWrap:'anywhere',py:1}}}/></Box>;});
function ReturnDialog({row,onClose,onReturned,notify}){
 const [returndate,setDate]=useState(today),[preview,setPreview]=useState(null),[busy,setBusy]=useState(false);
 const calculate=useCallback(async value=>{setBusy(true);setPreview(null);try{const r=await ep1.post(root+'/return-preview',{...identity(),id:row._id,returndate:value});setPreview(r.data);}catch(e){notify(e.response?.data?.message||e.message,true);}finally{setBusy(false);}},[row._id,notify]);
 useEffect(()=>{calculate(today());},[calculate]);
 const confirm=async()=>{setBusy(true);try{const r=await ep1.post(root+'/return',{...identity(),id:row._id,returndate,quote:preview.quote});notify('Book returned. Fine added to student ledger: Rs. '+amount(r.data.fineamount));onReturned();}catch(e){setPreview(null);notify(e.response?.data?.message||e.message,true);}finally{setBusy(false);}};
 return <Dialog open onClose={()=>!busy&&onClose()} fullWidth maxWidth="sm"><DialogTitle component="div" sx={{fontSize:20}}>Confirm book return<IconButton title="Close return" disabled={busy} onClick={onClose} sx={{float:'right'}}><Close/></IconButton></DialogTitle><DialogContent sx={{pt:'12px !important'}}><Stack spacing={2}><Typography>{row.accessionno} - {row.title}</Typography><Typography>{row.student} ({row.regno})</Typography><TextField label="Return date" type="date" InputLabelProps={{shrink:true}} value={returndate} disabled={busy} onChange={e=>{setDate(e.target.value);setPreview(null);}}/><Button disabled={busy||!returndate} onClick={()=>calculate(returndate)}>Recalculate fine</Button>{preview&&<><Typography>Due date: {date(preview.duedate)}</Typography><Typography>Late days: {preview.latedays}; grace days: {preview.graceperioddays}; chargeable days: {preview.billabledays}</Typography><Typography>Fine per day: Rs. {amount(preview.fineperday)}{preview.maxfine>0?'; maximum: Rs. '+amount(preview.maxfine):''}</Typography>{!preview.rulefound&&preview.latedays>0&&<Alert severity="warning">No active Library Fine rule matches this book category. Calculated fine is zero.</Alert>}<Alert severity={preview.fineamount?'warning':'success'}>Fine to add to student ledger: Rs. {amount(preview.fineamount)}</Alert></>}<Button variant="contained" disabled={busy||!preview} onClick={confirm}>{busy?'Processing...':'Confirm return'}</Button></Stack></DialogContent></Dialog>;
}
const IssuedBooks=memo(function IssuedBooks({libraryid,notify,canReturn=false,revision=0}){
 const [rows,setRows]=useState([]),[total,setTotal]=useState(0),[page,setPage]=useState({page:0,pageSize:25}),[applied,setApplied]=useState(null),[busy,setBusy]=useState(false),[selected,setSelected]=useState([]),[returning,setReturning]=useState(null),sequence=useRef(0),latest=useRef(null);
 const load=useCallback(async(filters,pagination)=>{
  if(!libraryid)return;const n=++sequence.current;setBusy(true);setSelected([]);latest.current={filters,pagination};
  try{const r=await ep1.get(root+'/issues',{params:{...identity(),...filters,libraryid,status:'Issued',compact:'yes',limit:pagination.pageSize,skip:pagination.page*pagination.pageSize}});if(n===sequence.current){setRows(r.data.data||[]);setTotal(r.data.total||0);setApplied(filters);}}
  catch(e){if(n===sequence.current){setRows([]);setTotal(0);notify(e.response?.data?.message||e.message,true);}}finally{if(n===sequence.current)setBusy(false);}
 },[libraryid,notify]);
 useEffect(()=>{if(revision&&latest.current)load(latest.current.filters,latest.current.pagination);},[revision,load]);
 useEffect(()=>()=>{sequence.current++;},[]);
 return <Stack spacing={2}><Typography variant="h6">Issued books</Typography><CirculationFilters kind="issues" libraryid={libraryid} busy={busy} label="Load issued books" onLoad={filters=>{const next={...page,page:0};setPage(next);load(filters,next);}}/>{canReturn&&applied!==null&&<Box><Button startIcon={<Logout/>} disabled={busy||selected.length!==1} variant="contained" onClick={()=>setReturning(rows.find(r=>r._id===selected[0]))}>Return selected book</Button></Box>}{applied!==null&&<IssueGrid rows={rows} rowCount={total} loading={busy} paginationModel={page} onPaginationModelChange={p=>{setPage(p);if(applied)load(applied,p);}} checkboxSelection={canReturn} disableMultipleRowSelection rowSelectionModel={selected} onRowSelectionModelChange={setSelected}/>}{returning&&<ReturnDialog row={returning} notify={notify} onClose={()=>setReturning(null)} onReturned={()=>{setReturning(null);load(applied,{...page,page:0});setPage(p=>({...p,page:0}));}}/>}</Stack>;
});
const section={py:3,borderBottom:'1px solid #ddd'};
export function LibraryIssuePage(){
 const {notify,toast}=useNotice(),libraries=useLibraries(notify),[libraryid,setLibrary]=useState(''),[book,setBook]=useState(null),[student,setStudent]=useState(null),[revision,setRevision]=useState(0);
 const changeLibrary=useCallback(id=>{setLibrary(id);setBook(null);setStudent(null);setRevision(0);},[]);
 const onIssued=useCallback(()=>{setBook(null);setRevision(p=>p+1);},[]);
 return <MenuPageShell title="Library Issue Book"><Box sx={{p:{xs:2,md:3},minWidth:0,overflowX:'clip'}}>{toast}<Library rows={libraries} value={libraryid} onChange={changeLibrary}/><Box sx={section}><Lookup key={'books:'+libraryid+':'+revision} kind="books" libraryid={libraryid} value={book} onChange={setBook}/></Box><Box sx={section}><Lookup key={'students:'+libraryid} kind="students" libraryid={libraryid} value={student} onChange={setStudent}/></Box><Box sx={section}><IssueForm book={book} student={student} onSaved={onIssued} notify={notify}/></Box><Box sx={section}><IssuedBooks key={libraryid} libraryid={libraryid} notify={notify} revision={revision}/></Box></Box></MenuPageShell>;
}
export function LibraryReturnPage(){
 const {notify,toast}=useNotice(),libraries=useLibraries(notify),[libraryid,setLibrary]=useState('');
 return <MenuPageShell title="Library Return Book"><Box sx={{p:{xs:2,md:3},minWidth:0,overflowX:'clip'}}>{toast}<Library rows={libraries} value={libraryid} onChange={setLibrary}/><Box sx={section}><IssuedBooks key={libraryid} libraryid={libraryid} notify={notify} canReturn/></Box></Box></MenuPageShell>;
}
