// Fees reports > Fees without ledger > Pending fees report: past due ledger balances + fee structure amounts not in the ledger.
import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Box, Button, Card, CardActionArea, Chip, Divider, FormControlLabel, InputAdornment, LinearProgress, ListSubheader, Menu, MenuItem, Stack, Switch, Table, TableBody, TableCell, TableHead, TableRow, TextField, ToggleButton, ToggleButtonGroup } from '@mui/material';
import { AccountBalanceWallet, EventBusy, ExpandMore, FileDownload, Groups, PlaylistRemove, ReceiptLong, ReportProblem, Search, TableView } from '@mui/icons-material';
import { get, post, msg, fmt, inr, niceDate } from './feesDashboardApi';
import { Empty, cardSx } from './feesDashboardUi';
import global1 from './global1';
import { SERIES, labelOf, saveExcel } from './feesReportsConfig';
import { Applied, Bars, FilterBar, GroupPanel, Kpis, List, PrintPreview, Popup, T, cols, moneyKpi, panel } from './FeesReportParts';

const REPORT = { key: 'pendingfees', valuesPath: '/reports/pending/values', primary: ['academicyear', 'programcode', 'semester', 'category', 'feeitem'], more: ['student', 'regno', 'feegroup', 'quota', 'regulation', 'gender', 'section', 'admissionyear'] };
const IN = 'In ledger', OUT = 'Not in ledger', METRICS = ['inledger', 'notinledger'], NO_PICK = ['semester', 'academicyear'];
const named = list => list.map(f => (Array.isArray(f) ? f : [f, labelOf(f)]));
const STUDENT_COLS = named(['student', 'regno', 'program', ['studentsemester', 'Semester'], ['count', 'Items'], 'inledger', 'notinledger', ['pending', 'Total pending'], ['days', 'Days late'], ['duedate', 'Oldest due date'], ['phone', 'Phone'], ['email', 'Email'], 'rollno', 'category', 'section', 'programcode']);
const ITEM_COLS = named(['student', 'regno', 'program', 'academicyear', 'semester', 'feegroup', 'feeitem', 'source', 'amount', 'paid', 'concession', 'pending', 'duedate', ['days', 'Days late'], 'programcode', ['studentsemester', 'Current semester'], 'category', 'quota']);
const TOTAL_COLS = named([['label', 'Fee item'], 'students', ['count', 'Pending items'], 'inledger', 'notinledger', ['pending', 'Total pending']]);
const studentGrid = cols(STUDENT_COLS), itemGrid = cols(ITEM_COLS), add = (rows, f) => Math.round(rows.reduce((t, r) => t + (r[f] || 0), 0) * 100) / 100;

// Student and item wise rows with a total line after each student, for print.
export function withTotals(items) {
  const out = []; let from = 0;
  items.forEach((r, i) => {
    out.push(r); if (items[i + 1]?.regno === r.regno) return;
    const mine = items.slice(from, i + 1); from = i + 1;
    if (mine.length > 1) out.push({ _id: `t-${r.regno}`, isTotal: true, student: `Total: ${r.student}`, regno: r.regno, ...Object.fromEntries(['amount', 'paid', 'concession', 'pending'].map(f => [f, add(mine, f)])) });
  });
  return out;
}
export function sectionsFor(kind, data, print) {
  const student = { title: 'Student wise total', columns: STUDENT_COLS, rows: data.students, detail: true }, item = { title: 'Student and item wise', columns: ITEM_COLS, rows: print ? withTotals(data.items) : data.items, detail: true }, total = { title: 'Fee item wise total', columns: TOTAL_COLS, rows: data.groups.feeitem };
  return { student: [student], item: [item], total: [total], all: [student, item, total] }[kind];
}
const KINDS = [['student', 'Student wise total', 'One row per student'], ['item', 'Student and item wise', 'One row per fee item of each student'], ['total', 'Fee item wise total', 'One row per fee item'], ['all', 'All three together', '']];

