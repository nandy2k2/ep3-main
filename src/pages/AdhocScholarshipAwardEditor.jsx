import React,{forwardRef,memo,useImperativeHandle,useRef,useState} from 'react';
import {Stack} from '@mui/material';
import AdhocScholarshipTerms from './AdhocScholarshipTerms';
import AdhocScholarshipFeeGrid from './AdhocScholarshipFeeGrid';
const AdhocScholarshipAwardEditor=memo(forwardRef(function AdhocScholarshipAwardEditor({rows,busy,onSelection},ref){
 const terms=useRef(null),grid=useRef(null),[rule,setRule]=useState({valuetype:'Amount',percentage:''});
 useImperativeHandle(ref,()=>({getTerms:()=>terms.current.getTerms(),getSelections:()=>grid.current.getSelections()}),[]);
 return <Stack spacing={2}><AdhocScholarshipTerms ref={terms} disabled={busy} onRuleChange={setRule}/><AdhocScholarshipFeeGrid ref={grid} rows={rows} busy={busy} rule={rule} onSelection={onSelection}/></Stack>;
}));
export default AdhocScholarshipAwardEditor;
