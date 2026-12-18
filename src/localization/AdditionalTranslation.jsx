import React,{useState} from 'react';
import {Alert,Button,Dialog,DialogActions,DialogContent,DialogTitle,FormControlLabel,Switch,Tooltip,Typography,Snackbar} from '@mui/material';
import {useTranslation} from 'react-i18next';
import ep1 from '../api/ep1';
import global1 from '../pages/global1';
import {i18n,translateUi} from './index';
import {useAdditionalTranslation,setAdditionalTranslation,clearTranslationError} from './cloud';
import {isLoginSurface} from './loginSurface';
export default function AdditionalTranslation({login=false}){
 useTranslation(undefined,{i18n});const state=useAdditionalTranslation(),[confirm,setConfirm]=useState(false),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const enable=async()=>{setBusy(true);try{
  const {data}=await ep1.get('/api/v2/ui-language/translation-status',{headers:{Authorization:`Bearer ${global1.token}`},timeout:5000});
  if(!data.configured)throw Error('Google Cloud Translation is not configured for this institution. Please contact your administrator to activate it in Settings → Google Translation configuration.');
  setAdditionalTranslation(true);setConfirm(false);
 }catch(e){setError(e.response?.data?.message||e.message);}finally{setBusy(false);}};
 if(isLoginSurface())return null;
 return <><Tooltip title={translateUi('Translate remaining interface text with Google Cloud. No record data is sent.')}>
 <FormControlLabel sx={{m:0,'& .MuiTypography-root':{fontSize:12,color:'inherit',display:{xs:'none',md:'block'}}}}
 control={<Switch size="small" inputProps={{'aria-label':translateUi('Additional translation')}} checked={state.enabled} disabled={login||!global1.token||i18n.language==='en'} onChange={(_,on)=>on?setConfirm(true):setAdditionalTranslation(false)}/>}
 label={translateUi('Additional translation')}/></Tooltip>
 <Dialog open={confirm} onClose={()=>!busy&&setConfirm(false)}><DialogTitle>{translateUi('Additional translation')}</DialogTitle><DialogContent><Typography>{translateUi('Send remaining public interface labels to Google Cloud Translation? Usage charges may apply. Student records, names, contact information, financial records and uploaded documents are not sent. This option is off by default and can be disabled at any time.')}</Typography>{error&&<Alert severity="warning">{error}</Alert>}</DialogContent><DialogActions><Button disabled={busy} onClick={()=>setConfirm(false)}>{translateUi('Cancel')}</Button><Button disabled={busy} onClick={enable}>{translateUi('Enable')}</Button></DialogActions></Dialog>
 <Snackbar open={!!state.error} autoHideDuration={10000} anchorOrigin={{vertical:'top',horizontal:'center'}} onClose={clearTranslationError}><Alert severity="warning" variant="filled" onClose={clearTranslationError}>{state.error}</Alert></Snackbar></>;
}
