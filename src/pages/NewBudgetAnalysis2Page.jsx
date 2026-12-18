import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Autocomplete, Box, Breadcrumbs, Button, Card, CardActionArea, Dialog, DialogContent, DialogTitle, IconButton, LinearProgress, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from '@mui/material';
import { Close, Refresh } from '@mui/icons-material';
import { DataGrid, GridToolbar } from '@mui/x-data-grid';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import ep1 from '../api/ep1';
import global1 from './global1';
import MenuPageShell from './MenuPageShell';
import { groups, total } from './newBudgetAnalysis2Data';
const money = value => Number(value || 0).toLocaleString('en-IN', { style: 'currency', currency: 'INR' });
const fields = ['academicyear', 'institution', 'department', 'category', 'status'];
const levels = ['institution', 'department', 'category'];
const labels = { academicyear: 'Academic year', institution: 'Institution', department: 'Department', category: 'Category', status: 'Status' };
const columns = ['academicyear', 'institution', 'department', 'category', 'item', 'status'].map(field => ({ field, headerName: labels[field] || 'Item', minWidth: 160, flex: 1 })).concat(['amount', 'utilized'].map(field => ({ field, headerName: field === 'amount' ? 'Requested / approved amount' : 'Utilized', minWidth: 180, valueFormatter: params => money(params.value) })));
const getRowId = row => row._id;
export default function NewBudgetAnalysis2Page() {
  const [rows, setRows] = useState([]), [filters, setFilters] = useState({}), [path, setPath] = useState([]), [busy, setBusy] = useState(false), [error, setError] = useState(''), [detail, setDetail] = useState(null);
  const load = async () => { setBusy(true); setError(''); try { const response = await ep1.get('/api/v2/newbudget/analysis2', { params: { colid: global1.colid } }); setRows(response.data.data || []); } catch (err) { setError(err.response?.data?.message || err.message); } finally { setBusy(false); } };
  useEffect(() => { load(); }, []);
  const filtered = useMemo(() => rows.filter(row => fields.every(field => !filters[field] || row[field] === filters[field])), [rows, filters]);
  const scoped = useMemo(() => filtered.filter(row => path.every((name, index) => String(row[levels[index]] || 'Not specified') === name)), [filtered, path]);
  const field = levels[Math.min(path.length, 2)], grouped = useMemo(() => groups(scoped, field), [scoped, field]), sum = useMemo(() => total(scoped), [scoped]);
  const openGroup = name => { if (path.length < 2) setPath([...path, name]); else setDetail({ title: name, rows: scoped.filter(row => String(row.category || 'Not specified') === name) }); };
  return <MenuPageShell title="Budget analysis 2"><Box sx={{ p: { xs: 2, md: 3 }, maxWidth: '100%', overflowX: 'hidden' }}>
    <Stack direction="row" justifyContent="space-between" alignItems="center"><Typography variant="h5">Budget analysis 2</Typography><Button startIcon={<Refresh />} onClick={load} disabled={busy}>Refresh</Button></Stack>
    <Stack direction="row" flexWrap="wrap" gap={2} sx={{ my: 3 }}>{fields.map(key => <Autocomplete key={key} sx={{ width: 230 }} options={[...new Set(rows.map(row => row[key]).filter(Boolean))].sort()} value={filters[key] || null} onChange={(_, value) => { setFilters(previous => ({ ...previous, [key]: value })); setPath([]); }} renderInput={params => <TextField {...params} size="small" label={labels[key]} />} />)}</Stack>
    {busy && <LinearProgress />}{error && <Alert severity="error">{error}</Alert>}
    <Breadcrumbs sx={{ mb: 2 }}><Button onClick={() => setPath([])}>All institutions</Button>{path.map((name, index) => <Button key={index} onClick={() => setPath(path.slice(0, index + 1))}>{name}</Button>)}</Breadcrumbs>
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3,1fr)' }, gap: 2 }}>{[['Approved', sum.approved, '#1976d2'], ['Utilized', sum.utilized, '#a82f73'], ['Remaining', sum.approved - sum.utilized, '#16836b']].map(([name, value, color]) => <Card key={name} sx={{ borderRadius: 2, boxShadow: 2, borderTop: `4px solid ${color}` }}><CardActionArea sx={{ p: 2 }} onClick={() => setDetail({ title: name, rows: name === 'Approved' ? scoped.filter(row => row.status === 'Approved') : name === 'Utilized' ? scoped.filter(row => Number(row.utilized)) : scoped })}><Typography color="text.secondary">{name}</Typography><Typography variant="h5" sx={{ mt: 1, color }}>{money(value)}</Typography></CardActionArea></Card>)}</Box>
    <Typography variant="h6" sx={{ mt: 3, mb: 2 }}>{labels[field]} budget</Typography>
    <Box sx={{ height: 340, width: '100%' }}><ResponsiveContainer><BarChart data={grouped} margin={{ bottom: 45, right: 16 }}><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="name" angle={-15} textAnchor="end" interval={0} height={70}/><YAxis/><Tooltip formatter={money}/><Legend/>{[['approved', '#1976d2'], ['utilized', '#a82f73'], ['remaining', '#16836b']].map(([key, color]) => <Bar key={key} dataKey={key} name={key[0].toUpperCase() + key.slice(1)} fill={color} isAnimationActive={false} cursor="pointer" onClick={entry => openGroup(entry.name)} />)}</BarChart></ResponsiveContainer></Box>
    <Box sx={{ overflowX: 'auto', my: 2 }}><Table size="small"><TableHead><TableRow>{[labels[field], 'Items', 'Approved', 'Utilized', 'Remaining'].map(name => <TableCell key={name}>{name}</TableCell>)}</TableRow></TableHead><TableBody>{grouped.map(group => <TableRow key={group.name} hover>{[group.name, group.count, money(group.approved), money(group.utilized), money(group.remaining)].map((value, index) => <TableCell key={index}><Button onClick={() => openGroup(group.name)}>{value}</Button></TableCell>)}</TableRow>)}</TableBody></Table></Box>
    {!busy && !grouped.length && <Alert severity="info">No budget items match the selected filters.</Alert>}
    <Dialog open={Boolean(detail)} onClose={() => setDetail(null)} fullWidth maxWidth="xl"><DialogTitle>{detail?.title}<IconButton aria-label="Close details" onClick={() => setDetail(null)} sx={{ float: 'right' }}><Close/></IconButton></DialogTitle><DialogContent><Box sx={{ height: 520 }}><DataGrid rows={detail?.rows || []} columns={columns} getRowId={getRowId} slots={{ toolbar: GridToolbar }} getRowHeight={() => 'auto'} sx={{ '& .MuiDataGrid-cell': { whiteSpace: 'normal', py: 1 } }}/></Box></DialogContent></Dialog>
  </Box></MenuPageShell>;
}
