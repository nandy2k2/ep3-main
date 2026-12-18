import React,{memo,useCallback,useEffect,useMemo,useState} from 'react';
import {Alert,Autocomplete,Box,Button,Dialog,DialogContent,DialogTitle,Grid,IconButton,LinearProgress,MenuItem,Paper,Snackbar,Stack,TextField,Typography} from '@mui/material';
import {Close,Delete,Download,Edit,Refresh,Save,UploadFile} from '@mui/icons-material';
import {DataGrid,GridToolbar} from '@mui/x-data-grid';
import * as XLSX from 'xlsx';
import ep1 from '../api/ep1';
import global1 from './global1';
import MenuPageShell from './MenuPageShell';
const root='/api/v2/conductexam/examination-centers',auth=()=>({headers:{Authorization:`Bearer ${global1.token}`}});
export const examinationCenterFields={centername:'Center name',centercode:'Center code',description:'Description',institution:'Institution',active:'Active'};
export const examinationCenterTemplate=institution=>[{centername:'Main examination center',centercode:'EC001',description:'',institution:institution||'',active:'Yes'}];
const blank={centername:'',centercode:'',description:'',institution:'',active:'Yes'};
const Editor=memo(function Editor({record,institutions,busy,onSave,onReset,onInstitutionAdded}){
 const [form,setForm]=useState({...blank}),[master,setMaster]=useState(false);
 useEffect(()=>setForm(record?{...blank,...record}:{...blank}),[record]);
 const set=(field,value)=>setForm(previous=>({...previous,[field]:value}));
 const close=()=>{setMaster(false);onInstitutionAdded();};
 return <><Stack component="form" spacing={2} onSubmit={event=>{event.preventDefault();onSave(form);}}><Grid container spacing={2}>
  {['centername','centercode'].map(field=><Grid item xs={12} md={4} key={field}><TextField fullWidth required label={examinationCenterFields[field]} value={form[field]} disabled={busy} inputProps={{maxLength:field==='centername'?300:100}} onChange={e=>set(field,e.target.value)}/></Grid>)}
  <Grid item xs={12} md={4}><Autocomplete options={['+ Add institution',...institutions]} filterOptions={(_,state)=>['+ Add institution',...institutions.filter(value=>value.toLowerCase().includes(state.inputValue.toLowerCase()))]} value={form.institution||null} disabled={busy} onChange={(_,value)=>{if(value==='+ Add institution'){setMaster(true);return;}set('institution',value||'');}} renderInput={p=><TextField {...p} label="Institution" required/>}/></Grid>
  <Grid item xs={12} md={8}><TextField fullWidth label="Description" multiline minRows={2} value={form.description} inputProps={{maxLength:6000}} disabled={busy} onChange={e=>set('description',e.target.value)}/></Grid>
  <Grid item xs={12} md={4}><TextField fullWidth select label="Active" value={form.active} disabled={busy} onChange={e=>set('active',e.target.value)}><MenuItem value="Yes">Yes</MenuItem><MenuItem value="No">No</MenuItem></TextField></Grid>
 </Grid><Stack direction="row" spacing={1}><Button type="submit" startIcon={<Save/>} variant="contained" disabled={busy}>{record?'Update':'Save'}</Button><Button disabled={busy} onClick={()=>{setForm({...blank});onReset();}}>Reset</Button></Stack></Stack>
 <Dialog open={master} fullWidth maxWidth="xl" onClose={close}><DialogTitle>Institution master<IconButton title="Close institution master" sx={{float:'right'}} onClick={close}><Close/></IconButton></DialogTitle><DialogContent sx={{height:'75vh',p:0}}><iframe title="Institution master" src="/academic-master-institutions?embedded=1" style={{width:'100%',height:'100%',border:0}}/></DialogContent></Dialog></>;
});
const GridResults=memo(function GridResults({rows,busy,onEdit,onDelete,selected,onSelection}){
 const columns=useMemo(()=>[{field:'actions',headerName:'Actions',width:110,renderCell:p=><><IconButton title="Edit center" onClick={()=>onEdit(p.row)}><Edit/></IconButton><IconButton title="Delete center" onClick={()=>onDelete([p.row._id])}><Delete/></IconButton></>},...Object.entries(examinationCenterFields).map(([field,headerName])=>({field,headerName,minWidth:field==='description'?300:200}))],[onEdit,onDelete]);
 return <Box sx={{height:500,minWidth:0}}><DataGrid rows={rows} columns={columns} getRowId={row=>row._id} loading={busy} checkboxSelection rowSelectionModel={selected} onRowSelectionModelChange={onSelection} getRowHeight={()=>'auto'} sx={{'& .MuiDataGrid-cell':{whiteSpace:'normal',overflowWrap:'anywhere',py:1,lineHeight:1.5}}} slots={{toolbar:GridToolbar}}/></Box>;
});
export default function ExaminationCenterMasterPage(){
 const [rows,setRows]=useState([]),[institutions,setInstitutions]=useState([]),[record,setRecord]=useState(null),[editorKey,setEditorKey]=useState(0),[selected,setSelected]=useState([]),[busy,setBusy]=useState(false),[notice,setNotice]=useState(null);
 const notify=useCallback((message,severity='success')=>setNotice({message,severity}),[]);
 const load=useCallback(async()=>{try{const {data}=await ep1.get(root+'/list',auth());setRows(data.rows||[]);setInstitutions(data.institutions||[]);setSelected([]);}catch(error){notify(error.response?.data?.message||error.message,'error');}},[notify]);
 useEffect(()=>{load();},[load]);
 const reset=useCallback(()=>{setRecord(null);setEditorKey(value=>value+1);},[]);
 const save=useCallback(async form=>{setBusy(true);try{const {data}=await ep1.post(root+'/save',{...form,id:form._id},auth());notify(data.message);reset();await load();}catch(error){notify(error.response?.data?.message||error.message,'error');}finally{setBusy(false);}},[load,notify,reset]);
 const remove=useCallback(async ids=>{if(!window.confirm(`Delete ${ids.length} examination center(s)?`))return;setBusy(true);try{const {data}=await ep1.post(root+'/delete',{ids},auth());notify(data.message);reset();await load();}catch(error){notify(error.response?.data?.message||error.message,'error');}finally{setBusy(false);}},[load,notify,reset]);
 const template=()=>{const book=XLSX.utils.book_new();XLSX.utils.book_append_sheet(book,XLSX.utils.json_to_sheet(examinationCenterTemplate(institutions[0]),{header:Object.keys(examinationCenterFields)}),'Examination centers');XLSX.writeFile(book,'Examination center template.xlsx');};
 const upload=async event=>{const file=event.target.files?.[0];event.target.value='';if(!file)return;setBusy(true);try{const book=XLSX.read(await file.arrayBuffer(),{type:'array'}),input=XLSX.utils.sheet_to_json(book.Sheets[book.SheetNames[0]],{defval:''});const {data}=await ep1.post(root+'/bulk',{rows:input},auth());notify(`${data.message}${data.errors?.length?`. ${data.errors.slice(0,5).map(row=>`Row ${row.row}: ${row.message}`).join('; ')}`:''}`,data.errors?.length?'warning':'success');await load();}catch(error){notify(error.response?.data?.message||error.message,'error');}finally{setBusy(false);}};
 return <MenuPageShell title="Examination center master"><Stack spacing={2} sx={{p:{xs:2,md:3},minWidth:0}}><Typography variant="h5">Examination center master</Typography>{busy&&<LinearProgress/>}<Paper variant="outlined" sx={{p:2}}><Editor key={editorKey} record={record} institutions={institutions} busy={busy} onSave={save} onReset={reset} onInstitutionAdded={load}/></Paper><Stack direction="row" spacing={1} useFlexGap flexWrap="wrap"><Button startIcon={<Refresh/>} disabled={busy} onClick={load}>Refresh</Button><Button startIcon={<Download/>} onClick={template}>Template</Button><Button component="label" startIcon={<UploadFile/>} disabled={busy}>Bulk upload<input type="file" hidden accept=".xlsx,.xls,.csv" onChange={upload}/></Button><Button startIcon={<Delete/>} color="error" disabled={busy||!selected.length} onClick={()=>remove(selected)}>Bulk delete</Button></Stack><GridResults rows={rows} busy={busy} onEdit={setRecord} onDelete={remove} selected={selected} onSelection={setSelected}/></Stack><Snackbar open={!!notice} autoHideDuration={10000} anchorOrigin={{vertical:'top',horizontal:'center'}} onClose={()=>setNotice(null)}><Alert variant="filled" severity={notice?.severity||'info'} onClose={()=>setNotice(null)}>{notice?.message}</Alert></Snackbar></MenuPageShell>;
}
