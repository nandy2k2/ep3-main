import React,{useEffect,useMemo,useState} from "react";
import {Alert,Autocomplete,Box,Button,Dialog,DialogActions,DialogContent,DialogTitle,Grid,LinearProgress,MenuItem,Paper,Snackbar,Stack,TextField,Typography} from "@mui/material";
import {DataGrid,GridToolbar} from "@mui/x-data-grid";
import ep1 from "../api/ep1";
import global1 from "./global1";
import MenuPageShell from "./MenuPageShell";

const root="/api/v2/visiting-faculty";
const request=async(path,body,signal)=>(await ep1({url:root+path,method:body===undefined?"get":"post",data:body,signal,headers:{Authorization:`Bearer ${global1.token}`}})).data;
const labels={academicyear:"Academic year",title:"Title",startdate:"Start date",enddate:"End date",duration:"Duration",description:"Description",hours:"Hours per day",days:"Days per week",amount:"Amount per sprint",engagementtype:"Engagement type",existing:"Existing",active:"Active",status:"Status",name:"Name",email:"Email",competency:"Required competencies",skills:"Skills"};
const skills=["Teaching","Curriculum development","Assessment design","Research supervision","Public speaking","Project management","Communication","Data analysis","Python","Machine learning","Laboratory instruction","Industry mentoring","Clinical practice","Instructional design"];
const types=["Sprint","Semester","Trimester","Year"];
const blank={academicyear:"",title:"",description:"",startdate:"",enddate:"",duration:"",competency:[],skills:[],hours:"",days:"",amount:"",engagementtype:"Sprint",existing:"No",active:"Yes"};
const reqFields=["academicyear","title","startdate","enddate","duration","engagementtype","hours","days","amount","existing","active","status"];
const titles={requirements:"Adjunct Faculty Requirements",workflow:"Visiting Faculty Approval Workflow",approvals:"Visiting Faculty Approvals",appointments:"Visiting Faculty Appointments"};

