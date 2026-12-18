import React,{memo,useState} from 'react';
import {Autocomplete,Button,Dialog,DialogContent,DialogTitle,Grid,IconButton,Stack,TextField,Typography} from '@mui/material';
import {Close,Check} from '@mui/icons-material';
const add={add:true,label:'+ Add examroll entry'};
export function s1NextFilters(previous,field,value,rows){
 const next={...previous,[field]:value};
 if(field==='academicyear')for(const key of ['exam','examcode','program','programcode','semester','section'])next[key]='';
 const candidates=rows.filter(row=>(!next.academicyear||row.academicyear===next.academicyear));
 const only=(list,key)=>{const values=[...new Set(list.map(row=>row[key]).filter(Boolean))];return values.length===1?values[0]:'';};
 if(field==='exam'){next.examcode=only(candidates.filter(row=>row.exam===value),'examcode');next.program='';next.programcode='';}
 if(field==='examcode'){next.exam=only(candidates.filter(row=>row.examcode===value),'exam');next.program='';next.programcode='';}
 const inExam=candidates.filter(row=>!next.examcode||row.examcode===next.examcode);
 if(field==='program')next.programcode=only(inExam.filter(row=>row.program===value),'programcode');
 if(field==='programcode')next.program=only(inExam.filter(row=>row.programcode===value),'program');
 return next;
}
export const S1Filter=memo(function S1Filter({label,value,options,onChange,onSourceClosed}){
 const [open,setOpen]=useState(false);
 const close=()=>{setOpen(false);onSourceClosed();};
 return <><Autocomplete options={[add,...options]} value={value||null} filterOptions={(rows,{inputValue})=>[add,...rows.filter(row=>typeof row==='string'&&row.toLowerCase().includes(inputValue.toLowerCase()))]} getOptionLabel={row=>typeof row==='string'?row:row.label} isOptionEqualToValue={(a,b)=>a===b} onChange={(_,row)=>row?.add?setOpen(true):onChange(row||'')} renderInput={params=><TextField {...params} label={label}/>}/><Dialog open={open} onClose={close} maxWidth="xl" fullWidth><DialogTitle>Add examroll entry<IconButton title="Close source" onClick={close} sx={{float:'right'}}><Close/></IconButton></DialogTitle><DialogContent sx={{p:0,height:'80vh'}}><iframe title="Examroll source" src="/examroll?embedded=1" style={{width:'100%',height:'100%',border:0}}/></DialogContent></Dialog></>;
});
export const S1PrintOptions=memo(function S1PrintOptions({onApply}){
 const [draft,setDraft]=useState({school:'',website:'',email:'',phone:'',examtype:'',note:''});
 return <Stack spacing={2} sx={{mb:2}}><Typography variant="h6">S1 print details</Typography><Grid container spacing={2}>{[['school','School / institution heading'],['examtype','Exam type override'],['website','Website'],['email','Contact email'],['phone','Contact phone'],['note','Important note (optional)']].map(([field,label])=><Grid item xs={12} md={field==='note'?12:4} key={field}><TextField fullWidth size="small" label={label} value={draft[field]} multiline={field==='note'} inputProps={{maxLength:field==='note'?300:200}} onChange={event=>setDraft(previous=>({...previous,[field]:event.target.value}))}/></Grid>)}</Grid><Button startIcon={<Check/>} variant="outlined" sx={{alignSelf:'flex-start'}} onClick={()=>onApply({...draft})}>Apply print details</Button></Stack>;
});
