/* localized dynamic presentation */
/* localized report labels */
import {useUiLocale} from '../localization/Localized';
import {translateUi} from '../localization';
import {UiText} from '../localization/Localized';
/* localized dynamic props */
import Localized from '../localization/Localized';
import React, { memo, useMemo, useState } from 'react';
import { Box, Button, Dialog, DialogContent, DialogTitle, Grid, IconButton, Paper, Stack, Typography } from '@mui/material';
import { Close } from '@mui/icons-material';
import { DataGrid, GridToolbar } from '@mui/x-data-grid';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';

const shades = ['#16865d', '#d47b16', '#8b5fc4', '#2179bf', '#ca5277', '#168c9c'];
const emptyRows = [];
const panel = { p: 2.5, height: '100%', border: '1px solid #e3eaf1', borderRadius: 2, boxShadow: '0 6px 22px #263f6012' };
const numberButton = { alignSelf: 'flex-start', fontSize: 38, fontWeight: 800, lineHeight: 1.2, px: 0, minWidth: 0 };
const columns = [
  ['applicationnumber', 'Application number'], ['applicationid', 'Application ID'], ['name', 'Applicant'],
  ['email', 'Email'], ['phone', 'Phone'], ['program', 'Program'], ['programcode', 'Program code'],
  ['paymentmode', 'Payment mode'], ['paidamount', 'Amount paid'], ['paymentstatus', 'Status'],
  ['paiddate', 'Paid date'], ['paymentrefno', 'Reference'], ['formid', 'Form ID'], ['academicyear', 'Academic year']
].map(([field, headerName]) => ({ field, headerName, minWidth: 160, flex: 1, ...(field === 'paidamount' ? { type: 'number' } : {}), ...(field === 'paiddate' ? { valueFormatter: ({ value }) => value && !Number.isNaN(new Date(value).getTime()) ? new Date(value).toLocaleString('en-IN') : '' } : {}) }));
const programKey = row => row.programcode ? `code:${row.programcode}` : `name:${row.program || ''}`;
function byProgram(rows) {
  const groups = new Map();
  rows.forEach(row => {
    const id = programKey(row), group = groups.get(id) || { id, label: `${row.program || 'Not recorded'}${row.programcode ? ` (${row.programcode})` : ''}`, total: 0 };
    group.total++; groups.set(id, group);
  });
  return [...groups.values()].sort((a,b) => b.total - a.total || a.label.localeCompare(b.label));
}
function ProgramBars({ rows, onSelect }) {useUiLocale();
  return rows.length ? <Box sx={{ height: 230, overflowY: 'auto' }}><Box sx={{ height: Math.max(215, rows.length * 38), minWidth: 0 }}><ResponsiveContainer width="100%" height="100%"><BarChart data={rows} layout="vertical" margin={{ top: 8, right: 20, bottom: 8, left: 0 }}><CartesianGrid horizontal={false} strokeDasharray="3 3"/><XAxis type="number" allowDecimals={false}/><YAxis type="category" dataKey="label" width={135} tick={{ fontSize: 11 }}/><Tooltip/><Bar name={translateUi("Records")} dataKey="total" radius={[0,5,5,0]} maxBarSize={24} isAnimationActive={false} cursor="pointer" onClick={entry => onSelect(entry.payload?.id || entry.id)}>{rows.map((row,index) => <Cell key={row.id} fill={shades[index % shades.length]}/>)}</Bar></BarChart></ResponsiveContainer></Box></Box> : <Typography color="text.secondary" sx={{ py: 6 }}><UiText text="No records for this academic year."/></Typography>;
}
const applicationColumns = [...columns, { field: 'regno', headerName: 'Regno', minWidth: 160 }, { field: 'paymentattempt', headerName: 'Payment attempt', minWidth: 160 }, { field: 'applicationfeeamount', headerName: 'Application fee', type: 'number', minWidth: 150 }, { field: 'enrollmentstatus', headerName: 'Enrollment status', minWidth: 170 }];
function ProgramDetails({ title, rows, onClose }) {
  const [selected, setSelected] = useState(null);
  const programs = useMemo(() => byProgram(rows), [rows]);
  const filtered = useMemo(() => selected ? rows.filter(row => programKey(row) === selected) : rows, [rows, selected]);
  return <Dialog open fullWidth maxWidth="xl" onClose={onClose}><DialogTitle component="div" sx={{ fontSize: 20 }}>{title}<Localized  fields={["title"]} element={<IconButton title="Close" sx={{ float: 'right' }} onClick={onClose}><Close/></IconButton>}/></DialogTitle><DialogContent dividers><Stack spacing={2}>
    <Stack direction="row" spacing={3}><Box><Typography color="text.secondary"><UiText text="Total records"/></Typography><Typography fontWeight={800} fontSize={26} color="primary">{rows.length}</Typography></Box><Box><Typography color="text.secondary"><UiText text="Programs"/></Typography><Typography fontWeight={800} fontSize={26} sx={{ color: shades[0] }}>{programs.length}</Typography></Box></Stack>
    <ProgramBars rows={programs} onSelect={setSelected}/>
    <Stack direction="row" flexWrap="wrap" gap={1}><Button onClick={() => setSelected(null)} variant={selected ? 'text' : 'contained'}><UiText text="All programs ("/>{rows.length})</Button>{programs.map((row,index) => <Button key={row.id} variant={selected === row.id ? 'outlined' : 'text'} sx={{ color: shades[index % shades.length] }} onClick={() => setSelected(row.id)}>{row.label}: {row.total}</Button>)}</Stack>
    <Typography>{filtered.length}<UiText text=" matching records"/></Typography>
    <Box sx={{ height: 430 }}><Localized  fields={["columns"]} element={<DataGrid rows={filtered} columns={applicationColumns} getRowId={row => row._id} getRowHeight={() => 'auto'} sx={{ '& .MuiDataGrid-cell': { whiteSpace: 'normal', py: 1, overflowWrap: 'anywhere' } }} slots={{ toolbar: GridToolbar }} disableRowSelectionOnClick/>}/></Box>
  </Stack></DialogContent></Dialog>;
}

