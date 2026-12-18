import React,{useState} from 'react';
import {Alert,Button,Snackbar} from '@mui/material';
import {Print} from '@mui/icons-material';
import ep1 from '../api/ep1';
import global1 from './global1';
import {openPurchase2PrintWindow} from './Purchase2PrintTemplates';
import {loadPrAssignmentPrintHeader} from '../utils/purchase2PrAssignmentPrint';
export default function Purchase2BulkPrPrintButton({rows=[],label='Bulk PR Print',showCount=true,ariaLabel,size,variant}){
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 const numbers=[...new Set(rows.map(row=>row.prnumber).filter(Boolean))];
 const print=async()=>{
  const win=window.open('','_blank','width=1100,height=800');
  if(!win){setError('Allow popups to print PRs');return;}
  win.document.body.textContent='Preparing requisitions...';setBusy(true);
  try{
   const units=new Map(),requisitions=[];
   const loadRows=async(model,number)=>(await ep1.get(`/api/v2/purchase2/${model}`,{params:{colid:global1.colid,filters:JSON.stringify([{field:'prnumber',value:number}])}})).data.data||[];
   for(let index=0;index<numbers.length;index+=10){
    requisitions.push(...await Promise.all(numbers.slice(index,index+10).map(async number=>{
     const [headers,lines]=await Promise.all([loadRows('storeprrequestds2',number),loadRows('storeprrequestitemsds2',number)]);
     let header=headers.find(row=>row.prnumber===number);
     if(!header)throw Error(`PR ${number} was not found. Refresh the list.`);
     header=await loadPrAssignmentPrintHeader(header);
     if(!header.storeunit?.institutionname&&header.storeid){
      if(!units.has(header.storeid))units.set(header.storeid,ep1.get('/api/v2/purchase2/store-unit',{params:{colid:global1.colid,storeid:header.storeid}}).then(({data})=>data.data).catch(()=>null));
      const unit=await units.get(header.storeid);if(unit?.institutionname)header={...header,storeunit:unit};
     }
     return {header,items:lines.filter(row=>row.prnumber===number)};
    })));
   }
   let institution={};
   if(requisitions.some(row=>!row.header.storeunit?.institutionname)){
    institution=await ep1.get('/api/institution',{params:{colid:global1.colid}}).then(({data})=>Array.isArray(data)?data[0]:data).catch(()=>null);
    if(!institution?.institutionname&&!institution?.institution&&!institution?.nameofinstitution){const inst=await ep1.get('/api/v1/getinstitutionname',{params:{colid:global1.colid,user:global1.user,token:global1.token}});institution=inst.data?.data?.classes?.[0]||{};}
   }
   openPurchase2PrintWindow('bulkPr',{requisitions,institution},win);
  }catch(e){if(!win.closed)win.close();setError(e.response?.data?.message||e.message);}finally{setBusy(false);}
 };
 return <><Button aria-label={ariaLabel} size={size} variant={variant} startIcon={<Print/>} disabled={busy||!numbers.length} onClick={print}>{busy?'Preparing...':`${label}${showCount?` (${numbers.length})`:''}`}</Button><Snackbar open={!!error} autoHideDuration={6000} anchorOrigin={{vertical:'top',horizontal:'center'}} onClose={()=>setError('')}><Alert variant="filled" severity="error" onClose={()=>setError('')}>{error}</Alert></Snackbar></>;
}
