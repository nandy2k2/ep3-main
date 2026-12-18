import React,{memo,useCallback,useEffect,useMemo,useState} from 'react';
import {useParams} from 'react-router-dom';
import {Alert,Autocomplete,Box,Button,Checkbox,Stack,Table,TableBody,TableCell,TableHead,TableRow,TextField,Typography} from '@mui/material';
import {DataGrid,GridToolbar} from '@mui/x-data-grid';
import MenuPageShell from './MenuPageShell';
import ep1 from '../api/ep1';
import global1 from './global1';
import Result3BulkUpload from './Result3BulkUpload';
const regular=['ote1','ote2','ote3','ote4','internal1','internal2','internal3','internal4'],remedial=['remedial1','remedial2','remedial3','remedial4'];
const call=async(view,path,data)=>(await ep1.post('/api/v2/result-processing-3/'+view+'/'+path,data,{headers:{Authorization:'Bearer '+global1.token}})).data;
const keys=['academicyear','regulation','examcode','programcode','semester','coursecode','component'],labels=['Academic year','Regulation','Exam','Program','Semester','Course','Component'];
const Filters=memo(function Filters({view,onLoad}){
 const selectedKeys=view==='view'?keys.filter(k=>k!=='examcode'):keys;
 const [draft,setDraft]=useState({}),[options,setOptions]=useState({courses:[],exams:[],regulations:[],years:[]}),[error,setError]=useState('');
 useEffect(()=>{let active=true;call(view,'options',draft).then(data=>active&&setOptions(data)).catch(e=>active&&setError(e.response?.data?.message||e.message));return()=>{active=false;};},[draft,view]);
 const values={academicyear:options.years,regulation:[...new Set([...options.regulations,...options.courses.map(r=>r.regulation)])],examcode:options.exams.map(r=>r.examcode),programcode:[...new Set(options.courses.map(r=>r.programcode))],semester:[...new Set(options.courses.map(r=>r.semester))],coursecode:[...new Set(options.courses.map(r=>r.coursecode))],component:['E','M','I','V']};
 return <Stack spacing={2} sx={{my:3}}><Typography variant="h6">Step 1: Select assessment</Typography>{error&&<Alert severity="error">{error}</Alert>}<Box sx={{display:'grid',gridTemplateColumns:{xs:'1fr',md:'repeat(3,minmax(0,1fr))'},gap:2}}>{selectedKeys.map((key,index)=><Autocomplete key={key} size="small" disabled={index>0&&!draft[selectedKeys[index-1]]} options={values[key]||[]} value={draft[key]||null} getOptionLabel={value=>key==='examcode'?(options.exams.find(r=>r.examcode===value)?.examname||'')+' ('+value+')':key==='programcode'?(options.courses.find(r=>r.programcode===value)?.program||'')+' ('+value+')':key==='coursecode'?(options.courses.find(r=>r.coursecode===value)?.course||'')+' ('+value+')':value} onChange={(_,value)=>setDraft(old=>({...Object.fromEntries(selectedKeys.slice(0,index).map(k=>[k,old[k]])),[key]:value||''}))} renderInput={p=><TextField {...p} label={labels[keys.indexOf(key)]}/>}/>)}</Box><Button variant="contained" disabled={!selectedKeys.every(k=>draft[k])} onClick={()=>onLoad(draft)}>Load students / marks</Button></Stack>;
});
const MarkRow=memo(function MarkRow({row,fields,onChange,onSelect,checked}){return <TableRow><TableCell><Checkbox checked={checked} onChange={e=>onSelect(row.regno,e.target.checked)}/></TableCell><TableCell sx={{minWidth:160}}>{row.student}</TableCell><TableCell>{row.regno}</TableCell>{fields.map(field=><TableCell key={field}><TextField size="small" type="number" inputProps={{min:0,step:0.01,'aria-label':row.regno+' '+field}} sx={{width:100}} value={row[field]??''} onChange={e=>onChange(row.regno,field,e.target.value)}/></TableCell>)}</TableRow>;});
const Entry=memo(function Entry({rows,fields,onSave,busy}){
 const [draft,setDraft]=useState(rows),[selected,setSelected]=useState(()=>rows.map(r=>r.regno));
 const update=useCallback((regno,field,value)=>setDraft(old=>old.map(r=>r.regno===regno?{...r,[field]:value}:r)),[]),select=useCallback((regno,checked)=>setSelected(old=>checked?[...old,regno]:old.filter(v=>v!==regno)),[]);
 return <><Typography variant="h6">Step 2: Enter question-wise marks</Typography><Stack direction="row" spacing={2} sx={{my:2}}><Button onClick={()=>setSelected(draft.map(r=>r.regno))}>Select all</Button><Button onClick={()=>setSelected([])}>Deselect all</Button><Button variant="contained" disabled={busy||!selected.length} onClick={()=>onSave(draft.filter(r=>selected.includes(r.regno)))}>Save selected ({selected.length})</Button></Stack><Box sx={{overflowX:'auto'}}><Table size="small"><TableHead><TableRow>{['Select','Student','Regno',...fields].map(f=><TableCell key={f}>{f}</TableCell>)}</TableRow></TableHead><TableBody>{draft.map(row=><MarkRow key={row.regno} row={row} fields={fields} onChange={update} onSelect={select} checked={selected.includes(row.regno)}/>)}</TableBody></Table></Box></>;
});
const viewFields=['academicyear','regulation','exam','examcode','program','programcode','semester','course','coursecode','component','student','regno',...regular,'otetotal','internaltotal','consolidatedtotal','consolidatedscaled','consolidatedscaled1','remedialrequired',...remedial,'remedialtotal','total','result','stage'];
export {Entry as Result3Entry,Filters as Result3Filters};
const columns=viewFields.map(field=>({field,headerName:field,minWidth:150,flex:1}));
export default function ResultProcessing3Pages(){const {view}=useParams();return <Workspace key={view} view={view}/>;}
function Workspace({view}){
 const [scope,setScope]=useState(null),[rows,setRows]=useState([]),[selected,setSelected]=useState([]),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[version,setVersion]=useState(0),[query,setQuery]=useState(''),[markgroup,setMarkgroup]=useState('OTE');
 const entryFields=useMemo(()=>view==='remedial'?remedial:view==='entry-split'?(markgroup==='OTE'?regular.slice(0,4):regular.slice(4)):regular,[view,markgroup]);
 const load=useCallback(async values=>{setBusy(true);setNotice('');setRows([]);setSelected([]);try{const data=await call(view,'load',values);setScope(values);setRows(data.rows);setVersion(v=>v+1);}catch(e){setNotice(e.response?.data?.message||e.message);}finally{setBusy(false);}},[view]);
 const action=async(path,data)=>{setBusy(true);try{const result=await call(view,path,{...scope,markgroup,...data});await load(scope);setNotice((result.saved??result.processed)+' records processed. '+(result.errors||[]).map(e=>e.regno+': '+e.message).join('; '));}catch(e){setNotice(e.response?.data?.message||e.message);}finally{setBusy(false);}};
 const filtered=useMemo(()=>rows.filter(r=>!query||[r.student,r.regno,r.result,r.remedialrequired].some(v=>String(v||'').toLowerCase().includes(query.toLowerCase()))),[rows,query]);
 const title=view==='entry'?'Question-wise marks entry':view==='entry-split'?'OTE / Internal marks entry':view==='remedial'?'Remedial marks entry':'Result Processing 3 marks view';
 const bulkSave=useCallback(data=>call(view,'save',{...scope,markgroup,rows:data}),[view,scope,markgroup]);
 const reload=useCallback(async()=>{const data=await call(view,'load',scope);setRows(data.rows);setVersion(v=>v+1);},[view,scope]);
 return <MenuPageShell title={title}><Box sx={{p:3,maxWidth:'100%',overflowX:'hidden'}}>
  <Typography variant="h5">{title}</Typography><Filters view={view} onLoad={load}/>
  {view==='entry-split'&&<Autocomplete sx={{my:2,maxWidth:400}} options={['OTE','Internal']} value={markgroup} onChange={(_,value)=>{if(value)setMarkgroup(value);}} renderInput={p=><TextField {...p} label="Marks group"/>}/>}
  {notice&&<Alert severity="info" sx={{my:2}}>{notice}</Alert>}{scope&&!rows.length&&!busy&&<Alert severity="info">No matching students / marks found.</Alert>}
  {scope&&rows.length>0&&['entry','entry-split'].includes(view)&&<Result3BulkUpload key={JSON.stringify(scope)+markgroup} fields={entryFields} students={rows} saveBatch={bulkSave} onComplete={reload}/>}
  {view==='view'?<><Stack direction="row" gap={2} flexWrap="wrap" sx={{my:2}}><TextField size="small" label="Filter student, regno, result or remedial status" value={query} onChange={e=>setQuery(e.target.value)}/><Button disabled={busy||!selected.length} variant="contained" onClick={()=>action('process',{stage:'initial',ids:selected})}>Process to remedial required</Button><Button disabled={busy||!selected.length} variant="contained" color="success" onClick={()=>action('process',{stage:'final',ids:selected})}>Final processing</Button></Stack><Box sx={{height:550}}><DataGrid rows={filtered} columns={columns} getRowId={r=>r._id} checkboxSelection rowSelectionModel={selected} onRowSelectionModelChange={setSelected} slots={{toolbar:GridToolbar}} loading={busy}/></Box></>:rows.length>0&&<Entry key={version+markgroup} rows={rows} fields={entryFields} busy={busy} onSave={data=>action('save',{rows:data})}/>}
 </Box></MenuPageShell>;
}
