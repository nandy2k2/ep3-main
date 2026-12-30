import ep1 from "../api/ep1";
import global1 from "../pages/global1";
import { movedRule } from "./movedPages";

let cache;
export function invalidateEffectiveMenu() { cache = null; window.dispatchEvent(new Event('campus-menu-access-updated')); }
export function loadEffectiveMenu(){
  if(String(global1.role||'').trim().toLowerCase()==='sysadmin')return Promise.resolve([]);
  const key=JSON.stringify([global1.colid,global1.role,global1.user,global1.token]);
  if(cache?.key===key&&(cache.pending||Date.now()-cache.time<10000))return cache.promise;
  const entry={key,pending:true,time:Date.now()};
  entry.promise=ep1.get("/api/v2/menu-access",{
    params:{colid:global1.colid,effective:"1"},
    headers:{Authorization:`Bearer ${global1.token}`}
  }).then(({data})=>{
    entry.pending=false;entry.time=Date.now();
    const rules=(data?.data||[]).map(movedRule);
    if(data?.order?.length)rules.menuOrder=data.order; // arranged in User management dashboard > role > Menu order
    return rules;
  }).catch(error=>{
    if(cache===entry)cache=null;
    throw error;
  });
  cache=entry;
  return entry.promise;
}
