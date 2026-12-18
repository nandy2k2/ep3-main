/* localized enum labels */
/* localized dynamic presentation */
/* localized report labels */
/* localized dynamic props */
import Localized from '../localization/Localized';
import {UiText} from '../localization/Localized';
import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Box, Button, Grid, LinearProgress, Paper, Snackbar, Stack, Typography } from '@mui/material';
import { DataGrid, GridToolbar } from '@mui/x-data-grid';
import { ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import { DateControls, DetailPopup } from './Crm2MonthlyComparison';
import ep1 from '../api/ep1';
import global1 from './global1';

export const applicationMeasures = [
  { key: 'total', label: 'Total applications', color: '#2779bc' },
  { key: 'submitted', label: 'Applications submitted', color: '#8b5fc4' },
  { key: 'paid', label: 'Applications paid', color: '#16865d' },
  { key: 'initiatedUnpaid', label: 'Payment initiated, unpaid', color: '#c87816' },
  { key: 'notInitiatedUnpaid', label: 'Not initiated, unpaid', color: '#c75079' }
];
const groupColors = ['#2779bc', '#16865d', '#8b5fc4', '#c87816', '#c75079', '#168c9c'];
const chartLabel = value => String(value).length > 28 ? `${String(value).slice(0, 25)}...` : value;
export const BreakdownResults = memo(function BreakdownResults({ data, onSelect }) {
  const rows = data.rows || [];
  const columns = useMemo(() => [{ field: 'label', headerName: data.dimension === 'utmsource' ? 'UTM Source' : data.dimension === 'source' ? 'Source' : data.dimension === 'publisher' ? 'Publisher' : data.dimension === 'agent' ? 'Agent' : data.dimension === 'counsellor' ? 'Counsellor' : data.dimension === 'form' ? 'Form' : 'Program', minWidth: 240, flex: 1, renderCell: ({ row }) => <Button sx={{ textAlign: 'left', overflowWrap: 'anywhere' }} onClick={() => onSelect('total', row)}>{row.label}</Button> }, { field: data.dimension === 'utmsource' ? 'utmsource' : data.dimension === 'source' ? 'source' : data.dimension === 'publisher' ? 'publisheremail' : data.dimension === 'agent' ? 'agentemail' : data.dimension === 'counsellor' ? 'counselloremail' : data.dimension === 'form' ? 'formid' : 'programcode', headerName: data.dimension === 'utmsource' ? 'UTM source name' : data.dimension === 'source' ? 'Source name' : data.dimension === 'publisher' ? 'Publisher email' : data.dimension === 'agent' ? 'Agent email' : data.dimension === 'counsellor' ? 'Counsellor email' : data.dimension === 'form' ? 'Form ID' : 'Program code', minWidth: 150 }, ...applicationMeasures.map(item => ({ field: item.key, headerName: item.label, minWidth: 165, flex: 1, type: 'number', renderCell: ({ row }) => <Localized  fields={["aria-label"]} element={<Button aria-label={`${row.label}: ${item.label}`} sx={{ color: item.color }} onClick={() => onSelect(item.key, row)}><UiText text={row[item.key]}/></Button>}/> }))], [data.dimension, onSelect]);
  return <Stack spacing={2}>
    <Typography variant="body2" color="text.secondary">{data.academicyear} · {data.from}<UiText text=" to "/>{data.to}<UiText text="· India time"/></Typography>
    <Box><Grid container spacing={2}>{applicationMeasures.map(item => <Grid item xs={12} sm={6} lg={2.4} key={item.key}><Localized  fields={["aria-label"]} element={<Paper component="button" type="button" aria-label={`View ${data.dimension} ${item.label.toLowerCase()}`} onClick={() => onSelect(item.key)} variant="outlined" sx={{ p: 2, width: '100%', height: '100%', textAlign: 'left', font: 'inherit', cursor: 'pointer', borderRadius: 2, borderTop: `3px solid ${item.color}`, boxShadow: '0 4px 15px #263f600c' }}><Typography variant="body2" color="text.secondary"><UiText text={item.label}/></Typography><Typography component="div" fontWeight={800} sx={{ color: item.color, fontSize: 28 }}>{Number(data.summary[item.key] || 0).toLocaleString('en-IN')}</Typography></Paper>}/></Grid>)}</Grid></Box>
    <Box sx={{ overflowX: 'auto' }}><Box sx={{ height: 350, minWidth: Math.max(500, rows.length * 210) }}><ResponsiveContainer width="100%" height="100%"><BarChart data={rows} margin={{ top: 15, right: 20, bottom: 20, left: 0 }}><CartesianGrid vertical={false} strokeDasharray="3 3"/><XAxis dataKey="label" tick={{ fontSize: 11 }} interval={0} tickFormatter={chartLabel}/><YAxis allowDecimals={false}/><Tooltip/><Legend onClick={entry => onSelect(entry.dataKey)} wrapperStyle={{ cursor: 'pointer' }}/>{applicationMeasures.map(item => <Bar key={item.key} name={item.label} dataKey={item.key} fill={item.color} radius={[4,4,0,0]} maxBarSize={32} isAnimationActive={false} cursor="pointer" onClick={entry => onSelect(item.key, entry.payload || entry)}/>)}</BarChart></ResponsiveContainer></Box></Box>
    <Box><Grid container spacing={2} alignItems="center"><Grid item xs={12} md={4}><Box sx={{ height: 260 }}>{data.summary.total ? <ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={rows.filter(row => row.total)} nameKey="label" dataKey="total" innerRadius="55%" outerRadius="85%" isAnimationActive={false} cursor="pointer" onClick={entry => onSelect('total', entry.payload || entry)}>{rows.filter(row => row.total).map((row, index) => <Cell key={row.id} fill={groupColors[index % groupColors.length]}/>)}</Pie><Tooltip/></PieChart></ResponsiveContainer> : <Typography color="text.secondary" sx={{ pt: 8 }}><UiText text="No applications in this period."/></Typography>}</Box></Grid><Grid item xs={12} md={8}><Stack direction="row" flexWrap="wrap" gap={1}>{rows.map((row,index) => <Button key={row.id} sx={{ color: groupColors[index % groupColors.length], bgcolor: `${groupColors[index % groupColors.length]}10`, textTransform: 'none', maxWidth: '100%', overflowWrap: 'anywhere' }} onClick={() => onSelect('total', row)}>{row.label}: {row.total}</Button>)}</Stack></Grid></Grid></Box>
    <Box sx={{ height: 450 }}><Localized  fields={["columns"]} element={<DataGrid rows={rows} columns={columns} getRowId={row => row.id} getRowHeight={() => 'auto'} sx={{ '& .MuiDataGrid-cell': { whiteSpace: 'normal', py: 1, overflowWrap: 'anywhere' } }} slots={{ toolbar: GridToolbar }} disableRowSelectionOnClick/>}/></Box>
  </Stack>;
});
export default memo(function Crm2ApplicationBreakdown({ dimension, year, leads, onOpenLead }) {
  const [data, setData] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState(''), [selection, setSelection] = useState(null);
  const request = useRef(null);
  const prefix = dimension === 'utmsource' ? 'UTM source-wise' : dimension === 'source' ? 'Source-wise' : dimension === 'publisher' ? 'Publisher-wise' : dimension === 'agent' ? 'Agent-wise' : dimension === 'counsellor' ? 'Counsellor-wise' : dimension === 'form' ? 'Form-wise' : 'Program-wise';
  useEffect(() => () => request.current?.abort(), []);
  const load = useCallback(async ({ from, to }) => {
    if (!from || !to || from > to) { setError('Select a valid date range'); return; }
    request.current?.abort(); const controller = new AbortController(); request.current = controller;
    setBusy(true); setError(''); setSelection(null);
    try {
      const response = await ep1.get('/api/v2/crm2-admin/application-breakdown', { params: { colid: global1.colid, token: global1.token, user: global1.user || global1.email, academicyear: year, dimension, from, to }, signal: controller.signal });
      if (!controller.signal.aborted) setData(response.data);
    } catch (err) { if (!controller.signal.aborted) setError(err.response?.data?.message || err.message); }
    finally { if (!controller.signal.aborted) setBusy(false); }
  }, [dimension, year]);
  const select = useCallback((metric, group) => {
    if (busy) return;
    const measure = applicationMeasures.find(item => item.key === metric);
    if (!measure) return;
    setSelection({ kind: 'applications', title: `${group?.label || 'All'}: ${measure.label}`, endpoint: '/api/v2/crm2-admin/application-breakdown/details', params: { dimension, metric, ...(group ? { group: group.id } : {}) } });
  }, [dimension, busy]);
  return <Box component="section" sx={{ p: { xs: 2, md: 3 }, minWidth: 0, bgcolor: 'background.paper', borderTop: '1px solid #e3eaf1', borderBottom: '1px solid #e3eaf1' }}><Stack spacing={2}>
    <Typography variant="h6" fontWeight={700}>{prefix}<UiText text=" applications"/></Typography>
    {['counsellor', 'agent', 'publisher', 'source', 'utmsource'].includes(dimension) && <Typography variant="body2" color="text.secondary"><UiText text="Current lead "/><UiText text={dimension === 'utmsource' ? 'UTM source' : dimension}/><UiText text=" assignment"/></Typography>}
    <DateControls prefix={prefix} buttonLabel={`Load ${dimension} report`} busy={busy} onLoad={load}/>
    {busy && <LinearProgress/>}
    {data && <BreakdownResults data={data} onSelect={select}/>}
    {data && selection && <DetailPopup key={JSON.stringify(selection)} selection={selection} report={data} leads={leads} onOpenLead={onOpenLead} onClose={() => setSelection(null)}/>}
    <Snackbar open={!!error} autoHideDuration={8000} anchorOrigin={{ vertical: 'top', horizontal: 'center' }} onClose={() => setError('')}><Alert variant="filled" severity="error" onClose={() => setError('')}><UiText text={error}/></Alert></Snackbar>
  </Stack></Box>;
});
