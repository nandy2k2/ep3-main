import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link as RouterLink, useParams } from 'react-router-dom';
import { Alert, Avatar, Box, Button, Chip, IconButton, LinearProgress, Skeleton, Snackbar, Stack, TextField, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import {
  AccountBalanceOutlined, Add, AutoGraphOutlined, CheckCircleOutline, DeleteOutline, DonutSmallOutlined, Download, Edit, HighlightOff, History,
  InsightsOutlined, SpaceDashboardOutlined, PieChartOutline, Print, ReceiptLongOutlined, Refresh, SearchOff, SettingsSuggestOutlined, TableChartOutlined, TrendingDown, TrendingUp, Undo
} from '@mui/icons-material';
import { DataGrid, GridToolbar } from '@mui/x-data-grid';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip as ChartTooltip, XAxis, YAxis } from 'recharts';
import * as XLSX from 'xlsx';
import MenuPageShell from './MenuPageShell';
import { ActionDialog, api, errorText, Importer, Modal, money, RecordEditor, ReportFilters } from './FinLedgerControls';

const moduleRoutes = { fa: '/fa-statements/', budget: '/budget-control/', cost: '/cost-accounting/' };
// Colour scheme follows CRM 2 Admin Dashboard 2: blue/indigo/purple hero, white cards with a slim accent bar.
export const themes = {
  fa: { hero: 'linear-gradient(120deg, #1d4ed8, #4338ca 55%, #9333ea)', from: '#1d4ed8', to: '#4338ca', main: '#2563eb', soft: alpha('#2563eb', 0.08), icon: AccountBalanceOutlined, tagline: 'Books, statements and audit-ready registers' },
  budget: { hero: 'linear-gradient(120deg, #0f766e, #0e7490 55%, #4338ca)', from: '#0f766e', to: '#0e7490', main: '#059669', soft: alpha('#059669', 0.08), icon: PieChartOutline, tagline: 'Plan, approve and control every rupee' },
  cost: { hero: 'linear-gradient(120deg, #4338ca, #7c3aed 55%, #db2777)', from: '#4338ca', to: '#7c3aed', main: '#7c3aed', soft: alpha('#7c3aed', 0.08), icon: DonutSmallOutlined, tagline: 'See where money is earned and spent' },
  desk: { hero: 'linear-gradient(120deg, #1e3a8a, #4338ca 50%, #7c3aed)', from: '#1e3a8a', to: '#4338ca', main: '#4338ca', soft: alpha('#4338ca', 0.08), icon: AccountBalanceOutlined, tagline: 'All your books, budgets and costs in one place' }
};
const palette = ['#2563eb', '#059669', '#d97706', '#7c3aed', '#0891b2', '#db2777', '#475569', '#1d4ed8'];
const getRowId = row => row._id || row.id;
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const display = (column, value) => (column.money && value !== '' && value !== undefined ? money(value) : value ?? '');
const compact = value => { const n = Number(value || 0), a = Math.abs(n); return a >= 1e7 ? `${(n / 1e7).toFixed(2)} Cr` : a >= 1e5 ? `${(n / 1e5).toFixed(2)} L` : a >= 1e3 ? `${(n / 1e3).toFixed(1)} K` : n.toLocaleString('en-IN'); };
const card = { borderRadius: '16px', border: '1px solid', borderColor: 'divider', boxShadow: '0 1px 2px rgba(16,24,40,.06)', bgcolor: 'background.paper' };
const accentCard = accent => ({ ...card, position: 'relative', overflow: 'hidden', transition: 'transform .2s, box-shadow .2s, border-color .2s', '&:before': { content: '""', position: 'absolute', inset: '0 0 auto 0', height: 4, background: `linear-gradient(90deg, ${accent}, ${alpha(accent, 0.35)})` }, '&:hover': { transform: 'translateY(-3px)', boxShadow: `0 12px 28px ${alpha(accent, 0.18)}`, borderColor: alpha(accent, 0.45) } });

export function printReport(title, subtitle, columns, rows, totals = []) {
  const w = window.open('', '_blank', 'width=1100,height=800');
  if (!w) return false;
  w.document.write(`<!doctype html><html><head><title>${escapeHtml(title)}</title><style>body{font-family:Inter,Arial,sans-serif;margin:28px;color:#0f172a}h1{font-size:22px;margin:0}p{color:#64748b;margin:4px 0 16px}table{border-collapse:collapse;width:100%;font-size:12px}th,td{border-bottom:1px solid #e2e8f0;padding:7px 8px;text-align:left}td.n{text-align:right;font-variant-numeric:tabular-nums}th{background:#f1f5f9;font-weight:700;text-transform:uppercase;font-size:10.5px;letter-spacing:.04em;color:#475569}.t{display:flex;gap:12px;flex-wrap:wrap;margin-bottom:16px}.t span{border:1px solid #e2e8f0;border-radius:10px;padding:8px 12px;font-size:12px}.t b{display:block;color:#64748b;font-weight:600}button{margin-bottom:14px}@media print{button{display:none}}</style></head><body><button onclick="window.print()">Print</button><h1>${escapeHtml(title)}</h1><p>${escapeHtml(subtitle)}</p><div class="t">${totals.map(t => `<span><b>${escapeHtml(t.label)}</b>${escapeHtml(t.currency ? money(t.value) : t.value)}</span>`).join('')}</div><table><thead><tr>${columns.map(c => `<th>${escapeHtml(c.headerName)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${columns.map(c => `<td class="${c.type === 'number' ? 'n' : ''}">${escapeHtml(display(c, r[c.field]))}</td>`).join('')}</tr>`).join('')}</tbody></table></body></html>`);
  w.document.close();
  return true;
}
function exportExcel(title, columns, rows) {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows.map(r => Object.fromEntries(columns.map(c => [c.headerName, r[c.field] ?? ''])))), 'Report');
  XLSX.writeFile(wb, `${title.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.xlsx`);
}

