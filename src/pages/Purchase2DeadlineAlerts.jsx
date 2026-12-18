import React,{useEffect,useState} from 'react';
import {Alert,Box,Button,Paper,Stack,Typography} from '@mui/material';
import {DataGrid,GridToolbar} from '@mui/x-data-grid';
import ep1 from '../api/ep1';
import global1 from './global1';
import MenuPageShell from './MenuPageShell';
import Purchase2BulkPrPrintButton from './Purchase2BulkPrPrintButton';
export function Purchase2ExecutiveDashboard(){
 return <MenuPageShell title="Purchase Executive Dashboard"><Box sx={{p:{xs:1,md:3}}}><Purchase2DeadlineAlerts mineOnly/></Box></MenuPageShell>;
}
export default function Purchase2DeadlineAlerts({mineOnly=false}){
 const [rows,setRows]=useState([]),[error,setError]=useState(''),[selected,setSelected]=useState([]);
 const load=React.useCallback(async()=>{try{const r=await ep1.get('/api/v2/purchase2/operations/deadlines',{params:{scope:mineOnly?'mine':undefined},headers:{Authorization:`Bearer ${global1.token}`}});const next=r.data.data||[];setRows(next);setSelected(previous=>previous.filter(id=>next.some(row=>row._id===id)));setError('');}catch(e){setError(e.response?.data?.message||e.message);}},[mineOnly]);
 useEffect(()=>{load();const timer=setInterval(load,60000);return()=>clearInterval(timer);},[load]);
 return <Paper sx={{p:2,mb:2,border:'1px solid',borderColor:rows.some(r=>r.urgency==='Overdue')?'error.light':'warning.light',borderRadius:2}}><Stack direction={{xs:'column',sm:'row'}} justifyContent="space-between"><Typography variant="h6">PR assignment deadlines</Typography><Stack direction="row" spacing={1}><Purchase2BulkPrPrintButton rows={rows.filter(row=>selected.includes(row._id))} label="Bulk preview"/><Button onClick={load}>Refresh</Button></Stack></Stack>{error?<Alert severity="error">{error}</Alert>:<Alert severity={rows.some(r=>r.urgency==='Overdue')?'error':rows.length?'warning':'success'}>{rows.length?`${rows.length} PR assignments are overdue or due within the next 2 days. Expedite procurement.`:'No PR assignment deadlines due within the next 2 days.'}</Alert>}{rows.length>0&&<Box sx={{height:320,mt:2}}><DataGrid rows={rows} getRowId={r=>r._id} checkboxSelection disableRowSelectionOnClick rowSelectionModel={selected} onRowSelectionModelChange={setSelected} slots={{toolbar:GridToolbar}} columns={[{field:'preview',headerName:'Print preview',width:140,sortable:false,renderCell:({row})=><Purchase2BulkPrPrintButton rows={[row]} label="Preview" showCount={false} size="small" ariaLabel={`Preview deadline PR ${row.prnumber}`}/>},...['prnumber','departmentname','priority','assignedto','assignedtoemail','deadline','urgency'].map(field=>({field,headerName:field==='deadline'?'Deadline date':field,minWidth:150,flex:1,valueGetter:p=>field==='deadline'?new Date(p.row.deadline).toLocaleDateString():p.row[field]}))]}/></Box>}</Paper>;
}
