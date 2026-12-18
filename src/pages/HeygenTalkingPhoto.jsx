import React,{forwardRef,useCallback,useEffect,useImperativeHandle,useRef,useState} from 'react';
import {Alert,Box,Button,Checkbox,Chip,FormControlLabel,LinearProgress,Stack,Typography} from '@mui/material';
import {Person,PlayArrow,Refresh,Stop} from '@mui/icons-material';
import ep1 from '../api/ep1';
import global1 from './global1';
const auth=()=>({headers:{Authorization:`Bearer ${global1.token}`}});
const HeygenTalkingPhoto=forwardRef(function HeygenTalkingPhoto({photo,available,voiceName,onNotice},ref){
 const [message,setMessage]=useState(null),[job,setJob]=useState(null),[busy,setBusy]=useState(false),[consent,setConsent]=useState(false),[playing,setPlaying]=useState(false);
 const player=useRef(null),timer=useRef(null),serial=useRef(0),request=useRef(null),latest=useRef({});latest.current={consent,available,onNotice};
 const reset=useCallback(()=>{serial.current++;clearTimeout(timer.current);request.current?.abort();player.current?.pause();setPlaying(false);setJob(null);setMessage(null);setBusy(false);},[]);
 useEffect(()=>()=>{serial.current++;clearTimeout(timer.current);request.current?.abort();player.current?.pause();},[]);
 const load=useCallback(async(m,generate='auto',refresh=false)=>{
  serial.current++;const run=serial.current;clearTimeout(timer.current);request.current?.abort();player.current?.pause();setPlaying(false);setMessage(m);setJob(null);setBusy(true);
  const c=new AbortController();request.current=c;const url=`/api/v2/nep-avatar/messages/${m._id}/video`;
  const current=()=>run===serial.current&&!c.signal.aborted;
  const receive=async(video,attempt=0)=>{
   if(!current())return;setJob(video);
   if(video&&['Preparing','Processing'].includes(video.status)){
    if(attempt>=120){setBusy(false);latest.current.onNotice('HeyGen is still rendering. Use Check status later; the existing request will be reused.','warning');return;}
    timer.current=setTimeout(async()=>{try{const {data}=await ep1.get(url,{...auth(),signal:c.signal});await receive(data.video,attempt+1);}catch(e){if(current()){setBusy(false);latest.current.onNotice(e.response?.data?.message||'Unable to check HeyGen status. Please check again later.');}}},5000);
   }else{setBusy(false);if(video?.status==='Failed')latest.current.onNotice(video.error||'HeyGen rendering failed.');}
  };
  try{
   const {data}=await ep1.get(url,{...auth(),signal:c.signal,params:refresh?{refresh:'1'}:undefined});if(!current())return;
   const video=data.video;
   if((!video||['Ready','Failed'].includes(video.status))&&(generate===true||(generate==='auto'&&latest.current.consent))&&!video?.videoid){
    if(!latest.current.consent){setBusy(false);latest.current.onNotice('Confirm photo permission before generating a talking photo.','warning');return;}
    if(!latest.current.available){setBusy(false);latest.current.onNotice('HeyGen is not configured or active for this institution.','warning');return;}
    const result=await ep1.post(url,{consent:true},{...auth(),signal:c.signal});await receive(result.data.video);
   }else await receive(video);
  }catch(e){if(current()){setBusy(false);latest.current.onNotice(e.response?.data?.message||'Unable to prepare the talking photo. The text answer remains available.');}}
 },[]);
 useImperativeHandle(ref,()=>({show:m=>load(m),reset}),[load,reset]);
 useEffect(()=>{if(job?.status==='Completed'&&job.url){const promise=player.current?.play();promise?.catch(()=>latest.current.onNotice('Your talking photo is ready. Press Play on the video.','info'));}},[job]);
 return <Stack spacing={2}>
  <Box sx={{width:'100%',maxWidth:{xs:220,md:300},alignSelf:'center',aspectRatio:'3 / 4',bgcolor:'#eaf1f0',borderRadius:1,overflow:'hidden',display:'grid',placeItems:'center'}}>
   {job?.status==='Completed'&&job.url?<Box component="video" ref={player} src={job.url} poster={photo||undefined} aria-label="HeyGen talking photo" controls playsInline preload="metadata" onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onEnded={()=>setPlaying(false)} onError={()=>{setPlaying(false);onNotice('The video could not play. Try Refresh video link.','warning');}} sx={{width:'100%',height:'100%',objectFit:'contain'}}/>:photo?<Box component="img" src={photo} alt="Your avatar portrait" sx={{width:'100%',height:'100%',objectFit:'contain'}}/>:<Person sx={{fontSize:100,color:'#6d8d88'}}/>}
  </Box>
  {busy&&<LinearProgress aria-label="HeyGen video generation"/>}
  <Chip size="small" color={playing?'success':'default'} label={playing?'Speaking':job?.status==='Completed'?'Video ready':busy?job?.status==='Processing'?'Rendering talking photo':'Preparing talking photo':'HeyGen talking photo'}/>
  {voiceName&&<Typography variant="caption" color="text.secondary">Voice: {voiceName}</Typography>}
  {!available&&<Alert severity="warning">HeyGen is not active for this institution.</Alert>}
  <FormControlLabel sx={{alignItems:'flex-start',m:0,'& .MuiFormControlLabel-label':{fontSize:13,pt:1}}} control={<Checkbox checked={consent} onChange={e=>setConsent(e.target.checked)}/>} label="I own this photo or have permission to animate it, and allow the photo and verified answer to be sent to HeyGen. Generation uses HeyGen credits."/>
  <Stack direction="row" flexWrap="wrap" gap={1}>
   <Button startIcon={<PlayArrow/>} disabled={!message||busy||(!job?.url&&!consent)||(!available&&!job?.url)||!!(job?.status==='Failed'&&job.videoid)} onClick={()=>{if(job?.status==='Completed'){player.current?.play()?.catch(()=>onNotice('Press Play on the video.','info'));}else load(message,true);}}>{job?.status==='Completed'?'Replay':'Generate talking photo'}</Button>
   <Button startIcon={<Stop/>} disabled={!playing} onClick={()=>player.current?.pause()}>Stop</Button>
   {message&&<Button startIcon={<Refresh/>} disabled={busy} onClick={()=>load(message,false,job?.status==='Completed')}>{job?.status==='Completed'?'Refresh video link':'Check status'}</Button>}
  </Stack>
  {job?.error&&<Alert severity="error">{job.error}</Alert>}
 </Stack>;
});
export default HeygenTalkingPhoto;
