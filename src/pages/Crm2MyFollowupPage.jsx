import {UiTemplate} from '../localization/Localized';
/* localized dynamic presentation */
/* localized report labels */
import {useUiLocale} from '../localization/Localized';
import {translateUi} from '../localization';
/* localized dynamic props */
import Localized, {UiText} from '../localization/Localized';
import React,{memo,useCallback,useEffect,useMemo,useState} from 'react';
import {Alert,Autocomplete,Box,Button,ButtonBase,Chip,Dialog,DialogContent,DialogTitle,IconButton,LinearProgress,Snackbar,Stack,Tab,Tabs,TextField,Typography} from '@mui/material';
import {Close,Event,Refresh,Search} from '@mui/icons-material';
import {DataGrid,GridToolbar} from '@mui/x-data-grid';
import {Bar,BarChart,CartesianGrid,Cell,ResponsiveContainer,Tooltip,XAxis,YAxis} from 'recharts';
import ep1 from '../api/ep1';
import global1 from './global1';
import MenuPageShell from './MenuPageShell';
import {Crm2Content} from './Crm2Pages';
import {TelecallerLeadDetails} from './TelecallerLeads';
import {Crm2DashboardContext} from './Crm2DashboardContext';
import {formatTime12Hour} from '../utils/formatTime12Hour';

const auth=()=>({headers:{Authorization:`Bearer ${global1.token}`}});
const colors=['#16796d','#d35464','#3679bc','#a36517','#8159a6','#267d45'];
const breakdowns=[{field:'source',label:'Source-wise follow-ups'},{field:'pipeline',label:'Pipeline stage-wise follow-ups'},{field:'utmsource',label:'UTM source-wise follow-ups'},{field:'leadgroup',label:'Lead group-wise follow-ups'}];
const emptyDays=[{key:'today',label:'Today',count:0,rows:[]},{key:'tomorrow',label:'Tomorrow',count:0,rows:[]},{key:'dayAfter',label:'Day after tomorrow',count:0,rows:[]}];
const rowId=row=>row._id;
const autoHeight=()=> 'auto';
const slots={toolbar:GridToolbar};
const gridStyle={'& .MuiDataGrid-cell':{whiteSpace:'normal',overflowWrap:'anywhere',py:1,alignItems:'flex-start'}};
const Results=memo(DataGrid);
const LeadEditor=memo(Crm2Content);
const Shell=memo(function Shell({children,title}){return <Localized  fields={["title"]} element={<MenuPageShell title={title}><Stack spacing={3} sx={{p:{xs:1.5,md:2}}}>{children}</Stack></MenuPageShell>}/>;});

