import React,{memo,useCallback,useEffect,useMemo,useState} from 'react';
import {Alert,Box,Button,IconButton,LinearProgress,MenuItem,Snackbar,Stack,TextField,Typography} from '@mui/material';
import {Delete,Download,Edit,Refresh,Save,UploadFile} from '@mui/icons-material';
import {DataGrid,GridToolbar} from '@mui/x-data-grid';
import * as XLSX from 'xlsx';
import ep1 from '../api/ep1';
import global1 from './global1';
import MenuPageShell from './MenuPageShell';
const root='/api/v2/message-templates';
const modes=['email','whatsapp','sms'];
export const TEMPLATE_HEADERS=['name','mode','subject','message'];
const blank=()=>({name:'',mode:'email',subject:'',message:''});
const auth=()=>({headers:{Authorization:`Bearer ${global1.token}`}});
const errorText=error=>error.response?.data?.message||error.message;
const Shell=memo(function Shell({children}){return <MenuPageShell title="Templates"><Stack spacing={2} sx={{p:2}}><Typography variant="h5">Templates</Typography>{children}</Stack></MenuPageShell>;});
export const MessageTemplateEditor=memo(function MessageTemplateEditor({record,onSave}){
  const [draft,setDraft]=useState(()=>record||blank()),[busy,setBusy]=useState(false);
  return <Stack component="form" spacing={2} onSubmit={async event=>{event.preventDefault();setBusy(true);try{if(await onSave(draft))setDraft(blank());}finally{setBusy(false);}}}>
    <Stack direction={{xs:'column',md:'row'}} spacing={2}><TextField required fullWidth label="Template name" value={draft.name} onChange={event=>setDraft(prev=>({...prev,name:event.target.value}))}/><TextField fullWidth select label="Mode" value={draft.mode} onChange={event=>setDraft(prev=>({...prev,mode:event.target.value}))}>{modes.map(mode=><MenuItem key={mode} value={mode}>{mode==='sms'?'SMS':mode==='email'?'Email':'WhatsApp'}</MenuItem>)}</TextField></Stack>
    <TextField fullWidth label="Subject" value={draft.subject} onChange={event=>setDraft(prev=>({...prev,subject:event.target.value}))}/>
    <TextField fullWidth required multiline minRows={5} label="Message" value={draft.message} onChange={event=>setDraft(prev=>({...prev,message:event.target.value}))}/>
    <Stack direction="row" spacing={1}><Button type="submit" variant="contained" disabled={busy} startIcon={<Save/>}>{draft._id?'Save changes':'Save template'}</Button><Button disabled={busy} onClick={()=>setDraft(blank())}>New / reset</Button></Stack>
  </Stack>;
});
const Filters=memo(function Filters({onLoad}){
  const [filters,setFilters]=useState({name:'',mode:'',subject:'',message:''});
  return <Stack component="form" direction={{xs:'column',md:'row'}} spacing={1} onSubmit={event=>{event.preventDefault();onLoad(filters);}}>
    {['name','subject','message'].map(field=><TextField key={field} size="small" label={`Filter ${field}`} value={filters[field]} onChange={event=>setFilters(prev=>({...prev,[field]:event.target.value}))}/>)}
    <TextField sx={{minWidth:150}} size="small" select label="Filter mode" value={filters.mode} onChange={event=>setFilters(prev=>({...prev,mode:event.target.value}))}><MenuItem value="">All</MenuItem>{modes.map(mode=><MenuItem key={mode} value={mode}>{mode}</MenuItem>)}</TextField><Button type="submit" startIcon={<Refresh/>}>Load</Button>
  </Stack>;
});
const TemplateGrid=memo(function TemplateGrid({rows,selected,onSelect,onEdit,onDelete,busy}){
  const columns=useMemo(()=>[{field:'actions',headerName:'Actions',width:110,renderCell:({row})=><><IconButton title="Edit template" disabled={busy} onClick={()=>onEdit(row)}><Edit/></IconButton><IconButton title="Delete template" disabled={busy} color="error" onClick={()=>onDelete([row._id])}><Delete/></IconButton></>},...TEMPLATE_HEADERS.map(field=>({field,headerName:{name:'Name',mode:'Mode',subject:'Subject',message:'Message'}[field],minWidth:field==='message'?260:130,flex:field==='message'?2:1}))],[onEdit,onDelete,busy]);
  return <Box sx={{height:480}}><DataGrid rows={rows} getRowId={row=>row._id} columns={columns} checkboxSelection disableRowSelectionOnClick rowSelectionModel={selected} onRowSelectionModelChange={onSelect} loading={busy} slots={{toolbar:GridToolbar}} getRowHeight={()=>'auto'} sx={{'& .MuiDataGrid-cell':{whiteSpace:'pre-wrap',overflowWrap:'anywhere',py:1,alignItems:'flex-start'}}}/></Box>;
});
export default function MessageTemplatesPage(){
  const [rows,setRows]=useState([]),[selected,setSelected]=useState([]),[edit,setEdit]=useState(null),[version,setVersion]=useState(0),[filters,setFilters]=useState({}),[busy,setBusy]=useState(false),[notice,setNotice]=useState(null);
  const notify=useCallback((text,severity='success')=>setNotice({text,severity}),[]);
  const load=useCallback(async selection=>{setBusy(true);try{const response=await ep1.get(root,{...auth(),params:selection});setRows(response.data.data||[]);setSelected([]);}catch(error){notify(errorText(error),'error');}finally{setBusy(false);}},[notify]);
  useEffect(()=>{load({});},[load]);
  const save=useCallback(async draft=>{try{await ep1.post(root,{...draft,id:draft._id},auth());await load(filters);setEdit(null);notify('Template saved');return true;}catch(error){notify(errorText(error),'error');return false;}},[load,filters,notify]);
  const editRow=useCallback(row=>{setEdit(row);setVersion(value=>value+1);},[]);
  const remove=useCallback(async ids=>{if(!window.confirm(`Delete ${ids.length} template(s)?`))return;setBusy(true);try{await ep1.post(`${root}/delete`,{ids},auth());if(ids.includes(edit?._id)){setEdit(null);setVersion(value=>value+1);}await load(filters);notify('Templates deleted');}catch(error){notify(errorText(error),'error');}finally{setBusy(false);}},[edit,filters,load,notify]);
  const filterLoad=useCallback(selection=>{setFilters(selection);load(selection);},[load]);
  const download=()=>{const book=XLSX.utils.book_new();XLSX.utils.book_append_sheet(book,XLSX.utils.aoa_to_sheet([TEMPLATE_HEADERS,['Welcome','email','Welcome to campus','Thank you for joining us.']]),'Templates');XLSX.writeFile(book,'message_templates_upload.xlsx');};
  const upload=async event=>{const file=event.target.files?.[0];event.target.value='';if(!file)return;setBusy(true);try{const book=XLSX.read(await file.arrayBuffer());const data=XLSX.utils.sheet_to_json(book.Sheets[book.SheetNames[0]],{defval:'',raw:false});const response=await ep1.post(`${root}/bulk`,{rows:data},auth());await load(filters);notify(`${response.data.saved} templates saved${response.data.errors.length?'; '+response.data.errors.map(row=>`Row ${row.row}: ${row.message}`).join('; '):''}`,response.data.errors.length?'warning':'success');}catch(error){notify(errorText(error),'error');}finally{setBusy(false);}};
  return <Shell>{busy&&<LinearProgress/>}<MessageTemplateEditor key={version} record={edit} onSave={save}/><Typography variant="h6">Saved templates</Typography><Filters onLoad={filterLoad}/>
    <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap"><Button startIcon={<Delete/>} color="error" disabled={busy||!selected.length} onClick={()=>remove(selected)}>Delete selected ({selected.length})</Button><Button startIcon={<Download/>} onClick={download}>Upload template</Button><Button startIcon={<UploadFile/>} component="label" disabled={busy}>Bulk upload<input aria-label="Upload templates" hidden type="file" accept=".xlsx,.xls,.csv" onChange={upload}/></Button></Stack>
    <TemplateGrid rows={rows} selected={selected} onSelect={setSelected} onEdit={editRow} onDelete={remove} busy={busy}/>
    <Snackbar open={!!notice} autoHideDuration={7000} onClose={()=>setNotice(null)} anchorOrigin={{vertical:'top',horizontal:'center'}}><Alert variant="filled" severity={notice?.severity||'success'} onClose={()=>setNotice(null)} sx={{whiteSpace:'pre-wrap'}}>{notice?.text}</Alert></Snackbar>
  </Shell>;
}
