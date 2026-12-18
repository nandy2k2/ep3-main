import React,{memo,useCallback,useEffect,useRef,useState} from 'react';
import {Alert,Autocomplete,Box,Button,Chip,Dialog,DialogActions,DialogContent,DialogTitle,IconButton,LinearProgress,MenuItem,Snackbar,Stack,TextField,Typography} from '@mui/material';
import {CloudUpload,HelpOutline,Mic,PlayArrow,Refresh,Send,OpenInNew} from '@mui/icons-material';
import MenuPageShell from './MenuPageShell';
import ep1 from '../api/ep1';
import global1 from './global1';
import HeygenTalkingPhoto from './HeygenTalkingPhoto';
const endpoint='/api/v2/nep-avatar';
const auth=()=>({headers:{Authorization:`Bearer ${global1.token}`}});
export const AvatarQuestion=memo(function AvatarQuestion({onAsk,busy,enabled}) {
 const [text,setText]=useState(''),[listening,setListening]=useState(false),[warning,setWarning]=useState('');const recognition=useRef(null);
 useEffect(()=>()=>{if(recognition.current){recognition.current.onend=null;recognition.current.onresult=null;recognition.current.abort();}},[]);
 const listen=()=>{
  if(listening){recognition.current?.stop();return;}
  const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!Recognition){setWarning('Microphone transcription is unavailable. Please type your question.');return;}
  const r=new Recognition();recognition.current=r;r.lang='en-IN';r.interimResults=false;r.onresult=e=>setText(previous=>`${previous} ${e.results[0][0].transcript}`.trim().slice(0,2000));r.onend=()=>setListening(false);r.onerror=()=>{setListening(false);setWarning('Microphone transcription failed. Check permission or type your question.');};
  try{r.start();setListening(true);setWarning('');}catch{setWarning('Unable to start the microphone. Please type your question.');}
 };
 return <Box><Stack component="form" direction="row" gap={1} alignItems="center" onSubmit={e=>{e.preventDefault();if(text.trim()&&enabled&&!busy){recognition.current?.stop();onAsk(text.trim());setText('');}}}>
  <TextField label="Ask about this document" fullWidth multiline minRows={2} maxRows={5} value={text} onChange={e=>setText(e.target.value)} inputProps={{maxLength:2000}} disabled={!enabled||busy}/>
  <Stack><IconButton title={listening?'Stop microphone':'Dictate question'} onClick={listen} disabled={!enabled||busy} color={listening?'error':'default'}><Mic/></IconButton><IconButton title="Send question" type="submit" disabled={!enabled||busy||!text.trim()}><Send/></IconButton></Stack>
 </Stack>{warning&&<Alert severity="warning" onClose={()=>setWarning('')} sx={{mt:1}}>{warning}</Alert>}</Box>;
});
export const AvatarTranscript=memo(function AvatarTranscript({messages,onReplay}) {
 return <Stack spacing={2} aria-label="Document conversation">{messages.map(m=><Box key={m._id} sx={{borderBottom:'1px solid #dce3e5',pb:2}}>
  <Typography variant="caption" color="text.secondary">{new Date(m.createdAt).toLocaleString()} · {m.provider} / {m.model}</Typography>
  <Typography fontWeight={700} sx={{mt:1,whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{m.question}</Typography>
  <Typography sx={{mt:1,whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{m.answer}</Typography>
  <Stack direction="row" alignItems="center" flexWrap="wrap" gap={1} sx={{mt:1}}><IconButton title="Play talking photo" onClick={()=>onReplay(m)}><PlayArrow/></IconButton>{[...new Set((m.sources||[]).map(s=>s.label))].map(label=><Chip key={label} label={label} size="small" variant="outlined"/>)}</Stack>
  {!!m.sources?.length&&<Box component="details"><Typography component="summary" sx={{cursor:'pointer',fontSize:14}}>Source excerpts</Typography>{m.sources.map((s,i)=><Box component="blockquote" key={i} sx={{ml:0,pl:2,borderLeft:'3px solid #238379',fontSize:14,overflowWrap:'anywhere'}}><strong>{s.label}: </strong>{s.quote}</Box>)}</Box>}
 </Box>)}</Stack>;
});
function Workspace() {
 const [options,setOptions]=useState({configs:[],ollama:[],documents:[],providerModels:{}}),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[uploading,setUploading]=useState(false),[progress,setProgress]=useState(0),[config,setConfig]=useState(''),[selected,setSelected]=useState(''),[provider,setProvider]=useState('Gemini'),[model,setModel]=useState('gemini-2.5-flash'),[ollama,setOllama]=useState(null),[messages,setMessages]=useState([]),[notice,setNotice]=useState(null),[help,setHelp]=useState(false);
 const avatar=useRef(null),request=useRef(null),revision=useRef(0),alive=useRef(true);
 const notify=useCallback((message,severity='error')=>setNotice({message,severity}),[]);
 useEffect(()=>{
  alive.current=true;
  return()=>{alive.current=false;request.current?.abort();};
 },[notify]);
 const replay=useCallback(message=>avatar.current?.show(message),[]);
 const refresh=useCallback(async()=>{
  setLoading(true);
  try{const {data}=await ep1.get(`${endpoint}/options`,auth());if(!alive.current)return;setOptions(data);setConfig(current=>data.configs.some(c=>c._id===current)?current:data.configs[0]?._id||'');if(data.photoWarning)notify(data.photoWarning,'warning');}
  catch(e){if(alive.current)notify(e.response?.data?.message||'Unable to load avatar documents.');}finally{if(alive.current)setLoading(false);}
 },[notify]);
 useEffect(()=>{refresh();},[refresh]);
 useEffect(()=>{
  revision.current++;request.current?.abort();avatar.current?.reset();setBusy(false);setMessages([]);if(!selected)return;
  const c=new AbortController();request.current=c;setLoading(true);
  ep1.get(`${endpoint}/documents/${selected}/messages`,{...auth(),signal:c.signal}).then(r=>{if(!c.signal.aborted)setMessages(r.data.messages||[]);}).catch(e=>{if(!c.signal.aborted)notify(e.response?.data?.message||'Unable to load conversation.');}).finally(()=>{if(!c.signal.aborted)setLoading(false);});return()=>c.abort();
 },[selected,notify]);
 const upload=async(file,kind)=>{
  if(!file)return;if(!config){notify('Select an AWS configuration first.');return;}
  const max=kind==='photo'?5:25;if(file.size>max*1024*1024){notify(`Select a file up to ${max} MB.`);return;}
  setUploading(true);setProgress(0);avatar.current?.reset();
  try{const body=new FormData();body.append('file',file);body.append('kind',kind);body.append('configid',config);
   const {data}=await ep1.post(`${endpoint}/upload`,body,{...auth(),onUploadProgress:e=>{if(e.total)setProgress(Math.round(e.loaded/e.total*100));}});
   if(!alive.current)return;
   if(kind==='photo')setOptions(o=>({...o,photo:data.photo}));else{setOptions(o=>({...o,documents:[data.document,...o.documents.filter(d=>d._id!==data.document._id)]}));setSelected(data.document._id);}
   notify(kind==='photo'?'Avatar photo saved.':data.existing?'Document already uploaded; opened existing conversation.':'Document uploaded and ready.','success');
  }catch(e){if(alive.current)notify(e.response?.data?.message||'Upload failed. Please retry.');}finally{if(alive.current)setUploading(false);}
 };
 const ask=useCallback(async question=>{
  if(!selected||busy||uploading)return;avatar.current?.reset();request.current?.abort();const serial=++revision.current,c=new AbortController();request.current=c;setBusy(true);
  try{const {data}=await ep1.post(`${endpoint}/documents/${selected}/ask`,{question,provider,model,ollamaConfigId:ollama?._id},{...auth(),signal:c.signal});
   if(c.signal.aborted||serial!==revision.current)return;setMessages(previous=>[...previous,data.message]);replay(data.message);
  }catch(e){if(!c.signal.aborted)notify(e.response?.data?.message||'Unable to answer. Please retry.');}finally{if(serial===revision.current)setBusy(false);}
 },[selected,busy,uploading,provider,model,ollama,notify,replay]);
 const open=async()=>{try{const {data}=await ep1.get(`${endpoint}/documents/${selected}/file`,auth());window.open(data.url,'_blank','noopener,noreferrer');}catch(e){notify('Unable to open the document. Check AWS configuration.');}};
 const changeProvider=value=>{setProvider(value);setModel(options.providerModels[value]?.[0]||options.ollama[0]?.modelname||'');if(value==='Ollama')setOllama(options.ollama[0]||null);};
 return <Box sx={{p:{xs:2,md:3},minWidth:0}}>
  <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1}><Typography variant="h5">Document avatar</Typography><Stack direction="row"><IconButton title="Refresh documents and photo" disabled={loading||uploading||busy} onClick={refresh}><Refresh/></IconButton><IconButton title="About document answers and avatar" onClick={()=>setHelp(true)}><HelpOutline/></IconButton></Stack></Stack>
  {(loading||busy||uploading)&&<LinearProgress sx={{my:2}} variant={uploading&&progress<100?'determinate':'indeterminate'} value={progress} aria-label={uploading?'Uploading':'Loading'}/>}
  <Stack direction={{xs:'column',md:'row'}} gap={2} sx={{py:2,borderBottom:'1px solid #dce3e5'}}>
   <TextField select size="small" label="AWS configuration" value={config} onChange={e=>setConfig(e.target.value)} sx={{minWidth:220}} disabled={uploading}>{options.configs.map(c=><MenuItem key={c._id} value={c._id}>{c.name}</MenuItem>)}</TextField>
   <Button component="label" startIcon={<CloudUpload/>} variant="outlined" sx={{minWidth:210,whiteSpace:'nowrap'}} disabled={uploading||busy||!config}>Upload PDF / PowerPoint<input hidden type="file" accept=".pdf,.ppt,.pptx" onChange={e=>{upload(e.target.files?.[0],'document');e.target.value='';}}/></Button>
   <Autocomplete fullWidth size="small" options={options.documents} getOptionLabel={d=>d.name||''} isOptionEqualToValue={(a,b)=>a._id===b._id} value={options.documents.find(d=>d._id===selected)||null} onChange={(_,d)=>setSelected(d?._id||'')} disabled={uploading} renderInput={params=><TextField {...params} label="Your documents"/>}/>
   <IconButton title="Open uploaded document" disabled={!selected} onClick={open}><OpenInNew/></IconButton>
  </Stack>
  {!options.configs.length&&!loading&&<Alert severity="warning" sx={{my:2}}>No AWS configuration is available for this institution.</Alert>}
  <Box sx={{display:'grid',gridTemplateColumns:{xs:'minmax(0,1fr)',md:'300px minmax(0,1fr)'},gap:3,py:3}}>
   <Stack spacing={2}>
    <HeygenTalkingPhoto ref={avatar} photo={options.photo} available={!!options.heygen?.available} voiceName={options.heygen?.voicename} onNotice={notify}/>
    <Button component="label" variant="outlined" startIcon={<CloudUpload/>} disabled={uploading||!config}>{options.photo?'Replace photo':'Upload your photo'}<input hidden type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{upload(e.target.files?.[0],'photo');e.target.value='';}}/></Button>
   </Stack>
   <Stack spacing={2} sx={{minWidth:0}}>
    <Stack direction={{xs:'column',lg:'row'}} gap={2}>
     <TextField select size="small" label="AI provider" value={provider} onChange={e=>changeProvider(e.target.value)} sx={{minWidth:160}} disabled={busy}>{['Gemini','Claude','OpenAI','Ollama'].map(p=><MenuItem key={p} value={p}>{p}</MenuItem>)}</TextField>
     {provider==='Ollama'&&<Autocomplete fullWidth size="small" options={options.ollama} value={ollama} getOptionLabel={o=>`${o.name} (${o.modelname})`} isOptionEqualToValue={(a,b)=>a._id===b._id} onChange={(_,o)=>{setOllama(o);if(o)setModel(o.modelname);}} renderInput={p=><TextField {...p} label="Ollama configuration"/>}/>}
     <Autocomplete fullWidth freeSolo size="small" options={provider==='Ollama'?options.ollama.map(o=>o.modelname):options.providerModels[provider]||[]} inputValue={model} value={model} onInputChange={(_,v)=>setModel(v)} onChange={(_,v)=>setModel(v||'')} disabled={busy} renderInput={p=><TextField {...p} label="Model"/>}/>
    </Stack>
    <Box sx={{minHeight:260,maxHeight:600,overflow:'auto',pr:1}}>{!messages.length&&<Typography color="text.secondary" sx={{py:4}}>{selected?'No questions yet.':'Select or upload a document.'}</Typography>}<AvatarTranscript messages={messages} onReplay={replay}/></Box>
    <AvatarQuestion onAsk={ask} busy={busy||uploading||loading} enabled={!!selected&&!!model&&(provider!=='Ollama'||!!ollama)}/>
   </Stack>
  </Box>
  <Snackbar open={!!notice} autoHideDuration={7000} onClose={()=>setNotice(null)} anchorOrigin={{vertical:'top',horizontal:'center'}}><Alert severity={notice?.severity||'info'} variant="filled" onClose={()=>setNotice(null)} sx={{maxWidth:640,whiteSpace:'normal'}}>{notice?.message}</Alert></Snackbar>
  <Dialog open={help} onClose={()=>setHelp(false)} maxWidth="sm" fullWidth><DialogTitle>Document avatar</DialogTitle><DialogContent><Typography paragraph>Documents and avatar photos are private to your account and institution. Files are stored in the selected AWS bucket. Your existing profile photo is used if no avatar photo has been uploaded.</Typography><Typography paragraph>Answers contain only verified quotations from the uploaded document, with page or slide references. The selected AI provider receives the question and relevant text excerpts, not your photo. No web search is used. Scanned images without searchable text need OCR before upload.</Typography><Typography paragraph>HeyGen creates actual talking-photo videos from your photo and the verified answer after you confirm permission. Generation consumes HeyGen credits and may take several minutes. Completed clips are reused on replay. Configure the API key, default voice and avatar model in Settings > HeyGen configuration. This is rendered video, not live streaming or a browser mouth overlay. The text answer remains available if rendering fails. Microphone dictation may use your browser's speech service.</Typography></DialogContent><DialogActions><Button onClick={()=>setHelp(false)}>Close</Button></DialogActions></Dialog>
 </Box>;
}
export default function NepLmsDocumentAvatarPage(){return <MenuPageShell title="Document avatar"><Workspace/></MenuPageShell>;}
