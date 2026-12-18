/* localized enum labels */
import {UiTemplate} from '../localization/Localized';
/* localized report labels */
import {useUiLocale} from '../localization/Localized';
import {translateUi} from '../localization';
import {UiText} from '../localization/Localized';
/* localized dynamic props */
import Localized from '../localization/Localized';
import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Box, Button, Dialog, DialogContent, DialogTitle, Grid, IconButton, LinearProgress, Paper, Snackbar, Stack, TextField, Typography } from '@mui/material';
import { Close, Refresh } from '@mui/icons-material';
import { DataGrid, GridToolbar } from '@mui/x-data-grid';
import { ResponsiveContainer, BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import ep1 from '../api/ep1';
import global1 from './global1';

const scope = () => ({ colid: global1.colid, token: global1.token, user: global1.user || global1.email });
const emptyLeads = [];
const today = () => {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const value = field => parts.find(part => part.type === field).value;
  return `${value('year')}-${value('month')}-${value('day')}`;
};
export const DateControls = memo(function DateControls({ busy, onLoad, prefix = 'Comparison', buttonLabel = 'Load comparison' }) {
  const [from, setFrom] = useState(() => `${today().slice(0,4)}-01-01`), [to, setTo] = useState(today);
  return <Stack component="form" onSubmit={event => { event.preventDefault(); onLoad({ from, to }); }} direction={{ xs: 'column', sm: 'row' }} flexWrap="wrap" gap={2}>
    <Localized  fields={["label"]} element={<TextField required sx={{ width: { xs: '100%', sm: 240 }, minWidth: 0 }} label={<UiTemplate template="__ARG_0__ from date" values={[prefix]}/>}  type="date" InputLabelProps={{ shrink: true }} value={from} onChange={event => setFrom(event.target.value)}/>}/>
    <Localized  fields={["label"]} element={<TextField required sx={{ width: { xs: '100%', sm: 240 }, minWidth: 0 }} label={<UiTemplate template="__ARG_0__ to date" values={[prefix]}/>}  type="date" InputLabelProps={{ shrink: true }} value={to} onChange={event => setTo(event.target.value)}/>}/>
    <Button type="submit" startIcon={<Refresh/>} variant="contained" disabled={busy}>{buttonLabel}</Button>
  </Stack>;
});
export const MonthlyComparisonResults = memo(function MonthlyComparisonResults({ data, onSelect }) {useUiLocale();
  const rows = data.rows || [], summary = data.summary;
  const columns = useMemo(() => [{ field: 'label', headerName: 'Month', minWidth: 180, flex: 1 }, ...['leads', 'applications'].map(kind => ({ field: kind, headerName: kind === 'leads' ? 'Leads' : 'Applications', type: 'number', minWidth: 150, flex: 1, renderCell: ({ row }) => <Localized  fields={["aria-label"]} element={<Button aria-label={`${row.label} ${kind} details`} onClick={() => onSelect(kind, row)}><UiText text={row[kind]}/></Button>}/> }))], [onSelect]);
  return <Stack spacing={2}>
    <Typography variant="body2" color="text.secondary">{data.academicyear} · {data.from}<UiText text=" to "/>{data.to}<UiText text="· India time"/></Typography>
    <Box><Grid container spacing={2}>{[
      ['Total leads', summary.leads, '#2779bc'], ['Total applications', summary.applications, '#16865d'],
      ['Avg leads / month', summary.averageLeads, '#8b5fc4'], ['Avg applications / month', summary.averageApplications, '#c87816']
    ].map(([label, value, color], index) => <Grid item xs={12} sm={6} md={3} key={label}><Localized  fields={["aria-label"]} element={<Paper variant="outlined" component={index < 2 ? 'button' : 'div'} type={index < 2 ? 'button' : undefined} aria-label={index < 2 ? `View comparison ${label.toLowerCase()}` : undefined} onClick={index < 2 ? () => onSelect(index === 0 ? 'leads' : 'applications', { label: 'Selected date range' }) : undefined} sx={{ p: 2, height: '100%', width: '100%', textAlign: 'left', font: 'inherit', cursor: index < 2 ? 'pointer' : undefined, borderRadius: 2, borderTop: `3px solid ${color}`, boxShadow: '0 4px 15px #263f600c' }}><Typography variant="body2" color="text.secondary">{label}</Typography><Typography fontWeight={800} sx={{ fontSize: 28, color }}>{Number(value).toLocaleString('en-IN')}</Typography></Paper>}/></Grid>)}</Grid></Box>
    <Box sx={{ overflowX: 'auto' }}><Box sx={{ height: 340, minWidth: Math.max(330, rows.length * 75) }}><ResponsiveContainer width="100%" height="100%"><BarChart data={rows} margin={{ top: 12, right: 15, bottom: 20, left: 0 }}><CartesianGrid vertical={false} strokeDasharray="3 3"/><XAxis dataKey="label" tick={{ fontSize: 11 }} interval={0}/><YAxis allowDecimals={false}/><Tooltip/><Legend/><Bar name={translateUi("Leads")} dataKey="leads" fill="#2779bc" radius={[4,4,0,0]} maxBarSize={34} isAnimationActive={false} cursor="pointer" onClick={entry => onSelect('leads', entry.payload || entry)}/><Bar name={translateUi("Applications")} dataKey="applications" fill="#16865d" radius={[4,4,0,0]} maxBarSize={34} isAnimationActive={false} cursor="pointer" onClick={entry => onSelect('applications', entry.payload || entry)}/></BarChart></ResponsiveContainer></Box></Box>
    <Box sx={{ overflowX: 'auto' }}><Box sx={{ height: 230, minWidth: Math.max(330, rows.length * 65) }}><ResponsiveContainer width="100%" height="100%"><LineChart data={rows} margin={{ top: 10, right: 20, bottom: 5, left: 0 }}><CartesianGrid vertical={false} strokeDasharray="3 3"/><XAxis dataKey="label" tick={{ fontSize: 11 }}/><YAxis allowDecimals={false}/><Tooltip/><Legend/><Line name={translateUi("Leads")} dataKey="leads" stroke="#2779bc" strokeWidth={2} isAnimationActive={false}/><Line name={translateUi("Applications")} dataKey="applications" stroke="#16865d" strokeWidth={2} isAnimationActive={false}/></LineChart></ResponsiveContainer></Box></Box>
    {!summary.leads && !summary.applications && <Alert severity="info"><UiText text="No leads or applications were created in the selected period."/></Alert>}
    <Box sx={{ height: 340 }}><Localized  fields={["columns"]} element={<DataGrid rows={rows} columns={columns} slots={{ toolbar: GridToolbar }} disableRowSelectionOnClick/>}/></Box>
  </Stack>;
});
export const DetailPopup = memo(function DetailPopup({ selection, report, leads = emptyLeads, onOpenLead, onClose }) {
  const [rows, setRows] = useState([]), [busy, setBusy] = useState(true), [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    ep1.get(selection.endpoint || '/api/v2/crm2-admin/monthly-comparison/details', { params: { ...scope(), academicyear: report.academicyear, from: report.from, to: report.to, month: selection.month, kind: selection.kind, ...selection.params }, signal: controller.signal })
      .then(response => { if (!controller.signal.aborted) setRows(response.data.rows || []); })
      .catch(err => { if (!controller.signal.aborted) setError(err.response?.data?.message || err.message); })
      .finally(() => { if (!controller.signal.aborted) setBusy(false); });
    return () => controller.abort();
  }, [selection, report]);
  const linkedLead = useCallback(row => {
    if (selection.kind === 'leads') return row;
    if (row.linkedlead?._id) return row.linkedlead;
    if (row.crmleadid) return leads.find(lead => String(lead._id) === String(row.crmleadid));
    const matches = leads.filter(lead => lead.email && row.email && lead.email.trim().toLowerCase() === row.email.trim().toLowerCase());
    return matches.length === 1 ? matches[0] : null;
  }, [selection.kind, leads]);
  const columns = useMemo(() => {
    const fields = selection.kind === 'leads' ? ['email', 'phone', 'program', 'programcode', 'pipeline', 'source', 'admitted', 'counsellorname', 'reportDate'] : ['email', 'phone', ...(selection.params?.dimension === 'utmsource' ? ['utmsource'] : selection.params?.dimension === 'source' ? ['source'] : selection.params?.dimension === 'publisher' ? ['publisher', 'publisheremail'] : selection.params?.dimension === 'agent' ? ['agentname', 'agentemail'] : selection.params?.dimension === 'counsellor' ? ['counsellorname', 'counselloremail'] : []), 'applicationnumber', 'applicationid', 'formid', 'programapplied', 'programcode', 'applicationstatus', 'paymentstatus', 'paidamount', 'paymentattempt', 'enrollmentstatus', 'reportDate'];
    const labels = { utmsource: 'UTM source', publisher: 'Publisher', publisheremail: 'Publisher email', agentname: 'Agent', agentemail: 'Agent email', counselloremail: 'Counsellor email', formid: 'Form ID', paymentattempt: 'Payment attempt', programcode: 'Program code', programapplied: 'Program', applicationnumber: 'Application number', applicationid: 'Application ID', applicationstatus: 'Application status', paymentstatus: 'Payment status', paidamount: 'Amount paid', enrollmentstatus: 'Enrollment status', counsellorname: 'Counsellor', reportDate: 'Created / added' };
    return [{ field: 'name', headerName: selection.kind === 'leads' ? 'Lead' : 'Applicant / lead', minWidth: 210, flex: 1, renderCell: ({ row }) => linkedLead(row) && onOpenLead ? <Button onClick={() => onOpenLead(linkedLead(row))} sx={{ textAlign: 'left', overflowWrap: 'anywhere' }}>{row.name || 'Unnamed lead'}</Button> : row.name }, ...fields.map(field => ({ field, headerName: labels[field] || field[0].toUpperCase() + field.slice(1), minWidth: 160, flex: 1, ...(field === 'reportDate' ? { valueFormatter: ({ value }) => value ? new Date(value).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) : '' } : {}) }))];
  }, [selection.kind, selection.params?.dimension, linkedLead, onOpenLead]);
  return <Dialog open fullWidth maxWidth="xl" onClose={onClose}><DialogTitle component="div" sx={{ fontSize: 20 }}>{selection.title || `${selection.label}: ${selection.kind === 'leads' ? 'Leads' : 'Applications'}`}<Localized  fields={["title"]} element={<IconButton title={selection.month ? 'Close monthly details' : 'Close details'} sx={{ float: 'right' }} onClick={onClose}><Close/></IconButton>}/></DialogTitle><DialogContent dividers>
    {busy && <LinearProgress/>}<Typography sx={{ my: 2 }}>{rows.length}<UiText text=" records ·"/>{report.from}<UiText text=" to "/>{report.to} · {report.academicyear}</Typography>
    <Box sx={{ height: 470 }}><Localized  fields={["columns"]} element={<DataGrid rows={rows} columns={columns} getRowId={row => row._id} loading={busy} slots={{ toolbar: GridToolbar }} disableRowSelectionOnClick onRowDoubleClick={({ row }) => { const lead = linkedLead(row); if (lead && onOpenLead) onOpenLead(lead); }} getRowHeight={() => 'auto'} sx={{ '& .MuiDataGrid-cell': { whiteSpace: 'normal', py: 1, overflowWrap: 'anywhere' } }}/>}/></Box>
    <Snackbar open={!!error} autoHideDuration={8000} anchorOrigin={{ vertical: 'top', horizontal: 'center' }} onClose={() => setError('')}><Alert variant="filled" severity="error" onClose={() => setError('')}><UiText text={error}/></Alert></Snackbar>
  </DialogContent></Dialog>;
});
export default memo(function Crm2MonthlyComparison({ year, leads = emptyLeads, onOpenLead }) {
  const [data, setData] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const request = useRef(null);
  const [selection, setSelection] = useState(null);
  const selectMonth = useCallback((kind, row) => { if (!busy) setSelection({ kind, month: row.month || row.id, label: row.label }); }, [busy]);
  useEffect(() => () => request.current?.abort(), []);
  const load = useCallback(async ({ from, to }) => {
    if (!from || !to || from > to) { setError('Select a valid date range. From date must not be after To date.'); return; }
    request.current?.abort(); const controller = new AbortController(); request.current = controller;
    setBusy(true); setError(''); setSelection(null);
    try {
      const response = await ep1.get('/api/v2/crm2-admin/monthly-comparison', { params: { colid: global1.colid, token: global1.token, user: global1.user || global1.email, academicyear: year, from, to }, signal: controller.signal });
      if (!controller.signal.aborted) setData(response.data);
    } catch (err) { if (!controller.signal.aborted) setError(err.response?.data?.message || err.message); }
    finally { if (!controller.signal.aborted) setBusy(false); }
  }, [year]);
  return <Box component="section" sx={{ p: { xs: 2, md: 3 }, minWidth: 0, bgcolor: 'background.paper', borderTop: '1px solid #e3eaf1', borderBottom: '1px solid #e3eaf1' }}><Stack spacing={2}>
    <Typography variant="h6" fontWeight={700}><UiText text="Leads vs Applications"/></Typography>
    <DateControls busy={busy} onLoad={load}/>
    {busy && <LinearProgress/>}
    {data && <MonthlyComparisonResults data={data} onSelect={selectMonth}/>}
    {data && selection && <DetailPopup key={`${selection.kind}-${selection.month}`} selection={selection} report={data} leads={leads} onOpenLead={onOpenLead} onClose={() => setSelection(null)}/>}
    <Snackbar open={!!error} autoHideDuration={8000} anchorOrigin={{ vertical: 'top', horizontal: 'center' }} onClose={() => setError('')}><Alert variant="filled" severity="error" onClose={() => setError('')}><UiText text={error}/></Alert></Snackbar>
  </Stack></Box>;
});
