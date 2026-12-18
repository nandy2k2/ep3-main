import React,{useCallback,useMemo,useState} from 'react';
import {Alert,Box,Button,Snackbar,Stack,Typography} from '@mui/material';
import {Refresh} from '@mui/icons-material';
import MenuPageShell from './MenuPageShell';
import {Selection,SlotEditor,Table} from './PracticalBatchPages';
import ep1 from '../api/ep1';
import global1 from './global1';
const root='/api/v2/practical-batch';
const request=async(path,body)=>(await ep1({url:root+path,method:body===undefined?'get':'post',data:body,headers:{Authorization:`Bearer ${global1.token}`}})).data;
const columns=[['student','Student'],['regno','Enrollment no'],['email','Email'],['program','Program'],['programcode','Program code'],['semester','Semester'],['regulation','Regulation'],['examrollstatus','Examroll match'],['examrollcount','Matching entries'],['examdate','Exam date'],['examslot','Exam slot']].map(([field,headerName])=>({field,headerName,minWidth:field==='examrollstatus'?230:170,flex:1}));
export default function PracticalBatchTimetable2Page(){return <MenuPageShell title="Practical batch timetable 2"><Content/></MenuPageShell>;}
function Content(){
 const [scope,setScope]=useState({academicyear:'',examcode:'',batchid:'',programcode:'',courseid:''}),[rows,setRows]=useState([]),[selected,setSelected]=useState([]),[loaded,setLoaded]=useState(false),[busy,setBusy]=useState(false),[notice,setNotice]=useState(null),[unmatched,setUnmatched]=useState([]);
 const load=useCallback(async()=>{const data=await request('/timetable-2/members?'+new URLSearchParams(scope));setRows(data.rows);setSelected(data.rows.map(row=>row._id));setLoaded(true);return data;},[scope]);
 const run=useCallback(async fn=>{setBusy(true);try{await fn();}catch(e){setNotice({text:e.response?.data?.message||e.message,severity:'error'});}finally{setBusy(false);}},[]);
 const save=useCallback(data=>run(async()=>{const result=await request('/timetable-2',{...scope,...data,memberids:selected});await load();setUnmatched(result.unmatched||[]);setNotice({text:result.message,severity:result.unmatched?.length?'warning':'success'});}),[run,scope,selected,load]);
 const unmatchedText=useMemo(()=>unmatched.map(row=>`${row.student||''} (${row.regno})`).join(', '),[unmatched]);
 return <Box sx={{p:{xs:1,md:3}}}><Stack spacing={2}>
 <Typography variant="h5">Practical batch timetable 2</Typography>
 <Box component="fieldset" disabled={busy} sx={{border:0,p:0,m:0,minWidth:0,'& .MuiGrid-container':{width:'100%',m:0},'& .MuiGrid-item':{pl:0,pr:{xs:0,md:2}}}}><Selection value={scope} withBatch withCourse onChange={value=>{setScope(value);setRows([]);setSelected([]);setLoaded(false);setUnmatched([]);}}/></Box>
 <Box><Button startIcon={<Refresh/>} variant="contained" disabled={busy||!scope.batchid} onClick={()=>run(load)}>Load assigned students</Button></Box>
 {loaded&&<><Typography>{rows.length} assigned students · {selected.length} selected</Typography><Table rows={rows} columns={columns} selected={selected} onSelect={setSelected} busy={busy}/></>}
 {loaded&&scope.courseid&&<SlotEditor key={JSON.stringify(scope)} busy={busy||!selected.length} onSave={save}/>}
 {unmatched.length>0&&<Alert severity="warning">No matching examroll entry for the selected program/course: {unmatchedText}. No new examroll entries were created.</Alert>}
 <Snackbar open={!!notice} autoHideDuration={9000} anchorOrigin={{vertical:'top',horizontal:'center'}} onClose={()=>setNotice(null)}><Alert variant="filled" severity={notice?.severity||'success'} onClose={()=>setNotice(null)}>{notice?.text}</Alert></Snackbar>
 </Stack></Box>;
}
