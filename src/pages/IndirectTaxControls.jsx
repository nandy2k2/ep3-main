import React,{memo,useMemo,useState} from 'react';
import {Alert,Autocomplete,Box,Button,Checkbox,IconButton,Stack,TextField,Typography} from '@mui/material';
import {Add,Close,Download,Save,UploadFile} from '@mui/icons-material';
import * as XLSX from 'xlsx';
import ep1 from '../api/ep1';
import global1 from './global1';
export const api=async(base,path,data,signal)=>(await ep1({url:'/api/v2/indirect-tax/'+base+path,method:data===undefined?'get':'post',data,signal,headers:{Authorization:'Bearer '+global1.token}})).data;
export const money=value=>Number(value||0).toLocaleString('en-IN',{style:'currency',currency:'INR'});
export const label=key=>({gstin:'GSTIN',partygstin:'Party GSTIN',hsn:'HSN / SAC',itc:'ITC review',igst:'IGST',cgst:'CGST',sgst:'SGST / UTGST',cess:'Cess',docno:'Document number',docdate:'Document date',lineid:'Line number',taxable:'Taxable / supply value',booktax:'Book tax',statementtax:'Statement tax',netcredit:'Net eligible credit',eligiblecredit:'Eligible credit',recordtype:'Record type',academicyear:'Academic year',programcode:'Program code',feeid:'Fee ID',source:'Source',expected:'Expected liability movement',ledger:'GL liability movement',difference:'Difference',reversal:'Reversed credit',reclaim:'Reclaimed credit'}[key]||key.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/difference$/,' difference').replace(/^./,v=>v.toUpperCase()));
export const Choice=memo(function Choice({label:caption,options=[],value,onChange,multiple=false,freeSolo=false,format=String}){return <Autocomplete size="small" multiple={multiple} disableCloseOnSelect={multiple} freeSolo={freeSolo} options={options} getOptionLabel={format} value={value||(multiple?[]:null)} onChange={(_,v)=>onChange(v)} renderOption={(props,option,{selected})=><li {...props}>{multiple&&<Checkbox checked={selected}/>} {format(option)}</li>} renderInput={params=><TextField {...params} label={caption}/>} sx={{minWidth:180,flex:1}}/>;});
export const Filters=memo(function Filters({options,busy,onLoad,columns}){
 const [filters,setFilters]=useState([]),[from,setFrom]=useState(''),[to,setTo]=useState('');
 const fields=useMemo(()=>[...new Set([...Object.keys(options),...columns])].filter(k=>!k.startsWith('_')&&!['records','revision','documentlink'].includes(k)).sort(),[options,columns]);
 return <Stack spacing={2} sx={{my:3}}><Stack direction="row" gap={2} flexWrap="wrap"><TextField size="small" type="date" label="From date" value={from} InputLabelProps={{shrink:true}} onChange={e=>setFrom(e.target.value)}/><TextField size="small" type="date" label="To date" value={to} InputLabelProps={{shrink:true}} onChange={e=>setTo(e.target.value)}/><Button startIcon={<Add/>} onClick={()=>setFilters(old=>[...old,{field:'',values:[]}])}>Add filter</Button><Button variant="contained" disabled={busy} onClick={()=>onLoad({filters:filters.filter(f=>f.field),from,to})}>Load</Button><Button disabled={busy} onClick={()=>{setFilters([]);setFrom('');setTo('');onLoad({});}}>Reset</Button></Stack>{filters.map((f,i)=><Stack key={i} direction={{xs:'column',sm:'row'}} spacing={1}><Choice label="Field" options={fields} value={f.field} onChange={field=>setFilters(old=>old.map((r,index)=>index===i?{field,values:[]}:r))}/><Choice label="Values" freeSolo multiple options={options[f.field]||[]} value={f.values} onChange={values=>setFilters(old=>old.map((r,index)=>index===i?{...r,values}:r))}/><IconButton aria-label="Remove filter" onClick={()=>setFilters(old=>old.filter((_,index)=>index!==i))}><Close/></IconButton></Stack>)}</Stack>;
});
export function initialDraft(fields,row){return Object.fromEntries(fields.map(f=>[f.key,row?.[f.key]??(f.key==='lineid'?'1':f.type==='number'?0:f.type==='select'?f.options[0]:'')]));}
export const RecordEditor=memo(function RecordEditor({fields,row,onSave,busy,registrations}){
 const [draft,setDraft]=useState(()=>initialDraft(fields,row));
 const update=(key,value)=>setDraft(old=>({...old,[key]:value}));
 return <Box component="form" onSubmit={e=>{e.preventDefault();onSave(draft,row);}}>
  <Box sx={{display:'grid',gridTemplateColumns:{xs:'1fr',md:'repeat(2,minmax(0,1fr))'},gap:2,py:2}}>{fields.map(f=>{
   const choose=f.type==='select'||(f.key==='gstin'&&registrations?.length&&!fields.some(field=>field.key==='legalname'));
   if(choose)return <Choice key={f.key} label={f.label+(f.required?' *':'')} options={f.options||registrations.filter(r=>r.active==='Yes').map(r=>r.gstin)} value={draft[f.key]} onChange={v=>update(f.key,v||'')}/>;
   return <TextField key={f.key} size="small" label={f.label} required={f.required} type={f.type==='number'?'number':['date','month'].includes(f.type)?f.type:'text'} value={draft[f.key]} onChange={e=>update(f.key,e.target.value)} InputLabelProps={{shrink:true}} inputProps={f.type==='number'?{min:f.signed?undefined:0,step:'0.01'}:{maxLength:4000}} multiline={f.key==='description'||f.key==='reason'} minRows={f.key==='description'||f.key==='reason'?2:undefined}/>;
  })}</Box>
  {fields.some(f=>f.key==='taxmode')&&<Alert severity="info" sx={{mb:2}}>Book taxes are calculated from net taxable value, GST rate and tax split. Credit-note amounts are entered as positive values and reported with a negative sign.</Alert>}
  <Stack direction="row" justifyContent="space-between" sx={{position:'sticky',bottom:0,bgcolor:'#fff',py:1,zIndex:1}}><Button onClick={()=>setDraft(initialDraft(fields,row))}>Reset</Button><Button variant="contained" startIcon={<Save/>} type="submit" disabled={busy}>Save</Button></Stack>
 </Box>;
});
export function templateWorkbook(fields){const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([fields.map(f=>f.key)]),'Data');XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(fields.map(f=>({column:f.key,label:f.label,required:f.required?'Yes':'No',format:f.options?.join(' / ')||(f.signed?'Signed number':f.type),example:f.options?.[0]??(f.key==='gstin'||f.key==='partygstin'?'29ABCDE1234F1Z5':f.key==='docno'?'INV-001':f.key==='lineid'?'1':f.key==='statecode'?'29':f.key==='taxable'?1000:f.key==='rate'?18:f.type==='number'?0:f.type==='date'?'2026-12-01':f.type==='month'?'2026-12':'')}))),'Field guide');return wb;}
export function parseWorkbook(buffer,fields){
 const wb=XLSX.read(buffer,{type:'array',cellDates:false});if(!wb.Sheets.Data)throw Error('Use the Data sheet in the downloadable template');
 const rows=XLSX.utils.sheet_to_json(wb.Sheets.Data,{defval:'',raw:true});if(!rows.length)throw Error('No rows found');
 const headers=XLSX.utils.sheet_to_json(wb.Sheets.Data,{header:1})[0]||[];for(const f of fields.filter(f=>f.required))if(!headers.includes(f.key))throw Error('Missing required column: '+f.key);
 return rows.map(row=>Object.fromEntries(fields.map(f=>{
  let value=row[f.key];
  if(['date','month'].includes(f.type)&&typeof value==='number'){
   const date=XLSX.SSF.parse_date_code(value,{date1904:Boolean(wb.Workbook?.WBProps?.date1904)});
   if(!date)throw Error('Invalid Excel date in '+f.key);
   value=[String(date.y).padStart(4,'0'),String(date.m).padStart(2,'0'),String(date.d).padStart(2,'0')].join('-').slice(0,f.type==='month'?7:10);
  }
  return [f.key,value??''];
 })));
}
export const Importer=memo(function Importer({base,fields,onComplete}){
 const [progress,setProgress]=useState(null),[error,setError]=useState(''),[result,setResult]=useState(null);
 const upload=async event=>{const file=event.target.files?.[0];event.target.value='';if(!file)return;setError('');setResult(null);try{const rows=parseWorkbook(await file.arrayBuffer(),fields);if(rows.length>10000)throw Error('Import at most 10,000 rows per file');let saved=0,skipped=0,errors=[];for(let start=0;start<rows.length;start+=100){setProgress(Math.round(start/rows.length*100));try{const r=await api(base,'/import',{rows:rows.slice(start,start+100)});saved+=r.saved;skipped+=r.skipped;errors.push(...r.errors.map(e=>({...e,row:e.row+start+1})));}catch(err){errors.push({row:start+2,message:err.response?.data?.message||err.message});break;}}setResult({saved,skipped,errors});onComplete();}catch(err){setError(err.message);}finally{setProgress(null);}};
 return <Stack spacing={1}><Stack direction="row" spacing={1} flexWrap="wrap"><Button startIcon={<Download/>} onClick={()=>XLSX.writeFile(templateWorkbook(fields),'gst-'+base.split('/').pop()+'-template.xlsx')}>Download Excel template</Button><Button component="label" startIcon={<UploadFile/>} disabled={progress!==null}>Import Excel<input hidden type="file" accept=".xlsx,.xls" onChange={upload}/></Button>{progress!==null&&<Typography>{progress}% processed</Typography>}</Stack>{error&&<Alert severity="error">{error}</Alert>}{result&&<Alert severity={result.errors.length?'warning':'success'}>{result.saved} saved; {result.skipped} existing records skipped; {result.errors.length} failed.{result.errors.length>0&&<Button onClick={()=>{const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(result.errors),'Errors');XLSX.writeFile(wb,'gst-import-errors.xlsx');}}>Download errors</Button>}</Alert>}</Stack>;
});