export default memo(function Crm2AdminOverview({ data, onLeads }) {useUiLocale();
  const [paymentMode, setPaymentMode] = useState(null);
  const [drilldown, setDrilldown] = useState(null);
  const verification = useMemo(() => [
    { name: 'Verified', value: data.leadVerification?.verified || 0, color: shades[0] },
    { name: 'Unverified', value: data.leadVerification?.unverified || 0, color: shades[1] },
    { name: 'No records', value: data.leadVerification?.noRecords || 0, color: shades[2] }
  ], [data.leadVerification]);
  const applications = data.paidApplications || emptyRows, modes = data.applicationPaymentModes || emptyRows;
  const details = useMemo(() => paymentMode === 'All' ? applications : applications.filter(row => row.paymentmode === paymentMode), [applications, paymentMode]);
  const unpaid = data.unpaidApplications || emptyRows, enrollments = data.enrollments || emptyRows;
  const unpaidParts = useMemo(() => [
    { name: 'Initiated', value: unpaid.filter(row => row.paymentattempt === 'Initiated').length, color: shades[1] },
    { name: 'Not initiated', value: unpaid.filter(row => row.paymentattempt === 'Not initiated').length, color: shades[4] }
  ], [unpaid]);
  const enrollmentPrograms = useMemo(() => byProgram(enrollments), [enrollments]);
  const drillRows = useMemo(() => !drilldown ? emptyRows : drilldown.kind === 'enrollments' ? enrollments.filter(row => !drilldown.program || programKey(row) === drilldown.program) : unpaid.filter(row => !drilldown.status || row.paymentattempt === drilldown.status), [drilldown, enrollments, unpaid]);
  return <>
    <Box><Grid container spacing={2}>
      <Grid item xs={12} md={6}><Paper sx={{ ...panel, borderTop: `4px solid ${shades[3]}` }}><Stack spacing={1}>
        <Typography variant="h6" fontWeight={700}><UiText text="Total leads"/></Typography>
        <Localized  fields={["aria-label"]} element={<Button aria-label="View total leads" sx={{ ...numberButton, color: shades[3] }} onClick={() => onLeads('All')}>{data.leadVerification?.total ?? data.leads.length}</Button>}/>
        <Typography variant="body2" color="text.secondary"><UiText text="Email open tracking"/></Typography>
        <Grid container alignItems="center">
          <Grid item xs={12} sm={6}><Box sx={{ height: 215 }}><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={verification.filter(row => row.value)} dataKey="value" nameKey="name" innerRadius="60%" outerRadius="85%" paddingAngle={3} stroke="none" isAnimationActive={false} onClick={row => onLeads(row.name)} cursor="pointer">{verification.filter(row => row.value).map(row => <Cell key={row.name} fill={row.color}/>)}</Pie><Tooltip/></PieChart></ResponsiveContainer></Box></Grid>
          <Grid item xs={12} sm={6}><Stack spacing={1}>{verification.map(row => <Localized key={row.name} fields={["aria-label"]} element={<Button key={row.name} aria-label={`View ${row.name.toLowerCase()} leads`} onClick={() => onLeads(row.name)} sx={{ justifyContent: 'space-between', color: row.color, bgcolor: `${row.color}10`, px: 2, py: 1.25, borderRadius: 1, textTransform: 'none' }}><Typography fontWeight={600}>{row.name}</Typography><Typography fontWeight={800} fontSize={22}>{row.value}</Typography></Button>}/>)}</Stack></Grid>
        </Grid>
      </Stack></Paper></Grid>
      <Grid item xs={12} md={6}><Paper sx={{ ...panel, borderTop: `4px solid ${shades[0]}` }}><Stack spacing={1}>
        <Typography variant="h6" fontWeight={700}><UiText text="Total paid applications"/></Typography>
        <Localized  fields={["aria-label"]} element={<Button aria-label="View total paid applications" sx={{ ...numberButton, color: shades[0] }} onClick={() => setPaymentMode('All')}>{applications.length}</Button>}/>
        <Typography variant="body2" color="text.secondary"><UiText text="Application fee paid · by payment mode"/></Typography>
        <Stack direction="row" flexWrap="wrap" gap={1}>{modes.map((row, index) => <Localized key={row.label} fields={["aria-label"]} element={<Button key={row.label} aria-label={`View ${row.label} paid applications`} onClick={() => setPaymentMode(row.label)} sx={{ color: shades[index % shades.length], bgcolor: `${shades[index % shades.length]}10`, borderRadius: 1, textTransform: 'none', px: 1.5 }}>{row.label}: <strong style={{ marginLeft: 8 }}>{row.total}</strong></Button>}/>)}</Stack>
        <Box sx={{ height: 215 }}>{modes.length ? <ResponsiveContainer width="100%" height="100%"><BarChart data={modes} margin={{ top: 12, right: 12, bottom: 12, left: -20 }}><CartesianGrid vertical={false} strokeDasharray="3 3"/><XAxis dataKey="label" tick={{ fontSize: 11 }}/><YAxis allowDecimals={false}/><Tooltip/><Bar name={translateUi("Paid applications")} dataKey="total" radius={[5,5,0,0]} maxBarSize={52} isAnimationActive={false} cursor="pointer" onClick={entry => setPaymentMode(entry.payload?.label || entry.label)}>{modes.map((row, index) => <Cell key={row.label} fill={shades[index % shades.length]}/>)}</Bar></BarChart></ResponsiveContainer> : <Typography color="text.secondary" sx={{ pt: 7 }}><UiText text="No paid applications for this academic year."/></Typography>}</Box>
      </Stack></Paper></Grid>
      <Grid item xs={12} md={6}><Paper sx={{ ...panel, borderTop: `4px solid ${shades[4]}` }}><Stack spacing={1}>
        <Typography variant="h6" fontWeight={700}><UiText text="Total unpaid applications"/></Typography>
        <Localized  fields={["aria-label"]} element={<Button aria-label="View total unpaid applications" sx={{ ...numberButton, color: shades[4] }} onClick={() => setDrilldown({ kind: 'unpaid', title: 'All unpaid applications' })}>{unpaid.length}</Button>}/>
        <Typography variant="body2" color="text.secondary"><UiText text="Payment attempts · unpaid application fees"/></Typography>
        <Grid container alignItems="center"><Grid item xs={12} sm={6}><Box sx={{ height: 215 }}><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={unpaidParts.filter(row => row.value)} dataKey="value" nameKey="name" innerRadius="60%" outerRadius="85%" paddingAngle={3} stroke="none" isAnimationActive={false} cursor="pointer" onClick={row => setDrilldown({ kind: 'unpaid', status: row.name, title: `${row.name} payment: unpaid applications` })}>{unpaidParts.filter(row => row.value).map(row => <Cell key={row.name} fill={row.color}/>)}</Pie><Tooltip/></PieChart></ResponsiveContainer></Box></Grid><Grid item xs={12} sm={6}><Stack spacing={1}>{unpaidParts.map(row => <Localized key={row.name} fields={["aria-label"]} element={<Button key={row.name} aria-label={`View ${row.name.toLowerCase()} unpaid applications`} onClick={() => setDrilldown({ kind: 'unpaid', status: row.name, title: `${row.name} payment: unpaid applications` })} sx={{ justifyContent: 'space-between', color: row.color, bgcolor: `${row.color}10`, px: 2, py: 1.25, borderRadius: 1, textTransform: 'none' }}><Typography fontWeight={600}>{row.name}</Typography><Typography fontWeight={800} fontSize={22}>{row.value}</Typography></Button>}/>)}</Stack></Grid></Grid>
      </Stack></Paper></Grid>
      <Grid item xs={12} md={6}><Paper sx={{ ...panel, borderTop: `4px solid ${shades[5]}` }}><Stack spacing={1}>
        <Typography variant="h6" fontWeight={700}><UiText text="Total enrollments"/></Typography>
        <Localized  fields={["aria-label"]} element={<Button aria-label="View total enrollments" sx={{ ...numberButton, color: shades[5] }} onClick={() => setDrilldown({ kind: 'enrollments', title: 'Programwise enrollments' })}>{enrollments.length}</Button>}/>
        <Typography variant="body2" color="text.secondary"><UiText text="Applications marked Enrolled ·"/>{enrollmentPrograms.length}<UiText text=" programs"/></Typography>
        <ProgramBars rows={enrollmentPrograms} onSelect={program => setDrilldown({ kind: 'enrollments', program, title: `${enrollmentPrograms.find(row => row.id === program)?.label || ''} enrollments` })}/>
      </Stack></Paper></Grid>
    </Grid></Box>
    {drilldown && <Localized key={JSON.stringify(drilldown)} fields={["title"]} element={<ProgramDetails key={JSON.stringify(drilldown)} title={drilldown.title} rows={drillRows} onClose={() => setDrilldown(null)}/>}/>}
    <Dialog open={paymentMode !== null} fullWidth maxWidth="xl" onClose={() => setPaymentMode(null)}><DialogTitle component="div" sx={{ fontSize: 20 }}><UiText text={paymentMode === 'All' ? 'All paid applications' : `${paymentMode} paid applications`}/><Localized  fields={["title"]} element={<IconButton title="Close" sx={{ float: 'right' }} onClick={() => setPaymentMode(null)}><Close/></IconButton>}/></DialogTitle><DialogContent dividers><Typography sx={{ mb: 2 }}>{details.length}<UiText text=" applications · ₹"/>{details.reduce((sum, row) => sum + Number(row.paidamount || 0), 0).toLocaleString('en-IN')}</Typography><Box sx={{ height: 480 }}><Localized  fields={["columns"]} element={<DataGrid rows={details} columns={columns} getRowId={row => row._id} getRowHeight={() => 'auto'} sx={{ '& .MuiDataGrid-cell': { whiteSpace: 'normal', py: 1, overflowWrap: 'anywhere' } }} slots={{ toolbar: GridToolbar }} disableRowSelectionOnClick/>}/></Box></DialogContent></Dialog>
  </>;
});
