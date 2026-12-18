import React,{useEffect,useMemo,useState} from 'react';
import {Alert,Autocomplete,Box,Button,Checkbox,Dialog,DialogContent,DialogTitle,Grid,LinearProgress,MenuItem,Paper,Snackbar,Stack,TextField,Typography} from '@mui/material';
import {Add,Delete,Edit,Print,Refresh,Save} from '@mui/icons-material';
import {DataGrid,GridToolbar} from '@mui/x-data-grid';
import MenuPageShell from './MenuPageShell';
import Purchase2PoAmountsEditor from './Purchase2PoAmountsEditor';
import {resolvePoDelivery} from '../utils/purchase2Delivery';
import ep1 from '../api/ep1';
import global1 from './global1';
import {calculatePoLine,summarizePo} from '../utils/purchase2Amounts';
import {openPurchase2PrintWindow} from './Purchase2PrintTemplates';
const root='/api/v2/purchase2/vendor-catalog',auth=()=>({headers:{Authorization:`Bearer ${global1.token}`}});
const vendorName=x=>x.vendorname||x.name||'';
const gridStyle={'& .l1-row':{bgcolor:'#e8f6ed','&:hover':{bgcolor:'#d7efdf'}},'& .MuiDataGrid-cell':{whiteSpace:'normal',lineHeight:1.4}};
function Lookup({label,options,value,onChange,onAdd,getLabel=x=>x}){const add={_id:'__add'};return <Autocomplete options={[add,...options]} value={value||null} getOptionLabel={x=>x===add?'+ Add':getLabel(x)} isOptionEqualToValue={(a,b)=>(a._id||a)===(b._id||b)} onChange={(_,v)=>v===add?onAdd():onChange(v)} renderInput={p=><TextField {...p} label={label}/>}/>;}
function Master({path,onClose}){return <Dialog open={!!path} fullWidth maxWidth="xl" onClose={onClose}><DialogTitle>Add master data<Button onClick={onClose}>Close</Button></DialogTitle><DialogContent sx={{height:'80vh'}}>{path&&<iframe title="Add master data" src={`${path}?embedded=1`} style={{height:'100%',width:'100%',border:0}}/>}</DialogContent></Dialog>;}
function Notices({notice,onClose}){return <Snackbar open={!!notice} autoHideDuration={7000} anchorOrigin={{vertical:'bottom',horizontal:'center'}} onClose={onClose}><Alert variant="filled" severity={notice?.severity||'success'} onClose={onClose}>{notice?.text}</Alert></Snackbar>;}
export function Purchase2VendorCatalogPage(){return <MenuPageShell title="Vendor-Item Catalog Mapping"><CatalogContent/></MenuPageShell>;}
function CatalogContent(){
 const [options,setOptions]=useState({vendors:[],categories:[]}),[vendor,setVendor]=useState(null),[items,setItems]=useState([]),[categories,setCategories]=useState([]),[verified,setVerified]=useState('Yes'),[search,setSearch]=useState(''),[matches,setMatches]=useState([]),[rows,setRows]=useState([]),[ids,setIds]=useState([]),[busy,setBusy]=useState(false),[notice,setNotice]=useState(null),[master,setMaster]=useState('');
 const notify=(text,severity='success')=>setNotice({text,severity});const run=async fn=>{setBusy(true);try{await fn();}catch(e){notify(e.response?.data?.message||e.message,'error');}finally{setBusy(false);}};
 const load=async()=>{setOptions((await ep1.get(`${root}/options`,auth())).data);setRows((await ep1.get(`${root}/mappings`,{...auth(),params:{vendorid:vendor?._id}})).data.data);setIds([]);};
 useEffect(()=>{run(load);},[vendor?._id]); // eslint-disable-line react-hooks/exhaustive-deps
 useEffect(()=>{const c=new AbortController(),timer=setTimeout(()=>ep1.get('/api/v2/purchase2/item-search',{params:{colid:global1.colid,search},signal:c.signal}).then(r=>setMatches(r.data.data||[])).catch(e=>{if(!c.signal.aborted)notify(e.message,'error');}),250);return()=>{clearTimeout(timer);c.abort();};},[search]);
 return <Stack spacing={2} sx={{p:2}}>{busy&&<LinearProgress/>}<Grid container spacing={2}><Grid item xs={12} md={6}><Lookup label="Vendor" options={options.vendors} value={vendor} onChange={v=>{setVendor(v);setItems([]);setCategories([]);}} getLabel={vendorName} onAdd={()=>setMaster('/purchase2/vendords2')}/></Grid><Grid item xs={12} md={6}><Autocomplete multiple disableCloseOnSelect options={matches} value={items} inputValue={search} onInputChange={(_,v,reason)=>{if(reason==='input')setSearch(v);}} getOptionLabel={x=>`${x.itemname} (${x.itemcode})`} isOptionEqualToValue={(a,b)=>a._id===b._id} onChange={(_,v)=>setItems(v)} renderOption={(p,x,{selected})=><li {...p}><Checkbox checked={selected}/>{x.itemname} ({x.itemcode})</li>} renderInput={p=><TextField {...p} label="Items"/>}/><Button startIcon={<Add/>} onClick={()=>setMaster('/purchase2/itemmasterds2')}>Add item</Button></Grid><Grid item xs={12} md={8}><Autocomplete multiple disableCloseOnSelect options={options.categories} value={categories} onChange={(_,v)=>setCategories(v)} renderOption={(p,x,{selected})=><li {...p}><Checkbox checked={selected}/>{x}</li>} renderInput={p=><TextField {...p} label="Supplied categories"/>}/></Grid><Grid item xs={12} md={4}><TextField fullWidth select label="Verified mapping" value={verified} onChange={e=>setVerified(e.target.value)}>{['Yes','No'].map(v=><MenuItem key={v} value={v}>{v}</MenuItem>)}</TextField></Grid></Grid><Stack direction="row" spacing={1}><Button variant="contained" startIcon={<Save/>} disabled={busy||!vendor||(!items.length&&!categories.length)} onClick={()=>run(async()=>{await ep1.post(`${root}/mappings/save`,{vendorid:vendor._id,itemids:items.map(x=>x._id),categories,verified},auth());await load();setItems([]);setCategories([]);notify('Catalog mappings saved');})}>Save mappings</Button><Button startIcon={<Refresh/>} onClick={()=>run(load)}>Refresh</Button><Button startIcon={<Delete/>} disabled={busy||!ids.length} onClick={()=>{if(window.confirm('Delete selected mappings?'))run(async()=>{await ep1.post(`${root}/mappings/delete`,{ids},auth());await load();});}}>Delete selected</Button></Stack><Box sx={{height:450}}><DataGrid rows={rows} getRowId={r=>r._id} checkboxSelection rowSelectionModel={ids} onRowSelectionModelChange={setIds} slots={{toolbar:GridToolbar}} columns={[{field:'edit',headerName:'Edit',width:80,renderCell:({row})=><Button onClick={()=>{setVendor(options.vendors.find(v=>v._id===row.vendorid)||null);setVerified(row.verified||'No');setCategories(row.mappingtype==='Category'?[row.category]:[]);setItems(row.mappingtype==='Category'?[]:[{_id:row.itemid,itemname:row.item,itemcode:row.itemcode}]);}}><Edit/></Button>},...['vendorname','mappingtype','item','itemcode','category','verified','status'].map(field=>({field,headerName:field,minWidth:150,flex:1}))]}/></Box><Master path={master} onClose={()=>{setMaster('');run(load);}}/><Notices notice={notice} onClose={()=>setNotice(null)}/></Stack>;
}
const QuoteEditor=React.memo(function QuoteEditor({data,vendor,onSaved,onError}){
 const existing=data.quotes.find(q=>q.vendorid===vendor._id),[terms,setTerms]=useState(existing?.paymentterms||''),[busy,setBusy]=useState(false);
 const [lines,setLines]=useState(()=>data.items.map(item=>{const saved=existing?.lines.find(l=>l.pritemid===item._id);return {...calculatePoLine({...saved,id:item._id,pritemid:item._id,itemname:item.itemname,itemcode:item.itemcode,quantity:item.quantity,price:saved?.price??'',discounttype:saved?.discounttype||'Percentage',discount:saved?.discount||0,gst:saved?.gst||0}),price:saved?.price??''};}));
 const save=async()=>{setBusy(true);try{if(lines.some(l=>l.price===''||Number(l.price)<0))throw Error('Enter all quotation rates');await ep1.post(`${root}/quotation`,{prnumber:data.pr.prnumber,vendorid:vendor._id,paymentterms:terms,lines},auth());await onSaved();}catch(e){onError(e.response?.data?.message||e.message);}finally{setBusy(false);}};
 return <Paper variant="outlined" sx={{p:2}}><Typography variant="h6">Quotation · {vendorName(vendor)}</Typography>{busy&&<LinearProgress/>}<Box sx={{height:360,my:2}}><DataGrid rows={lines} processRowUpdate={row=>{const next=calculatePoLine(row,true);setLines(prev=>prev.map(l=>l.id===row.id?next:l));return next;}} onProcessRowUpdateError={e=>onError(e.message)} columns={[{field:'itemname',headerName:'Item',minWidth:180,flex:1},{field:'quantity',headerName:'Qty',width:80},...['price','discount','gst'].map(field=>({field,headerName:{price:'Unit rate',discount:'Discount',gst:'GST %'}[field],type:'number',width:110,editable:true})),{field:'discounttype',headerName:'Discount type',type:'singleSelect',valueOptions:['Percentage','Amount'],editable:true,width:150},...['subtotal','discountamount','gstamount','total'].map(field=>({field,headerName:field,width:130}))]}/></Box><TextField fullWidth multiline minRows={2} label="Payment terms" value={terms} onChange={e=>setTerms(e.target.value)}/><Typography sx={{my:1}}>Quotation total: {summarizePo(lines).total.toLocaleString('en-IN')}</Typography><Button startIcon={<Save/>} variant="contained" disabled={busy} onClick={save}>Save quotation</Button></Paper>;
});
export function Purchase2VendorComparisonPage(){return <MenuPageShell title="Vendor Comparison (CS)"><ComparisonContent/></MenuPageShell>;}
function DraftPoDialog({po,onClose,onSubmitted,vendors}){
 const [header,setHeader]=useState(null),[items,setItems]=useState([]),[busy,setBusy]=useState(false),[notice,setNotice]=useState(null);
 const [stores,setStores]=useState([]);
 const id=po?._id;
 useEffect(()=>{
  if(!id)return;
  const controller=new AbortController();
  setHeader(null);setItems([]);setNotice(null);setBusy(true);
  ep1.get(`${root}/draft-po/${id}`,{...auth(),signal:controller.signal})
   .then(({data})=>{if(!controller.signal.aborted){setHeader(data.header);setItems(data.items);}})
   .catch(e=>{if(!controller.signal.aborted)setNotice({text:e.response?.data?.message||e.message,severity:'error'});})
   .finally(()=>{if(!controller.signal.aborted)setBusy(false);});
  ep1.get('/api/v2/purchase2/storemasterds2',{...auth(),params:{colid:global1.colid},signal:controller.signal})
   .then(({data})=>{if(!controller.signal.aborted)setStores(data.data||[]);}).catch(()=>{});
  return ()=>controller.abort();
 },[id]);
 const locked=!!header && String(header.postatus||'Draft').toLowerCase()!=='draft';
 const delivery=resolvePoDelivery(header||{},stores);
 const save=async(submit=false)=>{
  setBusy(true);setNotice(null);
  try{
   const {data}=await ep1.post('/api/v2/purchase2/po-draft/save',{id,header,items},auth());
   setHeader(data.data.header);setItems(data.data.items);
   if(submit){
    const response=await ep1.post('/api/v2/purchase2/po-draft/action',{id,action:'submit'},auth());
    setHeader(response.data.data);
    setNotice({text:'PO submitted for approval',severity:'success'});
    await onSubmitted();
   }else setNotice({text:'Draft PO updated',severity:'success'});
  }catch(e){setNotice({text:e.response?.data?.message||e.message,severity:'error'});}
  finally{setBusy(false);}
 };
 return <Dialog open={!!po} fullWidth maxWidth="xl" onClose={()=>{if(!busy)onClose();}}>
  <DialogTitle><Stack direction="row" justifyContent="space-between">Draft PO {po?.poid}<Button disabled={busy} onClick={onClose}>Close</Button></Stack></DialogTitle>
  <DialogContent><Stack spacing={2} sx={{pt:1}}>
   {busy&&<LinearProgress/>}
   {notice&&<Alert severity={notice.severity}>{notice.text}</Alert>}
   {header&&<><Typography>{header.vendor} | PR {header.prnumber} | Approval: {header.approvalStatus || header.postatus}</Typography>
    <Autocomplete options={vendors} value={vendors.find(row=>row._id===header.vendorid)||null} getOptionLabel={vendorName} disabled={busy||locked} onChange={(_,row)=>{if(row)setHeader({...header,vendorid:row._id,vendor:vendorName(row)});}} renderInput={params=><TextField {...params} label="Vendor"/>}/>
    <Autocomplete options={stores} value={stores.find(row=>row._id===header.storeid)||null} getOptionLabel={row=>row.storename||row.name||''} disabled={busy||locked} onChange={(_,row)=>{if(row)setHeader({...header,storeid:row._id});}} renderInput={params=><TextField {...params} label="Receiving store"/>}/>
    <Box><Typography fontWeight={700}>{delivery.deliverylocation}</Typography><Typography>{delivery.deliveryaddress}</Typography><Typography>{[delivery.deliverycontactperson,delivery.deliveryphone,delivery.deliveryemail].filter(Boolean).join(' | ')}</Typography></Box>
    <TextField label="Payment terms" multiline minRows={2} value={header.terms||''} disabled={busy||locked} onChange={e=>setHeader({...header,terms:e.target.value})}/>
    <TextField label="Warranty" value={header.warranty||''} disabled={busy||locked} onChange={e=>setHeader({...header,warranty:e.target.value})}/>
    <TextField label="Delivery instructions" multiline value={header.deliveryinstructions||''} disabled={busy||locked} onChange={e=>setHeader({...header,deliveryinstructions:e.target.value})}/>
    <Purchase2PoAmountsEditor items={items} setItems={setItems} disabled={busy||locked}/>
    <Stack direction="row" spacing={1} flexWrap="wrap">
     <Button startIcon={<Print/>} disabled={busy} onClick={()=>openPurchase2PrintWindow('po',{header:{...header,...delivery,...summarizePo(items)},items:items.map(item=>calculatePoLine(item)),institution:header.storeunit||{}})}>Print preview</Button>
     <Button variant="outlined" startIcon={<Save/>} disabled={busy||locked} onClick={()=>save()}>Save draft changes</Button>
     <Button variant="contained" disabled={busy||locked} onClick={()=>save(true)}>Submit for approval</Button>
    </Stack>
   </>}
  </Stack></DialogContent>
 </Dialog>;
}
function ComparisonContent(){
 const [draftPo,setDraftPo]=useState(null);
 const [options,setOptions]=useState({vendors:[],prs:[]}),[pr,setPr]=useState(null),[vendor,setVendor]=useState(null),[data,setData]=useState(null),[busy,setBusy]=useState(false),[notice,setNotice]=useState(null),[master,setMaster]=useState(''),[revision,setRevision]=useState(0);
 const notify=(text,severity='error')=>setNotice({text,severity});const loadOptions=()=>ep1.get(`${root}/options`,auth()).then(r=>setOptions(r.data));useEffect(()=>{loadOptions().catch(e=>notify(e.message));},[]);
 const load=async()=>{setBusy(true);try{const r=await ep1.get(`${root}/comparison`,{...auth(),params:{prnumber:pr?.prnumber}});setData(r.data);setRevision(v=>v+1);}catch(e){notify(e.response?.data?.message||e.message);}finally{setBusy(false);}};
 const offers=useMemo(()=>data?data.rows.flatMap(item=>item.offers.map(offer=>({...offer,id:`${item.id}-${offer.vendorid}`,itemname:item.itemname,itemcode:item.itemcode,l1:item.l1vendors.includes(offer.vendorid)?'L1':'',paymentterms:data.quotes.find(q=>q.vendorid===offer.vendorid)?.paymentterms}))):[],[data]);
 const print=async()=>{const win=window.open('','_blank','width=1200,height=800');if(!win){notify('Allow popups to print');return;}win.document.body.textContent='Preparing comparative statement…';try{const r=await ep1.get('/api/v1/getinstitutionname',{params:{colid:global1.colid,user:global1.user,token:global1.token}});openPurchase2PrintWindow('vendorComparison',{comparison:data,institution:r.data?.data?.classes?.[0]||{}},win);}catch(e){win.close();notify(e.message);}};
 const generateDraft=async row=>{
  setBusy(true);
  try{
   const {data:result}=await ep1.post(`${root}/draft-po`,{prnumber:data.pr.prnumber,vendorid:row.id},auth());
   await load();
   setDraftPo(result.header);
   notify(`Draft PO ${result.header.poid} created`,'success');
  }catch(e){notify(e.response?.data?.message||e.message);}finally{setBusy(false);}
 };
 return <Stack spacing={2} sx={{p:2}}>{busy&&<LinearProgress/>}<Grid container spacing={2}><Grid item xs={12} md={6}><Lookup label="Purchase requisition" options={options.prs} value={pr} onChange={v=>{setPr(v);setData(null);setVendor(null);}} getLabel={x=>`${x.prnumber} · ${x.departmentname||''}`} onAdd={()=>setMaster('/purchase2-store-pr-request')}/></Grid><Grid item xs={12} md={6}><Button variant="contained" startIcon={<Refresh/>} disabled={busy||!pr} onClick={load}>Load PR quotations</Button></Grid></Grid>{data&&<><Lookup label="Vendor quotation" options={options.vendors} value={vendor} onChange={setVendor} getLabel={vendorName} onAdd={()=>setMaster('/purchase2/vendords2')}/>{vendor&&<QuoteEditor key={`${vendor._id}-${data.pr.prnumber}-${revision}`} data={data} vendor={vendor} onError={notify} onSaved={async()=>{await load();notify('Quotation saved','success');}}/>}<Paper sx={{p:2}}><Stack direction="row" justifyContent="space-between"><Typography variant="h6">Overall comparison</Typography><Button startIcon={<Print/>} disabled={!data.quotes.length} onClick={print}>Print Comparative Statement</Button></Stack>{data.orders?.map(po=><Stack key={po._id} direction="row" spacing={1} alignItems="center" flexWrap="wrap"><Typography>{po.poid} | Approval: {po.approvalStatus || po.postatus || 'Draft'}</Typography>{po.editable&&<Button startIcon={<Edit/>} onClick={()=>setDraftPo(po)}>Open / edit</Button>}</Stack>)}<Box sx={{height:300}}><DataGrid rows={data.totals} sx={gridStyle} getRowClassName={p=>p.row.l1?'l1-row':''} columns={[{field:'draft',headerName:'Draft PO',width:175,sortable:false,renderCell:({row})=>row.l1&&!data.drafts?.length&&<Button disabled={busy||!/^approved$/i.test(data.pr.status)} onClick={()=>generateDraft(row)}>Generate Draft PO</Button>},{field:'vendor',headerName:'Vendor',minWidth:180,flex:1},{field:'total',headerName:'Grand total',width:160},{field:'complete',headerName:'Coverage',width:160,valueGetter:p=>p.row.complete?'Complete':'Incomplete'},{field:'l1',headerName:'Rank',width:100,valueGetter:p=>p.row.l1?'L1':''},{field:'paymentterms',headerName:'Payment terms',minWidth:200,flex:1}]}/></Box></Paper><Paper sx={{p:2}}><Typography variant="h6">Itemwise comparison</Typography><Box sx={{height:450}}><DataGrid rows={offers} slots={{toolbar:GridToolbar}} sx={gridStyle} getRowClassName={p=>p.row.l1?'l1-row':''} columns={['itemname','itemcode','vendor','quantity','price','discounttype','discount','discountamount','gst','gstamount','total','l1','paymentterms'].map(field=>({field,headerName:field,minWidth:130,flex:field==='itemname'?1:undefined}))}/></Box></Paper></>}<Master path={master} onClose={()=>{setMaster('');loadOptions().catch(e=>notify(e.message));}}/><DraftPoDialog vendors={options.vendors} onSubmitted={load} po={draftPo} onClose={()=>setDraftPo(null)}/><Notices notice={notice} onClose={()=>setNotice(null)}/></Stack>;
}
