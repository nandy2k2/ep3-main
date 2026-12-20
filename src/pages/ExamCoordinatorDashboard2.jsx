import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert, Avatar, Box, Breadcrumbs, Button, Card, CardActionArea, Chip, Dialog, DialogContent, IconButton,
  InputAdornment, LinearProgress, Link, Skeleton, Stack, Tab, Tabs, TextField, Tooltip, Typography
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import {
  ArrowForward, Assignment, Calculate, CalendarMonth, Close, Download, Event, EventBusy, Groups, Layers,
  QrCode2, ReceiptLong, Refresh, School, Search, Gavel, ListAlt, Inbox
} from '@mui/icons-material';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import * as XLSX from 'xlsx';
import MenuPageShell from './MenuPageShell';
import ep1 from '../api/ep1';
import global1 from './global1';
import { ContextNew, CoordinatorGrid, MarksPopup } from './ExamCoordinatorDashboard';

const root = '/api/v2/exam-coordinator-dashboard';
const home = '/exam-coordinator-dashboard-2';
const api = async (path, signal) => (await ep1({ url: root + path, method: 'get', signal, headers: { Authorization: 'Bearer ' + global1.token } })).data;
const errorText = (e, fallback) => e?.response?.data?.message || fallback;

const accents = ['#4f46e5', '#0d9488', '#db2777', '#d97706', '#2563eb', '#7c3aed', '#059669', '#dc2626'];
const typeColors = { Regular: '#2563eb', Supplementary: '#db2777' };
const typeColor = (type, i = 0) => typeColors[type] || accents[(i + 3) % accents.length];
const initials = text => String(text || '').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?';
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

// Exam-level tiles. kind = details endpoint kind; add = entry kind used by the popup's Add button.
const metrics = s => [
  { kind: 'roll', title: 'Examroll entries', count: s.rollentries, caption: `${s.payments.Paid + s.payments.Waived} paid/waived · ${s.payments.Unpaid + s.payments['Partially Paid']} due`, icon: ListAlt },
  { kind: 'students', add: 'roll', title: 'Students', count: s.students, caption: 'Distinct students on examroll', icon: Groups },
  { kind: 'forms', title: 'Exam forms', count: s.forms, caption: `${s.submitted} submitted · ${s.drafts} drafts`, icon: Assignment },
  { kind: 'barcode', title: 'Barcodes', count: s.barcodes ?? 0, caption: `${Math.max(0, s.rollentries - (s.barcodes ?? 0))} entries still without barcode`, icon: QrCode2 },
  { kind: 'courses', title: 'Courses', count: s.distinctcourses, caption: `${s.courses} course entries`, icon: School },
  { kind: 'timetable', title: 'Timetable', count: s.timetable, caption: `${s.unscheduled} entries unscheduled`, icon: Event },
  { kind: 'fees', title: 'Exam fees', count: s.fees, caption: `${s.missingfees} courses without active fee`, icon: ReceiptLong },
  { kind: 'fines', title: 'Exam fines', count: s.fines, caption: `${s.currentfines} applicable today`, icon: Gavel },
  { kind: 'marks', title: 'Marks entry', count: s.marks, caption: `${s.markstudents} students · ${s.pass ?? 0} pass · ${s.fail ?? 0} fail`, icon: Calculate },
  { kind: 'components', title: 'Interim components', count: s.components, caption: 'Component marks workspace', icon: Layers }
];