function useActions(){
  const [busy,setBusy]=useState(false),[notice,setNotice]=useState(null);
  const run=async work=>{setBusy(true);try{const result=await work();return result;}catch(e){setNotice({text:e.response?.data?.message||e.message,error:true});}finally{setBusy(false);}};
  return {busy,run,notify:text=>setNotice({text}),feedback:<>{busy&&<LinearProgress/>}<Snackbar open={!!notice} autoHideDuration={6000} onClose={()=>setNotice(null)} anchorOrigin={{vertical:"top",horizontal:"center"}}><Alert severity={notice?.error?"error":"success"} variant="filled" onClose={()=>setNotice(null)}>{notice?.text}</Alert></Snackbar></>};
}
const GridTable=React.memo(function GridTable({rows,fields,actions}){
  const columns=useMemo(()=>[...(actions?[{field:"actions",headerName:"Actions",width:240,sortable:false,renderCell:({row})=>actions(row)}]:[]),...fields.map(field=>({field,headerName:labels[field]||field,flex:1,minWidth:field==="title"?220:130}))],[fields,actions]);
  return <Box sx={{height:440}}><DataGrid rows={rows} getRowId={row=>row._id} columns={columns} slots={{toolbar:GridToolbar}} disableRowSelectionOnClick/></Box>;
});
function Input({field,value,onChange}){
  const options=field==="engagementtype"?types:["existing","active"].includes(field)?["Yes","No"]:null;
  const type=field.endsWith("date")?"date":["hours","days","amount"].includes(field)?"number":"text";
  return <TextField fullWidth size="small" label={labels[field]} value={value??""} onChange={e=>onChange(field,e.target.value)} select={!!options} type={type} required={field!=="description"} multiline={field==="description"} minRows={field==="description"?3:undefined} InputLabelProps={type==="date"?{shrink:true}:undefined} inputProps={type==="number"?{step:field==="days"?1:"any",min:0}:undefined}>{options?.map(option=><MenuItem key={option} value={option}>{option}</MenuItem>)}</TextField>;
}
function Staff({page,value,onChange,label="Staff member"}){
  const [search,setSearch]=useState(""),[options,setOptions]=useState([]);
  useEffect(()=>{
    const controller=new AbortController();
    const timer=setTimeout(()=>request(`/users/${page}?search=${encodeURIComponent(search)}`,undefined,controller.signal).then(setOptions).catch(()=>{}),250);
    return ()=>{clearTimeout(timer);controller.abort();};
  },[page,search]);
  return <Autocomplete size="small" options={options} filterOptions={rows=>rows} value={value} onInputChange={(_,v,reason)=>{if(reason==="input"||reason==="clear")setSearch(v);}} onChange={(_,row)=>onChange(row)} isOptionEqualToValue={(a,b)=>a._id===b._id} getOptionLabel={row=>[row.name,row.email].filter(Boolean).join(" | ")} renderInput={params=><TextField {...params} label={label}/>}/>;
}
function RequirementEditor({record,busy,onSave,onCancel}){
  const [form,setForm]=useState(()=>({...blank,...record}));
  const change=(field,value)=>setForm(previous=>({...previous,[field]:value}));
  return <Box component="form" onSubmit={event=>{event.preventDefault();onSave({...form,id:record?._id});}}>
    <Grid container spacing={2}>{reqFields.filter(key=>key!=="status").concat("description").map(field=><Grid key={field} item xs={12} sm={field==="description"?12:4}><Input field={field} value={form[field]} onChange={change}/></Grid>)}
    {["competency","skills"].map(field=><Grid key={field} item xs={12} sm={6}><Autocomplete multiple freeSolo options={skills} value={form[field]} onChange={(_,value)=>change(field,value)} renderInput={params=><TextField {...params} size="small" label={labels[field]}/>}/></Grid>)}</Grid>
    <Stack direction="row" spacing={1} sx={{mt:2}}><Button disabled={busy} type="submit" variant="contained">Save draft</Button><Button disabled={busy} onClick={onCancel}>Cancel</Button></Stack>
  </Box>;
}
function Requirements(){
  const [rows,setRows]=useState([]),[edit,setEdit]=useState(null);
  const {run,busy,feedback,notify}=useActions();
  const load=()=>request("/requirements").then(setRows);
  useEffect(()=>{run(load);},[]); // eslint-disable-line react-hooks/exhaustive-deps
  return <>{feedback}<Box><Button variant="contained" onClick={()=>setEdit({})}>New requirement</Button></Box><GridTable rows={rows} fields={reqFields} actions={row=><Stack direction="row" spacing={1}>
    {["Draft","Rejected"].includes(row.status)&&<Button size="small" onClick={()=>setEdit(row)}>Edit</Button>}
    {row.status==="Draft"&&<Button size="small" disabled={busy} onClick={()=>run(async()=>{const result=await request("/submit/"+row._id,{});await load();notify(result.message);})}>Submit for approval</Button>}
    {row.status==="Approved"&&<Button size="small" disabled={busy} onClick={()=>run(async()=>{await request("/active/"+row._id,{active:row.active==="Yes"?"No":"Yes"});await load();notify("Requirement updated");})}>{row.active==="Yes"?"Deactivate":"Activate"}</Button>}
  </Stack>}/><Dialog open={!!edit} fullWidth maxWidth="md" onClose={()=>{if(!busy)setEdit(null);}}><DialogTitle>{edit?._id?"Edit requirement":"New requirement"}</DialogTitle><DialogContent sx={{pb:3}}>{edit&&<Box sx={{pt:1}}><RequirementEditor key={edit._id||"new"} record={edit} busy={busy} onCancel={()=>setEdit(null)} onSave={value=>run(async()=>{await request("/requirements",value);setEdit(null);await load();notify("Draft saved");})}/></Box>}</DialogContent></Dialog></>;
}
function Workflow(){
  const [rows,setRows]=useState([]),[selected,setSelected]=useState(null);
  const {run,busy,feedback,notify}=useActions();
  const load=()=>request("/workflow").then(value=>setRows(value.map(row=>({...row,_id:row.userid}))));
  useEffect(()=>{run(load);},[]); // eslint-disable-line react-hooks/exhaustive-deps
  return <>{feedback}<Paper variant="outlined" sx={{p:2}}><Stack spacing={2}>
    <Staff page="workflow" label="Select approver" value={selected} onChange={setSelected}/>
    <Box><Button disabled={!selected||rows.some(row=>row._id===selected._id)} onClick={()=>{setRows(previous=>[...previous,selected]);setSelected(null);}}>Add approval level</Button></Box>
    {rows.map((row,index)=><Stack key={row._id} direction={{xs:"column",sm:"row"}} alignItems={{sm:"center"}}><Typography sx={{flex:1}}>Level {index+1}: {row.name} ({row.email})</Typography><Button disabled={!index} onClick={()=>setRows(previous=>{const next=[...previous];[next[index-1],next[index]]=[next[index],next[index-1]];return next;})}>Move up</Button><Button color="error" onClick={()=>setRows(previous=>previous.filter(item=>item._id!==row._id))}>Remove</Button></Stack>)}
    <Box><Button variant="contained" disabled={busy||!rows.length} onClick={()=>run(async()=>{await request("/workflow",{ids:rows.map(row=>row._id)});notify("Approval workflow saved");})}>Save workflow</Button></Box>
  </Stack></Paper></>;
}
function Approvals(){
  const [rows,setRows]=useState([]),[selected,setSelected]=useState(null),[remarks,setRemarks]=useState("");
  const {run,busy,feedback,notify}=useActions();
  const load=()=>request("/approvals").then(setRows);
  useEffect(()=>{run(load);},[]); // eslint-disable-line react-hooks/exhaustive-deps
  const decide=decision=>run(async()=>{await request("/approve/"+selected._id,{decision,remarks});setSelected(null);await load();notify(decision==="Approved"?"Approval recorded":"Rejection recorded");});
  return <>{feedback}<GridTable rows={rows} fields={reqFields} actions={row=><Button onClick={()=>{setRemarks("");setSelected(row);}}>Review</Button>}/><Dialog open={!!selected} fullWidth maxWidth="sm" onClose={()=>{if(!busy)setSelected(null);}}>
    <DialogTitle>{selected?.title} | Level {(selected?.step??0)+1}</DialogTitle>
    <DialogContent><Stack spacing={1}><Typography>{selected?.description}</Typography>{reqFields.filter(key=>key!=="title").map(key=><Typography key={key}><strong>{labels[key]}:</strong> {selected?.[key]}</Typography>)}<Typography>Required competencies: {selected?.competency?.join(", ")||"-"}</Typography><Typography>Skills: {selected?.skills?.join(", ")||"-"}</Typography><TextField multiline minRows={3} label="Remarks (required for rejection)" value={remarks} onChange={e=>setRemarks(e.target.value)}/></Stack></DialogContent>
    <DialogActions><Button disabled={busy} onClick={()=>setSelected(null)}>Cancel</Button><Button disabled={busy||!remarks.trim()} color="error" onClick={()=>decide("Rejected")}>Reject</Button><Button disabled={busy} variant="contained" onClick={()=>decide("Approved")}>Approve</Button></DialogActions>
  </Dialog></>;
}

