import React,{useEffect,useState} from 'react';
import {createPortal} from 'react-dom';
import {useLocation} from 'react-router-dom';
import LanguageSelect from './LanguageSelect';
import global1 from '../pages/global1';
import {isLoginSurface} from './loginSurface';
export default function LanguageHost(){
 const location=useLocation(),[host,setHost]=useState(null);
 useEffect(()=>{
  if(!global1.token||isLoginSurface()||new URLSearchParams(location.search).get('embedded')==='1')return;
  const mount=document.createElement('div');mount.style.cssText='display:flex;align-items:center;flex:0 0 auto';mount.dataset.languageHost='true';let frame;
  const find=()=>{frame=null;const toolbar=[...document.querySelectorAll('.MuiAppBar-root .MuiToolbar-root')].find(node=>node.getBoundingClientRect().width>0&&getComputedStyle(node).display!=='none'&&getComputedStyle(node.closest('.MuiAppBar-root')).display!=='none');if(toolbar&&mount.parentElement!==toolbar){toolbar.appendChild(mount);setHost(mount);}else if(!toolbar&&mount.isConnected){mount.remove();setHost(null);}};
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(find);};const observer=new MutationObserver(schedule);observer.observe(document.body,{childList:true,subtree:true});find();
  return()=>{observer.disconnect();if(frame)cancelAnimationFrame(frame);mount.remove();setHost(null);};
 },[location.pathname,location.search]);
 return host?createPortal(<LanguageSelect/>,host):null;
}
