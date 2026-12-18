import React,{memo,useEffect,useState} from 'react';
import {Autocomplete,Button,Stack,TextField,Typography} from '@mui/material';
import {CameraAlt,CloudUpload,Save,UploadFile} from '@mui/icons-material';
export default memo(function ScanAnswerbookLinkEditor({row,configs,busy,onSave,onUpload,onWebcam,onAddConfig}){
  const [url,setUrl]=useState(row.answerbooklink||''),[file,setFile]=useState(null),[config,setConfig]=useState(null);
  useEffect(()=>{setUrl(row.answerbooklink||'');setFile(null);},[row._id,row.answerbooklink]);
  return <Stack spacing={2}><Stack direction={{xs:'column',sm:'row'}} spacing={1}><TextField fullWidth label="Answerbook link" value={url} disabled={busy} onChange={e=>setUrl(e.target.value)}/><Button sx={{whiteSpace:'nowrap',minWidth:120,flexShrink:0}} startIcon={<Save/>} variant="contained" disabled={busy||!url.trim()} onClick={()=>onSave(url)}>Save link</Button></Stack>
    <Stack direction={{xs:'column',md:'row'}} spacing={2} alignItems={{md:'center'}}><Autocomplete sx={{flex:1,minWidth:180}} disabled={busy} options={[{_id:'__add',name:'+ Add AWS configuration'},...configs]} value={config} isOptionEqualToValue={(a,b)=>a._id===b._id} getOptionLabel={option=>option.name || option.bucket || 'AWS configuration'} onChange={(_,next)=>{if(next?._id==='__add')onAddConfig();else setConfig(next);}} renderInput={params=><TextField {...params} label="AWS configuration"/>}/><Button component="label" startIcon={<UploadFile/>} disabled={busy}>Choose answerbook<input type="file" hidden accept="application/pdf,image/jpeg,image/png,image/webp" onChange={event=>{setFile(event.target.files?.[0]||null);event.target.value='';}}/></Button><Button startIcon={<CloudUpload/>} disabled={busy||!file||!config} onClick={async()=>{const result=await onUpload(file,config);if(result?.url){setUrl(result.url);setFile(null);}}}>Upload and save</Button></Stack>
    {file&&<Typography sx={{overflowWrap:'anywhere'}}>{file.name}</Typography>}<Button startIcon={<CameraAlt/>} variant="outlined" disabled={busy} onClick={onWebcam} sx={{alignSelf:'flex-start'}}>Scan with webcam</Button>
  </Stack>;
});
