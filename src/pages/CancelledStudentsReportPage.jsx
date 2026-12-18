import React,{memo,useCallback,useEffect,useMemo,useState} from 'react';
import {Alert,Autocomplete,Box,Button,Dialog,DialogContent,DialogTitle,Grid,IconButton,LinearProgress,MenuItem,Paper,Snackbar,Stack,TextField,Typography} from '@mui/material';
import {Add,Close,Delete,Print,Search} from '@mui/icons-material';
import {DataGrid,GridToolbar} from '@mui/x-data-grid';
import {Bar,BarChart,CartesianGrid,Cell,Legend,ResponsiveContainer,Tooltip,XAxis,YAxis} from 'recharts';
import ep1 from '../api/ep1';
import global1 from './global1';
import MenuPageShell from './MenuPageShell';
import {cancelledReportHtml,money,programSummary,reportDate,reportFields,reportTotals} from './cancelledStudentsReportPrint';
const api='/api/v2/cancelled-students-report',auth=()=>({headers:{Authorization:`Bearer ${global1.token}`}}),numeric=['paid','grossrefund','administrativecharges','netrefund'];
const colours=['#168177','#3874ba','#b44e79','#ba7716','#6f61a8','#338b9f'];
const getId=row=>row.id,gridSlots={toolbar:GridToolbar},gridStyle={'& .MuiDataGrid-cell':{whiteSpace:'normal',lineHeight:'normal'}};
const Filters=memo(function Filters({options,busy,onLoad}){
  const [filters,setFilters]=useState([]),[from,setFrom]=useState(''),[to,setTo]=useState('');
  const change=(index,patch)=>setFilters(prev=>prev.map((filter,i)=>i===index?{...filter,...patch}:filter));
  return <Stack spacing={2} component="form" onSubmit={event=>{event.preventDefault();onLoad({filters:filters.map(({draft,...filter})=>({...filter,values:[...new Set([...filter.values,...(draft?.trim()?[draft.trim()]:[])])]})),from,to});}}>
    <Stack direction="row" useFlexGap flexWrap="wrap" spacing={2}><TextField type="date" label="Cancelled from" InputLabelProps={{shrink:true}} value={from} onChange={e=>setFrom(e.target.value)}/><TextField type="date" label="Cancelled to" InputLabelProps={{shrink:true}} value={to} onChange={e=>setTo(e.target.value)}/><Button startIcon={<Add/>} onClick={()=>setFilters(prev=>[...prev,{field:'academicyear',operator:'equals',values:[]}])}>Add filter</Button><Button type="submit" startIcon={<Search/>} variant="contained" disabled={busy}>Load report</Button><Button disabled={busy} onClick={()=>{setFilters([]);setFrom('');setTo('');onLoad({filters:[]});}}>Reset</Button></Stack>
    {filters.map((filter,index)=><Stack direction={{xs:'column',sm:'row'}} spacing={1} key={index}>
      <Autocomplete sx={{minWidth:200}} options={Object.keys(reportFields)} value={filter.field} disableClearable getOptionLabel={field=>reportFields[field]} onChange={(_,field)=>change(index,{field,values:[],draft:'',operator:'equals'})} renderInput={params=><TextField {...params} label="Field" size="small"/>}/>
      <TextField select size="small" label="Match" value={filter.operator} sx={{minWidth:140}} onChange={e=>change(index,{operator:e.target.value})}><MenuItem value="equals">Equals</MenuItem>{numeric.includes(filter.field)?[<MenuItem key="gte" value="gte">At least</MenuItem>,<MenuItem key="lte" value="lte">At most</MenuItem>]:<MenuItem value="contains">Contains</MenuItem>}</TextField>
      {numeric.includes(filter.field)?<TextField size="small" label="Amount" type="number" value={filter.values[0] || ''} onChange={e=>change(index,{values:[e.target.value]})}/>:<Autocomplete multiple freeSolo filterSelectedOptions sx={{flex:1,minWidth:180}} options={options[filter.field] || []} value={filter.values} inputValue={filter.draft || ''} onInputChange={(_,draft)=>change(index,{draft})} onChange={(_,values)=>change(index,{values,draft:''})} renderInput={params=><TextField {...params} label="Values" size="small"/>}/>}
      <IconButton aria-label="Remove filter" onClick={()=>setFilters(prev=>prev.filter((_,i)=>i!==index))}><Delete/></IconButton>
    </Stack>)}
  </Stack>;
});
const Results=memo(function Results({rows,onOpen}){
  const columns=useMemo(()=>[
    {field:'details',headerName:'Details',width:115,sortable:false,renderCell:p=><Button onClick={()=>onOpen(p.row)}>Fee items</Button>},
    {field:'cancelledat',headerName:'Cancelled at',width:180,valueFormatter:p=>reportDate(p.value)},
    ...['student','regno',...Object.keys(reportFields).filter(field=>!['student','regno'].includes(field))].map(field=>({field,headerName:reportFields[field],width:numeric.includes(field)?165:field==='student'?220:160,...(numeric.includes(field)?{type:'number',valueFormatter:p=>money(p.value)}:{valueFormatter:p=>Array.isArray(p.value)?p.value.join(', '):p.value})})),
    {field:'refunddate',headerName:'Refund date',width:180,valueFormatter:p=>reportDate(p.value)},
    {field:'tracking',headerName:'Tracking',width:240}
  ],[onOpen]);
  return <Box sx={{height:560,minWidth:0}}><DataGrid rows={rows} columns={columns} getRowId={getId} slots={gridSlots} getRowHeight={()=>'auto'} sx={{...gridStyle,'& .MuiDataGrid-cell':{...gridStyle['& .MuiDataGrid-cell'],py:1}}} disableRowSelectionOnClick slotProps={{toolbar:{printOptions:{disableToolbarButton:true}}}}/></Box>;
});
const Analysis=memo(function Analysis({rows}){
  const totals=useMemo(()=>reportTotals(rows),[rows]),groups=useMemo(()=>programSummary(rows),[rows]);
  return <Stack spacing={2}><Grid container spacing={2}>{[['Cancelled students',totals.count],['Paid at cancellation',`Rs. ${money(totals.paid)}`],['Gross refund',`Rs. ${money(totals.grossrefund)}`],['Administrative charges',`Rs. ${money(totals.administrativecharges)}`],['Net refund',`Rs. ${money(totals.netrefund)}`]].map(([label,value],i)=><Grid item xs={12} sm={6} lg={i===0?4:2} key={label}><Paper variant="outlined" sx={{p:2,height:'100%',borderTop:`4px solid ${colours[i]}`,borderRadius:2}}><Typography color="text.secondary">{label}</Typography><Typography sx={{fontSize:22,fontWeight:700,overflowWrap:'anywhere'}}>{value}</Typography></Paper></Grid>)}</Grid>
  <Grid container spacing={2}><Grid item xs={12} md={6}><Typography variant="h6">Cancelled students by program</Typography><Box sx={{height:320,overflow:'hidden'}}><ResponsiveContainer width="100%" height="100%"><BarChart data={groups}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="name"/><YAxis allowDecimals={false}/><Tooltip/><Bar dataKey="count" name="Students">{groups.map((group,i)=><Cell key={group.name} fill={colours[i%colours.length]}/>)}</Bar></BarChart></ResponsiveContainer></Box></Grid><Grid item xs={12} md={6}><Typography variant="h6">Refund and charges by program</Typography><Box sx={{height:320,overflow:'hidden'}}><ResponsiveContainer width="100%" height="100%"><BarChart data={groups}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="name"/><YAxis/><Tooltip/><Legend/><Bar dataKey="grossrefund" name="Gross refund" fill="#3874ba"/><Bar dataKey="administrativecharges" name="Administrative charges" fill="#ba7716"/><Bar dataKey="netrefund" name="Net refund" fill="#168177"/></BarChart></ResponsiveContainer></Box></Grid></Grid></Stack>;
});
export default function CancelledStudentsReportPage(){
  const [options,setOptions]=useState({}),[rows,setRows]=useState([]),[institution,setInstitution]=useState({}),[busy,setBusy]=useState(false),[loaded,setLoaded]=useState(false),[notice,setNotice]=useState(''),[detail,setDetail]=useState(null),[criteria,setCriteria]=useState('');
  useEffect(()=>{const controller=new AbortController();ep1.get(api+'/options',{...auth(),signal:controller.signal}).then(res=>setOptions(res.data.options || {})).catch(error=>{if(!controller.signal.aborted)setNotice(error.response?.data?.message || 'Unable to load filter options');});return()=>controller.abort();},[]);
  const load=useCallback(async(body)=>{
    setBusy(true);setDetail(null);setLoaded(false);
    try{const res=await ep1.post(api,body,auth());setRows(res.data.rows || []);setInstitution(res.data.institution || {});setCriteria([body.from?`From ${body.from}`:'',body.to?`To ${body.to}`:'',...(body.filters || []).filter(filter=>filter.values?.length).map(filter=>`${reportFields[filter.field]} ${filter.operator}: ${filter.values.join(', ')}`)].filter(Boolean).join('; '));setLoaded(true);}
    catch(error){setRows([]);setNotice(error.response?.data?.message || 'Unable to load report');}finally{setBusy(false);}
  },[]);
  const print=()=>{
    const win=window.open('','_blank','width=1200,height=850');if(!win){setNotice('Allow popups to open the print preview');return;}
    win.document.write(cancelledReportHtml({rows,institution,criteria}));win.document.close();
  };
  return <MenuPageShell title="Cancelled students report"><Stack spacing={3} sx={{p:{xs:2,md:3},minWidth:0}}><Typography variant="h5">Cancelled students report</Typography><Filters options={options} busy={busy} onLoad={load}/>{busy&&<LinearProgress/>}
    {loaded&&<><Stack direction="row" spacing={2} alignItems="center" justifyContent="space-between"><Typography>{rows.length} unique students</Typography><Button variant="outlined" startIcon={<Print/>} onClick={print}>Print preview</Button></Stack><Analysis rows={rows}/>{!rows.length&&<Alert severity="info">No cancelled students match the selected filters.</Alert>}<Results rows={rows} onOpen={setDetail}/></>}
  </Stack><Dialog open={!!detail} fullWidth maxWidth="xl" onClose={()=>setDetail(null)}><DialogTitle component="div" sx={{fontSize:'20px !important'}}>Cancellation fee items — {detail?.student} ({detail?.regno})<IconButton title="Close details" sx={{float:'right'}} onClick={()=>setDetail(null)}><Close/></IconButton></DialogTitle><DialogContent>{detail?.items?.length?<Box sx={{height:440}}><DataGrid rows={detail.items.map((row,i)=>({...row,id:row._id || i}))} columns={[...['feegroup','feeitem','paid','grossrefund','administrativecharges','netrefund','refundmode','refundrefno','createdname'].map(field=>({field,headerName:reportFields[field],width:180,valueFormatter:p=>numeric.includes(field)?money(p.value):p.value})),{field:'refunddate',headerName:'Refund date',width:180,valueFormatter:p=>reportDate(p.value)}]} getRowHeight={()=>'auto'} sx={gridStyle}/></Box>:<Alert severity="info">Student is marked Admission Cancelled, but no cancellation refund items were recorded.</Alert>}</DialogContent></Dialog>
  <Snackbar open={!!notice} autoHideDuration={7000} anchorOrigin={{vertical:'top',horizontal:'center'}} onClose={()=>setNotice('')}><Alert variant="filled" severity="error" onClose={()=>setNotice('')}>{notice}</Alert></Snackbar></MenuPageShell>;
}
