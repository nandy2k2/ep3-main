import React,{useCallback,useEffect,useMemo,useState} from "react";
import {Accordion,AccordionDetails,AccordionSummary,Alert,Autocomplete,Box,Button,Card,CardActionArea,CardContent,Dialog,DialogContent,DialogTitle,Grid,LinearProgress,MenuItem,Paper,Stack,Tab,Tabs,TextField,Typography} from "@mui/material";
import {ExpandMore} from "@mui/icons-material";
import {DataGrid,GridToolbar} from "@mui/x-data-grid";
import {Bar,BarChart,CartesianGrid,Cell,ResponsiveContainer,Tooltip,XAxis,YAxis} from "recharts";
import MenuPageShell from "./MenuPageShell";
import ep1 from "../api/ep1";
import global1 from "./global1";
const colors=["#2878a6","#238673","#ae6434","#8461a1","#b14e63","#69842e"];
const api=(path,params,signal)=>ep1.get("/api/v2/institution-dashboard/"+path,{params,signal,headers:{Authorization:`Bearer ${global1.token}`}}).then(({data})=>data);
const format=v=>v==null?"-":typeof v==="object"?JSON.stringify(v):String(v);
const heading=v=>v.replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,s=>s.toUpperCase());
function Filters({rows,fields,onChange}){
 const [filters,setFilters]=useState([]);
 const update=next=>{setFilters(next);onChange(next);};
 return <Stack spacing={1}>
 {filters.map((filter,i)=><Stack key={filter.id} direction={{xs:"column",sm:"row"}} spacing={1}><TextField select size="small" label="Filter field" value={filter.field} sx={{minWidth:160}} onChange={e=>update(filters.map((row,j)=>j===i?{...row,field:e.target.value,value:null}:row))}>{fields.map(field=><MenuItem key={field} value={field}>{heading(field)}</MenuItem>)}</TextField><Autocomplete fullWidth size="small" options={[...new Set(rows.map(row=>format(row[filter.field])).filter(v=>v!=="-"))].sort()} value={filter.value} onChange={(_,value)=>update(filters.map((row,j)=>j===i?{...row,value}:row))} renderInput={params=><TextField {...params} label="Value"/>}/><Button onClick={()=>update(filters.filter((_,j)=>i!==j))}>Remove</Button></Stack>)}
 <Box><Button disabled={!fields.length} onClick={()=>update([...filters,{id:crypto.randomUUID(),field:fields[0],value:null}])}>Add filter</Button><Button onClick={()=>update([])}>Clear filters</Button></Box>
 </Stack>;
}
function Chart({rows,field,title}){
 const counts=useMemo(()=>{
  const result=new Map();
  for(const row of rows){const label=format(row[field]);result.set(label,(result.get(label)||0)+1);}
  return [...result].map(([label,count])=>({label,count})).sort((a,b)=>b.count-a.count).slice(0,12);
 },[rows,field]);
 return <Paper variant="outlined" sx={{p:2}}><Typography fontWeight={700}>{title}</Typography><Box sx={{height:220}}><ResponsiveContainer width="100%" height="100%"><BarChart data={counts}><CartesianGrid vertical={false} strokeDasharray="3 3"/><XAxis dataKey="label" tick={{fontSize:10}}/><YAxis allowDecimals={false}/><Tooltip/><Bar dataKey="count" name="Records" radius={[4,4,0,0]}>{counts.map((row,i)=><Cell key={row.label} fill={colors[i%colors.length]}/>)}</Bar></BarChart></ResponsiveContainer></Box></Paper>;
}
const Results=React.memo(function Results({rows,fields,onOpen,student=false,program=false}){
 const columns=useMemo(()=>[
 ...(onOpen?[{field:"open",headerName:"Details",width:100,sortable:false,renderCell:({row})=><Button onClick={()=>onOpen(row)}>Open</Button>}]:[]),
 ...fields.map(field=>({field,headerName:heading(field),minWidth:135,flex:1,valueGetter:({row})=>format(row[field])}))
 ],[fields,onOpen]);
 const metrics=program?[["Programs",rows.length],["Program codes",new Set(rows.map(row=>row.programcode).filter(Boolean)).size],["Departments",new Set(rows.map(row=>row.department).filter(Boolean)).size]]:student?[["Students",rows.length],["Programs",new Set(rows.map(row=>row.programcode).filter(Boolean)).size],["Sections",new Set(rows.map(row=>row.section).filter(Boolean)).size]]:[["Users",rows.length],["Faculty",rows.filter(row=>/^faculty$/i.test(row.role)).length],["Departments",new Set(rows.map(row=>row.department).filter(Boolean)).size]];
 return <Stack spacing={2}>
 <Grid container spacing={2}>{metrics.map(([label,value],i)=><Grid item xs={12} sm={4} key={label}><Card variant="outlined" sx={{borderTop:`3px solid ${colors[i]}`,boxShadow:"0 3px 10px #172a380d"}}><CardContent><Typography color="text.secondary">{label}</Typography><Typography variant="h5" fontWeight={800}>{value}</Typography></CardContent></Card></Grid>)}</Grid>
 {!!rows.length&&<Grid container spacing={2}><Grid item xs={12} md={6}><Chart rows={rows} field={program?"department":student?"program":"role"} title={program?"Programs by department":student?"Students by program":"Users by role"}/></Grid><Grid item xs={12} md={6}><Chart rows={rows} field={program?"faculty":student?"semester":"department"} title={program?"Programs by faculty":student?"Students by semester":"Users by department"}/></Grid></Grid>}
 <Box sx={{height:420}}><DataGrid rows={rows} getRowId={row=>row._id} columns={columns} slots={{toolbar:GridToolbar}} disableRowSelectionOnClick/></Box>
 </Stack>;
});
const userFields=["name","email","role","department","designation","academicyear","program","programcode","semester","section","gender","category"];
const programFields=["program","programcode","year","department","faculty","intakecapacity","semestertype","noofsemesters"];
function OverviewTab({rows,student,program,onOpen}){
 const fields=program?programFields:userFields;
 const [filters,setFilters]=useState([]);
 const filtered=useMemo(()=>rows.filter(row=>filters.every(f=>!f.value||format(row[f.field])===f.value)),[rows,filters]);
 return <Stack spacing={2}><Filters rows={rows} fields={fields} onChange={setFilters}/><Results rows={filtered} fields={fields} onOpen={onOpen} student={student} program={program}/></Stack>;
}
function DetailSection({title,data}){
 const [filters,setFilters]=useState([]);
 const fields=useMemo(()=>[...new Set(data.rows.flatMap(row=>Object.keys(row)))].filter(key=>!["_id","__v","classid"].includes(key)),[data.rows]);
 const rows=useMemo(()=>data.rows.filter(row=>filters.every(f=>!f.value||format(row[f.field])===f.value)),[data.rows,filters]);
 const cols=useMemo(()=>fields.map(field=>({field,headerName:heading(field),minWidth:150,flex:1,valueGetter:({row})=>format(row[field])})),[fields]);
 const score=rows.reduce((sum,row)=>sum+Number(row.score||0),0),max=rows.reduce((sum,row)=>sum+Number(row.max||0),0);
 return <Stack spacing={2}>
 {data.error&&<Alert severity="error">{data.error}</Alert>}
 <Filters rows={data.rows} fields={fields} onChange={setFilters}/>
 <Typography fontWeight={700}>{rows.length} records{title==="Feedback scores"&&max?" | Overall score: "+(score/max*100).toFixed(2)+"%":""}{title==="Classwise attendance"?" | Classes taken with attendance recorded: "+rows.length:""}</Typography>
 {!!rows.length&&<Chart rows={rows} field={fields.includes("course")?"course":fields.includes("leavetype")?"leavetype":fields.includes("resourcetype")?"resourcetype":fields.includes("yop")?"yop":fields[0]} title={title+" summary"}/>}
 <Box sx={{height:340}}><DataGrid rows={rows} getRowId={row=>row._id} columns={cols} slots={{toolbar:GridToolbar}} getRowHeight={()=>"auto"} sx={{"& .MuiDataGrid-cell":{whiteSpace:"normal",overflowWrap:"anywhere",py:1}}}/></Box>
 </Stack>;
}
function Detail({selected,institutionid,close}){
 const [data,setData]=useState(null),[error,setError]=useState("");
 useEffect(()=>{
  const controller=new AbortController();setData(null);setError("");
  api(selected.kind,{institutionid,[selected.kind==="faculty"?"userid":"programid"]:selected.row._id},controller.signal).then(setData).catch(e=>{if(!controller.signal.aborted)setError(e.response?.data?.message||e.message);});
  return()=>controller.abort();
 },[selected,institutionid]);
 return <Dialog open fullWidth maxWidth="xl" onClose={close}><DialogTitle>{selected.row.name||selected.row.program}<Button sx={{float:"right"}} onClick={close}>Close</Button></DialogTitle><DialogContent><Stack spacing={2}>
 {error&&<Alert severity="error">{error}</Alert>}{!data&&!error&&<LinearProgress/>}
 {data&&<><Grid container spacing={1}>{Object.entries(data.sections).map(([title,section])=><Grid item key={title} xs={6} sm={4} md={3}><Card variant="outlined"><CardActionArea onClick={()=>document.getElementById("institution-detail-"+title)?.scrollIntoView({behavior:"smooth",block:"start"})}><CardContent><Typography color="text.secondary">{title}</Typography><Typography variant="h6">{section.error?"Unavailable":section.rows.length}</Typography></CardContent></CardActionArea></Card></Grid>)}</Grid>
 {Object.entries(data.sections).map(([title,section])=><Accordion key={title} id={"institution-detail-"+title}><AccordionSummary expandIcon={<ExpandMore/>}><Typography fontWeight={700}>{title} ({section.rows.length})</Typography></AccordionSummary><AccordionDetails><DetailSection title={title} data={section}/></AccordionDetails></Accordion>)}</>}
 </Stack></DialogContent></Dialog>;
}
export default function InstitutionDashboard(){
 const [options,setOptions]=useState([]),[institution,setInstitution]=useState(null),[loaded,setLoaded]=useState(null),[data,setData]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(""),[tab,setTab]=useState(0),[selected,setSelected]=useState(null);
 useEffect(()=>{const controller=new AbortController();const initialId=new URLSearchParams(window.location.search).get('institutionid');if(initialId)setBusy(true);api("options",{},controller.signal).then(async rows=>{if(controller.signal.aborted)return;setOptions(rows);const chosen=rows.find(row=>String(row._id)===initialId);if(chosen){setInstitution(chosen);const result=await api('overview',{institutionid:chosen._id},controller.signal);if(!controller.signal.aborted){setData(result);setLoaded(chosen);setTab(0);}}}).catch(e=>{if(!controller.signal.aborted)setError(e.response?.data?.message||e.message);}).finally(()=>{if(!controller.signal.aborted)setBusy(false);});return()=>controller.abort();},[]);
 const openFaculty=useCallback(row=>setSelected({kind:"faculty",row}),[]);
 const openProgram=useCallback(row=>setSelected({kind:"program",row}),[]);
 const users=useMemo(()=>data?.users.filter(row=>!/^student$/i.test(row.role))||[],[data]),students=useMemo(()=>data?.users.filter(row=>/^student$/i.test(row.role))||[],[data]);
 const load=async()=>{
  if(!institution)return;
  setBusy(true);setError("");setData(null);setSelected(null);
  try{const result=await api("overview",{institutionid:institution._id});setData(result);setLoaded(institution);setTab(0);}
  catch(e){setError(e.response?.data?.message||e.message);}finally{setBusy(false);}
 };
 return <MenuPageShell title="Institution Dashboard"><Stack spacing={2} sx={{p:{xs:1.5,md:3}}}><Stack direction={{xs:"column",sm:"row"}} spacing={1}><Autocomplete fullWidth sx={{maxWidth:500}} options={options} value={institution} isOptionEqualToValue={(a,b)=>a._id===b._id} getOptionLabel={row=>row.institution} onChange={(_,value)=>setInstitution(value)} renderInput={params=><TextField {...params} size="small" label="Institution"/>}/><Button href="/academic-master-institutions" target="_blank">Add institution</Button><Button variant="contained" disabled={busy||!institution} onClick={load}>Load</Button></Stack>
 <Stack direction={{xs:'column',sm:'row'}} spacing={1}><Button href={`/institution-login?colid=${encodeURIComponent(global1.colid)}`}>Institution login</Button><TextField fullWidth size="small" label="Institution login link" value={`${window.location.origin}/institution-login?colid=${encodeURIComponent(global1.colid)}`} InputProps={{readOnly:true}}/></Stack>
 {busy&&<LinearProgress/>}{error&&<Alert severity="error">{error}</Alert>}
 {data&&<><Typography variant="h6">{loaded.institution}</Typography><Tabs value={tab} onChange={(_,value)=>setTab(value)} variant="scrollable"><Tab label="Non-student users"/><Tab label="Students"/><Tab label="Programs"/></Tabs>
 {tab===0?<OverviewTab key={loaded._id+"staff"} rows={users} onOpen={openFaculty}/>:tab===1?<OverviewTab key={loaded._id+"students"} rows={students} student/>:<OverviewTab key={loaded._id+"programs"} rows={data.programs} program onOpen={openProgram}/>}
 {selected&&<Detail selected={selected} institutionid={loaded._id} close={()=>setSelected(null)}/>}</>}
 </Stack></MenuPageShell>;
}