// Status tabs per detail kind: [label, predicate].
const yes = v => /^yes$/i.test(String(v || ''));
const tabsFor = kind => ({
  roll: [['All'], ...['Paid', 'Waived', 'Partially Paid', 'Unpaid', 'Unlinked'].map(t => [t, r => (r.paymentstatus || 'Unlinked').toLowerCase() === t.toLowerCase()])],
  students: [['All'], ['Fees pending', r => r.unpaid > 0], ['Without barcode', r => r.barcodes < r.courses]],
  forms: [['All'], ['Submitted', r => r.status === 'Submitted'], ['Draft', r => r.status === 'Draft'], ['Form setup']],
  barcode: [['All'], ['Generated', r => Boolean(r.shortbarcode)], ['Pending', r => !r.shortbarcode]],
  timetable: [['All'], ['Scheduled', r => r.examdate && r.examslot], ['Unscheduled', r => !r.examdate || !r.examslot]],
  fees: [['All'], ['Payments']],
  marks: [['All']]
}[kind] || [['All']]);

const exportExcel = (rows, name) => {
  const book = XLSX.utils.book_new();
  const flat = rows.map(r => Object.fromEntries(Object.entries(r).filter(([k]) => k !== '__v').map(([k, v]) => [k, v && typeof v === 'object' ? JSON.stringify(v) : v ?? ''])));
  XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(flat), 'Details');
  XLSX.writeFile(book, name + '.xlsx');
};

/* ---------- shared visual pieces ---------- */

const cardSx = accent => ({
  height: '100%', borderRadius: '16px', border: '1px solid', borderColor: 'divider', boxShadow: '0 1px 2px rgba(16,24,40,.06)',
  position: 'relative', overflow: 'hidden', transition: 'transform .18s ease, box-shadow .18s ease, border-color .18s ease',
  '&:before': { content: '""', position: 'absolute', inset: '0 0 auto 0', height: 4, background: `linear-gradient(90deg, ${accent}, ${alpha(accent, 0.35)})` },
  '&:hover': { transform: 'translateY(-3px)', boxShadow: `0 12px 28px ${alpha(accent, 0.18)}`, borderColor: alpha(accent, 0.45) }
});

const Grid = ({ children, min = 280 }) => (
  <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: `repeat(auto-fill, minmax(${min}px, 1fr))` }, gap: 2.5 }}>{children}</Box>
);

const IconBadge = ({ icon: Icon, color, size = 44 }) => (
  <Avatar variant="rounded" sx={{ width: size, height: size, borderRadius: '12px', bgcolor: alpha(color, 0.12), color }}><Icon /></Avatar>
);

const Open = ({ color, children = 'Open' }) => (
  <Stack direction="row" alignItems="center" gap={0.5} sx={{ color, fontWeight: 600, fontSize: 14, mt: 'auto', pt: 2 }}>
    {children}<ArrowForward sx={{ fontSize: 18 }} />
  </Stack>
);

// Horizontal stacked bar showing exams by type.
const TypeBar = ({ bytype }) => {
  const entries = Object.entries(bytype || {}).filter(([, n]) => n > 0);
  const total = entries.reduce((s, [, n]) => s + n, 0);
  if (!total) return <Box sx={{ height: 8, borderRadius: 4, bgcolor: 'action.hover' }} />;
  return (
    <Stack spacing={1}>
      <Box sx={{ display: 'flex', height: 8, borderRadius: 4, overflow: 'hidden', gap: '2px' }}>
        {entries.map(([type, n], i) => <Tooltip key={type} title={`${type}: ${n}`}><Box sx={{ flex: n, bgcolor: typeColor(type, i) }} /></Tooltip>)}
      </Box>
      <Stack direction="row" gap={1.5} flexWrap="wrap">
        {entries.map(([type, n], i) => (
          <Stack key={type} direction="row" alignItems="center" gap={0.75}>
            <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: typeColor(type, i) }} />
            <Typography variant="caption" color="text.secondary">{type} <b>{n}</b></Typography>
          </Stack>
        ))}
      </Stack>
    </Stack>
  );
};

const Empty = ({ icon: Icon = Inbox, title, text }) => (
  <Stack alignItems="center" spacing={1} sx={{ py: 8, px: 2, textAlign: 'center', border: '1px dashed', borderColor: 'divider', borderRadius: '16px' }}>
    <Avatar sx={{ width: 56, height: 56, bgcolor: 'action.hover', color: 'text.secondary' }}><Icon /></Avatar>
    <Typography fontWeight={600}>{title}</Typography>
    {text && <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 420 }}>{text}</Typography>}
  </Stack>
);

