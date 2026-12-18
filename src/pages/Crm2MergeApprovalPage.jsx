/* localized report labels */
/* localized dynamic props */
import Localized from '../localization/Localized';
import {UiText} from '../localization/Localized';
import React,{useEffect,useState} from "react";
import {Alert,Autocomplete,Box,Button,Checkbox,Dialog,DialogContent,DialogTitle,LinearProgress,Paper,Stack,Table,TableBody,TableCell,TableHead,TableRow,TextField,Typography} from "@mui/material";
import MenuPageShell from "./MenuPageShell";
import ep1 from "../api/ep1";
import global1 from "./global1";
const api=async(path,data)=>(await ep1({url:"/api/v2/crm2-merge-approval"+path,method:data===undefined?"get":"post",data,headers:{Authorization:`Bearer ${global1.token}`}})).data;
const value=v=>v==null?"-":typeof v==="object"?JSON.stringify(v,null,2):String(v);
export default function Crm2MergeApprovalPage({workflow=false}){
 return <Localized  fields={["title"]} element={<MenuPageShell title={workflow?"Merge Lead Approval Workflow":"Approve Merge Lead"}><Content key={String(workflow)} workflow={workflow}/></MenuPageShell>}/>;
}
function Content({workflow}){
 const [rows,setRows]=useState([]),[users,setUsers]=useState([]),[approvers,setApprovers]=useState([]),[selected,setSelected]=useState(null),[comparison,setComparison]=useState(null),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 const run=async fn=>{setBusy(true);setMessage("");try{await fn();}catch(e){setMessage(e.response?.data?.message||e.message);}finally{setBusy(false);}};
 const load=async()=>{
  if(workflow){const data=await api("/workflow");setUsers(data.users);setApprovers(data.approvers);}
  else setRows(await api("/requests"));
 };
 useEffect(()=>{run(load);},[]); // eslint-disable-line react-hooks/exhaustive-deps
 return <Stack spacing={2} sx={{p:3}}>{busy&&<LinearProgress/>}{message&&<Alert severity="info"><UiText text={message}/></Alert>}
 {workflow?<>
  <Autocomplete options={users.filter(user=>!approvers.includes(user.email))} value={selected} onChange={(_,v)=>setSelected(v)} getOptionLabel={row=>`${row.name} | ${row.email}`} renderInput={params=><TextField {...params} label={<UiText text="Search approver"/>} />}/>
  <Button disabled={!selected||busy} onClick={()=>{setApprovers(old=>[...old,selected.email]);setSelected(null);}}><UiText text="Add level"/></Button>
  {approvers.map((email,index)=><Stack key={email} direction="row"><Typography sx={{flex:1}}><UiText text="Level "/>{index+1}: {users.find(user=>user.email===email)?.name} ({email})</Typography><Button onClick={()=>setApprovers(old=>old.filter(v=>v!==email))}><UiText text="Remove"/></Button></Stack>)}
  <Button disabled={busy||!approvers.length} variant="contained" onClick={()=>run(async()=>setMessage((await api("/workflow",{approvers})).message))}><UiText text="Save workflow"/></Button>
 </>:<><Button disabled={busy} onClick={()=>run(load)}><UiText text="Refresh"/></Button>{rows.map(row=><Paper key={row._id} variant="outlined" sx={{p:2}}><Typography>{row.ids.join(" / ")}</Typography><Typography>{row.status}<UiText text="| Level "/>{row.step+1} | {new Date(row.createdAt).toLocaleString()}</Typography><Button disabled={busy||!row.canapprove} onClick={()=>run(async()=>setComparison({id:row._id,...await api("/compare/"+row._id)}))}><UiText text="Review side by side"/></Button></Paper>)}</>}
 <Dialog open={!!comparison} fullWidth maxWidth="xl" onClose={()=>{if(!busy)setComparison(null);}}><DialogTitle><UiText text="Compare and approve merge"/><Button disabled={busy} onClick={()=>setComparison(null)}><UiText text="Close"/></Button></DialogTitle><DialogContent>{comparison&&<Compare key={comparison.id} data={comparison} busy={busy} decide={body=>run(async()=>{const result=await api("/decision/"+comparison.id,body);setComparison(null);await load();setMessage(result.message);})}/>}</DialogContent></Dialog>
 </Stack>;
}
function Compare({data,busy,decide}){
 const [primary,setPrimary]=useState(String(data.leads[0]._id)),[choices,setChoices]=useState(()=>Object.fromEntries(data.fields.filter(f=>f.editable).map(f=>[f.field,String(data.leads[0]._id)])));
 return <Stack spacing={2}>
 <Box sx={{overflowX:"auto"}}><Table size="small" sx={{minWidth:800,tableLayout:"fixed"}}><TableHead><TableRow><TableCell><UiText text="Field"/></TableCell>{data.leads.map(lead=><TableCell key={lead._id}><Typography fontWeight={700}>{lead.name}</Typography><Typography variant="caption"><UiText text="Created: "/>{new Date(lead.createdAt||lead.dateadded).toLocaleString()}</Typography><Typography variant="body2">{lead._id}</Typography><Checkbox checked={primary===String(lead._id)} onChange={()=>setPrimary(String(lead._id))}/><UiText text="Primary"/></TableCell>)}</TableRow></TableHead><TableBody>{data.fields.map(field=><TableRow key={field.field}><TableCell>{field.label}{!field.editable&&" (kept from primary)"}</TableCell>{data.leads.map(lead=><TableCell key={lead._id} sx={{verticalAlign:"top",whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{field.editable&&<Checkbox checked={choices[field.field]===String(lead._id)} onChange={()=>setChoices(old=>({...old,[field.field]:String(lead._id)}))}/>} {value(lead[field.field])}</TableCell>)}</TableRow>)}</TableBody></Table></Box>
 <Stack direction="row" spacing={1}><Button disabled={busy} variant="contained" onClick={()=>decide({decision:"Approved",primaryId:primary,choices,versions:data.versions})}><UiText text="Approve selected merge"/></Button><Button color="error" disabled={busy} onClick={()=>decide({decision:"Rejected"})}><UiText text="Reject"/></Button></Stack>
 </Stack>;
}
