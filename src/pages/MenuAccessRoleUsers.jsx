import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Box, Button, Dialog, DialogContent, DialogTitle, Grid, IconButton, LinearProgress, Snackbar, Stack, TextField, Tooltip, Typography } from '@mui/material';
import { Close, Edit, Refresh, Save } from '@mui/icons-material';
import { DataGrid, GridToolbar } from '@mui/x-data-grid';
import { managementRequest } from './ManageAllUsersPages';

const fields = [
  ['name','Name'],['phone','Phone'],['password','Password'],['designation','Designation'],['department','Department'],['institution','Institution'],
  ['address','Address'],['city','City'],['state','State'],['country','Country'],['pincode','PIN code'],['gender','Gender'],['dob','Date of birth'],['biometricid','Biometric ID'],
  ['regno','Enrollment no'],['rollno','Roll no'],['academicyear','Academic year'],['regulation','Regulation'],['program','Program'],['programcode','Program code'],['semester','Semester'],['section','Section'],['admissionyear','Admission year'],['status','Status']
];
const valueOf = (row, field) => field === 'dob' ? String(row[field] || '').slice(0, 10) : String(row[field] ?? '');
const UserGrid = memo(function UserGrid({ rows, onEdit, busy }) {
  const columns = useMemo(() => [
    { field: 'serial', headerName: 'Sr No', width: 80 },
    { field: 'actions', headerName: 'Actions', width: 90, sortable: false, renderCell: ({ row }) => <Tooltip title="Edit user details"><IconButton aria-label={`Edit user ${row.email}`} disabled={busy} onClick={() => onEdit(row)}><Edit /></IconButton></Tooltip> },
    ...[['name','Name'],['email','Email / Username'],['password','Password'],...fields.filter(([field]) => !['name','password'].includes(field)),['role','Role']].map(([field, headerName]) => ({ field, headerName, width: ['name','email','address','institution','password'].includes(field) ? 230 : 150, renderCell: ({ row }) => <Typography fontSize={13} sx={{ whiteSpace: 'normal', overflowWrap: 'anywhere' }}>{valueOf(row, field)}</Typography> }))
  ], [onEdit, busy]);
  return <Box sx={{ height: 560 }}><DataGrid rows={rows} getRowId={row => row._id} columns={columns} loading={busy} getRowHeight={() => 'auto'} sx={{ '& .MuiDataGrid-cell': { py: 1, whiteSpace: 'normal', overflowWrap: 'anywhere' } }} disableRowSelectionOnClick slots={{ toolbar: GridToolbar }} slotProps={{ toolbar: { showQuickFilter: true } }} pageSizeOptions={[25,50,100]} initialState={{ pagination: { paginationModel: { pageSize: 25 } } }} /></Box>;
});
function UserEditor({ row, busy, onSave }) {
  const [draft, setDraft] = useState(() => Object.fromEntries(fields.map(([field]) => [field, valueOf(row, field)])));
  return <Stack component="form" spacing={2} sx={{ pt: 1 }} onSubmit={event => {
    event.preventDefault();
    onSave(Object.fromEntries(fields.filter(([field]) => draft[field] !== valueOf(row, field)).map(([field]) => [field, draft[field]])));
  }}><Grid container spacing={2} sx={{ ml: '-16px !important' }}>
    <Grid item xs={12} md={6}><TextField fullWidth size="small" label="Email / Username" value={row.email || ''} InputProps={{ readOnly: true }} /></Grid>
    <Grid item xs={12} md={6}><TextField fullWidth size="small" label="Role" value={row.role || ''} InputProps={{ readOnly: true }} /></Grid>
    {fields.map(([field,label]) => <Grid key={field} item xs={12} md={field === 'address' ? 12 : 6}><TextField fullWidth size="small" label={label} value={draft[field]} type={field === 'dob' ? 'date' : field === 'status' ? 'number' : 'text'} InputLabelProps={field === 'dob' ? { shrink: true } : undefined} multiline={field === 'address'} minRows={field === 'address' ? 2 : undefined} onChange={event => setDraft(previous => ({ ...previous, [field]: event.target.value }))} /></Grid>)}
  </Grid><Button sx={{ alignSelf:'flex-start' }} type="submit" variant="contained" startIcon={<Save />} disabled={busy}>Save user details</Button></Stack>;
}
export default function MenuAccessRoleUsers({ role }) {
  const [rows,setRows] = useState([]), [edit,setEdit] = useState(null), [busy,setBusy] = useState(false), [notice,setNotice] = useState(null);
  const load = useCallback(async signal => {
    setBusy(true);
    try { const users = await managementRequest(`/menu2/users?role=${encodeURIComponent(role)}`, undefined, signal); if (!signal?.aborted) setRows(users.map((row,index) => ({ ...row, serial:index+1 }))); }
    catch(error) { if (!signal?.aborted) setNotice({ error:true, text:error.response?.data?.message || error.message }); }
    finally { if (!signal?.aborted) setBusy(false); }
  },[role]);
  useEffect(() => { const controller = new AbortController(); load(controller.signal); return () => controller.abort(); },[load]);
  const save = async changes => {
    if (!Object.keys(changes).length) { setEdit(null); setNotice({ text:'No user details changed' }); return; }
    setBusy(true);
    try { const updated = await managementRequest('/menu2/users/update', { role, id:edit._id, changes }); setRows(previous => previous.map(row => row._id === updated._id ? { ...row, ...updated } : row)); setEdit(null); setNotice({ text:'User details updated' }); }
    catch(error) { setNotice({ error:true, text:error.response?.data?.message || error.message }); }
    finally { setBusy(false); }
  };
  return <Stack spacing={2}>{busy && <LinearProgress />}<Stack direction="row" justifyContent="space-between" alignItems="center"><Typography>{rows.length} users</Typography><Button startIcon={<Refresh />} disabled={busy} onClick={() => load()}>Refresh users</Button></Stack><UserGrid rows={rows} busy={busy} onEdit={setEdit} />
    <Dialog open={!!edit} fullWidth maxWidth="md" onClose={() => { if (!busy) setEdit(null); }}><DialogTitle sx={{ fontSize:'20px !important',lineHeight:1.4 }}>Edit user details<Tooltip title="Close"><IconButton sx={{ float:'right' }} disabled={busy} onClick={() => setEdit(null)}><Close /></IconButton></Tooltip></DialogTitle><DialogContent>{edit && <UserEditor key={edit._id} row={edit} busy={busy} onSave={save} />}</DialogContent></Dialog>
    <Snackbar open={!!notice} autoHideDuration={7000} onClose={() => setNotice(null)} anchorOrigin={{ vertical:'bottom',horizontal:'center' }}><Alert variant="filled" severity={notice?.error ? 'error' : 'success'} onClose={() => setNotice(null)}>{notice?.text}</Alert></Snackbar>
  </Stack>;
}
