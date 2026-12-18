import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Autocomplete, Box, Button, Checkbox, Dialog, DialogContent, DialogTitle, FormControlLabel, IconButton, LinearProgress, Paper, Snackbar, Stack, Tab, Tabs, TextField, Tooltip, Typography } from '@mui/material';
import { Clear, Close, Delete, Edit, Save, Search, UnfoldLess, UnfoldMore } from '@mui/icons-material';
import { DataGrid, GridToolbar } from '@mui/x-data-grid';
import MenuPageShell from './MenuPageShell';
import { getActiveMenuPages } from './MenuAccessControlPage';
import { managementRequest } from './ManageAllUsersPages';
import { assignedHeadingPages, catalogGroupPages, changedMenuPages, groupAccessPages, menu2Groups, roleMenuPages } from '../utils/menuAccess2State';
import { invalidateEffectiveMenu } from '../utils/effectiveMenuAccess';
import MenuAccessRoleUsers from './MenuAccessRoleUsers';

const MenuSearch = memo(function MenuSearch({ label, onSearch }) {
  const [value,setValue]=useState('');
  return <Stack component="form" direction="row" spacing={1} onSubmit={event=>{event.preventDefault();onSearch(value.trim().toLowerCase());}}><TextField fullWidth size="small" label={label} value={value} onChange={event=>setValue(event.target.value)}/><Button type="submit" startIcon={<Search/>}>Search</Button><Tooltip title="Clear search"><IconButton aria-label="Clear search" onClick={()=>{setValue('');onSearch('');}}><Clear/></IconButton></Tooltip></Stack>;
});
const matchesMenu = (page,group,query) => `${group?.name || ''} ${group?.display || ''} ${page.title} ${page.displaytitle || ''} ${page.menugroup} ${page.path}`.toLowerCase().includes(query);
const AccessTree = memo(function AccessTree({ pages, disabled, onToggle, onEdit }) {
  const [query,setQuery]=useState('');
  const [collapsed, setCollapsed] = useState(() => { const manyAssigned=pages.filter(page=>page.access==='Allow').length>200;return new Set(menu2Groups(pages).filter(group=>manyAssigned||!group.pages.some(page=>page.access==='Allow')).map(group=>group.name)); });
  const tree=useRef(null);
  const groups = useMemo(() => menu2Groups(pages), [pages]);
  const search=useCallback(value=>{setQuery(value);if(value)setCollapsed(previous=>{const next=new Set(previous);groups.forEach(group=>{if(group.pages.some(page=>matchesMenu(page,group,value)))next.delete(group.name);});return next;});},[groups]);
  useEffect(()=>{if(query)tree.current?.querySelector('[data-search-match="true"]')?.scrollIntoView?.({block:'nearest'});},[query]);
  return <Stack spacing={1}><MenuSearch label="Search menu or page" onSearch={search}/>
    <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap"><Button disabled={disabled} onClick={() => onToggle(pages.map(row => row.path), true)}>Select all</Button><Button disabled={disabled} onClick={() => onToggle(pages.map(row => row.path), false)}>Deselect all</Button><Button startIcon={<UnfoldMore />} onClick={() => setCollapsed(new Set())}>Expand all</Button><Button startIcon={<UnfoldLess />} onClick={() => setCollapsed(new Set(groups.map(group => group.name)))}>Collapse all</Button></Stack>
    <Box ref={tree} component="ul" role="tree" aria-label="Role menu access" sx={{ listStyle: 'none', p: 0 }}>{groups.map(group => {
      const visible = group.pages.filter(page => !query || matchesMenu(page,group,query));
      if (!visible.length) return null;
      const count = group.pages.filter(page => page.access === 'Allow').length;
      const groupMatch=!!query&&`${group.name} ${group.display}`.toLowerCase().includes(query);
      return <Box component="li" role="treeitem" aria-selected={groupMatch} data-search-match={groupMatch} aria-expanded={!collapsed.has(group.name)} key={group.name} sx={{ borderBottom: '1px solid #ddd', py: 1, bgcolor:groupMatch?'#fff3cd':undefined }}><details open={!collapsed.has(group.name)} onToggle={event => {
        const open = event.currentTarget.open;
        setCollapsed(previous => {
          if (previous.has(group.name) === !open) return previous;
          const next = new Set(previous); if (open) next.delete(group.name); else next.add(group.name); return next;
        });
      }}><summary><FormControlLabel label={count > 0 ? group.display || group.name : group.name} control={<Checkbox disabled={disabled} checked={count === group.pages.length} indeterminate={count > 0 && count < group.pages.length} onClick={event => event.stopPropagation()} onChange={event => onToggle(group.pages.map(page => page.path), event.target.checked)} />} /><Typography component="span" variant="caption">{group.name}</Typography>{count > 0 && <Tooltip title="Edit group display title"><IconButton aria-label={`Edit group ${group.name}`} disabled={disabled} onClick={event => { event.preventDefault(); onEdit({ group: group.name, value: group.display }); }}><Edit /></IconButton></Tooltip>}</summary>
        {!collapsed.has(group.name) && <Box component="ul" role="group" sx={{ listStyle: 'none', pl: { xs: 1, md: 4 } }}>{visible.map(page => <Stack component="li" role="treeitem" aria-selected={!!query} data-search-match={!!query} sx={{bgcolor:query?'#fff3cd':undefined}} key={page.path} direction="row" alignItems="center"><FormControlLabel sx={{ flex: 1 }} control={<Checkbox disabled={disabled} checked={page.access === 'Allow'} onChange={event => onToggle([page.path], event.target.checked)} />} label={<Box><Typography>{page.access === 'Allow' ? page.displaytitle || page.title : page.title}</Typography><Typography variant="caption" color="text.secondary">{page.title} | {page.menugroup}</Typography></Box>} />{page.access === 'Allow' && <Tooltip title="Edit page display title"><IconButton aria-label={`Edit page ${page.title}`} disabled={disabled} onClick={() => onEdit({ path: page.path, value: page.displaytitle })}><Edit /></IconButton></Tooltip>}</Stack>)}</Box>}
      </details></Box>;
    })}</Box></Stack>;
});
function TitleEditor({ record, busy, onSave }) {
  const [value, setValue] = useState(record.value || '');
  const [order,setOrder]=useState(record.order??'');
  return <Stack component="form" spacing={2} sx={{ pt: 1 }} onSubmit={event => { event.preventDefault(); onSave(value,order); }}><TextField autoFocus fullWidth label={record.group ? 'Group display title' : 'Page display title'} value={value} inputProps={{ maxLength: 200 }} onChange={event => setValue(event.target.value)} />{record.group&&<TextField label="Group order (optional)" type="number" value={order} onChange={event=>setOrder(event.target.value)}/>}<Button type="submit" variant="contained" startIcon={<Save />} disabled={busy}>Save title</Button></Stack>;
}
const NewGroup = memo(function NewGroup({ pages, catalog, busy, onSave, onDelete }) {
  const [name, setName] = useState(''), [heading,setHeading]=useState(''), [display, setDisplay] = useState(''), [order,setOrder]=useState(''), [selected, setSelected] = useState([]), [deleted, setDeleted] = useState([]);
  const groups = useMemo(() => menu2Groups(pages).filter(group => group.pages.some(page => page.menugroup !== group.name)), [pages]);
  const available = useMemo(() => catalogGroupPages(catalog,name), [catalog,name]);
  const headings=useMemo(()=>[...new Set([name,...pages.filter(page=>page.access==='Allow').map(page=>page.groupname||page.menugroup)].filter(Boolean))],[name,pages]);
  const chooseHeading=value=>{setHeading(value);setSelected(assignedHeadingPages(pages,catalog,name,value.trim()));setDisplay(pages.find(page=>page.access==='Allow'&&(page.groupname||page.menugroup)===value.trim())?.groupdisplaytitle||'');setOrder(menu2Groups(pages).find(group=>group.name===value.trim())?.order??'');};
  return <Stack spacing={2}>
    <Autocomplete options={catalog.map(group => group.group)} value={name || null} disabled={busy} onChange={(_, value) => { const source=value||'';setName(source);setHeading(source);setSelected(assignedHeadingPages(pages,catalog,source,source));setDisplay(pages.find(page=>page.access==='Allow'&&(page.groupname||page.menugroup)===source)?.groupdisplaytitle||'');setOrder(menu2Groups(pages).find(group=>group.name===source)?.order??''); }} renderInput={params => <TextField {...params} label="Menu group" />} />
    <Autocomplete freeSolo options={headings} inputValue={heading} value={heading||null} disabled={busy||!name} onInputChange={(_,value)=>chooseHeading(value)} onChange={(_,value)=>chooseHeading(value||'')} renderInput={params=><TextField {...params} label="Display heading" inputProps={{...params.inputProps,maxLength:200}}/>}/>
    <TextField label="Group display name" value={display} onChange={event => setDisplay(event.target.value)} inputProps={{ maxLength: 200 }} />
    <TextField label="Group order (optional)" type="number" value={order} onChange={event=>setOrder(event.target.value)}/>
    <Autocomplete multiple disableCloseOnSelect disabled={busy || !name} options={available} value={selected} isOptionEqualToValue={(a, b) => a.path === b.path} getOptionLabel={page => `${page.title} | ${page.menugroup}`} onChange={(_, value) => setSelected(value)} renderOption={(props, page, state) => <li {...props} key={page.path}><Checkbox checked={state.selected} />{page.title} | {page.menugroup}</li>} renderInput={params => <TextField {...params} label="Pages" />} />
    <Stack direction="row" spacing={1}><Button disabled={!name || busy} onClick={() => setSelected(available)}>Select all pages</Button><Button disabled={busy} onClick={() => setSelected([])}>Deselect all</Button><Button startIcon={<Save />} variant="contained" disabled={busy || !name || !heading.trim() || !available.length} onClick={() => { const paths=selected.filter(page => available.some(option => option.path === page.path)).map(page => page.path); onSave(name, display.trim(), paths,heading.trim(),order); }}>Save group access</Button></Stack>
    {!!groups.length && <><Typography variant="h6">Display headings</Typography>{groups.map(group => <FormControlLabel key={group.name} label={`${group.display || group.name} (${group.pages.length})`} control={<Checkbox checked={deleted.includes(group.name)} onChange={(_, checked) => setDeleted(previous => checked ? [...previous, group.name] : previous.filter(name => name !== group.name))} />} />)}<Button color="error" startIcon={<Delete />} disabled={busy || !deleted.length} onClick={() => { if (window.confirm('Remove the selected display headings and all their pages from this role?')) onDelete(deleted); }}>Delete selected headings</Button></>}
  </Stack>;
});
const AssignedPages = memo(function AssignedPages({pages,busy,onEdit,onRemove}) {
  const [query,setQuery]=useState('');
  const rows=useMemo(()=>menu2Groups(pages.filter(page=>page.access==='Allow'&&(!query||matchesMenu(page,{name:page.groupname,display:page.groupdisplaytitle},query)))).sort((a,b)=>(a.order==null?Infinity:Number(a.order))-(b.order==null?Infinity:Number(b.order))||a.name.localeCompare(b.name)).flatMap(group=>[
    {id:`group:${group.name}`,isGroup:true,menu:group.name,groupdisplay:group.display||group.name,grouporder:group.order??'',displayValue:group.display,title:`${group.pages.length} ${group.pages.length===1?'page':'pages'}`},
    ...group.pages.map(page=>({...page,id:`page:${page.path}`,menu:'',groupdisplay:'',grouporder:''}))
  ]),[pages,query]);
  const columns=useMemo(()=>[
    {field:'menu',headerName:'Menu group',width:230},
    {field:'groupdisplay',headerName:'Group display name',width:230},
    {field:'grouporder',headerName:'Group order',width:110},
    {field:'menugroup',headerName:'Source menu group',width:230},
    {field:'title',headerName:'Page name',width:240},
    {field:'displaytitle',headerName:'Page display title',width:240},
    {field:'path',headerName:'Page link',width:260},
    {field:'actions',headerName:'Actions',width:130,renderCell:({row})=><Stack direction="row">
      <Tooltip title={row.isGroup?'Edit group display name':'Edit page display title'}><IconButton aria-label={row.isGroup?`Edit assigned group ${row.menu}`:`Edit assigned page ${row.title}`} disabled={busy} onClick={()=>onEdit(row.isGroup?{group:row.menu,value:row.displayValue}:{path:row.path,value:row.displaytitle})}><Edit/></IconButton></Tooltip>
      <Tooltip title={row.isGroup?'Remove group and all its pages from this role':'Remove page from this role'}><IconButton color="error" aria-label={row.isGroup?`Remove assigned group ${row.menu}`:`Remove assigned page ${row.title}`} disabled={busy} onClick={()=>onRemove(row.isGroup?{group:row.menu}:{path:row.path,title:row.title})}><Delete/></IconButton></Tooltip>
    </Stack>}
  ].map(column=>({...column,sortable:false,filterable:false})),[busy,onEdit,onRemove]);
  return <Stack spacing={2}>
    <MenuSearch label="Search assigned pages" onSearch={setQuery}/>
    <Typography>{rows.filter(row=>!row.isGroup).length} assigned {rows.filter(row=>!row.isGroup).length===1?'page':'pages'}</Typography>
    <Box sx={{height:560}}><DataGrid rows={rows} columns={columns} disableRowSelectionOnClick getRowClassName={({row})=>row.isGroup?'menu-group-row':''} getRowHeight={()=>'auto'}
      sx={{'& .menu-group-row':{bgcolor:'#e8edf2',fontWeight:700},'& .MuiDataGrid-cell':{whiteSpace:'normal',overflowWrap:'anywhere',py:1}}}
      slots={{toolbar:GridToolbar}} pageSizeOptions={[25,50,100]} initialState={{pagination:{paginationModel:{pageSize:50}}}}/>
    </Box>
  </Stack>;
});
function RoleEditor({ role, catalog }) {
  const [pages, setPages] = useState([]), [tab, setTab] = useState(0), [busy, setBusy] = useState(true), [notice, setNotice] = useState(''), [edit, setEdit] = useState(null);
  const savedPages=useRef([]);
  const openEdit=useCallback(record=>setEdit({...record,...(record.group?{order:menu2Groups(pages).find(group=>group.name===record.group)?.order??''}:{})}),[pages]);
  useEffect(() => { const controller = new AbortController(); managementRequest(`/menu2?role=${encodeURIComponent(role)}`, undefined, controller.signal).then(rules => { if (!controller.signal.aborted) {const next=roleMenuPages(catalog, rules, role);savedPages.current=next;setPages(next);} }).catch(error => { if (!controller.signal.aborted) setNotice(error.response?.data?.message || error.message); }).finally(() => { if (!controller.signal.aborted) setBusy(false); }); return () => controller.abort(); }, [role, catalog]);
  const persist = useCallback(async (next,scope) => {
    const selected=scope?new Set(scope):null;
    const changed=changedMenuPages(savedPages.current,next).filter(page=>!selected||selected.has(page.path));
    if(!changed.length){setPages(next);setNotice('No changes to save');return true;}
    setBusy(true); try { const result = await managementRequest('/menu2', { role, pages: changed }); const updated=new Map(changed.map(page=>[page.path,page]));savedPages.current=savedPages.current.map(page=>updated.get(page.path)||page);setPages(next); setNotice(result.message); invalidateEffectiveMenu(); return true; } catch (error) { setNotice(error.response?.data?.message || error.message); return false; } finally { setBusy(false); }
  }, [role]);
  const toggle = useCallback((paths, allowed) => { const selected = new Set(paths); setPages(previous => previous.map(page => selected.has(page.path) ? { ...page, access: allowed ? 'Allow' : 'Deny', ...(!allowed ? { displaytitle: '', groupdisplaytitle: '', groupname: page.menugroup } : {}) } : page)); }, []);
  const add = useCallback((name, display, paths,heading,order) => {const next=groupAccessPages(pages,catalog,name,paths,display,heading,order);return persist(next,changedMenuPages(pages,next).map(page=>page.path));}, [pages,catalog,persist]);
  const remove = useCallback(groups => {const next=pages.map(page => groups.includes(page.groupname) ? { ...page,access:'Deny',displaytitle:'',groupname:page.menugroup,groupdisplaytitle:'' } : page);return persist(next,changedMenuPages(pages,next).map(page=>page.path));}, [pages, persist]);
  const removeAssigned=useCallback(record=>{
    const label=record.group?`group "${record.group}" and all its assigned pages`:`page "${record.title}"`;
    if(!window.confirm(`Remove ${label} from role "${role}" only?`))return;
    const previous=new Map(savedPages.current.map(page=>[page.path,page]));
    const targets=new Set(pages.filter(page=>{
      const saved=previous.get(page.path);
      if(page.access!=='Allow'&&saved?.access!=='Allow')return false;
      return record.group?(page.groupname||page.menugroup)===record.group||(saved?.groupname||saved?.menugroup)===record.group:page.path===record.path;
    }).map(page=>page.path));
    const next=pages.map(page=>targets.has(page.path)?{...page,access:'Deny',displaytitle:'',groupdisplaytitle:'',groupname:page.menugroup}:page);
    return persist(next,[...targets]);
  },[pages,persist,role]);
  return <Stack spacing={2}>{busy && <LinearProgress />}<Tabs value={tab} variant="scrollable" scrollButtons="auto" onChange={(_, value) => setTab(value)}><Tab label="Access" /><Tab label="Add group" /><Tab label="Users" /><Tab label="Assigned pages" /></Tabs>
    {tab === 0 ? <>{!!pages.length&&<AccessTree pages={pages} disabled={busy} onToggle={toggle} onEdit={openEdit} />}<Button startIcon={<Save />} variant="contained" disabled={busy || !pages.length} onClick={() => persist(pages)}>Save role access</Button></> : tab === 1 ? <NewGroup pages={pages} catalog={catalog} busy={busy} onSave={add} onDelete={remove} /> : tab===2 ? <MenuAccessRoleUsers key={role} role={role} /> : <AssignedPages pages={pages} busy={busy} onEdit={openEdit} onRemove={removeAssigned}/>}
    <Dialog open={!!edit} onClose={() => { if (!busy) setEdit(null); }} fullWidth maxWidth="sm"><DialogTitle sx={{fontSize:'20px !important'}}>Edit display title</DialogTitle><DialogContent>{edit && <TitleEditor record={edit} busy={busy} onSave={async (value,order) => { const targets=pages.filter(page=>page.access==='Allow'&&(edit.group?page.groupname===edit.group:page.path===edit.path)).map(page=>page.path);const selected=new Set(targets);const next=pages.map(page=>!selected.has(page.path)?page:edit.group?{...page,groupdisplaytitle:value.trim(),grouporder:order===''?'':Number(order)}:{...page,displaytitle:value.trim()}); if (await persist(next,targets)) setEdit(null); }} />}</DialogContent></Dialog>
    <Snackbar open={!!notice} autoHideDuration={7000} onClose={() => setNotice('')} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}><Alert variant="filled" severity="info" onClose={() => setNotice('')}>{notice}</Alert></Snackbar>
  </Stack>;
}
function Content() {
  const catalog = useMemo(getActiveMenuPages, []), [roles, setRoles] = useState([]), [role, setRole] = useState(null), [master, setMaster] = useState(false), [notice, setNotice] = useState('');
  const load = useCallback(() => managementRequest('/menu2/roles').then(setRoles).catch(error => setNotice(error.response?.data?.message || error.message)), []);
  useEffect(() => { load(); }, [load]);
  const close = () => { setMaster(false); load(); };
  return <Stack spacing={2} sx={{ p: 2 }}><Typography variant="h5">Menu access control 2</Typography>{notice && <Alert severity="error">{notice}</Alert>}<Paper variant="outlined" sx={{ p: 2 }}><Autocomplete options={['+ Add new role', ...roles]} value={role} onChange={(_, value) => value === '+ Add new role' ? setMaster(true) : setRole(value)} renderInput={params => <TextField {...params} label="Role" />} /></Paper>{role && <RoleEditor key={role} role={role} catalog={catalog} />}
    <Dialog open={master} fullWidth maxWidth="lg" onClose={close}><DialogTitle>Role list<Tooltip title="Close"><IconButton onClick={close} sx={{ float: 'right' }}><Close /></IconButton></Tooltip></DialogTitle><DialogContent sx={{ height: '80vh', p: 0 }}><iframe title="Role list" src="/role-master?embedded=1" style={{ width: '100%', height: '100%', border: 0 }} /></DialogContent></Dialog>
  </Stack>;
}
export default function MenuAccessControl2Page() { return <MenuPageShell title="Menu access control 2"><Content /></MenuPageShell>; }
