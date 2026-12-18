import React,{memo,useEffect,useState} from 'react';
import {Alert,Box,Button,FormControlLabel,LinearProgress,Paper,Snackbar,Stack,Switch,TextField,Typography} from '@mui/material';
import {Save} from '@mui/icons-material';
import MenuPageShell from './MenuPageShell';
import global1 from './global1';
import ep1 from '../api/ep1';
import {UiText} from '../localization/Localized';
const path='/api/v2/ui-language/configuration',auth=()=>({headers:{Authorization:`Bearer ${global1.token}`}});
const Editor=memo(function Editor({initial,onSave}){
 const [key,setKey]=useState(''),[active,setActive]=useState(initial.active==='Yes'),[busy,setBusy]=useState(false),[notice,setNotice]=useState(null);
 const save=async()=>{setBusy(true);try{const {data}=await ep1.put(path,{active:active?'Yes':'No',...(key.trim()?{apikey:key.trim()}:{})},auth());setKey('');setNotice({severity:'success',text:'Configuration saved'});onSave(data);}catch(e){setNotice({severity:'error',text:e.response?.data?.message||'Unable to save configuration'});}finally{setBusy(false);}};
 return <Stack spacing={2}>{busy&&<LinearProgress/>}<Typography><UiText text={initial.hasKey?'An API key is saved. Leave the field blank to keep it.':'No API key is saved.'}/></Typography><TextField label={<UiText text="Google Cloud Translation API key"/>} type="password" autoComplete="new-password" value={key} onChange={e=>setKey(e.target.value)} disabled={busy} inputProps={{maxLength:4096}}/><FormControlLabel control={<Switch checked={active} disabled={busy} onChange={(_,value)=>setActive(value)}/>} label={<UiText text="Active"/>}/><Button startIcon={<Save/>} variant="contained" sx={{alignSelf:'flex-start'}} disabled={busy||active&&!initial.hasKey&&!key.trim()} onClick={save}><UiText text="Save"/></Button><Snackbar open={!!notice} autoHideDuration={7000} onClose={()=>setNotice(null)} anchorOrigin={{vertical:'top',horizontal:'center'}}><Alert variant="filled" severity={notice?.severity||'info'} onClose={()=>setNotice(null)}><UiText text={notice?.text||''}/></Alert></Snackbar></Stack>;
});
export default function GoogleTranslationConfigurationPage(){
 const [data,setData]=useState(null),[error,setError]=useState('');
 useEffect(()=>{const controller=new AbortController();ep1.get(path,{...auth(),signal:controller.signal}).then(({data})=>setData(data)).catch(e=>{if(!controller.signal.aborted)setError(e.response?.data?.message||'Unable to load configuration');});return()=>controller.abort();},[]);
 return <MenuPageShell title="Google Translation configuration"><Box sx={{p:3,maxWidth:850}}><Stack spacing={2}><Typography variant="h5"><UiText text="Google Translation configuration"/></Typography><Alert severity="info"><UiText text="This key is used only for your institution after login. Login pages use built-in translations only. Additional translation is optional for each user."/></Alert><Typography><UiText text="Enable Cloud Translation API and billing in your Google Cloud project. Restrict the key to Cloud Translation API and configure usage quotas. The saved key is encrypted and is never returned to the browser."/></Typography>{error?<Alert severity="error">{error}</Alert>:data?<Paper variant="outlined" sx={{p:2}}><Editor initial={data} onSave={setData}/></Paper>:<LinearProgress/>}</Stack></Box></MenuPageShell>;
}
