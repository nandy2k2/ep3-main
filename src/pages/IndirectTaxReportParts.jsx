import React,{memo,useMemo} from 'react';
import {Box,Button,Card,CardActionArea,Dialog,DialogContent,DialogTitle,IconButton,Stack,Typography} from '@mui/material';
import {Close,Edit,History,Visibility} from '@mui/icons-material';
import {DataGrid,GridToolbar} from '@mui/x-data-grid';
import {Bar,BarChart,CartesianGrid,Cell,Legend,Pie,PieChart,ResponsiveContainer,Tooltip,XAxis,YAxis} from 'recharts';
import {label,money} from './IndirectTaxControls';
const colors=['#1976d2','#a73573','#12806b','#e49a16','#7341a6','#d14643','#398b9c'];
const isNumber=key=>/^(taxable|igst|cgst|sgst|cess|tax|total|amount|funds|credit|quantity|count|reversal|reclaim|netcredit|eligiblecredit|booktax|statementtax|ledger|expected|difference|.*difference)$/.test(key);
const getRowId=row=>row._id;
export function groupRows(rows,field,measure){const map=new Map();for(const r of rows){const name=String(r[field]||'Not specified');const g=map.get(name)||{name,count:0,value:0,rows:[]};g.count++;g.value=Math.round((g.value+(measure==='count'?1:Number(r[measure]||0)))*100)/100;g.rows.push(r);map.set(name,g);}return [...map.values()].sort((a,b)=>b.value-a.value);}
export const ResultGrid=memo(function ResultGrid({rows,onOpen,onEdit,onHistory}){
 const columns=useMemo(()=>{const keys=[...new Set(rows.flatMap(r=>Object.keys(r)))].filter(k=>!k.startsWith('_')&&!['records','revision','kind'].includes(k)&&rows.some(r=>['string','number','boolean'].includes(typeof r[k])));
 return [{field:'actions',headerName:'Details',width:onEdit?150:80,sortable:false,renderCell:p=><Stack direction="row"><IconButton aria-label="Open details" onClick={()=>onOpen(p.row)}><Visibility/></IconButton>{onEdit&&p.row.source==='GST workspace'&&<IconButton aria-label="Edit record" onClick={()=>onEdit(p.row)}><Edit/></IconButton>}{onHistory&&p.row.source==='GST workspace'&&<IconButton aria-label="Audit history" onClick={()=>onHistory(p.row)}><History/></IconButton>}</Stack>},...keys.map(key=>({field:key,headerName:label(key),minWidth:isNumber(key)?145:180,flex:1,type:isNumber(key)?'number':'string',...(key==='documentlink'?{renderCell:p=>p.value&&/^https?:\/\//i.test(p.value)?<Button component="a" href={p.value} target="_blank" rel="noopener noreferrer">Document</Button>:null}:{})}))];},[rows,onOpen,onEdit,onHistory]);
 return <Box sx={{height:520,width:'100%',minWidth:0}}><DataGrid rows={rows} columns={columns} getRowId={getRowId} getRowHeight={()=>'auto'} slots={{toolbar:GridToolbar}} slotProps={{toolbar:{showQuickFilter:true}}} pageSizeOptions={[10,25,50,100]} initialState={{pagination:{paginationModel:{pageSize:25}}}} sx={{'& .MuiDataGrid-cell':{whiteSpace:'normal',py:1,overflowWrap:'anywhere'}}}/></Box>;
});
export const Summary=memo(function Summary({rows,onOpen}){
 const metrics=useMemo(()=>{
  const values=[{name:'Records',value:rows.length,rows,currency:false}],payments=rows.some(r=>r.purpose);
  for(const key of ['taxable','tax','eligiblecredit','netcredit','booktax','statementtax','expected','ledger','difference','amount','quantity'])if(!(payments&&key==='tax')&&rows.some(r=>typeof r[key]==='number'))values.push({name:label(key),value:rows.reduce((s,r)=>s+Math.round(Number(r[key]||0)*100),0)/100,rows,currency:key!=='quantity'});
  if(payments)for(const purpose of ['Deposit','Discharge']){const selected=rows.filter(r=>r.purpose===purpose);values.push({name:purpose==='Deposit'?'Cash-ledger deposits':'Liability discharged',value:selected.reduce((s,r)=>s+Math.round(Number(r.tax||0)*100),0)/100,rows:selected,currency:true});}
  if(rows.some(r=>r.booktax!==undefined||r.difference!==undefined)){const selected=rows.filter(r=>!/^Matched/.test(r.status||''));values.push({name:'Unmatched / mismatched',value:selected.length,rows:selected,currency:false});}
  if(rows.some(r=>r.returntype))for(const status of ['Filed','Draft','Not filed']){const selected=rows.filter(r=>r.status===status);values.push({name:status,value:selected.length,rows:selected,currency:false});}
  return values;
 },[rows]);
 return <Box sx={{display:'grid',gridTemplateColumns:{xs:'1fr',sm:'repeat(2,minmax(0,1fr))',lg:'repeat(4,minmax(0,1fr))'},gap:2,my:3}}>{metrics.map((m,i)=><Card key={m.name} sx={{borderRadius:2,boxShadow:2,borderTop:`4px solid ${colors[i%colors.length]}`}}><CardActionArea sx={{p:2,height:'100%'}} onClick={()=>onOpen({title:m.name,rows:m.rows})}><Typography color="text.secondary">{m.name}</Typography><Typography sx={{fontSize:22,fontWeight:700,mt:1,overflowWrap:'anywhere'}}>{m.currency?money(m.value):m.value.toLocaleString('en-IN')}</Typography></CardActionArea></Card>)}</Box>;
});
export const Charts=memo(function Charts({rows,field,measure,onOpen}){
 const data=useMemo(()=>{const all=groupRows(rows,field,measure);if(all.length<=12)return all;const rest=all.slice(11);return [...all.slice(0,11),{name:'Other ('+rest.length+' groups)',count:rest.reduce((s,r)=>s+r.count,0),value:Math.round(rest.reduce((s,r)=>s+r.value,0)*100)/100,rows:rest.flatMap(r=>r.rows)}];},[rows,field,measure]);
 const select=entry=>{const value=data.find(g=>g.name===entry.name);if(value)onOpen({title:value.name,rows:value.rows});};
 return <Box sx={{display:'grid',gridTemplateColumns:{xs:'minmax(0,1fr)',lg:'minmax(0,2fr) minmax(0,1fr)'},gap:2,my:2}}><Box sx={{minWidth:0}}><Typography variant="h6">{label(field)}: {label(measure)}</Typography><Box sx={{height:340}}><ResponsiveContainer><BarChart data={data} margin={{bottom:50,right:20}}><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="name" interval={0} angle={-15} textAnchor="end" height={75}/><YAxis/><Tooltip/><Bar dataKey="value" name={label(measure)} isAnimationActive={false} cursor="pointer" onClick={select}>{data.map((r,i)=><Cell key={r.name} fill={colors[i%colors.length]}/>)}</Bar></BarChart></ResponsiveContainer></Box></Box><Box sx={{minWidth:0}}><Typography variant="h6">Record distribution</Typography><Box sx={{height:340}}><ResponsiveContainer><PieChart><Pie data={data} dataKey="count" nameKey="name" cx="50%" cy="45%" outerRadius={85} isAnimationActive={false} onClick={select} cursor="pointer">{data.map((r,i)=><Cell key={r.name} fill={colors[i%colors.length]}/>)}</Pie><Tooltip/><Legend/></PieChart></ResponsiveContainer></Box></Box></Box>;
});
export function Modal({title,children,onClose,wide=true}){return <Dialog open fullWidth maxWidth={wide?'xl':'md'} onClose={onClose} transitionDuration={0} PaperProps={{sx:{bgcolor:'#fff',opacity:1}}}><DialogTitle sx={{display:'flex',alignItems:'center',justifyContent:'space-between',fontSize:20}}>{title}<IconButton aria-label="Close dialog" onClick={onClose}><Close/></IconButton></DialogTitle><DialogContent dividers>{children}</DialogContent></Dialog>;}
export function DetailCharts({rows,onOpen}){
 const fields=useMemo(()=>['institution','department','category','source','recordtype','status','gstin','period','direction','supply','hsn','rate','role','program','semester'].filter(key=>rows.some(row=>row[key]!==undefined)),[rows]);
 const [field,setField]=React.useState(fields[0]||'source');
 if(!fields.length)return null;
 return <><Stack direction="row" gap={1} flexWrap="wrap">{fields.map(key=><Button key={key} variant={key===field?'contained':'text'} onClick={()=>setField(key)}>{label(key)}</Button>)}</Stack><Charts rows={rows} field={fields.includes(field)?field:fields[0]} measure="count" onOpen={onOpen}/></>;
}
