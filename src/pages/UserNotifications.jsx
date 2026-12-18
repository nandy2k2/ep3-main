import Localized, {UiText} from '../localization/Localized';
import React,{useEffect,useState} from "react";
import {Alert,Autocomplete,Badge,Button,Dialog,DialogContent,DialogTitle,IconButton,LinearProgress,Paper,Stack,TextField,Typography} from "@mui/material";
import {NotificationsOutlined} from "@mui/icons-material";
import MenuPageShell from "./MenuPageShell";
import ep1 from "../api/ep1";
import global1 from "./global1";
export const transferApi=async(path,data)=>(await ep1({url:"/api/v2/lead-transfer-notifications"+path,method:data===undefined?"get":"post",data,headers:{Authorization:`Bearer ${global1.token}`}})).data;
export function NotificationBell(){
 const [data,setData]=useState({rows:[],unread:0}),[open,setOpen]=useState(false),[error,setError]=useState("");
 const load=()=>transferApi("/inbox").then(setData).catch(()=>{});
 useEffect(()=>{if(!global1.token)return;load();const timer=setInterval(load,60000);return()=>clearInterval(timer);},[]);
 if(!global1.token||String(global1.role||"").trim().toLowerCase()==="student")return null;
 return <><Localized  fields={["title"]} element={<IconButton color="inherit" title="Notifications" onClick={()=>{setOpen(true);load();}}><Badge badgeContent={data.unread} color="error"><NotificationsOutlined/></Badge></IconButton>}/><Dialog open={open} fullWidth maxWidth="sm" onClose={()=>setOpen(false)}><DialogTitle><UiText text="Notifications"/><Button onClick={()=>setOpen(false)}><UiText text="Close"/></Button></DialogTitle><DialogContent><Stack spacing={1}>{error&&<Alert severity="error">{error}</Alert>}{!data.rows.length&&<Typography><UiText text="No notifications"/></Typography>}{data.rows.map(row=><Paper variant="outlined" key={row._id} sx={{p:2,bgcolor:row.read?"background.paper":"action.hover"}}><Typography fontWeight={row.read?500:800}>{row.title} {!row.read&&" · Unread"}</Typography><Typography variant="caption">{new Date(row.createdAt).toLocaleString()}</Typography><Typography sx={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{row.text}</Typography>{row.filelink&&<Button href={row.filelink} target="_blank" rel="noreferrer"><UiText text="Attachment"/></Button>}{row.link&&<Button href={row.link}><UiText text="Open link"/></Button>}{!row.read&&<Button onClick={async()=>{try{await transferApi("/read/"+row._id,{});load();}catch(e){setError(e.message);}}}><UiText text="Mark read"/></Button>}</Paper>)}</Stack></DialogContent></Dialog></>;
}
export default function TransferNotificationPage({page}){
 return <MenuPageShell title={page==="notify"?"Add Notification":page==="workflow"?"Lead Transfer Workflow":"Lead Transfer Requests"}><Content key={page} page={page}/></MenuPageShell>;
}
function Content({page}){
 const [rows,setRows]=useState([]),[users,setUsers]=useState([]),[approvers,setApprovers]=useState([]),[selected,setSelected]=useState(null),[form,setForm]=useState({title:"",text:"",filelink:"",link:""}),[search,setSearch]=useState(""),[message,setMessage]=useState(""),[busy,setBusy]=useState(false),[remarks,setRemarks]=useState({});
 const run=async fn=>{setBusy(true);setMessage("");try{await fn();}catch(e){setMessage(e.response?.data?.message||e.message);}finally{setBusy(false);}};
 const load=async()=>{if(page==="workflow"){const [u,a]=await Promise.all([transferApi("/approvers"),transferApi("/workflow")]);setUsers(u);setApprovers(a);}else if(page!=="notify")setRows(await transferApi("/requests"));};
 useEffect(()=>{run(load);},[]); // eslint-disable-line react-hooks/exhaustive-deps
 useEffect(()=>{if(page!=="notify")return;const timer=setTimeout(()=>transferApi("/users?search="+encodeURIComponent(search)).then(setUsers).catch(()=>{}),250);return()=>clearTimeout(timer);},[page,search]);
 return <Stack spacing={2} sx={{p:3}}>{busy&&<LinearProgress/>}{message&&<Alert severity="info">{message}</Alert>}
 {page==="notify"?<>
 <Autocomplete options={users} value={selected} getOptionLabel={row=>`${row.name} | ${row.email}`} isOptionEqualToValue={(a,b)=>a._id===b._id} filterOptions={rows=>rows} onInputChange={(_,v,r)=>{if(r==="input")setSearch(v);}} onChange={(_,v)=>setSelected(v)} renderInput={params=><TextField {...params} label={<UiText text="Recipient"/>} />}/>
 {["title","text","filelink","link"].map(field=><TextField key={field} label={{title:"Title",text:"Notification text",filelink:"Document link",link:"Other link"}[field]} value={form[field]} multiline={field==="text"} minRows={field==="text"?3:undefined} onChange={e=>setForm(old=>({...old,[field]:e.target.value}))}/>)}
 <Button component="label" disabled={busy}><UiText text="Upload PDF / image to AWS"/><input hidden type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={e=>{const file=e.target.files?.[0];e.target.value="";if(file)run(async()=>{const body=new FormData();body.append("file",file);const result=await transferApi("/upload",body);setForm(old=>({...old,filelink:result.url}));});}}/></Button>
 <Button variant="contained" disabled={busy||!selected||!form.title||!form.text} onClick={()=>run(async()=>setMessage((await transferApi("/notify",{...form,userid:selected._id})).message))}><UiText text="Send notification"/></Button>
 </>:page==="workflow"?<>
 <Autocomplete options={users.filter(user=>!approvers.includes(user.email))} value={selected} onChange={(_,v)=>setSelected(v)} getOptionLabel={row=>`${row.name} | ${row.email}`} renderInput={params=><TextField {...params} label={<UiText text="Approver"/>} />}/>
 <Button disabled={!selected} onClick={()=>{setApprovers(old=>[...old,selected.email]);setSelected(null);}}><UiText text="Add level"/></Button>
 {approvers.map((email,index)=><Stack key={email} direction="row" spacing={1}><Typography sx={{flex:1}}><UiText text="Level "/>{index+1}: {users.find(user=>user.email===email)?.name} ({email})</Typography><Button onClick={()=>setApprovers(old=>old.filter(value=>value!==email))}><UiText text="Remove"/></Button></Stack>)}
 <Button variant="contained" disabled={busy||!approvers.length} onClick={()=>run(async()=>setMessage((await transferApi("/workflow",{approvers})).message))}><UiText text="Save workflow"/></Button>
 </>:<><Button onClick={()=>run(load)}><UiText text="Refresh"/></Button>{rows.map(row=><Paper key={row._id} variant="outlined" sx={{p:2}}><Stack spacing={1}><Typography fontWeight={700}>{row.requestername} ({row.requester})</Typography><Typography><UiText text="Lead ID: "/>{row.leadid} | {row.status}<UiText text="| Level "/>{row.step+1}</Typography>{row.canapprove&&<><Localized  fields={["label"]} element={<TextField multiline label={<UiText text="Remarks"/>}  value={remarks[row._id]||""} onChange={e=>setRemarks(old=>({...old,[row._id]:e.target.value}))}/>}/><Stack direction="row">{["Approved","Rejected"].map(decision=><Button key={decision} disabled={busy||(decision==="Rejected"&&!remarks[row._id]?.trim())} onClick={()=>run(async()=>{await transferApi("/decision/"+row._id,{decision,remarks:remarks[row._id]});await load();setMessage("Decision recorded");})}>{decision==="Approved"?"Approve":"Reject"}</Button>)}</Stack></>}</Stack></Paper>)}</>}
 </Stack>;
}
