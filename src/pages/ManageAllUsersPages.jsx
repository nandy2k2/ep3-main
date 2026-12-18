import React,{useCallback,useEffect,useMemo,useState} from 'react';
import {Alert,Autocomplete,Box,Button,Checkbox,Dialog,DialogContent,DialogTitle,FormControlLabel,IconButton,LinearProgress,MenuItem,Snackbar,Stack,Tab,Tabs,TextField,Typography} from '@mui/material';
import {Add,Close,Delete,Edit,Refresh,Save} from '@mui/icons-material';
import {DataGrid,GridToolbar} from '@mui/x-data-grid';
import ep1 from '../api/ep1';
import global1 from './global1';
import MenuPageShell from './MenuPageShell';
import {getActiveMenuPages} from './MenuAccessControlPage';
import RoleAccessTree,{groupedRules} from './RoleAccessTree';
const root='/api/v2/manage-all-users';
export const managementRequest=async(path,body,signal)=>(await ep1({url:root+path,method:body===undefined?'get':'post',data:body,signal,params:global1.colid?{sessioncolid:global1.colid}:undefined,headers:{Authorization:`Bearer ${global1.token}`}})).data;
const idOf=row=>row._id;
const wrapSx={'& .MuiDataGrid-cell':{whiteSpace:'normal',overflowWrap:'anywhere',alignItems:'flex-start',py:1},'& .MuiDataGrid-cellContent':{whiteSpace:'normal',overflowWrap:'anywhere',overflow:'visible',textOverflow:'clip'}};
function useActions(){
 const [busy,setBusy]=useState(false),[notice,setNotice]=useState(null);
 const run=useCallback(async fn=>{setBusy(true);try{return await fn();}catch(e){setNotice({text:e.response?.data?.message||e.message,error:true});}finally{setBusy(false);}},[]);
 const notify=useCallback(text=>setNotice({text}),[]);
 return {run,busy,notify,feedback:<>{busy&&<LinearProgress/>}<Snackbar open={!!notice} autoHideDuration={6500} anchorOrigin={{vertical:'top',horizontal:'center'}} onClose={()=>setNotice(null)}><Alert variant="filled" severity={notice?.error?'error':'success'} onClose={()=>setNotice(null)}>{notice?.text}</Alert></Snackbar></>};
}
const Results=React.memo(function Results({rows,columns,selected,onSelect,busy}){return <Box sx={{height:560}}><DataGrid rows={rows} columns={columns} getRowId={idOf} loading={busy} getRowHeight={()=>'auto'} sx={wrapSx} checkboxSelection={!!onSelect} rowSelectionModel={selected||[]} onRowSelectionModelChange={onSelect} disableRowSelectionOnClick slots={{toolbar:GridToolbar}} slotProps={{toolbar:{showQuickFilter:true}}}/></Box>;});
export function RowEdit({row,field,role,onSaved}){
 const originalValue=row[field]??'';
 const [edit,setEdit]=useState(false),[value,setValue]=useState(row[field]??''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 useEffect(()=>{setValue(originalValue);setEdit(false);},[row._id,originalValue,field]);
 const save=async()=>{setBusy(true);setError('');try{const updated=await managementRequest('/users/update',{id:row._id,role,field,value});onSaved(updated);setEdit(false);}catch(e){setError(e.response?.data?.message||e.message);}finally{setBusy(false);}};
 return <Stack spacing={0.5} sx={{width:'100%'}}><Stack direction="row" spacing={1} alignItems="center"><TextField size="small" multiline={field==='password'} type={field==='status'?'number':'text'} label={field==='password'?'Password':'Status'} value={value} onChange={e=>setValue(e.target.value)} InputProps={{readOnly:!edit}} disabled={busy} sx={{flex:1,minWidth:90}}/><FormControlLabel sx={{mr:0}} label="Edit" control={<Checkbox size="small" checked={edit} disabled={busy} onChange={e=>{setEdit(e.target.checked);setValue(row[field]??'');setError('');}}/>}/>{edit&&<IconButton title={`Save ${field}`} disabled={busy} onClick={save}><Save/></IconButton>}</Stack>{error&&<Typography color="error" variant="caption" sx={{overflowWrap:'anywhere'}}>{error}</Typography>}</Stack>;
}
function Users({role}){
 const [rows,setRows]=useState([]);const {run,busy,feedback}=useActions();
 const load=useCallback(()=>managementRequest('/users?role='+encodeURIComponent(role)).then(data=>setRows(data.map((row,index)=>({...row,srno:index+1})))),[role]);
 useEffect(()=>{run(load);},[run,load]);
 const saved=useCallback(updated=>setRows(old=>old.map(row=>row._id===updated._id?{...row,...updated}:row)),[]);
 const columns=useMemo(()=>[{field:'srno',headerName:'Sr No',width:85},{field:'name',headerName:'Name',minWidth:180,flex:1},{field:'email',headerName:'Username',minWidth:220,flex:1},...['password','status'].map(field=>({field,headerName:field==='password'?'Password':'Status',minWidth:field==='password'?360:300,flex:1,renderCell:({row})=><RowEdit row={row} field={field} role={role} onSaved={saved}/>}))],[role,saved]);
 return <Stack spacing={2}>{feedback}<Box><Button startIcon={<Refresh/>} onClick={()=>run(load)} disabled={busy}>Refresh users</Button></Box><Results rows={rows} columns={columns} busy={busy}/></Stack>;
}
export function MenuSelection({catalog,busy,onSave}){
 const [groups,setGroups]=useState([]),[pages,setPages]=useState([]);
 const available=useMemo(()=>catalog.filter(row=>groups.includes(row.group)).flatMap(row=>row.pages),[catalog,groups]);
 const changeGroups=(_,next)=>{setPages(old=>[...old.filter(page=>next.includes(page.group)),...catalog.filter(row=>next.includes(row.group)&&!groups.includes(row.group)).flatMap(row=>row.pages)]);setGroups(next);};
 return <Stack spacing={2}><Autocomplete multiple disableCloseOnSelect options={catalog.map(row=>row.group)} value={groups} onChange={changeGroups} renderOption={(props,row,{selected})=><li {...props}><Checkbox checked={selected}/>{row}</li>} renderInput={params=><TextField {...params} label="Menu groups"/>}/><Stack direction="row" spacing={1}><Button onClick={()=>setGroups(catalog.map(row=>row.group))||setPages(catalog.flatMap(row=>row.pages))}>Select all groups</Button><Button onClick={()=>{setGroups([]);setPages([]);}}>Deselect all groups</Button></Stack><Autocomplete multiple disableCloseOnSelect options={available} value={pages} isOptionEqualToValue={(a,b)=>a.path===b.path&&a.group===b.group} getOptionLabel={row=>`${row.group} / ${row.title}`} onChange={(_,next)=>setPages(next)} renderOption={(props,row,{selected})=><li {...props} key={row.group+row.path}><Checkbox checked={selected}/>{row.title}</li>} renderInput={params=><TextField {...params} label="Pages"/>}/><Stack direction="row" spacing={1}><Button onClick={()=>setPages(available)}>Select all pages</Button><Button onClick={()=>setPages([])}>Deselect all pages</Button><Button variant="contained" startIcon={<Save/>} disabled={busy||!pages.length} onClick={()=>onSave(pages)}>Save access</Button></Stack></Stack>;
}
function RuleEditor({row,busy,onSave}){
 const [form,setForm]=useState({...row,groupname:row.groupname||row.menugroup,order:row.order??''});
 return <Stack spacing={2} sx={{pt:1}}>{['groupname','title','order'].map(field=><TextField key={field} label={field==='groupname'?'Display group':field==='title'?'Page title':'Order (optional)'} type={field==='order'?'number':'text'} value={form[field]} onChange={e=>setForm(old=>({...old,[field]:e.target.value}))}/>)}<TextField label="Access" select value={form.access} onChange={e=>setForm(old=>({...old,access:e.target.value}))}>{['Allow','Deny'].map(value=><MenuItem key={value} value={value}>{value}</MenuItem>)}</TextField><Button variant="contained" disabled={busy} onClick={()=>onSave({...form,id:row._id})}>Save rule</Button></Stack>;
}
function Access({role}){
 const [checked,setChecked]=useState([]);
 const [rows,setRows]=useState([]),[selected,setSelected]=useState([]),[edit,setEdit]=useState(null);
 const {run,busy,feedback,notify}=useActions();const catalog=useMemo(getActiveMenuPages,[]);
 const load=useCallback(()=>managementRequest('/menu?role='+encodeURIComponent(role)).then(data=>{setRows(data);setChecked(data.filter(row=>row.access==='Allow').map(row=>row.path));}),[role]);useEffect(()=>{run(load);},[run,load]);
 const remove=useCallback(ids=>{if(window.confirm('Delete selected menu access rules?'))run(async()=>{const result=await managementRequest('/menu/delete',{role,ids});setSelected([]);await load();notify(result.message);});},[role,run,load,notify]);
 const columns=useMemo(()=>[{field:'actions',headerName:'Actions',width:100,renderCell:({row})=><><IconButton title="Edit menu rule" onClick={()=>setEdit(row)}><Edit/></IconButton><IconButton title="Delete menu rule" onClick={()=>remove([row._id])}><Delete/></IconButton></>},...['menugroup','groupname','title','path','role','access','order'].map(field=>({field,headerName:field,minWidth:150,flex:1}))],[remove]);
 const treeCatalog=groupedRules([...catalog.flatMap(group=>group.pages.map(page=>({...page,menugroup:group.group}))),...rows]);
 return <Stack spacing={2}>{feedback}<RoleAccessTree catalog={treeCatalog} selected={checked} onChange={setChecked} disabled={busy}/><Button startIcon={<Save/>} disabled={busy} variant="contained" onClick={()=>run(async()=>{const pages=treeCatalog.flatMap(group=>group.pages).filter(page=>checked.includes(page.path));const result=await managementRequest('/menu/tree',{role,pages});await load();notify(result.message);})}>Save role access</Button><Stack direction="row" spacing={1}><Button startIcon={<Refresh/>} disabled={busy} onClick={()=>run(load)}>Refresh access</Button><Button color="error" startIcon={<Delete/>} disabled={!selected.length||busy} onClick={()=>remove(selected)}>Bulk delete</Button></Stack><Results rows={rows} columns={columns} selected={selected} onSelect={setSelected} busy={busy}/><Dialog open={!!edit} fullWidth maxWidth="sm" onClose={()=>{if(!busy)setEdit(null);}}><DialogTitle>Edit menu access</DialogTitle><DialogContent>{edit&&<RuleEditor row={edit} busy={busy} onSave={body=>run(async()=>{const result=await managementRequest('/menu/update',{...body,role});setEdit(null);await load();notify(result.message);})}/>}</DialogContent></Dialog></Stack>;
}
export function RoleEditor({record={},busy,onSave,onCancel}){
 const [name,setName]=useState(record.name||''),[description,setDescription]=useState(record.description||'');
 return <Stack component="form" spacing={2} sx={{pt:1}} onSubmit={e=>{e.preventDefault();onSave({id:record._id,name,description});}}><TextField required label="Role" value={name} onChange={e=>setName(e.target.value)} inputProps={{maxLength:100}}/><TextField label="Description" multiline minRows={3} value={description} onChange={e=>setDescription(e.target.value)}/><Stack direction="row" spacing={1}><Button type="submit" variant="contained" disabled={busy}>Save role</Button><Button disabled={busy} onClick={onCancel}>Cancel</Button></Stack></Stack>;
}
export function RoleMaster(){
 const [rows,setRows]=useState([]),[selected,setSelected]=useState([]),[edit,setEdit]=useState(null);const {busy,run,notify,feedback}=useActions();
 const load=useCallback(()=>managementRequest('/roles').then(setRows),[]);useEffect(()=>{run(load);},[run,load]);
 const remove=useCallback(ids=>{if(window.confirm('Delete selected unused roles?'))run(async()=>{const result=await managementRequest('/roles/delete',{ids});await load();setSelected([]);notify(result.message);});},[run,load,notify]);
 const columns=useMemo(()=>[{field:'actions',headerName:'Actions',width:100,renderCell:({row})=><><IconButton title="Edit role" onClick={()=>setEdit(row)}><Edit/></IconButton><IconButton title="Delete role" onClick={()=>remove([row._id])}><Delete/></IconButton></>},{field:'name',headerName:'Role',flex:1,minWidth:180},{field:'description',headerName:'Description',flex:2,minWidth:250}],[remove]);
 return <MenuPageShell title="Role list"><Stack spacing={2} sx={{p:2}}>{feedback}<Stack direction="row" spacing={1}><Button variant="contained" startIcon={<Add/>} onClick={()=>setEdit({})}>Add role</Button><Button startIcon={<Delete/>} color="error" disabled={!selected.length||busy} onClick={()=>remove(selected)}>Bulk delete</Button></Stack><Results rows={rows} columns={columns} selected={selected} onSelect={setSelected} busy={busy}/><Dialog open={!!edit} fullWidth maxWidth="sm" onClose={()=>{if(!busy)setEdit(null);}}><DialogTitle>{edit?._id?'Edit role':'Add role'}</DialogTitle><DialogContent>{edit&&<RoleEditor key={edit._id||'new'} record={edit} busy={busy} onCancel={()=>setEdit(null)} onSave={body=>run(async()=>{const result=await managementRequest('/roles',body);setEdit(null);await load();notify(result.message);})}/>}</DialogContent></Dialog></Stack></MenuPageShell>;
}
export default function ManageAllUsers(){
 const [roles,setRoles]=useState([]),[role,setRole]=useState(null),[tab,setTab]=useState('users'),[master,setMaster]=useState(false),[revision,setRevision]=useState(0),[error,setError]=useState('');
 useEffect(()=>{const controller=new AbortController();managementRequest('/role-options',undefined,controller.signal).then(setRoles).catch(e=>{if(!controller.signal.aborted)setError(e.response?.data?.message||e.message);});return()=>controller.abort();},[revision]);
 return <MenuPageShell title="Manage all users"><Stack spacing={2} sx={{p:2}}>{error&&<Alert severity="error">{error}</Alert>}<Autocomplete options={['+ Add new role',...roles]} value={role} onChange={(_,value)=>value==='+ Add new role'?setMaster(true):setRole(value)} renderInput={params=><TextField {...params} label="Role"/>}/>{role&&<><Tabs value={tab} onChange={(_,value)=>setTab(value)}><Tab value="users" label="Users"/><Tab value="access" label="Menu access control"/></Tabs>{tab==='users'?<Users key={role} role={role}/>:<Access key={role} role={role}/>}</>}<Dialog open={master} fullWidth maxWidth="lg" onClose={()=>{setMaster(false);setRevision(n=>n+1);}}><DialogTitle>Role list<IconButton title="Close" sx={{float:'right'}} onClick={()=>{setMaster(false);setRevision(n=>n+1);}}><Close/></IconButton></DialogTitle><DialogContent sx={{height:'80vh',p:0}}>{master&&<iframe title="Role master" src="/role-master?embedded=1" style={{width:'100%',height:'100%',border:0}}/>}</DialogContent></Dialog></Stack></MenuPageShell>;
}
