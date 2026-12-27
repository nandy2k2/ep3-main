import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Alert, Autocomplete, Avatar, Box, Breadcrumbs, Button, Card, CardActionArea, Chip, Divider, IconButton, LinearProgress, Link, Skeleton, Stack, TextField, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import {
  AccountBalanceOutlined, AccountBalanceWalletOutlined, Add, ApartmentOutlined, ArrowForward, AutoGraphOutlined, CalendarMonthOutlined, DonutSmallOutlined, EditNoteOutlined,
  FactCheckOutlined, HistoryOutlined, InsightsOutlined, LockClockOutlined, MenuBookOutlined, PersonOutline, PieChartOutline, ReceiptLongOutlined, Refresh, SavingsOutlined,
  SchoolOutlined, SettingsSuggestOutlined, ShareOutlined, ShieldOutlined, ShoppingCartOutlined, SpeedOutlined, SummarizeOutlined, TrendingUpOutlined, ViewListOutlined
} from '@mui/icons-material';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip as ChartTooltip, XAxis, YAxis } from 'recharts';
import MenuPageShell from './MenuPageShell';
import global1 from './global1';
import { api, errorText, money } from './FinLedgerControls';
import { PageBody, themes } from './FinLedgerPage';

const icons = { receipt: ReceiptLongOutlined, bank: AccountBalanceOutlined, assets: SummarizeOutlined, trend: TrendingUpOutlined, edit: EditNoteOutlined, statements: SummarizeOutlined, book: MenuBookOutlined, list: ViewListOutlined, insights: InsightsOutlined, shield: ShieldOutlined, wallet: AccountBalanceWalletOutlined, lock: LockClockOutlined, savings: SavingsOutlined, approval: FactCheckOutlined, speed: SpeedOutlined, cart: ShoppingCartOutlined, apartment: ApartmentOutlined, calendar: CalendarMonthOutlined, history: HistoryOutlined, settings: SettingsSuggestOutlined, school: SchoolOutlined, donut: DonutSmallOutlined, person: PersonOutline, share: ShareOutlined };
const moduleIcons = { fa: AccountBalanceOutlined, budget: PieChartOutline, cost: DonutSmallOutlined };
const compact = value => { const n = Number(value || 0), a = Math.abs(n); return a >= 1e7 ? `${(n / 1e7).toFixed(2)} Cr` : a >= 1e5 ? `${(n / 1e5).toFixed(2)} L` : a >= 1e3 ? `${(n / 1e3).toFixed(1)} K` : n.toLocaleString('en-IN'); };
const show = (value, currency) => (typeof value === 'number' ? (currency ? `₹ ${compact(value)}` : value.toLocaleString('en-IN')) : value);
const card = color => ({ height: '100%', borderRadius: '16px', border: '1px solid', borderColor: 'divider', boxShadow: '0 1px 2px rgba(16,24,40,.06)', position: 'relative', overflow: 'hidden', display: 'flex', flexDirection: 'column', transition: 'transform .2s, box-shadow .2s, border-color .2s', '&:before': { content: '""', position: 'absolute', inset: '0 0 auto 0', height: 4, background: `linear-gradient(90deg, ${color}, ${alpha(color, 0.35)})`, zIndex: 1 }, '&:hover': { transform: 'translateY(-3px)', boxShadow: `0 12px 28px ${alpha(color, 0.18)}`, borderColor: alpha(color, 0.45) } });
const GridBox = ({ children, min = 300 }) => <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: `repeat(auto-fill, minmax(${min}px, 1fr))` }, gap: 2.5 }}>{children}</Box>;
const Big = ({ children, color }) => <Typography component="div" sx={{ fontSize: '26px !important', fontWeight: 800, lineHeight: 1.15, color, fontVariantNumeric: 'tabular-nums' }}>{children}</Typography>;
const Badge = ({ icon: Icon, color, size = 48 }) => <Avatar variant="rounded" sx={{ width: size, height: size, borderRadius: '14px', bgcolor: alpha(color, 0.12), color }}><Icon /></Avatar>;
const chipColor = label => (/Approve|Create/.test(label) ? '#059669' : /Reject|Delete/.test(label) ? '#dc2626' : /Pending|Submitted|Modify|Reverse/.test(label) ? '#d97706' : '#475569');

