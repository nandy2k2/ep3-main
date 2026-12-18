import {useSyncExternalStore} from 'react';
import global1 from '../pages/global1';
import catalog from './catalog.json';
import {isLoginSurface} from './loginSurface';
let state={enabled:false,pending:0,error:'',revision:0},timer,generation=0,consentIdentity='';
const listeners=new Set(),cache=new Map(),queue=new Map(),failed=new Set(),controllers=new Set(),inFlight=new Set();
const scope=()=>`${global1.colid}:${global1.user||global1.email}`;
const emit=patch=>{state={...state,...patch,revision:state.revision+1};listeners.forEach(listener=>listener());};
const subscribe=listener=>{listeners.add(listener);return()=>listeners.delete(listener);};
export const useAdditionalTranslation=()=>useSyncExternalStore(subscribe,()=>state,()=>state);
export function setAdditionalTranslation(enabled){
 consentIdentity=enabled?`${scope()}:${global1.token}`:'';
 generation++;clearTimeout(timer);timer=null;queue.clear();failed.clear();inFlight.clear();controllers.forEach(controller=>controller.abort());controllers.clear();emit({enabled,pending:0,error:''});
}
export const clearTranslationError=()=>emit({error:''});
export function additionalTranslation(value,language){
 if(isLoginSurface()||!state.enabled||language==='en'||!global1.token||consentIdentity!==`${scope()}:${global1.token}`)return value;
 const label=catalog[value.trim().replace(/\s+/g,' ').toLowerCase()];if(!label)return value;
 const key=`${scope()}:${language}:${label.id}`;if(cache.has(key))return cache.get(key);
 if(!queue.has(key)&&!failed.has(key)&&!inFlight.has(key)){queue.set(key,{id:label.id,language,scope:scope(),token:global1.token});if(!timer)timer=setTimeout(flush,200);}
 return value;
}
async function flush(){
 timer=null;if(isLoginSurface()){setAdditionalTranslation(false);return;}if(!state.enabled||!queue.size)return;
 const version=generation,first=queue.values().next().value;
 const batch=[...queue.entries()].filter(([,row])=>row.language===first.language&&row.scope===first.scope&&row.token===first.token).slice(0,25);
 batch.forEach(([key])=>{queue.delete(key);inFlight.add(key);});const controller=new AbortController();controllers.add(controller);emit({pending:state.pending+batch.length});
 try{
  const {default:ep1}=await import('../api/ep1');
  if(version!==generation||controller.signal.aborted)return;
  const {data}=await ep1.post('/api/v2/ui-language/translate',{ids:batch.map(([,row])=>row.id),language:first.language,consent:true},{headers:{Authorization:`Bearer ${first.token}`},signal:controller.signal,timeout:15000});
  if(version!==generation||scope()!==first.scope||global1.token!==first.token)return;
  for(const [key,row]of batch){const text=data.translations?.[row.id];if(typeof text==='string')cache.set(key,text);else failed.add(key);}
  emit({error:''});
 }catch(error){if(version===generation&&!controller.signal.aborted){batch.forEach(([key])=>failed.add(key));queue.forEach((_,key)=>failed.add(key));queue.clear();emit({error:error.response?.data?.message||'Additional translation could not be loaded. Original text is retained.'});}}
 finally{controllers.delete(controller);if(version===generation){batch.forEach(([key])=>inFlight.delete(key));emit({pending:Math.max(0,state.pending-batch.length)});if(queue.size&&!timer)timer=setTimeout(flush,300);}}
}
