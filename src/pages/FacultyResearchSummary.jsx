import React,{useEffect,useMemo,useState} from "react";
import {Alert,Autocomplete,Box,Card,CardActionArea,CardContent,Grid,LinearProgress,Paper,Stack,Tab,Tabs,TextField,Typography} from "@mui/material";
import {DataGrid,GridToolbar} from "@mui/x-data-grid";
import {Bar,BarChart,CartesianGrid,ResponsiveContainer,Tooltip,XAxis,YAxis} from "recharts";
import ep1 from "../api/ep1";
import global1 from "./global1";

const sections={projects:"Projects",publications:"Publications",seminars:"Seminars",patents:"Patents"};
const colors={projects:"#176b62",publications:"#315d95",seminars:"#985525",patents:"#784d80"};
const fields={projects:["project","agency","type","yop","status","funds","received","spent","balance"],publications:["title","journal","yop","issn","citation","status1"],seminars:["title","type","role","yop","duration","amount","status1"],patents:["title","patentnumber","agency","doa","yop","patentstatus"]};
const labels={yop:"Year",status1:"Status",patentnumber:"Patent number",patentstatus:"Patent status",doa:"Application date",funds:"Recorded funding",received:"Ledger received",spent:"Ledger spent",balance:"Ledger balance"};
const money=new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"});
const sumValue=value=>{const n=Number(String(value??0).replace(/,/g,""));return Number.isFinite(n)?n:0;};
const projectKey=value=>String(value||"").trim().toLowerCase();

export default function FacultyResearchSummary(){
  const [data,setData]=useState(null),[error,setError]=useState(""),[year,setYear]=useState(null),[status,setStatus]=useState(null),[section,setSection]=useState("projects");
  useEffect(()=>{
    const controller=new AbortController();
    ep1.get("/api/v2/faculty-dashboard/research",{headers:{Authorization:`Bearer ${global1.token}`},signal:controller.signal})
      .then(({data})=>setData(data)).catch(e=>{if(!controller.signal.aborted)setError(e.response?.data?.message||e.message);});
    return ()=>controller.abort();
  },[]);
  const years=useMemo(()=>[...new Set(Object.keys(sections).flatMap(key=>(data?.[key]||[]).map(row=>String(row.yop||"").trim()).filter(Boolean)))].sort().reverse(),[data]);
  const {records,counts,statuses,costs}=useMemo(()=>{
    const matching=row=>!year||String(row.yop||"").trim()===year;
    const ledger=new Map();
    for(const entry of data?.ledger||[]){
      const key=projectKey(entry.project);
      if(!key)continue;
      const total=ledger.get(key)||{received:0,spent:0};
      total.received+=sumValue(entry.amountreceived);total.spent+=sumValue(entry.amountspent);
      ledger.set(key,total);
    }
    const projects=(data?.projects||[]).filter(matching).map(row=>{
      const totals=ledger.get(projectKey(row.project));
      return {...row,status:String(row.status1||"").trim()||"Not recorded",received:totals?.received,spent:totals?.spent,balance:totals?totals.received-totals.spent:null};
    });
    const counts=Object.entries(sections).map(([key,name])=>({name,value:key==="projects"?projects.length:(data?.[key]||[]).filter(matching).length}));
    const statuses=Object.entries(projects.reduce((acc,row)=>{acc[row.status]=(acc[row.status]||0)+1;return acc;},Object.create(null))).map(([name,value])=>({name,value}));
    const selected=projects.filter(row=>!status||row.status===status);
    const costs=[...new Set(selected.map(row=>projectKey(row.project)))].reduce((totals,key)=>{
      const amounts=ledger.get(key);return {received:totals.received+(amounts?.received||0),spent:totals.spent+(amounts?.spent||0)};
    },{received:0,spent:0});
    return {records:section==="projects"?selected:(data?.[section]||[]).filter(matching),counts,statuses,costs};
  },[data,section,year,status]);
  const columns=useMemo(()=>fields[section].map(field=>({field,headerName:labels[field]||field[0].toUpperCase()+field.slice(1),flex:["project","title"].includes(field)?2:1,minWidth:["project","title"].includes(field)?220:135,...(["received","spent","balance"].includes(field)?{type:"number",valueFormatter:({value})=>value==null?"-":money.format(value)}:{})})),[section]);
  const chart=(title,rows,color)=><Grid item xs={12} md={6}><Paper variant="outlined" sx={{p:2}}><Typography fontWeight={700}>{title}</Typography><Box sx={{height:210,mt:1}}><ResponsiveContainer width="100%" height="100%"><BarChart data={rows}><CartesianGrid vertical={false} strokeDasharray="3 3"/><XAxis dataKey="name"/><YAxis allowDecimals={false}/><Tooltip/><Bar dataKey="value" name="Records" fill={color} radius={[4,4,0,0]}/></BarChart></ResponsiveContainer></Box></Paper></Grid>;
  return <Stack spacing={2} sx={{mb:3}}>
    <Stack direction={{xs:"column",sm:"row"}} justifyContent="space-between" spacing={1}><Typography variant="h6" fontWeight={800}>Research and scholarly activity</Typography><Autocomplete sx={{width:{xs:"100%",sm:220}}} size="small" options={years} value={year} onChange={(_,value)=>{setYear(value);setStatus(null);}} renderInput={params=><TextField {...params} label="Recorded year"/>}/></Stack>
    {error?<Alert severity="error">{error}</Alert>:!data?<LinearProgress/>:<>
      <Grid container spacing={2}>{Object.entries(sections).map(([key,name],i)=><Grid item xs={6} md={3} key={key}><Card variant="outlined" sx={{borderTop:`3px solid ${colors[key]}`}}><CardActionArea onClick={()=>setSection(key)} aria-pressed={section===key}><CardContent><Typography color="text.secondary">{name}</Typography><Typography variant="h5" fontWeight={800}>{counts[i].value}</Typography></CardContent></CardActionArea></Card></Grid>)}</Grid>
      <Grid container spacing={2}>{chart("Research activity",counts,colors.publications)}{chart("Project status",statuses,colors.projects)}</Grid>
      <Paper variant="outlined" sx={{p:2}}>
        <Tabs value={section} variant="scrollable" scrollButtons="auto" onChange={(_,value)=>setSection(value)}>{Object.entries(sections).map(([key,name])=><Tab key={key} label={name} value={key}/>)}</Tabs>
        {section==="projects"&&<Stack spacing={1} sx={{my:2}}><Autocomplete size="small" sx={{maxWidth:260}} options={statuses.map(row=>row.name)} value={status} onChange={(_,value)=>setStatus(value)} renderInput={params=><TextField {...params} label="Project status"/>}/><Typography fontWeight={700}>Project ledger totals (all transaction dates)</Typography><Grid container spacing={1}>{[["Received",costs.received],["Spent",costs.spent],["Balance",costs.received-costs.spent]].map(([label,amount])=><Grid key={label} item xs={12} sm={4}><Card variant="outlined"><CardContent><Typography color="text.secondary">{label}</Typography><Typography fontWeight={800}>{money.format(amount)}</Typography></CardContent></Card></Grid>)}</Grid></Stack>}
        <Box sx={{height:375,mt:1}}><DataGrid rows={records} getRowId={row=>row._id} columns={columns} slots={{toolbar:GridToolbar}} disableRowSelectionOnClick/></Box>
      </Paper>
    </>}
  </Stack>;
}
