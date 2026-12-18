import React,{memo,useEffect,useRef,useState} from 'react';
import {Autocomplete,Box,Button,Chip,Stack,TextField,Tooltip,IconButton} from '@mui/material';
import {CameraAlt,StopCircle,Cameraswitch,UploadFile} from '@mui/icons-material';
import {canvasBlob} from '../utils/scanPages';
export default memo(function ScanCamera({disabled,onCapture,onImport,onError}){
  const video=useRef(null),stream=useRef(null),generation=useRef(0),capturing=useRef(false),[active,setActive]=useState(false),[starting,setStarting]=useState(false),[ready,setReady]=useState(false),[devices,setDevices]=useState([]),[device,setDevice]=useState(null);
  const stop=()=>{generation.current++;stream.current?.getTracks().forEach(track=>track.stop());stream.current=null;if(video.current)video.current.srcObject=null;setActive(false);setReady(false);setStarting(false);};
  useEffect(()=>()=>{generation.current++;stream.current?.getTracks().forEach(track=>track.stop());},[]);
  const start=async(selected=device)=>{
    stop();const request=++generation.current;setStarting(true);
    try{
      if(!navigator.mediaDevices?.getUserMedia)throw Error('Camera access requires HTTPS or localhost and a supported browser.');
      const next=await navigator.mediaDevices.getUserMedia({audio:false,video:{...(selected?.deviceId?{deviceId:{exact:selected.deviceId}}:{facingMode:{ideal:'environment'}}),width:{ideal:2560},height:{ideal:1920}}});
      if(request!==generation.current){next.getTracks().forEach(track=>track.stop());return;}
      stream.current=next;video.current.srcObject=next;setActive(true);await video.current.play();
      const available=await navigator.mediaDevices.enumerateDevices();if(request===generation.current)setDevices(available.filter(row=>row.kind==='videoinput'));
    }catch(error){if(request===generation.current){stop();onError(error.name==='NotAllowedError'?'Camera permission was denied. Allow camera access in your browser.':error.name==='NotFoundError'?'No camera was found. You can add images instead.':error.message);}}
    finally{if(request===generation.current)setStarting(false);}
  };
  const capture=async()=>{
    if(capturing.current)return;capturing.current=true;
    try{const el=video.current;if(!el?.videoWidth||!el.videoHeight)throw Error('Camera is not ready');const scale=Math.min(1,2600/Math.max(el.videoWidth,el.videoHeight)),canvas=document.createElement('canvas');canvas.width=Math.round(el.videoWidth*scale);canvas.height=Math.round(el.videoHeight*scale);canvas.getContext('2d').drawImage(el,0,0,canvas.width,canvas.height);await onCapture(await canvasBlob(canvas));}
    catch(error){onError(error.message);}finally{capturing.current=false;}
  };
  return <Stack spacing={2}><Box sx={{position:'relative',aspectRatio:'4 / 3',width:'100%',maxHeight:560,bgcolor:'#161b20',overflow:'hidden',borderRadius:1}}><Box component="video" ref={video} autoPlay playsInline muted onCanPlay={()=>setReady(true)} aria-label="Camera preview" sx={{width:'100%',height:'100%',objectFit:'contain'}}/>{active&&<><Box aria-hidden sx={{position:'absolute',inset:'8% 18%',border:'2px solid #76e0c0',borderRadius:1,pointerEvents:'none'}}/><Chip size="small" color="success" label="Camera active" sx={{position:'absolute',left:12,top:12}}/></>}</Box>
    <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap"><Button variant="outlined" startIcon={<CameraAlt/>} disabled={disabled||starting} onClick={()=>start()}>{starting?'Opening camera...':active?'Restart camera':'Open camera'}</Button><Button variant="contained" startIcon={<CameraAlt/>} disabled={disabled||!ready||!active} onClick={capture}>Capture page</Button><Tooltip title="Stop camera"><span><IconButton aria-label="Stop camera" onClick={stop} disabled={!active&&!starting}><StopCircle/></IconButton></span></Tooltip><Button component="label" startIcon={<UploadFile/>} disabled={disabled}>Add images<input hidden type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={event=>{onImport([...event.target.files]);event.target.value='';}}/></Button></Stack>
    {devices.length>1&&<Autocomplete size="small" options={devices} value={device} disabled={disabled||starting} getOptionLabel={row=>row.label||'Camera'} isOptionEqualToValue={(a,b)=>a.deviceId===b.deviceId} onChange={(_,next)=>{setDevice(next);if(active)start(next);}} popupIcon={<Cameraswitch/>} renderInput={params=><TextField {...params} label="Camera"/>}/>}
  </Stack>;
});
