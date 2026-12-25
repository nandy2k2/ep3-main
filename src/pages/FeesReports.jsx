// Fees dashboard admin > Fees reports: two sections (from ledger / without ledger), report cards, then one report.
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Box, Card, CardActionArea, LinearProgress, Stack } from '@mui/material';
import { AccountBalance, AssignmentLate, BarChart, CalendarMonth, EditNote, FactCheck, FolderOff, PendingActions, Groups, ListAlt, Payments, Percent, PersonSearch, PieChart, ManageSearch, ReceiptLong, School, Timelapse, Tune } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { get, msg, fmt } from './feesDashboardApi';
import { Badge, BigBox, Go, Grid, Stat, cardSx } from './feesDashboardUi';
import { GROUPS, REPORTS, compact, reportOf } from './feesReportsConfig';
import { T } from './FeesReportParts';
import FeesReportView from './FeesReportView';
import PendingFeesReport from './PendingFeesReport';
import ReceiptSearchReport from './ReceiptSearchReport';
import { LedgerAdjust, LedgerCrud, LedgerMaster } from './FeesReportLedger';

const ICON = { master: ListAlt, crud: PersonSearch, adjust: Percent, analytics: BarChart, pivot: PieChart, paidanalytics: Timelapse, paid: Payments, 'daily-student': ReceiptLong, 'daily-user': Groups, programwise: School, partial: EditNote, pending: AssignmentLate, feesmodel: FactCheck, feeitem: CalendarMonth };
const SCREEN = { master: LedgerMaster, crud: LedgerCrud, adjust: LedgerAdjust };
export const isReportView = v => /^reports/.test(v);
export const reportCrumbs = (view, report) => [['Fees reports', { view: 'reports' }], view === 'reports-ledger' && ['Fees from ledger', { view: 'reports-ledger' }], view === 'reports-noledger' && ['Fees without ledger', { view: 'reports-noledger' }], view === 'reports-ledger' && reportOf(report) && [reportOf(report).title, { view, report }], view === 'reports-noledger' && report === 'pendingfees' && ['Pending fees report', { view, report }], view === 'reports-receipts' && ['Receipt search', { view: 'reports-receipts' }]].filter(Boolean);
const statsOf = (key, s) => {
  const l = s.ledger;
  return ({ master: [[fmt(l.entries), 'entries'], [fmt(l.students), 'students']], crud: [[fmt(l.students), 'students'], [compact(l.balance), 'balance', '#be123c']], adjust: [[compact(l.concession), 'concession'], [fmt(l.waiting), 'waiting approval', '#b45309']],
    analytics: [[compact(l.amount), 'amount'], [`${l.amount ? Math.round((l.paid / l.amount) * 100) : 0}%`, 'paid', '#15803d']], pivot: [[compact(s.month.paid), 'paid this month'], ['20', 'group fields']], paidanalytics: [[compact(s.month.paid), 'paid this month']], paid: [[fmt(s.month.count), 'paid entries this month'], [compact(s.month.paid), 'paid']],
    programwise: [[fmt(s.programs), s.allprograms ? 'programs' : 'programs assigned to you']], partial: [[fmt(l.partial), 'partly paid'], [compact(l.partialbalance), 'still due']], pending: [[fmt(l.overdue), 'overdue entries'], [compact(l.overdueamount), 'overdue']],
    feesmodel: [[fmt(s.fees.items), 'fee rows'], [compact(s.fees.amount), 'configured']], feeitem: [[fmt(s.fees.items), 'fee rows']] })[key] || [];
};