function Export({ disabled, onExport }) {
  const [at, setAt] = useState(null), pick = (kind, how) => { setAt(null); onExport(kind, how); };
  const part = (how, title) => [<ListSubheader key={how} sx={{ lineHeight: '34px', fontWeight: 800, color: '#0f172a' }}>{title}</ListSubheader>, ...KINDS.map(([k, l, note]) => <MenuItem key={how + k} onClick={() => pick(k, how)} aria-label={`${title}: ${l}`} sx={{ display: 'block', py: 0.75 }}><T size={14} sx={{ fontWeight: 600 }}>{l}</T>{note && <T size={12} muted>{note}</T>}</MenuItem>)];
  return <><Button variant="contained" startIcon={<FileDownload />} endIcon={<ExpandMore />} disabled={disabled} onClick={e => setAt(e.currentTarget)} sx={{ borderRadius: '10px', fontWeight: 700 }}>Export</Button>
    <Menu anchorEl={at} open={!!at} onClose={() => setAt(null)} PaperProps={{ sx: { borderRadius: '16px', minWidth: 270, maxHeight: '75vh' } }}>{part('excel', 'Excel')}<Divider key="d" />{part('print', 'Print or PDF')}</Menu></>;
}
const Split = ({ s }) => <Box sx={{ display: 'flex', gap: '2px', height: 7 }}>{METRICS.filter(f => s[f] > 0).map(f => <Box key={f} sx={{ flex: s[f], bgcolor: SERIES[f][1], borderRadius: '4px' }} />)}</Box>;
// Own search text, so typing never redraws the charts.
const People = memo(function People({ students, onOpen }) {
  const [q, setQ] = useState(''), [limit, setLimit] = useState(24), k = q.trim().toLowerCase();
  const shown = useMemo(() => (k ? students.filter(s => `${s.student} ${s.regno} ${s.rollno} ${s.phone} ${s.email}`.toLowerCase().includes(k)) : students), [students, k]);
  return <Stack gap={2}>
    <TextField size="small" placeholder="Search name, reg no, roll no, phone or email" value={q} onChange={e => { setQ(e.target.value); setLimit(24); }} inputProps={{ 'aria-label': 'Search students' }} InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment> }} sx={{ maxWidth: 420, '& .MuiOutlinedInput-root': { borderRadius: '12px' } }} />
    {!shown.length && <T muted>No student matches this search.</T>}
    <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: 'repeat(auto-fill, minmax(265px, 1fr))' }}>{shown.slice(0, limit).map(s => <Card key={s._id} elevation={0} sx={cardSx('#ea580c')}><CardActionArea onClick={() => onOpen(s)} aria-label={`Open ${s.student}`} sx={{ p: 2.25, height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch', justifyContent: 'flex-start' }}>
      <Stack direction="row" gap={1} alignItems="flex-start"><T bold size={16} sx={{ flex: 1, minWidth: 0 }}>{s.student}</T>{s.former && <Chip size="small" label="Not active" />}</Stack>
      <T muted size={13}>{[s.regno, s.rollno && `Roll ${s.rollno}`].filter(Boolean).join(' · ')}</T><T muted size={13}>{[s.program, s.studentsemester && `Semester ${s.studentsemester}`].filter(Boolean).join(' · ')}</T>
      <Stack direction="row" alignItems="flex-end" justifyContent="space-between" sx={{ mt: 'auto', pt: 1.5, mb: 1 }}><Box><T muted size={12}>Total pending</T><T bold size={22}>{inr(s.pending)}</T></Box>{s.days > 0 ? <Chip size="small" label={`${s.days} days late`} sx={{ bgcolor: '#fff1f2', color: '#be123c', fontWeight: 700 }} /> : <Chip size="small" label="Not yet due" />}</Stack>
      <Split s={s} /><Stack direction="row" justifyContent="space-between" sx={{ mt: 0.75 }}><T muted size={12.5}>Ledger {inr(s.inledger)}</T><T muted size={12.5}>Not in ledger {inr(s.notinledger)}</T></Stack>
    </CardActionArea></Card>)}</Box>
    {shown.length > limit && <Chip label={`Show more (${fmt(shown.length - limit)} left)`} onClick={() => setLimit(n => n + 48)} sx={{ alignSelf: 'center' }} />}
  </Stack>;
});
function Checks({ checks }) {
  const [open, setOpen] = useState(false), none = checks.nostructure.reduce((t, r) => t + r.count, 0);
  const lines = [[none, 'No fee structure for the year, program and semester, so only the ledger is checked'], [checks.unclearcount, 'Some fees depend on a category, quota or other detail missing from the profile, so those fees are not counted'], [checks.noregno, 'No registration number, so left out'], [checks.sameregno, 'Same registration number as another student, so left out']].filter(l => l[0]);
  if (!lines.length && !checks.nodate) return null;
  return <><Alert severity="warning" icon={<ReportProblem />} sx={{ borderRadius: '14px', alignItems: 'center' }} action={<Button color="inherit" onClick={() => setOpen(true)}>View details</Button>}>The total may be incomplete: some student or fee details need checking.</Alert>
    <Popup open={open} onClose={() => setOpen(false)} title="Details to check" subtitle="Correct these to make the pending total complete" icon={ReportProblem} color="#b45309">
      <Stack gap={1}>{lines.map(([n, t]) => <T key={t}><b>{fmt(n)} student{n === 1 ? '' : 's'}:</b> {t}.</T>)}{checks.nodate > 0 && <T><b>{fmt(checks.nodate)} unpaid ledger entr{checks.nodate === 1 ? 'y' : 'ies'}</b> with no due date, so not counted.</T>}</Stack>
      {checks.nostructure.length > 0 && <Box sx={{ mt: 3 }}><T bold sx={{ mb: 1 }}>No fee structure found</T><Table size="small"><TableHead><TableRow><TableCell>Year, program and semester</TableCell><TableCell align="right">Students</TableCell></TableRow></TableHead><TableBody>{checks.nostructure.map(r => <TableRow key={r.label}><TableCell>{r.label}</TableCell><TableCell align="right">{fmt(r.count)}</TableCell></TableRow>)}</TableBody></Table></Box>}
      {checks.unclear.length > 0 && <Box sx={{ mt: 3 }}><T bold sx={{ mb: 1 }}>Student details missing{checks.unclearcount > checks.unclear.length ? ` (first ${fmt(checks.unclear.length)})` : ''}</T><Table size="small"><TableHead><TableRow><TableCell>Student</TableCell><TableCell>Missing</TableCell><TableCell>Fees not counted</TableCell></TableRow></TableHead><TableBody>{checks.unclear.map(r => <TableRow key={r.regno}><TableCell>{r.student} ({r.regno})</TableCell><TableCell>{r.missing}</TableCell><TableCell>{r.items}</TableCell></TableRow>)}</TableBody></Table></Box>}
    </Popup></>;
}
const Seg = ({ label, value, onChange, options }) => <Box><T muted size={12} sx={{ mb: 0.5 }}>{label}</T><ToggleButtonGroup size="small" exclusive value={value} onChange={(_, v) => v && onChange(v)} aria-label={label}>{options.map(([v, l]) => <ToggleButton key={v} value={v} sx={{ textTransform: 'none', px: 1.75, fontWeight: 600 }}>{l}</ToggleButton>)}</ToggleButtonGroup></Box>;

