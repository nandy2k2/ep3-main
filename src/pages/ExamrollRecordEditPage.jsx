import React,{memo,useCallback,useEffect,useState} from 'react';
import {useNavigate,useParams} from 'react-router-dom';
import {Alert,Autocomplete,Box,Button,Dialog,DialogContent,DialogTitle,Grid,IconButton,LinearProgress,MenuItem,Stack,TextField,Typography} from '@mui/material';
import {ArrowBack,Close,Refresh,Save,RestartAlt} from '@mui/icons-material';
import ep1 from '../api/ep1';
import global1 from './global1';
import MenuPageShell from './MenuPageShell';
import {embeddedAwarePath} from './addableAutocompleteHelpers';
const api='/api/v2/conductexam/examroll-edit',auth=()=>({headers:{Authorization:`Bearer ${global1.token}`}});
const sources={exam:'/conduct-exam-master',program:'/programmanagement',course:'/regulationcoursemap',regulation:'/regulationmaster',semester:'/semester-master'};
export function changedExamrollFields(original,draft,fields){
 const changes={},expected={};for(const f of fields){const old=original[f.key]??'',value=draft[f.key]??'';if(String(old)!==String(value)){changes[f.key]=value;expected[f.key]=original[f.key]??null;}}return {changes,expected};
}
export const ExamrollRecordEditor=memo(function ExamrollRecordEditor({row,fields,options,onSave,onSource,busy}){
 const [draft,setDraft]=useState(()=>({...row}));
 const change=useCallback((key,value)=>setDraft(previous=>({...previous,[key]:value})),[]);
 const dirty=changedExamrollFields(row,draft,fields);
 return <Box component="form" onSubmit={e=>{e.preventDefault();onSave(changedExamrollFields(row,draft,fields));}}><Grid container spacing={2}>{fields.map(f=>{
 const value=draft[f.key]??'';
 if(f.inputType==='date'&&value&&!/^\d{4}-\d{2}-\d{2}$/.test(String(value)))f={...f,inputType:'text'};
  return <Grid item xs={12} sm={6} md={4} key={f.key}>{f.source?<Autocomplete freeSolo disabled={busy} options={[{add:true,label:'+ Add new'},...new Set([...(options[f.key]||[]),String(value)].filter(Boolean))]} value={String(value)} inputValue={String(value)} getOptionLabel={v=>typeof v==='string'?v:v.label} filterOptions={(list,{inputValue})=>list.filter(v=>v.add||v.toLowerCase().includes(inputValue.toLowerCase()))} onInputChange={(_,v,reason)=>{if(reason==='input'||reason==='clear')change(f.key,v);}} onChange={(_,v)=>{if(v?.add)onSource(sources[f.source]);else change(f.key,v||'');}} renderInput={p=><TextField {...p} label={f.label}/>}/>:<TextField fullWidth disabled={busy} label={f.label} select={!!f.options} type={f.inputType||'text'} multiline={f.key==='remarks'} minRows={f.key==='remarks'?3:undefined} InputLabelProps={f.inputType==='date'?{shrink:true}:undefined} value={value} onChange={e=>change(f.key,e.target.value)}>{f.options&&[...new Set(['',...f.options,String(value)])].map(v=><MenuItem key={v||'blank'} value={v}>{v||'Blank'}</MenuItem>)}</TextField>}</Grid>;
 })}</Grid><Stack direction="row" spacing={1} sx={{mt:3}}><Button type="submit" startIcon={<Save/>} variant="contained" disabled={busy||!Object.keys(dirty.changes).length}>Save changes</Button><Button startIcon={<RestartAlt/>} disabled={busy} onClick={()=>setDraft({...row})}>Reset changes</Button></Stack></Box>;
});
export default function ExamrollRecordEditPage(){
 const {id}=useParams(),navigate=useNavigate();
 return <MenuPageShell title="Edit examroll record"><RecordContent key={id} id={id} onBack={()=>navigate(embeddedAwarePath('/examroll-edit'))}/></MenuPageShell>;
}
function RecordContent({id,onBack}){
 const [row,setRow]=useState(null),[metadata,setMetadata]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState(''),[revision,setRevision]=useState(0),[version,setVersion]=useState(0),[source,setSource]=useState('');
 useEffect(()=>{const c=new AbortController();setBusy(true);setError('');Promise.all([ep1.get(`${api}/record/${id}`,{...auth(),signal:c.signal}),ep1.get(`${api}/row-options`,{...auth(),signal:c.signal})]).then(([record,meta])=>{if(c.signal.aborted)return;setRow(record.data.row);setMetadata(meta.data);setVersion(n=>n+1);}).catch(e=>{if(!c.signal.aborted)setError(e.response?.data?.message||e.message);}).finally(()=>{if(!c.signal.aborted)setBusy(false);});return()=>c.abort();},[id,revision]);
 const save=useCallback(async body=>{setBusy(true);setError('');setMessage('');try{const res=await ep1.post(`${api}/record/${id}`,body,auth());setRow(res.data.row);setVersion(n=>n+1);setMessage('Changed fields saved');}catch(e){setError(e.response?.data?.message||e.message);}finally{setBusy(false);}},[id]);
 const closeSource=async()=>{setSource('');try{const res=await ep1.get(`${api}/row-options`,auth());setMetadata(res.data);}catch(e){setError(e.response?.data?.message||e.message);}};
 return <Box sx={{p:3,minWidth:0}}>
 <Stack direction="row" alignItems="center" gap={2} flexWrap="wrap" sx={{mb:3}}><Button startIcon={<ArrowBack/>} onClick={onBack} disabled={busy}>Back</Button><Typography variant="h5" sx={{flex:1}}>Edit examroll record</Typography><Button startIcon={<Refresh/>} disabled={busy} onClick={()=>{if(!row||window.confirm('Reload this record and discard unsaved changes?'))setRevision(n=>n+1);}}>Reload</Button></Stack>
 {busy&&<LinearProgress/>}{error&&<Alert severity="error" sx={{my:2}}>{error}</Alert>}{message&&<Alert severity="success" sx={{my:2}}>{message}</Alert>}
 {row&&metadata&&<><Typography sx={{mb:2,overflowWrap:'anywhere'}}>{row.student} ({row.regno}), record {row._id}</Typography><ExamrollRecordEditor key={version} row={row} fields={metadata.fields} options={metadata.options} onSave={save} onSource={setSource} busy={busy}/><Grid container spacing={2} sx={{mt:2}}>{[['paymentstatus','Payment status'],['submissionid','Submission ID'],['ledgerfeeid','Ledger fee ID']].map(([key,label])=><Grid item xs={12} md={4} key={key}><TextField fullWidth label={label} value={row[key]||''} InputProps={{readOnly:true}}/></Grid>)}</Grid></>}
 <Dialog open={!!source} onClose={closeSource} fullWidth maxWidth="xl"><DialogTitle>Source master<IconButton title="Close source" sx={{float:'right'}} onClick={closeSource}><Close/></IconButton></DialogTitle><DialogContent sx={{p:0,height:'80vh'}}>{source&&<iframe title="Source master" src={`${source}?embedded=1`} style={{border:0,width:'100%',height:'100%'}}/>}</DialogContent></Dialog></Box>;
}
