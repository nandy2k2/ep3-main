import React,{memo,useCallback,useEffect,useRef,useState} from 'react';
import {Autocomplete,Box,Button,Chip,IconButton,Stack,TextField,ToggleButton,ToggleButtonGroup,Tooltip,Typography} from '@mui/material';
import {CameraAlt,StopCircle,Cameraswitch,UploadFile,Timer,AutoAwesome,PlayArrow,Stop} from '@mui/icons-material';
import {canvasBlob} from '../utils/scanPages';
import {createPageTurnDetector,scanFrame} from '../utils/autoScan';
export const AutoCaptureControls=memo(function AutoCaptureControls({ready,running,status,pageCount,currentPage,onStart,onStop}){
 const [mode,setMode]=useState('timer'),[seconds,setSeconds]=useState('3');
 const valid=Number.isFinite(Number(seconds))&&Number(seconds)>=.25&&Number(seconds)<=3600;
 return <Stack spacing={1.5}>
  <Stack direction="row" gap={1} useFlexGap flexWrap="wrap"><Chip label={`Pages added: ${pageCount}`} color="primary"/><Chip label={`Current page: ${currentPage||0}`}/><Chip label={`Next page: ${pageCount+1}`} variant="outlined"/></Stack>
  <ToggleButtonGroup exclusive size="small" value={mode} disabled={running} onChange={(_,v)=>{if(v)setMode(v);}} aria-label="Automatic scan mode"><ToggleButton value="timer"><Timer sx={{mr:1}}/>Timer</ToggleButton><ToggleButton value="detect"><AutoAwesome sx={{mr:1}}/>Auto detect</ToggleButton></ToggleButtonGroup>
  {mode==='timer'&&<TextField label="Interval (seconds)" type="number" value={seconds} disabled={running} inputProps={{min:.25,max:3600,step:'any'}} onChange={e=>setSeconds(e.target.value)} error={seconds!==''&&!valid} helperText={seconds!==''&&!valid?'Enter a value from 0.25 to 3600 seconds':undefined}/>}
  <Stack direction="row" gap={1} useFlexGap flexWrap="wrap"><Button aria-label="Start automatic scan" title="Start automatic scan" startIcon={<PlayArrow/>} variant="contained" disabled={!ready||running||(mode==='timer'&&!valid)} onClick={()=>onStart({mode,seconds:Number(seconds)})}>Start scan</Button><Button aria-label="Stop automatic scan" title="Stop automatic scan" startIcon={<Stop/>} color="error" variant="outlined" disabled={!running} onClick={onStop}>Stop scan</Button></Stack>
  <Typography role="status" color="text.secondary">{status}</Typography>
 </Stack>;
});
export default memo(function AutoScanCamera({disabled,onCapture,onImport,onError,onRunningChange,pageCount=0,currentPage=0}){
 const video=useRef(null),stream=useRef(null),generation=useRef(0),autoGeneration=useRef(0),capturing=useRef(false),latest=useRef({});
 const [active,setActive]=useState(false),[starting,setStarting]=useState(false),[ready,setReady]=useState(false),[devices,setDevices]=useState([]),[device,setDevice]=useState(null),[run,setRun]=useState(null),[status,setStatus]=useState('Stopped');
 latest.current={disabled,onCapture,onError};
 const stopAuto=useCallback(()=>{autoGeneration.current++;setRun(null);setStatus('Stopped');},[]);
 const stop=useCallback(()=>{stopAuto();generation.current++;stream.current?.getTracks().forEach(track=>track.stop());stream.current=null;if(video.current)video.current.srcObject=null;setActive(false);setReady(false);setStarting(false);},[stopAuto]);
 useEffect(()=>()=>{generation.current++;stream.current?.getTracks().forEach(track=>track.stop());},[]);
 useEffect(()=>{onRunningChange?.(!!run);return()=>onRunningChange?.(false);},[run,onRunningChange]);
 useEffect(()=>{const hide=()=>{if(document.hidden)stopAuto();};document.addEventListener('visibilitychange',hide);return()=>document.removeEventListener('visibilitychange',hide);},[stopAuto]);
 const start=async(selected=device)=>{
  stop();const request=++generation.current;setStarting(true);
  try{
   if(!navigator.mediaDevices?.getUserMedia)throw Error('Camera access requires HTTPS or localhost and a supported browser.');
   const next=await navigator.mediaDevices.getUserMedia({audio:false,video:{...(selected?.deviceId?{deviceId:{exact:selected.deviceId}}:{facingMode:{ideal:'environment'}}),width:{ideal:2560},height:{ideal:1920}}});
   if(request!==generation.current){next.getTracks().forEach(track=>track.stop());return;}
   stream.current=next;video.current.srcObject=next;setActive(true);next.getTracks().forEach(track=>track.addEventListener?.('ended',stopAuto));await video.current.play();
   const available=await navigator.mediaDevices.enumerateDevices();if(request===generation.current)setDevices(available.filter(row=>row.kind==='videoinput'));
  }catch(e){if(request===generation.current){stop();onError(e.name==='NotAllowedError'?'Camera permission was denied. Allow camera access in your browser.':e.message);}}
  finally{if(request===generation.current)setStarting(false);}
 };
 const capture=useCallback(async automatic=>{
  if(capturing.current||latest.current.disabled)return false;capturing.current=true;const token=generation.current,autoToken=autoGeneration.current;
  try{const el=video.current;if(!el?.videoWidth||!el.videoHeight)throw Error('Camera is not ready');const scale=Math.min(1,2600/Math.max(el.videoWidth,el.videoHeight)),canvas=document.createElement('canvas');canvas.width=Math.round(el.videoWidth*scale);canvas.height=Math.round(el.videoHeight*scale);canvas.getContext('2d').drawImage(el,0,0,canvas.width,canvas.height);const blob=await canvasBlob(canvas);if(token!==generation.current||(automatic&&autoToken!==autoGeneration.current))return false;const result=(await latest.current.onCapture(blob,{automatic}))!==false;if(!result)stopAuto();return result;}
  catch(e){if(token===generation.current){latest.current.onError(e.message);stopAuto();}return false;}finally{capturing.current=false;}
 },[stopAuto]);
 useEffect(()=>{
  if(!run||!active||!ready)return undefined;
  let cancelled=false,working=false,next=Date.now()+run.seconds*1000;const detector=createPageTurnDetector(),canvas=document.createElement('canvas');canvas.width=96;canvas.height=72;const ctx=canvas.getContext('2d',{willReadFrequently:true});
  const tick=async()=>{
   if(cancelled||working||capturing.current||latest.current.disabled||document.hidden)return;
   working=true;
   try{
    const now=Date.now();
    if(run.mode==='timer'){
     if(now<next){setStatus(`Next capture in ${Math.ceil((next-now)/1000)} seconds`);return;}
     setStatus('Capturing page...');const ok=await capture(true);if(!cancelled){next=Date.now()+run.seconds*1000;setStatus(ok?'Page added. Waiting for next capture':'Waiting for camera');}
    }else{
     const el=video.current;if(!el?.videoWidth||!ctx)return;
     ctx.drawImage(el,el.videoWidth*.08,el.videoHeight*.08,el.videoWidth*.84,el.videoHeight*.84,0,0,96,72);const frame=scanFrame(ctx.getImageData(0,0,96,72));
     if(detector.observe(frame,now)){setStatus('Capturing steady page...');const ok=await capture(true);if(!cancelled&&ok){detector.commit(frame,Date.now());setStatus('Page added. Waiting for a page turn');}}
    }
   }catch(e){if(!cancelled){latest.current.onError(e.message);stopAuto();}}finally{working=false;}
  };
  setStatus(run.mode==='timer'?'Timer running':'Waiting for first page to settle');const timer=setInterval(tick,200);
  return()=>{cancelled=true;clearInterval(timer);};
 },[run,active,ready,capture,stopAuto]);
 return <Stack spacing={2}><Box sx={{position:'relative',aspectRatio:'4 / 3',maxHeight:560,bgcolor:'#161b20',overflow:'hidden',borderRadius:1}}><Box component="video" ref={video} autoPlay playsInline muted aria-label="Camera preview" onCanPlay={()=>setReady(true)} sx={{width:'100%',height:'100%',objectFit:'contain'}}/>{active&&<Chip color="success" label={run?'Automatic scan active':'Camera active'} size="small" sx={{position:'absolute',top:12,left:12}}/>}</Box><Stack direction="row" gap={1} useFlexGap flexWrap="wrap"><Button startIcon={<CameraAlt/>} disabled={disabled||starting||!!run} onClick={()=>start()}>{starting?'Opening camera...':active?'Restart camera':'Open camera'}</Button><Button startIcon={<CameraAlt/>} variant="outlined" disabled={disabled||!ready||!active||!!run} onClick={()=>capture(false)}>Capture page</Button><Tooltip title="Stop camera"><span><IconButton aria-label="Stop camera" onClick={stop} disabled={!active&&!starting}><StopCircle/></IconButton></span></Tooltip><Button component="label" startIcon={<UploadFile/>} disabled={disabled||!!run}>Add images<input hidden type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={e=>{onImport([...e.target.files]);e.target.value='';}}/></Button></Stack>{devices.length>1&&<Autocomplete options={devices} size="small" value={device} disabled={disabled||starting||!!run} getOptionLabel={row=>row.label||'Camera'} isOptionEqualToValue={(a,b)=>a.deviceId===b.deviceId} onChange={(_,v)=>{setDevice(v);if(active)start(v);}} popupIcon={<Cameraswitch/>} renderInput={p=><TextField {...p} label="Camera"/>}/>}<AutoCaptureControls ready={active&&ready&&!disabled} running={!!run} status={status} pageCount={pageCount} currentPage={currentPage} onStart={setRun} onStop={stopAuto}/></Stack>;
});
