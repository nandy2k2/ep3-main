import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Autocomplete, Box, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, Grid, IconButton, LinearProgress, MenuItem, Snackbar, Stack, Step, StepLabel, Stepper, TablePagination, TextField, Tooltip, Typography } from '@mui/material';
import { Add, Close, Delete, Edit, Refresh, Save } from '@mui/icons-material';
import { DataGrid, GridToolbar } from '@mui/x-data-grid';
import ep1 from '../api/ep1';
import global1 from './global1';
import MenuPageShell from './MenuPageShell';

const root = '/api/v2/fee-configuration-new';
const auth = () => ({ headers: { Authorization: `Bearer ${global1.token}` } });
const titles = { categories: 'Fee category master', items: 'Fee item master', quotas: 'Quota master', semesters: 'Programwise semester master' };
const sources = { categories: '/fee-configuration-new-categories', items: '/fee-configuration-new-items', quotas: '/fee-configuration-new-quotas', semesters: '/fee-configuration-new-semesters', programs: '/programmanagement', institutions: '/academic-master-institutions' };
const modes = ['All Semesters', 'Specific Semester', 'Enrollment time', 'Last semester'];
const choice = value => ({ id: String(value), label: String(value) });
const idOf = value => typeof value === 'string' ? value : String(value.id);
const errorText = e => e.response?.data?.message || e.message;
const defaultSelection = { academicyear: '', institution: '', programids: [], quotaids: [], categoryids: [], itemids: [] };
const gridStyle = { '& .MuiDataGrid-cell': { whiteSpace: 'normal', overflowWrap: 'anywhere', py: 1 }, '& .MuiDataGrid-cellContent': { whiteSpace: 'normal' } };
const feeTableStyle = {
  overflowX: 'auto', minWidth: 0,
  '& table': { borderCollapse: 'collapse', width: '100%', minWidth: 1200 },
  '& th,& td': { textAlign: 'left !important', verticalAlign: 'top', borderBottom: '1px solid', borderColor: 'divider', p: 1, color: '#1f2937 !important', fontSize: '14px !important', fontWeight: '400 !important', overflowWrap: 'break-word' },
  '& th': { fontWeight: '600 !important' },
  '& th:nth-of-type(1)': { width: 150 }, '& th:nth-of-type(2)': { width: 200 },
  '& th:nth-of-type(3),& th:nth-of-type(4),& th:nth-of-type(5)': { width: 130 }
};

export const FeeNewSelect = memo(function FeeNewSelect({ label, options, value, onChange, multiple = false, source, onAdd, freeSolo = false, disabled = false }) {
  const add = { id: '__add', label: '+ Add new' }, all = { id: '__all', label: 'Select all / clear all' };
  const selected = multiple ? value || [] : value ? [value] : [];
  const current = selected.map(id => options.find(option => option.id === id) || choice(id));
  return <Autocomplete fullWidth multiple={multiple} freeSolo={freeSolo} disabled={disabled} disableCloseOnSelect={multiple}
    options={[...(source ? [add] : []), ...(multiple && options.length ? [all] : []), ...options]}
    value={multiple ? current : current[0] || null} getOptionLabel={option => typeof option === 'string' ? option : option.label}
    isOptionEqualToValue={(a,b) => idOf(a) === idOf(b)}
    filterOptions={(items,{ inputValue }) => items.filter(item => ['__add','__all'].includes(item.id) || item.label.toLowerCase().includes(inputValue.toLowerCase()))}
    onChange={(_,values) => {
      const list = multiple ? values : values ? [values] : [];
      if (list.some(v => idOf(v) === '__add')) { onAdd?.(source); return; }
      if (list.some(v => idOf(v) === '__all')) { onChange(selected.length === options.length ? [] : options.map(idOf)); return; }
      onChange(multiple ? [...new Set(list.map(idOf))] : list[0] ? idOf(list[0]) : '');
    }} renderOption={(props,option,{selected:checked}) => <li {...props} key={option.id}>{multiple && !['__add','__all'].includes(option.id) && <Checkbox checked={checked} size="small"/>}{option.label}</li>}
    renderInput={params => <TextField {...params} label={label} size="small"/>}/>;
});