const Tiles = memo(function Tiles({ tiles }) {
  return <GridBox min={230}>{tiles.map(t => {
    const Icon = icons[t.icon] || InsightsOutlined;
    return <Stack key={t.label} direction="row" gap={1.5} alignItems="center" sx={{ p: 2, borderRadius: '18px', bgcolor: 'background.paper', border: '1px solid', borderColor: alpha(t.color, 0.2) }}>
      <Badge icon={Icon} color={t.color} size={46} />
      <Tooltip title={t.currency ? `₹ ${money(t.value)}` : ''} placement="top"><Box sx={{ minWidth: 0 }}><Big color={t.color}>{show(t.value, t.currency)}</Big><Typography variant="caption" color="text.secondary" component="div" sx={{ lineHeight: 1.3 }}>{t.label}</Typography></Box></Tooltip>
    </Stack>;
  })}</GridBox>;
});

const Trend = memo(function Trend({ trend }) {
  if (!trend?.rows?.length || trend.rows.every(r => trend.series.every(([k]) => !r[k]))) return null;
  return <Box sx={{ ...card('#2563eb'), p: 2.5, '&:hover': {} }}>
    <Typography sx={{ fontWeight: 800 }}>{trend.title}</Typography>
    <Box sx={{ height: 280, mt: 1 }}><ResponsiveContainer>
      <BarChart data={trend.rows} margin={{ left: 8, right: 8, top: 10 }} barGap={4}>
        <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#e2e8f0" />
        <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
        <YAxis tickFormatter={compact} tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#64748b' }} width={64} />
        <ChartTooltip formatter={v => `₹ ${money(v)}`} contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0' }} />
        <Legend iconType="circle" />
        {trend.series.map(([key, name, color]) => <Bar key={key} dataKey={key} name={name} fill={color} radius={[6, 6, 0, 0]} maxBarSize={28} isAnimationActive={false} />)}
      </BarChart>
    </ResponsiveContainer></Box>
  </Box>;
});

function Stats({ stats, color }) {
  return <Stack direction="row" gap={1.25}>{stats.map(s => <Box key={s.label} sx={{ flex: 1, minWidth: 0, p: 1.5, borderRadius: '14px', bgcolor: alpha(color, 0.07) }}>
    <Typography component="div" sx={{ fontSize: '19px !important', fontWeight: 800, color, fontVariantNumeric: 'tabular-nums' }} noWrap>{show(s.value, s.currency)}</Typography>
    <Typography variant="caption" color="text.secondary" noWrap component="div">{s.label}</Typography>
  </Box>)}</Stack>;
}
function Preview({ items, color }) {
  if (!items.length) return <Typography variant="body2" color="text.secondary" sx={{ py: 1 }}>Nothing to show yet for this year.</Typography>;
  return <Stack spacing={1}>{items.map((x, i) => <Stack key={`${x.label}-${i}`} direction="row" gap={1.25} alignItems="center">
    <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: x.warn ? '#dc2626' : alpha(color, 0.6), flexShrink: 0 }} />
    <Box sx={{ flex: 1, minWidth: 0 }}><Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>{x.label}</Typography>{x.hint && <Typography variant="caption" color="text.secondary" noWrap component="div">{x.hint}</Typography>}</Box>
    {x.chip && <Chip size="small" label={x.chip} sx={{ fontWeight: 700, bgcolor: alpha(chipColor(x.chip), 0.12), color: chipColor(x.chip) }} />}
    {x.value !== undefined && <Typography variant="body2" sx={{ fontWeight: 800, color: x.warn ? '#dc2626' : 'text.primary', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{x.currency ? `₹ ${money(x.value)}` : show(x.value)}</Typography>}
  </Stack>)}</Stack>;
}

