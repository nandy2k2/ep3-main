/* localized dynamic presentation */
/* localized report labels */
/* localized dynamic props */
import Localized from '../localization/Localized';
import {UiText} from '../localization/Localized';
import React, {memo, useCallback, useState} from 'react';
import {Alert, Autocomplete, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, LinearProgress, Paper, Snackbar, Stack, TextField, Typography} from '@mui/material';
import {DataGrid, GridToolbar} from '@mui/x-data-grid';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import BlockIcon from '@mui/icons-material/Block';
import SearchIcon from '@mui/icons-material/Search';
import MenuPageShell from './MenuPageShell';
import ep1 from '../api/ep1';
import global1 from './global1';

const labels={academicyear:'Academic year',student:'Student',regno:'Regno',transactionid:'Receipt no',institution:'Institution',program:'Program',programcode:'Program code',semester:'Semester',feecategory:'Fee category',feeitem:'Fee item',paymode:'Payment mode',paiddate:'Paid date',paidamount:'Amount',cancelreason:'Cancel reason',cancelnote:'Cancel note',cancelledat:'Cancelled at',cancelledby:'Cancelled by'};
const date=value=>value?new Date(value).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'}):'';
const Results=memo(function Results({rows,report,onSelect}) {
  const fields=report?Object.keys(labels):['transactionid','student','regno','academicyear','program','programcode','semester','paiddate','totalpaid','cancelled'];
  const columns=fields.map(field=>({field,headerName:labels[field] || ({totalpaid:'Amount',cancelled:'Cancelled'})[field],width:field==='cancelnote'?280:170,...(field==='transactionid'&&!report?{valueGetter:p=>p.row.receiptno||p.row.transactionid}:{}),valueFormatter:p=>['paiddate','cancelledat'].includes(field)?date(p.value):field==='cancelled'?(p.value?'Yes':'No'):p.value}));
  if(!report) columns.unshift({field:'action',headerName:'Action',width:120,sortable:false,renderCell:p=><Button size="small" startIcon={<BlockIcon/>} disabled={p.row.cancelled} onClick={()=>onSelect(p.row)}><UiText text="Cancel"/></Button>});
  return <Box sx={{height:520,width:'100%'}}><Localized  fields={["columns"]} element={<DataGrid rows={rows} columns={columns} getRowId={r=>r._id} disableSelectionOnClick components={{Toolbar:GridToolbar}} sx={{'& .MuiDataGrid-cell':{whiteSpace:'normal',lineHeight:'normal'}}} rowHeight={70}/>}/></Box>;
});
const CancellationDialog=memo(function CancellationDialog({receipt,busy,onClose,onConfirm}) {
  const [reason,setReason]=useState(''),[note,setNote]=useState('');
  return <Dialog open fullWidth maxWidth="md" onClose={busy?undefined:onClose}><DialogTitle component="div" sx={{fontSize:'20px !important',lineHeight:1.4}}><UiText text="Cancel receipt "/>{receipt.receiptno||receipt.transactionid}</DialogTitle><DialogContent>
    <Alert severity="warning"><UiText text="This reverses the entire receipt in the student ledger. It does not refund cash or initiate a bank refund."/></Alert>
    <Typography sx={{my:2}}>{receipt.student} · {receipt.regno} · ₹{Number(receipt.totalpaid || 0).toLocaleString('en-IN')}</Typography>
    {(receipt.items || []).map((item,i)=><Typography key={i}>{item.feecategory} / {item.feeitem}: ₹{item.paidamount}</Typography>)}
    <TextField autoFocus required fullWidth label={<UiText text="Cancel reason"/>}  value={reason} onChange={e=>setReason(e.target.value)} sx={{mt:2}}/>
    <TextField fullWidth multiline minRows={3} label={<UiText text="Cancel note"/>}  value={note} onChange={e=>setNote(e.target.value)} sx={{mt:2}}/>
  </DialogContent><DialogActions><Button disabled={busy} onClick={onClose}><UiText text="Keep receipt"/></Button><Button color="error" variant="contained" disabled={busy || !reason.trim()} onClick={()=>onConfirm(reason,note)}><UiText text="Confirm cancellation"/></Button></DialogActions></Dialog>;
});
const FilterEditor=memo(function FilterEditor({busy,onLoad}) {
  const [filters,setFilters]=useState([]),[from,setFrom]=useState(''),[to,setTo]=useState('');
  return <Stack spacing={2}>
    <Stack direction="row" useFlexGap spacing={2} flexWrap="wrap"><TextField type="datetime-local" label={<UiText text="Paid from"/>}  InputLabelProps={{shrink:true}} value={from} onChange={e=>setFrom(e.target.value)}/><TextField type="datetime-local" label={<UiText text="Paid to"/>}  InputLabelProps={{shrink:true}} value={to} onChange={e=>setTo(e.target.value)}/><Button startIcon={<AddIcon/>} onClick={()=>setFilters(prev=>[...prev,{field:'regno',value:''}])}><UiText text="Add filter"/></Button><Button variant="contained" startIcon={<SearchIcon/>} disabled={busy} onClick={()=>onLoad({filters,from:from?new Date(from).toISOString():'',to:to?new Date(to).toISOString():''})}><UiText text="Load"/></Button></Stack>
    {filters.map((filter,index)=><Stack key={index} direction="row" spacing={1}><Autocomplete sx={{width:220}} options={Object.keys(labels).filter(f=>!['paiddate','paidamount','cancelreason','cancelnote','cancelledat','cancelledby'].includes(f))} getOptionLabel={f=>labels[f] || ''} value={filter.field} onChange={(_,field)=>setFilters(prev=>prev.map((f,i)=>i===index?{...f,field}:f))} renderInput={params=><TextField {...params} label={<UiText text="Field"/>} />}/><TextField label={<UiText text="Contains"/>}  value={filter.value} onChange={e=>setFilters(prev=>prev.map((f,i)=>i===index?{...f,value:e.target.value}:f))}/><Localized  fields={["aria-label"]} element={<IconButton aria-label="Remove filter" onClick={()=>setFilters(prev=>prev.filter((_,i)=>i!==index))}><DeleteIcon/></IconButton>}/></Stack>)}
  </Stack>;
});
const request=(path,body)=>ep1.post('/api/v2/counter-fee-cancellations/'+path,body,{headers:{Authorization:`Bearer ${global1.token}`}});
export default function CounterFeeCancellationPage({report=false}) {
  const [rows,setRows]=useState([]),[busy,setBusy]=useState(false),[selected,setSelected]=useState(null),[toast,setToast]=useState(null);
  const load=useCallback(async(body)=>{
    setBusy(true);
    try {const response=await request(report?'report':'list',body);setRows(response.data.data || []);}
    catch(error){setToast({severity:'error',message:error.response?.data?.message || error.message});}
    finally{setBusy(false);}
  },[report]);
  const cancel=async(reason,note)=>{
    setBusy(true);
    try {const response=await request('cancel',{id:selected._id,cancelreason:reason,cancelnote:note});setRows(prev=>prev.map(row=>row._id===selected._id?{...row,cancelled:true}:row));setSelected(null);setToast({severity:'success',message:response.data.message});}
    catch(error){setToast({severity:'error',message:error.response?.data?.message || error.message});}
    finally{setBusy(false);}
  };
  return <Localized  fields={["title"]} element={<MenuPageShell title={report?'Cancel receipt report':'Receipt cancellation'}><Stack spacing={2} sx={{p:2,minWidth:0}}>
    <FilterEditor busy={busy} onLoad={load}/>
    {busy&&<LinearProgress/>}
    <Stack direction="row" spacing={3}><Paper variant="outlined" sx={{p:2}}><Typography color="text.secondary"><UiText text={report?'Cancelled items':'Receipts'}/></Typography><Typography variant="h5">{rows.length}</Typography></Paper><Paper variant="outlined" sx={{p:2}}><Typography color="text.secondary"><UiText text={report?'Reversed amount':'Receipt amount'}/></Typography><Typography variant="h5">₹{rows.reduce((sum,row)=>sum+Number(report?row.paidamount:row.totalpaid || 0),0).toLocaleString('en-IN')}</Typography></Paper></Stack>
    <Results rows={rows} report={report} onSelect={setSelected}/>
  </Stack>{selected&&<CancellationDialog key={selected._id} receipt={selected} busy={busy} onClose={()=>setSelected(null)} onConfirm={cancel}/>}
  <Snackbar open={!!toast} autoHideDuration={6000} anchorOrigin={{vertical:'top',horizontal:'center'}} onClose={()=>setToast(null)}>{toast?<Alert variant="filled" severity={toast.severity} onClose={()=>setToast(null)}><UiText text={toast.message}/></Alert>:undefined}</Snackbar></MenuPageShell>}/>;
}
