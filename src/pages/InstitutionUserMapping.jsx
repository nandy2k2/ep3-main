import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Autocomplete, Box, Button, LinearProgress, Snackbar, Stack, TextField } from '@mui/material';
import { DataGrid, GridToolbar } from '@mui/x-data-grid';
import { Edit, Save, RestartAlt } from '@mui/icons-material';
import MenuPageShell from './MenuPageShell';
import api from '../api/ep1';
import global1 from './global1';
const root = '/api/v2/institution-user-mapping';
const config = () => ({ headers: { Authorization: `Bearer ${global1.token}` } });
const label = user => `${user.name || user.username || ''} (${user.email || user.useremail || ''})`;

export function InstitutionUserMappingEditor({ institutions, initial, onSave, onClear, busy }) {
  const [institution, setInstitution] = useState(null);
  const [user, setUser] = useState(null);
  const [search, setSearch] = useState('');
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    setInstitution(institutions.find(row => row._id === initial?.institutionid) || null);
    setUser(initial ? { _id: initial.userid, name: initial.username, email: initial.useremail } : null);
    setSearch('');
  }, [initial, institutions]);
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const result = await api.get(`${root}/users`, { ...config(), params: { search }, signal: controller.signal });
        if (!controller.signal.aborted) setUsers(result.data.data || []);
      } catch { if (!controller.signal.aborted) setUsers([]); }
      finally { if (!controller.signal.aborted) setLoading(false); }
    }, 300);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [search]);
  const options = user && !users.some(row => row._id === user._id) ? [user, ...users] : users;
  return <Stack spacing={2} component="form" onSubmit={event => { event.preventDefault(); onSave({ id: initial?._id, institutionid: institution?._id, userid: user?._id }); }}>
    <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
      <Autocomplete fullWidth options={institutions} value={institution} isOptionEqualToValue={(a, b) => a._id === b._id} getOptionLabel={row => row.institution || ''} onChange={(_, value) => setInstitution(value)} renderInput={params => <TextField {...params} label="Institution" required />} />
      <Autocomplete fullWidth options={options} value={user} loading={loading} filterOptions={items => items} isOptionEqualToValue={(a, b) => a._id === b._id} getOptionLabel={label} onChange={(_, value) => setUser(value)} onInputChange={(_, value, reason) => { if (reason === 'input' || reason === 'clear') setSearch(value); }} renderInput={params => <TextField {...params} label="User" required />} />
      <TextField fullWidth label="User email" value={user?.email || ''} InputProps={{ readOnly: true }} />
    </Stack>
    <Stack direction="row" spacing={1}><Button type="submit" variant="contained" startIcon={<Save />} disabled={busy || !institution || !user}>Save</Button><Button startIcon={<RestartAlt />} onClick={() => { setInstitution(null); setUser(null); setSearch(''); onClear?.(); }}>Clear</Button></Stack>
  </Stack>;
}
const Results = memo(function Results({ rows, onEdit }) {
  const columns = useMemo(() => [
    { field: 'actions', headerName: 'Actions', width: 95, renderCell: ({ row }) => <Button aria-label="Edit mapping" onClick={() => onEdit(row)}><Edit /></Button> },
    { field: 'institution', headerName: 'Institution', flex: 1, minWidth: 220 },
    { field: 'username', headerName: 'User', flex: 1, minWidth: 190 },
    { field: 'useremail', headerName: 'User email', flex: 1, minWidth: 240 }
  ], [onEdit]);
  return <Box sx={{ height: 500 }}><DataGrid rows={rows} getRowId={row => row._id} columns={columns} getRowHeight={() => 'auto'} sx={{ '& .MuiDataGrid-cell': { whiteSpace: 'normal', py: 1 } }} slots={{ toolbar: GridToolbar }} slotProps={{ toolbar: { showQuickFilter: true } }} disableRowSelectionOnClick /></Box>;
});
export default function InstitutionUserMapping() {
  const [institutions, setInstitutions] = useState([]), [rows, setRows] = useState([]), [initial, setInitial] = useState(null), [busy, setBusy] = useState(false), [notice, setNotice] = useState(null);
  const edit = useCallback(row => setInitial(row), []);
  const load = useCallback(async () => {
    const [options, mappings] = await Promise.all([api.get(`${root}/options`, config()), api.get(root, config())]);
    setInstitutions(options.data.institutions || []); setRows(mappings.data.data || []);
  }, []);
  useEffect(() => { load().catch(error => setNotice({ severity: 'error', text: error.response?.data?.message || 'Unable to load institution mappings' })); }, [load]);
  const save = async values => {
    setBusy(true);
    try { await api.post(`${root}/save`, values, config()); await load(); setInitial(null); setNotice({ severity: 'success', text: 'Institution user mapping saved' }); }
    catch (error) { setNotice({ severity: 'error', text: error.response?.data?.message || 'Unable to save mapping' }); }
    finally { setBusy(false); }
  };
  return <MenuPageShell title="Institution User mapping"><Stack spacing={3} sx={{ p: 3 }}>{busy && <LinearProgress />}<InstitutionUserMappingEditor institutions={institutions} initial={initial} onSave={save} onClear={() => setInitial(null)} busy={busy} /><Results rows={rows} onEdit={edit} /></Stack><Snackbar open={Boolean(notice)} autoHideDuration={5000} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }} onClose={() => setNotice(null)}><Alert severity={notice?.severity || 'success'} onClose={() => setNotice(null)}>{notice?.text}</Alert></Snackbar></MenuPageShell>;
}
