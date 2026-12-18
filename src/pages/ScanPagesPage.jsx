import React,{memo,useCallback,useEffect,useRef,useState} from 'react';
import {Alert,Autocomplete,Box,Button,Dialog,DialogActions,DialogContent,DialogTitle,IconButton,LinearProgress,MenuItem,Snackbar,Stack,TextField,Typography} from '@mui/material';
import {Close,CloudUpload,ContentCopy,Delete,Download,OpenInNew,PictureAsPdf} from '@mui/icons-material';
import MenuPageShell from './MenuPageShell';
import ScanCamera from './ScanCamera';
import ScanPageEditor from './ScanPageEditor';
import PageList from './ScanPageList';
import {reorderScanPages} from '../utils/autoScan';
import {createScanPdf,releaseScanPage,scanFilename,scanSource} from '../utils/scanPages';
import ep1 from '../api/ep1';
import global1 from './global1';
const controls={border:'1px solid',borderColor:'divider',p:2,borderRadius:1};
const ExportControls=memo(function ExportControls({disabled,configs,onExport,onAddConfig}){
  const [filename,setFilename]=useState(''),[format,setFormat]=useState('a4'),[config,setConfig]=useState(null);
  return <Stack spacing={2}><Stack direction={{xs:'column',sm:'row'}} spacing={2}><TextField fullWidth label="PDF filename" placeholder="Automatic filename" value={filename} onChange={e=>setFilename(e.target.value)}/><TextField select label="Paper size" value={format} onChange={e=>setFormat(e.target.value)} sx={{minWidth:140}}><MenuItem value="a4">A4</MenuItem><MenuItem value="letter">Letter</MenuItem></TextField></Stack>
    <Autocomplete options={[{_id:'__add',name:'+ Add AWS configuration'},...configs]} getOptionLabel={row=>row.name || row.bucket || 'AWS configuration'} isOptionEqualToValue={(a,b)=>a._id===b._id} value={config} onChange={(_,next)=>{if(next?._id==='__add')onAddConfig();else setConfig(next);}} renderInput={params=><TextField {...params} label="AWS configuration"/>}/>
    <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap"><Button variant="contained" startIcon={<Download/>} disabled={disabled} onClick={()=>onExport({action:'download',filename,format})}>Download PDF</Button><Button variant="outlined" startIcon={<CloudUpload/>} disabled={disabled||!config} onClick={()=>onExport({action:'upload',filename,format,config})}>Upload to AWS</Button></Stack>
  </Stack>;
});
export function ScanPagesWorkspace({onUploaded,onBusyChange,title='Scan pages',CameraComponent=ScanCamera,automatic=false}={}){
  const [pages,setPages]=useState([]),[editor,setEditor]=useState(null),[busy,setBusy]=useState(false),[progress,setProgress]=useState(null),[configs,setConfigs]=useState([]),[notice,setNotice]=useState(null),[uploaded,setUploaded]=useState(null),[master,setMaster]=useState(false),[clear,setClear]=useState(false);
  const pagesRef=useRef([]),editorRef=useRef(null),mounted=useRef(true),locked=useRef(false),downloadUrls=useRef(new Set());
  const [autoRunning,setAutoRunning]=useState(false),[currentId,setCurrentId]=useState(null);
  pagesRef.current=pages;editorRef.current=editor;
  const notify=useCallback((message,severity='error')=>setNotice({message,severity}),[]);
  useEffect(()=>{onBusyChange?.(busy||autoRunning);return()=>onBusyChange?.(false);},[busy,autoRunning,onBusyChange]);
  const refreshConfigs=useCallback(async()=>{try{const res=await ep1.get('/api/v2/aws-file-library/configs',{params:{colid:global1.colid}});if(mounted.current)setConfigs((res.data || []).filter(row=>!row.type || /^aws$/i.test(row.type)));}catch(error){if(mounted.current)notify(error.response?.data?.msg || 'Unable to load AWS configurations. PDF download is still available.');}},[notify]);
  useEffect(()=>{const urls=downloadUrls.current;mounted.current=true;refreshConfigs();return()=>{mounted.current=false;pagesRef.current.forEach(releaseScanPage);if(editorRef.current&&!pagesRef.current.some(page=>page.id===editorRef.current.id))releaseScanPage(editorRef.current);urls.forEach(url=>URL.revokeObjectURL(url));};},[refreshConfigs]);
  useEffect(()=>{
    const prevent=event=>{if(pagesRef.current.length||editorRef.current){event.preventDefault();event.returnValue='';}};
    window.addEventListener('beforeunload',prevent);return()=>window.removeEventListener('beforeunload',prevent);
  },[]);
  const capture=useCallback(async(blob,meta={})=>{
    if(locked.current)return false;locked.current=true;setBusy(true);
    try{const page=await scanSource(blob);if(mounted.current){if(automatic&&meta.automatic){setPages(previous=>[...previous,page]);setCurrentId(page.id);}else setEditor(page);return true;}releaseScanPage(page);return false;}catch(error){if(mounted.current)notify(error.message);return false;}finally{locked.current=false;if(mounted.current)setBusy(false);}
  },[notify,automatic]);
  const importFiles=useCallback(async files=>{
    if(locked.current)return;locked.current=true;setBusy(true);
    try{for(const file of files){try{if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error(`${file.name}: select JPEG, PNG or WebP images`);const page=await scanSource(file);if(mounted.current)setPages(previous=>[...previous,page]);else releaseScanPage(page);}catch(error){if(mounted.current)notify(error.message);}}}finally{locked.current=false;if(mounted.current)setBusy(false);}
  },[notify]);
  const closeEditor=useCallback(()=>setEditor(previous=>{if(previous&&!pagesRef.current.some(page=>page.id===previous.id))releaseScanPage(previous);return null;}),[]);
  const savePage=useCallback(page=>{
    if(!mounted.current){releaseScanPage(page);return;}
    const previewUrl=URL.createObjectURL(page.blob);
    const old=pagesRef.current.find(item=>item.id===page.id);if(old?.previewUrl&&old.previewUrl!==old.sourceUrl)URL.revokeObjectURL(old.previewUrl);
    setPages(previous=>previous.some(item=>item.id===page.id)?previous.map(item=>item.id===page.id?{...page,previewUrl}:item):[...previous,{...page,previewUrl}]);setEditor(null);
  },[]);
  const move=useCallback((id,offset)=>setPages(previous=>{const next=[...previous],index=next.findIndex(page=>page.id===id),target=index+offset;if(index<0||target<0||target>=next.length)return previous;[next[index],next[target]]=[next[target],next[index]];return next;}),[]);
  const reorder=useCallback((fromId,toId)=>setPages(previous=>reorderScanPages(previous,fromId,toId)),[]);
  const remove=useCallback(id=>setPages(previous=>{const page=previous.find(item=>item.id===id);if(page)releaseScanPage(page);return previous.filter(item=>item.id!==id);}),[]);
  const addConfig=useCallback(()=>setMaster(true),[]);
  const exportPdf=useCallback(async({action,filename,format,config})=>{
    if(locked.current)return;locked.current=true;setBusy(true);setProgress(0);
    try{
      const name=scanFilename(filename),blob=await createScanPdf(pagesRef.current,name,format,value=>{if(mounted.current)setProgress(value);});
      if(!mounted.current)return;
      if(action==='download'){
        const url=URL.createObjectURL(blob);downloadUrls.current.add(url);const anchor=document.createElement('a');anchor.href=url;anchor.download=name;document.body.appendChild(anchor);anchor.click();anchor.remove();setTimeout(()=>{URL.revokeObjectURL(url);downloadUrls.current.delete(url);},30000);notify(`${name} downloaded`,'success');
      }else{
        if(!config?._id)throw Error('Select an AWS configuration');setProgress(0);
        const body=new FormData();body.append('file',new File([blob],name,{type:'application/pdf'}));body.append('colid',global1.colid);body.append('user',global1.user || '');body.append('awsconfigid',config._id);body.append('folder','scanned-documents');body.append('description',`Document scan: ${pagesRef.current.length} pages`);
        const response=await ep1.post('/api/v2/aws-file-library/upload',body,{headers:{Authorization:`Bearer ${global1.token || ''}`},onUploadProgress:event=>{if(mounted.current&&event.total)setProgress(Math.round(event.loaded/event.total*100));}});
        if(!/^https?:\/\//i.test(response.data?.url || ''))throw Error('AWS upload did not return a file URL');
        if(mounted.current){setUploaded({name,url:response.data.url});if(onUploaded)await onUploaded({name,url:response.data.url});else notify('PDF uploaded to AWS','success');}
      }
    }catch(error){if(mounted.current)notify(error.response?.data?.msg || error.message);}
    finally{locked.current=false;if(mounted.current){setBusy(false);setProgress(null);}}
  },[notify,onUploaded]);
  return <><Stack spacing={3} sx={{p:{xs:2,md:3},minWidth:0}}><Stack direction="row" justifyContent="space-between" alignItems="center"><Typography variant="h5">{title}</Typography><Stack direction="row" spacing={1}><PictureAsPdf/><Typography>{pages.length} pages</Typography></Stack></Stack>
    <Box sx={{display:'grid',gridTemplateColumns:{xs:'minmax(0,1fr)',lg:'minmax(0,7fr) minmax(0,5fr)'},gap:3}}><Box sx={{minWidth:0}}><CameraComponent disabled={busy||!!editor} onCapture={capture} onImport={importFiles} onError={notify} onRunningChange={setAutoRunning} pageCount={pages.length} currentPage={Math.max(0,pages.findIndex(page=>page.id===currentId)+1)||pages.length}/></Box><Box sx={{...controls,minWidth:0,alignSelf:'start'}}><ExportControls disabled={busy||!!editor||autoRunning||!pages.length} configs={configs} onExport={exportPdf} onAddConfig={addConfig}/>{busy&&<Box sx={{mt:2}}><LinearProgress variant={progress==null?'indeterminate':'determinate'} value={progress || 0}/>{progress!=null&&<Typography variant="caption">{progress}%</Typography>}</Box>}{uploaded&&<Stack spacing={1} sx={{mt:2}}><Typography sx={{overflowWrap:'anywhere'}}>{uploaded.name}</Typography><Stack direction="row" spacing={1}><Button component="a" href={uploaded.url} target="_blank" rel="noreferrer" startIcon={<OpenInNew/>}>Open PDF</Button><Button startIcon={<ContentCopy/>} onClick={async()=>{try{await navigator.clipboard.writeText(uploaded.url);notify('Link copied','success');}catch(error){notify('Unable to copy the link');}}}>Copy link</Button></Stack></Stack>}</Box></Box>
    <Stack direction="row" justifyContent="space-between"><Typography variant="h6">Pages ({pages.length})</Typography><Button color="error" startIcon={<Delete/>} disabled={busy||autoRunning||!pages.length} onClick={()=>setClear(true)}>Clear all</Button></Stack>{!pages.length?<Typography color="text.secondary">No pages added</Typography>:<PageList pages={pages} disabled={busy||!!editor||autoRunning} onEdit={setEditor} onMove={move} onRemove={remove} dragEnabled={automatic} onReorder={reorder}/>}
  </Stack>{editor&&<ScanPageEditor key={editor.id} page={editor} onSave={savePage} onClose={closeEditor}/>}
  <Dialog open={clear} onClose={()=>setClear(false)}><DialogTitle>Clear all pages?</DialogTitle><DialogActions><Button onClick={()=>setClear(false)}>Cancel</Button><Button color="error" onClick={()=>{pagesRef.current.forEach(releaseScanPage);setPages([]);setUploaded(null);setClear(false);}}>Clear all</Button></DialogActions></Dialog>
  <Dialog open={master} fullWidth maxWidth="xl" onClose={()=>{setMaster(false);refreshConfigs();}}><DialogTitle component="div" sx={{fontSize:'20px !important'}}>AWS configuration<IconButton title="Close configuration" sx={{float:'right'}} onClick={()=>{setMaster(false);refreshConfigs();}}><Close/></IconButton></DialogTitle><DialogContent sx={{p:0,height:'80vh'}}><iframe title="AWS configuration" src="/awsconfigcrudpage?embedded=1" style={{width:'100%',height:'100%',border:0}}/></DialogContent></Dialog>
  <Snackbar open={!!notice} autoHideDuration={6000} anchorOrigin={{vertical:'top',horizontal:'center'}} onClose={()=>setNotice(null)}>{notice?<Alert variant="filled" severity={notice.severity} onClose={()=>setNotice(null)}>{notice.message}</Alert>:undefined}</Snackbar></>;
}
export default function ScanPagesPage(){return <MenuPageShell title="Scan pages"><ScanPagesWorkspace/></MenuPageShell>;}