const eligibleFields=["academicyear","title","engagementtype","startdate","enddate","duration","existing","competency","skills"];
const appointmentFields=["name","email","title","academicyear","startdate","enddate","amount"];
function Appointments(){
  const [eligible,setEligible]=useState([]),[rows,setRows]=useState([]),[filters,setFilters]=useState([]),[selected,setSelected]=useState(null),[offer,setOffer]=useState(null);
  const {run,busy,feedback,notify}=useActions();
  const load=()=>Promise.all([request("/eligible"),request("/appointments")]).then(([requirements,appointments])=>{setEligible(requirements);setRows(appointments);});
  useEffect(()=>{run(load);},[]); // eslint-disable-line react-hooks/exhaustive-deps
  const filtered=useMemo(()=>eligible.filter(row=>filters.every(({field,value})=>!value||String(row[field]||"").toLowerCase().includes(value.toLowerCase()))),[eligible,filters]);
  return <>{feedback}<Typography variant="h6">Approved active requirements</Typography>
    <Paper variant="outlined" sx={{p:2}}><Stack spacing={1}>{filters.map((filter,index)=><Stack key={filter.id} direction={{xs:"column",sm:"row"}} spacing={1}><TextField select size="small" label="Field" sx={{minWidth:170}} value={filter.field} onChange={event=>setFilters(previous=>previous.map((row,i)=>i===index?{...row,field:event.target.value,value:""}:row))}>{eligibleFields.map(field=><MenuItem key={field} value={field}>{labels[field]}</MenuItem>)}</TextField><Autocomplete freeSolo size="small" fullWidth options={[...new Set(eligible.flatMap(row=>row[filter.field]||[]))]} inputValue={filter.value} onInputChange={(_,value)=>setFilters(previous=>previous.map((row,i)=>i===index?{...row,value}:row))} renderInput={params=><TextField {...params} label="Value"/>}/><Button color="error" onClick={()=>setFilters(previous=>previous.filter((_,i)=>i!==index))}>Remove</Button></Stack>)}<Box><Button onClick={()=>setFilters(previous=>[...previous,{id:crypto.randomUUID(),field:"academicyear",value:""}])}>Add filter</Button></Box></Stack></Paper>
    <GridTable rows={filtered} fields={eligibleFields} actions={row=><Button onClick={()=>setSelected(row)}>Appoint faculty</Button>}/>
    <Typography variant="h6">Visiting faculty appointments</Typography><GridTable rows={rows} fields={appointmentFields} actions={row=><Button disabled={busy} onClick={()=>run(async()=>{const result=await request("/offer/"+row._id,{});setOffer({row,url:result.url});})}>Generate / open offer</Button>}/>
    <Dialog open={!!selected} maxWidth="sm" fullWidth onClose={()=>{if(!busy)setSelected(null);}}><DialogTitle>Appoint visiting faculty | {selected?.title}</DialogTitle><DialogContent>{selected&&<AppointmentEditor key={selected._id} row={selected} busy={busy} onSave={value=>run(async()=>{await request("/appointments",value);setSelected(null);await load();notify("Visiting faculty appointed");})}/>}</DialogContent></Dialog>
    {offer&&<OfferDialog offer={offer} onClose={()=>setOffer(null)}/>}
  </>;
}
function AppointmentEditor({row,busy,onSave}){
  const [user,setUser]=useState(null),[form,setForm]=useState({startdate:row.startdate,enddate:row.enddate,amount:row.amount});
  return <Stack component="form" spacing={2} sx={{pt:1}} onSubmit={event=>{event.preventDefault();if(user)onSave({...form,requirement:row._id,userid:user._id});}}>
    <Staff page="appointments" value={user} onChange={setUser}/><TextField size="small" label="Email" value={user?.email||""} InputProps={{readOnly:true}}/>
    {["amount","startdate","enddate"].map(field=><Input key={field} field={field} value={form[field]} onChange={(key,value)=>setForm(previous=>({...previous,[key]:value}))}/>)}
    <Button disabled={busy||!user} variant="contained" type="submit">Save appointment</Button>
  </Stack>;
}
function OfferDialog({offer,onClose}){
  const {row,url}=offer;
  const [options,setOptions]=useState({}),[mode,setMode]=useState("email"),[config,setConfig]=useState(""),[template,setTemplate]=useState(""),[values,setValues]=useState([]),[language,setLanguage]=useState("en"),[subject,setSubject]=useState("Visiting faculty offer: "+row.title),[body,setBody]=useState(`Dear ${row.name},\n\nPlease review your visiting faculty offer: {offerLink}`);
  const {run,busy,feedback,notify}=useActions();
  useEffect(()=>{run(async()=>setOptions(await request("/communication")));},[]); // eslint-disable-line react-hooks/exhaustive-deps
  const configs=mode==="email"?options.emails:options.whatsapp?.configs;
  const templates=options.whatsapp?.templates||[];
  const send=()=>run(async()=>{const result=await request("/offer/"+row._id+"/send",{mode,configid:config,subject,body,templateid:template,values,language});notify(result.message);});
  return <Dialog open fullWidth maxWidth="md" onClose={()=>{if(!busy)onClose();}}><DialogTitle>Visiting faculty offer | {row.name}</DialogTitle><DialogContent><Stack spacing={2} sx={{pt:1}}>
    {feedback}<TextField fullWidth size="small" label="Recipient offer link (valid for 30 days)" value={url} InputProps={{readOnly:true}}/><Box><Button href={url} target="_blank" rel="noreferrer" variant="outlined">Open print preview</Button></Box>
    <TextField select label="Send by" value={mode} onChange={e=>{setMode(e.target.value);setConfig("");}}><MenuItem value="email">Email</MenuItem><MenuItem value="whatsapp">WhatsApp (Ping)</MenuItem></TextField>
    <TextField select label="Sending configuration" value={config} onChange={e=>setConfig(e.target.value)}>{(configs||[]).map(item=><MenuItem key={item._id} value={item._id}>{item.username||item.name||item.phoneid||item.phoneNumberId||"Ping configuration"}</MenuItem>)}</TextField>
    {mode==="email"?<><TextField label="Subject" value={subject} onChange={e=>setSubject(e.target.value)}/><TextField label="Body" multiline minRows={4} value={body} onChange={e=>setBody(e.target.value)}/></>:<>
      <TextField select label="WhatsApp template" value={template} onChange={e=>{const id=e.target.value;setTemplate(id);setValues(Array.from({length:Number(templates.find(t=>t._id===id)?.noofvariables)||0},(_,i)=>i===0?"{offerLink}":""));}}>{templates.map(item=><MenuItem key={item._id} value={item._id}>{item.templatename}</MenuItem>)}</TextField>
      <TextField label="Template language code" value={language} onChange={e=>setLanguage(e.target.value)}/>{values.map((value,index)=><TextField key={index} label={`Template variable ${index+1}`} value={value} onChange={e=>setValues(previous=>previous.map((v,i)=>i===index?e.target.value:v))}/>)}
    </>}
  </Stack></DialogContent><DialogActions><Button disabled={busy} onClick={onClose}>Close</Button><Button variant="contained" disabled={busy||!config||(mode==="email"?(!subject.trim()||!body.trim()):(!template||!values.some(value=>value.includes("{offerLink}"))||values.some(value=>!value.trim())))} onClick={send}>Send offer</Button></DialogActions></Dialog>;
}

export default function VisitingFacultyPage({page}){
  const Content={requirements:Requirements,workflow:Workflow,approvals:Approvals,appointments:Appointments}[page];
  return <MenuPageShell title={titles[page]}><Stack spacing={2} sx={{p:{xs:1.5,md:3}}}><Content key={page}/></Stack></MenuPageShell>;
}