const Loading = () => (
  <Grid>{[0, 1, 2].map(i => <Skeleton key={i} variant="rounded" height={200} sx={{ borderRadius: '16px' }} />)}</Grid>
);

const SectionTitle = ({ title, subtitle }) => (
  <Box>
    <Typography sx={{ fontSize: '20px !important', fontWeight: 700 }}>{title}</Typography>
    {subtitle && <Typography variant="body2" color="text.secondary">{subtitle}</Typography>}
  </Box>
);

/* ---------- level cards ---------- */

const ProgramCard = memo(function ProgramCard({ program, index, onOpen }) {
  const accent = accents[index % accents.length];
  return (
    <Card sx={cardSx(accent)}>
      <CardActionArea onClick={() => onOpen(program.programcode)} sx={{ height: '100%', p: 2.5, display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}>
        <Stack direction="row" gap={1.5} alignItems="center">
          <Avatar variant="rounded" sx={{ width: 48, height: 48, borderRadius: '14px', bgcolor: alpha(accent, 0.12), color: accent, fontWeight: 700 }}>{initials(program.program)}</Avatar>
          <Box sx={{ minWidth: 0 }}>
            <Typography fontWeight={700} sx={{ fontSize: '17px !important', lineHeight: 1.3, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{program.program}</Typography>
            <Typography variant="caption" color="text.secondary">{program.programcode}</Typography>
          </Box>
        </Stack>
        <Stack direction="row" alignItems="baseline" gap={1} sx={{ mt: 2.5 }}>
          <Typography sx={{ fontSize: '40px !important', fontWeight: 800, lineHeight: 1, color: accent }}>{program.exams}</Typography>
          <Typography color="text.secondary">{program.exams === 1 ? 'exam configured' : 'exams configured'}</Typography>
        </Stack>
        <Box sx={{ mt: 2 }}><TypeBar bytype={program.bytype} /></Box>
        <Stack direction="row" gap={1} flexWrap="wrap" sx={{ mt: 2 }}>
          <Chip size="small" icon={<CalendarMonth />} label={plural(program.years.length, 'academic year')} />
          {program.regulations.map(r => <Chip key={r} size="small" variant="outlined" label={r} />)}
        </Stack>
        <Open color={accent}>View academic years</Open>
      </CardActionArea>
    </Card>
  );
});

const YearCard = memo(function YearCard({ year, index, onOpen }) {
  const accent = accents[(index + 1) % accents.length];
  const types = Object.entries(year.bytype);
  return (
    <Card sx={cardSx(accent)}>
      <CardActionArea onClick={() => onOpen(year.assignmentid)} sx={{ height: '100%', p: 2.5, display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" gap={1}>
          <Box>
            <Typography variant="overline" color="text.secondary" sx={{ lineHeight: 1.4 }}>Academic year</Typography>
            <Typography sx={{ fontSize: '26px !important', fontWeight: 800, lineHeight: 1.15 }}>{year.academicyear}</Typography>
          </Box>
          <IconBadge icon={CalendarMonth} color={accent} />
        </Stack>
        <Chip size="small" label={`Regulation ${year.regulation}`} sx={{ alignSelf: 'flex-start', mt: 1, bgcolor: alpha(accent, 0.1), color: accent, fontWeight: 600 }} />
        <Stack direction="row" alignItems="baseline" gap={1} sx={{ mt: 2 }}>
          <Typography sx={{ fontSize: '34px !important', fontWeight: 800, lineHeight: 1 }}>{year.exams}</Typography>
          <Typography color="text.secondary">{year.exams === 1 ? 'exam' : 'exams'}</Typography>
        </Stack>
        <Stack spacing={1.25} sx={{ mt: 2 }}>
          {!types.length && <Typography variant="body2" color="text.secondary">No exams configured yet</Typography>}
          {types.map(([type, n], i) => (
            <Box key={type}>
              <Stack direction="row" justifyContent="space-between"><Typography variant="body2">{type}</Typography><Typography variant="body2" fontWeight={700}>{n}</Typography></Stack>
              <LinearProgress variant="determinate" value={year.exams ? (100 * n) / year.exams : 0}
                sx={{ height: 6, borderRadius: 3, bgcolor: alpha(typeColor(type, i), 0.12), '& .MuiLinearProgress-bar': { borderRadius: 3, bgcolor: typeColor(type, i) } }} />
            </Box>
          ))}
        </Stack>
        <Open color={accent}>View exams</Open>
      </CardActionArea>
    </Card>
  );
});

const ExamCard = memo(function ExamCard({ exam, index, onOpen }) {
  const s = exam.summary, type = exam.type || 'Regular', accent = typeColor(type, index);
  const stats = [['Students', s.students], ['Examroll', s.rollentries], ['Forms', s.forms], ['Barcodes', s.barcodes ?? 0]];
  return (
    <Card sx={cardSx(accent)}>
      <CardActionArea onClick={() => onOpen(exam.examcode)} sx={{ height: '100%', p: 2.5, display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}>
        <Stack direction="row" gap={1.5} alignItems="flex-start">
          <IconBadge icon={Event} color={accent} />
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography fontWeight={700} sx={{ fontSize: '17px !important', lineHeight: 1.3 }}>{exam.exam}</Typography>
            <Typography variant="caption" color="text.secondary">{exam.examcode}</Typography>
          </Box>
          <Chip size="small" label={type} sx={{ bgcolor: alpha(accent, 0.12), color: accent, fontWeight: 600 }} />
        </Stack>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 1, mt: 2.5 }}>
          {stats.map(([label, n]) => (
            <Box key={label} sx={{ p: 1, borderRadius: '10px', bgcolor: 'action.hover', textAlign: 'center' }}>
              <Typography sx={{ fontSize: '20px !important', fontWeight: 800, lineHeight: 1.2 }}>{n}</Typography>
              <Typography variant="caption" color="text.secondary">{label}</Typography>
            </Box>
          ))}
        </Box>
        <Open color={accent}>Open exam</Open>
      </CardActionArea>
    </Card>
  );
});

const MetricTile = memo(function MetricTile({ metric, index, onOpen }) {
  const accent = accents[index % accents.length], Icon = metric.icon;
  return (
    <Card sx={cardSx(accent)}>
      <CardActionArea onClick={() => onOpen({ ...metric, accent })} sx={{ height: '100%', p: 2.25, display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Typography fontWeight={600} color="text.secondary">{metric.title}</Typography>
          <IconBadge icon={Icon} color={accent} size={40} />
        </Stack>
        <Typography sx={{ fontSize: '36px !important', fontWeight: 800, lineHeight: 1.1, mt: 1 }}>{metric.count}</Typography>
        <Typography variant="body2" color="text.secondary">{metric.caption}</Typography>
        <Open color={accent}>View and add</Open>
      </CardActionArea>
    </Card>
  );
});

// Payment status of examroll rows as one segmented bar.
const PaymentStrip = ({ payments }) => {
  const parts = [['Paid', '#059669'], ['Waived', '#0d9488'], ['Partially Paid', '#d97706'], ['Unpaid', '#dc2626'], ['Unlinked', '#94a3b8']].map(([k, c]) => [k, payments[k] || 0, c]);
  const total = parts.reduce((s, [, n]) => s + n, 0);
  return (
    <Card sx={{ borderRadius: '16px', border: '1px solid', borderColor: 'divider', boxShadow: 'none', p: 2.5 }}>
      <Stack direction={{ xs: 'column', md: 'row' }} gap={2} alignItems={{ md: 'center' }}>
        <Box sx={{ minWidth: 180 }}><Typography fontWeight={700}>Examroll payments</Typography><Typography variant="body2" color="text.secondary">{plural(total, 'entry')}</Typography></Box>
        <Box sx={{ flex: 1 }}>
          <Box sx={{ display: 'flex', height: 10, borderRadius: 5, overflow: 'hidden', bgcolor: 'action.hover', gap: '2px' }}>
            {parts.filter(([, n]) => n).map(([k, n, c]) => <Tooltip key={k} title={`${k}: ${n}`}><Box sx={{ flex: n, bgcolor: c }} /></Tooltip>)}
          </Box>
          <Stack direction="row" gap={2} flexWrap="wrap" sx={{ mt: 1 }}>
            {parts.map(([k, n, c]) => <Stack key={k} direction="row" alignItems="center" gap={0.75}><Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: c }} /><Typography variant="caption" color="text.secondary">{k} <b>{n}</b></Typography></Stack>)}
          </Stack>
        </Box>
      </Stack>
    </Card>
  );
};

/* ---------- detail popup ---------- */

// Search text stays local; only the debounced query reaches the grid.
const SearchBox = memo(function SearchBox({ onSearch }) {
  const [text, setText] = useState('');
  useEffect(() => { const t = setTimeout(() => onSearch(text.trim().toLowerCase()), 200); return () => clearTimeout(t); }, [text, onSearch]);
  return (
    <TextField size="small" placeholder="Search name, enrollment no, course…" value={text} onChange={e => setText(e.target.value)} sx={{ width: { xs: '100%', sm: 320 } }}
      InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment> }} />
  );
});

function DetailsDialog({ context, onClose }) {
  const [data, setData] = useState(null), [error, setError] = useState(''), [tab, setTab] = useState('All'), [query, setQuery] = useState(''), [revision, setRevision] = useState(0);
  const { assignmentid, examcode, metric } = context;
  const scope = useMemo(() => ({ assignmentid, examcode }), [assignmentid, examcode]);
  useEffect(() => {
    const c = new AbortController();
    setError('');
    api(`/details?${new URLSearchParams({ assignmentid, examcode, kind: metric.kind })}`, c.signal)
      .then(r => { if (!c.signal.aborted) setData(r); })
      .catch(e => { if (!c.signal.aborted) setError(errorText(e, 'Unable to load details')); });
    return () => c.abort();
  }, [assignmentid, examcode, metric.kind, revision]);

  const tabs = useMemo(() => tabsFor(metric.kind), [metric.kind]);
  const rows = useMemo(() => {
    const source = tab === 'Form setup' ? data?.definitions || [] : tab === 'Payments' ? data?.payments || [] : data?.rows || [];
    const test = tabs.find(([name]) => name === tab)?.[1];
    return source.filter(r => (!test || test(r)) && (!query || Object.values(r).some(v => v != null && typeof v !== 'object' && String(v).toLowerCase().includes(query))));
  }, [data, tab, query, tabs]);
  const count = useCallback(test => (test ? (data?.rows || []).filter(test).length : null), [data]);
  const accent = metric.accent || accents[0];
  const Icon = metric.icon;
  const refresh = () => { setRevision(v => v + 1); if (metric.kind === 'forms') setTab('Form setup'); };

  return (
    <Dialog open fullWidth maxWidth="xl" onClose={onClose} PaperProps={{ sx: { borderRadius: '20px', height: '92vh' } }}>
      <Box sx={{ px: 3, pt: 3, pb: 2, background: `linear-gradient(135deg, ${alpha(accent, 0.12)}, transparent 70%)` }}>
        <Stack direction="row" gap={2} alignItems="center">
          <IconBadge icon={Icon} color={accent} size={52} />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={{ fontSize: '22px !important', fontWeight: 800 }}>{metric.title}</Typography>
            <Typography variant="body2" color="text.secondary">
              {data ? `${data.exam?.exam || examcode} · ${data.assignment.program} (${data.assignment.programcode}) · ${data.assignment.academicyear} · ${data.assignment.regulation}` : examcode}
            </Typography>
          </Box>
          {data && <ContextNew kind={metric.add || metric.kind} scope={scope} assignment={data.assignment} exam={data.exam} onRefresh={refresh} />}
          <IconButton aria-label="Close details" onClick={onClose}><Close /></IconButton>
        </Stack>
      </Box>
      <DialogContent sx={{ pt: 1 }}>
        {error && <Alert severity="error" action={<Button onClick={() => setRevision(v => v + 1)}>Retry</Button>}>{error}</Alert>}
        {!data && !error && <LinearProgress sx={{ mt: 2 }} />}
        {data && (
          <Stack spacing={2}>
            {tabs.length > 1 && (
              <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" sx={{ borderBottom: 1, borderColor: 'divider' }}>
                {tabs.map(([name, test]) => <Tab key={name} value={name} label={count(test) == null ? name : `${name} (${count(test)})`} sx={{ textTransform: 'none', fontWeight: 600 }} />)}
              </Tabs>
            )}
            <Stack direction={{ xs: 'column', sm: 'row' }} gap={1.5} alignItems={{ sm: 'center' }}>
              <SearchBox onSearch={setQuery} />
              <Chip label={plural(rows.length, 'entry')} />
              {metric.kind !== 'students' && <Chip label={plural(new Set(rows.map(r => r.regno).filter(Boolean)).size, 'student')} />}
              <Box sx={{ flex: 1 }} />
              <Button startIcon={<Download />} disabled={!rows.length} onClick={() => exportExcel(rows, `exam_${examcode}_${metric.kind}`)}>Export</Button>
            </Stack>
            {metric.kind === 'fines' && <Alert severity="info">Fine rules apply to this exam and program across regulations.</Alert>}
            {rows.length ? <CoordinatorGrid rows={rows} /> : <Empty title="Nothing here yet" text={`Use the New button above to add ${metric.title.toLowerCase()} for this exam.`} />}
          </Stack>
        )}
      </DialogContent>
    </Dialog>
  );
}

/* ---------- page ---------- */

export default function ExamCoordinatorDashboard2() {
  const theme = useTheme();
  const { programcode, assignmentid, examcode } = useParams();
  const navigate = useNavigate(), { search } = useLocation();
  const embedded = new URLSearchParams(search).get('embedded') === '1';
  const go = useCallback(path => navigate(path + (embedded ? '?embedded=1' : '')), [navigate, embedded]);

  const [programs, setPrograms] = useState(null), [exams, setExams] = useState(null);
  const [error, setError] = useState(''), [busy, setBusy] = useState(false), [revision, setRevision] = useState(0), [detail, setDetail] = useState(null);
  const examRequest = useRef(null);

  useEffect(() => {
    const c = new AbortController();
    setBusy(true); setError('');
    api('/v2/programs', c.signal)
      .then(r => { if (!c.signal.aborted) setPrograms(r.programs); })
      .catch(e => { if (!c.signal.aborted) setError(errorText(e, 'Unable to load your programs')); })
      .finally(() => { if (!c.signal.aborted) setBusy(false); });
    return () => c.abort();
  }, [revision]);

  const loadExams = useCallback(async () => {
    if (!assignmentid) return;
    examRequest.current?.abort();
    const c = new AbortController(); examRequest.current = c;
    setBusy(true); setError('');
    try { const r = await api('/program?' + new URLSearchParams({ assignmentid }), c.signal); if (!c.signal.aborted) setExams({ assignmentid, ...r }); }
    catch (e) { if (!c.signal.aborted) setError(errorText(e, 'Unable to load exams')); }
    finally { if (!c.signal.aborted) setBusy(false); }
  }, [assignmentid]);
  useEffect(() => { loadExams(); return () => examRequest.current?.abort(); }, [loadExams, revision]);

  const program = programs?.find(p => p.programcode === programcode);
  const year = program?.years.find(y => y.assignmentid === assignmentid);
  const examList = assignmentid && exams?.assignmentid === assignmentid ? exams.exams : null;
  const exam = examList?.find(e => e.examcode === examcode);
  const base = home + '/' + encodeURIComponent(programcode || '');
  const yearPath = base + '/' + (assignmentid || '');

  const totals = useMemo(() => programs && {
    programs: programs.length,
    years: new Set(programs.flatMap(p => p.years.map(y => y.academicyear))).size,
    exams: programs.reduce((s, p) => s + p.exams, 0)
  }, [programs]);

  const closeDetail = useCallback(() => { setDetail(null); loadExams(); }, [loadExams]);
  const openMetric = useCallback(metric => setDetail({ assignmentid, examcode, metric }), [assignmentid, examcode]);
  const openProgram = useCallback(code => go(home + '/' + encodeURIComponent(code)), [go]);
  const openYear = useCallback(id => go(base + '/' + id), [go, base]);
  const openExam = useCallback(code => go(yearPath + '/' + encodeURIComponent(code)), [go, yearPath]);

  const crumbs = [
    ['My programs', home],
    programcode && [program?.program || programcode, base],
    assignmentid && [year ? `${year.academicyear} · ${year.regulation}` : 'Academic year', yearPath],
    examcode && [exam?.exam || examcode, null]
  ].filter(Boolean);

  const primary = theme.palette.primary.main;

  return (
    <MenuPageShell title="Exam coordinator dashboard 2">
      <Stack spacing={3} sx={{ p: { xs: 2, md: 3 }, minWidth: 0 }}>
        {/* Hero */}
        <Box sx={{ borderRadius: '20px', p: { xs: 2.5, md: 3.5 }, color: '#fff', position: 'relative', overflow: 'hidden', background: `linear-gradient(120deg, ${primary}, ${alpha(theme.palette.primary.dark || primary, 0.92)} 55%, #7c3aed)` }}>
          <Box sx={{ position: 'absolute', right: -60, top: -60, width: 220, height: 220, borderRadius: '50%', bgcolor: 'rgba(255,255,255,.08)' }} />
          <Box sx={{ position: 'absolute', right: 80, bottom: -90, width: 180, height: 180, borderRadius: '50%', bgcolor: 'rgba(255,255,255,.06)' }} />
          <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" gap={2} sx={{ position: 'relative' }}>
            <Box>
              <Typography sx={{ opacity: 0.85 }}>Welcome back{global1.name ? `, ${global1.name}` : ''}</Typography>
              <Typography sx={{ fontSize: { xs: '24px !important', md: '30px !important' }, fontWeight: 800, lineHeight: 1.2 }}>Exam coordinator dashboard</Typography>
              <Typography sx={{ opacity: 0.85, mt: 0.5 }}>Programs assigned to you, their exams and everything that goes into running them.</Typography>
            </Box>
            {totals && (
              <Stack direction="row" gap={1.5}>
                {[['Programs', totals.programs], ['Academic years', totals.years], ['Exams', totals.exams]].map(([label, n]) => (
                  <Box key={label} sx={{ px: 2, py: 1.25, borderRadius: '14px', bgcolor: 'rgba(255,255,255,.14)', backdropFilter: 'blur(6px)', minWidth: 88 }}>
                    <Typography sx={{ fontSize: '26px !important', fontWeight: 800, lineHeight: 1.1 }}>{n}</Typography>
                    <Typography variant="caption" sx={{ opacity: 0.9 }}>{label}</Typography>
                  </Box>
                ))}
              </Stack>
            )}
          </Stack>
        </Box>

        {/* Navigation */}
        <Stack direction="row" alignItems="center" gap={1} flexWrap="wrap">
          <Breadcrumbs sx={{ flex: 1 }}>
            {crumbs.map(([label, path], i) => path && i < crumbs.length - 1
              ? <Link key={i} component="button" underline="hover" onClick={() => go(path)} sx={{ fontWeight: 600 }}>{label}</Link>
              : <Typography key={i} fontWeight={700} color="text.primary">{label}</Typography>)}
          </Breadcrumbs>
          <Tooltip title="Refresh"><span><IconButton disabled={busy} onClick={() => setRevision(v => v + 1)}><Refresh /></IconButton></span></Tooltip>
        </Stack>
        {busy && <LinearProgress sx={{ borderRadius: 2 }} />}
        {error && <Alert severity="error" action={<Button onClick={() => setRevision(v => v + 1)}>Retry</Button>}>{error}</Alert>}

        {/* Level 1: programs */}
        {!programcode && (!programs ? !error && <Loading /> : programs.length ? (
          <><SectionTitle title="Your programs" subtitle="Pick a program to see its academic years and exams." />
            <Grid>{programs.map((p, i) => <ProgramCard key={p.programcode} program={p} index={i} onOpen={openProgram} />)}</Grid></>
        ) : <Empty icon={School} title="No programs assigned" text="You are not an active exam coordinator for any program yet. Ask your exam cell to assign you on the Exam coordinator page." />)}

        {/* Level 2: academic years */}
        {programcode && !assignmentid && (!programs ? !error && <Loading /> : program ? (
          <><SectionTitle title={program.program} subtitle={`${plural(program.years.length, 'academic year')} · ${plural(program.exams, 'exam')} configured`} />
            <Grid>{program.years.map((y, i) => <YearCard key={y.assignmentid} year={y} index={i} onOpen={openYear} />)}</Grid></>
        ) : <Empty icon={EventBusy} title="Program not assigned" text="This program is not actively assigned to you." />)}

        {/* Level 3: exams */}
        {assignmentid && !examcode && (!examList ? !error && <Loading /> : examList.length ? (
          <><SectionTitle title="Exams" subtitle={`${exams.assignment.program} · ${exams.assignment.academicyear} · Regulation ${exams.assignment.regulation}`} />
            <Grid min={300}>{examList.map((e, i) => <ExamCard key={e.examcode} exam={e} index={i} onOpen={openExam} />)}</Grid></>
        ) : <Empty icon={Event} title="No exams yet" text="No exams are configured for this program and academic year." />)}

        {/* Level 4: exam metrics */}
        {examcode && (!examList ? !error && <Loading /> : exam ? (
          <>
            <Stack direction="row" alignItems="center" gap={1.5} flexWrap="wrap">
              <SectionTitle title={exam.exam} subtitle={`${exam.examcode} · ${exams.assignment.program} · ${exams.assignment.academicyear}`} />
              <Chip label={exam.type || 'Regular'} sx={{ bgcolor: alpha(typeColor(exam.type || 'Regular'), 0.12), color: typeColor(exam.type || 'Regular'), fontWeight: 700 }} />
            </Stack>
            <PaymentStrip payments={exam.summary.payments} />
            <Grid min={240}>{metrics(exam.summary).map((m, i) => <MetricTile key={m.kind} metric={m} index={i} onOpen={openMetric} />)}</Grid>
          </>
        ) : <Empty icon={EventBusy} title="Exam not found" text="This exam is not linked to the selected program and academic year." />)}

        {detail && (detail.metric.kind === 'marks'
          ? <MarksPopup context={{ assignmentid: detail.assignmentid, examcode: detail.examcode, kind: 'marks' }} onClose={closeDetail} />
          : <DetailsDialog context={detail} onClose={closeDetail} />)}
      </Stack>
    </MenuPageShell>
  );
}
