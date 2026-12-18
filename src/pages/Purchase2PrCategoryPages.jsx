import React, {memo, useCallback, useEffect, useMemo, useState} from 'react';
import {Alert, Autocomplete, Box, Button, Chip, Dialog, DialogContent, DialogTitle, IconButton, LinearProgress, MenuItem, Snackbar, Stack, Tab, Table, TableBody, TableCell, TableHead, TableRow, Tabs, TextField, Typography} from '@mui/material';
import {Add, Close, Delete, Edit, Refresh, Save} from '@mui/icons-material';
import {DataGrid, GridToolbar} from '@mui/x-data-grid';
import ep1 from '../api/ep1';
import global1 from './global1';
import MenuPageShell from './MenuPageShell';
import {formatTime12Hour} from '../utils/formatTime12Hour';

const api='/api/v2/purchase2/pr-category';
const auth=()=>({headers:{Authorization:`Bearer ${global1.token}`}});
const messageOf=error=>error.response?.data?.message||error.message;
const Shell=memo(function Shell({title,children}){return <MenuPageShell title={title}><Stack spacing={2} sx={{p:2}}>{children}</Stack></MenuPageShell>;});
const blank=()=>({category:'',active:'Yes',levels:[{level:1,title:'',approvername:'',approveremail:''}]});
const addOption={add:true,name:'Add new user'};

