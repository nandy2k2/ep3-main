// Fee collection, when the student has no ledger for the semester: shows which fees match and creates the ledger from them.
import React, { memo } from 'react';
import { Alert, Box, Button, Chip, LinearProgress, Stack, Table, TableBody, TableCell, TableHead, TableRow } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { AutoAwesome, CheckCircle, EventAvailable, Lock, RadioButtonUnchecked } from '@mui/icons-material';
import { fmt, inr, niceDate } from './feesDashboardApi';
import { T, panel } from './FeesReportParts';

const COLOR = '#0f766e';
const LedgerMatchPanel = memo(function LedgerMatchPanel({ plan, match, busy, onMatch, onCreate }) {
  const { student: s, scope, fees } = plan, extras = [['gender', 'Gender', s.gender], ['quota', 'Quota', s.quota]], label = v => String(v || '').trim() || 'All';
  return <Box sx={{ ...panel, position: 'relative', overflow: 'hidden' }}>{busy && <LinearProgress sx={{ position: 'absolute', inset: '0 0 auto 0' }} />}
    <Stack direction="row" gap={1.5} alignItems="flex-start" flexWrap="wrap"><Box sx={{ flex: 1, minWidth: 240 }}><T bold size={19}>No ledger yet for this semester</T><T muted>Choose what must match, check the fees, then create the ledger.</T></Box><Box sx={{ textAlign: 'right' }}><T muted size={12.5}>Total</T><T bold size={26} sx={{ color: COLOR }}>{inr(plan.total)}</T></Box></Stack>
    <T bold size={13} sx={{ mt: 2.5, mb: 1, color: '#475569' }}>MATCH FEES ON</T>
    <Stack direction="row" gap={1} flexWrap="wrap">{[['Academic year', scope.academicyear], ['Program', scope.program], ['Program code', scope.programcode], ['Semester', scope.semester]].map(([l, v]) => <Chip key={l} icon={<Lock />} label={`${l}: ${v}`} sx={{ fontWeight: 600, bgcolor: '#f1f5f9' }} />)}
      {extras.map(([k, l, v]) => { const on = match[k] && !!v; return <Chip key={k} clickable disabled={busy || !v} aria-pressed={on} onClick={() => onMatch({ ...match, [k]: !match[k] })} icon={on ? <CheckCircle /> : <RadioButtonUnchecked />} label={`${l}: ${v || 'not set for this student'}`} sx={{ fontWeight: 700, border: '1px solid', borderColor: on ? COLOR : '#cbd5e1', bgcolor: on ? alpha(COLOR, 0.12) : '#fff', color: on ? COLOR : '#475569', '& .MuiChip-icon': { color: 'inherit' } }} />; })}</Stack>
    <T muted size={13} sx={{ mt: 1 }}>{match.quota && s.quota ? 'Fees of another quota are left out.' : 'Quota is not matched, so the fee meant for all quotas is used.'}</T>
    {plan.problem && <Alert severity="warning" sx={{ mt: 2, borderRadius: '14px' }}>{plan.problem}</Alert>}
    {!fees.length && !plan.conflicts?.length && <Alert severity="warning" sx={{ mt: 2, borderRadius: '14px' }}>No fee matches {scope.programcode} semester {scope.semester} ({scope.academicyear}) for this student (category {s.category || 'not set'}). {plan.other > 0 ? `${fmt(plan.other)} fee${plan.other === 1 ? ' is' : 's are'} set for another category, quota, gender or regulation.` : 'Assign a fee structure first.'}</Alert>}
    {fees.length > 0 && <Box sx={{ mt: 2, overflow: 'auto', border: '1px solid #e2e8f0', borderRadius: '16px' }}><Table size="small"><TableHead><TableRow><TableCell>Fee item</TableCell><TableCell>Category</TableCell><TableCell>Quota</TableCell><TableCell>Gender</TableCell><TableCell align="right">Amount</TableCell></TableRow></TableHead><TableBody>{fees.map(f => <TableRow key={f._id}><TableCell><T bold>{f.feeitem}</T><T muted size={12.5}>{f.feegroup}</T></TableCell><TableCell>{label(f.feecategory)}</TableCell><TableCell>{label(f.quota)}</TableCell><TableCell>{label(f.gender)}</TableCell><TableCell align="right">{inr(f.amount)}</TableCell></TableRow>)}</TableBody></Table></Box>}
    {fees.length > 0 && <Stack direction={{ xs: 'column', sm: 'row' }} gap={2} alignItems={{ sm: 'center' }} sx={{ mt: 2.5 }}><Stack direction="row" gap={1} alignItems="center" sx={{ flex: 1 }}><EventAvailable sx={{ color: plan.duedate ? COLOR : '#b45309' }} /><T size={13.5}>{plan.duedate ? <>Due date <b>{niceDate(plan.duedate)}</b>, from Fees date setup</> : 'The due date stays empty, because Fees date setup has no dates for this semester.'}</T></Stack>
      <Button variant="contained" size="large" disabled={busy || !!plan.problem} startIcon={<AutoAwesome />} onClick={onCreate} sx={{ borderRadius: '14px', fontWeight: 800, bgcolor: COLOR, '&:hover': { bgcolor: '#115e59' } }}>Create ledger</Button></Stack>}</Box>;
});
export default LedgerMatchPanel;
