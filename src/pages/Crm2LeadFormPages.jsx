/* localized dynamic presentation */
/* localized report labels */
import {useUiLocale} from '../localization/Localized';
import {translateUi} from '../localization';
/* localized dynamic props */
import Localized, {UiText} from '../localization/Localized';
import React,{useEffect,useState} from "react";
import {Alert,Autocomplete,Box,Button,Card,CardContent,Checkbox,FormControlLabel,Grid,LinearProgress,Paper,Stack,TextField,Typography} from "@mui/material";
import {useParams} from "react-router-dom";
import {DataGrid,GridToolbar} from "@mui/x-data-grid";
import {Bar,BarChart,CartesianGrid,Legend,ResponsiveContainer,Tooltip,XAxis,YAxis} from "recharts";
import QRCode from "qrcode";
import MenuPageShell from "./MenuPageShell";
import global1 from "./global1";
import ep1 from "../api/ep1";
const root="/api/v2/crm2-lead-forms";
const api=async(path,data)=>(await ep1({url:root+path,method:data===undefined?"get":"post",data,headers:{Authorization:`Bearer ${global1.token}`}})).data;
const required=["name","email","phone"];
function useWork(){
 const [busy,setBusy]=useState(false),[message,setMessage]=useState("");
 const run=async fn=>{setBusy(true);setMessage("");try{await fn();}catch(e){setMessage(e.response?.data?.message||e.message);}finally{setBusy(false);}};
 return {busy,message,setMessage,run};
}
export function LinkQr({form}){
 const url=new URL('/crm2-public-lead-form/'+form.key,window.location.origin);
 url.searchParams.set("colid",form.colid);url.searchParams.set("source",form.source);url.searchParams.set("utmsource",form.utmsource);
 const href=url.href,[qr,setQr]=useState("");
 useEffect(()=>{let active=true;QRCode.toDataURL(href,{width:180,margin:2}).then(data=>{if(active)setQr(data);}).catch(()=>{});return()=>{active=false;};},[href]);
 return <Stack direction={{xs:"column",sm:"row"}} spacing={2} sx={{mt:1}}>{qr&&<Box component="img" src={qr} alt={"QR code for "+form.title} sx={{width:150,height:150}}/>}<Stack spacing={1} sx={{minWidth:0,flex:1}}><TextField fullWidth size="small" label={<UiText text="External link"/>}  value={href} InputProps={{readOnly:true}}/><Button href={href} target="_blank" rel="noreferrer"><UiText text="Open form"/></Button>{qr&&<Button component="a" href={qr} download="lead-form-qr.png"><UiText text="Download QR"/></Button>}</Stack></Stack>;
}
function FormEditor({record,options,save,busy,cancel}){
 const [form,setForm]=useState({title:"",source:"",utmsource:"",fields:required,active:true,...record});
 const set=(key,value)=>setForm(old=>({...old,[key]:value}));
 return <Paper variant="outlined" sx={{p:2}}><Stack spacing={2}>
 <TextField label={<UiText text="Title"/>}  value={form.title} onChange={e=>set("title",e.target.value)}/>
 {["source","utmsource"].map(field=><Autocomplete key={field} options={options[field==="source"?"sources":"utmsources"].map(row=>row.name)} value={form[field]||null} onChange={(_,value)=>set(field,value||"")} renderInput={params=><Localized  fields={["label"]} element={<TextField {...params} label={field==="source"?"Source":"UTM source"}/>}/>}/>)}
 <Autocomplete multiple disableCloseOnSelect options={options.fields} value={form.fields} onChange={(_,values)=>set("fields",[...new Set([...required,...values])])} renderOption={(props,row,{selected})=><li {...props} key={row}><Checkbox checked={selected} disabled={required.includes(row)}/>{row}{required.includes(row)?" (required)":""}</li>} renderInput={params=><TextField {...params} label={<UiText text="Lead fields"/>} />}/>
 <Localized  fields={["label"]} element={<FormControlLabel label={<UiText text="Active"/>}  control={<Checkbox checked={form.active} onChange={e=>set("active",e.target.checked)}/>}/>}/>
 <Stack direction="row"><Button variant="contained" disabled={busy||!form.title.trim()||!form.source||!form.utmsource} onClick={()=>save({...form,id:record._id})}><UiText text="Save form"/></Button><Button onClick={cancel}><UiText text="Cancel"/></Button></Stack>
 </Stack></Paper>;
}
function Forms({campus=false}){
 const [options,setOptions]=useState({fields:[],sources:[],utmsources:[],forms:[]}),[editing,setEditing]=useState(null);
 const {busy,message,setMessage,run}=useWork();
 const load=()=>api("/setup?campus="+campus).then(setOptions);
 useEffect(()=>{run(load);},[]); // eslint-disable-line react-hooks/exhaustive-deps
 return <Stack spacing={2} sx={{p:3}}>{busy&&<LinearProgress/>}{message&&<Alert severity="info"><UiText text={message}/></Alert>}<Stack direction="row"><Button onClick={()=>setEditing({})}><UiText text="New lead form"/></Button><Button href="/crm2-source-master" target="_blank"><UiText text="Add source"/></Button><Button href="/crm2-utmsource-master" target="_blank"><UiText text="Add UTM source"/></Button><Button onClick={()=>run(load)}><UiText text="Refresh masters"/></Button></Stack>
 {campus&&<Alert severity="info"><UiText text="Name, email, phone and program are required. Submissions enter the lowest active program queue without assigning a counsellor."/></Alert>}
 {editing&&<FormEditor key={editing._id||"new"} record={editing} options={options} busy={busy} cancel={()=>setEditing(null)} save={body=>run(async()=>{await api("/save",{...body,campus});setEditing(null);await load();setMessage("Form saved");})}/>}
 {options.forms.map(form=><Paper key={form._id} variant="outlined" sx={{p:2}}><Typography variant="h6">{form.title}</Typography><Typography>{form.source} | {form.utmsource} | <UiText text={form.active?"Active":"Inactive"}/></Typography><Button onClick={()=>setEditing(form)}><UiText text="Edit"/></Button><LinkQr form={form}/></Paper>)}
 </Stack>;
}
export function PublicCrm2LeadForm(){
 const [program,setProgram]=useState(null);
 const {key}=useParams(),[form,setForm]=useState(null),[values,setValues]=useState({}),[answer,setAnswer]=useState(""),[done,setDone]=useState(false);
 const {busy,message,setMessage,run}=useWork();
 const load=()=>ep1.get(root+"/public/"+key).then(({data})=>{setForm(data);setAnswer("");});
 useEffect(()=>{run(load);},[key]); // eslint-disable-line react-hooks/exhaustive-deps
 const submit=()=>run(async()=>{
 try{const {data}=await ep1.post(root+"/public/"+key,{data:values,programid:program?._id,captchaid:form.captcha.id,captchaanswer:answer});setDone(true);setMessage(data.message);}
 catch(e){await load();throw e;}
 });
 return <Box sx={{maxWidth:640,mx:"auto",p:{xs:2,sm:4}}}><Stack spacing={2}>{busy&&<LinearProgress/>}<Typography variant="h4">{form?.title||"Lead form"}</Typography>{message&&<Alert severity={done?"success":"info"}><UiText text={message}/></Alert>}
 {!done&&form?.campus&&<Autocomplete options={form.programs||[]} value={program} isOptionEqualToValue={(a,b)=>a._id===b._id} getOptionLabel={row=>`${row.program} (${row.programcode})${row.year?' · '+row.year:''}`} onChange={(_,value)=>setProgram(value)} renderInput={params=><Localized  fields={["label"]} element={<TextField {...params} required label={<UiText text="Program"/>} />}/>}/>}
 {!done&&form&&<Stack spacing={2} component="form" onSubmit={event=>{event.preventDefault();submit();}}>{form.fields.map(field=><Localized key={field} fields={["label"]} element={<TextField key={field} fullWidth label={field.replace(/([A-Z])/g," $1")} required={required.includes(field)} type={field==="email"?"email":field==="annualincome"?"number":"text"} inputProps={{maxLength:2000}} value={values[field]||""} onChange={event=>setValues(old=>({...old,[field]:event.target.value}))}/>}/>)}<Localized  fields={["label"]} element={<TextField required label={"CAPTCHA: "+form.captcha.question} value={answer} onChange={event=>setAnswer(event.target.value)} autoComplete="off"/>}/><Button type="submit" variant="contained" disabled={busy}><UiText text="Submit"/></Button></Stack>}
 </Stack></Box>;
}
const detailColumns=["name","email","phone","source","utmsource","pipeline","admitted","academicyear"].map(field=>({field,headerName:field==="utmsource"?"UTM source":field,minWidth:150,flex:1}));
function Performance(){useUiLocale();
 const [options,setOptions]=useState({}),[filters,setFilters]=useState([]),[from,setFrom]=useState(""),[to,setTo]=useState(""),[rows,setRows]=useState(null),[group,setGroup]=useState("utmsource");
 const {busy,message,run}=useWork();
 useEffect(()=>{run(async()=>setOptions(await api("/performance/options")));},[]); // eslint-disable-line react-hooks/exhaustive-deps
 const grouped=new Map();
 for(const row of rows||[]){const label=row[group]||"Not specified",item=grouped.get(label)||{label,total:0,converted:0};item.total++;if(row.admitted==="Yes")item.converted++;grouped.set(label,item);}
 const summary=[...grouped.values()],converted=(rows||[]).filter(row=>row.admitted==="Yes").length;
 const update=(i,patch)=>setFilters(old=>old.map((row,j)=>i===j?{...row,...patch}:row));
 return <Stack spacing={2} sx={{p:3}}>{busy&&<LinearProgress/>}{message&&<Alert severity="info"><UiText text={message}/></Alert>}
 <Stack direction={{xs:"column",sm:"row"}} spacing={1}>{[[from,setFrom,"From"],[to,setTo,"To"]].map(([value,set,label])=><Localized key={label} fields={["label"]} element={<TextField key={label} type="date" size="small" label={label} InputLabelProps={{shrink:true}} value={value} onChange={e=>set(e.target.value)}/>}/>)}</Stack>
 {filters.map((filter,i)=><Stack key={filter.id} direction={{xs:"column",sm:"row"}} spacing={1}><Autocomplete sx={{minWidth:180}} options={Object.keys(options)} value={filter.field} onChange={(_,field)=>update(i,{field:field||"source",value:""})} renderInput={params=><TextField {...params} size="small" label={<UiText text="Filter field"/>} />}/><Autocomplete freeSolo fullWidth options={options[filter.field]||[]} inputValue={filter.value} onInputChange={(_,value)=>update(i,{value})} renderInput={params=><TextField {...params} size="small" label={<UiText text="Value"/>} />}/><Button onClick={()=>setFilters(old=>old.filter((_,j)=>j!==i))}><UiText text="Remove"/></Button></Stack>)}
 <Stack direction="row"><Button onClick={()=>setFilters(old=>[...old,{id:crypto.randomUUID(),field:"source",value:""}])}><UiText text="Add filter"/></Button><Button variant="contained" disabled={busy} onClick={()=>run(async()=>setRows(await api("/performance",{filters,dateFrom:from,dateTo:to})))}><UiText text="Load report"/></Button></Stack>
 {rows&&<><Grid container spacing={2}>{[["Total leads",rows.length],["Converted (Admitted Yes)",converted],["Conversion rate",rows.length?(converted/rows.length*100).toFixed(2)+"%":"0%"]].map(([label,value])=><Grid item xs={12} sm={4} key={label}><Card variant="outlined"><CardContent><Typography>{label}</Typography><Typography variant="h5">{value}</Typography></CardContent></Card></Grid>)}</Grid>
 <Autocomplete options={["source","utmsource","pipeline","academicyear"]} value={group} onChange={(_,value)=>setGroup(value||"utmsource")} renderInput={params=><TextField {...params} label={<UiText text="Group performance by"/>} />}/>
 <Paper variant="outlined" sx={{p:2}}><Box sx={{height:280}}><ResponsiveContainer width="100%" height="100%"><BarChart data={summary}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="label"/><YAxis allowDecimals={false}/><Tooltip/><Legend/><Bar name={translateUi("total")} dataKey="total" fill="#286ca5"/><Bar name={translateUi("converted")} dataKey="converted" fill="#248675"/></BarChart></ResponsiveContainer></Box></Paper>
 <Box sx={{height:280}}><Localized  fields={["columns"]} element={<DataGrid rows={summary.map(item=>({...item,id:item.label,conversion:(item.converted/item.total*100).toFixed(2)+"%"}))} columns={["label","total","converted","conversion"].map(field=>({field,headerName:field,flex:1,minWidth:130}))} slots={{toolbar:GridToolbar}}/>}/></Box>
 <Box sx={{height:440}}><Localized  fields={["columns"]} element={<DataGrid rows={rows} getRowId={row=>row._id} columns={detailColumns} slots={{toolbar:GridToolbar}}/>}/></Box></>}
 </Stack>;
}
export default function Crm2LeadFormPage({report=false,campus=false}){
 return <Localized  fields={["title"]} element={<MenuPageShell title={report?"CRM 2 Performance Report":campus?"Campus Visit form":"Lead Form"}>{report?<Performance/>:<Forms campus={campus}/>}</MenuPageShell>}/>;
}
