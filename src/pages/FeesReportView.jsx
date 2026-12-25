// One fees report: filters, totals, charts, list, Excel and print. Student ledger screens are in FeesReportLedger.jsx.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Box, Card, CardActionArea, Chip, LinearProgress, Stack, ToggleButton, ToggleButtonGroup } from '@mui/material';
import { AccountBalanceWallet, Groups, HourglassBottom, Payments, Percent, ReceiptLong } from '@mui/icons-material';
import { get, post, msg, fmt, inr, todayIndia, niceDate } from './feesDashboardApi';
import { Empty, cardSx } from './feesDashboardUi';
import global1 from './global1';
import { LABEL, MONEY, NONE, PIVOT_FIELDS, SERIES, compact, dayOf, labelOf, period } from './feesReportsConfig';
import { Applied, Bars, Cut, FilterBar, GroupPanel, Kpis, List, Output, Popup, T, Trend, cols, moneyKpi, panel } from './FeesReportParts';

const COLOR = { amount: '#2563eb', paid: '#0d9488', concession: '#7c3aed', balance: '#e11d48' };
const GROUP_COLS = ['count', 'amount', 'paid', 'concession', 'balance'];
export const rangeText = q => (q.from || q.to ? `${q.from ? niceDate(q.from) : 'Start'} to ${q.to ? niceDate(q.to) : 'today'}` : 'All dates');
const filterText = (q, programs = {}) => Object.entries(q.filters).filter(([, v]) => v.length).map(([f, v]) => `${labelOf(f)}: ${v.slice(0, 6).map(x => (f === 'programcode' && programs[x]) || x).join(', ')}${v.length > 6 ? ` and ${v.length - 6} more` : ''}`).join(' · ');
const sum = (rows, f) => Math.round(rows.reduce((t, r) => t + Number(r[f] || 0), 0) * 100) / 100;

function PivotFields({ value, onChange }) {
  return <Box sx={{ mt: 2, p: 2, borderRadius: '14px', bgcolor: '#f5f3ff' }}>
    <T bold sx={{ mb: 1 }}>Group by ({value.length} of 6, in this order)</T>
    <Stack direction="row" gap={0.75} flexWrap="wrap">
      {value.map((f, i) => <Chip key={f} color="primary" label={`${i + 1}. ${labelOf(f)}`} onDelete={value.length > 1 ? () => onChange(value.filter(x => x !== f)) : undefined} />)}
      {PIVOT_FIELDS.filter(f => !value.includes(f)).map(f => <Chip key={f} variant="outlined" label={labelOf(f)} disabled={value.length >= 6} onClick={() => onChange([...value, f])} />)}
    </Stack>
  </Box>;
}

