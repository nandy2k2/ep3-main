import {useCallback,useEffect,useState} from "react";
import ep1 from "../api/ep1";
import global1 from "./global1";
export default function useSemesterMaster(enabled=true){
 const [semesters,setSemesters]=useState([]);
 const load=useCallback(()=>{
  if(!enabled)return;
  return ep1.get("/api/v2/academic-configuration/master/semester",{params:{colid:global1.colid}})
   .then(({data})=>setSemesters((data.data||[]).filter(row=>row.status!=="Inactive").map(row=>row.semester).filter(Boolean).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}))))
   .catch(()=>setSemesters([]));
 },[enabled]);
 useEffect(()=>{load();window.addEventListener("focus",load);return()=>window.removeEventListener("focus",load);},[load]);
 return semesters;
}
