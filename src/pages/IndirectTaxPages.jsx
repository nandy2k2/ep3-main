import React,{useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {useParams} from 'react-router-dom';
import {Alert,Box,Button,LinearProgress,Snackbar,Stack,Typography} from '@mui/material';
import {Add,HelpOutline,Print} from '@mui/icons-material';
import MenuPageShell from './MenuPageShell';
import {api,Choice,Filters,Importer,label,RecordEditor} from './IndirectTaxControls';
import {Charts,DetailCharts,Modal,ResultGrid,Summary} from './IndirectTaxReportParts';
import PrintOptions from './IndirectTaxPrint';
const empty={};
const defaults=['gstin','period','financialyear','institution','department','status','source','recordtype','academicyear','program','programcode','semester','category','direction','itc','hsn','rate','supply'];
function Workspace({area,view}){
 const base=area+'/'+view,[meta,setMeta]=useState(null),[rows,setRows]=useState([]),[supporting,setSupporting]=useState([]),[options,setOptions]=useState(empty),[busy,setBusy]=useState(false),[error,setError]=useState(''),[toast,setToast]=useState(''),[editor,setEditor]=useState(null),[detail,setDetail]=useState(null),[help,setHelp]=useState(false),[group,setGroup]=useState(''),[measure,setMeasure]=useState('count');
 const query=useRef({}),sequence=useMemo(()=>({value:0}),[]),[printing,setPrinting]=useState(null);
 useEffect(()=>{const abort=new AbortController();api(base,'/meta',undefined,abort.signal).then(setMeta).catch(err=>{if(err.code!=='ERR_CANCELED')setError(err.response?.data?.message||err.message);});return()=>{abort.abort();sequence.value++;};},[base,sequence]);
 const load=useCallback(async filters=>{query.current=filters;const number=++sequence.value;setBusy(true);setError('');try{const data=await api(base,'/search',filters);if(number!==sequence.value)return;setRows(data.rows);setSupporting(data.supporting||[]);setOptions(data.options||empty);}catch(err){if(number===sequence.value)setError(err.response?.data?.message||err.message);}finally{if(number===sequence.value)setBusy(false);}},[base,sequence]);
 const reload=useCallback(()=>load(query.current),[load]);
 const save=useCallback(async(data,row)=>{setBusy(true);try{await api(base,'/save',{data,id:row?._id,revision:row?.revision});setEditor(null);setToast('Record saved');await reload();}catch(err){setError(err.response?.data?.message||err.message);}finally{setBusy(false);}},[base,reload]);
 const open=useCallback(row=>setDetail({title:row.docno||row.name||'Record details',rows:row.records?.length?row.records:[row]}),[]);
 const history=useCallback(async row=>{try{const data=await api(base,'/history/'+row._id);setDetail({title:'Audit history',rows:data.history.map((h,i)=>({_id:String(i),actor:h.actor,action:h.action,date:new Date(h.date).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'}),before:JSON.stringify(h.before||{}),after:JSON.stringify(h.after||{})}))});}catch(err){setError(err.response?.data?.message||err.message);}},[base]);
 const fields=useMemo(()=>[...new Set([...defaults,...Object.keys(options)])],[options]);
 const groupFields=useMemo(()=>Object.keys(options).filter(k=>['institution','department','category','period','gstin','status','direction','supply','source','recordtype','itc','hsn','rate','program','programcode','semester','role','taxtype','action','purpose','section','returntype','portaleligibility','eligiblestatus','liabilitytype','overdue','head','acctype','accountgroup','faculty','coursetype','store','storename','designation','bank','branch','agency','budgettype','type','active'].includes(k)),[options]);
 const activeGroup=groupFields.includes(group)?group:groupFields[0]||'status';
 const measures=useMemo(()=>['count',...['taxable','tax','netcredit','booktax','statementtax','difference','expected','ledger','amount','quantity'].filter(k=>rows.some(r=>typeof r[k]==='number'))],[rows]);
 const activeMeasure=measures.includes(measure)?measure:'count';
 return <MenuPageShell title={meta?.title||'Loading report'}><Box sx={{p:{xs:2,md:3},maxWidth:'100%',overflowX:'hidden'}}>
  <Stack direction="row" alignItems="center" justifyContent="space-between" gap={2}><Typography variant="h5">{meta?.title||'Loading report'}</Typography><Button startIcon={<HelpOutline/>} onClick={()=>setHelp(true)}>Data guide</Button></Stack>
  {busy&&<LinearProgress sx={{my:2}}/>}{error&&<Alert severity="error" onClose={()=>setError('')}>{error}</Alert>}
  <Filters options={options} columns={fields} busy={busy} onLoad={load}/>
  <Stack direction="row" gap={1} flexWrap="wrap" sx={{my:2}}>{meta?.kind&&<Button startIcon={<Add/>} variant="contained" onClick={()=>setEditor({})}>Add {area==='additional'?'master':'record'}</Button>}<Button startIcon={<Print/>} disabled={!rows.length} onClick={()=>setPrinting({rows,title:meta.title})}>Print preview</Button></Stack>
  {meta?.kind&&<Importer base={base} fields={meta.fields} onComplete={reload}/>}
  <Summary rows={rows} onOpen={setDetail}/>
  {!!rows.length&&<><Stack direction={{xs:'column',sm:'row'}} gap={2}><Choice label="Group chart by" options={groupFields} format={label} value={activeGroup} onChange={setGroup}/><Choice label="Chart measure" options={measures} format={label} value={activeMeasure} onChange={setMeasure}/></Stack><Charts rows={rows} field={activeGroup} measure={activeMeasure} onOpen={setDetail}/></>}
  <ResultGrid rows={rows} onOpen={open} onEdit={meta?.kind?setEditor:undefined} onHistory={meta?.kind?history:undefined}/>
  {!!supporting.length&&<><Typography variant="h6" sx={{my:2}}>Supporting adjustments, payments and filing records</Typography><ResultGrid rows={supporting} onOpen={open}/></>}
  {editor&&meta&&<Modal title={editor._id?'Edit record':'Add record'} onClose={()=>!busy&&setEditor(null)} wide={false}><RecordEditor key={editor._id||'new'} row={editor} fields={meta.fields} registrations={meta.registrations} onSave={save} busy={busy}/>{error&&<Alert severity="error">{error}</Alert>}</Modal>}
  {detail&&<Modal title={detail.title} onClose={()=>setDetail(null)}><Stack direction="row" gap={1} sx={{mb:2}}>{detail.parent&&<Button onClick={()=>setDetail(detail.parent)}>Back</Button>}<Button startIcon={<Print/>} onClick={()=>setPrinting({rows:detail.rows,title:detail.title})}>Print preview</Button></Stack><Summary rows={detail.rows} onOpen={value=>setDetail({...value,parent:detail})}/><DetailCharts rows={detail.rows} onOpen={value=>setDetail({...value,parent:detail})}/><ResultGrid rows={detail.rows} onOpen={open}/></Modal>}
  {printing&&<Modal title="Print preview options" onClose={()=>setPrinting(null)} wide={false}><PrintOptions meta={meta} rows={printing.rows} title={printing.title} onError={setError}/></Modal>}
  {help&&meta&&<Modal title="Data sources and reconciliation rules" onClose={()=>setHelp(false)} wide={false}>{Object.entries(meta.guidance).map(([key,value])=><Box key={key} sx={{mb:2}}><Typography fontWeight={700}>{label(key)}</Typography><Typography>{value}</Typography></Box>)}</Modal>}
  <Snackbar open={Boolean(toast)} autoHideDuration={4500} onClose={()=>setToast('')} anchorOrigin={{vertical:'top',horizontal:'center'}}><Alert severity="success" variant="filled">{toast}</Alert></Snackbar>
 </Box></MenuPageShell>;
}
export default function IndirectTaxPages({area='gst'}){const {view}=useParams();return <Workspace key={area+view} area={area} view={view}/>;}