// Students built from the listed entries (Pending fees 3, Partial fee paid report).
export function byStudent(rows, today) {
  const map = new Map();
  for (const r of rows) {
    const k = r.regno || r.student, s = map.get(k) || { key: k, regno: r.regno, rollno: r.rollno, student: r.student, program: r.program, semester: r.semester, amount: 0, paid: 0, concession: 0, balance: 0, days: 0, items: [] };
    for (const f of ['amount', 'paid', 'concession', 'balance']) s[f] += Number(r[f] || 0);
    const due = dayOf(r.duedate); if (due && due < today) s.days = Math.max(s.days, Math.round((new Date(today) - new Date(due)) / 86400000));
    s.items.push(r); map.set(k, s);
  }
  return [...map.values()].sort((a, b) => b.balance - a.balance);
}
function People({ people, onOpen }) {
  const [limit, setLimit] = useState(24);
  return <><Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))' }}>
    {people.slice(0, limit).map(s => <Card key={s.key} elevation={0} sx={cardSx('#e11d48')}><CardActionArea onClick={() => onOpen(s)} aria-label={`Open ${s.student}`} sx={{ p: 2.25, height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch', justifyContent: 'flex-start' }}>
      <T bold size={16}>{s.student || NONE}</T><T muted size={13}>{[s.regno, s.rollno && `Roll ${s.rollno}`].filter(Boolean).join(' · ')}</T><T muted size={13}>{[s.program, s.semester && `Semester ${s.semester}`].filter(Boolean).join(' · ')}</T>
      <Stack direction="row" alignItems="flex-end" justifyContent="space-between" sx={{ mt: 'auto', pt: 1.5 }}><Box><T muted size={12}>To pay</T><T bold size={21} sx={{ color: '#be123c' }}>{inr(s.balance)}</T></Box>{s.days > 0 && <Chip size="small" label={`${s.days} days late`} sx={{ bgcolor: '#fff1f2', color: '#be123c', fontWeight: 700 }} />}</Stack>
      <Box sx={{ display: 'flex', gap: '2px', height: 7, mt: 1 }}>{['paid', 'concession', 'balance'].filter(f => s[f] > 0).map(f => <Box key={f} sx={{ flex: s[f], bgcolor: COLOR[f], borderRadius: '4px' }} />)}</Box>
      <T muted size={12.5} sx={{ mt: 0.75 }}>Paid {inr(s.paid)} of {inr(s.amount)} · {s.items.length} fee item{s.items.length > 1 ? 's' : ''}</T>
    </CardActionArea></Card>)}</Box>
    {people.length > limit && <Chip label={`Show more (${fmt(people.length - limit)} left)`} onClick={() => setLimit(n => n + 48)} sx={{ alignSelf: 'center' }} />}</>;
}

export default function FeesReportView({ report, year, institution }) {
  const today = todayIndia();
  const [query, setQuery] = useState(() => { const [from, to] = report.month ? period('This month', today) : ['', '']; return { filters: report.useyear && year ? { academicyear: [year] } : {}, from, to, departments: [] }; });
  const [fields, setFields] = useState(['academicyear', 'programcode', 'feegroup']), [metric, setMetric] = useState('paid');
  const [choices, setChoices] = useState(null), [data, setData] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const [view, setView] = useState(report.people ? 'people' : 'list'), [open, setOpen] = useState(null), seq = useRef(0), isUser = report.key === 'daily-user';
  const ready = !(report.required || []).some(f => !query.filters[f]?.length);

  useEffect(() => {
    let live = true;
    get(report.daily ? `/reports/daily/${report.key}/options` : '/reports/options', report.daily ? {} : { source: report.source, ...(report.access ? { access: 1 } : {}) })
      .then(r => { if (live) setChoices(r.data); }).catch(e => { if (live) setError(msg(e, 'Unable to load the filters')); });
    return () => { live = false; };
  }, [report]);
  const load = useCallback(async () => {
    if (!ready) return;
    const n = ++seq.current; setBusy(true); setError('');
    try {
      const path = report.daily ? `/reports/daily/${report.key}` : `/reports/run/${report.key}`, r = await post(path, { ...query, ...(report.pivot ? { fields } : {}) });
      if (n === seq.current) setData(r.data);
    } catch (e) { if (n === seq.current) { setError(msg(e, 'Unable to load this report')); setData(null); } } finally { if (n === seq.current) setBusy(false); }
  }, [query, fields, ready, report]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => () => { seq.current = -1; }, []);

  // Everything the screen draws, whatever the report.
  const v = useMemo(() => {
    if (!data) return null;
    if (report.daily) {
      const receipts = isUser ? data.details : data.rows, groups = {};
      for (const f of isUser ? ['collectedbyname', 'paymode', 'program', 'institution'] : ['paymode', 'program', 'collectedbyname', 'institution']) {
        const m = new Map(); for (const r of receipts) { const k = String(r[f] || NONE), g = m.get(k) || { key: k, label: k, count: 0, netamount: 0 }; g.count++; g.netamount += r.netamount; m.set(k, g); }
        groups[f] = [...m.values()].sort((a, b) => b.netamount - a.netamount);
      }
      const days = new Map(); for (const r of receipts) { const day = dayOf(r.paiddate); if (!day) continue; const d = days.get(day) || { day, netamount: 0, count: 0 }; d.netamount += r.netamount; d.count++; days.set(day, d); }
      const columns = Object.entries(data.columns), money = isUser ? columns.map(c => c[0]).filter(f => f !== 'collectedbyname') : ['totalpaid', 'netamount'];
      return { rows: data.rows, receipts, groups, daily: [...days.values()].sort((a, b) => a.day.localeCompare(b.day)), columns: isUser ? [...columns, ['receipts', 'Receipts']] : [...columns, ['netamount', 'Net amount']], money,
        kpis: [moneyKpi('Net collection', sum(receipts, 'netamount'), '#0d9488', Payments), { label: 'Receipts', value: fmt(receipts.length), color: '#4f46e5', icon: ReceiptLong }, { label: 'Students', value: fmt(new Set(receipts.map(r => r.regno)).size), color: '#0369a1', icon: Groups },
          { label: 'Collectors', value: fmt(groups.collectedbyname.length), color: '#c2410c', icon: AccountBalanceWallet }, ...(receipts.some(r => r.receiptstatus === 'Cancelled') ? [moneyKpi('Cancelled', sum(receipts.filter(r => r.receiptstatus === 'Cancelled'), 'totalpaid'), '#be123c')] : [])] };
    }
    const t = data.totals, rate = t.amount ? Math.round((t.paid / t.amount) * 1000) / 10 : 0;
    const kpis = report.source === 'fees' ? [moneyKpi('Total configured', t.amount, COLOR.amount, Payments), { label: 'Fee rows', value: fmt(t.count), color: '#4f46e5', icon: ReceiptLong }, ...(data.groups.programcode ? [{ label: 'Programs', value: fmt(data.groups.programcode.length), color: '#c2410c', icon: Groups }] : []), { label: 'Semesters', value: fmt(data.groups.semester.length), color: '#0369a1', icon: HourglassBottom }]
      : [moneyKpi('Amount', t.amount, COLOR.amount, ReceiptLong), moneyKpi('Paid', t.paid, COLOR.paid, Payments), moneyKpi('Concession', t.concession, COLOR.concession, Percent), moneyKpi(report.key === 'pending' ? 'Overdue balance' : 'Balance', t.balance, COLOR.balance, HourglassBottom),
        ...(t.students !== undefined ? [{ label: 'Students', value: fmt(t.students), note: `${fmt(t.count)} entries`, color: '#0369a1', icon: Groups }] : []), ...(report.people ? [] : [{ label: 'Paid so far', value: `${rate}%`, note: 'of the amount', color: '#15803d', icon: Percent }])];
    const rows = report.key === 'pending' ? data.rows.map(r => ({ ...r, days: Math.max(0, Math.round((new Date(today) - new Date(dayOf(r.duedate))) / 86400000)) })) : data.rows;
    const keys = report.pivot ? [...data.fields.flatMap(f => (f === 'programcode' ? ['programcode', 'programname', 'level'] : [f])), ...GROUP_COLS] : report.columns;
    return { rows, groups: data.groups, daily: data.daily, columns: keys.map(f => [f, LABEL[f] || f]), money: MONEY, kpis };
  }, [data, report, isUser, today]);

  const columns = useMemo(() => (v ? cols(v.columns, v.money) : []), [v]), people = useMemo(() => (report.people && v ? byStudent(v.rows, today) : []), [report, v, today]);
  const pick = useCallback((field, r) => {
    if (field === 'department') { if (r.key !== NONE) setQuery(q => ({ ...q, departments: [r.key] })); return; }
    if (report.daily && r.key === NONE) return;
    setQuery(q => ({ ...q, filters: { ...q.filters, [field]: [r.key] } }));
  }, [report]);
  const make = () => {
    const names = f => (f === 'programcode' ? 'Program' : labelOf(f)), groupCols = report.daily ? ['count', 'netamount'] : report.source === 'fees' ? ['count', 'amount'] : GROUP_COLS;
    return { institution, title: report.title, by: global1.name, subtitle: [report.dates && rangeText(query), filterText(query, choices?.programs), query.departments?.length && `Department: ${query.departments.join(', ')}`].filter(Boolean).join(' · '), totals: v.kpis.map(k => [k.label, k.note?.startsWith('₹') ? k.note : k.value]),
      sections: [...Object.entries(v.groups || {}).map(([f, rows]) => ({ title: `By ${names(f).toLowerCase()}`, columns: [['label', names(f)], ...groupCols.map(c => [c, report.daily && c === 'count' ? 'Receipts' : labelOf(c)])], rows })),
        { title: isUser ? 'Collectors' : report.pivot ? 'Pivot' : 'Full list', columns: v.columns, rows: v.rows, money: v.money, detail: !report.pivot && !isUser }] };
  };
  const empty = v && !v.rows.length;

  return <Stack gap={2.5}>
    <FilterBar report={report} value={query} choices={choices} busy={busy} onRun={setQuery}>{report.pivot && <PivotFields value={fields} onChange={setFields} />}</FilterBar>
    <Stack direction="row" gap={1} flexWrap="wrap" alignItems="center"><Box sx={{ mr: 'auto' }}>{report.dates && <T muted size={13} sx={{ mb: 0.5 }}>{rangeText(query)}</T>}<Applied report={report} value={query} programs={choices?.programs} onChange={setQuery} /></Box><Output name={report.title} make={make} disabled={!v || empty || busy} /></Stack>
    {busy && <LinearProgress sx={{ borderRadius: 2 }} />}
    {error && <Alert severity="error" sx={{ borderRadius: '14px' }}>{error}</Alert>}
    {!ready && <Empty title="Choose what to check" text="Pick the academic year, program, semester and fee item above, then click Show report." />}
    {ready && v && report.access && !data.access.programs && <Empty title="No programs are assigned to you" text="This report shows only the programs given to your email in Programwise access. Ask an admin to add them there." />}
    {ready && v && empty && !(report.access && !data.access.programs) && <Empty title="Nothing found" text="No entries match these filters. Try a longer period, or remove a filter." />}
    {ready && v && !empty && <Box sx={{ display: 'grid', gap: 2.5, opacity: busy ? 0.55 : 1, transition: 'opacity .15s', minWidth: 0, '& > *': { minWidth: 0 } }}>
      <Kpis items={v.kpis} />
      <Cut data={data} />
      {report.access && data.access.all && <Alert severity="info" sx={{ borderRadius: '14px' }}>No programs are assigned to you in Programwise access, so as an administrator you see all of them.</Alert>}
      {report.pivot ? <Card elevation={0} sx={panel}><Stack direction="row" alignItems="center" gap={1} flexWrap="wrap" sx={{ mb: 2 }}><T bold size={17} sx={{ mr: 'auto' }}>Top groups</T>
        <ToggleButtonGroup size="small" exclusive value={metric} onChange={(_, m) => m && setMetric(m)}>{['amount', 'paid', 'concession', 'balance'].map(m => <ToggleButton key={m} value={m} sx={{ textTransform: 'none', px: 1.5 }}><Box sx={{ width: 10, height: 10, borderRadius: '3px', bgcolor: SERIES[m][1], mr: 0.75 }} />{SERIES[m][0]}</ToggleButton>)}</ToggleButtonGroup></Stack>
        <Bars rows={[...v.rows].map(r => ({ ...r, key: r._id })).sort((a, b) => b[metric] - a[metric])} metrics={[metric]} /></Card>
        : <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: { xs: '1fr', xl: v.daily ? '1.2fr 1fr' : '1fr' }, '& > *': { minWidth: 0 } }}>
          <GroupPanel groups={v.groups} metrics={report.metrics} onPick={pick} title={report.access ? 'By department and program' : report.key === 'feeitem' ? 'Semester wise' : 'Breakdown'} />
          {v.daily && <Card elevation={0} sx={panel}><T bold size={17} sx={{ mb: 2 }}>{v.daily.length > 62 ? 'Collection by month' : 'Collection by day'}</T><Trend daily={v.daily} metric={report.daily ? 'netamount' : 'paid'} /></Card>}
        </Box>}
      {isUser && <Box><T bold size={17} sx={{ mb: 1.5 }}>Collectors</T><Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))' }}>{v.rows.slice(0, 60).map(r => <Card key={r._id} elevation={0} sx={cardSx('#0d9488')}><CardActionArea onClick={() => setOpen(r)} aria-label={`Receipts of ${r.collectedbyname}`} sx={{ p: 2.25, height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch', justifyContent: 'flex-start' }}>
        <T bold size={15.5} sx={{ overflowWrap: 'anywhere' }}>{r.collectedbyname}</T><T bold size={22} sx={{ color: '#0f766e', mt: 0.5 }}>{compact(r.total)}</T><T muted size={13}>{fmt(r.receipts)} receipts</T>
        <Stack gap={0.25} sx={{ mt: 1 }}>{v.columns.filter(([f]) => !['collectedbyname', 'total', 'receipts'].includes(f) && r[f] > 0).map(([f, l]) => <Stack key={f} direction="row" justifyContent="space-between"><T size={13} muted>{l}</T><T size={13}>{inr(r[f])}</T></Stack>)}</Stack>
      </CardActionArea></Card>)}</Box></Box>}
      <Card elevation={0} sx={panel}>
        <Stack direction="row" alignItems="center" sx={{ mb: 1.5 }}><T bold size={17} sx={{ mr: 'auto' }}>{view === 'people' ? `${fmt(people.length)} students` : report.pivot ? `${fmt(v.rows.length)} groups` : `${fmt(v.rows.length)} rows`}</T>
          {report.people && <ToggleButtonGroup size="small" exclusive value={view} onChange={(_, x) => x && setView(x)}><ToggleButton value="people" sx={{ textTransform: 'none' }}>Students</ToggleButton><ToggleButton value="list" sx={{ textTransform: 'none' }}>All entries</ToggleButton></ToggleButtonGroup>}</Stack>
        {view === 'people' ? <Stack gap={2}><People people={people} onOpen={setOpen} /></Stack> : <List rows={v.rows} columns={columns} />}
      </Card>
      {report.daily && choices?.note && <T muted size={12.5}>{choices.note}</T>}
    </Box>}
    <Popup open={!!open} onClose={() => setOpen(null)} width="lg" color={isUser ? '#0d9488' : '#e11d48'} icon={isUser ? ReceiptLong : Groups} title={open?.student || open?.collectedbyname || ''} subtitle={open && (isUser ? `${fmt(open.receipts)} receipts · ${inr(open.total)}` : `${open.regno || ''} · ${open.program || ''} · to pay ${inr(open.balance)}`)}>
      {open && (isUser ? <List height={460} rows={v?.receipts.filter(r => (r.collectedby || r.collectedbyname) === open._id) || []} columns={cols([['paiddate', 'Date'], ['transactionid', 'Receipt'], ['student', 'Student'], ['regno', 'Reg no'], ['program', 'Program'], ['paymode', 'Mode'], ['receiptstatus', 'Status'], ['netamount', 'Net amount']])} />
        : <List height={420} rows={open.items} columns={cols(['feegroup', 'feeitem', 'semester', 'academicyear', 'duedate', 'amount', 'paid', 'concession', 'balance', 'status'].map(f => [f, labelOf(f)]))} />)}
    </Popup>
  </Stack>;
}
