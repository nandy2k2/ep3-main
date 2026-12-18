import React,{useCallback,useEffect,useMemo,useState} from 'react';
import {Alert,Autocomplete,Box,Button,Checkbox,Chip,Dialog,DialogActions,DialogContent,DialogTitle,Grid,IconButton,LinearProgress,Snackbar,Stack,Tab,Tabs,TextField,Tooltip,Typography} from '@mui/material';
import {Add,ArrowUpward,Close,Delete,Edit,Refresh,Save,Send,UploadFile,Visibility} from '@mui/icons-material';
import {DataGrid,GridToolbar} from '@mui/x-data-grid';
import MenuPageShell from './MenuPageShell';
import ep1 from '../api/ep1';
import global1 from './global1';
const root='/api/v2/course-design';
const request=async(path,data,signal)=>(await ep1({url:root+path,method:data===undefined?'get':'post',data,signal,headers:{Authorization:`Bearer ${global1.token}`}})).data;
const titles={assignments:'Workload design',workflow:'Course design approval workflow',content:'Course design',review:'Course design approvals'};
const labels={academicyear:'Academic year',regulation:'Regulation',program:'Program',programcode:'Program code',type:'Type',subject:'Subject',semester:'Semester',course:'Course',coursecode:'Course code',facultyname:'Faculty',facultyemail:'Faculty email',startdate:'Start date',enddate:'End date',hoursperweek:'Hours per week',module:'Modules',status:'Status',title:'Title',owner:'Submitted by'};
const rowId=row=>row._id;
const columnsFor=fields=>fields.map(field=>({field,headerName:labels[field]||field,minWidth:field==='course'||field==='title'?220:150,flex:1}));
const assignmentFields=['academicyear','regulation','program','programcode','semester','course','coursecode','facultyname','facultyemail','startdate','enddate','hoursperweek','module'];
const assignmentColumns=columnsFor(assignmentFields);
const statuses=['Draft','Submitted','Approved','Rejected'];
const empty=[];
function useActions(){
 const [busy,setBusy]=useState(false),[notice,setNotice]=useState(null);
 const run=useCallback(async fn=>{setBusy(true);try{return await fn();}catch(e){setNotice({error:true,text:e.response?.data?.message||e.message});}finally{setBusy(false);}},[]);
 const notify=useCallback(text=>setNotice({text}),[]);
 return {run,busy,notify,feedback:<>{busy&&<LinearProgress/>}<Snackbar open={!!notice} autoHideDuration={6500} anchorOrigin={{vertical:'top',horizontal:'center'}} onClose={()=>setNotice(null)}><Alert variant="filled" severity={notice?.error?'error':'success'} onClose={()=>setNotice(null)}>{notice?.text}</Alert></Snackbar></>};
}
const Results=React.memo(function Results({rows,columns,selected,onSelect,loading}){
 return <Box sx={{height:470,width:'100%'}}><DataGrid rows={rows} getRowId={rowId} columns={columns} loading={loading} checkboxSelection={!!onSelect} rowSelectionModel={selected||empty} onRowSelectionModelChange={onSelect} disableRowSelectionOnClick slots={{toolbar:GridToolbar}} slotProps={{toolbar:{showQuickFilter:true}}} pageSizeOptions={[10,25,50,100]}/></Box>;
});
function SourceDialog({path,close}){
 return <Dialog open={!!path} fullWidth maxWidth="xl" onClose={close}><DialogTitle>Add master data<IconButton title="Close" onClick={close} sx={{float:'right'}}><Close/></IconButton></DialogTitle><DialogContent sx={{p:0,height:'80vh'}}>{path&&<iframe title="Add master data" src={`${path}?embedded=1`} style={{border:0,width:'100%',height:'100%'}}/>}</DialogContent></Dialog>;
}
function Choice({label,options=empty,value,onChange,multiple=false,add,disabled=false,onRefresh}){
 const [path,setPath]=useState('');
 const choices=useMemo(()=>add?[{__add:true,label:`Add ${label.toLowerCase()}`},...options]:options,[add,label,options]);
 const optionLabel=row=>typeof row==='string'?row:row?.__add?row.label:row?.label||[row?.name||row?.course||row?.program,row?.email||row?.coursecode||row?.programcode].filter(Boolean).join(' · ');
 return <><Autocomplete multiple={multiple} disableCloseOnSelect={multiple} size="small" options={choices} value={value||(multiple?[]:null)} disabled={disabled} getOptionLabel={optionLabel} isOptionEqualToValue={(a,b)=>typeof a==='string'?a===b:a._id===b._id} onChange={(_,next)=>{if(multiple?next.some(row=>row?.__add):next?.__add){setPath(add);return;}onChange(next);}} renderOption={(props,row,{selected})=><li {...props} key={typeof row==='string'?row:row._id||'add'}>{row?.__add?<Add fontSize="small"/>:multiple?<Checkbox checked={selected}/>:null}{optionLabel(row)}</li>} renderInput={params=><TextField {...params} label={label}/>}/><SourceDialog path={path} close={()=>{setPath('');onRefresh?.();}}/></>;
}
function Staff({value,onChange,label='Faculty'}){
 const [search,setSearch]=useState(''),[options,setOptions]=useState([]),[path,setPath]=useState(''),[revision,setRevision]=useState(0);
 useEffect(()=>{const controller=new AbortController();const timer=setTimeout(()=>request('/users?search='+encodeURIComponent(search),undefined,controller.signal).then(setOptions).catch(()=>{}),250);return()=>{controller.abort();clearTimeout(timer);};},[search,revision]);
 return <><Autocomplete size="small" options={[{_id:'add',name:'Add non-student user'},...options]} filterOptions={rows=>rows} value={value} inputValue={search} isOptionEqualToValue={(a,b)=>a._id===b._id} getOptionLabel={row=>[row.name,row.email].filter(Boolean).join(' · ')} onInputChange={(_,v)=>setSearch(v)} onChange={(_,row)=>{if(row?._id==='add')setPath('/mbuser');else onChange(row);}} renderInput={params=><TextField {...params} label={label}/>}/><SourceDialog path={path} close={()=>{setPath('');setRevision(n=>n+1);}}/></>;
}
export function AssignmentEditor({record={},busy,onSave,onCancel}){
 const [revision,setRevision]=useState(0);
 const refresh=()=>setRevision(n=>n+1);
 const [form,setForm]=useState(()=>({academicyear:'',regulation:'',programcode:'',type:'',subject:'',semester:'',modules:[],hoursperweek:0,startdate:'',enddate:'',...record}));
 const [faculty,setFaculty]=useState(record.facultyemail?{_id:record.facultyid||record.facultyemail,name:record.facultyname,email:record.facultyemail}:null);
 const [courseids,setCourseids]=useState(record.coursemapid?[record.coursemapid]:[]),[options,setOptions]=useState({}),[error,setError]=useState(''),[loading,setLoading]=useState(false);
 const {academicyear,regulation,programcode,type,subject,semester}=form;
 useEffect(()=>{
  const controller=new AbortController();setLoading(true);
  request('/options?'+new URLSearchParams({academicyear,regulation,programcode,type,subject,semester}),undefined,controller.signal).then(setOptions).catch(e=>{if(!controller.signal.aborted)setError(e.response?.data?.message||e.message);}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});
  return()=>controller.abort();
 },[academicyear,regulation,programcode,type,subject,semester,revision]);
 const change=(key,value)=>setForm(old=>({...old,[key]:value}));
 const select=(key,value)=>{const order=['academicyear','regulation','programcode','type','subject','semester'],index=order.indexOf(key);setForm(old=>({...old,[key]:value,...Object.fromEntries(order.slice(index+1).map(k=>[k,''])),modules:[]}));setCourseids([]);};
 const courses=options.courses||empty,programs=options.programs||empty,selectedCourses=courses.filter(row=>courseids.includes(row._id));
 const modules=[...new Set((options.syllabus||[]).filter(row=>selectedCourses.some(course=>course.coursecode===row.coursecode)).map(row=>row.module).filter(Boolean))];
 const submit=event=>{event.preventDefault();if(!faculty?._id||!courseids.length)return setError('Select faculty and at least one course');onSave({...form,id:record._id,facultyid:faculty._id,courseids});};
 return <Stack component="form" spacing={2} onSubmit={submit}>{error&&<Alert severity="error">{error}</Alert>}{loading&&<LinearProgress/>}<Grid container spacing={2}>
 {['academicyear','regulation'].map((key,i)=><Grid item xs={12} sm={6} key={key}><Choice label={labels[key]} options={options[i===0?'years':'regulations']||empty} value={form[key]} onChange={v=>select(key,v||'')} add={i===0?'/programmanagement':'/regulationmaster'} onRefresh={refresh}/></Grid>)}
 <Grid item xs={12} sm={8}><Choice label="Program" options={programs} value={programs.find(row=>row.programcode===programcode)||null} onChange={row=>select('programcode',row?.programcode||'')} add="/programmanagement" onRefresh={refresh}/></Grid><Grid item xs={12} sm={4}><TextField fullWidth size="small" label="Program code" value={programcode} InputProps={{readOnly:true}}/></Grid>
 {['type','subject','semester'].map(key=><Grid item xs={12} sm={4} key={key}><Choice label={labels[key]} options={options[key==='type'?'types':key==='subject'?'subjects':'semesters']||empty} value={form[key]} onChange={v=>select(key,v||'')} add={key==='semester'?'/semester-master':key==='subject'?'/regulationsubjects':'/regulationcoursemap'} onRefresh={refresh}/></Grid>)}
 <Grid item xs={12}><Choice label="Courses" options={courses} value={record._id?selectedCourses[0]||null:selectedCourses} multiple={!record._id} onChange={value=>{const next=record._id?(value?[value]:[]):value;setCourseids(next.map(row=>row._id));change('modules',[]);}} add="/regulationcoursemap" onRefresh={refresh}/></Grid>
 <Grid item xs={12}><Choice label="Modules" options={modules} multiple value={form.modules} onChange={v=>change('modules',v)} add="/syllabus" onRefresh={refresh}/></Grid>
 <Grid item xs={12} sm={8}><Staff value={faculty} onChange={setFaculty}/></Grid><Grid item xs={12} sm={4}><TextField size="small" fullWidth label="Faculty email" value={faculty?.email||''} InputProps={{readOnly:true}}/></Grid>
 {['startdate','enddate'].map(key=><Grid item xs={12} sm={4} key={key}><TextField fullWidth required size="small" label={labels[key]} type="date" value={form[key]} InputLabelProps={{shrink:true}} inputProps={key==='enddate'?{min:form.startdate}:undefined} onChange={e=>change(key,e.target.value)}/></Grid>)}
 <Grid item xs={12} sm={4}><TextField fullWidth size="small" label="Hours per week" type="number" value={form.hoursperweek} inputProps={{min:0,step:0.5}} onChange={e=>change('hoursperweek',e.target.value)}/></Grid>
 </Grid><Stack direction="row" spacing={1}><Button type="submit" variant="contained" startIcon={<Save/>} disabled={busy||loading}>Save assignment</Button><Button onClick={onCancel} disabled={busy}>Cancel</Button></Stack></Stack>;
}
function Assignments(){
 const [rows,setRows]=useState([]),[record,setRecord]=useState(null),[selected,setSelected]=useState([]);
 const {run,busy,notify,feedback}=useActions();
 const load=useCallback(()=>request('/assignments').then(setRows),[]);
 useEffect(()=>{run(load);},[run,load]);
 const edit=useCallback(row=>setRecord(row),[]);
 const columns=useMemo(()=>[{field:'actions',headerName:'Actions',width:90,sortable:false,renderCell:({row})=><Tooltip title="Edit assignment"><IconButton onClick={()=>edit(row)}><Edit/></IconButton></Tooltip>},...assignmentColumns],[edit]);
 return <Stack spacing={2}>{feedback}<Stack direction="row" spacing={1}><Button variant="contained" startIcon={<Add/>} onClick={()=>setRecord({})}>Assign course</Button><Button startIcon={<Refresh/>} disabled={busy} onClick={()=>run(load)}>Refresh</Button><Button color="error" startIcon={<Delete/>} disabled={!selected.length||busy} onClick={()=>{if(window.confirm('Delete selected assignments without saved designs?'))run(async()=>{await request('/assignments/delete',{ids:selected});setSelected([]);await load();notify('Assignments deleted');});}}>Bulk delete</Button></Stack><Results rows={rows} columns={columns} selected={selected} onSelect={setSelected} loading={busy}/>
 <Dialog open={!!record} fullWidth maxWidth="md" onClose={()=>{if(!busy)setRecord(null);}}><DialogTitle>{record?._id?'Edit workload design':'Assign course design'}</DialogTitle><DialogContent>{record&&<Box sx={{pt:1}}><AssignmentEditor key={record._id||'new'} record={record} busy={busy} onCancel={()=>setRecord(null)} onSave={data=>run(async()=>{const result=await request('/assignments',data);setRecord(null);await load();notify(result.message);})}/></Box>}</DialogContent></Dialog></Stack>;
}
function Workflow(){
 const [rows,setRows]=useState([]),[user,setUser]=useState(null);
 const {run,busy,notify,feedback}=useActions();
 useEffect(()=>{run(async()=>setRows((await request('/workflow')).map(row=>({...row,_id:row.userid}))));},[run]);
 return <Stack spacing={2}>{feedback}<Staff value={user} onChange={setUser} label="Approver"/><Box><Button startIcon={<Add/>} disabled={!user||rows.some(row=>row._id===user._id)} onClick={()=>{setRows(old=>[...old,user]);setUser(null);}}>Add approval level</Button></Box>{rows.map((row,index)=><Stack key={row._id} direction="row" spacing={1} alignItems="center"><Typography sx={{flex:1,overflowWrap:'anywhere'}}>Level {index+1}: {row.name} ({row.email})</Typography><Tooltip title="Move up"><span><IconButton disabled={!index||busy} onClick={()=>setRows(old=>{const next=[...old];[next[index-1],next[index]]=[next[index],next[index-1]];return next;})}><ArrowUpward/></IconButton></span></Tooltip><Tooltip title="Remove level"><IconButton disabled={busy} onClick={()=>setRows(old=>old.filter(item=>item._id!==row._id))}><Delete/></IconButton></Tooltip></Stack>)}<Box><Button variant="contained" startIcon={<Save/>} disabled={!rows.length||busy} onClick={()=>run(async()=>{const result=await request('/workflow',{ids:rows.map(row=>row._id)});notify(result.message);})}>Save workflow</Button></Box></Stack>;
}
function Documents({documents}){
 return <Stack spacing={1}>{documents.map((doc,index)=><Button key={index} component="a" href={doc.url} target="_blank" rel="noopener noreferrer" sx={{justifyContent:'flex-start',overflowWrap:'anywhere'}}>{doc.name}</Button>)}</Stack>;
}
export function DesignEditor({assignment,busy,onSave,onClose}){
 const submission=assignment.submission;
 const [title,setTitle]=useState(submission?.title||assignment.course),[content,setContent]=useState(submission?.content||''),[documents,setDocuments]=useState(submission?.documents||[]),[name,setName]=useState(''),[link,setLink]=useState(''),[uploading,setUploading]=useState(false),[error,setError]=useState('');
 const locked=submission&&!['Draft','Rejected'].includes(submission.status);
 const upload=async event=>{const files=[...(event.target.files||[])];event.target.value='';setUploading(true);setError('');try{for(const file of files){const body=new FormData();body.append('file',file);const doc=await request('/upload',body);setDocuments(old=>[...old,doc]);}}catch(e){setError(e.response?.data?.message||e.message);}finally{setUploading(false);}};
 const save=submit=>onSave({title,content,documents,submit});
 return <Stack spacing={2} sx={{pt:1}}><Typography>{assignment.program} ({assignment.programcode}) · {assignment.coursecode} · Semester {assignment.semester}</Typography><Typography>{assignment.startdate} to {assignment.enddate}</Typography><Chip sx={{alignSelf:'flex-start'}} label={submission?.status||'Draft'}/>{error&&<Alert severity="error">{error}</Alert>}{uploading&&<LinearProgress/>}
 <TextField label="Title" value={title} onChange={e=>setTitle(e.target.value)} disabled={locked||busy} inputProps={{maxLength:250}}/><TextField label="Course design content" multiline minRows={12} value={content} onChange={e=>setContent(e.target.value)} disabled={locked||busy} inputProps={{maxLength:200000}}/>
 <Documents documents={documents}/>{!locked&&<><Stack direction={{xs:'column',sm:'row'}} spacing={1}><TextField label="Document name" value={name} onChange={e=>setName(e.target.value)} size="small"/><TextField label="Document link" value={link} onChange={e=>setLink(e.target.value)} size="small" fullWidth/><Button disabled={!link||busy||uploading} startIcon={<Add/>} onClick={()=>{try{const url=new URL(link);if(!['https:','http:'].includes(url.protocol))throw Error('Use HTTP or HTTPS');setDocuments(old=>[...old,{name:name||'Document',url:url.href}]);setLink('');setName('');}catch{setError('Enter a valid HTTP or HTTPS link');}}}>Add</Button></Stack><Box><Button component="label" startIcon={<UploadFile/>} disabled={uploading||busy}>Upload documents to AWS<input hidden multiple type="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.png,.jpg,.jpeg" onChange={upload}/></Button></Box>{documents.map((doc,index)=><Stack key={index} direction="row" alignItems="center"><Typography sx={{flex:1,overflowWrap:'anywhere'}}>{doc.name}</Typography><IconButton title="Remove document" disabled={busy||uploading} onClick={()=>setDocuments(old=>old.filter((_,i)=>i!==index))}><Delete/></IconButton></Stack>)}</>}
 {submission?.history?.map((event,index)=><Typography key={index} variant="body2" sx={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{event.decision} · {event.by} · {new Date(event.date).toLocaleString()} {event.remarks?`— ${event.remarks}`:''}</Typography>)}
 <Stack direction="row" spacing={1}>{!locked&&<><Button startIcon={<Save/>} variant="outlined" disabled={busy||uploading} onClick={()=>save(false)}>Save draft</Button><Button startIcon={<Send/>} variant="contained" disabled={busy||uploading||!title.trim()||(!content.trim()&&!documents.length)} onClick={()=>save(true)}>Submit for approval</Button></>}<Button disabled={busy||uploading} onClick={onClose}>Close</Button></Stack></Stack>;
}
const designColumns=columnsFor(['academicyear','program','programcode','semester','course','coursecode','startdate','enddate','status']);
function MyDesigns(){
 const [rows,setRows]=useState([]),[edit,setEdit]=useState(null),[selected,setSelected]=useState([]),[tab,setTab]=useState('All');
 const {run,busy,notify,feedback}=useActions();
 const load=useCallback(()=>request('/mine').then(data=>setRows(data.map(row=>({...row,status:row.submission?.status||'Draft'})))),[]);
 useEffect(()=>{run(load);},[run,load]);
 const columns=useMemo(()=>[{field:'actions',headerName:'Actions',width:100,renderCell:({row})=><IconButton title="Open course design" onClick={()=>setEdit(row)}><Visibility/></IconButton>},...designColumns],[]);
 const visible=useMemo(()=>rows.filter(row=>tab==='All'||row.status===tab),[rows,tab]);
 return <Stack spacing={2}>{feedback}<Tabs value={tab} onChange={(_,v)=>{setTab(v);setSelected([]);}} variant="scrollable" scrollButtons="auto">{['All',...statuses].map(value=><Tab key={value} value={value} label={value}/>)}</Tabs><Stack direction="row" spacing={1}><Button startIcon={<Refresh/>} onClick={()=>run(load)} disabled={busy}>Refresh</Button><Button startIcon={<Delete/>} color="error" disabled={busy||!selected.length} onClick={()=>{const chosen=rows.filter(row=>selected.includes(row._id));if(chosen.some(row=>!row.submission||!['Draft','Rejected'].includes(row.status)))return notify('Select saved draft or rejected designs only');if(window.confirm('Delete selected draft designs?'))run(async()=>{await request('/designs/delete',{ids:chosen.map(row=>row.submission._id)});await load();setSelected([]);notify('Draft designs deleted');});}}>Bulk delete drafts</Button></Stack><Results rows={visible} columns={columns} selected={selected} onSelect={setSelected} loading={busy}/><Dialog open={!!edit} fullWidth maxWidth="lg" onClose={()=>{if(!busy)setEdit(null);}}><DialogTitle>Course design</DialogTitle><DialogContent>{edit&&<DesignEditor key={edit._id} assignment={edit} busy={busy} onClose={()=>setEdit(null)} onSave={data=>run(async()=>{const result=await request('/design/'+edit._id,data);setEdit(null);await load();notify(result.message);})}/>}</DialogContent></Dialog></Stack>;
}
function ReviewEditor({row,busy,onClose,onDecision}){
 const [remarks,setRemarks]=useState('');
 return <Stack spacing={2} sx={{pt:1}}><Typography variant="h6">{row.title}</Typography><Typography>{row.owner} · {row.assignment?.course} ({row.assignment?.coursecode})</Typography><Typography>Level {(row.step||0)+1} · {row.status}</Typography><Typography sx={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{row.content}</Typography><Documents documents={row.documents||[]}/>{row.history?.map((event,index)=><Typography key={index} sx={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{event.decision} · {event.by} · {new Date(event.date).toLocaleString()} {event.remarks}</Typography>)}{row.canapprove&&<TextField label="Remarks (required to reject)" multiline minRows={3} value={remarks} onChange={e=>setRemarks(e.target.value)}/>}<DialogActions><Button disabled={busy} onClick={onClose}>Close</Button>{row.canapprove&&<><Button color="error" disabled={busy||!remarks.trim()} onClick={()=>onDecision('Rejected',remarks)}>Reject</Button><Button variant="contained" disabled={busy} onClick={()=>onDecision('Approved',remarks)}>Approve</Button></>}</DialogActions></Stack>;
}
const reviewColumns=columnsFor(['title','owner','status']);
function Reviews(){
 const [rows,setRows]=useState([]),[selected,setSelected]=useState(null),[tab,setTab]=useState('Submitted');
 const {run,busy,notify,feedback}=useActions();
 const load=useCallback(()=>request('/reviews').then(setRows),[]);
 useEffect(()=>{run(load);},[run,load]);
 const columns=useMemo(()=>[{field:'actions',headerName:'Actions',width:110,renderCell:({row})=><Button onClick={()=>setSelected(row)}>{row.canapprove?'Review':'View'}</Button>},...reviewColumns],[]);
 return <Stack spacing={2}>{feedback}<Tabs value={tab} onChange={(_,v)=>setTab(v)}>{statuses.filter(s=>s!=='Draft').map(status=><Tab key={status} label={status} value={status}/>)}</Tabs><Box><Button startIcon={<Refresh/>} disabled={busy} onClick={()=>run(load)}>Refresh</Button></Box><Results rows={rows.filter(row=>row.status===tab)} columns={columns} loading={busy}/><Dialog open={!!selected} fullWidth maxWidth="lg" onClose={()=>{if(!busy)setSelected(null);}}><DialogTitle>Review course design</DialogTitle><DialogContent>{selected&&<ReviewEditor key={selected._id} row={selected} busy={busy} onClose={()=>setSelected(null)} onDecision={(decision,remarks)=>run(async()=>{const result=await request('/decision/'+selected._id,{decision,remarks});setSelected(null);await load();notify(result.message);})}/>}</DialogContent></Dialog></Stack>;
}
export default function CourseDesignPage({page='content'}){
 return <MenuPageShell title={titles[page]}><Box sx={{p:{xs:1,md:3}}}>{page==='assignments'?<Assignments/>:page==='workflow'?<Workflow/>:page==='review'?<Reviews/>:<MyDesigns/>}</Box></MenuPageShell>;
}
