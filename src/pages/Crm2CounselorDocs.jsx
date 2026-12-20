// CRM 2 Counselor Dashboard 2: approval status of the documents of the counselor's own leads (read only).
// Data: GET /api/v2/crm2-doc-approval/my-leads. Approving stays with the approvers in Document approvals.
import React, { memo, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Alert, Avatar, Box, Breadcrumbs, Card, CardActionArea, Chip, InputAdornment, LinearProgress, Link, Stack, TextField, ToggleButton, ToggleButtonGroup, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { RuleFolderOutlined, Search } from '@mui/icons-material';
import { DataGrid, GridToolbar } from '@mui/x-data-grid';
import ep1 from '../api/ep1';
import global1 from './global1';

const url = '/api/v2/crm2-doc-approval/my-leads';
const scope = () => ({ colid: global1.colid, token: global1.token, user: global1.user || global1.email });
const fmt = n => Number(n || 0).toLocaleString('en-IN');
const COLOR = '#7c3aed';
const STATUS = { Pending: '#d97706', Approved: '#16a34a', 'Sent back': '#dc2626', Withdrawn: '#64748b' };
const day = d => (d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '');

function useMyDocs(revision = 0) {
  const [state, setState] = useState({ loading: true });
  useEffect(() => {
    const c = new AbortController();
    setState(s => ({ ...s, loading: true, error: '' }));
    ep1.get(url, { params: scope(), signal: c.signal })
      .then(r => setState({ data: r.data?.data || [], counts: r.data?.counts || {} }))
      .catch(e => { if (!c.signal.aborted) setState({ error: e?.response?.data?.message || 'Unable to load document approvals', status: e?.response?.status }); });
    return () => c.abort();
  }, [revision]);
  return state;
}

const Stat = ({ n, label, color }) => (
  <Box sx={{ px: 1.75, py: 1, borderRadius: '14px', bgcolor: alpha(color, 0.08), minWidth: 84, textAlign: 'center' }}>
    <Typography component="div" sx={{ fontSize: '22px !important', fontWeight: 800, color }}>{n === undefined ? '–' : fmt(n)}</Typography>
    <Typography variant="caption" color="text.secondary">{label}</Typography>
  </Box>
);

export const MyDocsCard = memo(function MyDocsCard({ onOpen }) {
  const { counts, status } = useMyDocs();
  if (status === 403) return null;
  return (
    <Card elevation={0} sx={{ borderRadius: '20px', border: '1px solid', borderColor: alpha(COLOR, 0.2), boxShadow: `0 12px 32px ${alpha(COLOR, 0.08)}` }}>
      <CardActionArea onClick={onOpen} sx={{ p: 2.5 }} aria-label="Lead document approval">
        <Stack direction={{ xs: 'column', md: 'row' }} gap={2} alignItems={{ md: 'center' }}>
          <Avatar variant="rounded" sx={{ width: 52, height: 52, borderRadius: '16px', bgcolor: alpha(COLOR, 0.12), color: COLOR }}><RuleFolderOutlined /></Avatar>
          <Box sx={{ flex: 1 }}>
            <Typography sx={{ fontWeight: 800, fontSize: 17 }}>Lead document approval</Typography>
            <Typography variant="body2" color="text.secondary">Where your leads' documents are in their approval workflow: waiting, approved or sent back.</Typography>
          </Box>
          <Stack direction="row" gap={1.25} flexWrap="wrap">
            <Stat n={counts?.total} label="documents" color={COLOR} />
            <Stat n={counts?.pending} label="pending" color="#d97706" />
            <Stat n={counts?.overdue} label="overdue" color="#dc2626" />
            <Stat n={counts?.sentback} label="sent back" color="#be123c" />
            <Stat n={counts?.approved} label="approved" color="#16a34a" />
          </Stack>
        </Stack>
      </CardActionArea>
    </Card>
  );
});

// Search box kept in its own component so typing does not re-render the grid until the deferred value settles.
const Filters = memo(function Filters({ status, onStatus, onSearch, counts }) {
  const [q, setQ] = useState('');
  const deferred = useDeferredValue(q);
  useEffect(() => { onSearch(deferred); }, [deferred, onSearch]);
  return (
    <Stack direction={{ xs: 'column', md: 'row' }} gap={1.5} alignItems={{ md: 'center' }}>
      <ToggleButtonGroup size="small" exclusive value={status} onChange={(_, v) => v && onStatus(v)} sx={{ flexWrap: 'wrap', '& .MuiToggleButton-root': { borderRadius: '10px !important', px: 1.5, mr: 0.75, border: '1px solid #e2e8f0 !important', textTransform: 'none', fontWeight: 600 } }}>
        {[['all', `All · ${fmt(counts.total)}`], ['Pending', `Pending · ${fmt(counts.pending)}`], ['overdue', `Overdue · ${fmt(counts.overdue)}`], ['Sent back', `Sent back · ${fmt(counts.sentback)}`], ['Approved', `Approved · ${fmt(counts.approved)}`]].map(([v, l]) => <ToggleButton key={v} value={v}>{l}</ToggleButton>)}
      </ToggleButtonGroup>
      <TextField size="small" value={q} onChange={e => setQ(e.target.value)} placeholder="Search lead, document or program" sx={{ ml: { md: 'auto' }, width: { xs: '100%', md: 300 } }}
        InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment>, sx: { borderRadius: '10px' } }} inputProps={{ 'aria-label': 'Search documents' }} />
    </Stack>
  );
});

