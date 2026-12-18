import React,{memo,useCallback,useEffect,useState} from 'react';
import {Alert,Autocomplete,Box,Button,Dialog,DialogActions,DialogContent,DialogTitle,IconButton,LinearProgress,Paper,Snackbar,Stack,TextField,Typography} from '@mui/material';
import {Close,OpenInNew,Search} from '@mui/icons-material';
import {DataGrid,GridToolbar} from '@mui/x-data-grid';
import MenuPageShell from './MenuPageShell';
import {ScanPagesWorkspace} from './ScanPagesPage';
import AutoScanCamera from './AutoScanCamera';
import LinkEditor from './ScanAnswerbookLinkEditor';
import ep1 from '../api/ep1';
import global1 from './global1';
const api='/api/v2/conductexam/scan-answerbook',auth=()=>({headers:{Authorization:`Bearer ${global1.token}`}}),emptyIds={shortbarcode:'',regno:'',mongodbid:''};
const safeLink=value=>/^https?:\/\//i.test(String(value||''));
const Lookup=memo(function Lookup({disabled,revision,onLookup,onClear,onSource,onError,apiBase=api}){
  const [year,setYear]=useState(''),[exam,setExam]=useState(null),[program,setProgram]=useState(null),[course,setCourse]=useState(null),[ids,setIds]=useState(emptyIds),[options,setOptions]=useState({years:[],exams:[],programs:[],courses:[]}),[loading,setLoading]=useState(false);
  useEffect(()=>{const controller=new AbortController();setLoading(true);ep1.get(apiBase+'/options',{...auth(),params:{academicyear:year,examcode:exam?.examcode||'',programcode:program?.programcode||''},signal:controller.signal}).then(res=>{if(!controller.signal.aborted)setOptions(res.data);}).catch(error=>{if(!controller.signal.aborted)onError(error.response?.data?.message||'Unable to load source masters');}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});return()=>controller.abort();},[year,exam?.examcode,program?.programcode,revision,onError,apiBase]);
  const reset=()=>{onClear();setIds(emptyIds);};
  const choose=(label,items,value,onChange,path,field)=> <Autocomplete disabled={disabled||loading} options={[{add:true,label:`+ Add ${label}`,path},...(items||[])]} value={value||null} isOptionEqualToValue={(a,b)=>typeof a==='string'?a===b:a.add?!!b.add:a[field]===b[field]} getOptionLabel={row=>typeof row==='string'?row:row.add?row.label:label==='Exam'?`${row.examname||row.exam||row.examcode} (${row.examcode})`:label==='Program'?`${row.program||''} (${row.programcode})`:`${row.course||''} (${row.coursecode})`} onChange={(_,next)=>{if(next?.add)onSource(next.path);else{onChange(next);reset();}}} renderInput={params=><TextField {...params} size="small" label={label}/>}/>;
  const ready=year&&exam?.examcode&&program?.programcode&&course?.coursecode&&Object.values(ids).some(value=>value.trim());
  return <Stack spacing={2} component="form" onSubmit={event=>{event.preventDefault();if(ready&&!disabled)onLookup({academicyear:year,examcode:exam.examcode,programcode:program.programcode,coursecode:course.coursecode,...ids});}}>
    <Box sx={{display:'grid',gridTemplateColumns:{xs:'minmax(0,1fr)',md:'repeat(3,minmax(0,1fr))'},gap:2}}>
      {choose('Academic year',options.years,year,next=>{setYear(next||'');setExam(null);setProgram(null);setCourse(null);},'/conduct-exam-master','academicyear')}
      {choose('Exam',options.exams,exam,next=>{setExam(next);setProgram(null);setCourse(null);},'/conduct-exam-master','examcode')}
      <TextField size="small" label="Exam code" value={exam?.examcode||''} InputProps={{readOnly:true}}/>
      {choose('Program',options.programs,program,next=>{setProgram(next);setCourse(null);},'/conduct-exam-populate-courses','programcode')}
      <TextField size="small" label="Program code" value={program?.programcode||''} InputProps={{readOnly:true}}/>
      {choose('Course',options.courses,course,setCourse,'/conduct-exam-populate-courses','coursecode')}
      <TextField size="small" label="Course code" value={course?.coursecode||''} InputProps={{readOnly:true}}/>
    </Box>
    <Stack direction={{xs:'column',md:'row'}} spacing={2}>{[['shortbarcode','Shortcode'],['regno','Regno'],['mongodbid','MongoDB ID']].map(([field,label])=><TextField fullWidth key={field} label={label} value={ids[field]} disabled={disabled} autoComplete="off" onChange={event=>setIds({...emptyIds,[field]:event.target.value})}/>)}</Stack>
    <Button type="submit" startIcon={<Search/>} variant="contained" sx={{alignSelf:'flex-start'}} disabled={disabled||loading||!ready}>Load answerbook entry</Button>{loading&&<LinearProgress/>}
  </Stack>;
});
const Matches=memo(function Matches({rows,onSelect,disabled}){
  const columns=[{field:'action',headerName:'Select',width:100,renderCell:p=><Button disabled={disabled} onClick={()=>onSelect(p.row)}>Select</Button>},...['student','regno','shortbarcode','semester','section','examdate','examslot','examroom','blockno','_id'].map(field=>({field,headerName:field==='_id'?'MongoDB ID':field,minWidth:field==='_id'?230:150,flex:1}))];
  return <Box sx={{height:310,minWidth:0}}><DataGrid rows={rows} columns={columns} getRowId={row=>row._id} slots={{toolbar:GridToolbar}} disableRowSelectionOnClick/></Box>;
});
const MatchedEntry=memo(function MatchedEntry({row,revision,onUpdated,onSource,onBusyChange,onNotice,apiBase=api,automatic=false}){
  const [configs,setConfigs]=useState([]),[busy,setBusy]=useState(false),[progress,setProgress]=useState(null),[pending,setPending]=useState(''),[scanner,setScanner]=useState(false),[scannerBusy,setScannerBusy]=useState(false);
  useEffect(()=>{const controller=new AbortController();ep1.get('/api/v2/aws-file-library/configs',{params:{colid:global1.colid},signal:controller.signal}).then(res=>setConfigs((res.data||[]).filter(item=>!item.type||/^aws$/i.test(item.type)))).catch(error=>{if(!controller.signal.aborted)onNotice(error.response?.data?.msg||'Unable to load AWS configurations');});return()=>controller.abort();},[revision,onNotice]);
  useEffect(()=>{onBusyChange(busy||scanner||scannerBusy);return()=>onBusyChange(false);},[busy,scanner,scannerBusy,onBusyChange]);
  const save=useCallback(async url=>{
    setBusy(true);
    try{const response=await ep1.post(apiBase+'/link',{id:row._id,academicyear:row.academicyear,examcode:row.examcode,programcode:row.programcode,coursecode:row.coursecode,answerbooklink:url.trim(),expectedLink:row.answerbooklink||''},auth());onUpdated(response.data.row);onNotice('Answerbook saved in examroll. Existing scanning assignments were updated.','success');setPending('');setScanner(false);return true;}
    catch(error){onNotice(error.response?.data?.message||error.message);return false;}
    finally{setBusy(false);}
  },[row,onUpdated,onNotice,apiBase]);
  const requestSave=useCallback(async url=>{if(!safeLink(url.trim())){onNotice('Enter a valid HTTP or HTTPS answerbook link');return false;}if(row.answerbooklink&&row.answerbooklink!==url.trim()){setPending(url.trim());return false;}return save(url);},[row.answerbooklink,onNotice,save]);
  const upload=useCallback(async(file,config)=>{
    if(!file||!config?._id)return null;
    if(!['application/pdf','image/jpeg','image/png','image/webp'].includes(file.type)){onNotice('Choose a PDF, JPEG, PNG or WebP answerbook');return null;}
    setBusy(true);setProgress(0);
    try{const body=new FormData();body.append('file',file);body.append('colid',global1.colid);body.append('user',global1.user||'');body.append('awsconfigid',config._id);body.append('folder','exam-answerbooks');body.append('description',`Examroll ${row._id}; ${row.regno}; ${row.examcode}; ${row.coursecode}`);
      const response=await ep1.post('/api/v2/aws-file-library/upload',body,{...auth(),onUploadProgress:event=>{if(event.total)setProgress(Math.round(event.loaded/event.total*100));}});const url=response.data?.url;if(!safeLink(url))throw Error('AWS upload did not return a file URL');await requestSave(url);return {url};
    }catch(error){onNotice(error.response?.data?.msg||error.message);return null;}finally{setBusy(false);setProgress(null);}
  },[row,requestSave,onNotice]);
  const uploaded=useCallback(({url})=>requestSave(url),[requestSave]);
  return <Stack spacing={2}><Paper variant="outlined" sx={{p:2,borderRadius:1}}><Typography variant="h6">{row.student} ({row.regno})</Typography><Typography sx={{overflowWrap:'anywhere'}}>Shortcode: {row.shortbarcode||'-'} | MongoDB ID: {row._id}</Typography><Typography>{row.academicyear} | {row.exam} ({row.examcode}) | {row.program} ({row.programcode}) | Semester {row.semester}</Typography><Typography>{row.course} ({row.coursecode})</Typography>{safeLink(row.answerbooklink)&&<Button component="a" href={row.answerbooklink} target="_blank" rel="noreferrer" startIcon={<OpenInNew/>}>Current answerbook</Button>}</Paper>
    <LinkEditor row={row} configs={configs} busy={busy} onSave={requestSave} onUpload={upload} onWebcam={()=>setScanner(true)} onAddConfig={()=>onSource('/awsconfigcrudpage')}/>{busy&&<LinearProgress variant={progress==null?'indeterminate':'determinate'} value={progress||0}/>}
    <Dialog open={scanner} fullWidth maxWidth="xl" onClose={()=>{if(!busy&&!scannerBusy)setScanner(false);}}><DialogTitle component="div" sx={{fontSize:'20px !important'}}>Answerbook: {row.student} ({row.regno})<IconButton title="Close scanner" disabled={busy||scannerBusy} sx={{float:'right'}} onClick={()=>setScanner(false)}><Close/></IconButton></DialogTitle><DialogContent sx={{p:0}}>{scanner&&<ScanPagesWorkspace key={row._id} title="Scan answerbook pages" onUploaded={uploaded} onBusyChange={setScannerBusy} {...(automatic?{CameraComponent:AutoScanCamera,automatic:true}:{})}/>}</DialogContent></Dialog>
    <Dialog open={!!pending} fullWidth maxWidth="sm" onClose={()=>{if(!busy)setPending('');}}><DialogTitle component="div" sx={{fontSize:'20px !important'}}>Replace existing answerbook?</DialogTitle><DialogContent><Typography>{row.student} ({row.regno})</Typography><Typography sx={{overflowWrap:'anywhere',mt:1}}>Current: {row.answerbooklink}</Typography><Typography sx={{overflowWrap:'anywhere',mt:1}}>New: {pending}</Typography></DialogContent><DialogActions><Button disabled={busy} onClick={()=>setPending('')}>Cancel</Button><Button color="warning" variant="contained" disabled={busy} onClick={()=>save(pending)}>Replace answerbook</Button></DialogActions></Dialog>
  </Stack>;
});
export default function ScanAnswerbookPage({automatic=false}){
  const apiBase=automatic?'/api/v2/conductexam/scan-answerbook-auto':api,title=automatic?'Scan answerbook auto':'Scan answerbook';
  const [matches,setMatches]=useState([]),[row,setRow]=useState(null),[busy,setBusy]=useState(false),[blocked,setBlocked]=useState(false),[notice,setNotice]=useState(null),[source,setSource]=useState(''),[revision,setRevision]=useState(0);
  const notify=useCallback((message,severity='error')=>setNotice({message,severity}),[]);
  const clear=useCallback(()=>{setMatches([]);setRow(null);},[]);
  const load=useCallback(async params=>{setBusy(true);clear();try{const res=await ep1.get(apiBase+'/lookup',{...auth(),params});const rows=res.data.rows||[];setMatches(rows);if(rows.length===1)setRow(rows[0]);else notify(rows.length?'Multiple examroll entries match. Select the intended entry.':'No matching examroll entry found','info');}catch(error){notify(error.response?.data?.message||error.message);}finally{setBusy(false);}},[clear,notify,apiBase]);
  const updated=useCallback(next=>{setRow(next);setMatches(previous=>previous.map(item=>item._id===next._id?next:item));},[]);
  const closeSource=()=>{setSource('');setRevision(value=>value+1);};
  return <MenuPageShell title={title}><Stack spacing={3} sx={{p:{xs:2,md:3},minWidth:0}}><Typography variant="h5">{title}</Typography><Lookup apiBase={apiBase} disabled={busy||blocked} revision={revision} onLookup={load} onClear={clear} onSource={setSource} onError={notify}/>{busy&&<LinearProgress/>}
    {matches.length>1&&<Matches rows={matches} onSelect={setRow} disabled={blocked}/>}{row&&<MatchedEntry key={row._id} apiBase={apiBase} automatic={automatic} row={row} revision={revision} onUpdated={updated} onSource={setSource} onBusyChange={setBlocked} onNotice={notify}/>}
  </Stack><Dialog open={!!source} fullWidth maxWidth="xl" onClose={closeSource}><DialogTitle component="div" sx={{fontSize:'20px !important'}}>Source master<IconButton title="Close source" sx={{float:'right'}} onClick={closeSource}><Close/></IconButton></DialogTitle><DialogContent sx={{p:0,height:'80vh'}}>{source&&<iframe title="Source master" src={`${source}?embedded=1`} style={{width:'100%',height:'100%',border:0}}/>}</DialogContent></Dialog>
  <Snackbar open={!!notice} autoHideDuration={7000} anchorOrigin={{vertical:'top',horizontal:'center'}} onClose={()=>setNotice(null)}>{notice?<Alert variant="filled" severity={notice.severity} onClose={()=>setNotice(null)}>{notice.message}</Alert>:undefined}</Snackbar></MenuPageShell>;
}