export const CategoryWorkflowEditor=memo(function CategoryWorkflowEditor({record,options,onSave,onAdd}){
  const [draft,setDraft]=useState(()=>record||blank()),[busy,setBusy]=useState(false);
  const change=(index,patch)=>setDraft(prev=>({...prev,levels:prev.levels.map((row,i)=>i===index?{...row,...patch}:row)}));
  return <Stack component="form" spacing={2} onSubmit={async event=>{event.preventDefault();setBusy(true);try{if(await onSave(draft))setDraft(blank());}finally{setBusy(false);}}}>
    <Stack direction={{xs:'column',md:'row'}} spacing={2}>
      <Autocomplete sx={{minWidth:260}} options={['Add new category',...options.categories]} value={draft.category||null} onChange={(_,value)=>value==='Add new category'?onAdd('/purchase2/itemcategoryds2'):setDraft(prev=>({...prev,category:value||''}))} renderInput={params=><TextField {...params} required label="Category"/>}/>
      <TextField select label="Active" value={draft.active} onChange={event=>setDraft(prev=>({...prev,active:event.target.value}))}>{['Yes','No'].map(value=><MenuItem key={value} value={value}>{value}</MenuItem>)}</TextField>
    </Stack>
    {draft.levels.map((level,index)=><Stack key={index} direction={{xs:'column',md:'row'}} spacing={1} alignItems={{xs:'stretch',md:'center'}}>
      <TextField required label="Level" type="number" value={level.level} inputProps={{min:1,step:1}} onChange={event=>change(index,{level:event.target.value})} sx={{width:100}}/>
      <TextField label="Level title" value={level.title} onChange={event=>change(index,{title:event.target.value})}/>
      <Autocomplete sx={{minWidth:280,flex:1}} options={[addOption,...options.users]} value={options.users.find(user=>user.email?.toLowerCase()===level.approveremail?.toLowerCase())||null} getOptionLabel={user=>user.add?user.name:`${user.name||''} (${user.email})`} isOptionEqualToValue={(a,b)=>a.email===b.email} onChange={(_,user)=>user?.add?onAdd('/non-student-user-2'):change(index,{approvername:user?.name||'',approveremail:user?.email||''})} renderInput={params=><TextField {...params} required label="Approver"/>}/>
      <TextField label="Approver email" value={level.approveremail} InputProps={{readOnly:true}}/>
      <IconButton title="Remove level" disabled={draft.levels.length===1||busy} onClick={()=>setDraft(prev=>({...prev,levels:prev.levels.filter((_,i)=>i!==index)}))}><Delete/></IconButton>
    </Stack>)}
    <Stack direction="row" spacing={1}><Button startIcon={<Add/>} disabled={busy} onClick={()=>setDraft(prev=>({...prev,levels:[...prev.levels,{level:Math.max(0,...prev.levels.map(row=>Number(row.level)||0))+1,title:'',approvername:'',approveremail:''}]}))}>Add level</Button><Button type="submit" startIcon={<Save/>} variant="contained" disabled={busy}>Save workflow</Button><Button disabled={busy} onClick={()=>setDraft(blank())}>Reset</Button></Stack>
  </Stack>;
});
const WorkflowList=memo(function WorkflowList({rows,selected,onSelect,onEdit}){
  const columns=useMemo(()=>[{field:'category',headerName:'Category',flex:1,minWidth:180},{field:'active',headerName:'Active',width:100},{field:'levels',headerName:'Approval levels',flex:2,minWidth:280,renderCell:({row})=>row.levels.map(level=>`${level.level}. ${level.title||''} - ${level.approvername||level.approveremail}`).join('; ')},{field:'edit',headerName:'Actions',width:100,renderCell:({row})=><IconButton title="Edit workflow" onClick={()=>onEdit(row)}><Edit/></IconButton>}],[onEdit]);
  return <Box sx={{height:360}}><DataGrid rows={rows} getRowId={row=>row._id} checkboxSelection rowSelectionModel={selected} onRowSelectionModelChange={onSelect} columns={columns} slots={{toolbar:GridToolbar}} getRowHeight={()=>'auto'} sx={{'& .MuiDataGrid-cell':{whiteSpace:'normal',py:1}}}/></Box>;
});
export function Purchase2PrCategoryWorkflowPage(){
  const [rows,setRows]=useState([]),[options,setOptions]=useState({categories:[],users:[]}),[selected,setSelected]=useState([]),[edit,setEdit]=useState(null),[version,setVersion]=useState(0),[busy,setBusy]=useState(false),[notice,setNotice]=useState(null),[source,setSource]=useState('');
  const load=useCallback(async()=>{setBusy(true);try{const [list,choices]=await Promise.all([ep1.get(`${api}/workflows`,auth()),ep1.get(`${api}/options`,auth())]);setRows(list.data);setOptions(choices.data);}catch(error){setNotice({severity:'error',text:messageOf(error)});}finally{setBusy(false);}},[]);
  useEffect(()=>{load();},[load]);
  const save=useCallback(async draft=>{try{await ep1.post(`${api}/workflows`,{...draft,id:draft._id},auth());setNotice({severity:'success',text:'Category workflow saved'});await load();setEdit(null);return true;}catch(error){setNotice({severity:'error',text:messageOf(error)});return false;}},[load]);
  const editRow=useCallback(row=>{setEdit(row);setVersion(value=>value+1);},[]);
  return <Shell title="Categorywise PR workflow">{busy&&<LinearProgress/>}<CategoryWorkflowEditor key={version} record={edit} options={options} onSave={save} onAdd={setSource}/>
    <Stack direction="row" spacing={1}><Button startIcon={<Refresh/>} onClick={load}>Refresh</Button><Button startIcon={<Delete/>} color="error" disabled={!selected.length||busy} onClick={async()=>{if(!window.confirm('Delete selected workflows? Existing approvals keep their saved levels.'))return;try{await ep1.post(`${api}/workflows/delete`,{ids:selected},auth());setSelected([]);await load();setNotice({severity:'success',text:'Workflows deleted'});}catch(error){setNotice({severity:'error',text:messageOf(error)});}}}>Delete selected</Button></Stack>
    <WorkflowList rows={rows} selected={selected} onSelect={setSelected} onEdit={editRow}/>
    <Dialog open={!!source} onClose={()=>{setSource('');load();}} fullWidth maxWidth="lg"><DialogTitle>Add master entry<IconButton title="Close" sx={{float:'right'}} onClick={()=>{setSource('');load();}}><Close/></IconButton></DialogTitle><DialogContent>{source&&<iframe title="Master entry" src={`${source}?embedded=1`} style={{border:0,width:'100%',height:'70vh'}}/>}</DialogContent></Dialog>
    <Snackbar open={!!notice} autoHideDuration={6000} anchorOrigin={{vertical:'top',horizontal:'center'}} onClose={()=>setNotice(null)}><Alert variant="filled" severity={notice?.severity} onClose={()=>setNotice(null)}>{notice?.text}</Alert></Snackbar>
  </Shell>;
}
export const PrCategoryApprovalHistory=memo(function PrCategoryApprovalHistory({history=[]}){
  if(!history.length)return null;
  return <Box sx={{overflowX:'auto'}}><Typography variant="h6">Category approval history</Typography><Table size="small"><TableHead><TableRow>{['Level','Reviewer','Date / time (IST)','Decision','Comments','Quantity changes / item comments'].map(label=><TableCell key={label}>{label}</TableCell>)}</TableRow></TableHead><TableBody>{history.map((row,index)=><TableRow key={index}><TableCell>{row.level} {row.title}</TableCell><TableCell>{row.approvername}<br/>{row.approveremail}</TableCell><TableCell>{formatTime12Hour(row.date)}</TableCell><TableCell>{row.action}</TableCell><TableCell sx={{whiteSpace:'pre-wrap'}}>{row.comments||'-'}</TableCell><TableCell>{row.items.map(item=><div key={item.id}>{item.itemname}: {item.previousquantity} → {item.quantity}{item.comments?` — ${item.comments}`:''}</div>)}</TableCell></TableRow>)}</TableBody></Table></Box>;
});
export function PrCategoryAssignmentDetails({header,items=[]}) {
  return <Stack spacing={2} sx={{mt:2}}><Typography variant="h6">Reviewed PR items — {header.prnumber}</Typography><Box sx={{overflowX:'auto'}}><Table size="small"><TableHead><TableRow>{['Item / code','Requested quantity','Final quantity','Unit','Item approval comments'].map(label=><TableCell key={label}>{label}</TableCell>)}</TableRow></TableHead><TableBody>{items.map(item=><TableRow key={item._id}><TableCell>{item.itemname}<br/>{item.itemcode}</TableCell><TableCell>{item.requestedquantity??item.quantity}</TableCell><TableCell>{item.quantity}</TableCell><TableCell>{item.unit}</TableCell><TableCell sx={{whiteSpace:'pre-wrap'}}>{item.approvalcomments||'-'}</TableCell></TableRow>)}</TableBody></Table></Box><PrCategoryApprovalHistory history={header.categoryapprovalhistory}/></Stack>;
}
export function PrCategoryReviewEditor({data,onAction,onRoute}){
  const [items,setItems]=useState(()=>data.items.map(row=>({...row,reviewcomments:''}))),[comments,setComments]=useState(''),[busy,setBusy]=useState(false);
  const header=data.header,current=header.categorylevels?.find(row=>Number(row.level)===Number(header.categorylevel));
  const canReview=header.categoryapprovalstatus==='Pending'&&(/^All$/i.test(global1.role)||current?.approveremail?.toLowerCase()===String(global1.user).toLowerCase());
  const submit=async action=>{setBusy(true);try{await onAction({action,level:header.categorylevel,comments,items:items.map(row=>({id:row._id,quantity:row.quantity,comments:row.reviewcomments}))});}finally{setBusy(false);}};
  return <Stack spacing={2}><Stack direction="row" spacing={1}><Chip label={header.category}/><Chip label={header.categoryapprovalstatus}/><Typography>Current level: {header.categorylevel} — {current?.approvername}</Typography></Stack>
    {header.categoryapprovalstatus==='Unrouted'&&onRoute&&<Button variant="contained" disabled={busy} onClick={async()=>{setBusy(true);try{await onRoute();}finally{setBusy(false);}}}>Submit PR for category routing</Button>}
    <Box sx={{overflowX:'auto'}}><Table size="small"><TableHead><TableRow>{['Item / code','Requested quantity','Quantity','Unit','Previous comments','Reviewer comments'].map(value=><TableCell key={value}>{value}</TableCell>)}</TableRow></TableHead><TableBody>{items.map((row,index)=><TableRow key={row._id}><TableCell>{row.itemname}<br/>{row.itemcode}</TableCell><TableCell>{row.requestedquantity??row.quantity}</TableCell><TableCell><TextField label={`Quantity for ${row.itemname}`} type="number" value={row.quantity} disabled={!canReview||busy} inputProps={{min:0.000001,step:'any'}} onChange={event=>setItems(prev=>prev.map((item,i)=>i===index?{...item,quantity:event.target.value}:item))} sx={{minWidth:110}}/></TableCell><TableCell>{row.unit}</TableCell><TableCell sx={{whiteSpace:'pre-wrap'}}>{row.approvalcomments||'-'}</TableCell><TableCell><TextField label={`Comments for ${row.itemname}`} multiline value={row.reviewcomments} disabled={!canReview||busy} onChange={event=>setItems(prev=>prev.map((item,i)=>i===index?{...item,reviewcomments:event.target.value}:item))}/></TableCell></TableRow>)}</TableBody></Table></Box>
    {canReview&&<><TextField label="Approval comments" multiline minRows={2} value={comments} onChange={event=>setComments(event.target.value)} disabled={busy}/><Stack direction="row" spacing={1}><Button variant="contained" disabled={busy||items.some(row=>!Number.isFinite(Number(row.quantity))||Number(row.quantity)<=0)} onClick={()=>submit('approve')}>Approve level</Button><Button color="error" variant="outlined" disabled={busy||!comments.trim()} onClick={()=>submit('reject')}>Reject PR</Button></Stack></>}
    <PrCategoryApprovalHistory history={header.categoryapprovalhistory}/>
  </Stack>;
}
const RequestList=memo(function RequestList({rows,onOpen}){
  const columns=useMemo(()=>[{field:'prnumber',headerName:'PR number',width:230},{field:'category',headerName:'Category',width:170},{field:'requestedby',headerName:'Requested by',width:180},{field:'categorylevel',headerName:'Level',width:80},{field:'categoryapprovalstatus',headerName:'Approval status',width:180},{field:'totalamount',headerName:'Total',type:'number',width:130},{field:'open',headerName:'Review',width:100,renderCell:({row})=><Button onClick={()=>onOpen(row)}>Open</Button>}],[onOpen]);
  return <Box sx={{height:440}}><DataGrid rows={rows} getRowId={row=>row._id} columns={columns} slots={{toolbar:GridToolbar}}/></Box>;
});
export function Purchase2PrCategoryApprovalPage(){
  const [rows,setRows]=useState([]),[tab,setTab]=useState('Pending'),[search,setSearch]=useState(''),[data,setData]=useState(null),[busy,setBusy]=useState(false),[notice,setNotice]=useState(null);
  const load=useCallback(async()=>{setBusy(true);try{setRows((await ep1.get(`${api}/requests`,auth())).data);}catch(error){setNotice({severity:'error',text:messageOf(error)});}finally{setBusy(false);}},[]);
  useEffect(()=>{load();},[load]);
  const open=useCallback(async row=>{setBusy(true);try{setData((await ep1.get(`${api}/requests/${row._id}`,auth())).data);}catch(error){setNotice({severity:'error',text:messageOf(error)});}finally{setBusy(false);}},[]);
  const visible=useMemo(()=>rows.filter(row=>row.categoryapprovalstatus===tab&&[row.prnumber,row.category,row.requestedby,row.requestedbyemail].join(' ').toLowerCase().includes(search.toLowerCase())),[rows,tab,search]);
  return <Shell title="Categorywise PR approval">{busy&&<LinearProgress/>}<Stack direction="row" spacing={1}><TextField label="Search PR, category or requester" value={search} onChange={event=>setSearch(event.target.value)}/><Button startIcon={<Refresh/>} onClick={load}>Refresh</Button></Stack><Tabs value={tab} onChange={(_,value)=>setTab(value)}>{['Pending','Approved','Rejected','Unrouted'].map(value=><Tab key={value} label={`${value==='Unrouted'?'Awaiting submission':value} (${rows.filter(row=>row.categoryapprovalstatus===value).length})`} value={value}/>)}</Tabs><RequestList rows={visible} onOpen={open}/>
    <Dialog open={!!data} onClose={()=>setData(null)} fullWidth maxWidth="lg">
      <DialogTitle sx={{fontSize:'20px !important',overflowWrap:'anywhere'}}>{data?.header.prnumber}<IconButton title="Close review" sx={{float:'right'}} onClick={()=>setData(null)}><Close/></IconButton></DialogTitle>
      <DialogContent>{data&&<PrCategoryReviewEditor key={`${data.header._id}:${data.header.categorylevel}:${data.header.categoryapprovalstatus}`} data={data} onRoute={async()=>{try{await ep1.post(`${api}/requests/${data.header._id}/submit`,{},auth());setData(null);await load();setNotice({severity:'success',text:'PR submitted for category routing'});}catch(error){setNotice({severity:'error',text:messageOf(error)});}}} onAction={async body=>{
        try {
          await ep1.post(`${api}/requests/${data.header._id}/action`,body,auth());
          setNotice({severity:'success',text:body.action==='reject'?'PR rejected':'Approval recorded. Updated quantities and comments saved.'});
          setData(null);await load();
        }catch(error){setNotice({severity:'error',text:messageOf(error)});}
      }}/>}</DialogContent>
    </Dialog>
    <Snackbar open={!!notice} autoHideDuration={6000} anchorOrigin={{vertical:'top',horizontal:'center'}} onClose={()=>setNotice(null)}><Alert variant="filled" severity={notice?.severity} onClose={()=>setNotice(null)}>{notice?.text}</Alert></Snackbar>
  </Shell>;
}