export default function FeesReports({ view, report: key, year, go, onToast }) {
  const navigate = useNavigate();
  const [summary, setSummary] = useState(null), [error, setError] = useState(''), report = view === 'reports-ledger' ? reportOf(key) : null;
  useEffect(() => {
    if (view === 'reports-noledger') return undefined;
    const c = new AbortController(); setError('');
    get('/reports/summary', year ? { academicyear: year } : {}, c.signal).then(r => setSummary(r.data)).catch(e => { if (!c.signal.aborted) setError(msg(e, 'Unable to load the fees reports')); });
    return () => c.abort();
  }, [year, view, key]);
  const institution = useMemo(() => summary?.institution || {}, [summary]);

  if (view === 'reports-noledger' && key === 'pendingfees') return <Stack gap={2.5}>
    <Stack direction="row" gap={2} alignItems="center"><Badge icon={PendingActions} color="#ea580c" size={54} /><Box><T bold size={23}>Pending fees report</T><T muted>Past due ledger balances, plus fee structure amounts that are not in the student’s ledger yet.</T></Box></Stack>
    <PendingFeesReport key={year} year={year} />
  </Stack>;
  if (view === 'reports-noledger') return <Stack gap={2.5}><Box><T bold size={23}>Fees without ledger</T><T muted>Reports that also count fees missing from the student ledger.</T></Box><Grid min={340}>
    <BigBox icon={PendingActions} color="#ea580c" title="Pending fees report" text="Compares each student’s ledger with the fee structure. Shows past due balances, and the full amount of any fee not yet in the ledger. Student wise and item wise, with export." stats={[]} action="Open report" onClick={() => go({ view, report: 'pendingfees' })} />
  </Grid></Stack>;
  if (error && !summary) return <Alert severity="error">{error}</Alert>;
  if (!summary) return <LinearProgress sx={{ borderRadius: 2 }} />;
  const l = summary.ledger;
  if (view === 'reports-receipts') return <Stack gap={2.5}>
    <Stack direction="row" gap={2} alignItems="center"><Badge icon={ManageSearch} color="#4f46e5" size={54} /><Box><T bold size={23}>Receipt search</T><T muted>Find any counter fee receipt of a student, then view, print or download it. All academic years are searched.</T></Box></Stack>
    <ReceiptSearchReport institution={institution} />
  </Stack>;
  if (report) {
    const g = GROUPS.find(x => x[0] === report.group), Screen = SCREEN[report.key];
    return <Stack gap={2.5}>
      <Stack direction="row" gap={2} alignItems="center"><Badge icon={ICON[report.key]} color={g[3]} size={54} /><Box><T bold size={23}>{report.title}</T><T muted>{report.text}</T></Box></Stack>
      {Screen ? <Screen key={`${report.key}|${year}`} year={year} can={!!summary.can[report.screen]} institution={institution} onToast={onToast} /> : <FeesReportView key={`${report.key}|${year}`} report={report} year={year} institution={institution} />}
    </Stack>;
  }
  if (view === 'reports-ledger') return <Stack gap={4}>
    <Box><T bold size={23}>Fees from ledger</T><T muted>{REPORTS.length} reports. Figures on the cards are for {year || 'all years'}; “this month” covers every academic year.</T></Box>
    {GROUPS.map(([id, title, text, color]) => <Box key={id}><T bold size={18}>{title}</T><T muted size={13.5} sx={{ mb: 1.75 }}>{text}</T>
      <Grid min={280}>{REPORTS.filter(r => r.group === id).map(r => { const stats = statsOf(r.key, summary); return <Card key={r.key} elevation={0} sx={cardSx(color)}><CardActionArea onClick={() => go({ view, report: r.key })} aria-label={r.title} sx={{ p: 2.5, height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}>
        <Stack direction="row" gap={1.5} alignItems="center"><Badge icon={ICON[r.key]} color={color} size={44} /><T bold size={16.5}>{r.title}</T></Stack><T muted size={13.5} sx={{ mt: 1.25 }}>{r.text}</T>
        {stats.length > 0 && <Stack direction="row" gap={1} flexWrap="wrap" sx={{ mt: 1.75 }}>{stats.map(([n, label, c]) => <Stat key={label} n={n} label={label} color={c || color} />)}</Stack>}<Go color={color}>Open report</Go>
      </CardActionArea></Card>; })}</Grid></Box>)}
  </Stack>;
  return <Grid min={340}>
    <BigBox icon={AccountBalance} color="#0f766e" title="Fees from ledger" text="Student ledger, collection, dues and fee configuration reports, with charts, Excel and print." stats={[[REPORTS.length, 'reports', '#4f46e5'], [compact(l.paid), 'paid', '#0d9488'], [compact(l.balance), 'balance', '#be123c'], [fmt(l.students), 'students', '#0369a1']]} action="Open fees from ledger" onClick={() => go({ view: 'reports-ledger' })} />
    <BigBox icon={FolderOff} color="#ea580c" title="Fees without ledger" text="Pending fees checked against the fee structure, even when a student has no ledger entry." stats={[[1, 'report', '#ea580c']]} action="Open fees without ledger" onClick={() => go({ view: 'reports-noledger' })} />
    <BigBox icon={ManageSearch} color="#4f46e5" title="Receipt search" text="Search a student’s receipt by name, reg no, receipt no, reference, program, fee item, date or amount. View, print or download it." stats={[[1, 'report', '#4f46e5']]} action="Search receipts" onClick={() => go({ view: 'reports-receipts' })} />
    <BigBox icon={Tune} color="#c2410c" title="Fees receipt settings" text="Choose the receipt columns and their headings, add terms and conditions, and set the receipt number format." stats={[]} action="Open settings" onClick={() => navigate('/fee-receipt-settings')} />
  </Grid>;
}
