/* localized dynamic presentation */
/* localized report labels */
import {UiText} from '../localization/Localized';
/* localized dynamic props */
import Localized from '../localization/Localized';
import React, { memo, useMemo } from 'react';
import { Alert, Box, Button, Grid, Paper, Stack, Typography } from '@mui/material';
import { ResponsiveContainer, FunnelChart, Funnel, Cell, Tooltip, LabelList } from 'recharts';

const colors = ['#2779bc', '#168c9c', '#8b5fc4', '#dc8620', '#16865d'];
export default memo(function Crm2LeadFunnel({ data, onSelect }) {
  const stages = useMemo(() => (data?.stages || []).map((row, index) => ({ ...row, fill: colors[index % colors.length] })), [data]);
  const total = stages[0]?.value || 0;
  return <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 }, borderRadius: 2, borderColor: '#e3eaf1', boxShadow: '0 6px 22px #263f6012' }}>
    <Stack spacing={0.5} sx={{ mb: 2 }}><Typography variant="h6" fontWeight={700}><UiText text="Lead conversion funnel"/></Typography><Typography variant="body2" color="text.secondary"><UiText text="Unique leads linked to applications · selected academic year"/></Typography></Stack>
    <Grid container spacing={3} alignItems="center">
      <Grid item xs={12} md={7}><Box sx={{ height: { xs: 340, md: 430 }, minWidth: 0 }}>{total ? <ResponsiveContainer width="100%" height="100%"><FunnelChart margin={{ top: 8, bottom: 8, left: 12, right: 12 }}><Tooltip formatter={(value, name) => [Number(value).toLocaleString('en-IN'), name]}/><Funnel data={stages} dataKey="value" nameKey="label" isAnimationActive={false} lastShapeType="rectangle" stroke="#fff" strokeWidth={3} cursor="pointer" onClick={entry => onSelect(entry.payload?.key || entry.key)}>{stages.map(row => <Cell key={row.key} fill={row.fill}/>)}<LabelList dataKey="value" position="center" fill="#fff" stroke="none" fontSize={22} fontWeight={700}/></Funnel></FunnelChart></ResponsiveContainer> : <Stack height="100%" alignItems="center" justifyContent="center"><Typography color="text.secondary"><UiText text="No lead data for this academic year."/></Typography></Stack>}</Box></Grid>
      <Grid item xs={12} md={5}><Stack spacing={1.25}>{stages.map((row,index) => <Localized key={row.key} fields={["aria-label"]} element={<Button key={row.key} aria-label={`View funnel ${row.label.toLowerCase()}`} onClick={() => onSelect(row.key)} sx={{ textTransform: 'none', width: '100%', justifyContent: 'space-between', textAlign: 'left', px: 2, py: 1.4, borderRadius: 1, color: row.fill, bgcolor: `${row.fill}10`, borderLeft: `4px solid ${row.fill}`, '&:hover': { bgcolor: `${row.fill}20` } }}><Stack direction="row" spacing={1.5} alignItems="center"><Typography variant="caption" fontWeight={700}>{String(index + 1).padStart(2, '0')}</Typography><Box><Typography variant="body2" fontWeight={700}>{row.label}</Typography><Typography variant="caption" color="text.secondary"><UiText text={total ? Math.round(row.value / total * 1000) / 10 : 0}/><UiText text="% of leads"/></Typography></Box></Stack><Typography fontSize={26} fontWeight={800}>{row.value.toLocaleString('en-IN')}</Typography></Button>}/>)}</Stack></Grid>
    </Grid>
    {!!data?.unmatchedApplications && <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 2 }}>{data.unmatchedApplications}<UiText text=" application records are not linked to a unique lead in this cohort."/></Typography>}
    {!!data?.enrolledWithoutPayment && <Alert severity="info" sx={{ mt: 2 }}><UiText text={data.enrolledWithoutPayment}/><UiText text="enrolled leads have no recorded paid application."/></Alert>}
  </Paper>;
});
