import React,{forwardRef,memo,useImperativeHandle,useState} from 'react';
import {MenuItem,Stack,TextField} from '@mui/material';

const AdhocScholarshipTerms=memo(forwardRef(function AdhocScholarshipTerms({onRuleChange,disabled},ref){
  const [name,setName]=useState(''),[type,setType]=useState('Amount'),[percentage,setPercentage]=useState('');
  useImperativeHandle(ref,()=>({getTerms:()=>({scholarshipname:name.trim(),valuetype:type,...(type==='Percentage'?{percentage}: {})})}),[name,type,percentage]);
  return <Stack direction={{xs:'column',md:'row'}} spacing={2}>
    <TextField label="Scholarship name" required value={name} disabled={disabled} inputProps={{maxLength:250}} onChange={e=>setName(e.target.value)} sx={{flex:1}}/>
    <TextField select label="Value type" value={type} disabled={disabled} onChange={e=>{setType(e.target.value);onRuleChange({valuetype:e.target.value,percentage});}} sx={{minWidth:180}}><MenuItem value="Amount">Amount</MenuItem><MenuItem value="Percentage">Percentage</MenuItem></TextField>
    {type==='Percentage'&&<TextField label="Scholarship percentage" type="number" required value={percentage} disabled={disabled} inputProps={{min:0,max:100,step:'any'}} onChange={e=>{setPercentage(e.target.value);onRuleChange({valuetype:type,percentage:e.target.value});}}/>}
  </Stack>;
}));
export default AdhocScholarshipTerms;
