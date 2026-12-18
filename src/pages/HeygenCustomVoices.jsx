import React,{memo,useCallback,useEffect,useState} from 'react';
import {Alert,Autocomplete,Box,Button,Checkbox,Chip,Dialog,DialogActions,DialogContent,DialogTitle,FormControlLabel,IconButton,LinearProgress,MenuItem,Snackbar,Stack,Table,TableBody,TableCell,TableContainer,TableHead,TableRow,TextField,Typography} from '@mui/material';
import {CloudUpload,HelpOutline,Refresh,RestartAlt} from '@mui/icons-material';
import ep1 from '../api/ep1';
import global1 from './global1';
const auth=()=>({headers:{Authorization:`Bearer ${global1.token}`}});
const endpoint='/api/v2/heygen-settings/custom-voices';
const defaults={name:'',language:'',similarity:'extra_high',removeNoise:true,consent:false};
export function HeygenVoiceGuide({open,onClose}){
 return <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm"><DialogTitle sx={{fontSize:'20px !important',lineHeight:1.35}}>Custom voice guide</DialogTitle><DialogContent>
  <Box component="ol" sx={{pl:3,'& li':{mb:2}}}>
   <li>In Settings → HeyGen configuration, enter your institution API key, then choose Load voices or Upload custom voice. The key is saved securely before proceeding; no default voice is needed for this step. Voice creation also works while the avatar configuration is inactive.</li>
   <li>Prepare an MP3 or WAV of one speaker, ideally about a minute of clear speech in a quiet room. Avoid music, long pauses, echo and overlapping speakers. Only the first three minutes are used by HeyGen; this page accepts files up to 25 MB.</li>
   <li>Choose Upload custom voice. Enter a name, select the recording and listen to its preview. Leave Language blank for automatic detection, or specify a language code. Select similarity and noise removal.</li>
   <li>Confirm ownership or explicit permission and upload. The recording is sent to HeyGen to create an instant voice clone, not used as the avatar's answer audio.</li>
   <li>Use Check status until ACTIVE. Preview the voice, then choose Select voice. Click Save configuration on the main page to make it the default. Alternatively choose Workspace voices → Load voices to find an existing clone.</li>
   <li>Open NEP LMS → Document avatar and ask a question. New clips use the saved voice; old clips retain their original voice. Answers still come only from the uploaded document.</li>
  </Box>
  <Typography variant="subtitle2">If something fails</Typography><Typography paragraph variant="body2">PENDING means preparation is unfinished. FAILED needs review of the recording or provider failure reason. For an interrupted upload, retry the same file, name and options to reuse the original request. Do not repeatedly change the name and create extra clones. Creation and speech remain subject to HeyGen API permissions, capacity and account limits.</Typography>
  <Typography variant="body2"><a href="https://developers.heygen.com/docs/voices/heygen-voice-instant-clone" target="_blank" rel="noreferrer">HeyGen instant voice documentation</a></Typography>
 </DialogContent><DialogActions><Button onClick={onClose}>Close guide</Button></DialogActions></Dialog>;
}
export const CustomVoiceForm=memo(function CustomVoiceForm({busy,onUpload}){
 const [form,setForm]=useState(defaults),[file,setFile]=useState(null),[preview,setPreview]=useState('');
 useEffect(()=>{if(!file){setPreview('');return;}const url=URL.createObjectURL(file);setPreview(url);return()=>URL.revokeObjectURL(url);},[file]);
 const field=(key,value)=>setForm(f=>({...f,[key]:value}));
 return <Stack component="form" spacing={2} onSubmit={e=>{e.preventDefault();if(file&&form.name.trim()&&form.consent&&!busy)onUpload({...form,name:form.name.trim()},file);}}>
  <TextField label="Custom voice name" value={form.name} onChange={e=>field('name',e.target.value)} inputProps={{maxLength:64}} disabled={busy} required/>
  <Stack direction={{xs:'column',sm:'row'}} gap={2}><Button component="label" startIcon={<CloudUpload/>} disabled={busy} variant="outlined">Choose MP3 / WAV<input aria-label="Voice recording file" hidden type="file" accept=".mp3,.wav,audio/mpeg,audio/wav" onChange={e=>{setFile(e.target.files?.[0]||null);e.target.value='';}}/></Button>{file&&<Typography sx={{overflowWrap:'anywhere'}}>{file.name} · {(file.size/1024/1024).toFixed(2)} MB</Typography>}</Stack>
  {preview&&<Box component="audio" controls src={preview} aria-label="Recording preview" sx={{width:'100%'}}/>}
  <Stack direction={{xs:'column',sm:'row'}} gap={2}>
   <Autocomplete freeSolo fullWidth options={['en','hi','kn','bn','gu']} value={form.language} inputValue={form.language} onChange={(_,v)=>field('language',v||'')} onInputChange={(_,v)=>field('language',v)} disabled={busy} renderInput={p=><TextField {...p} label="Language code (optional)" placeholder="Auto-detect"/>}/>
   <TextField select fullWidth label="Voice similarity" value={form.similarity} onChange={e=>field('similarity',e.target.value)} disabled={busy}>{[['medium','Medium'],['high','High'],['extra_high','Extra high'],['max','Maximum']].map(([v,label])=><MenuItem key={v} value={v}>{label}</MenuItem>)}</TextField>
  </Stack>
  <FormControlLabel control={<Checkbox checked={form.removeNoise} onChange={e=>field('removeNoise',e.target.checked)} disabled={busy}/>} label="Remove background noise"/>
  <FormControlLabel control={<Checkbox checked={form.consent} onChange={e=>field('consent',e.target.checked)} disabled={busy}/>} label="This is my voice or I have explicit permission to clone it. I consent to sending this recording to HeyGen."/>
  <Stack direction="row" gap={1} flexWrap="wrap"><Button type="submit" startIcon={<CloudUpload/>} variant="contained" disabled={busy||!file||!form.name.trim()||!form.consent}>Upload and create voice</Button><Button startIcon={<RestartAlt/>} disabled={busy} onClick={()=>{setForm(defaults);setFile(null);}}>Reset recording</Button></Stack>
 </Stack>;
});
export const CustomVoiceHistory=memo(function CustomVoiceHistory({rows,onCheck,onSelect,busy}){
 return <TableContainer><Table size="small" aria-label="Custom voice uploads" sx={{'& td,& th':{whiteSpace:'normal',overflowWrap:'anywhere',verticalAlign:'top'}}}><TableHead><TableRow>{['Voice / recording','Status','Voice ID','Preview','Actions'].map(h=><TableCell key={h}>{h}</TableCell>)}</TableRow></TableHead><TableBody>{rows.map(row=><TableRow key={row._id}>
  <TableCell><Typography variant="body2" fontWeight={600}>{row.name}</Typography>{row.filename}<Typography variant="caption" component="div">{new Date(row.createdAt).toLocaleString()}</Typography></TableCell>
  <TableCell><Chip size="small" label={row.status} sx={{bgcolor:row.status==='ACTIVE'?'#e0f3e5 !important':'#edf0f2 !important',color:row.status==='ACTIVE'?'#18572c !important':'#34434b !important'}}/>{row.error&&<Typography variant="caption" color="error" component="div" sx={{mt:1}}>{row.error}</Typography>}</TableCell>
  <TableCell>{row.voiceid||'-'}</TableCell><TableCell>{row.preview?<Box component="audio" controls src={row.preview} aria-label={`Preview ${row.name}`} sx={{width:200,maxWidth:'100%'}}/>:'-'}</TableCell>
  <TableCell><Stack gap={1}><Button size="small" startIcon={<Refresh/>} disabled={busy} onClick={()=>onCheck(row)}>Check status</Button><Button size="small" disabled={busy||row.status!=='ACTIVE'} onClick={()=>onSelect({id:row.voiceid,name:row.name})}>Select voice</Button></Stack></TableCell>
 </TableRow>)}{!rows.length&&<TableRow><TableCell colSpan={5}>No custom voice uploads yet.</TableCell></TableRow>}</TableBody></Table></TableContainer>;
});
export default function HeygenCustomVoices({open,onClose,onSelect}){
 const [rows,setRows]=useState([]),[busy,setBusy]=useState(false),[progress,setProgress]=useState(null),[notice,setNotice]=useState(null),[guide,setGuide]=useState(false);
 const notify=useCallback((text,severity='error')=>setNotice({text,severity}),[]);
 const select=useCallback(voice=>{setNotice(null);onSelect(voice);},[onSelect]);
 const load=useCallback(async()=>{setBusy(true);try{const {data}=await ep1.get(endpoint,auth());setRows(data.voices||[]);}catch(e){notify(e.response?.data?.message||'Unable to load custom voices.');}finally{setBusy(false);}},[notify]);
 useEffect(()=>{if(open)load();},[open,load]);
 const upload=useCallback(async(form,file)=>{
  if(file.size>25*1024*1024){notify('Select a recording up to 25 MB.');return;}
  setBusy(true);setProgress(0);
  try{const body=new FormData();for(const [key,value] of Object.entries(form))body.append(key,String(value));body.append('file',file);
   const {data}=await ep1.post(endpoint,body,{...auth(),onUploadProgress:e=>{if(e.total)setProgress(Math.round(e.loaded/e.total*100));}});setRows(previous=>[data.voice,...previous.filter(v=>v._id!==data.voice._id)]);
   notify(data.voice.status==='Error'?data.voice.error:data.existing?'Existing voice request loaded. Check its status.':'Recording uploaded. Check status until the voice is ACTIVE.',data.voice.status==='Error'?'error':'success');
  }catch(e){notify(e.response?.data?.message||'Voice upload failed. Retry the same recording and settings.');}finally{setBusy(false);setProgress(null);}
 },[notify]);
 const check=useCallback(async(row)=>{setBusy(true);try{const {data}=await ep1.get(`${endpoint}/${row._id}`,auth());setRows(previous=>previous.map(v=>v._id===row._id?data.voice:v));notify(`Voice status: ${data.voice.status}`,data.voice.status==='FAILED'||data.voice.status==='Error'?'error':'success');}catch(e){notify(e.response?.data?.message||'Unable to check voice status.');}finally{setBusy(false);}},[notify]);
 return <><Dialog open={open} onClose={busy?undefined:onClose} fullWidth maxWidth="lg"><DialogTitle sx={{fontSize:'20px !important',lineHeight:1.35,display:'flex',alignItems:'center',justifyContent:'space-between',gap:1}}>Upload custom voice<IconButton title="Custom voice guide" onClick={()=>setGuide(true)}><HelpOutline/></IconButton></DialogTitle><DialogContent sx={{pt:'16px !important'}}>
  {busy&&<LinearProgress aria-label="Custom voice processing" sx={{mb:2}} variant={progress!==null&&progress<100?'determinate':'indeterminate'} value={progress||0}/>}
  <CustomVoiceForm busy={busy} onUpload={upload}/>
  <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{mt:4,mb:2}}><Typography variant="h6">Recent uploads (latest 100)</Typography><IconButton title="Refresh custom voices" onClick={load} disabled={busy}><Refresh/></IconButton></Stack>
  <CustomVoiceHistory rows={rows} busy={busy} onCheck={check} onSelect={select}/>
 </DialogContent><DialogActions><Button onClick={onClose} disabled={busy}>Close uploads</Button></DialogActions></Dialog>
 <HeygenVoiceGuide open={guide} onClose={()=>setGuide(false)}/>
 <Snackbar open={!!notice} autoHideDuration={8000} onClose={()=>setNotice(null)} anchorOrigin={{vertical:'top',horizontal:'center'}}><Alert variant="filled" severity={notice?.severity||'info'} onClose={()=>setNotice(null)}>{notice?.text}</Alert></Snackbar></>;
}
