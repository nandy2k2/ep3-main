import React,{useEffect,useMemo,useState} from "react";
import {Alert,Autocomplete,Box,Button,Checkbox,Dialog,DialogActions,DialogContent,DialogTitle,FormControlLabel,Grid,LinearProgress,MenuItem,Paper,Snackbar,Stack,TextField,Typography} from "@mui/material";
import {DataGrid,GridToolbar} from "@mui/x-data-grid";
import ep1 from "../api/ep1";
import global1 from "./global1";
import MenuPageShell from "./MenuPageShell";

const api=async(path,data,signal)=>(await ep1({url:"/api/v2/temporary-access"+path,method:data===undefined?"get":"post",data,signal,headers:{Authorization:`Bearer ${global1.token}`}})).data;
const titles={request:"Additional Access Request",approvals:"Additional Access Approvals",workflow:"Additional Access Workflow",grant:"Grant Additional Access"};

function RequestDetails({row}){
  return <Stack spacing={0.5}>
    <Typography fontWeight={700}>{row.group}</Typography>
    {row.email&&<Typography variant="body2">{row.email}</Typography>}
    <Typography variant="body2">{row.start} to {row.permanent?"Permanent":row.end} | {row.status}{row.status==="Pending"?` (Level ${row.step+1})`:""}</Typography>
    <Typography variant="body2">{row.pages.map(page=>page.title).join(", ")}</Typography>
    {row.history?.filter(entry=>entry.remarks).map(entry=><Typography key={entry._id||entry.level} variant="body2">Level {entry.level}: {entry.remarks}</Typography>)}
  </Stack>;
}
function RequestForm({groups,busy,save,grant=false,children}){
  const [group,setGroup]=useState(null),[pages,setPages]=useState([]),[start,setStart]=useState(""),[end,setEnd]=useState("");
  const [permanent,setPermanent]=useState(false);
  return <Paper variant="outlined" sx={{p:2}} component="form" onSubmit={event=>{event.preventDefault();save({group:group.group,paths:pages.map(row=>row.path),start,end,...(grant?{permanent}:{})});}}>
    {children}
    <Grid container spacing={2}>
      <Grid item xs={12} md={4}><Autocomplete size="small" options={groups} value={group} getOptionLabel={row=>row.group} onChange={(_,row)=>{setGroup(row);setPages([]);}} renderInput={params=><TextField {...params} label="Menu group"/>}/></Grid>
      <Grid item xs={12} md={8}><Autocomplete multiple disableCloseOnSelect size="small" options={group?.pages||[]} value={pages} disabled={!group} getOptionLabel={row=>row.title} onChange={(_,rows)=>setPages(rows)} renderOption={(props,row,{selected})=><li {...props} key={row.path}><Checkbox checked={selected}/>{row.title}</li>} renderInput={params=><TextField {...params} label="Pages"/>}/></Grid>
      <Grid item xs={6} md={3}><TextField fullWidth required size="small" type="date" label="Start date" InputLabelProps={{shrink:true}} value={start} onChange={e=>setStart(e.target.value)}/></Grid>
      <Grid item xs={6} md={3}><TextField fullWidth required={!permanent} disabled={permanent} size="small" type="date" label="End date" InputLabelProps={{shrink:true}} value={permanent?"":end} onChange={e=>setEnd(e.target.value)}/>{grant&&<FormControlLabel control={<Checkbox checked={permanent} disabled={busy} onChange={e=>setPermanent(e.target.checked)}/>} label="Permanent access"/>}</Grid>
      <Grid item xs={12} md={6}><Button type="submit" variant="contained" disabled={busy||!group||!pages.length||!start||(!permanent&&(!end||end<start))}>{grant?"Grant additional access":"Submit request"}</Button></Grid>
    </Grid>
  </Paper>;
}
function Decision({row,busy,decide}){
  const [remarks,setRemarks]=useState("");
  return <Paper variant="outlined" sx={{p:2}}><Stack spacing={1}>
    <RequestDetails row={row}/>
    <TextField size="small" label="Remarks (required for rejection)" multiline value={remarks} onChange={e=>setRemarks(e.target.value)}/>
    <Stack direction="row" spacing={1}><Button variant="contained" disabled={busy} onClick={()=>decide(row,"Approved",remarks)}>Approve</Button><Button color="error" disabled={busy||!remarks.trim()} onClick={()=>decide(row,"Rejected",remarks)}>Reject</Button></Stack>
  </Stack></Paper>;
}
function Workflow({rows,setRows,busy,save}){
  const [search,setSearch]=useState(""),[staff,setStaff]=useState([]),[user,setUser]=useState(null);
  useEffect(()=>{
    const controller=new AbortController();
    const timer=setTimeout(()=>api("/staff?search="+encodeURIComponent(search),undefined,controller.signal).then(setStaff).catch(()=>{}),250);
    return ()=>{clearTimeout(timer);controller.abort();};
  },[search]);
  return <Paper variant="outlined" sx={{p:2}}><Stack spacing={2}>
    <Autocomplete size="small" options={staff} filterOptions={rows=>rows} value={user} getOptionLabel={row=>[row.name,row.email].filter(Boolean).join(" | ")} isOptionEqualToValue={(a,b)=>a._id===b._id} onInputChange={(_,value,reason)=>{if(reason==="input"||reason==="clear")setSearch(value);}} onChange={(_,value)=>setUser(value)} renderInput={params=><TextField {...params} label="Search approvers"/>}/>
    <Button disabled={busy||!user||rows.some(row=>row.userid===user?._id)} onClick={()=>{setRows(previous=>[...previous,{...user,userid:user._id}]);setUser(null);}}>Add approval level</Button>
    {rows.map((row,index)=><Stack key={row.userid} direction={{xs:"column",sm:"row"}} alignItems={{sm:"center"}}><Typography sx={{flex:1}}>Level {index+1}: {row.name} ({row.email})</Typography><Button disabled={busy||!index} onClick={()=>setRows(previous=>{const next=[...previous];[next[index-1],next[index]]=[next[index],next[index-1]];return next;})}>Move up</Button><Button disabled={busy} color="error" onClick={()=>setRows(previous=>previous.filter(item=>item.userid!==row.userid))}>Remove</Button></Stack>)}
    <Button variant="contained" disabled={busy||!rows.length} onClick={()=>save(rows.map(row=>row.userid))}>Save workflow</Button>
  </Stack></Paper>;
}
function Grant(){
  const [users,setUsers]=useState([]),[selected,setSelected]=useState([]),[search,setSearch]=useState(""),[groups,setGroups]=useState([]),[busy,setBusy]=useState(false),[notice,setNotice]=useState(null),[revision,setRevision]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    api("/catalog",undefined,controller.signal).then(setGroups).catch(e=>{if(!controller.signal.aborted)setNotice({error:true,text:e.response?.data?.message||e.message});});
    return ()=>controller.abort();
  },[]);
  useEffect(()=>{
    const controller=new AbortController();
    const timer=setTimeout(()=>api("/grant-users?search="+encodeURIComponent(search),undefined,controller.signal).then(setUsers).catch(e=>{if(!controller.signal.aborted)setNotice({error:true,text:e.response?.status===403?"Permission to grant additional access is required.":e.message});}),250);
    return ()=>{controller.abort();clearTimeout(timer);};
  },[search]);
  const save=async body=>{
    if(!selected.length){setNotice({error:true,text:"Select one or more users"});return;}
    setBusy(true);
    try{
      const result=await api("/grant",{...body,ids:selected.map(user=>user._id)});
      setNotice({text:result.message});setSelected([]);setRevision(value=>value+1);
    }catch(e){setNotice({error:true,text:e.response?.data?.message||e.message});}
    finally{setBusy(false);}
  };
  return <Stack spacing={2} sx={{p:{xs:1.5,md:3}}}>
    {busy&&<LinearProgress/>}
    <RequestForm key={revision} groups={groups} busy={busy} save={save} grant>
      <Autocomplete multiple disableCloseOnSelect size="small" sx={{mb:2}} options={[...selected,...users.filter(row=>!selected.some(user=>user._id===row._id))]} value={selected} disabled={busy} filterOptions={rows=>rows} getOptionLabel={row=>[row.name,row.email,row.role].filter(Boolean).join(" | ")} isOptionEqualToValue={(a,b)=>a._id===b._id} onChange={(_,rows)=>setSelected(rows)} onInputChange={(_,value,reason)=>{if(reason==="input"||reason==="clear")setSearch(value);}} renderOption={(props,row,{selected})=><li {...props} key={row._id}><Checkbox checked={selected}/>{row.name} | {row.email}</li>} renderInput={params=><TextField {...params} label="Search users"/>}/>
    </RequestForm>
    <GrantList revision={revision}/>
    <Snackbar open={!!notice} autoHideDuration={6500} onClose={()=>setNotice(null)} anchorOrigin={{vertical:"top",horizontal:"center"}}><Alert severity={notice?.error?"error":"success"} variant="filled" onClose={()=>setNotice(null)}>{notice?.text}</Alert></Snackbar>
  </Stack>;
}
const grantFields={username:"User",email:"Email",group:"Group",pagetitles:"Pages",start:"Start date",end:"End date",accesstype:"Access type",accessstatus:"Status"};
function GrantFilters({rows,onChange}){
  const [filters,setFilters]=useState([]);
  const update=next=>{setFilters(next);onChange(next);};
  return <Stack spacing={1}>
    {filters.map((filter,index)=><Stack key={filter.id} direction={{xs:"column",sm:"row"}} spacing={1}>
      <TextField size="small" select label="Filter field" value={filter.field} sx={{minWidth:160}} onChange={event=>update(filters.map((row,i)=>i===index?{...row,field:event.target.value,value:""}:row))}>{Object.entries(grantFields).map(([key,label])=><MenuItem key={key} value={key}>{label}</MenuItem>)}</TextField>
      <Autocomplete freeSolo fullWidth size="small" options={[...new Set(rows.map(row=>String(row[filter.field]||"")).filter(Boolean))]} inputValue={filter.value} onInputChange={(_,value)=>update(filters.map((row,i)=>i===index?{...row,value}:row))} renderInput={params=><TextField {...params} label="Filter value"/>}/>
      <Button color="error" onClick={()=>update(filters.filter((_,i)=>i!==index))}>Remove</Button>
    </Stack>)}
    <Box><Button onClick={()=>update([...filters,{id:crypto.randomUUID(),field:"username",value:""}])}>Add filter</Button><Button onClick={()=>update([])}>Clear filters</Button></Box>
  </Stack>;
}
function GrantDateEditor({row,busy,save}){
  const [start,setStart]=useState(row.start),[end,setEnd]=useState(row.end);
  const [permanent,setPermanent]=useState(row.permanent===true);
  return <Stack spacing={2} component="form" onSubmit={event=>{event.preventDefault();save({start,end,permanent});}} sx={{pt:1}}>
    <TextField required type="date" label="Start date" value={start} onChange={e=>setStart(e.target.value)} InputLabelProps={{shrink:true}}/>
    <FormControlLabel control={<Checkbox checked={permanent} disabled={busy} onChange={e=>setPermanent(e.target.checked)}/>} label="Permanent access"/>
    <TextField required={!permanent} disabled={permanent} type="date" label="End date" value={permanent?"":end} onChange={e=>setEnd(e.target.value)} InputLabelProps={{shrink:true}}/>
    <Button variant="contained" type="submit" disabled={busy||!start||(!permanent&&(!end||start>end))}>Save dates</Button>
  </Stack>;
}
function GrantList({revision}){
  const [rows,setRows]=useState([]),[filters,setFilters]=useState([]),[selection,setSelection]=useState([]),[editing,setEditing]=useState(null),[revoke,setRevoke]=useState(null),[busy,setBusy]=useState(false),[notice,setNotice]=useState(null);
  const load=async()=>{setRows(await api("/grants"));setSelection([]);};
  useEffect(()=>{
    const controller=new AbortController();setBusy(true);
    api("/grants",undefined,controller.signal).then(data=>{setRows(data);setSelection([]);}).catch(e=>{if(!controller.signal.aborted)setNotice({error:true,text:e.response?.data?.message||e.message});}).finally(()=>{if(!controller.signal.aborted)setBusy(false);});
    return ()=>controller.abort();
  },[revision]);
  const run=async operation=>{
    setBusy(true);
    try{const result=await operation();setEditing(null);setRevoke(null);await load();setNotice({text:result.message});}
    catch(e){setNotice({error:true,text:e.response?.data?.message||e.message});}
    finally{setBusy(false);}
  };
  const filtered=useMemo(()=>rows.filter(row=>filters.every(filter=>!filter.value||String(row[filter.field]||"").toLowerCase().includes(filter.value.toLowerCase()))),[rows,filters]);
  const columns=useMemo(()=>[
    {field:"actions",headerName:"Actions",width:190,sortable:false,renderCell:({row})=><><Button disabled={busy||row.status==="Revoked"} onClick={()=>setEditing(row)}>Edit dates</Button><Button color="error" disabled={busy||row.status==="Revoked"} onClick={()=>setRevoke([row._id])}>Revoke</Button></>},
    ...Object.entries(grantFields).map(([field,headerName])=>({field,headerName,minWidth:field==="pagetitles"?270:field==="username"||field==="email"?180:125,flex:field==="pagetitles"?2:1}))
  ],[busy]);
  return <Stack spacing={2}>
    <Typography variant="h6">Granted access</Typography>
    {busy&&<LinearProgress/>}
    <GrantFilters rows={rows} onChange={setFilters}/>
    <Stack direction="row" spacing={1}><Button disabled={busy} onClick={()=>run(async()=>({message:"Grants refreshed"}))}>Refresh</Button><Button color="error" variant="outlined" disabled={busy||!selection.length} onClick={()=>setRevoke(selection)}>Revoke selected ({selection.length})</Button></Stack>
    <Box sx={{height:460}}><DataGrid rows={filtered} getRowId={row=>row._id} columns={columns} checkboxSelection isRowSelectable={({row})=>row.status!=="Revoked"} rowSelectionModel={selection} onRowSelectionModelChange={setSelection} disableRowSelectionOnClick slots={{toolbar:GridToolbar}} getRowHeight={()=>"auto"} sx={{"& .MuiDataGrid-cell":{whiteSpace:"normal",overflowWrap:"anywhere",py:1}}}/></Box>
    <Dialog open={!!editing} fullWidth maxWidth="sm" onClose={()=>{if(!busy)setEditing(null);}}><DialogTitle>Edit grant dates</DialogTitle><DialogContent>{editing&&<GrantDateEditor key={editing._id} row={editing} busy={busy} save={data=>run(()=>api("/grant-dates/"+editing._id,data))}/>}</DialogContent><DialogActions><Button disabled={busy} onClick={()=>setEditing(null)}>Cancel</Button></DialogActions></Dialog>
    <Dialog open={!!revoke} onClose={()=>{if(!busy)setRevoke(null);}}><DialogTitle>Revoke additional access?</DialogTitle><DialogContent>This revokes {revoke?.length||0} selected grant(s). Permanent menu access is unchanged.</DialogContent><DialogActions><Button disabled={busy} onClick={()=>setRevoke(null)}>Cancel</Button><Button color="error" disabled={busy} onClick={()=>run(()=>api("/revoke",{ids:revoke}))}>Revoke access</Button></DialogActions></Dialog>
    <Snackbar open={!!notice} autoHideDuration={6500} onClose={()=>setNotice(null)} anchorOrigin={{vertical:"top",horizontal:"center"}}><Alert variant="filled" severity={notice?.error?"error":"success"} onClose={()=>setNotice(null)}>{notice?.text}</Alert></Snackbar>
  </Stack>;
}
function Content({page}){
  const [rows,setRows]=useState([]),[groups,setGroups]=useState([]),[busy,setBusy]=useState(false),[notice,setNotice]=useState(null),[revision,setRevision]=useState(0);
  const run=async operation=>{setBusy(true);try{await operation();}catch(e){setNotice({text:e.response?.data?.message||(e.response?.status===403?"You don’t have access to configure this workflow.":e.message),error:true});}finally{setBusy(false);}};
  const load=async()=>{if(page==="request"){const [catalog,requests]=await Promise.all([api("/catalog"),api("/mine")]);setGroups(catalog);setRows(requests);}else setRows(await api("/"+page));};
  useEffect(()=>{run(load);},[]); // eslint-disable-line react-hooks/exhaustive-deps
  const save=body=>run(async()=>{const result=await api("/request",body);setRevision(value=>value+1);await load();setNotice({text:result.message});});
  const decide=(row,decision,remarks)=>run(async()=>{const result=await api("/decision/"+row._id,{decision,remarks});await load();setNotice({text:result.message});});
  return <Stack spacing={2} sx={{p:{xs:1.5,md:3}}}>
    {busy&&<LinearProgress/>}
    {page==="request"&&<>{!groups.length&&!busy&&<Alert severity="info">No requestable pages. Ask your administrator to configure Menu Access Control.</Alert>}<RequestForm key={revision} groups={groups} busy={busy} save={save}/><Typography variant="h6">My requests</Typography>{rows.map(row=><Paper key={row._id} variant="outlined" sx={{p:2}}><RequestDetails row={row}/></Paper>)}</>}
    {page==="approvals"&&<>{!busy&&!rows.length&&<Alert severity="info">No requests pending with you.</Alert>}{rows.map(row=><Decision key={row._id} row={row} busy={busy} decide={decide}/>)}</>}
    {page==="workflow"&&<Workflow rows={rows} setRows={setRows} busy={busy} save={ids=>run(async()=>{setRows(await api("/workflow",{ids}));setNotice({text:"Workflow saved"});})}/>}
    <Snackbar open={!!notice} autoHideDuration={6500} onClose={()=>setNotice(null)} anchorOrigin={{vertical:"top",horizontal:"center"}}><Alert variant="filled" severity={notice?.error?"error":"success"} onClose={()=>setNotice(null)}>{notice?.text}</Alert></Snackbar>
  </Stack>;
}
export default function TemporaryAccessPage({page}){
  return <MenuPageShell title={titles[page]}>{page==="grant"?<Grant/>:<Content key={page} page={page}/>}</MenuPageShell>;
}