const AreaCard = memo(function AreaCard({ area, onOpen, onAdd }) {
  const Icon = icons[area.icon] || InsightsOutlined;
  return <Card elevation={0} sx={card(area.color)}>
    <CardActionArea onClick={() => onOpen(area.key)} sx={{ p: 2.5, flex: 1, alignItems: 'stretch', display: 'flex', flexDirection: 'column', justifyContent: 'flex-start' }} aria-label={`Open ${area.title}`}>
      <Stack spacing={2} sx={{ width: '100%' }}>
        <Stack direction="row" gap={1.5} alignItems="center">
          <Badge icon={Icon} color={area.color} />
          <Box sx={{ flex: 1, minWidth: 0 }}><Typography sx={{ fontWeight: 800, fontSize: 17 }}>{area.title}</Typography><Typography variant="body2" color="text.secondary">{area.subtitle}</Typography></Box>
          <ArrowForward sx={{ color: area.color }} />
        </Stack>
        <Stats stats={area.stats} color={area.color} />
        {area.progress !== undefined && <Box><Stack direction="row" justifyContent="space-between"><Typography variant="caption" color="text.secondary">Utilisation</Typography><Typography variant="caption" sx={{ fontWeight: 800, color: area.progress > 100 ? '#dc2626' : area.color }}>{area.progress}%</Typography></Stack>
          <Box sx={{ height: 8, borderRadius: 8, bgcolor: alpha(area.color, 0.12), overflow: 'hidden', mt: 0.5 }}><Box sx={{ width: `${Math.min(100, area.progress)}%`, height: '100%', borderRadius: 8, bgcolor: area.progress > 100 ? '#dc2626' : area.color }} /></Box></Box>}
        <Divider />
        <Preview items={area.preview} color={area.color} />
      </Stack>
    </CardActionArea>
    <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ px: 2.5, py: 1.25, borderTop: '1px solid', borderColor: 'divider', bgcolor: alpha(area.color, 0.03) }}>
      <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>{area.pages.length} {area.pages.length === 1 ? 'screen' : 'screens'}</Typography>
      {area.add && <Button size="small" startIcon={<Add />} onClick={() => onAdd(area.key, area.add)} sx={{ fontWeight: 700, borderRadius: '10px', color: area.color }}>{area.addLabel}</Button>}
    </Stack>
  </Card>;
});

function AreaView({ area, titles, setupViews, onPage }) {
  const Icon = icons[area.icon] || InsightsOutlined;
  return <Stack spacing={2.5}>
    <Box sx={{ ...card(area.color), p: 2.5, '&:hover': {} }}>
      <Stack direction={{ xs: 'column', md: 'row' }} gap={2.5} alignItems={{ md: 'center' }}>
        <Stack direction="row" gap={1.5} alignItems="center" sx={{ flex: 1, minWidth: 0 }}><Badge icon={Icon} color={area.color} size={56} /><Box><Typography sx={{ fontWeight: 800, fontSize: 20 }}>{area.title}</Typography><Typography color="text.secondary">{area.subtitle}</Typography></Box></Stack>
        <Box sx={{ flex: 1, minWidth: 0 }}><Stats stats={area.stats} color={area.color} /></Box>
      </Stack>
    </Box>
    <GridBox min={260}>{area.pages.map(view => {
      const setup = setupViews.has(view), PageIcon = setup ? SettingsSuggestOutlined : AutoGraphOutlined;
      return <Card key={view} elevation={0} sx={card(area.color)}>
        <CardActionArea onClick={() => onPage(view)} sx={{ p: 2.25, flex: 1 }} aria-label={`Open ${titles[view] || view}`}>
          <Stack direction="row" gap={1.5} alignItems="center">
            <Badge icon={PageIcon} color={area.color} size={42} />
            <Box sx={{ flex: 1, minWidth: 0 }}><Typography sx={{ fontWeight: 800 }}>{titles[view] || view}</Typography><Typography variant="caption" color="text.secondary">{setup ? 'Setup · add, edit, import and approve' : 'Report · filter, chart, print and export'}</Typography></Box>
            <ArrowForward fontSize="small" sx={{ color: area.color }} />
          </Stack>
        </CardActionArea>
        {setup && <Stack direction="row" justifyContent="flex-end" sx={{ px: 1.5, pb: 1 }}><Button size="small" startIcon={<Add />} onClick={() => onPage(view, true)} sx={{ fontWeight: 700, borderRadius: '10px', color: area.color }}>Add</Button></Stack>}
      </Card>;
    })}</GridBox>
    {area.preview.length > 0 && <Box sx={{ ...card(area.color), p: 2.5, '&:hover': {} }}><Typography sx={{ fontWeight: 800, mb: 1.5 }}>At a glance</Typography><Preview items={area.preview} color={area.color} /></Box>}
  </Stack>;
}

