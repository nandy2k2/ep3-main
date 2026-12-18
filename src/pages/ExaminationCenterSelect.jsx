import React,{memo,useEffect,useRef,useState} from 'react';
import {Alert,Autocomplete,Dialog,DialogContent,DialogTitle,IconButton,Snackbar,TextField} from '@mui/material';
import {Close} from '@mui/icons-material';
import ep1 from '../api/ep1';
import global1 from './global1';
const add={_id:'__add',centername:'+ Add examination center'};
const ExaminationCenterSelect=memo(function ExaminationCenterSelect({value,onChange,disabled,pagePath='/conduct-exam-hall-ticket-2b'}){
 const [rows,setRows]=useState([]),[busy,setBusy]=useState(false),[open,setOpen]=useState(false),[refresh,setRefresh]=useState(0),[notice,setNotice]=useState('');
 const latest=useRef({value,onChange});latest.current={value,onChange};
 useEffect(()=>{const controller=new AbortController();setBusy(true);ep1.get('/api/v2/conductexam/examination-centers/choices',{params:{page:pagePath},headers:{Authorization:`Bearer ${global1.token}`},signal:controller.signal}).then(({data})=>{if(controller.signal.aborted)return;setRows(data.rows||[]);if(latest.current.value){const current=(data.rows||[]).find(row=>row._id===latest.current.value._id);latest.current.onChange(current||null);}}).catch(error=>{if(!controller.signal.aborted)setNotice(error.response?.data?.message||error.message);}).finally(()=>{if(!controller.signal.aborted)setBusy(false);});return()=>controller.abort();},[refresh,pagePath]);
 const close=()=>{setOpen(false);setRefresh(number=>number+1);};
 return <><Autocomplete fullWidth options={[add,...rows]} value={value} loading={busy} disabled={disabled} isOptionEqualToValue={(a,b)=>a._id===b._id} getOptionLabel={row=>row._id==='__add'?row.centername:`${row.centername} (${row.centercode})`} filterOptions={(options,{inputValue})=>[add,...options.filter(row=>row._id!=='__add'&&`${row.centername} ${row.centercode} ${row.institution}`.toLowerCase().includes(inputValue.toLowerCase()))]} onChange={(_,row)=>{if(row?._id==='__add'){setOpen(true);return;}onChange(row);}} renderInput={p=><TextField {...p} label="Examination center" required/>}/>
 <Dialog open={open} fullWidth maxWidth="xl" onClose={close}><DialogTitle>Examination center master<IconButton title="Close center master" sx={{float:'right'}} onClick={close}><Close/></IconButton></DialogTitle><DialogContent sx={{p:0,height:'80vh'}}><iframe title="Examination center master" src="/conduct-exam-examination-center-master?embedded=1" style={{border:0,width:'100%',height:'100%'}}/></DialogContent></Dialog>
 <Snackbar open={!!notice} autoHideDuration={8000} anchorOrigin={{vertical:'top',horizontal:'center'}} onClose={()=>setNotice('')}><Alert variant="filled" severity="error" onClose={()=>setNotice('')}>{notice}</Alert></Snackbar></>;
});
export default ExaminationCenterSelect;