function Hero({ theme, meta, chips }) {
  const Icon = theme.icon;
  return <Box sx={{ position: 'relative', overflow: 'hidden', borderRadius: '20px', p: { xs: 2.5, md: 3.5 }, color: '#fff', background: theme.hero }}>
    <Box sx={{ position: 'absolute', right: -60, top: -60, width: 220, height: 220, borderRadius: '50%', bgcolor: 'rgba(255,255,255,.08)' }} />
    <Box sx={{ position: 'absolute', right: 140, bottom: -100, width: 170, height: 170, borderRadius: '50%', bgcolor: 'rgba(255,255,255,.06)' }} />
    <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ md: 'center' }} gap={2} sx={{ position: 'relative' }}>
      <Box sx={{ minWidth: 0 }}>
        <Typography sx={{ fontSize: 12, fontWeight: 800, letterSpacing: '.14em', textTransform: 'uppercase', opacity: 0.8 }}>{meta?.moduleTitle || 'Finance'}</Typography>
        <Typography component="div" role="heading" aria-level={1} sx={{ fontSize: { xs: 26, md: 34 }, fontWeight: 900, lineHeight: 1.15, mt: 0.5, letterSpacing: '-0.02em', m: 0 }}>{meta?.title || <Skeleton width={320} sx={{ bgcolor: 'rgba(255,255,255,0.25)' }} />}</Typography>
        <Typography sx={{ opacity: 0.85, mt: 0.75 }}>{meta ? (meta.report ? theme.tagline : 'Set up the data every report in this module uses') : ''}</Typography>
        {!!chips?.length && <Stack direction="row" gap={1} flexWrap="wrap" sx={{ mt: 2 }}>{chips.map(c => <Chip key={c} label={c} size="small" sx={{ bgcolor: 'rgba(255,255,255,.14)', color: '#fff', fontWeight: 700, backdropFilter: 'blur(6px)', borderRadius: '10px' }} />)}</Stack>}
      </Box>
      <Box sx={{ width: 84, height: 84, borderRadius: '18px', display: { xs: 'none', sm: 'grid' }, placeItems: 'center', bgcolor: 'rgba(255,255,255,.14)', backdropFilter: 'blur(10px)', flexShrink: 0 }}><Icon sx={{ fontSize: 44 }} /></Box>
    </Stack>
  </Box>;
}

const PageNavigator = memo(function PageNavigator({ module, view, pages, theme }) {
  if (!pages?.length) return null;
  const pill = page => {
    const active = page.view === view;
    return <Chip key={page.view} component={RouterLink} to={moduleRoutes[module] + page.view} clickable label={page.title} icon={page.dashboard ? <SpaceDashboardOutlined /> : page.setup ? <SettingsSuggestOutlined /> : <InsightsOutlined />}
      sx={{ flexShrink: 0, fontWeight: 700, borderRadius: '10px', px: 0.5, height: 34, bgcolor: active ? theme.main : 'background.paper', color: active ? '#fff' : '#334155', border: '1px solid', borderColor: active ? theme.main : 'rgba(15,23,42,0.1)', boxShadow: 'none', '& .MuiChip-icon': { color: active ? '#fff' : theme.main }, '&:hover': { bgcolor: active ? theme.main : theme.soft } }} />;
  };
  return <Box sx={{ ...card, p: 1.5 }}>
    {[['Setup', pages.filter(p => p.setup || p.dashboard)], ['Reports', pages.filter(p => !p.setup && !p.dashboard)]].map(([label, list]) => <Stack key={label} direction="row" alignItems="center" gap={1} sx={{ overflowX: 'auto', py: 0.5, scrollbarWidth: 'thin' }}>
      <Typography sx={{ fontSize: 11, fontWeight: 900, letterSpacing: '.12em', textTransform: 'uppercase', color: 'text.secondary', minWidth: 64, flexShrink: 0 }}>{label}</Typography>
      {list.map(pill)}
    </Stack>)}
  </Box>;
});

