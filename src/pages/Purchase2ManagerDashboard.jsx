import React,{memo,useCallback,useEffect,useMemo,useState} from 'react';
import {Alert,Autocomplete,Box,Button,ButtonBase,Chip,Dialog,DialogContent,DialogTitle,IconButton,LinearProgress,Snackbar,Stack,TextField,Typography} from '@mui/material';
import {Close,Event,Refresh,Assignment,ReceiptLong,WarningAmber} from '@mui/icons-material';
import {DataGrid,GridToolbar} from '@mui/x-data-grid';
import {Bar,BarChart,CartesianGrid,Cell,ResponsiveContainer,Tooltip,XAxis,YAxis} from 'recharts';
import ep1 from '../api/ep1';
import global1 from './global1';
import MenuPageShell from './MenuPageShell';
import Purchase2BulkPrPrintButton from './Purchase2BulkPrPrintButton';
import {formatTime12Hour} from '../utils/formatTime12Hour';

const root='/api/v2/purchase2/manager-dashboard';
const auth=()=>({headers:{Authorization:`Bearer ${global1.token}`}});
const money=value=>Number(value||0).toLocaleString('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2});
const all={email:'',name:'All executives'},unassigned={email:'__unassigned',name:'Unassigned'},add={email:'__add',name:'Add executive'};
const palette=['#247d72','#cf586b','#3d77b5','#b0781a','#8b5fa4','#36944f'];
const metrics=[{key:'pendingPr',label:'Pending PRs',color:'#247d72',Icon:Assignment},{key:'pendingPo',label:'Pending POs',color:'#3d77b5',Icon:ReceiptLong},{key:'near',label:'PRs near deadline',color:'#b0781a',Icon:Event},{key:'overdue',label:'PRs overdue',color:'#cf586b',Icon:WarningAmber}];
const Shell=memo(function Shell({children}){return <MenuPageShell title="Purchase 2 Manager Dashboard"><Stack spacing={3} sx={{p:{xs:1.5,md:2}}}>{children}</Stack></MenuPageShell>;});
const Results=memo(DataGrid),rowId=row=>row._id,rowHeight=()=> 'auto',slots={toolbar:GridToolbar};
const gridStyle={'& .MuiDataGrid-cell':{whiteSpace:'normal',overflowWrap:'anywhere',py:1}};

const ExecutiveFilter=memo(function ExecutiveFilter({options,onLoad,busy}){
  const [selected,setSelected]=useState(all),[master,setMaster]=useState(false);
  return <><Stack direction={{xs:'column',sm:'row'}} spacing={1} alignItems={{sm:'center'}}><Autocomplete sx={{width:{xs:'100%',sm:380}}} options={[add,all,unassigned,...options]} value={selected} getOptionLabel={row=>row.email&&!row.email.startsWith('__')?`${row.name} (${row.email})`:row.name} isOptionEqualToValue={(a,b)=>a.email===b.email} onChange={(_,row)=>row?.email==='__add'?setMaster(true):setSelected(row||all)} renderInput={params=><TextField {...params} size="small" label="Executive"/>}/><Button variant="contained" startIcon={<Refresh/>} disabled={busy} onClick={()=>onLoad(selected.email)}>Load</Button></Stack>
    <Dialog open={master} onClose={()=>{setMaster(false);onLoad(selected.email);}} fullWidth maxWidth="lg"><DialogTitle sx={{fontSize:'20px !important'}}>Non student users<IconButton title="Close master" sx={{float:'right'}} onClick={()=>{setMaster(false);onLoad(selected.email);}}><Close/></IconButton></DialogTitle><DialogContent>{master&&<Box component="iframe" title="Add executive" src="/non-student-user-2?embedded=1" sx={{width:'100%',height:'70vh',border:0}}/>}</DialogContent></Dialog>
  </>;
});
export const ManagerExecutiveChart=memo(function ManagerExecutiveChart({metric,rows,onSelect}){
  const data=useMemo(()=>rows.filter(row=>row[metric.key]>0).map(row=>({...row,count:row[metric.key]})).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name)),[rows,metric.key]);
  const choose=row=>{const email=row?.payload?.email??row?.email;if(email!==undefined)onSelect(metric.key,email);};
  return <Box component="section" sx={{borderTop:'1px solid',borderColor:'divider',pt:2,minWidth:0}}><Typography variant="h6" sx={{fontSize:'18px !important'}}>{metric.label} by executive</Typography>
    {data.length?<><Box sx={{height:280,mt:1,overflow:'hidden'}}><ResponsiveContainer width="100%" height="100%"><BarChart data={data.slice(0,12)} layout="vertical" margin={{left:0,right:24,top:10,bottom:0}}><CartesianGrid horizontal={false} strokeDasharray="3 3"/><XAxis type="number" allowDecimals={false}/><YAxis type="category" dataKey="name" width={130} tick={{fontSize:11}}/><Tooltip/><Bar dataKey="count" name={metric.label} maxBarSize={28} onClick={choose} cursor="pointer">{data.slice(0,12).map((row,index)=><Cell key={row.email} fill={palette[index%palette.length]}/>)}</Bar></BarChart></ResponsiveContainer></Box>
      <Stack sx={{maxHeight:190,overflowY:'auto'}}>{data.map((row,index)=><ButtonBase key={row.email} aria-label={`${metric.label}: ${row.name}, ${row.count}`} onClick={()=>onSelect(metric.key,row.email)} sx={{width:'100%',display:'flex',justifyContent:'space-between',p:1,gap:1,textAlign:'left',borderRadius:1,'&:hover':{bgcolor:'action.hover'}}}><Stack direction="row" spacing={1} alignItems="center"><Box sx={{width:9,height:9,flexShrink:0,bgcolor:palette[index%palette.length],borderRadius:0.5}}/><Box><Typography variant="body2" sx={{overflowWrap:'anywhere'}}>{row.name}</Typography>{row.email!=='__unassigned'&&<Typography variant="caption" color="text.secondary" sx={{overflowWrap:'anywhere'}}>{row.email}</Typography>}</Box></Stack><Typography fontWeight={700}>{row.count}</Typography></ButtonBase>)}</Stack>
    </>:<Typography color="text.secondary" sx={{py:4}}>No pending records.</Typography>}
  </Box>;
});
export const ManagerDetailGrid=memo(function ManagerDetailGrid({rows,metric}){
  const [search,setSearch]=useState(''),[applied,setApplied]=useState(''),[selected,setSelected]=useState([]);
  const po=metric==='pendingPo';
  const visible=useMemo(()=>rows.filter(row=>[row.prnumber,row.poid,row.vendor,row.executivename,row.executiveemail,row.departmentname,row.storename].join(' ').toLowerCase().includes(applied.toLowerCase())),[rows,applied]);
  const columns=useMemo(()=>[
    ...(!po?[{field:'preview',headerName:'Print preview',width:140,sortable:false,renderCell:({row})=><Purchase2BulkPrPrintButton rows={[row]} label="Preview" showCount={false} size="small" ariaLabel={`Preview PR ${row.prnumber}`}/>}]:[]),
    ...(po?[{field:'poid',headerName:'PO number',width:230}]:[]),{field:'prnumber',headerName:'PR number',width:230},{field:'executivename',headerName:'Executive',width:180},{field:'executiveemail',headerName:'Executive email',width:230,valueFormatter:params=>params.value==='__unassigned'?'-':params.value},
    ...['status',...(po?['approvalStatus','vendor']:['departmentname','priority','assignmentstatus'])].map(field=>({field,headerName:({approvalStatus:'Approval status',departmentname:'Department',priority:'Priority',assignmentstatus:'Assignment status',vendor:'Vendor',status:'Status'}[field]),minWidth:160})),
    {field:'storename',headerName:'Store',width:180},{field:'amount',headerName:'Amount',type:'number',width:170,valueFormatter:params=>money(params.value)},
    ...(po?[{field:'createdAt',headerName:'Created (IST)',width:200,valueFormatter:params=>formatTime12Hour(params.value)}]:[{field:'deadline',headerName:'Deadline (IST)',width:200,valueFormatter:params=>formatTime12Hour(params.value)},{field:'remainingquantity',headerName:'Remaining quantity',type:'number',width:170},{field:'orderedquantity',headerName:'Allocated quantity',type:'number',width:170},{field:'requestedby',headerName:'Requested by',width:180}])
  ],[po]);
  return <Stack spacing={1.5}><Stack component="form" direction={{xs:'column',sm:'row'}} spacing={1} onSubmit={event=>{event.preventDefault();setApplied(search);}}><TextField size="small" label="Search details" value={search} onChange={event=>setSearch(event.target.value)}/><Button type="submit">Search</Button><Chip sx={{alignSelf:'flex-start'}} label={`${visible.length} records`}/>{!po&&<Purchase2BulkPrPrintButton label="Bulk preview" rows={visible.filter(row=>selected.includes(row._id))}/>}</Stack><Box sx={{height:490}}><Results rows={visible} columns={columns} getRowId={rowId} slots={slots} getRowHeight={rowHeight} sx={gridStyle} checkboxSelection disableRowSelectionOnClick rowSelectionModel={selected} onRowSelectionModelChange={setSelected}/></Box></Stack>;
});
export default function Purchase2ManagerDashboard(){
  const [report,setReport]=useState(null),[executive,setExecutive]=useState(''),[revision,setRevision]=useState(0),[busy,setBusy]=useState(false),[error,setError]=useState(''),[detail,setDetail]=useState(null);
  useEffect(()=>{const controller=new AbortController();setBusy(true);ep1.get(root,{...auth(),params:{executive},signal:controller.signal}).then(({data})=>{if(!controller.signal.aborted)setReport(data);}).catch(error=>{if(!controller.signal.aborted)setError(error.response?.data?.message||error.message);}).finally(()=>{if(!controller.signal.aborted)setBusy(false);});return()=>controller.abort();},[executive,revision]);
  const load=useCallback(email=>{setExecutive(email);setRevision(value=>value+1);setDetail(null);},[]);
  const select=useCallback((metric,email)=>setDetail({metric,email}),[]);
  const rows=useMemo(()=>{const all=report?.rows?.[detail?.metric]||[];return detail?.email?all.filter(row=>row.executiveemail===detail.email):all;},[detail,report]);
  const selectedLabel=report?.selected==='__unassigned'?'Unassigned':report?.executives?.find(row=>row.email===report.selected)?.name||'All executives';
  const detailLabel=detail?.email==='__unassigned'?'Unassigned':report?.executives?.find(row=>row.email===detail?.email)?.name||selectedLabel;
  return <Shell><Stack direction={{xs:'column',sm:'row'}} justifyContent="space-between" spacing={1}><Typography variant="h5">Purchase 2 Manager Dashboard</Typography><Typography variant="body2" color="text.secondary">{report?.generatedAt?`Updated ${formatTime12Hour(report.generatedAt)} IST`:''}</Typography></Stack><ExecutiveFilter options={report?.executives||[]} onLoad={load} busy={busy}/>{busy&&<LinearProgress/>}<Typography variant="body2" color="text.secondary">{selectedLabel}</Typography>
    <Box sx={{display:'grid',gridTemplateColumns:{xs:'1fr',sm:'repeat(2,minmax(0,1fr))',lg:'repeat(4,minmax(0,1fr))'},gap:2}}>{metrics.map(({key,label,color,Icon})=><ButtonBase key={key} aria-label={`${label}: ${report?.summary?.[key]||0}`} onClick={()=>select(key)} sx={{minHeight:128,width:'100%',p:2,bgcolor:'#fff',border:'1px solid',borderColor:'divider',borderLeft:`5px solid ${color}`,borderRadius:2,boxShadow:'0 3px 12px rgba(30,50,70,0.08)',display:'flex',justifyContent:'space-between',gap:1,textAlign:'left','&:hover':{bgcolor:'#f7fafc'}}}><Box><Typography sx={{fontSize:'30px !important',fontWeight:700,color}}>{report?.summary?.[key]||0}</Typography><Typography fontWeight={600}>{label}</Typography><Typography variant="caption" color="text.secondary">{key==='pendingPr'?money(report?.summary?.pendingPrAmount):key==='pendingPo'?`${money(report?.summary?.pendingPoAmount)} · Draft / awaiting approval`:key==='near'&&report?.nearDeadlineEnd?`Through ${formatTime12Hour(report.nearDeadlineEnd)} IST`:key==='overdue'?'Past assignment deadline':''}</Typography></Box><Icon sx={{fontSize:30,color,flexShrink:0}}/></ButtonBase>)}</Box>
    <Box sx={{display:'grid',gridTemplateColumns:{xs:'minmax(0,1fr)',md:'repeat(2,minmax(0,1fr))'},gap:3}}>{metrics.map(metric=><ManagerExecutiveChart key={metric.key} metric={metric} rows={report?.breakdown||[]} onSelect={select}/>)}</Box>
    <Dialog open={!!detail} onClose={()=>setDetail(null)} fullWidth maxWidth="xl"><DialogTitle sx={{fontSize:'20px !important',overflowWrap:'anywhere'}}>{metrics.find(metric=>metric.key===detail?.metric)?.label} · {detailLabel}<IconButton title="Close details" sx={{float:'right'}} onClick={()=>setDetail(null)}><Close/></IconButton></DialogTitle><DialogContent>{detail&&<ManagerDetailGrid key={`${detail.metric}:${detail.email||''}`} metric={detail.metric} rows={rows}/>}</DialogContent></Dialog>
    <Snackbar open={!!error} autoHideDuration={7000} onClose={()=>setError('')} anchorOrigin={{vertical:'top',horizontal:'center'}}><Alert variant="filled" severity="error" onClose={()=>setError('')}>{error}</Alert></Snackbar>
  </Shell>;
}