function SourceDialog({ path, onClose }) {
  return <Dialog open={!!path} onClose={onClose} fullWidth maxWidth="xl"><DialogTitle>Add master data<IconButton title="Close master" onClick={onClose} sx={{float:'right'}}><Close/></IconButton></DialogTitle><DialogContent sx={{height:'78vh',p:0}}>{path && <iframe title="Add master data" src={`${path}?embedded=1`} style={{border:0,width:'100%',height:'100%'}}/>}</DialogContent></Dialog>;
}
function Notice({ notice, onClose }) {
  return <Snackbar open={!!notice} autoHideDuration={7000} onClose={onClose} anchorOrigin={{vertical:'top',horizontal:'center'}}><Alert variant="filled" severity={notice?.severity || 'success'} onClose={onClose}>{notice?.text}</Alert></Snackbar>;
}

export const FeeNewMasterEditor = memo(function FeeNewMasterEditor({ kind, initial, options, onSave, onClose, busy, onAdd }) {
  const [draft,setDraft] = useState(() => initial || {name:'',description:'',active:'Yes',academicyear:'',programids:[],semesters:[]});
  const set = (field,value) => setDraft(old => ({...old,[field]:value,...(field==='academicyear'?{programids:[]}: {})}));
  const programs = (options.programs || []).filter(row => row.year === draft.academicyear);
  return <><DialogTitle>{initial? 'Edit' : 'Add'} {titles[kind]}</DialogTitle><DialogContent><Stack spacing={2} sx={{pt:1}}>
    {kind==='semesters' ? <>
      <FeeNewSelect label="Academic year" options={(options.years || []).map(choice)} value={draft.academicyear} onChange={v=>set('academicyear',v)} source={sources.programs} onAdd={onAdd}/>
      <FeeNewSelect label="Programs" options={programs.map(p=>({id:String(p._id),label:`${p.program} (${p.programcode}) - ${p.institution || 'No institution'}`}))} value={draft.programids} onChange={v=>set('programids',v)} multiple source={sources.programs} onAdd={onAdd}/>
      <TextField label="Program codes" value={programs.filter(p=>draft.programids?.includes(String(p._id))).map(p=>p.programcode).join(', ')} InputProps={{readOnly:true}} multiline/>
      <FeeNewSelect label="Semesters" options={(options.semesterOptions || []).map(choice)} value={draft.semesters} onChange={v=>set('semesters',v)} multiple freeSolo source="/semester-master" onAdd={onAdd}/>
    </> : <><TextField required label="Name" value={draft.name} onChange={e=>set('name',e.target.value)}/><TextField label="Description" multiline minRows={2} value={draft.description} onChange={e=>set('description',e.target.value)}/><TextField select label="Active" value={draft.active} onChange={e=>set('active',e.target.value)}>{['Yes','No'].map(value=><MenuItem key={value} value={value}>{value}</MenuItem>)}</TextField></>}
  </Stack></DialogContent><DialogActions><Button disabled={busy} onClick={()=>setDraft(initial || {name:'',description:'',active:'Yes',academicyear:'',programids:[],semesters:[]})}>Reset</Button><Button disabled={busy} onClick={onClose}>Cancel</Button><Button startIcon={<Save/>} disabled={busy} variant="contained" onClick={()=>onSave(draft)}>Save</Button></DialogActions></>;
});