const Kpis = memo(function Kpis({ totals, theme }) {
  if (!totals?.length) return null;
  const icons = [AutoGraphOutlined, TrendingUp, TrendingDown, TableChartOutlined, ReceiptLongOutlined];
  return <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0,1fr))', lg: `repeat(${Math.min(totals.length, 4)}, minmax(0,1fr))` }, gap: 2 }}>
    {totals.map((t, i) => {
      const Icon = icons[i % icons.length], accent = palette[i % palette.length], hero = false, negative = typeof t.value === 'number' && t.value < 0;
      return <Box key={t.label} sx={{ ...accentCard(accent), p: 2.5 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" gap={1}>
          <Typography sx={{ fontSize: 13, fontWeight: 700, opacity: hero ? 0.85 : 1, color: hero ? 'inherit' : 'text.secondary' }}>{t.label}</Typography>
          <Avatar variant="rounded" sx={{ width: 42, height: 42, borderRadius: '12px', bgcolor: alpha(accent, 0.12), color: accent }}><Icon /></Avatar>
        </Stack>
        <Typography sx={{ fontSize: { xs: 24, md: 28 }, fontWeight: 900, mt: 1, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums', overflowWrap: 'anywhere', color: hero ? '#fff' : negative ? '#dc2626' : '#0f172a' }}>{t.currency ? `₹ ${money(t.value)}` : typeof t.value === 'number' ? t.value.toLocaleString('en-IN') : t.value}</Typography>
        {t.currency && <Typography sx={{ fontSize: 12, opacity: hero ? 0.75 : 1, color: hero ? 'inherit' : 'text.secondary' }}>{compact(t.value)}</Typography>}
      </Box>;
    })}
  </Box>;
});

const ChartTip = ({ active, payload, label }) => (active && payload?.length ? <Box sx={{ bgcolor: '#0f172a', color: '#fff', px: 1.5, py: 1, borderRadius: 2, boxShadow: 4 }}><Typography sx={{ fontSize: 12, opacity: 0.7 }}>{label || payload[0].name}</Typography><Typography sx={{ fontWeight: 800 }}>{money(payload[0].value)}</Typography></Box> : null);
const ReportChart = memo(function ReportChart({ chart, rows, columns = [], theme }) {
  const data = useMemo(() => {
    if (!chart) return [];
    const map = new Map();
    for (const r of rows) {
      if (chart.filter && Object.entries(chart.filter).some(([k, v]) => r[k] !== v)) continue;
      const name = String(r[chart.field] || 'Not specified'), value = chart.value === 'count' ? 1 : Number(r[chart.value] || 0);
      map.set(name, Math.round(((map.get(name) || 0) + value) * 100) / 100);
    }
    return [...map.entries()].map(([name, value]) => ({ name, value })).slice(0, 24);
  }, [chart, rows]);
  if (data.length < 2) return null;
  const timeline = /^(month|period)$/.test(chart.field), positive = data.filter(d => d.value > 0), gradient = `g-${chart.field}`;
  const header = field => columns.find(c => c.field === field)?.headerName || field;
  const label = `${chart.value === 'count' ? 'Count' : header(chart.value)} by ${header(chart.field).toLowerCase()}`;
  return <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0,1fr)', lg: positive.length > 1 && positive.length <= 8 && !timeline ? 'minmax(0,2fr) minmax(0,1fr)' : 'minmax(0,1fr)' }, gap: 2 }}>
    <Box sx={{ ...card, p: 2.5, minWidth: 0 }}>
      <Typography sx={{ fontWeight: 800 }}>{label}</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>Top {data.length} groups in this report</Typography>
      <Box sx={{ height: 300 }}><ResponsiveContainer>
        {timeline ? <AreaChart data={data} margin={{ left: 8, right: 16, top: 10 }}><defs><linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={theme.main} stopOpacity={0.45} /><stop offset="100%" stopColor={theme.main} stopOpacity={0} /></linearGradient></defs><CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#e2e8f0" /><XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#64748b' }} /><YAxis tickFormatter={compact} tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#64748b' }} width={70} /><ChartTooltip content={<ChartTip />} /><Area type="monotone" dataKey="value" stroke={theme.main} strokeWidth={3} fill={`url(#${gradient})`} isAnimationActive={false} /></AreaChart>
          : <BarChart data={data} margin={{ bottom: 40, right: 16, top: 10 }}><defs><linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={theme.to} /><stop offset="100%" stopColor={theme.from} /></linearGradient></defs><CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#e2e8f0" /><XAxis dataKey="name" interval={0} angle={-18} textAnchor="end" height={64} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#64748b' }} /><YAxis tickFormatter={compact} tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#64748b' }} width={70} /><ChartTooltip cursor={{ fill: alpha(theme.main, 0.06) }} content={<ChartTip />} /><Bar dataKey="value" radius={[8, 8, 0, 0]} maxBarSize={46} isAnimationActive={false}>{data.map(d => <Cell key={d.name} fill={d.value < 0 ? '#f43f5e' : `url(#${gradient})`} />)}</Bar></BarChart>}
      </ResponsiveContainer></Box>
    </Box>
    {positive.length > 1 && positive.length <= 8 && !timeline && <Box sx={{ ...card, p: 2.5, minWidth: 0 }}>
      <Typography sx={{ fontWeight: 800 }}>Share</Typography>
      <Typography variant="body2" color="text.secondary">Positive values only</Typography>
      <Box sx={{ height: 210 }}><ResponsiveContainer><PieChart><Pie data={positive} dataKey="value" nameKey="name" innerRadius={58} outerRadius={88} paddingAngle={3} stroke="none" isAnimationActive={false}>{positive.map((d, i) => <Cell key={d.name} fill={palette[i % palette.length]} />)}</Pie><ChartTooltip content={<ChartTip />} /></PieChart></ResponsiveContainer></Box>
      <Stack spacing={0.75}>{positive.map((d, i) => <Stack key={d.name} direction="row" alignItems="center" gap={1}><Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: palette[i % palette.length], flexShrink: 0 }} /><Typography noWrap sx={{ fontSize: 13, flex: 1 }}>{d.name}</Typography><Typography sx={{ fontSize: 13, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{compact(d.value)}</Typography></Stack>)}</Stack>
    </Box>}
  </Box>;
});

export const ResultGrid = memo(function ResultGrid({ columns, rows, actions, theme }) {
  const gridColumns = useMemo(() => [
    ...(actions ? [{ field: '__actions', headerName: '', width: 200, sortable: false, filterable: false, disableColumnMenu: true, renderCell: p => actions(p.row) }] : []),
    ...columns.map(c => ({
      field: c.field, headerName: c.headerName, type: c.type === 'number' ? 'number' : 'string', flex: 1, minWidth: c.type === 'number' ? 140 : 160,
      ...(c.money ? { valueFormatter: p => (p.value === '' || p.value === undefined ? '' : money(p.value)), cellClassName: p => (Number(p.value) < 0 ? 'neg' : '') } : {}),
      ...(['status', 'flag', 'drcr', 'vouchertype', 'action', 'side'].includes(c.field) ? { renderCell: p => (p.value ? <Chip size="small" label={p.value} sx={{ fontWeight: 700, bgcolor: /Approved|Favourable|Within|Receipt|Create|Assets|Open/.test(p.value) ? '#dcfce7' : /Rejected|Unfavourable|Delete|Closed/.test(p.value) ? '#ffe4e6' : /Submitted|Pending|Modify|Reverse/.test(p.value) ? '#fef3c7' : '#f1f5f9', color: '#0f172a' }} /> : null) } : {})
    }))
  ], [columns, actions]);
  const main = theme?.main || '#4f46e5';
  return <Box sx={{ ...card, height: 600, width: '100%', minWidth: 0, overflow: 'hidden', p: 0.5 }}>
    <DataGrid rows={rows} columns={gridColumns} getRowId={getRowId} slots={{ toolbar: GridToolbar }} slotProps={{ toolbar: { showQuickFilter: true, sx: { p: 1.5, gap: 1, '& .MuiButton-root': { color: main, fontWeight: 700 } } } }} pageSizeOptions={[25, 50, 100]} initialState={{ pagination: { paginationModel: { pageSize: 50 } } }} disableRowSelectionOnClick rowHeight={46}
      sx={{ border: 0, fontSize: 13.5, '& .MuiDataGrid-columnHeaders': { bgcolor: '#f8fafc', borderRadius: 3 }, '& .MuiDataGrid-columnHeaderTitle': { fontWeight: 800, textTransform: 'uppercase', fontSize: 11.5, letterSpacing: '.05em', color: '#475569' }, '& .MuiDataGrid-row:hover': { bgcolor: alpha(main, 0.04) }, '& .MuiDataGrid-cell': { borderColor: '#f1f5f9', fontVariantNumeric: 'tabular-nums' }, '& .MuiDataGrid-cell:focus, & .MuiDataGrid-columnHeader:focus': { outline: 'none' }, '& .neg': { color: '#dc2626', fontWeight: 700 }, '& .MuiDataGrid-footerContainer': { borderColor: '#f1f5f9' } }} />
  </Box>;
});

function EmptyState({ icon: Icon = SearchOff, title, hint, theme, action }) {
  return <Box sx={{ ...card, p: { xs: 4, md: 6 }, textAlign: 'center' }}>
    <Box sx={{ width: 76, height: 76, mx: 'auto', mb: 2, borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: theme.soft, color: theme.main, boxShadow: `0 0 0 10px ${alpha(theme.main, 0.05)}` }}><Icon sx={{ fontSize: 36 }} /></Box>
    <Typography sx={{ fontWeight: 900, fontSize: 18 }}>{title}</Typography>
    <Typography color="text.secondary" sx={{ maxWidth: 480, mx: 'auto', mt: 0.5 }}>{hint}</Typography>
    {action && <Box sx={{ mt: 2.5 }}>{action}</Box>}
  </Box>;
}
const LoadingCards = () => <Stack spacing={2}><Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(4, 1fr)' }, gap: 2 }}>{[0, 1, 2, 3].map(i => <Skeleton key={i} variant="rounded" height={118} sx={{ borderRadius: 4 }} />)}</Box><Skeleton variant="rounded" height={320} sx={{ borderRadius: 4 }} /></Stack>;
const ghost = theme => ({ fontWeight: 700, borderRadius: '10px', px: 1.75, color: theme.main, border: '1px solid', borderColor: alpha(theme.main, 0.35), bgcolor: 'background.paper', '&:hover': { bgcolor: alpha(theme.main, 0.06), borderColor: theme.main } });
const solid = theme => ({ fontWeight: 700, borderRadius: '10px', px: 2.25, bgcolor: theme.main, boxShadow: 'none', '&:hover': { bgcolor: theme.from, boxShadow: `0 6px 16px ${alpha(theme.main, 0.25)}` } });

function ReportView({ module, view, meta, theme, onPeriod }) {
  const [result, setResult] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const sequence = useRef(0);
  const load = useCallback(async filters => {
    const number = ++sequence.current; setBusy(true); setError('');
    try { const data = await api(module, view, '/report', filters); if (number === sequence.current) { setResult(data); onPeriod(data.period); } } catch (err) { if (number === sequence.current) setError(errorText(err)); } finally { if (number === sequence.current) setBusy(false); }
  }, [module, view, onPeriod]);
  const rows = result?.rows || [], columns = result?.columns || [];
  const subtitle = result ? `${meta.moduleTitle} | Financial year ${result.period.financialyear} | ${result.period.from} to ${result.period.to}` : '';
  return <Stack spacing={2.5}>
    <ReportFilters filters={meta.filters} options={meta.options} busy={busy} onLoad={load} theme={theme} />
    {error && <Alert severity="error" variant="outlined" sx={{ borderRadius: 3, bgcolor: '#fff' }} onClose={() => setError('')}>{error}</Alert>}
    {busy && !result && <LoadingCards />}
    {busy && result && <LinearProgress sx={{ borderRadius: 9, height: 4, bgcolor: theme.soft, '& .MuiLinearProgress-bar': { bgcolor: theme.main } }} />}
    {!result && !busy && <EmptyState icon={InsightsOutlined} theme={theme} title="Ready when you are" hint="Pick the financial year and any filters above, then press Load to build this report." />}
    {result && <>
      <Stack direction="row" gap={1} flexWrap="wrap" alignItems="center" justifyContent="space-between">
        <Typography sx={{ fontWeight: 800, color: '#334155' }}>{rows.length.toLocaleString('en-IN')} rows</Typography>
        <Stack direction="row" gap={1}><Button startIcon={<Print />} sx={ghost(theme)} disabled={!rows.length} onClick={() => { if (!printReport(meta.title, subtitle, columns, rows, result.totals)) setError('Allow pop-ups to open the print preview.'); }}>Print preview</Button><Button startIcon={<Download />} sx={ghost(theme)} disabled={!rows.length} onClick={() => exportExcel(meta.title, columns, rows)}>Excel</Button></Stack>
      </Stack>
      {(result.notes || []).map(n => <Alert key={n} severity="warning" sx={{ borderRadius: 3 }}>{n}</Alert>)}
      <Kpis totals={result.totals} theme={theme} />
      {rows.length ? <><ReportChart chart={result.chart} rows={rows} columns={columns} theme={theme} /><ResultGrid columns={columns} rows={rows} theme={theme} /></> : <EmptyState theme={theme} title="Nothing to show for these filters" hint="No vouchers, budgets or cost data match this financial year and filters. Try a wider date range or clear the filters." />}
    </>}
  </Stack>;
}

const setupColumns = {
  account: ['code', 'name', 'nature', 'group', 'schedule', 'subtype', 'cashflow', 'trading', 'opening', 'openingtype', 'active'],
  feemap: ['feecategory', 'feeitem', 'receivable', 'income', 'collection', 'concession', 'refundaccount', 'costcentre', 'active'],
  feemode: ['paymode', 'account'],
  bankline: ['account', 'date', 'description', 'reference', 'withdrawal', 'deposit'],
  party: ['code', 'name', 'partytype', 'gstin', 'phone', 'email', 'active'],
  voucher: ['date', 'vouchertype', 'voucherno', 'reference', 'narration', 'amount', 'lineCount', 'reversalof', 'reversedby'],
  costcentre: ['code', 'name', 'department', 'campus', 'unit', 'activity', 'active'],
  budget: ['financialyear', 'department', 'costcentre', 'project', 'account', 'budgettype', 'amount', 'status', 'createdBy', 'decidedby', 'remarks'],
  revision: ['financialyear', 'budget', 'change', 'reason', 'status', 'createdBy', 'decidedby', 'remarks'],
  commitment: ['financialyear', 'pono', 'podate', 'vendor', 'account', 'department', 'costcentre', 'project', 'amount', 'settled', 'status'],
  allocation: ['financialyear', 'name', 'source', 'costcategory', 'basis', 'targets'],
  strength: ['financialyear', 'program', 'course', 'costcentre', 'unit', 'students']
};
const extraHeaders = { amount: 'Amount', lineCount: 'Lines', reversalof: 'Reverses', reversedby: 'Reversed by', status: 'Status', createdBy: 'Entered by', decidedby: 'Decided by', remarks: 'Remarks' };
const masterKinds = ['account', 'party', 'costcentre', 'feemap', 'feemode', 'bankline'];

function SetupView({ module, view, meta, theme, autoAdd = false }) {
  const kind = meta.kind, [rows, setRows] = useState([]), [busy, setBusy] = useState(true), [error, setError] = useState(''), [toast, setToast] = useState('');
  const [editor, setEditor] = useState(autoAdd ? {} : null), [action, setAction] = useState(null), [history, setHistory] = useState(null);
  const [fy, setFy] = useState(meta.options.financialyears?.[0] || '');
  const load = useCallback(async year => {
    setBusy(true); setError('');
    try { setRows((await api(module, view, '/list', { financialyear: masterKinds.includes(kind) ? '' : year })).rows); } catch (err) { setError(errorText(err)); } finally { setBusy(false); }
  }, [module, view, kind]);
  useEffect(() => { load(fy); }, [load]); // eslint-disable-line react-hooks/exhaustive-deps
  const budgetLabels = useMemo(() => new Map((meta.options.budgets || []).map(b => [b.id, b.label])), [meta.options.budgets]);
  const columns = useMemo(() => setupColumns[kind].map(key => {
    const field = meta.fields.find(f => f.key === key);
    return { field: key, headerName: field?.label?.replace(/ \(.*\)$/, '') || extraHeaders[key] || key, type: field?.type === 'number' || ['amount', 'lineCount'].includes(key) ? 'number' : 'string', money: ['amount', 'opening', 'settled', 'change', 'deposit', 'withdrawal'].includes(key) };
  }), [kind, meta.fields]);
  const gridRows = useMemo(() => (kind === 'revision' ? rows.map(r => ({ ...r, budget: budgetLabels.get(r.budget) || r.budget })) : rows), [rows, kind, budgetLabels]);
  const stats = useMemo(() => {
    const waiting = rows.filter(r => r.status === 'Submitted' || r.status === 'Pending').length;
    const out = [{ label: 'Records', value: rows.length }];
    if (kind === 'voucher') out.push({ label: 'Voucher value', value: rows.reduce((t, r) => t + Number(r.amount || 0), 0), currency: true }, { label: 'Reversed', value: rows.filter(r => r.reversedby).length });
    if (meta.approval) out.push({ label: 'Awaiting approval', value: waiting }, { label: 'Approved', value: rows.filter(r => r.status === 'Approved').length });
    if (kind === 'budget') out.push({ label: 'Approved budget', value: rows.filter(r => r.status === 'Approved').reduce((t, r) => t + Number(r.amount || 0), 0), currency: true });
    if (kind === 'commitment') out.push({ label: 'Open commitment', value: rows.filter(r => r.status !== 'Closed').reduce((t, r) => t + Math.max(Number(r.amount || 0) - Number(r.settled || 0), 0), 0), currency: true });
    if (kind === 'account' || kind === 'party' || kind === 'costcentre') out.push({ label: 'Active', value: rows.filter(r => r.active !== 'No').length });
    if (kind === 'strength') out.push({ label: 'Students', value: rows.reduce((t, r) => t + Number(r.students || 0), 0) });
    return out;
  }, [rows, kind, meta.approval]);
  const save = useCallback(async data => {
    setBusy(true); setError('');
    try { await api(module, view, '/save', { data, id: editor?._id, revision: editor?.revision }); setEditor(null); setToast('Saved'); await load(fy); } catch (err) { setError(errorText(err)); } finally { setBusy(false); }
  }, [module, view, editor, load, fy]);
  const original = useCallback(id => rows.find(r => r._id === id), [rows]);
  const rowActions = useCallback(row => {
    const r = original(row._id) || row, waiting = (kind === 'budget' && r.status === 'Submitted') || (kind === 'revision' && r.status === 'Pending');
    const locked = (kind === 'budget' && r.status === 'Approved') || (kind === 'revision' && r.status !== 'Pending') || (kind === 'voucher' && (r.reversedby || r.reversalof));
    const btn = { width: 32, height: 32, borderRadius: 2, bgcolor: '#f8fafc', '&:hover': { bgcolor: theme.soft } };
    return <Stack direction="row" gap={0.5}>
      {!locked && <Tooltip title="Edit"><IconButton sx={{ ...btn, color: theme.main }} aria-label={`Edit ${r.voucherno || r.code || r.pono || r.name || 'record'}`} onClick={() => setEditor(r)}><Edit sx={{ fontSize: 18 }} /></IconButton></Tooltip>}
      {!locked && <Tooltip title="Delete"><IconButton sx={{ ...btn, color: '#e11d48' }} aria-label="Delete" onClick={() => setAction({ type: 'delete', row: r, title: 'Delete record', message: kind === 'voucher' ? 'The voucher is removed from all books and reports. The deletion and its reason stay in the Voucher Modification and Deletion Report.' : 'Delete this record?', confirm: 'Delete', color: 'error', reasonRequired: kind === 'voucher' })}><DeleteOutline sx={{ fontSize: 18 }} /></IconButton></Tooltip>}
      {kind === 'voucher' && !r.reversedby && !r.reversalof && <Tooltip title="Reverse"><IconButton sx={{ ...btn, color: '#d97706' }} aria-label="Reverse voucher" onClick={() => setAction({ type: 'reverse', row: r, title: `Reverse ${r.voucherno}`, message: 'A reversing journal with debits and credits swapped is posted. The original voucher stays and is marked as reversed.', confirm: 'Post reversal', reasonRequired: true, withDate: true })}><Undo sx={{ fontSize: 18 }} /></IconButton></Tooltip>}
      {waiting && <Tooltip title="Approve"><IconButton sx={{ ...btn, color: '#16a34a' }} aria-label="Approve" onClick={() => setAction({ type: 'Approve', row: r, title: 'Approve', message: 'Approve this record? The person who entered it cannot approve it.', confirm: 'Approve', reasonLabel: 'Remarks (optional)' })}><CheckCircleOutline sx={{ fontSize: 18 }} /></IconButton></Tooltip>}
      {waiting && <Tooltip title="Reject"><IconButton sx={{ ...btn, color: '#e11d48' }} aria-label="Reject" onClick={() => setAction({ type: 'Reject', row: r, title: 'Reject', message: 'Reject this record? Remarks are required.', confirm: 'Reject', color: 'error', reasonRequired: true, reasonLabel: 'Remarks' })}><HighlightOff sx={{ fontSize: 18 }} /></IconButton></Tooltip>}
      <Tooltip title="History"><IconButton sx={{ ...btn, color: '#475569' }} aria-label="History" onClick={async () => { try { setHistory((await api(module, view, `/history/${r._id}`)).history); } catch (err) { setError(errorText(err)); } }}><History sx={{ fontSize: 18 }} /></IconButton></Tooltip>
    </Stack>;
  }, [kind, module, view, original, theme]);
  const confirm = async ({ reason, date }) => {
    setBusy(true); setError('');
    try {
      const { type, row } = action;
      if (type === 'delete') await api(module, view, '/delete', { id: row._id, revision: row.revision, reason });
      else if (type === 'reverse') await api(module, view, '/reverse', { id: row._id, reason, date });
      else await api(module, view, '/decide', { id: row._id, decision: type, remarks: reason });
      setAction(null); setToast(type === 'delete' ? 'Deleted' : type === 'reverse' ? 'Reversal posted' : `${type}d`); await load(fy);
    } catch (err) { setError(errorText(err)); } finally { setBusy(false); }
  };
  const addLabel = `Add ${kind === 'voucher' ? 'voucher' : 'record'}`;
  return <Stack spacing={2.5}>
    <Box sx={{ ...card, p: { xs: 2, md: 2.5 } }}>
      <Stack direction={{ xs: 'column', md: 'row' }} gap={1.5} alignItems={{ md: 'center' }} justifyContent="space-between" flexWrap="wrap">
        <Stack direction="row" gap={1.5} alignItems="center" flexWrap="wrap">
          {!masterKinds.includes(kind) && <TextField size="small" label="Financial year (blank = all)" value={fy} onChange={e => setFy(e.target.value)} sx={{ width: 220, '& .MuiOutlinedInput-root': { borderRadius: 3, bgcolor: '#f8fafc' } }} />}
          <Button startIcon={<Refresh />} sx={ghost(theme)} onClick={() => load(fy)} disabled={busy}>Load</Button>
          <Button startIcon={<Download />} sx={ghost(theme)} disabled={!rows.length} onClick={() => exportExcel(meta.title, columns, gridRows)}>Excel</Button>
          <Button startIcon={<Print />} sx={ghost(theme)} disabled={!rows.length} onClick={() => printReport(meta.title, meta.moduleTitle, columns, gridRows)}>Print preview</Button>
        </Stack>
        <Button variant="contained" startIcon={<Add />} sx={solid(theme)} onClick={() => setEditor({})}>{addLabel}</Button>
      </Stack>
      {kind !== 'voucher' && kind !== 'revision' && <Box sx={{ mt: 2, pt: 2, borderTop: '1px dashed', borderColor: 'rgba(15,23,42,0.12)' }}><Importer module={module} view={view} fields={meta.fields} title={meta.title} onDone={() => load(fy)} theme={theme} /></Box>}
      {meta.approval && <Alert severity="info" icon={<CheckCircleOutline />} sx={{ mt: 2, borderRadius: 3, bgcolor: theme.soft, color: '#0f172a', '& .MuiAlert-icon': { color: theme.main } }}>{kind === 'budget' ? 'Saved budgets wait for approval by another user. Only approved budgets count in budget control reports; approved budgets change only through revisions.' : 'A revision changes the approved budget once someone other than the person who entered it approves it.'}</Alert>}
    </Box>
    {!busy && <Kpis totals={stats} theme={theme} />}
    {busy && <LinearProgress sx={{ borderRadius: 9, height: 4, bgcolor: theme.soft, '& .MuiLinearProgress-bar': { bgcolor: theme.main } }} />}
    {error && !editor && !action && <Alert severity="error" variant="outlined" sx={{ borderRadius: 3, bgcolor: '#fff' }} onClose={() => setError('')}>{error}</Alert>}
    {busy && !rows.length ? <Skeleton variant="rounded" height={360} sx={{ borderRadius: 4 }} />
      : !rows.length ? <EmptyState icon={SettingsSuggestOutlined} theme={theme} title="Nothing here yet" hint={kind === 'bankline' ? 'Upload the bank statement with the Excel template, or add the lines one by one.' : kind === 'voucher' ? 'Post your first voucher. Every book, statement and cost report in these modules is built from vouchers.' : `Add the first record${kind !== 'revision' ? ', or fill the Excel template and import many at once' : ''}.`} action={<Button variant="contained" startIcon={<Add />} sx={solid(theme)} onClick={() => setEditor({})}>{addLabel}</Button>} />
        : <ResultGrid columns={columns} rows={gridRows} actions={rowActions} theme={theme} />}
    {editor && <Modal title={editor._id ? `Edit ${meta.title.toLowerCase()}` : `New ${meta.title.toLowerCase()}`} subtitle={meta.moduleTitle} theme={theme} maxWidth={kind === 'voucher' ? 'xl' : 'md'} onClose={() => !busy && setEditor(null)}>
      <RecordEditor key={editor._id || 'new'} fields={meta.fields} lineFields={meta.lineFields} row={editor} options={meta.options} busy={busy} onSave={save} theme={theme} />
      {error && <Alert severity="error" sx={{ mt: 2, borderRadius: 3 }}>{error}</Alert>}
    </Modal>}
    {action && <><ActionDialog action={action} busy={busy} theme={theme} onClose={() => { setAction(null); setError(''); }} onConfirm={confirm} />{error && <Snackbar open anchorOrigin={{ vertical: 'top', horizontal: 'center' }}><Alert severity="error" onClose={() => setError('')}>{error}</Alert></Snackbar>}</>}
    {history && <Modal title="Change history" subtitle={meta.title} theme={theme} onClose={() => setHistory(null)}>{history.length ? <Box sx={{ position: 'relative', pl: 3, '&:before': { content: '""', position: 'absolute', left: 9, top: 6, bottom: 6, width: 2, bgcolor: theme.soft } }}>{history.map((h, i) => <Box key={i} sx={{ position: 'relative', mb: 2.5 }}><Box sx={{ position: 'absolute', left: -21, top: 4, width: 12, height: 12, borderRadius: '50%', bgcolor: theme.main, boxShadow: `0 0 0 4px ${theme.soft}` }} /><Typography fontWeight={800}>{h.action} <Typography component="span" color="text.secondary" fontWeight={500}>by {h.actor}</Typography></Typography><Typography variant="body2" color="text.secondary">{new Date(h.date).toLocaleString('en-IN')}</Typography>{h.reason && <Typography variant="body2" sx={{ mt: 0.5 }}>Reason: {h.reason}</Typography>}{(h.beforeamount !== undefined || h.afteramount !== undefined) && <Typography variant="body2">Amount {h.beforeamount ?? '-'} → {h.afteramount ?? '-'}</Typography>}</Box>)}</Box> : <Typography>No history.</Typography>}</Modal>}
    <Snackbar open={Boolean(toast)} autoHideDuration={4000} onClose={() => setToast('')} anchorOrigin={{ vertical: 'top', horizontal: 'center' }}><Alert severity="success" variant="filled" sx={{ borderRadius: 3 }}>{toast}</Alert></Snackbar>
  </Stack>;
}

// The body of any setup or report page, without the page hero. Used by the module dashboards for drill-down.
export function PageBody({ module, view, autoAdd = false, onPeriod }) {
  const [meta, setMeta] = useState(null), [error, setError] = useState('');
  const theme = themes[module] || themes.fa, noop = useCallback(() => {}, []);
  useEffect(() => {
    const abort = new AbortController();
    api(module, view, '/meta', undefined, abort.signal).then(setMeta).catch(err => { if (err.code !== 'ERR_CANCELED') setError(err.response?.status === 403 ? 'You do not have access to this page. Ask the administrator to grant it in Menu access.' : errorText(err)); });
    return () => abort.abort();
  }, [module, view]);
  if (error) return <EmptyState icon={HighlightOff} theme={theme} title="This page could not open" hint={error} />;
  if (!meta) return <LoadingCards />;
  return meta.report ? <ReportView module={module} view={view} meta={meta} theme={theme} onPeriod={onPeriod || noop} /> : <SetupView module={module} view={view} meta={meta} theme={theme} autoAdd={autoAdd} />;
}

function Workspace({ module, view }) {
  const [meta, setMeta] = useState(null), [error, setError] = useState(''), [period, setPeriod] = useState(null);
  const theme = themes[module] || themes.fa;
  useEffect(() => {
    const abort = new AbortController();
    api(module, view, '/meta', undefined, abort.signal).then(setMeta).catch(err => { if (err.code !== 'ERR_CANCELED') setError(err.response?.status === 403 ? 'You do not have access to this page. Ask the administrator to grant it in Menu access.' : errorText(err)); });
    return () => abort.abort();
  }, [module, view]);
  const chips = period ? [`FY ${period.financialyear}`, `${period.from} → ${period.to}`] : meta ? [meta.report ? 'Report' : 'Setup', `${meta.pages?.length || 0} pages in this module`] : [];
  return <Box sx={{ p: { xs: 2, md: 3.5 }, maxWidth: 1600, mx: 'auto', overflowX: 'hidden', minHeight: '100vh', bgcolor: 'background.default' }}>
    <Stack spacing={2.5}>
      <Hero theme={theme} meta={meta} chips={chips} />
      {meta && <PageNavigator module={module} view={view} pages={meta.pages} theme={theme} />}
      {error && <EmptyState icon={HighlightOff} theme={theme} title="This page could not open" hint={error} />}
      {!meta && !error && <LoadingCards />}
      {meta && (meta.report ? <ReportView module={module} view={view} meta={meta} theme={theme} onPeriod={setPeriod} /> : <SetupView module={module} view={view} meta={meta} theme={theme} />)}
    </Stack>
  </Box>;
}

export default function FinLedgerPage({ module }) {
  const { view } = useParams();
  return <MenuPageShell title="Finance">
    <Workspace key={module + view} module={module} view={view} />
  </MenuPageShell>;
}
export { moduleRoutes, EmptyState };
