import React,{memo,useEffect,useRef,useState} from 'react';
import {Box,Button,CircularProgress,Grid,MenuItem,TextField} from '@mui/material';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
const models=['gemini-2.5-flash','gemini-2.5-flash-lite','gemini-2.0-flash','gemini-2.0-flash-lite','gemini-1.5-flash'];
export default memo(function CentralAiHelpComposer({model,initialModel,initialPassword='',onModelChange,onSend,onNew,prefill,compact=false,loading=false,hasConversation=false}){
 const [query,setQuery]=useState(''),[password,setPassword]=useState(initialPassword);
 const input=useRef(null),modelChanged=model!==initialModel;
 useEffect(()=>{if(!compact)return;const timer=setTimeout(()=>input.current?.focus(),250);return()=>clearTimeout(timer);},[compact]);
 useEffect(()=>{if(prefill){setQuery(prefill.text);input.current?.focus();}},[prefill]);
 const send=async()=>{
  if(loading||!query.trim())return;
  const sent=query;
  const saved=await onSend({query:sent,model,password});
  // A response must not erase a different message composed while it was pending.
  if(saved)setQuery(current=>current===sent?'':current);
 };
 return <Box sx={{borderTop:'1px solid #e5e7eb',bgcolor:'#fff',p:1.5}}><Grid container spacing={1.2} alignItems="flex-end"><Grid item xs={12} md={6}><TextField fullWidth multiline inputRef={input} minRows={2} maxRows={compact?3:5} label="Type a message" value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();send();}}} placeholder="Example: What is the admission cancellation workflow?"/></Grid><Grid item xs={12} sm={6} md={2.2}><TextField select fullWidth size="small" label="Gemini model" value={model} onChange={e=>onModelChange(e.target.value)}>{models.map(item=><MenuItem key={item} value={item}>{item}</MenuItem>)}</TextField></Grid>{modelChanged&&<Grid item xs={12} sm={6} md={2}><TextField fullWidth size="small" type="password" label="Password" value={password} onChange={e=>setPassword(e.target.value)} helperText="Required for model change"/></Grid>}<Grid item xs={12} sm={6} md={modelChanged?0.9:1.9}><Button fullWidth variant="contained" sx={{minHeight:42}} startIcon={loading?<CircularProgress color="inherit" size={18}/>:<PlayArrowIcon/>} disabled={loading||!query.trim()} onClick={send}>{loading?'...':'Send'}</Button></Grid><Grid item xs={12} sm={6} md={0.9}><Button fullWidth variant="outlined" sx={{minHeight:42}} startIcon={<RestartAltIcon/>} disabled={loading||!hasConversation} onClick={()=>{setQuery('');onNew();}}>New</Button></Grid></Grid></Box>;
});