export function MyDocsFlow({ rootCrumb, onOpenLead }) {
  const { data, counts, loading, error } = useMyDocs();
  const [status, setStatus] = useState('all'), [search, setSearch] = useState('');
  const rows = useMemo(() => {
    const rx = search.trim().toLowerCase();
    return (data || []).filter(r => (status === 'all' || (status === 'overdue' ? r.overdue : r.status === status))
      && (!rx || [r.leadname, r.leademail, r.leadphone, r.documentname, r.title, r.program, r.programcode].some(v => String(v || '').toLowerCase().includes(rx))))
      .map(r => ({ ...r, id: r._id }));
  }, [data, status, search]);
  const columns = useMemo(() => [
    { field: 'leadname', headerName: 'Lead', minWidth: 170, flex: 1, renderCell: ({ row }) => <Link component="button" underline="hover" fontWeight={700} onClick={() => onOpenLead?.({ _id: row.leadid })} sx={{ textAlign: 'left' }}>{row.leadname || row.leademail || 'Lead'}</Link> },
    { field: 'documentname', headerName: 'Document', minWidth: 160, flex: 1, renderCell: ({ row }) => <Link href={row.url} target="_blank" rel="noreferrer" underline="hover">{row.documentname || row.title || 'Open file'}</Link> },
    { field: 'programcode', headerName: 'Program', width: 120 },
    { field: 'status', headerName: 'Status', width: 130, renderCell: ({ row }) => <Chip size="small" label={row.overdue ? 'Overdue' : row.status} sx={{ fontWeight: 700, bgcolor: alpha(row.overdue ? '#dc2626' : STATUS[row.status] || '#64748b', 0.12), color: row.overdue ? '#dc2626' : STATUS[row.status] || '#64748b' }} /> },
    { field: 'stepname', headerName: 'Current step', minWidth: 170, flex: 1, valueGetter: ({ row }) => (row.status === 'Pending' ? `${row.currentstep + 1} of ${row.stepcount} · ${row.stepname}` : '') },
    { field: 'approvername', headerName: 'With', minWidth: 150, valueGetter: ({ row }) => (row.status === 'Pending' ? row.approvername : '') },
    { field: 'currentdue', headerName: 'Due', width: 120, valueGetter: ({ row }) => (row.status === 'Pending' ? day(row.currentdue) : '') },
    { field: 'remarks', headerName: 'Remarks', minWidth: 180, flex: 1, renderCell: ({ row }) => (row.remarks ? <Tooltip title={row.remarks}><span>{row.remarks}</span></Tooltip> : '') },
    { field: 'updatedAt', headerName: 'Updated', width: 120, valueGetter: ({ row }) => day(row.updatedAt) }
  ], [onOpenLead]);
  return (
    <Stack spacing={2.5}>
      <Breadcrumbs><Link component="button" underline="hover" onClick={rootCrumb[1]} sx={{ fontWeight: 600 }}>{rootCrumb[0]}</Link><Typography fontWeight={700} color="text.primary">Lead document approval</Typography></Breadcrumbs>
      <Box>
        <Typography sx={{ fontWeight: 800, fontSize: '22px !important' }}>Your leads' documents</Typography>
        <Typography variant="body2" color="text.secondary">Read only. Approvers act on documents in Document approvals; a sent-back document is re-uploaded by the lead (or by you in Edit lead), which starts the approval again.</Typography>
      </Box>
      {loading && <LinearProgress sx={{ borderRadius: 2 }} />}
      {error && <Alert severity="error">{error}</Alert>}
      {counts && <Filters status={status} onStatus={setStatus} onSearch={setSearch} counts={counts} />}
      {data && (data.length ? (
        <Box sx={{ height: 560, bgcolor: 'background.paper', borderRadius: '16px', border: '1px solid #e6eaf2', overflow: 'hidden' }}>
          <DataGrid rows={rows} columns={columns} disableRowSelectionOnClick density="compact" slots={{ toolbar: GridToolbar }} slotProps={{ toolbar: { showQuickFilter: false } }} initialState={{ pagination: { paginationModel: { pageSize: 25 } } }} pageSizeOptions={[25, 50, 100]} sx={{ border: 0 }} />
        </Box>
      ) : <Alert severity="info">None of your leads' documents are in an approval workflow yet. Documents enter approval when they are uploaded and a workflow is assigned to the lead's program and academic year.</Alert>)}
    </Stack>
  );
}
