import React,{useCallback,useEffect,useMemo,useState} from 'react';
import {Alert,Autocomplete,Box,Button,Dialog,DialogContent,DialogTitle,Grid,IconButton,LinearProgress,Snackbar,Stack,Tab,Tabs,TextField,Tooltip,Typography} from '@mui/material';
import {Add,Close,Delete,Edit,Refresh,Save} from '@mui/icons-material';
import {DataGrid,GridToolbar} from '@mui/x-data-grid';
import MenuPageShell from './MenuPageShell';
import ep1 from '../api/ep1';
import global1 from './global1';
const root='/api/v2/practical-batch';
const request=async(path,body,signal)=>(await ep1({url:root+path,method:body===undefined?'get':'post',data:body,signal,headers:{Authorization:`Bearer ${global1.token}`}})).data;
const blank={academicyear:'',examcode:'',batchid:'',programcode:'',courseid:''};
const labels={academicyear:'Academic year',exam:'Exam',examcode:'Exam code',batch:'Batch',description:'Description',student:'Student',regno:'Enrollment no',email:'Email',program:'Program',programcode:'Program code',semester:'Semester',regulation:'Regulation',section:'Section',paid:'Paid',balance:'Balance',course:'Course',coursecode:'Course code',examdate:'Exam date',examslot:'Exam slot',students:'Students',feegroup:'Fee group',feecategory:'Fee category',feeitem:'Fee item'};
const columnsFor=fields=>fields.map(field=>({field,headerName:labels[field]||field,minWidth:['student','course','description'].includes(field)?220:150,flex:1}));
const idOf=row=>row._id;
const none=[];
export const Table=React.memo(function Table({rows,columns,selected,onSelect,busy}){
 return <Box sx={{height:470}}><DataGrid rows={rows} columns={columns} getRowId={idOf} checkboxSelection={!!onSelect} rowSelectionModel={selected||none} onRowSelectionModelChange={onSelect} disableRowSelectionOnClick loading={busy} slots={{toolbar:GridToolbar}} slotProps={{toolbar:{showQuickFilter:true}}} pageSizeOptions={[10,25,50,100]}/></Box>;
});
function useActions(){
 const [busy,setBusy]=useState(false),[notice,setNotice]=useState(null);
 const run=useCallback(async fn=>{setBusy(true);try{return await fn();}catch(e){setNotice({text:e.response?.data?.message||e.message,error:true});}finally{setBusy(false);}},[]);
 const notify=useCallback(text=>setNotice({text}),[]);
 return {run,busy,notify,feedback:<>{busy&&<LinearProgress/>}<Snackbar open={!!notice} autoHideDuration={6500} anchorOrigin={{vertical:'top',horizontal:'center'}} onClose={()=>setNotice(null)}><Alert variant="filled" severity={notice?.error?'error':'success'} onClose={()=>setNotice(null)}>{notice?.text}</Alert></Snackbar></>};
}
function Choice({label,options=none,value,onChange,getLabel=row=>typeof row==='string'?row:row.name,add,refresh,disabled}){
 const [path,setPath]=useState('');
 return <><Autocomplete size="small" options={add?[{_id:'__add',add:true},...options]:options} value={value||null} disabled={disabled} getOptionLabel={row=>row?.add?`Add ${label.toLowerCase()}`:getLabel(row)} isOptionEqualToValue={(a,b)=>typeof a==='string'?a===b:a._id===b._id} onChange={(_,row)=>row?.add?setPath(add):onChange(row)} renderInput={params=><TextField {...params} label={label}/>}/><Dialog open={!!path} fullWidth maxWidth="xl" onClose={()=>{setPath('');refresh?.();}}><DialogTitle>Add master data<IconButton title="Close" onClick={()=>{setPath('');refresh?.();}} sx={{float:'right'}}><Close/></IconButton></DialogTitle><DialogContent sx={{p:0,height:'80vh'}}>{path&&<iframe title="Add master data" src={`${path}?embedded=1`} style={{width:'100%',height:'100%',border:0}}/>}</DialogContent></Dialog></>;
}
export function Selection({value,onChange,withBatch=false,withCourse=false}){
 const [options,setOptions]=useState({}),[revision,setRevision]=useState(0),[error,setError]=useState(''),[loading,setLoading]=useState(false);
 const {academicyear,examcode,programcode}=value;
 useEffect(()=>{const controller=new AbortController();setLoading(true);request('/options?'+new URLSearchParams({academicyear,examcode,programcode}),undefined,controller.signal).then(setOptions).catch(e=>{if(!controller.signal.aborted)setError(e.response?.data?.message||e.message);}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});return()=>controller.abort();},[academicyear,examcode,programcode,revision]);
 const refresh=()=>setRevision(n=>n+1);
 const change=(field,next)=>onChange({...value,[field]:next,...(field==='academicyear'?{examcode:'',batchid:'',programcode:'',courseid:''}:field==='examcode'?{batchid:'',programcode:'',courseid:''}:field==='programcode'?{courseid:''}:{})});
 const exam=(options.exams||[]).find(row=>row.examcode===examcode),program=(options.programs||[]).find(row=>row.programcode===programcode),course=(options.courses||[]).find(row=>row._id===value.courseid);
 return <Stack spacing={1}>{loading&&<LinearProgress/>}{error&&<Alert severity="error">{error}</Alert>}<Grid container spacing={2}>
 <Grid item xs={12} md={3}><Choice label="Academic year" options={options.years} value={academicyear} onChange={v=>change('academicyear',v||'')} add="/conduct-exam-master" refresh={refresh}/></Grid>
 <Grid item xs={12} md={6}><Choice label="Exam" options={options.exams} value={exam} onChange={row=>change('examcode',row?.examcode||'')} getLabel={row=>`${row.examname} (${row.examcode})`} add="/conduct-exam-master" refresh={refresh} disabled={!academicyear}/></Grid>
 <Grid item xs={12} md={3}><TextField fullWidth size="small" label="Exam code" value={examcode} InputProps={{readOnly:true}}/></Grid>
 {withBatch&&<Grid item xs={12}><Choice label="Practical batch" options={options.batches} value={(options.batches||[]).find(row=>row._id===value.batchid)} onChange={row=>change('batchid',row?._id||'')} getLabel={row=>`${row.batch}${row.description?' · '+row.description:''}`} add="/conduct-exam-practical-batch" refresh={refresh} disabled={!examcode}/></Grid>}
 {withCourse&&<><Grid item xs={12} md={8}><Choice label="Program" options={options.programs} value={program} onChange={row=>change('programcode',row?.programcode||'')} getLabel={row=>`${row.program} (${row.programcode})`} add="/programmanagement" refresh={refresh} disabled={!value.batchid}/></Grid><Grid item xs={12} md={4}><TextField fullWidth size="small" label="Program code" value={programcode} InputProps={{readOnly:true}}/></Grid><Grid item xs={12}><Choice label="Practical course" options={options.courses} value={course} onChange={row=>change('courseid',row?._id||'')} getLabel={row=>`${row.course} (${row.coursecode}) · ${row.regulation} · Semester ${row.semester}`} add="/regulationcoursemap" refresh={refresh} disabled={!programcode}/></Grid><Grid item xs={12}><TextField fullWidth size="small" label="Course code" value={course?.coursecode||''} InputProps={{readOnly:true}}/></Grid></>}
 </Grid></Stack>;
}
export function BatchEditor({record={},busy,onSave,onCancel}){
 const [scope,setScope]=useState({...blank,...record}),[batch,setBatch]=useState(record.batch||''),[description,setDescription]=useState(record.description||'');
 return <Stack component="form" spacing={2} sx={{pt:1}} onSubmit={event=>{event.preventDefault();onSave({...scope,id:record._id,batch,description});}}><Selection value={scope} onChange={setScope}/><TextField required label="Batch" value={batch} onChange={e=>setBatch(e.target.value)} inputProps={{maxLength:100}}/><TextField label="Description" multiline minRows={3} value={description} onChange={e=>setDescription(e.target.value)} inputProps={{maxLength:5000}}/><Stack direction="row" spacing={1}><Button type="submit" startIcon={<Save/>} variant="contained" disabled={busy||!scope.academicyear||!scope.examcode||!batch.trim()}>Save batch</Button><Button disabled={busy} onClick={onCancel}>Cancel</Button></Stack></Stack>;
}
const masterColumns=columnsFor(['academicyear','exam','examcode','batch','description']);
function Master(){
 const [rows,setRows]=useState([]),[edit,setEdit]=useState(null),[selected,setSelected]=useState([]);
 const {busy,run,notify,feedback}=useActions();
 const load=useCallback(()=>request('/batches').then(setRows),[]);useEffect(()=>{run(load);},[run,load]);
 const columns=useMemo(()=>[{field:'actions',headerName:'Actions',width:90,renderCell:({row})=><Tooltip title="Edit batch"><IconButton onClick={()=>setEdit(row)}><Edit/></IconButton></Tooltip>},...masterColumns],[]);
 return <Stack spacing={2}>{feedback}<Stack direction="row" spacing={1}><Button variant="contained" startIcon={<Add/>} onClick={()=>setEdit({})}>Add batch</Button><Button startIcon={<Refresh/>} onClick={()=>run(load)} disabled={busy}>Refresh</Button><Button startIcon={<Delete/>} color="error" disabled={busy||!selected.length} onClick={()=>{if(window.confirm('Delete selected empty batches?'))run(async()=>{const result=await request('/batches/delete',{ids:selected});setSelected([]);await load();notify(result.message);});}}>Bulk delete</Button></Stack><Table rows={rows} columns={columns} selected={selected} onSelect={setSelected} busy={busy}/><Dialog open={!!edit} fullWidth maxWidth="md" onClose={()=>{if(!busy)setEdit(null);}}><DialogTitle>{edit?._id?'Edit practical batch':'Add practical batch'}</DialogTitle><DialogContent>{edit&&<BatchEditor key={edit._id||'new'} record={edit} busy={busy} onCancel={()=>setEdit(null)} onSave={data=>run(async()=>{const result=await request('/batches',data);setEdit(null);await load();notify(result.message);})}/>}</DialogContent></Dialog></Stack>;
}
export function PaidFilters({batchid,busy,onLoad}){
 const [options,setOptions]=useState({}),[program,setProgram]=useState(null),[semester,setSemester]=useState(''),[filters,setFilters]=useState([]),[error,setError]=useState('');
 useEffect(()=>{const controller=new AbortController();request('/fee-options?batchid='+batchid,undefined,controller.signal).then(setOptions).catch(e=>{if(!controller.signal.aborted)setError(e.response?.data?.message||e.message);});return()=>controller.abort();},[batchid]);
 const update=(index,patch)=>setFilters(old=>old.map((row,i)=>i===index?{...row,...patch}:row));
 const applied=()=>[...(program?[{field:'program',value:program.program},{field:'programcode',value:program.programcode}]:[]),...(semester?[{field:'semester',value:semester}]:[]),...filters];
 return <Stack spacing={2}>{error&&<Alert severity="error">{error}</Alert>}<Grid container spacing={2}><Grid item xs={12} md={6}><Choice label="Program" options={(options.programPairs||[]).map((row,i)=>({...row,_id:String(i)}))} value={program} getLabel={row=>`${row.program} (${row.programcode})`} onChange={setProgram}/></Grid><Grid item xs={12} md={3}><TextField label="Program code" fullWidth size="small" value={program?.programcode||''} InputProps={{readOnly:true}}/></Grid><Grid item xs={12} md={3}><Choice label="Semester" options={options.semester} value={semester} onChange={v=>setSemester(v||'')}/></Grid></Grid>
 {filters.map((filter,index)=><Stack key={filter.id} direction={{xs:'column',sm:'row'}} spacing={1}><Box sx={{minWidth:180}}><Choice label="Filter field" options={Object.keys(options).filter(field=>field!=='programPairs')} value={filter.field} getLabel={key=>labels[key]||key} onChange={field=>update(index,{field:field||'feeitem',value:''})}/></Box><Autocomplete freeSolo fullWidth size="small" options={options[filter.field]||[]} inputValue={filter.value} onInputChange={(_,value)=>update(index,{value})} renderInput={params=><TextField {...params} label="Value"/>}/><IconButton title="Remove filter" onClick={()=>setFilters(old=>old.filter((_,i)=>i!==index))}><Delete/></IconButton></Stack>)}
 <Stack direction="row" spacing={1}><Button startIcon={<Add/>} onClick={()=>setFilters(old=>[...old,{id:Date.now()+Math.random(),field:'feeitem',value:''}])}>Add filter</Button><Button variant="contained" disabled={busy} onClick={()=>onLoad(applied())}>Load paid students</Button></Stack></Stack>;
}
const memberColumns=columnsFor(['student','regno','email','program','programcode','semester','regulation']);
const paidColumns=[...memberColumns,...columnsFor(['paid','balance'])];
function Assign(){
 const [scope,setScope]=useState(blank),[tab,setTab]=useState('existing'),[members,setMembers]=useState([]),[eligible,setEligible]=useState([]),[selected,setSelected]=useState([]),[filters,setFilters]=useState([]);
 const {busy,run,notify,feedback}=useActions();
 const batchid=scope.batchid;
 const load=useCallback(()=>batchid?request('/members?batchid='+batchid).then(setMembers):Promise.resolve(),[batchid]);
 useEffect(()=>{setMembers([]);setEligible([]);setSelected([]);if(batchid)run(load);},[batchid,run,load]);
 const changeScope=value=>{setScope(value);setEligible([]);setSelected([]);};
 return <Stack spacing={2}>{feedback}<Selection value={scope} onChange={changeScope} withBatch/>{batchid&&<><Tabs value={tab} onChange={(_,value)=>{setTab(value);setSelected([]);}}><Tab value="existing" label="Existing students"/><Tab value="new" label="Add new students"/></Tabs>{tab==='new'&&<PaidFilters key={batchid} batchid={batchid} busy={busy} onLoad={next=>run(async()=>{setFilters(next);setEligible(await request('/eligible',{batchid,filters:next}));setSelected([]);})}/>}<Table rows={tab==='existing'?members:eligible} columns={tab==='existing'?memberColumns:paidColumns} selected={selected} onSelect={setSelected} busy={busy}/><Stack direction="row" spacing={1}>{tab==='new'?<Button variant="contained" startIcon={<Add/>} disabled={busy||!selected.length} onClick={()=>run(async()=>{const result=await request('/members',{batchid,regnos:selected,filters});await load();setEligible(old=>old.filter(row=>!selected.includes(row._id)));setSelected([]);notify(result.message);})}>Add selected students</Button>:<><Button startIcon={<Refresh/>} disabled={busy} onClick={()=>run(load)}>Refresh</Button><Button startIcon={<Delete/>} color="error" disabled={busy||!selected.length} onClick={()=>{if(window.confirm('Remove selected students and clear their practical batch timetable in examroll?'))run(async()=>{const result=await request('/members/delete',{batchid,ids:selected});await load();setSelected([]);notify(result.message);});}}>Remove selected</Button></>}</Stack></>}</Stack>;
}
export function SlotEditor({initial={},busy,onSave}){
 const [date,setDate]=useState(initial.examdate||''),[slot,setSlot]=useState(initial.examslot||'');
 return <Stack component="form" spacing={2} onSubmit={event=>{event.preventDefault();onSave({examdate:date,examslot:slot});}}><TextField required label="Exam date" type="date" InputLabelProps={{shrink:true}} value={date} onChange={e=>setDate(e.target.value)}/><TextField required label="Exam slot" value={slot} onChange={e=>setSlot(e.target.value)} inputProps={{maxLength:150}}/><Box><Button type="submit" startIcon={<Save/>} variant="contained" disabled={busy||!date||!slot.trim()}>Save timetable</Button></Box></Stack>;
}
const scheduleColumns=columnsFor(['program','programcode','regulation','semester','course','coursecode','examdate','examslot','students']);
function Timetable({editOnly}){
 const [scope,setScope]=useState(blank),[rows,setRows]=useState([]),[edit,setEdit]=useState(null),[revision,setRevision]=useState(0),[selected,setSelected]=useState([]);
 const {busy,run,notify,feedback}=useActions();
 const load=()=>request('/timetable?'+new URLSearchParams({academicyear:scope.academicyear,examcode:scope.examcode,batchid:scope.batchid})).then(setRows);
 const columns=useMemo(()=>[{field:'actions',headerName:'Actions',width:90,renderCell:({row})=><IconButton title="Edit timetable" disabled={!row.courseid} onClick={()=>setEdit(row)}><Edit/></IconButton>},...scheduleColumns],[]);
 const clear=()=>{
  const courseids=[...new Set(rows.filter(row=>selected.includes(row._id)).map(row=>row.courseid))];
  if(courseids.some(id=>!id))return notify('A selected course no longer exists in regulation course map');
  if(window.confirm('Clear dates and exam slots for selected courses and all matching batch members?'))run(async()=>{const result=await request('/timetable/delete',{batchid:scope.batchid,courseids});setSelected([]);await load();notify(result.message);});
 };
 return <Stack spacing={2}>{feedback}
 <Selection value={scope} withBatch withCourse={!editOnly} onChange={value=>{setScope(value);setRows([]);setSelected([]);setRevision(n=>n+1);}}/>
 {!editOnly&&scope.batchid&&scope.courseid&&<SlotEditor key={revision} busy={busy} onSave={data=>run(async()=>{const result=await request('/timetable',{...scope,...data});await load();notify(result.message);})}/>}
 <Stack direction="row" spacing={1}><Button disabled={busy||!scope.batchid} startIcon={<Refresh/>} variant="outlined" onClick={()=>run(load)}>Load timetable from examroll</Button><Button startIcon={<Delete/>} color="error" disabled={busy||!selected.length} onClick={clear}>Clear selected timetables</Button></Stack>
 <Table rows={rows} columns={columns} busy={busy} selected={selected} onSelect={setSelected}/>
 <Dialog open={!!edit} fullWidth maxWidth="sm" onClose={()=>{if(!busy)setEdit(null);}}><DialogTitle>Edit practical timetable</DialogTitle><DialogContent>{edit&&<Stack spacing={2} sx={{pt:1}}><Typography>{edit.course} ({edit.coursecode}) · {edit.program}</Typography><SlotEditor key={edit._id} initial={edit} busy={busy} onSave={data=>run(async()=>{const result=await request('/timetable',{...scope,programcode:edit.programcode,courseid:edit.courseid,...data});setEdit(null);await load();notify(result.message);})}/></Stack>}</DialogContent></Dialog></Stack>;
}
export default function PracticalBatchPage({page='master'}){
 const titles={master:'Practical batch',assign:'Practical batch assign',timetable:'Practical batch timetable',edit:'Practical batch timetable edit'};
 return <MenuPageShell title={titles[page]}><Box sx={{p:{xs:1,md:3}}}>{page==='master'?<Master/>:page==='assign'?<Assign/>:<Timetable editOnly={page==='edit'}/>}</Box></MenuPageShell>;
}