export function ModuleDashboard({ module }) {
  const theme = themes[module], ModuleIcon = moduleIcons[module];
  const [params, setParams] = useSearchParams();
  const areaKey = params.get('area') || '', page = params.get('page') || '', add = params.get('add') === '1';
  const nav = useCallback(next => { const p = new URLSearchParams(); for (const [k, v] of Object.entries(next)) if (v) p.set(k, v); setParams(p); }, [setParams]);
  const [meta, setMeta] = useState(null), [summary, setSummary] = useState(null), [fy, setFy] = useState(''), [busy, setBusy] = useState(true), [error, setError] = useState(''), [revision, setRevision] = useState(0);
  const sequence = useRef(0);
  useEffect(() => {
    const abort = new AbortController();
    api(module, 'dashboard', '/meta', undefined, abort.signal).then(m => { setMeta(m); setFy(old => old || m.options.financialyears?.[0] || ''); }).catch(err => { if (err.code !== 'ERR_CANCELED') { setBusy(false); setError(err.response?.status === 403 ? 'You do not have access to this dashboard. Ask the administrator to grant it in Menu access.' : errorText(err)); } });
    return () => abort.abort();
  }, [module]);
  useEffect(() => {
    if (!fy) return;
    const number = ++sequence.current; setBusy(true); setError('');
    api(module, 'dashboard', '/summary', { financialyear: fy }).then(d => { if (number === sequence.current) setSummary(d); }).catch(err => { if (number === sequence.current) setError(errorText(err)); }).finally(() => { if (number === sequence.current) setBusy(false); });
  }, [module, fy, revision]);
  const titles = useMemo(() => Object.fromEntries((meta?.pages || []).map(p => [p.view, p.title])), [meta]);
  const setupViews = useMemo(() => new Set((meta?.pages || []).filter(p => p.setup).map(p => p.view)), [meta]);
  const area = summary?.areas.find(a => a.key === areaKey);
  const openArea = useCallback(key => nav({ area: key }), [nav]);
  const addFrom = useCallback((key, view) => nav({ area: key, page: view, add: '1' }), [nav]);
  const crumbs = [[`${meta?.moduleTitle || 'Module'} dashboard`, () => nav({})], area && [area.title, () => nav({ area: area.key })], page && [titles[page] || page, null]].filter(Boolean);
  const years = meta?.options.financialyears || [], drilled = Boolean(areaKey || page);

  return <Stack spacing={3} sx={{ p: { xs: 2, md: 3 }, minWidth: 0, maxWidth: 1600, mx: 'auto' }}>
    <Box sx={{ borderRadius: '22px', p: drilled ? { xs: 2, md: 2.5 } : { xs: 2.5, md: 3.5 }, color: '#fff', position: 'relative', overflow: 'hidden', background: theme.hero }}>
      <Box sx={{ position: 'absolute', right: -50, top: -70, width: 240, height: 240, borderRadius: '50%', bgcolor: 'rgba(255,255,255,.08)' }} />
      <Stack direction={{ xs: 'column', lg: 'row' }} gap={2.5} alignItems={{ lg: 'center' }} justifyContent="space-between" sx={{ position: 'relative' }}>
        <Stack direction="row" gap={2} alignItems="center">
          <Avatar sx={{ width: 56, height: 56, bgcolor: 'rgba(255,255,255,.16)', color: '#fff' }}><ModuleIcon fontSize="large" /></Avatar>
          <Box>
            {!drilled && <Typography sx={{ opacity: 0.85 }}>Welcome{global1.name ? `, ${global1.name}` : ''}</Typography>}
            <Typography component="div" role="heading" aria-level={1} sx={{ fontSize: { xs: '24px !important', md: '30px !important' }, fontWeight: 800, lineHeight: 1.2 }}>{meta?.moduleTitle || 'Finance'}</Typography>
            {!drilled && <Typography sx={{ opacity: 0.85, mt: 0.5 }}>{theme.tagline}</Typography>}
            {!page && <Autocomplete sx={{ mt: drilled ? 1.25 : 2, maxWidth: 220, '& .MuiOutlinedInput-root': { bgcolor: 'rgba(255,255,255,.95)', borderRadius: '12px' } }} size="small" disableClearable freeSolo options={years} value={fy} onChange={(_, v) => v && setFy(v)} renderInput={p => <TextField {...p} placeholder="Financial year" inputProps={{ ...p.inputProps, 'aria-label': 'Financial year' }} />} />}
          </Box>
        </Stack>
        {summary && !page && <Stack direction="row" gap={1.25} flexWrap="wrap">{summary.hero.map(h => <Box key={h.label} sx={{ px: 2, py: 1.25, borderRadius: '14px', bgcolor: 'rgba(255,255,255,.14)', backdropFilter: 'blur(6px)', minWidth: 120 }}>
          <Typography component="div" sx={{ fontSize: '22px !important', fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>{show(h.value, h.currency)}</Typography><Typography variant="caption" sx={{ opacity: 0.85 }}>{h.label}</Typography></Box>)}</Stack>}
      </Stack>
    </Box>

    <Stack direction="row" alignItems="center" gap={1}>
      <Breadcrumbs sx={{ flex: 1 }}>{crumbs.map(([label, go], i) => (i < crumbs.length - 1 && go ? <Link key={label} component="button" underline="hover" onClick={go} sx={{ fontWeight: 600 }}>{label}</Link> : <Typography key={label} fontWeight={700} color="text.primary">{label}</Typography>))}</Breadcrumbs>
      {!page && <Tooltip title="Refresh"><span><IconButton onClick={() => setRevision(v => v + 1)} disabled={busy} aria-label="Refresh dashboard"><Refresh /></IconButton></span></Tooltip>}
    </Stack>
    {busy && !page && <LinearProgress sx={{ borderRadius: 2 }} />}
    {error && <Alert severity="error" sx={{ borderRadius: '12px' }} action={<Button color="inherit" onClick={() => setRevision(v => v + 1)}>Retry</Button>}>{error}</Alert>}

    {page ? <PageBody key={`${page}-${add}`} module={module} view={page} autoAdd={add} />
      : area ? <AreaView area={area} titles={titles} setupViews={setupViews} onPage={(view, adding) => nav({ area: area.key, page: view, add: adding ? '1' : '' })} />
        : summary ? <>
          {summary.alerts.map(a => <Alert key={a} severity="warning" sx={{ borderRadius: '12px' }}>{a}</Alert>)}
          <Tiles tiles={summary.tiles} />
          <Trend trend={summary.trend} />
          <GridBox min={340}>{summary.areas.map(a => <AreaCard key={a.key} area={a} onOpen={openArea} onAdd={addFrom} />)}</GridBox>
        </> : !error && <GridBox min={340}>{[0, 1, 2, 3, 4, 5].map(i => <Skeleton key={i} variant="rounded" height={300} sx={{ borderRadius: '16px' }} />)}</GridBox>}
    {areaKey && !area && summary && !page && <Alert severity="warning" action={<Button onClick={() => nav({})}>Dashboard</Button>}>This section was not found.</Alert>}
  </Stack>;
}

export default function FinLedgerDashboard({ module }) {
  return <MenuPageShell title="Finance"><ModuleDashboard key={module} module={module} /></MenuPageShell>;
}
export { AreaCard, AreaView, GridBox, Tiles, Trend, show };
