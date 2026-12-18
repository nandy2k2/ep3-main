import React,{useCallback,useEffect,useRef,useState} from 'react';
import {Alert,Autocomplete,Box,Button,FormControlLabel,IconButton,InputAdornment,LinearProgress,MenuItem,Snackbar,Stack,Switch,TextField,Typography} from '@mui/material';
import {CloudUpload,HelpOutline,Save,Search,Visibility,VisibilityOff} from '@mui/icons-material';
import HeygenCustomVoices,{HeygenVoiceGuide} from './HeygenCustomVoices';
import MenuPageShell from './MenuPageShell';
import ep1 from '../api/ep1';
import global1 from './global1';
const auth=()=>({headers:{Authorization:`Bearer ${global1.token}`}});
export function HeygenSettingsEditor(){
 const keyInput=useRef(null);
 const [customOpen,setCustomOpen]=useState(false),[guideOpen,setGuideOpen]=useState(false);
 const [form,setForm]=useState({apikey:'',active:'No',voiceid:'',voicename:'',model:'heygen-avatar-6-turbo'}),[saved,setSaved]=useState(false),[visible,setVisible]=useState(false),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true),[notice,setNotice]=useState(null),[voices,setVoices]=useState([]),[query,setQuery]=useState(''),[type,setType]=useState('public'),[next,setNext]=useState('');
 useEffect(()=>{const c=new AbortController();ep1.get('/api/v2/heygen-settings',{...auth(),signal:c.signal}).then(({data})=>{if(!c.signal.aborted){setForm({...data,apikey:''});setSaved(data.hasKey);}}).catch(e=>{if(!c.signal.aborted)setNotice({text:e.response?.data?.message||'Unable to load HeyGen settings.',severity:'error'});}).finally(()=>{if(!c.signal.aborted)setLoading(false);});return()=>c.abort();},[]);
 const field=(key,value)=>setForm(f=>({...f,[key]:value}));
 const ensureKey=async()=>{
  if(form.apikey.trim()){
   await ep1.post('/api/v2/heygen-settings/key',{apikey:form.apikey.trim()},auth());
   setSaved(true);setForm(f=>({...f,apikey:''}));return true;
  }
  if(saved)return true;
  setNotice({text:'Enter your HeyGen API key first, then click Load voices or Upload custom voice. No voice selection is needed to save the key.',severity:'warning'});keyInput.current?.focus();return false;
 };
 const openUpload=async()=>{setBusy(true);try{if(await ensureKey())setCustomOpen(true);}catch(e){setNotice({text:e.response?.data?.message||'Unable to save the API key. Restart the backend if the new endpoint is unavailable.',severity:'error'});}finally{setBusy(false);}};
 const selectCustom=useCallback(voice=>{setForm(f=>({...f,voiceid:voice.id,voicename:voice.name}));setVoices(previous=>[voice,...previous.filter(v=>v.id!==voice.id)]);setCustomOpen(false);setNotice({text:'Custom voice selected. Save configuration to use it as default.',severity:'success'});},[]);
 const save=async()=>{setBusy(true);try{const {data}=await ep1.post('/api/v2/heygen-settings',form,auth());setForm({...data,apikey:''});setSaved(data.hasKey);setNotice({text:'HeyGen configuration saved.',severity:'success'});}catch(e){setNotice({text:e.response?.data?.message||'Unable to save HeyGen configuration.',severity:'error'});}finally{setBusy(false);}};
 const loadVoices=async(more=false)=>{setBusy(true);try{if(!await ensureKey())return;const {data}=await ep1.get('/api/v2/heygen-settings/voices',{...auth(),params:{type,query,token:more?next:''}});setVoices(previous=>more?[...new Map([...previous,...data.voices].map(v=>[v.id,v])).values()]:data.voices);setNext(data.next||'');setNotice({text:`${data.voices.length} active voices loaded.`,severity:'success'});}catch(e){setNotice({text:e.response?.data?.message||'Unable to load HeyGen voices.',severity:'error'});}finally{setBusy(false);}};
 return <Box sx={{p:{xs:2,md:3},maxWidth:1000}}><Stack direction="row" alignItems="center" gap={2} flexWrap="wrap" sx={{mb:2}}><Typography variant="h5" sx={{flex:1}}>HeyGen configuration</Typography><Button startIcon={<CloudUpload/>} onClick={openUpload} disabled={loading||busy}>Upload custom voice</Button><Button startIcon={<HelpOutline/>} onClick={()=>setGuideOpen(true)}>Voice guide</Button></Stack>{(loading||busy)&&<LinearProgress sx={{mb:2}}/>}
  <Stack spacing={3}>
   <TextField inputRef={keyInput} label={saved?'Replace API key':'API key'} type={visible?'text':'password'} value={form.apikey} disabled={loading||busy} onChange={e=>field('apikey',e.target.value)} autoComplete="new-password" helperText={saved?'A key is saved. Leave blank to keep it.':'Enter your HeyGen API key.'} InputProps={{endAdornment:<InputAdornment position="end"><IconButton title={visible?'Hide API key':'Show entered API key'} onClick={()=>setVisible(v=>!v)}>{visible?<VisibilityOff/>:<Visibility/>}</IconButton></InputAdornment>}}/>
   <Stack direction={{xs:'column',sm:'row'}} gap={2}><TextField select fullWidth label="Avatar model" value={form.model} onChange={e=>field('model',e.target.value)} disabled={busy||loading}><MenuItem value="heygen-avatar-6-turbo">Avatar 6 Turbo</MenuItem><MenuItem value="heygen-avatar-6">Avatar 6</MenuItem></TextField><FormControlLabel label="Active" control={<Switch checked={form.active==='Yes'} onChange={e=>field('active',e.target.checked?'Yes':'No')} disabled={busy||loading}/>}/></Stack>
   <Stack direction={{xs:'column',sm:'row'}} gap={2}><TextField select label="Voice library" value={type} onChange={e=>{setType(e.target.value);setVoices([]);setNext('');}} sx={{minWidth:170}}><MenuItem value="public">Public voices</MenuItem><MenuItem value="private">Workspace voices</MenuItem></TextField><TextField label="Search voices" value={query} onChange={e=>setQuery(e.target.value)} disabled={type==='private'} fullWidth/><Button startIcon={<Search/>} onClick={()=>loadVoices()} disabled={busy||loading} sx={{whiteSpace:'nowrap',minWidth:140}}>Load voices</Button></Stack>
   <Autocomplete options={voices} getOptionLabel={v=>`${v.name} (${v.language||v.id})`} isOptionEqualToValue={(a,b)=>a.id===b.id} value={voices.find(v=>v.id===form.voiceid)||null} onChange={(_,v)=>{if(v)setForm(f=>({...f,voiceid:v.id,voicename:v.name}));}} renderInput={p=><TextField {...p} label="Select default HeyGen voice"/>}/>
   {next&&<Button onClick={()=>loadVoices(true)} disabled={busy}>Load more voices</Button>}
   <TextField label="Default voice ID" value={form.voiceid} onChange={e=>{field('voiceid',e.target.value);field('voicename','');}} disabled={busy||loading}/>
   <Box><Button variant="contained" startIcon={<Save/>} onClick={save} disabled={busy||loading}>Save configuration</Button></Box>
  </Stack>
  <Snackbar open={!!notice} autoHideDuration={7000} onClose={()=>setNotice(null)} anchorOrigin={{vertical:'top',horizontal:'center'}}><Alert variant="filled" severity={notice?.severity||'info'} onClose={()=>setNotice(null)}>{notice?.text}</Alert></Snackbar>
  <HeygenCustomVoices open={customOpen} onClose={()=>setCustomOpen(false)} onSelect={selectCustom}/><HeygenVoiceGuide open={guideOpen} onClose={()=>setGuideOpen(false)}/>
 </Box>;
}
export default function HeygenSettingsPage(){return <MenuPageShell title="HeyGen configuration"><HeygenSettingsEditor/></MenuPageShell>;}
