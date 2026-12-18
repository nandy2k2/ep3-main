import React,{memo,useState} from 'react';
import {Alert,Button,Stack,Typography} from '@mui/material';
import {Download,UploadFile} from '@mui/icons-material';
import * as XLSX from 'xlsx';
import {marksTemplate,parseMarksWorkbook} from './result3Bulk';
export default memo(function Result3BulkUpload({fields,students,saveBatch,onComplete}){
 const [busy,setBusy]=useState(false),[message,setMessage]=useState(''),[progress,setProgress]=useState(0),[errors,setErrors]=useState([]);
 const upload=async e=>{const file=e.target.files?.[0];e.target.value='';if(!file)return;setBusy(true);setMessage('');setErrors([]);try{const parsed=parseMarksWorkbook(await file.arrayBuffer(),fields,students);let saved=0,failures=[...parsed.errors];for(let offset=0;offset<parsed.rows.length;offset+=100){const result=await saveBatch(parsed.rows.slice(offset,offset+100));saved+=result.saved;failures.push(...result.errors);setProgress(Math.round(Math.min(offset+100,parsed.rows.length)/parsed.rows.length*100));}setErrors(failures);setMessage(saved+' rows saved; '+failures.length+' rows failed.');await onComplete();}catch(err){setMessage(err.response?.data?.message||err.message);}finally{setBusy(false);}};
 return <Stack spacing={1} sx={{my:2}}><Stack direction="row" gap={2} flexWrap="wrap"><Button startIcon={<Download/>} disabled={busy} onClick={()=>XLSX.writeFile(marksTemplate(fields,students),'result-processing-3-marks-template.xlsx')}>Download upload template</Button><Button startIcon={<UploadFile/>} component="label" disabled={busy}>Bulk upload<input hidden type="file" accept=".xlsx,.xls,.csv" onChange={upload}/></Button>{busy&&<Typography>{progress}%</Typography>}</Stack>{message&&<Alert severity={errors.length?'warning':'info'}>{message}</Alert>}{errors.length>0&&<Button onClick={()=>{const book=XLSX.utils.book_new();XLSX.utils.book_append_sheet(book,XLSX.utils.json_to_sheet(errors),'Errors');XLSX.writeFile(book,'marks-upload-errors.xlsx');}}>Download row errors</Button>}</Stack>;
});
