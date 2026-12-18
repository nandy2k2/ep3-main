/* localized enum labels */
/* localized report labels */
import {UiText} from '../localization/Localized';
import React,{memo,useEffect,useState} from 'react';
import {Alert,Autocomplete,Button,Grid,MenuItem,Stack,TextField} from '@mui/material';
import {AutoAwesome,Image,Refresh,VideoLibrary} from '@mui/icons-material';
import ep1 from '../api/ep1';
import global1 from './global1';

const NepLmsRemedialGenerationControls=memo(function NepLmsRemedialGenerationControls({busy,hasSelection,onGenerate}){
 const [provider,setProvider]=useState('Gemini'),[model,setModel]=useState('Automatic'),[prompt,setPrompt]=useState(''),[models,setModels]=useState([]),[loading,setLoading]=useState(false),[modelError,setModelError]=useState(''),[refresh,setRefresh]=useState(0);
 useEffect(()=>{
  if(provider!=='Gemini')return;
  const controller=new AbortController();setLoading(true);setModelError('');
  ep1.get('/api/v2/neplms/remedial/models',{params:{colid:global1.colid},headers:{Authorization:`Bearer ${global1.token}`},signal:controller.signal}).then(({data})=>{setModels(data.models||[]);}).catch(error=>{if(!controller.signal.aborted)setModelError(error.response?.data?.message||'Unable to load Gemini models.');}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});
  return()=>controller.abort();
 },[provider,refresh]);
 const generate=(mode,graphics=false)=>onGenerate(mode,{provider,model:provider==='Gemini'&&model.trim()!=='Automatic'?model.trim():'',additionalprompt:prompt.trim(),graphics});
 return <Stack spacing={2}>
  <Grid container spacing={2}>
   <Grid item xs={12} md={3}><TextField fullWidth select size="small" label={<UiText text="AI provider"/>}  value={provider} disabled={busy} onChange={e=>setProvider(e.target.value)}>{['Gemini','ChatGPT','Claude'].map(value=><MenuItem key={value} value={value}><UiText text={value}/></MenuItem>)}</TextField></Grid>
   {provider==='Gemini'&&<Grid item xs={12} md={7}><Autocomplete freeSolo options={['Automatic',...models]} inputValue={model} value={model} loading={loading} disabled={busy} onInputChange={(_,value,reason)=>{if(reason==='input'||reason==='clear')setModel(value);}} onChange={(_,value)=>setModel(value||'Automatic')} renderInput={params=><TextField {...params} size="small" label={<UiText text="Gemini model"/>} />}/></Grid>}
   {provider==='Gemini'&&<Grid item xs={12} md={2}><Button startIcon={<Refresh/>} disabled={busy||loading} onClick={()=>setRefresh(value=>value+1)}><UiText text="Refresh models"/></Button></Grid>}
   <Grid item xs={12}><TextField fullWidth multiline minRows={3} label={<UiText text="Additional prompt (optional)"/>}  value={prompt} disabled={busy} inputProps={{maxLength:6000}} onChange={e=>setPrompt(e.target.value)}/></Grid>
  </Grid>
  {provider==='Gemini'&&modelError&&<Alert severity="warning"><UiText text={modelError}/></Alert>}
  <Stack direction={{xs:'column',sm:'row'}} spacing={1} useFlexGap flexWrap="wrap">
   <Button startIcon={<VideoLibrary/>} variant="contained" disabled={busy||!hasSelection} onClick={()=>generate('videos')}><UiText text="Remedial videos"/></Button>
   <Button startIcon={<AutoAwesome/>} variant="contained" color="secondary" disabled={busy||!hasSelection} onClick={()=>generate('material')}><UiText text="Course Material"/></Button>
   <Button startIcon={<Image/>} variant="contained" color="success" disabled={busy||!hasSelection} onClick={()=>generate('material',true)}><UiText text="Course Material with More Graphics"/></Button>
  </Stack>
 </Stack>;
});
export default NepLmsRemedialGenerationControls;
