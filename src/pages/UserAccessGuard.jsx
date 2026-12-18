import React,{useEffect,useState} from 'react';
import {useLocation} from 'react-router-dom';
import {Alert,LinearProgress} from '@mui/material';
import global1 from './global1';
import {loadEffectiveMenu} from '../utils/effectiveMenuAccess';
const normalize=path=>{try{return (decodeURIComponent(path).replace(/\/+$/,'')||'/').toLowerCase();}catch{return path.toLowerCase();}};
export default function UserAccessGuard({children}){
 const {pathname}=useLocation(),[state,setState]=useState({path:'',denied:false,error:false});
 const token=global1.token;
 const publicVisitor=/^\/visitor-(register|visit)\/[a-f0-9]{64}\/?$/i.test(pathname);
 const check=!publicVisitor&&!!token&&String(global1.role||'').trim().toLowerCase()!=='sysadmin'&&!['/','/login','/institution-login'].includes(pathname);
 useEffect(()=>{if(!check)return undefined;let active=true;const load=()=>loadEffectiveMenu().then(rows=>{if(active)setState({path:pathname,denied:rows.some(row=>row.userDenied&&normalize(row.path)===normalize(pathname)),error:false});}).catch(()=>{if(active)setState({path:pathname,denied:false,error:true});});load();const timer=setInterval(load,30000);return()=>{active=false;clearInterval(timer);};},[pathname,token,check]);
 if(check&&state.path!==pathname)return <LinearProgress/>;
 if(check&&state.error)return <Alert severity="error">Unable to check page access. Please refresh and try again.</Alert>;
 if(check&&state.denied)return <Alert severity="error">Access to this page has been disabled for your account.</Alert>;
 return children;
}