const MasterGrid = memo(function MasterGrid(props) { return <DataGrid {...props} autoHeight checkboxSelection disableRowSelectionOnClick getRowId={row=>row._id} getRowHeight={()=>'auto'} sx={gridStyle} slots={{toolbar:GridToolbar}} pageSizeOptions={[25,50,100]} initialState={{pagination:{paginationModel:{pageSize:25}}}}/>; });
export default function FeeNewMasterPage({ kind }) {
  return <MenuPageShell title={titles[kind]}><FeeMasterContent key={kind} kind={kind}/></MenuPageShell>;
}
function FeeMasterContent({ kind }) {
  const [rows,setRows]=useState([]),[options,setOptions]=useState({}),[revision,setRevision]=useState(0),[editor,setEditor]=useState(null),[selection,setSelection]=useState([]),[deleting,setDeleting]=useState(null),[notice,setNotice]=useState(null),[busy,setBusy]=useState(false),[source,setSource]=useState('');
  const notify=useCallback((text,severity='success')=>setNotice({text,severity}),[]);
  useEffect(()=>{const c=new AbortController();setBusy(true);Promise.all([ep1.get(`${root}/masters/${kind}`,{...auth(),signal:c.signal}),ep1.get(`${root}/options`,{...auth(),signal:c.signal})]).then(([r,o])=>{if(!c.signal.aborted){setRows(r.data.rows);setOptions(o.data);setSelection([]);}}).catch(e=>{if(!c.signal.aborted)notify(errorText(e),'error');}).finally(()=>{if(!c.signal.aborted)setBusy(false);});return()=>c.abort();},[kind,revision,notify]);
  const onAdd=useCallback(path=>setSource(path),[]), close=useCallback(()=>setEditor(null),[]);
  const save=useCallback(async draft=>{setBusy(true);try{await ep1.post(`${root}/masters/${kind}/save`,draft,auth());setEditor(null);setRevision(n=>n+1);notify('Master saved');}catch(e){notify(errorText(e),'error');}finally{setBusy(false);}},[kind,notify]);
  const edit=useCallback(row=>setEditor(kind==='semesters'?{id:row._id,academicyear:row.academicyear,programids:[String(row.programid)],semesters:[row.semester]}:{...row,id:row._id}),[kind]);
  const columns=useMemo(()=>[{field:'actions',headerName:'Actions',width:110,sortable:false,renderCell:({row})=><><Tooltip title="Edit"><IconButton onClick={()=>edit(row)}><Edit/></IconButton></Tooltip><Tooltip title="Delete"><IconButton onClick={()=>setDeleting([row._id])}><Delete/></IconButton></Tooltip></>},...(kind==='semesters'?['academicyear','institution','program','programcode','semester']:['name','description','active']).map(field=>({field,headerName:{academicyear:'Academic year',programcode:'Program code'}[field] || field[0].toUpperCase()+field.slice(1),minWidth:160,flex:1}))],[kind,edit]);
  const remove=async()=>{setBusy(true);try{const {data}=await ep1.post(`${root}/masters/${kind}/delete`,{ids:deleting},auth());setDeleting(null);setRevision(n=>n+1);notify(`${data.deleted} entries deleted`);}catch(e){notify(errorText(e),'error');}finally{setBusy(false);}};
  return <Box sx={{p:2,minWidth:0}}><Stack direction="row" spacing={1} flexWrap="wrap" sx={{mb:2}}><Typography variant="h5" sx={{flexGrow:1}}>{titles[kind]}</Typography><Button startIcon={<Add/>} disabled={busy} onClick={()=>setEditor({})}>Add</Button><Button startIcon={<Refresh/>} disabled={busy} onClick={()=>setRevision(n=>n+1)}>Refresh</Button><Button startIcon={<Delete/>} color="error" disabled={busy||!selection.length} onClick={()=>setDeleting(selection)}>Delete selected ({selection.length})</Button></Stack>{busy&&<LinearProgress/>}<MasterGrid rows={rows} columns={columns} loading={busy} rowSelectionModel={selection} onRowSelectionModelChange={setSelection}/>
    <Dialog open={editor!==null} onClose={busy?undefined:close} fullWidth maxWidth="md">{editor!==null&&<FeeNewMasterEditor kind={kind} initial={editor.id?editor:null} options={options} onSave={save} onClose={close} busy={busy} onAdd={onAdd}/>}</Dialog>
    <Dialog open={!!deleting} onClose={()=>!busy&&setDeleting(null)}><DialogTitle>Delete {deleting?.length} selected entries?</DialogTitle><DialogActions><Button onClick={()=>setDeleting(null)} disabled={busy}>Cancel</Button><Button onClick={remove} disabled={busy} color="error">Confirm delete</Button></DialogActions></Dialog>
    <SourceDialog path={source} onClose={()=>{setSource('');setRevision(n=>n+1);}}/><Notice notice={notice} onClose={()=>setNotice(null)}/>
  </Box>;
}

