import React,{useEffect,useMemo,useState} from "react";
import {Accordion,AccordionDetails,AccordionSummary,ListItemButton,ListItemText,Typography} from "@mui/material";
import {ExpandMore} from "@mui/icons-material";
import ep1 from "../api/ep1";
import global1,{persistGlobalSession} from "./global1";

export default function TemporaryAccessMenu({open=true}){
  const [rows,setRows]=useState([]);
  const token=global1.token;
  useEffect(()=>{
    if(!token)return;
    const controller=new AbortController();
    const refresh=()=>ep1.get("/api/v2/temporary-access/active",{signal:controller.signal,headers:{Authorization:`Bearer ${token}`}}).then(({data})=>setRows(data)).catch(()=>{if(!controller.signal.aborted)setRows([]);});
    refresh();
    const timer=setInterval(refresh,30000);
    window.addEventListener("focus",refresh);
    return ()=>{controller.abort();clearInterval(timer);window.removeEventListener("focus",refresh);};
  },[token]);
  const groups=useMemo(()=>{
    const result=new Map();
    for(const row of rows){
      if(!result.has(row.group))result.set(row.group,new Map());
      for(const page of row.pages)result.get(row.group).set(page.path,page.title);
    }
    return [...result];
  },[rows]);
  if(!token||!open||String(global1.subscriptiondeactivated).toLowerCase()==="yes")return null;
  const link=(path,title)=><ListItemButton key={path} component="a" href={path} onClick={()=>persistGlobalSession()}><ListItemText primary={title} primaryTypographyProps={{fontSize:14,whiteSpace:"normal"}}/></ListItemButton>;
  return <Accordion disableGutters><AccordionSummary expandIcon={<ExpandMore/>}><Typography fontSize={14}>Additional Access</Typography></AccordionSummary>
    <AccordionDetails sx={{p:0}}>
      {link("/temporary-access-request","Request access")}
      {link("/temporary-access-approvals","Review requests")}
      {/^all$/i.test(global1.role||"")&&link("/temporary-access-workflow","Approval workflow")}
      {groups.map(([group,pages])=><Accordion key={group} disableGutters><AccordionSummary expandIcon={<ExpandMore/>}><Typography fontSize={14}>{group}</Typography></AccordionSummary><AccordionDetails sx={{p:0}}>{[...pages].map(([path,title])=>link(path,title))}</AccordionDetails></Accordion>)}
    </AccordionDetails>
  </Accordion>;
}
