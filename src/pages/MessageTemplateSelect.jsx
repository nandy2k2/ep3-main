import React,{memo,useCallback,useEffect,useState} from 'react';
import {Alert,Autocomplete,Box,Dialog,DialogContent,DialogTitle,IconButton,LinearProgress,Snackbar,TextField} from '@mui/material';
import {Close} from '@mui/icons-material';
import ep1 from '../api/ep1';
import global1 from './global1';
const add={_id:'__add_message_template',name:'Add new template'};
export default memo(function MessageTemplateSelect({onSelect,disabled=false}){
  const mode='email';
  const [rows,setRows]=useState([]),[selected,setSelected]=useState(null),[busy,setBusy]=useState(false),[open,setOpen]=useState(false),[error,setError]=useState('');
  const load=useCallback(async signal=>{
    setBusy(true);
    try{
      const response=await ep1.get('/api/v2/message-templates',{params:{mode},headers:{Authorization:`Bearer ${global1.token}`},signal});
      if(!signal?.aborted)setRows((response.data.data||[]).filter(row=>row.mode===mode));
    }catch(error){if(!signal?.aborted)setError(error.response?.data?.message||error.message);}
    finally{if(!signal?.aborted)setBusy(false);}
  },[mode]);
  useEffect(()=>{const controller=new AbortController();setSelected(null);load(controller.signal);return()=>controller.abort();},[load]);
  const close=()=>{setOpen(false);load();};
  return <>
    <Autocomplete fullWidth options={[add,...rows]} value={selected} disabled={disabled} loading={busy} getOptionLabel={row=>row.name||''} isOptionEqualToValue={(a,b)=>a._id===b._id} onChange={(_,row)=>{
      if(row?._id===add._id){setOpen(true);return;}
      setSelected(row);if(row)onSelect(row);
    }} renderInput={params=><TextField {...params} label="Email message template"/>}/>
    <Dialog open={open} onClose={close} fullWidth maxWidth="lg"><DialogTitle sx={{fontSize:'20px !important'}}>Templates<IconButton title="Close templates" sx={{float:'right'}} onClick={close}><Close/></IconButton></DialogTitle><DialogContent>{busy&&<LinearProgress/>}{open&&<Box component="iframe" title="Add message template" src="/message-templates?embedded=1" sx={{border:0,width:'100%',height:'70vh'}}/>}</DialogContent></Dialog>
    <Snackbar open={!!error} autoHideDuration={6000} anchorOrigin={{vertical:'top',horizontal:'center'}} onClose={()=>setError('')}><Alert variant="filled" severity="error" onClose={()=>setError('')}>{error}</Alert></Snackbar>
  </>;
});