export const FeeNewSelections = memo(function FeeNewSelections({ options, onGenerate, busy, onAdd }) {
  const [selection,setSelection]=useState(defaultSelection);
  const update=(field,value)=>setSelection(old=>({...old,[field]:value,...(['academicyear','institution'].includes(field)?{programids:[]}: {})}));
  const programs=(options.programs || []).filter(p=>p.year===selection.academicyear&&p.institution===selection.institution);
  const masterOptions=kind=>(options.masters || []).filter(row=>row.kind===kind).map(row=>({id:String(row._id),label:row.name}));
  const count=selection.programids.length*selection.quotaids.length*selection.categoryids.length*selection.itemids.length;
  return <Stack spacing={2}><Grid container spacing={2}>
    <Grid item xs={12} md={4}><FeeNewSelect label="Academic year" options={(options.years || []).map(choice)} value={selection.academicyear} onChange={v=>update('academicyear',v)} source={sources.programs} onAdd={onAdd}/></Grid>
    <Grid item xs={12} md={8}><FeeNewSelect label="Institution" options={(options.institutions || []).map(choice)} value={selection.institution} onChange={v=>update('institution',v)} source={sources.institutions} onAdd={onAdd}/></Grid>
    <Grid item xs={12} md={8}><FeeNewSelect label="Programs" options={programs.map(row=>({id:String(row._id),label:`${row.program} (${row.programcode})`}))} value={selection.programids} onChange={v=>update('programids',v)} multiple source={sources.programs} onAdd={onAdd}/></Grid>
    <Grid item xs={12} md={4}><TextField fullWidth label="Program codes" value={programs.filter(p=>selection.programids.includes(String(p._id))).map(p=>p.programcode).join(', ')} multiline InputProps={{readOnly:true}} size="small"/></Grid>
    {[['quotaids','Quota','quotas'],['categoryids','Fee categories','categories'],['itemids','Fee items','items']].map(([field,label,kind])=><Grid item xs={12} md={4} key={field}><FeeNewSelect label={label} options={masterOptions(kind)} value={selection[field]} onChange={v=>update(field,v)} multiple source={sources[kind]} onAdd={onAdd}/></Grid>)}
  </Grid><Stack direction="row" spacing={1} alignItems="center"><Button startIcon={<Add/>} disabled={busy||!count||!selection.academicyear||!selection.institution} variant="contained" onClick={()=>onGenerate(selection)}>Generate fee grid</Button><Button disabled={busy} onClick={()=>setSelection(defaultSelection)}>Reset</Button><Typography variant="body2">{count.toLocaleString()} combinations</Typography></Stack></Stack>;
});

export function selectedFeeSemesters(row) {
  const all=row.availableSemesters || [];
  if(row.mode==='Enrollment time')return all.slice(0,1);
  if(row.mode==='Last semester')return all.slice(-1);
  if(row.mode==='Specific Semester')return row.semesters || [];
  return all;
}
const FeeAmountRow=memo(function FeeAmountRow({row,onChange,onAdd,busy}) {
  return <tr><td>{row.institution}</td><td>{row.program}<br/>{row.programcode}</td><td>{row.quota}</td><td>{row.feecategory}</td><td>{row.feeitem}</td><td style={{minWidth:150}}><TextField size="small" type="number" label="Amount" value={row.amount} disabled={busy} inputProps={{min:0,step:'0.01','aria-label':`Amount ${row.programcode} ${row.quota} ${row.feecategory} ${row.feeitem}`}} onChange={e=>onChange(row.id,{amount:e.target.value})}/>{row.existing?.length>0&&<Typography variant="caption" component="div">{row.existing.map(r=>`Sem ${r.semester}: ${Number(r.amount).toLocaleString('en-IN')}`).join('; ')}</Typography>}</td><td style={{minWidth:260}}><Stack spacing={1}><TextField select size="small" label="Apply to" value={row.mode} disabled={busy} onChange={e=>onChange(row.id,{mode:e.target.value,semesters:[]})}>{modes.map(mode=><MenuItem key={mode} value={mode}>{mode}</MenuItem>)}</TextField>{row.mode==='Specific Semester'&&<FeeNewSelect label="Specific semesters" options={row.availableSemesters.map(choice)} value={row.semesters} onChange={v=>onChange(row.id,{semesters:v})} multiple source={sources.semesters} onAdd={onAdd} disabled={busy}/>}<Typography variant="caption">Semesters: {selectedFeeSemesters(row).join(', ') || '-'}</Typography></Stack></td></tr>;
});
export const FeeNewGridEditor=memo(function FeeNewGridEditor({rows,onSave,onBack,onAdd,busy}) {
  const [draft,setDraft]=useState(rows),[error,setError]=useState(''),[page,setPage]=useState(0),[pageSize,setPageSize]=useState(25);
  const update=useCallback((id,patch)=>setDraft(old=>old.map(row=>row.id===id?{...row,...patch}:row)),[]);
  const save=()=>{if(draft.some(row=>String(row.amount).trim()===''||!Number.isFinite(Number(row.amount))||Number(row.amount)<0||!selectedFeeSemesters(row).length)){setError('Enter an amount and select target semesters for every row');return;}setError('');onSave(draft.map(({id,amount,mode,semesters})=>({id,amount,mode,semesters})));};
  return <Stack spacing={2}>{error&&<Alert severity="error">{error}</Alert>}<Typography variant="body2">{draft.length} fee rows; {draft.reduce((sum,row)=>sum+selectedFeeSemesters(row).length,0)} semester entries</Typography><Box sx={feeTableStyle}><table><thead><tr>{['Institution','Program / code','Quota','Fee category','Fee item','Amount','Semester application'].map(label=><th key={label}>{label}</th>)}</tr></thead><tbody>{draft.slice(page*pageSize,(page+1)*pageSize).map(row=><FeeAmountRow key={row.id} row={row} onChange={update} onAdd={onAdd} busy={busy}/>)}</tbody></table></Box><TablePagination component="div" count={draft.length} page={page} rowsPerPage={pageSize} rowsPerPageOptions={[25,50,100]} onPageChange={(_,value)=>setPage(value)} onRowsPerPageChange={e=>{setPageSize(Number(e.target.value));setPage(0);}}/><Stack direction="row" spacing={1}><Button disabled={busy} onClick={onBack}>Back</Button><Button disabled={busy} onClick={()=>{setDraft(rows);setError('');}}>Reset amounts</Button><Button startIcon={<Save/>} variant="contained" disabled={busy} onClick={save}>Save fee configuration</Button></Stack></Stack>;
});