export function followupBreakdown(rows,field){
  const groups=new Map();
  rows.forEach(row=>{const value=row[field]||'';groups.set(value,(groups.get(value)||0)+1);});
  return [...groups].map(([value,count])=>({value,name:value||'Not specified',count})).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name));
}
const YearFilter=memo(function YearFilter({years,onLoad,onRefresh,busy}){
  const [year,setYear]=useState(null),[master,setMaster]=useState(false);
  const close=()=>{setMaster(false);onRefresh();};
  return <><Stack direction={{xs:'column',sm:'row'}} spacing={1.5} alignItems={{sm:'center'}}><Autocomplete sx={{width:{xs:'100%',sm:280}}} options={['Add academic year','All academic years',...years]} value={year||'All academic years'} onChange={(_,value)=>value==='Add academic year'?setMaster(true):setYear(value==='All academic years'?null:value)} renderInput={params=><Localized  fields={["label"]} element={<TextField {...params} size="small" label={<UiText text="Academic year"/>} />}/>}/><Button variant="contained" startIcon={<Refresh/>} disabled={busy} onClick={()=>onLoad(year||'')}><UiText text="Load"/></Button></Stack><Dialog open={master} onClose={close} fullWidth maxWidth="lg"><DialogTitle sx={{fontSize:'20px !important'}}><UiText text="Program management"/><Localized  fields={["title"]} element={<IconButton title="Close master" sx={{float:'right'}} onClick={close}><Close/></IconButton>}/></DialogTitle><DialogContent>{master&&<Box component="iframe" title="Add academic year" src="/programmanagement?embedded=1" sx={{width:'100%',height:'70vh',border:0}}/>}</DialogContent></Dialog></>;
});
const CounsellorFilter=memo(function CounsellorFilter({users,value,onChange,onRefresh}){
  const [master,setMaster]=useState(false);
  const all={email:'',name:'All'},add={email:'__add',name:'Add user'};
  const close=()=>{setMaster(false);onRefresh();};
  return <><Autocomplete sx={{width:{xs:'100%',sm:380}}} options={[add,all,...users]} value={users.find(user=>user.email?.toLowerCase()===value.toLowerCase())||all} getOptionLabel={user=>user.email&&!user.email.startsWith('__')?`${user.name||user.email} (${user.email})`:user.name} isOptionEqualToValue={(a,b)=>a.email===b.email} onChange={(_,user)=>user?.email==='__add'?setMaster(true):onChange(user?.email||'')} renderInput={params=><TextField {...params} size="small" label={<UiText text="Counsellor (user)"/>} />}/>
    <Dialog open={master} onClose={close} fullWidth maxWidth="lg"><DialogTitle sx={{fontSize:'20px !important'}}><UiText text="Non student users"/><Localized  fields={["title"]} element={<IconButton title="Close user master" sx={{float:'right'}} onClick={close}><Close/></IconButton>}/></DialogTitle><DialogContent>{master&&<Box component="iframe" title="Add counsellor" src="/non-student-user-2?embedded=1" sx={{width:'100%',height:'70vh',border:0}}/>}</DialogContent></Dialog>
  </>;
});
export const FollowupLeadGrid=memo(function FollowupLeadGrid({rows,onOpen,busy=false,admin=false}){
  const [search,setSearch]=useState(''),[applied,setApplied]=useState('');
  const visible=useMemo(()=>rows.filter(row=>[row.name,row.email,row.phone,row.source,row.pipeline,...(admin?[row.counsellorname,row.counselloremail,row.telecallername,row.telecalleremail]:[])].join(' ').toLowerCase().includes(applied.toLowerCase())),[rows,applied,admin]);
  const columns=useMemo(()=>[
    {field:'open',headerName:'Lead',minWidth:180,flex:1,renderCell:({row})=><Button sx={{textAlign:'left',justifyContent:'flex-start',whiteSpace:'normal'}} onClick={()=>onOpen(row._id)}>{row.name||'Open lead'}</Button>},
    {field:'dueat',headerName:'Due (IST)',width:190,valueFormatter:params=>formatTime12Hour(params.value)},
    ...(admin?['counsellorname','counselloremail','telecallername','telecalleremail'].map(field=>({field,headerName:({counsellorname:'Counsellor',counselloremail:'Counsellor email',telecallername:'Telecaller',telecalleremail:'Telecaller email'}[field]),minWidth:190})):[]),
    ...['email','phone','academicyear','source','pipeline','utmsource','leadgroup'].map(field=>({field,headerName:({academicyear:'Academic year',utmsource:'UTM source',leadgroup:'Lead group'}[field]||field[0].toUpperCase()+field.slice(1)),minWidth:160,flex:1})),
    {field:'reasons',headerName:'Follow-up details',minWidth:280,flex:2,renderCell:({row})=><Stack spacing={0.5}>{row.reasons.map((reason,index)=><Typography variant="body2" key={reason.id||index}><UiText text={reason.kind==='Task'?`${reason.task} (${reason.status})`:'Lead follow-up date'}/> · {formatTime12Hour(reason.date)}</Typography>)}</Stack>}
  ],[onOpen,admin]);
  return <Stack spacing={1}><Stack component="form" direction={{xs:'column',sm:'row'}} spacing={1} alignItems={{sm:'center'}} onSubmit={event=>{event.preventDefault();setApplied(search);}}><TextField size="small" label={<UiText text="Search follow-up leads"/>}  value={search} onChange={event=>setSearch(event.target.value)}/><Button type="submit" startIcon={<Search/>}><UiText text="Search"/></Button><Localized  fields={["label"]} element={<Chip sx={{alignSelf:'flex-start'}} label={<UiTemplate template="__ARG_0__ leads" values={[visible.length]}/>} />}/></Stack><Box sx={{height:470}}><Localized  fields={["columns"]} element={<Results rows={visible} columns={columns} getRowId={rowId} getRowHeight={autoHeight} loading={busy} slots={slots} checkboxSelection disableRowSelectionOnClick sx={gridStyle}/>}/></Box></Stack>;
});
export const FollowupAnalysis=memo(function FollowupAnalysis({rows,field,label,onSelect}){useUiLocale();
  const grouped=useMemo(()=>followupBreakdown(rows,field),[rows,field]);
  const pick=row=>{const value=row?.payload?.value??row?.value;if(value!==undefined)onSelect(field,value,label);};
  return <Box component="section" sx={{borderTop:'1px solid',borderColor:'divider',pt:2,minWidth:0}}><Stack direction="row" justifyContent="space-between" alignItems="center"><Typography variant="h6" sx={{fontSize:'18px !important'}}>{label}</Typography><Localized  fields={["label"]} element={<Chip size="small" label={rows.length}/>}/></Stack>
    {grouped.length ? <>
      <Box sx={{height:260,mt:2,overflow:'hidden'}}><ResponsiveContainer width="100%" height="100%"><BarChart data={grouped.slice(0,12)} layout="vertical" margin={{top:5,right:24,bottom:5,left:0}}><CartesianGrid strokeDasharray="3 3" horizontal={false}/><XAxis type="number" allowDecimals={false}/><YAxis type="category" dataKey="name" width={115} tick={{fontSize:11}}/><Tooltip/><Bar dataKey="count" name={translateUi("Leads due")} onClick={pick} cursor="pointer" maxBarSize={26}>{grouped.slice(0,12).map((row,index)=><Cell key={row.value} fill={colors[index%colors.length]}/>)}</Bar></BarChart></ResponsiveContainer></Box>
      <Stack sx={{maxHeight:200,overflowY:'auto'}}>{grouped.map((row,index)=><Localized key={row.value} fields={["aria-label"]} element={<ButtonBase key={row.value} aria-label={`${label}: ${row.name}, ${row.count} leads`} onClick={()=>onSelect(field,row.value,label)} sx={{width:'100%',display:'flex',justifyContent:'space-between',gap:1,p:1,borderRadius:1,textAlign:'left','&:hover':{bgcolor:'action.hover'}}}>
        <Stack direction="row" spacing={1} alignItems="center"><Box sx={{width:9,height:9,bgcolor:colors[index%colors.length],borderRadius:0.5,flexShrink:0}}/><Typography variant="body2" sx={{overflowWrap:'anywhere'}}>{row.name}</Typography></Stack><Typography fontWeight={700}>{row.count}</Typography>
      </ButtonBase>}/>)}</Stack>
    </> : <Typography color="text.secondary" sx={{py:3}}><UiText text="No follow-ups due."/></Typography>}
  </Box>;
});
export default function Crm2MyFollowupPage({admin=false}){
  const root=admin?'/api/v2/crm2-admin-followups':'/api/v2/crm2-my-followups';
  const title=admin?'CRM Admin followup':'My Follow up';
  const [years,setYears]=useState([]),[criteria,setCriteria]=useState(''),[revision,setRevision]=useState(0),[report,setReport]=useState(null),[tab,setTab]=useState('today'),[busy,setBusy]=useState(false),[error,setError]=useState(''),[drill,setDrill]=useState(null),[lead,setLead]=useState(null),[opening,setOpening]=useState(false);
  const [counsellors,setCounsellors]=useState([]),[counsellor,setCounsellor]=useState('');
  const loadYears=useCallback(signal=>ep1.get(`${root}/options`,{...auth(),signal}).then(({data})=>{if(!signal?.aborted){setYears(data.years||[]);setCounsellors(data.counsellors||[]);}}).catch(error=>{if(!signal?.aborted)setError(error.response?.data?.message||error.message);}),[root]);
  useEffect(()=>{const controller=new AbortController();loadYears(controller.signal);return()=>controller.abort();},[loadYears]);
  useEffect(()=>{
    const controller=new AbortController();setBusy(true);
    ep1.get(root,{...auth(),params:{academicyear:criteria,...(admin?{counselloremail:counsellor}:{})},signal:controller.signal}).then(({data})=>{if(!controller.signal.aborted)setReport({...data,academicyear:criteria,counselloremail:admin?counsellor:''});}).catch(error=>{if(!controller.signal.aborted)setError(error.response?.data?.message||error.message);}).finally(()=>{if(!controller.signal.aborted)setBusy(false);});
    return()=>controller.abort();
  },[criteria,revision,root,admin,counsellor]);
  const load=useCallback(year=>{setCriteria(year);setRevision(value=>value+1);},[]);
  const openLead=useCallback(async id=>{setOpening(true);try{const response=await ep1.get(`${root}/lead/${id}`,{...auth(),params:{academicyear:report?.academicyear||'',...(admin?{counselloremail:report?.counselloremail||''}:{})}});setLead(response.data.data);}catch(error){setError(error.response?.data?.message||error.message);}finally{setOpening(false);}},[report?.academicyear,report?.counselloremail,root,admin]);
  const days=report?.days||emptyDays,day=days.find(row=>row.key===tab)||days[0];
  const detailRows=useMemo(()=>drill?(report?.days.find(row=>row.key===drill.day)?.rows||[]).filter(row=>(row[drill.field]||'')===drill.value):[],[drill,report]);
  const analyze=useCallback((field,value,label)=>setDrill({field,value,label,day:tab}),[tab]);
  const leadYear=lead?.academicyear||lead?.programsinterested?.find(row=>row.academicyear)?.academicyear||report?.academicyear||'Unspecified';
  const context=useMemo(()=>({academicyear:leadYear,endpoint:report?.ownership==='telecaller'?'/api/v2/crm2-telecaller-dashboard':'/api/v2/crm2-counselor-dashboard',telecaller:report?.ownership==='telecaller',readOnly:report?.ownership==='telecaller',onOpenLead:openLead}),[leadYear,report?.ownership,openLead]);
  const closeLead=()=>{setLead(null);setRevision(value=>value+1);};
  return <Localized  fields={["title"]} element={<Shell title={title}><Stack direction={{xs:'column',sm:'row'}} justifyContent="space-between" spacing={1}><Typography variant="h5">{title}</Typography><Typography variant="body2" color="text.secondary">{report?.academicyear||'All academic years'}<UiText text="· Indian Standard Time"/></Typography></Stack><YearFilter years={years} onLoad={load} onRefresh={loadYears} busy={busy}/>{admin&&<CounsellorFilter users={counsellors} value={counsellor} onChange={email=>{setCounsellor(email.toLowerCase());setDrill(null);}} onRefresh={loadYears}/>} {(busy||opening)&&<LinearProgress/>}
    <Box sx={{display:'grid',gridTemplateColumns:{xs:'1fr',sm:'repeat(3,minmax(0,1fr))'},gap:2}}>{days.map((item,index)=><Localized key={item.key} fields={["aria-label"]} element={<ButtonBase key={item.key} aria-label={`${item.label}: ${item.count} follow-ups`} onClick={()=>{setTab(item.key);setDrill(null);}} sx={{width:'100%',minHeight:118,display:'flex',justifyContent:'space-between',textAlign:'left',p:2,borderRadius:2,bgcolor:'#fff',border:'1px solid',borderColor:tab===item.key?colors[index]:'divider',borderLeft:`5px solid ${colors[index]}`,boxShadow:'0 3px 12px rgba(30,50,70,0.08)','&:hover':{bgcolor:'#f7fafc'}}}><Box><Typography sx={{fontSize:'28px !important',fontWeight:700,color:colors[index]}}>{item.count}</Typography><Typography fontWeight={600} sx={{overflowWrap:'anywhere'}}>{item.label}</Typography><Typography variant="caption" color="text.secondary"><UiText text={item.date?formatTime12Hour(item.date):'-'}/></Typography></Box><Event sx={{color:colors[index],fontSize:30}}/></ButtonBase>}/>)}</Box>
    <Box component="section"><Tabs value={tab} onChange={(_,value)=>setTab(value)} variant="scrollable" scrollButtons="auto">{days.map(item=><Tab key={item.key} value={item.key} label={<UiText text={`${item.label} (${item.count})`}/>}/>)}</Tabs><Localized  fields={["aria-label"]} element={<Box role="tabpanel" aria-label={`${day.label} follow-ups`} sx={{pt:2}}><FollowupLeadGrid key={tab} rows={day.rows} onOpen={openLead} busy={busy} admin={admin}/></Box>}/></Box>
    <Stack direction="row" justifyContent="space-between" alignItems="center"><Typography variant="h6"><UiText text="Follow-up analysis"/></Typography><Localized  fields={["label"]} element={<Chip label={day.label} color="primary" variant="outlined"/>}/></Stack>
    <Box sx={{display:'grid',gridTemplateColumns:{xs:'minmax(0,1fr)',md:'repeat(2,minmax(0,1fr))'},gap:3}}>{breakdowns.map(item=><FollowupAnalysis key={item.field} rows={day.rows} {...item} onSelect={analyze}/>)}</Box>
    <Dialog open={!!drill} onClose={()=>setDrill(null)} fullWidth maxWidth="xl"><DialogTitle sx={{fontSize:'20px !important',overflowWrap:'anywhere'}}>{drill?.label}: {drill?.value||'Not specified'} · {days.find(row=>row.key===drill?.day)?.label}<Localized  fields={["title"]} element={<IconButton title="Close follow-up details" sx={{float:'right'}} onClick={()=>setDrill(null)}><Close/></IconButton>}/></DialogTitle><DialogContent>{drill&&<FollowupLeadGrid key={`${drill.day}:${drill.field}:${drill.value}`} rows={detailRows} onOpen={openLead} admin={admin}/>}</DialogContent></Dialog>
    <Dialog open={!!lead} onClose={closeLead} fullWidth maxWidth="xl"><DialogTitle sx={{fontSize:'20px !important'}}>{lead?.name}<Localized  fields={["title"]} element={<IconButton title="Close lead" sx={{float:'right'}} onClick={closeLead}><Close/></IconButton>}/></DialogTitle><DialogContent><Crm2DashboardContext.Provider value={admin?null:context}>{lead&&(!admin&&context.telecaller?<TelecallerLeadDetails key={lead._id} lead={lead}/>:<LeadEditor key={lead._id} entity="leads" mode={admin?'':'my'} initialLead={lead} initialTab="Interactions" detailOnly/>)}</Crm2DashboardContext.Provider></DialogContent></Dialog>
    <Snackbar open={!!error} autoHideDuration={7000} onClose={()=>setError('')} anchorOrigin={{vertical:'top',horizontal:'center'}}><Alert variant="filled" severity="error" onClose={()=>setError('')}><UiText text={error}/></Alert></Snackbar>
  </Shell>}/>;
}
export function Crm2AdminFollowupPage(){return <Crm2MyFollowupPage admin/>;}