export default function PendingFeesReport({ year }) {
  const [query, setQuery] = useState(() => ({ filters: year ? { academicyear: [year] } : {}, source: 'All', when: 'All', previous: false }));
  const [choices, setChoices] = useState(null), [institution, setInstitution] = useState({}), [data, setData] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState(''), [view, setView] = useState('cards'), [open, setOpen] = useState(null), [html, setHtml] = useState(null), seq = useRef(0);
  useEffect(() => {
    let live = true;
    get('/reports/pending/options').then(r => { if (live) setChoices(r.data); }).catch(e => { if (live) setError(msg(e, 'Unable to load the filters')); });
    get('/reports/summary').then(r => { if (live) setInstitution(r.data.institution || {}); }).catch(() => {}); // only the print heading
    return () => { live = false; };
  }, []);
  useEffect(() => {
    const n = ++seq.current; setBusy(true); setError('');
    post('/reports/pending', { filters: query.filters, source: query.source, when: query.when, previous: query.previous }).then(r => { if (n === seq.current) setData(r.data); }).catch(e => { if (n === seq.current) { setData(null); setError(msg(e, 'Unable to load the pending fees')); } }).finally(() => { if (n === seq.current) setBusy(false); });
  }, [query]);
  useEffect(() => () => { seq.current = -1; }, []);
  const run = useCallback(d => setQuery(q => ({ ...q, filters: d.filters })), []), set = (k, v) => setQuery(q => ({ ...q, [k]: v }));
  const pick = useCallback((f, r) => setQuery(q => ({ ...q, filters: { ...q.filters, [f]: [r.key] } })), []);
  const t = data?.totals, mine = useMemo(() => (open && data ? data.items.filter(i => i.regno === open.regno) : []), [open, data]);
  const output = (kind, how, d = data, who = '') => {
    const title = who ? `Pending fees - ${who}` : 'Pending fees report';
    if (how === 'excel') { saveExcel(`${title}-${data.today}`, sectionsFor(kind, d)); return; }
    const text = Object.entries(query.filters).filter(([, v]) => v.length).map(([f, v]) => `${f === 'programcode' ? 'Program' : labelOf(f)}: ${v.slice(0, 6).map(x => (f === 'programcode' && choices?.programs?.[x]) || x).join(', ')}${v.length > 6 ? ` and ${v.length - 6} more` : ''}`);
    const sum = f => add(d.students, f), totals = who || !t ? { students: 1, inledger: sum('inledger'), notinledger: sum('notinledger'), pending: sum('pending') } : t;
    setHtml({ institution, title, by: global1.name, subtitle: [`As on ${niceDate(data.today)}`, query.source !== 'All' && query.source, query.when !== 'All' && 'Past due only', ...(who ? [] : text)].filter(Boolean).join(' · '), totals: [['Total pending', inr(totals.pending)], ['In ledger, past due', inr(totals.inledger)], ['Not in ledger', inr(totals.notinledger)], ...(who ? [] : [['Students', fmt(totals.students)]])], sections: sectionsFor(kind, d, true) });
  };
  const single = open && data && { students: [open], items: mine, groups: { feeitem: [] } };

  return <Stack gap={2.5}>
    <FilterBar report={REPORT} value={query} choices={choices} busy={busy} onRun={run} />
    <Card elevation={0} sx={{ ...panel, py: 2 }}><Stack direction="row" gap={3} flexWrap="wrap" alignItems="flex-end">
      <Seg label="Fees to show" value={query.source} onChange={v => set('source', v)} options={[['All', 'All pending'], [IN, IN], [OUT, OUT]]} />
      <Seg label="Fees not in ledger" value={query.when} onChange={v => set('when', v)} options={[['All', 'Due and upcoming'], ['Past due', 'Past due only']]} />
      <FormControlLabel sx={{ mr: 'auto' }} control={<Switch checked={query.previous} onChange={e => set('previous', e.target.checked)} />} label="Also check the previous semester of this year" />
      <Export disabled={!data || busy || !data.students.length} onExport={output} />
    </Stack></Card>
    <Applied report={REPORT} value={query} programs={choices?.programs} onChange={run} />
    {busy && <LinearProgress sx={{ borderRadius: 2 }} />}
    {error && <Alert severity="error" sx={{ borderRadius: '14px' }}>{error}</Alert>}
    {data && <Checks checks={data.checks} />}
    {data && !data.students.length && !busy && <Empty title="No pending fees" text={t.checked ? `${fmt(t.checked)} students were checked and nothing is pending for these filters.` : 'No students match these filters. Remove a filter, or choose another academic year.'} />}
    {data && data.students.length > 0 && <Box sx={{ display: 'grid', gap: 2.5, opacity: busy ? 0.55 : 1, transition: 'opacity .15s', '& > *': { minWidth: 0 } }}>
      <Kpis items={[moneyKpi('Total pending', t.pending, '#be123c', AccountBalanceWallet), moneyKpi('In ledger, past due', t.inledger, SERIES.inledger[1], ReceiptLong), moneyKpi('Not in ledger', t.notinledger, SERIES.notinledger[1], PlaylistRemove), moneyKpi('Past due in all', t.overdue, '#7c3aed', EventBusy), { label: 'Students', value: fmt(t.students), note: `of ${fmt(t.checked)} checked`, color: '#0369a1', icon: Groups }, { label: 'Pending items', value: fmt(t.count), color: '#0f766e', icon: TableView }]} />
      {data.truncated && <Alert severity="warning" sx={{ borderRadius: '14px' }}>The totals and charts cover everything. The lists and exports hold the first {fmt(data.limits.students)} students and {fmt(data.limits.items)} items. Add a filter to see the rest.</Alert>}
      <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: { xs: '1fr', lg: '1.6fr 1fr' }, alignItems: 'start', '& > *': { minWidth: 0 } }}>
        <GroupPanel groups={data.groups} metrics={METRICS} onPick={pick} noPick={NO_PICK} title="Where the pending fees are" />
        <Card elevation={0} sx={panel}><T bold size={17} sx={{ mb: 2 }}>How late</T><Bars rows={data.ageing} metrics={METRICS} /><T muted size={12.5} sx={{ mt: 1.5 }}>Counted from the due date to {niceDate(data.today)}.</T></Card>
      </Box>
      <Card elevation={0} sx={panel}>
        <Stack direction="row" alignItems="center" gap={1} flexWrap="wrap" sx={{ mb: 2 }}><T bold size={17} sx={{ mr: 'auto' }}>{view === 'items' ? `${fmt(data.items.length)} fee items` : `${fmt(data.students.length)} students`}</T>
          <ToggleButtonGroup size="small" exclusive value={view} onChange={(_, v) => v && setView(v)} aria-label="View">{[['cards', 'Student cards'], ['students', 'Student wise total'], ['items', 'Student and item wise']].map(([v, l]) => <ToggleButton key={v} value={v} sx={{ textTransform: 'none', px: 1.5 }}>{l}</ToggleButton>)}</ToggleButtonGroup></Stack>
        {view === 'cards' ? <People students={data.students} onOpen={setOpen} /> : view === 'students' ? <List rows={data.students} columns={studentGrid} onRowClick={p => setOpen(p.row)} /> : <List rows={data.items} columns={itemGrid} />}
      </Card>
    </Box>}
    <Popup open={!!open} onClose={() => setOpen(null)} width="lg" color="#ea580c" icon={Groups} title={open?.student || ''} subtitle={open && [open.regno, open.program, open.studentsemester && `Semester ${open.studentsemester}`, open.phone, open.email].filter(Boolean).join(' · ')}
      actions={<><Button startIcon={<FileDownload />} onClick={() => output('item', 'excel', single, open.regno)}>Excel</Button><Button onClick={() => output('item', 'print', single, open.regno)}>Print preview</Button><Button variant="contained" onClick={() => setOpen(null)} sx={{ ml: 'auto !important' }}>Close</Button></>}>
      {open && <Stack gap={2}>
        <Stack direction="row" gap={1} flexWrap="wrap">{[['Total pending', open.pending, '#be123c'], ['In ledger', open.inledger, '#1d4ed8'], ['Not in ledger', open.notinledger, '#c2410c']].map(([l, n, c]) => <Chip key={l} label={`${l} ${inr(n)}`} sx={{ fontWeight: 700, color: c, bgcolor: `${c}14` }} />)}</Stack>
        <Box sx={{ overflowX: 'auto' }}><Table size="small"><TableHead><TableRow>{['Fee', 'Year / semester', 'Found in', 'Due date'].map(h => <TableCell key={h}>{h}</TableCell>)}{['Amount', 'Paid', 'Concession', 'Pending'].map(h => <TableCell key={h} align="right">{h}</TableCell>)}</TableRow></TableHead>
          <TableBody>{mine.map(i => <TableRow key={i._id}><TableCell><T bold size={14}>{i.feeitem}</T><T muted size={12.5}>{i.feegroup}</T></TableCell><TableCell>{i.academicyear}<T muted size={12.5}>Semester {i.semester}</T></TableCell>
            <TableCell><Chip size="small" label={i.source} sx={{ fontWeight: 700, color: i.source === IN ? '#1d4ed8' : '#c2410c', bgcolor: i.source === IN ? '#eff6ff' : '#fff7ed' }} /></TableCell><TableCell>{i.duedate ? niceDate(i.duedate) : 'Not set'}<T size={12.5} sx={{ color: i.days > 0 ? '#be123c' : 'text.secondary' }}>{i.days > 0 ? `${fmt(i.days)} days late` : i.duedate ? 'Not yet due' : ''}</T></TableCell>
            {['amount', 'paid', 'concession'].map(f => <TableCell key={f} align="right">{inr(i[f])}</TableCell>)}<TableCell align="right"><b>{inr(i.pending)}</b></TableCell></TableRow>)}</TableBody></Table></Box>
        {open.notinledger > 0 && <T muted size={13}>Fees marked “Not in ledger” come from the fee structure. To collect them, first add them to the student’s ledger.</T>}
      </Stack>}
    </Popup>
    <PrintPreview html={html} onClose={() => setHtml(null)} />
  </Stack>;
}