export function FeeConfigurationNewWizard() {
  return <MenuPageShell title="Fee configuration wizard new"><FeeNewWizardContent/></MenuPageShell>;
}
function FeeNewWizardContent() {
  const [options,setOptions]=useState({}),[revision,setRevision]=useState(0),[selection,setSelection]=useState(null),[rows,setRows]=useState(null),[busy,setBusy]=useState(false),[notice,setNotice]=useState(null),[source,setSource]=useState('');
  const notify=useCallback((text,severity='success')=>setNotice({text,severity}),[]),onAdd=useCallback(path=>setSource(path),[]);
  useEffect(()=>{const c=new AbortController();ep1.get(`${root}/options`,{...auth(),signal:c.signal}).then(r=>{if(!c.signal.aborted)setOptions(r.data);}).catch(e=>{if(!c.signal.aborted)notify(errorText(e),'error');});return()=>c.abort();},[revision,notify]);
  const generate=useCallback(async values=>{setBusy(true);try{const {data}=await ep1.post(`${root}/preview`,values,auth());setSelection(values);setRows(data.rows);}catch(e){notify(errorText(e),'error');}finally{setBusy(false);}},[notify]);
  const save=useCallback(async drafts=>{setBusy(true);try{const {data}=await ep1.post(`${root}/save`,{...selection,rows:drafts},auth());notify(`${data.saved} fee configuration entries saved. Existing entries updated without duplicates.`);setRows(null);}catch(e){notify(`Save could not be confirmed. Reload the grid before retrying. ${errorText(e)}`,'error');}finally{setBusy(false);}},[selection,notify]);
  const back=useCallback(()=>setRows(null),[]);
  return <Box sx={{p:2,minWidth:0}}><Typography variant="h5" sx={{mb:2}}>Fee configuration wizard new</Typography><Stepper activeStep={rows?1:0} sx={{mb:3}}>{['Select fee combinations','Amounts and semester application'].map(title=><Step key={title}><StepLabel>{title}</StepLabel></Step>)}</Stepper>{busy&&<LinearProgress sx={{mb:2}}/>}<Box sx={{display:rows?'none':'block'}}><FeeNewSelections options={options} onGenerate={generate} busy={busy} onAdd={onAdd}/></Box>{rows&&<FeeNewGridEditor rows={rows} onSave={save} onBack={back} onAdd={onAdd} busy={busy}/>}<SourceDialog path={source} onClose={()=>{setSource('');setRevision(n=>n+1);if(rows){setRows(null);notify('Master data refreshed. Generate the fee grid again.','info');}}}/><Notice notice={notice} onClose={()=>setNotice(null)}/></Box>;
}
