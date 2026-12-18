import React,{useEffect,useState} from 'react';
import {MenuItem,TextField,Snackbar,Alert} from '@mui/material';
import {useTranslation} from 'react-i18next';
import ep1 from '../api/ep1';
import global1 from '../pages/global1';
import {i18n,languages,setLanguage,translateUi,chooseLoginLanguage} from './index';
import AdditionalTranslation from './AdditionalTranslation';
import {setAdditionalTranslation} from './cloud';
export default function LanguageSelect({login=false}){
 useTranslation(undefined,{i18n});const [error,setError]=useState('');
 useEffect(()=>{if(login)setAdditionalTranslation(false);},[login]);
 const change=async event=>{
  const language=event.target.value;await setLanguage(language);
  if(login)chooseLoginLanguage(language);
  else if(global1.token)try{await ep1.put('/api/v2/ui-language',{language},{headers:{Authorization:`Bearer ${global1.token}`},timeout:5000});}catch{setError('Language saved on this device. Account preference could not be saved.');}
 };
 return <><TextField select size="small" label={translateUi('Language')} value={i18n.language} onChange={change} sx={{minWidth:112,maxWidth:150,m:0.5,backgroundColor:'#fff',borderRadius:1,'& .MuiInputBase-root':{color:'#202124'},'& .MuiInputLabel-root':{color:'#444'}}}>{languages.map(([code,label])=><MenuItem key={code} value={code}>{label}</MenuItem>)}</TextField>{!login&&<AdditionalTranslation/>}<Snackbar open={!!error} autoHideDuration={7000} onClose={()=>setError('')} anchorOrigin={{vertical:'top',horizontal:'center'}}><Alert severity="warning" variant="filled" onClose={()=>setError('')}>{error}</Alert></Snackbar></>;
}
