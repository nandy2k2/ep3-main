/* localized dynamic presentation */
/* localized report labels */
import {useUiLocale} from '../localization/Localized';
import {translateUi} from '../localization';
/* localized dynamic props */
import Localized, {UiText} from '../localization/Localized';
import React,{useEffect,useMemo,useState} from 'react';
import {Alert,Autocomplete,Box,Button,Checkbox,Dialog,DialogContent,DialogTitle,Grid,Paper,Stack,TextField,Typography,LinearProgress,Snackbar} from '@mui/material';
import {Add,ArrowBack,Delete,Download,Edit,Save,UploadFile} from '@mui/icons-material';
import {DataGrid,GridToolbar} from '@mui/x-data-grid';
import {ResponsiveContainer,BarChart,Bar,Cell,PieChart,Pie,XAxis,YAxis,CartesianGrid,Tooltip,Legend} from 'recharts';
import * as XLSX from 'xlsx';
import ep1 from '../api/ep1';
import global1 from './global1';
import MenuPageShell from './MenuPageShell';
import {PartnerReportContent} from './Crm2PartnerPaymentPages';
import Crm2LeadFilterPanel, { emptyLeadFilters } from './Crm2LeadFilterPanel';
import Crm2AdminOverview from './Crm2AdminOverview';
import Crm2LeadFunnel from './Crm2LeadFunnel';
import Crm2MonthlyComparison from './Crm2MonthlyComparison';
import Crm2ApplicationBreakdown from './Crm2ApplicationBreakdown';
const root='/api/v2/crm2-admin',scope=()=>({colid:global1.colid,token:global1.token,user:global1.user||global1.email});
const programLabel=p=>`${p.program} (${p.programcode})`;
const cols=fields=>fields.map(field=>({field,headerName:field,minWidth:160,flex:1}));
function Table({rows,fields}){return <Box sx={{height:380}}><Localized  fields={["columns"]} element={<DataGrid rows={rows} getRowId={r=>r._id||r.id} columns={cols(fields)} slots={{toolbar:GridToolbar}} disableRowSelectionOnClick/>}/></Box>;}
const colors=['#2878d0','#159477','#e49b20','#d65c7c','#845cc7','#14a2b5','#da7543','#628c38'];
function Chart({rows,series=['total','admitted'],onSelect}){useUiLocale();return <Box sx={{height:320,my:2}}><ResponsiveContainer width="100%" height="100%"><BarChart data={rows} margin={{top:15,right:15,bottom:20,left:0}}><CartesianGrid vertical={false} stroke="#e6ebf0" strokeDasharray="3 3"/><XAxis dataKey="label" tick={{fontSize:11}} axisLine={false} tickLine={false}/><YAxis allowDecimals={false} axisLine={false} tickLine={false}/><Tooltip contentStyle={{borderRadius:8,border:'1px solid #e3e9ef',boxShadow:'0 8px 24px #19324d18'}}/><Legend/>{series.map((key,i)=><Bar name={translateUi(key)} key={key} dataKey={key} fill={colors[i]} radius={[5,5,0,0]} maxBarSize={48} cursor={onSelect ? 'pointer' : undefined} onClick={onSelect ? entry => { const label = entry.payload?.label ?? entry.label; if (label !== undefined) onSelect(label); } : undefined}>{rows.map((row,j)=><Cell key={row.id||j} fill={colors[(j*series.length+i)%colors.length]} fillOpacity={i?0.72:1}/>)}</Bar>)}</BarChart></ResponsiveContainer></Box>;}
function AdmissionDonuts({rows,onSelect}){return <Grid container spacing={2} sx={{mt:1,mb:3}}>{rows.map((row,index)=>{const color=colors[index%colors.length],missing=row.capacity===null||row.capacity===0;return <Grid key={row.id} item xs={12} sm={6} md={4} lg={3}><Localized  fields={["aria-label"]} element={<Paper component="button" type="button" aria-label={`View leads for ${programLabel(row)}`} onClick={()=>onSelect(row)} sx={{width:'100%',textAlign:'left',font:'inherit',color:'inherit',cursor:'pointer','&:hover, &:focus-visible':{boxShadow:'0 9px 26px #263f6022'},p:2,borderRadius:2,height:'100%',border:'1px solid #e7edf2',boxShadow:'0 5px 20px #263f6010',borderTop:`3px solid ${color}`}}><Typography fontWeight={700} sx={{minHeight:44,overflowWrap:'anywhere'}}>{row.program}</Typography><Typography variant="caption" color="text.secondary">{row.programcode}</Typography><Box sx={{height:175,position:'relative'}}><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={[{name:'Admitted',value:missing?0:Math.min(row.admitted,row.capacity)},{name:'Available',value:missing?1:Math.max(0,row.capacity-row.admitted)}]} dataKey="value" innerRadius="68%" outerRadius="90%" startAngle={90} endAngle={-270} stroke="none" paddingAngle={missing?0:2}><Cell fill={color}/><Cell fill="#edf1f6"/></Pie>{!missing&&<Tooltip/>}</PieChart></ResponsiveContainer><Box sx={{position:'absolute',inset:0,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',pointerEvents:'none'}}><Typography sx={{fontSize:28,fontWeight:800,color:missing?'error.main':color}}><UiText text={missing?'—':`${row.percentage}%`}/></Typography><Typography variant="caption" color="text.secondary"><UiText text="filled"/></Typography></Box></Box><Stack direction="row" justifyContent="space-between"><Typography variant="body2"><strong>{row.admitted}</strong><UiText text="admitted /"/>{row.leadCount}<UiText text=" leads"/></Typography>{missing?<Typography variant="caption" sx={{color:'error.main',bgcolor:'#fff0f0',px:1,py:0.25,borderRadius:1}}><UiText text="No capacity"/></Typography>:<Typography variant="body2" color="text.secondary">{row.capacity}<UiText text=" seats"/></Typography>}</Stack></Paper>}/></Grid>;})}</Grid>;}
function Programs({options,value,onChange,onAdd}){return <Autocomplete multiple disableCloseOnSelect options={[{_id:'__add',program:'+ Add program',programcode:''},...options]} value={value} getOptionLabel={p=>p._id==='__add'?p.program:programLabel(p)} isOptionEqualToValue={(a,b)=>a._id===b._id} onChange={(_,v)=>{if(v.some(p=>p._id==='__add'))onAdd();else onChange(v);}} renderOption={(props,p,{selected})=><li {...props}><Checkbox checked={selected}/>{p._id==='__add'?p.program:programLabel(p)}</li>} renderInput={params=><TextField {...params} label={<UiText text="Programs"/>} />}/>;}
function grouped(leads,field){const result=new Map();for(const l of leads){const label=l[field]||'Not specified';const row=result.get(label)||{id:label,label,total:0,admitted:0};row.total++;if(l.admitted==='Yes')row.admitted++;result.set(label,row);}return [...result.values()].map(r=>({...r,conversion:Math.round(r.admitted/r.total*10000)/100}));}
function Cards({items}){return <Grid container spacing={2}>{items.map(([label,value,onClick],index)=><Grid key={label} item xs={12} sm={6} md={3}><Paper component={onClick?'button':'div'} onClick={onClick} sx={{p:2.5,width:'100%',height:'100%',textAlign:'left',borderRadius:2,border:'1px solid #e7edf2',borderTop:`3px solid ${colors[index%colors.length]}`,boxShadow:'0 5px 20px #263f6012',cursor:onClick?'pointer':'default',font:'inherit',color:'inherit',transition:'box-shadow 180ms, transform 180ms','&:hover':onClick?{transform:'translateY(-2px)',boxShadow:'0 9px 26px #263f6022'}:{}}}><Typography color="text.secondary" sx={{mb:1,fontSize:13,overflowWrap:'anywhere'}}>{label}</Typography><Typography sx={{fontSize:typeof value==='number'?30:19,fontWeight:750,color:colors[index%colors.length],overflowWrap:'anywhere'}}>{value}</Typography></Paper></Grid>)}</Grid>;}
function AdminLeadDetails({ leads, year, onOpen }) {
  const [draft, setDraft] = useState(emptyLeadFilters), [ids, setIds] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const rows = useMemo(() => ids ? leads.filter(lead => ids.has(String(lead._id))) : leads, [leads, ids]);
  const columns = useMemo(() => [
    { field: 'actions', headerName: 'Open', width: 110, sortable: false, filterable: false, renderCell: ({ row }) => <Button onClick={() => onOpen(row)}><UiText text="Edit lead"/></Button> },
    { field: 'name', headerName: 'Lead', minWidth: 170, flex: 1, renderCell: ({ row }) => <Button onClick={() => onOpen(row)} sx={{ textAlign: 'left', overflowWrap: 'anywhere' }}>{row.name || 'Unnamed lead'}</Button> },
    ...cols(['email','phone','pipeline','source','admissionoffice','admitted','counsellorname','agentname']),
    { field: 'verificationstatus', headerName: 'Email verification', width: 160 },
    { field: 'emailopenedat', headerName: 'Email last opened', width: 190, type: 'dateTime', valueGetter: ({ value }) => value ? new Date(value) : null },
    { field: 'addedby', headerName: 'Creation mode', width: 160 },
    { field: 'dateadded', headerName: 'Date added', width: 190, type: 'dateTime', valueGetter: ({ row }) => row.dateadded || row.createdAt ? new Date(row.dateadded || row.createdAt) : null }
  ], [onOpen]);
  const apply = async () => {
    if (!draft.dateFrom && !draft.dateTo && !draft.filters.some(filter => filter.field && filter.value)) { setIds(null); setError(''); return; }
    setBusy(true); setError('');
    try {
      const response = await ep1.get(`${root}/lead-details`, { params: { ...scope(), academicyear: year, dateFrom: draft.dateFrom, dateTo: draft.dateTo, filters: JSON.stringify(draft.filters) } });
      setIds(new Set(response.data.ids));
    } catch (err) { setError(err.response?.data?.message || err.message); }
    finally { setBusy(false); }
  };
  return <Stack spacing={2}>
    <Crm2LeadFilterPanel value={draft} onChange={setDraft} academicyear={year} endpoint={root} dateAddedOnly />
    <Button variant="outlined" sx={{ alignSelf: 'flex-start' }} disabled={busy} onClick={apply}><UiText text="Apply filters"/></Button>
    {error && <Alert severity="error" onClose={() => setError('')}><UiText text={error}/></Alert>}
    <Box sx={{ height: 420 }}><Localized  fields={["columns"]} element={<DataGrid rows={rows} columns={columns} getRowId={row => row._id} loading={busy} slots={{ toolbar: GridToolbar }} disableRowSelectionOnClick onRowDoubleClick={({ row }) => onOpen(row)} />}/></Box>
  </Stack>;
}
function Performance({leads,programs,onAdd,year,onOpen}){
  const [stage,setStage]=useState(null);
  const [utmSource,setUtmSource]=useState(null);
  const [selected,setSelected]=useState([]);const codes=selected.map(p=>String(p.programcode));const filtered=useMemo(()=>leads.filter(l=>!codes.length||l.programcodes.some(c=>codes.includes(c))),[leads,selected]);
  const pipeline=grouped(filtered,'pipeline'),source=grouped(filtered,'source'),utm=grouped(filtered,'utmsource');
  const offices=grouped(filtered.map(l=>({...l,officeStage:`${l.admissionoffice||'No office'} · ${l.pipeline||'No stage'}`})),'officeStage');
  return <Stack spacing={2}>
    <Programs options={programs} value={selected} onChange={setSelected} onAdd={onAdd}/>
    <TextField label={<UiText text="Program codes"/>}  value={codes.join(', ')} InputProps={{readOnly:true}}/>
    <Cards items={[["Leads",filtered.length],["Admitted",filtered.filter(l=>l.admitted==='Yes').length]]}/>
    {[['Pipeline stages',pipeline,['total']],['Admission office / pipeline stages',offices,['total']],['Source performance',source,['total','admitted']],['UTM source performance',utm,['total','admitted']]].map(([title,rows,series]) => {
      const onStage = title === 'Pipeline stages' ? setStage : title === 'UTM source performance' ? setUtmSource : undefined;
      return <Paper variant="outlined" key={title} sx={{p:2.5,borderRadius:2,boxShadow:'0 4px 18px #263f600c',borderColor:'#e5ebf1'}}>
        <Typography variant="h6">{title}</Typography>
        <Cards items={rows.map(row => [row.label, series.length>1 ? row.admitted+' / '+row.total+' admitted ('+row.conversion+'%)' : row.total, onStage && (() => onStage(row.label))])}/>
        <Chart rows={rows} series={series} onSelect={onStage}/>
        <Table rows={rows} fields={['label','total','admitted','conversion']}/>
      </Paper>;
    })}
    <Paper variant="outlined" sx={{p:2.5,borderRadius:2,boxShadow:'0 4px 18px #263f600c',borderColor:'#e5ebf1'}}>
      <Typography variant="h6" sx={{mb:2}}><UiText text="Lead details"/></Typography>
      <AdminLeadDetails leads={filtered} year={year} onOpen={onOpen}/>
    </Paper>
    <Dialog open={stage !== null} onClose={() => setStage(null)} fullWidth maxWidth="xl">
      <DialogTitle>{stage}<UiText text=" leads"/><Button sx={{float:'right'}} onClick={() => setStage(null)}><UiText text="Close"/></Button></DialogTitle>
      <DialogContent dividers>{stage !== null && <AdminLeadDetails key={stage} leads={filtered.filter(lead => (lead.pipeline || 'Not specified') === stage)} year={year} onOpen={onOpen}/>}</DialogContent>
    </Dialog>
    <Dialog open={utmSource!==null} onClose={()=>setUtmSource(null)} fullWidth maxWidth="xl">
      <DialogTitle><UiText text="UTM source: "/>{utmSource}<Button sx={{float:'right'}} onClick={()=>setUtmSource(null)}><UiText text="Close"/></Button></DialogTitle>
      <DialogContent dividers>{utmSource!==null&&<AdminLeadDetails key={utmSource} leads={filtered.filter(lead=>(lead.utmsource||'Not specified')===utmSource)} year={year} onOpen={onOpen}/>}</DialogContent>
    </Dialog>
  </Stack>;
}
export default function Crm2AdminDashboard(){
  const [years,setYears]=useState([]),[year,setYear]=useState(''),[loadedYear,setLoadedYear]=useState(''),[data,setData]=useState(null),[view,setView]=useState(''),[person,setPerson]=useState(null),[busy,setBusy]=useState(false),[notice,setNotice]=useState(null),[master,setMaster]=useState('');
  const [editing,setEditing]=useState(null),[programLeads,setProgramLeads]=useState(null);
  const [overviewLeads,setOverviewLeads]=useState(null);
  const [funnelStage,setFunnelStage]=useState(null);
  useEffect(()=>{ep1.get(`${root}/options`,{params:scope()}).then(r=>setYears(r.data.years)).catch(e=>setNotice(e.response?.data?.message||e.message));},[]);
  const load=async()=>{setBusy(true);try{const r=await ep1.get(`${root}/report`,{params:{...scope(),academicyear:year}});setData(r.data);setLoadedYear(year);setView('');setPerson(null);setProgramLeads(null);}catch(e){setNotice(e.response?.data?.message||e.message);}finally{setBusy(false);}};
  const closeEditor=async()=>{
    setEditing(null);
    try { const response=await ep1.get(`${root}/report`,{params:{...scope(),academicyear:loadedYear}}); setData(response.data); }
    catch(err) { setNotice(err.response?.data?.message||err.message); }
  };
  const admissions=useMemo(()=>{if(!data)return [];return data.programs.map(p=>{const capacity=data.capacities.find(c=>c.programcode===p.programcode)?.capacity;const admitted=data.leads.filter(l=>l.admittedcodes.includes(String(p.programcode))).length;return {id:p._id,label:programLabel(p),program:p.program,programcode:p.programcode,capacity:capacity??null,leadCount:data.leads.filter(l=>l.programcodes.includes(String(p.programcode))).length,admitted,percentage:capacity?Math.round(admitted/capacity*10000)/100:null};});},[data]);
  return <MenuPageShell title="CRM 2 Admin Dashboard"><Stack spacing={3} sx={{p:2}}><Typography variant="h5"><UiText text="CRM 2 Admin Dashboard"/></Typography><Stack direction="row" spacing={2}><Autocomplete sx={{minWidth:240}} options={years} value={year||null} onChange={(_,v)=>setYear(v||'')} renderInput={params=><Localized  fields={["label"]} element={<TextField {...params} label={<UiText text="Academic year"/>} />}/>}/><Button disabled={!year||busy} variant="contained" onClick={load}><UiText text="Load"/></Button></Stack>{busy&&<LinearProgress/>}{data&&<><Typography>{loadedYear}</Typography>
  {!view && <Crm2AdminOverview key={loadedYear} data={data} onLeads={setOverviewLeads}/>}
  {!view && <Crm2LeadFunnel data={data.leadFunnel} onSelect={setFunnelStage}/>}
  {!view && <Crm2MonthlyComparison key={loadedYear} year={loadedYear} leads={data.leads} onOpenLead={setEditing}/>}
  {!view && <Crm2ApplicationBreakdown key={`form-${loadedYear}`} dimension="form" year={loadedYear} leads={data.leads} onOpenLead={setEditing}/>}
  {!view && <Crm2ApplicationBreakdown key={`program-${loadedYear}`} dimension="program" year={loadedYear} leads={data.leads} onOpenLead={setEditing}/>}
  {!view && <Crm2ApplicationBreakdown key={`counsellor-${loadedYear}`} dimension="counsellor" year={loadedYear} leads={data.leads} onOpenLead={setEditing}/>}
  {!view && <Crm2ApplicationBreakdown key={`agent-${loadedYear}`} dimension="agent" year={loadedYear} leads={data.leads} onOpenLead={setEditing}/>}
  {!view && <Crm2ApplicationBreakdown key={`publisher-${loadedYear}`} dimension="publisher" year={loadedYear} leads={data.leads} onOpenLead={setEditing}/>}
  {!view && <Crm2ApplicationBreakdown key={`source-${loadedYear}`} dimension="source" year={loadedYear} leads={data.leads} onOpenLead={setEditing}/>}
  {!view && <Crm2ApplicationBreakdown key={`utmsource-${loadedYear}`} dimension="utmsource" year={loadedYear} leads={data.leads} onOpenLead={setEditing}/>}
  {view?<><Button startIcon={<ArrowBack/>} sx={{alignSelf:'flex-start'}} onClick={()=>{if(person)setPerson(null);else setView('');}}><UiText text="Back to "/><UiText text={person?'list':'dashboard'}/></Button>{!person?<Paper sx={{p:2}}><Typography variant="h6">{view}</Typography><Box sx={{height:450}}><Localized  fields={["columns"]} element={<DataGrid rows={view==='Counselors'?data.counselors:data.agents} getRowId={r=>r._id} columns={[{field:'actions',headerName:'Open',width:100,renderCell:({row})=><Button onClick={()=>setPerson(row)}><UiText text="View"/></Button>},...cols(['name','email'])]} onRowDoubleClick={({row})=>setPerson(row)}/>}/></Box></Paper>:<><Typography variant="h6">{person.name} · {person.email}</Typography>{view==='Agents'?<PartnerReportContent key={`${person._id}-${loadedYear}`} kind="agent" initialPartner={person} initialYear={loadedYear} autoLoad/>:<Performance key={person._id} leads={data.leads.filter(l=>String(l.counselloremail||'').toLowerCase()===person.email.toLowerCase())} programs={data.programs} year={loadedYear} onOpen={setEditing} onAdd={()=>setMaster('/programmanagement')}/>}</>}</>:<><Cards items={[["Leads",data.leads.length],["Counselors",data.counselors.length,()=>setView('Counselors')],["Agents",data.agents.length,()=>setView('Agents')],["Admitted",data.leads.filter(l=>l.admitted==='Yes').length]]}/><Paper variant="outlined" sx={{p:2.5,borderRadius:2,boxShadow:'0 4px 18px #263f600c',borderColor:'#e5ebf1'}}><Typography variant="h6"><UiText text="Programwise admissions and capacity"/></Typography><AdmissionDonuts rows={admissions} onSelect={setProgramLeads}/><Chart rows={admissions} series={['capacity','admitted']}/><Table rows={admissions} fields={['program','programcode','capacity','admitted','percentage']}/></Paper><Performance key={loadedYear} leads={data.leads} programs={data.programs} year={loadedYear} onOpen={setEditing} onAdd={()=>setMaster('/programmanagement')}/></>}</>}
  <Dialog open={overviewLeads !== null} fullWidth maxWidth="xl" onClose={()=>setOverviewLeads(null)}><DialogTitle component="div" sx={{fontSize:20}}><UiText text={overviewLeads === 'All' ? 'All leads' : `${overviewLeads} leads`}/><Button sx={{float:'right'}} onClick={()=>setOverviewLeads(null)}><UiText text="Close"/></Button></DialogTitle><DialogContent dividers>{data && overviewLeads !== null && <AdminLeadDetails key={`${loadedYear}-${overviewLeads}`} leads={data.leads.filter(lead=>overviewLeads==='All'||lead.verificationstatus===overviewLeads)} year={loadedYear} onOpen={setEditing}/>}</DialogContent></Dialog>
  <Dialog open={funnelStage !== null} fullWidth maxWidth="xl" onClose={()=>setFunnelStage(null)}><DialogTitle component="div" sx={{fontSize:20}}>{data?.leadFunnel?.stages.find(stage=>stage.key===funnelStage)?.label || 'Funnel leads'}<Button sx={{float:'right'}} onClick={()=>setFunnelStage(null)}><UiText text="Close"/></Button></DialogTitle><DialogContent dividers>{data && funnelStage !== null && <AdminLeadDetails key={`${loadedYear}-funnel-${funnelStage}`} leads={data.leads.filter(lead=>data.leadFunnel?.stages.find(stage=>stage.key===funnelStage)?.leadids.includes(String(lead._id)))} year={loadedYear} onOpen={setEditing}/>}</DialogContent></Dialog>
  <Dialog open={!!programLeads} fullWidth maxWidth="xl" onClose={()=>setProgramLeads(null)}><DialogTitle>{programLeads && programLabel(programLeads)}<UiText text=" leads"/><Button sx={{float:'right'}} onClick={()=>setProgramLeads(null)}><UiText text="Close"/></Button></DialogTitle><DialogContent dividers>{programLeads && data && <AdminLeadDetails key={programLeads.programcode} leads={data.leads.filter(lead=>lead.programcodes.includes(String(programLeads.programcode)))} year={loadedYear} onOpen={setEditing}/>}</DialogContent></Dialog>
  <Dialog open={!!editing} fullWidth maxWidth="xl" onClose={closeEditor}><DialogTitle>{editing?.name || 'Edit lead'} <Button sx={{float:'right'}} onClick={closeEditor}><UiText text="Close"/></Button></DialogTitle><DialogContent dividers sx={{height:'80vh'}}>{editing&&<Localized  fields={["title"]} element={<iframe title="Edit lead" src={`/crm2-lead-edit-2?id=${encodeURIComponent(editing._id)}&embedded=1`} style={{width:'100%',height:'100%',border:0}}/>}/>}</DialogContent></Dialog>
  <Dialog open={!!master} fullWidth maxWidth="xl" onClose={()=>setMaster('')}><DialogTitle><UiText text="Add program"/><Button onClick={()=>setMaster('')}><UiText text="Close"/></Button></DialogTitle><DialogContent sx={{height:'80vh'}}>{master&&<iframe title="Add program" src={`${master}?embedded=1`} style={{width:'100%',height:'100%',border:0}}/>}</DialogContent></Dialog><Snackbar open={!!notice} autoHideDuration={6000} onClose={()=>setNotice(null)} anchorOrigin={{vertical:'bottom',horizontal:'center'}}><Alert severity="error" onClose={()=>setNotice(null)}><UiText text={notice}/></Alert></Snackbar></Stack></MenuPageShell>;
}
export function Crm2SeatCapacity(){
 const [year,setYear]=useState(''),[options,setOptions]=useState({years:[],programs:[]}),[selected,setSelected]=useState([]),[capacity,setCapacity]=useState(''),[rows,setRows]=useState([]),[ids,setIds]=useState([]),[notice,setNotice]=useState(null),[busy,setBusy]=useState(false),[master,setMaster]=useState(false);
 const load=async()=>{const r=await ep1.get(`${root}/capacities`,{params:{...scope(),academicyear:year}});setRows(r.data.data);setIds([]);};
 useEffect(()=>{const c=new AbortController();ep1.get(`${root}/options`,{params:{...scope(),academicyear:year},signal:c.signal}).then(r=>setOptions(r.data)).catch(e=>{if(!c.signal.aborted)setNotice(e.message);});return()=>c.abort();},[year,master]);
 const run=async fn=>{setBusy(true);try{await fn();setNotice('Saved successfully');await load();}catch(e){setNotice(e.response?.data?.message||e.message);}finally{setBusy(false);}};
 const template=()=>{const b=XLSX.utils.book_new();XLSX.utils.book_append_sheet(b,XLSX.utils.json_to_sheet([{academicyear:year,programcode:'',capacity:0}]),'Capacity');XLSX.writeFile(b,'crm2_seat_capacity.xlsx');};
 return <MenuPageShell title="Programwise seat capacity"><Stack spacing={2} sx={{p:2}}>{busy&&<LinearProgress/>}<Autocomplete options={options.years} value={year||null} onChange={(_,v)=>{setYear(v||'');setSelected([]);setRows([]);}} renderInput={p=><Localized  fields={["label"]} element={<TextField {...p} label={<UiText text="Academic year"/>} />}/>}/><Programs options={options.programs} value={selected} onChange={setSelected} onAdd={()=>setMaster(true)}/><TextField label={<UiText text="Program codes"/>}  value={selected.map(p=>p.programcode).join(', ')} InputProps={{readOnly:true}}/><TextField label={<UiText text="Capacity"/>}  type="number" value={capacity} inputProps={{min:0,step:1}} onChange={e=>setCapacity(e.target.value)}/><Stack direction="row" spacing={1}><Button startIcon={<Save/>} disabled={busy||!year||!selected.length||capacity===''} onClick={()=>run(()=>ep1.post(`${root}/capacities/save`,{...scope(),rows:selected.map(p=>({academicyear:year,programcode:p.programcode,capacity}))}))}><UiText text="Save"/></Button><Button disabled={busy} onClick={()=>load().catch(e=>setNotice(e.message))}><UiText text="Load"/></Button><Button startIcon={<Delete/>} disabled={busy||!ids.length} onClick={()=>{if(window.confirm(translateUi("Delete selected capacities?")))run(()=>ep1.post(`${root}/capacities/delete`,{...scope(),ids}));}}><UiText text="Delete selected"/></Button><Button startIcon={<Download/>} onClick={template}><UiText text="Template"/></Button><Button component="label" startIcon={<UploadFile/>} disabled={busy}><UiText text="Bulk upload"/><input hidden type="file" accept=".xlsx,.xls,.csv" onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)run(async()=>{const b=XLSX.read(await f.arrayBuffer());await ep1.post(`${root}/capacities/save`,{...scope(),rows:XLSX.utils.sheet_to_json(b.Sheets[b.SheetNames[0]],{raw:false})});});}}/></Button></Stack><Box sx={{height:450}}><Localized  fields={["columns"]} element={<DataGrid rows={rows} getRowId={r=>r._id} checkboxSelection rowSelectionModel={ids} onRowSelectionModelChange={setIds} slots={{toolbar:GridToolbar}} columns={[{field:'edit',headerName:'Edit',width:90,renderCell:({row})=><Button onClick={()=>{setYear(row.academicyear);setSelected([options.programs.find(p=>p.programcode===row.programcode)||{_id:row._id,program:row.program,programcode:row.programcode}]);setCapacity(String(row.capacity));}}><Edit/></Button>},...cols(['academicyear','program','programcode','capacity'])]}/>}/></Box><Dialog open={master} fullWidth maxWidth="xl" onClose={()=>setMaster(false)}><DialogTitle><UiText text="Add program"/><Button onClick={()=>setMaster(false)}><UiText text="Close"/></Button></DialogTitle><DialogContent sx={{height:'80vh'}}><iframe title="Program master" src="/programmanagement?embedded=1" style={{width:'100%',height:'100%',border:0}}/></DialogContent></Dialog><Snackbar open={!!notice} autoHideDuration={6000} onClose={()=>setNotice(null)} anchorOrigin={{vertical:'bottom',horizontal:'center'}}><Alert onClose={()=>setNotice(null)}><UiText text={notice}/></Alert></Snackbar></Stack></MenuPageShell>;
}
