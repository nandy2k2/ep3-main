// Payroll dashboard 2: structures, assignment, monthly processing, salary sheet, NEFT files and the employee ledger.
import React, { useCallback, useState } from 'react';
import { Alert, Avatar, Box, Button, ButtonBase, IconButton, MenuItem, Stack, TextField, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { AccountBalanceOutlined, AccountTreeOutlined, ArrowBack, AssignmentIndOutlined, AssignmentTurnedInOutlined, PriceCheckOutlined, RequestPageOutlined, CalculateOutlined, ChevronLeft, ChevronRight, DescriptionOutlined, FactCheckOutlined, GroupsOutlined, HistoryOutlined, LayersOutlined, LockOutlined, MenuBookOutlined, PaymentsOutlined, ReceiptLongOutlined, SavingsOutlined, TableChartOutlined, TuneOutlined } from '@mui/icons-material';
import { useSearchParams } from 'react-router-dom';
import { HeroButton, Page } from './OnboardingKit';
import { Failed, Heading, Loading, Popup, Toast, plural, primary, surface } from './Crm2CampusVisitScreens';
import Employees from './PayrollEmployees';
import { Assignments, Structures } from './PayrollStructures';
import { Process } from './PayrollProcess';
import { NeftFiles, SalarySheet } from './PayrollSheet';
import EmployeeLedger from './PayrollLedger';
import { Declarations, Filing, StatutoryLedgers, TaxSetup } from './PayrollTax';
import EmployeeTax from './PayrollEmployeeTax';
import SalaryFreeze from './PayrollFreeze';
import PayrollLedgerMap from './PayrollLedgerMap';
import PayrollRuns from './PayrollRuns';
import { Form16, PayslipDesk, facts as paperFacts } from './PayrollPapers';
import { Bars, C, Grid, Kpis, MonthChart, monthLabel, post, short, todayIndia, useAction, useData } from './payrollKit';

const VIEWS = {
  employees: ['Manage employees', 'Details, Excel upload and who comes in payroll', GroupsOutlined, '#0891b2'],
  structures: ['Salary structures', 'CTC and in hand for each kind of post', LayersOutlined, C.blue],
  assign: ['Assign to employees', 'Give a structure or components to many employees', AssignmentIndOutlined, C.violet],
  process: ['Process salary', 'Leave without pay, deductions, variable and fixed salary', CalculateOutlined, '#0369a1', true],
  sheet: ['Salary sheet', 'The full sheet of the month, payments and salary slips', TableChartOutlined, C.green, true],
  freeze: ['Salary freeze and adjustment', 'Lock the month, correct amounts, take back paid salary', LockOutlined, '#0369a1', true],
  payrun: ['Payroll processing', 'Pay the frozen salaries, post to accounts, and reports', PriceCheckOutlined, C.green, true],
  payslip: ['Payslip', 'Payslips of any employee and month, and their design', RequestPageOutlined, C.pink, true],
  neft: ['NEFT files', 'Bank files and NEFT forms for each employee', AccountBalanceOutlined, C.teal],
  ledger: ['Employee ledger', 'Every item with due date, pay date and balance', MenuBookOutlined, C.pink],
  taxsetup: ['Tax and PF setup', 'Rates, professional tax, PAN, UAN and ESI numbers', TuneOutlined, C.violet],
  declarations: ['Tax declarations', 'Regime, deductions and proofs to approve', FactCheckOutlined, C.amber],
  statutory: ['TDS, PF, ESI and PT ledgers', 'What to deposit each month, and challans', SavingsOutlined, C.red],
  filing: ['Filing documents', 'ECR, ESI file, professional tax, TDS statement and yearly working', DescriptionOutlined, C.teal],
  form16: ['Form 16', 'Part A and Part B of any employee, by tax year', AssignmentTurnedInOutlined, C.green],
  employeetax: ['Employee tax', 'Tax deducted till date and the tax computation', ReceiptLongOutlined, C.blue],
  ledgermap: ['Map ledgers', 'The accounting ledger of every salary item', AccountTreeOutlined, C.teal]
};
const HERO = 'linear-gradient(120deg, #0f172a, #1e3a8a 45%, #2563eb 80%, #0891b2)';
const shift = (p, n) => { const d = new Date(`${p}-15T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 7); };
const MONTHS = Array.from({ length: 12 }, (_, i) => [String(i + 1).padStart(2, '0'), new Date(2026, i, 1).toLocaleDateString('en-IN', { month: 'long' })]);
function MonthPicker({ period, onChange }) {
  const [y, m] = period.split('-'), now = Number(todayIndia().slice(0, 4)), years = [...new Set([Number(y), ...Array.from({ length: 8 }, (_, i) => now + 1 - i)])].sort((a, b) => b - a), field = { '& .MuiInputBase-root': { bgcolor: '#fff', borderRadius: '12px', fontWeight: 700 }, '& fieldset': { border: 0 } };
  return <Stack direction="row" gap={0.75} alignItems="center"><IconButton aria-label="Previous month" onClick={() => onChange(shift(period, -1))} sx={{ color: '#fff' }}><ChevronLeft /></IconButton><TextField select size="small" value={m} SelectProps={{ inputProps: { 'aria-label': 'Month' } }} onChange={e => onChange(`${y}-${e.target.value}`)} sx={{ ...field, width: 130 }}>{MONTHS.map(([k, l]) => <MenuItem key={k} value={k}>{l}</MenuItem>)}</TextField><TextField select size="small" value={y} SelectProps={{ inputProps: { 'aria-label': 'Year' } }} onChange={e => onChange(`${e.target.value}-${m}`)} sx={{ ...field, width: 96 }}>{years.map(n => <MenuItem key={n} value={String(n)}>{n}</MenuItem>)}</TextField><IconButton aria-label="Next month" onClick={() => onChange(shift(period, 1))} sx={{ color: '#fff' }}><ChevronRight /></IconButton></Stack>;
}
const when = v => new Date(v).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const LOG = [{ key: 'createdAt', label: 'When', render: r => when(r.createdAt) }, { key: 'action', label: 'What' }, { key: 'detail', label: 'Details', wide: 260 }, { key: 'period', label: 'Month', render: r => monthLabel(r.period) }, { key: 'user', label: 'By' }];
function ChangeLog({ onClose }) { const { data, error } = useData('/log'); return <Popup title="Change log" note="The latest 500 changes" icon={HistoryOutlined} color={C.slate} maxWidth="lg" onClose={onClose}>{error ? <Alert severity="error">{error}</Alert> : data ? <Grid rows={data.rows} columns={LOG} empty="No changes yet" /> : <Loading />}</Popup>; }

// Employees who were in payroll before the Applicable for payroll field existed are marked once from here.
function Waiting({ n, open, done }) {
  const [ask, setAsk] = useState(false), { busy, error, run } = useAction(r => { setAsk(false); done(r.message); });
  return <><Alert severity="warning" sx={{ borderRadius: '18px', alignItems: 'center' }} action={<Stack direction="row" gap={1}><Button color="inherit" onClick={open}>Manage employees</Button>{n > 0 && <Button variant="contained" onClick={() => setAsk(true)} sx={primary(C.green)}>Mark them Yes</Button>}</Stack>}>{n > 0 ? <><b>{plural(n, 'employee')} with a salary structure {n === 1 ? 'is' : 'are'} left out of payroll.</b> Applicable for payroll is not decided for them yet.</> : <><b>Nobody is applicable for payroll yet.</b> Mark the employees who get a salary from here.</>}</Alert>
    {ask && <Popup title="Mark as applicable for payroll" icon={GroupsOutlined} color={C.green} busy={busy} onClose={() => setAsk(false)} actions={<><Button disabled={busy} onClick={() => setAsk(false)}>Cancel</Button><Button variant="contained" disabled={busy} onClick={() => run(() => post('/people/applicable', { structured: true, value: 'Yes' }))} sx={primary(C.green)}>Mark {plural(n, 'employee')}</Button></>}>{error && <Alert severity="error" sx={{ mb: 1.5 }}>{error.message}</Alert>}<Typography>All {n} active employees who have a salary structure and are not decided will come in payroll processing. You can change anyone later in Manage employees.</Typography></Popup>}</>;
}
function Home({ period, open, setPeriod, revision, retry }) {
  const { data: d, error } = useData('/summary', { period }, revision); if (error) return <Failed error={error} retry={retry} />; if (!d) return <Loading />;
  const tax = d.tax || { ready: false, waiting: 0, due: {}, overdue: 0 }, owed = Object.values(tax.due).reduce((t, x) => t + x, 0), left = Math.max(0, d.assigned - d.processed), facts = { ...paperFacts(d), ledgermap: [`${d.ledgermap?.mapped ?? 0} / ${d.ledgermap?.total ?? 0}`, 'salary items have a ledger', d.ledgermap?.total > d.ledgermap?.mapped ? `${d.ledgermap.total - d.ledgermap.mapped} not mapped` : ''], freeze: [d.freeze?.frozen ? 'Frozen' : 'Open', `salary sheet of ${d.label}`, [d.freeze?.adjusted ? `${d.freeze.adjusted} adjusted` : '', d.freeze?.waiting ? `${plural(d.freeze.waiting, 'reversal')} waiting` : ''].filter(Boolean).join(', ')], employees: [`${d.employees} / ${d.staff ?? d.employees}`, 'employees are applicable for payroll', d.undecided ? `${d.undecided} not decided` : ''], structures: [d.structures, 'structures', d.structures ? '' : 'Start here'], assign: [`${d.assigned} / ${d.employees}`, 'employees have a salary', d.employees > d.assigned ? `${d.employees - d.assigned} without a salary` : ''], process: [`${d.processed} / ${Math.max(d.assigned, d.processed)}`, `processed for ${d.label}`, left ? `${left} still to process` : ''], sheet: [short(d.net), `net salary for ${d.label}`, d.net - d.paid > 0.004 ? `${short(d.net - d.paid)} still to pay` : ''], neft: [d.neft.open, 'files waiting for the bank', d.nobank ? `${plural(d.nobank, 'employee')} without a bank account` : ''], ledger: [short(d.ledger.balance), `balance in ${plural(d.ledger.entries, 'entry', 'entries')}`, d.ledger.overdue > 0.004 ? `${short(d.ledger.overdue)} overdue` : ''], taxsetup: [tax.ready ? 'On' : 'Off', 'automatic TDS, PF and ESI', !tax.ready ? 'Save the settings first' : tax.pt === '' ? 'Professional tax is off' : ''], declarations: [tax.waiting, 'declarations to approve', ''], statutory: [short(owed), 'still to deposit', tax.overdue > 0.004 ? `${short(tax.overdue)} past the due date` : ''], filing: ['PF, ESI, PT, TDS', 'returns for each month and quarter', ''], employeetax: [short(tax.deducted || 0), `TDS in processed salaries${tax.taxyear ? `, ${tax.taxyear}` : ''}`, ''] };
  return <Stack spacing={2.5}>{(d.waiting > 0 || (d.undecided > 0 && !d.employees)) && <Waiting n={d.waiting} open={() => open('employees')} done={retry} />}<Kpis items={[['Earnings', short(d.gross), C.green, d.label], ['Deductions', short(d.deductions), C.red, d.label], ['Net salary', short(d.net), C.blue, plural(d.processed, 'employee')], ['Paid', short(d.paid), C.teal, d.label]]} />
    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))', gap: 2 }}>{Object.entries(VIEWS).map(([k, [title, note, Icon, color]], i) => { const [value, text, warn] = facts[k]; return <ButtonBase key={k} onClick={() => open(k)} sx={{ ...surface, p: 2.5, display: 'flex', flexDirection: 'column', alignItems: 'stretch', justifyContent: 'flex-start', textAlign: 'left', position: 'relative', overflow: 'hidden', transition: 'all .16s', '&:hover, &:focus-visible': { transform: 'translateY(-4px)', boxShadow: `0 20px 40px ${alpha(color, 0.2)}`, borderColor: alpha(color, 0.5) } }}>
      <Box sx={{ position: 'absolute', right: -34, top: -34, width: 120, height: 120, borderRadius: '50%', bgcolor: alpha(color, 0.07) }} /><Stack direction="row" gap={1.5} alignItems="center"><Avatar variant="rounded" sx={{ width: 48, height: 48, borderRadius: '15px', color: '#fff', background: `linear-gradient(135deg, ${color}, ${alpha(color, 0.7)})` }}><Icon /></Avatar><Box sx={{ minWidth: 0 }}><Heading size={17}>{i + 1}. {title}</Heading><Typography variant="body2" color="text.secondary">{note}</Typography></Box></Stack>
      <Typography component="div" sx={{ fontSize: '28px !important', fontWeight: 800, color, mt: 2, lineHeight: 1.1 }}>{value}</Typography><Typography variant="body2" sx={{ color: '#475569' }}>{text}</Typography><Typography variant="body2" sx={{ color: C.amber, fontWeight: 700, minHeight: 21, mt: 0.5 }}>{warn}</Typography></ButtonBase>; })}</Box>
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1.7fr 1fr' }, gap: 2 }}><Box sx={{ ...surface, p: 2.5 }}><Heading sx={{ mb: 1.5 }}>Net salary by month</Heading><MonthChart rows={d.months} onPick={setPeriod} /></Box><Box sx={{ ...surface, p: 2.5 }}><Heading sx={{ mb: 1.5 }}>Net salary by department, {d.label}</Heading><Bars rows={d.departments} /></Box></Box></Stack>;
}
export default function PayrollDashboard2() {
  const [params, setParams] = useSearchParams(), view = VIEWS[params.get('view')] ? params.get('view') : '', period = /^20\d\d-(0[1-9]|1[0-2])$/.test(params.get('month') || '') ? params.get('month') : todayIndia().slice(0, 7), [revision, setRevision] = useState(0), [toast, setToast] = useState(''), [start, setStart] = useState(null), [log, setLog] = useState(false);
  const go = (v, p = period) => { setParams({ ...(v ? { view: v } : {}), month: p }); window.scrollTo?.(0, 0); }, changed = useCallback(message => { if (message) setToast(message); setRevision(n => n + 1); }, []), info = VIEWS[view], common = { changed, revision };
  return <><Page group={view ? 'Payroll dashboard 2' : 'Dashboard'} title={info ? info[0] : 'Payroll dashboard 2'} subtitle={info ? (info[4] ? monthLabel(period) : info[1]) : 'Salary structures, monthly salary, bank payments, TDS, PF, ESI, professional tax and filing documents'} icon={info ? info[2] : PaymentsOutlined} hero={HERO} actions={<Stack direction="row" gap={1} alignItems="center" flexWrap="wrap">{(!view || info[4]) && <MonthPicker period={period} onChange={p => go(view, p)} />}{view ? <HeroButton startIcon={<ArrowBack />} onClick={() => { setStart(null); go(''); }}>Dashboard</HeroButton> : <Tooltip title="Change log"><IconButton aria-label="Change log" onClick={() => setLog(true)} sx={{ color: '#fff' }}><HistoryOutlined /></IconButton></Tooltip>}</Stack>}>
    <Stack spacing={2}>
      {!view && <Home period={period} open={go} setPeriod={p => go('sheet', p)} revision={revision} retry={m => changed(typeof m === 'string' ? m : '')} />}
      {view === 'employees' && <Employees {...common} />}
      {view === 'structures' && <Structures {...common} onAssign={s => { setStart(s); go('assign'); }} />}
      {view === 'assign' && <Assignments {...common} onEmployees={() => go('employees')} start={start} clearStart={() => setStart(null)} />}
      {view === 'process' && <Process {...common} period={period} onSheet={() => go('sheet')} onAssign={() => go('assign')} onEmployees={() => go('employees')} onSetup={() => go('taxsetup')} onFreeze={() => go('freeze')} />}
      {view === 'sheet' && <SalarySheet {...common} period={period} onNeft={() => go('neft')} onProcess={() => go('process')} onFreeze={() => go('freeze')} />}
      {view === 'freeze' && <SalaryFreeze {...common} period={period} setPeriod={p => go('freeze', p)} onProcess={() => go('process')} />}
      {view === 'payrun' && <PayrollRuns {...common} period={period} setPeriod={p => go('payrun', p)} onFreeze={() => go('freeze')} onMap={() => go('ledgermap')} />}
      {view === 'payslip' && <PayslipDesk {...common} period={period} setPeriod={p => go('payslip', p)} onProcess={() => go('process')} />}
      {view === 'form16' && <Form16 {...common} onSetup={() => go('taxsetup')} />}
      {view === 'ledgermap' && <PayrollLedgerMap {...common} />}
      {view === 'neft' && <NeftFiles {...common} onSheet={() => go('sheet')} />}
      {view === 'ledger' && <EmployeeLedger {...common} />}
      {view === 'taxsetup' && <TaxSetup {...common} />}{view === 'declarations' && <Declarations {...common} />}{view === 'statutory' && <StatutoryLedgers {...common} />}{view === 'filing' && <Filing {...common} />}{view === 'employeetax' && <EmployeeTax {...common} onProcess={() => go('process')} />}
    </Stack></Page>{log && <ChangeLog onClose={() => setLog(false)} />}<Toast text={toast} clear={() => setToast('')} /></>;
}
