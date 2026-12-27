// Dashboard > Financial Accounting Dashboard: accounts, statements, reconciliation, fees, refunds, budgets and costs in one place.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Alert, Autocomplete, Avatar, Box, Breadcrumbs, Button, IconButton, LinearProgress, Link, Skeleton, Stack, TextField, Tooltip, Typography } from '@mui/material';
import { AccountBalanceOutlined, ArrowBack, Refresh } from '@mui/icons-material';
import MenuPageShell from './MenuPageShell';
import global1 from './global1';
import { errorText } from './FinLedgerControls';
import { PageBody } from './FinLedgerPage';
import { AreaCard, AreaView, GridBox, Tiles, Trend, show } from './FinLedgerDashboard';
import { Toast } from './Crm2CampusVisitScreens';
import { ChartExplorer, LedgerPopup, SIDES, StatementView, VoucherPopup, call, nice, theme } from './FinDeskBooks';
import FinDeskBank from './FinDeskBank';
import { FeesDesk, RefundsDesk } from './FinDeskFees';

const rs = (label, value, x = {}) => ({ label, value, currency: true, ...x }), SETUP = new Set(['accounts', 'parties', 'vouchers']);
const OWN = view => !!SIDES[view] || view === 'schedule-statements';
// The cards of the first screen, built from the figures of each module.
export function cardsOf(d) {
  const fa = Object.fromEntries(d.fa.areas.map(a => [a.key, a])), open = b => b.openlines + b.openentries, f = d.fees;
  const byNature = ['Asset', 'Liability', 'Capital Fund', 'Income', 'Expenditure'].map(n => ({ label: n, value: d.accounts.filter(a => a.nature === n).length }));
  const [gross, net] = d.result, unposted = Math.round((f.paid - f.postedpaid) * 100) / 100, b = d.budget, c = d.cost;
  return [
    { ...fa.statements, subtitle: 'Balance sheet, profit and loss, trading account, schedules and more', preview: [rs(gross.label, gross.value, { warn: gross.value < 0 }), rs(net.label, net.value, { warn: net.value < 0 }), ...fa.statements.preview] },
    { key: 'coa', title: 'Chart of accounts', subtitle: 'Balance and entries of every account, down to the voucher', icon: 'list', color: '#0891b2', pages: ['chart', 'accounts'], stats: [{ label: 'accounts', value: d.accounts.length }, { label: 'cash and bank', value: d.accounts.filter(a => ['Cash', 'Bank'].includes(a.subtype)).length }], preview: byNature },
    { ...fa.entries, add: 'vouchers' }, fa.books, fa.registers,
    { key: 'bank', title: 'Bank reconciliation', subtitle: 'Match the bank statement with your books', icon: 'bank', color: '#0369a1', pages: ['accounts', 'statement'], stats: [{ label: 'bank accounts', value: d.banks.length }, { label: 'to match', value: d.banks.reduce((t, x) => t + open(x), 0) }], preview: d.banks.slice(0, 5).map(x => rs(x.name, x.book, { hint: x.finished ? `Finished up to ${nice(x.finished)}` : 'Not finished yet' }))  },
    { key: 'fees', title: 'Fees mapping and posting', subtitle: 'Choose the accounts for each fee and post student fees', icon: 'school', color: '#0f766e', pages: ['post', 'feemaps', 'feemodes', 'runs'], stats: [{ label: 'fee accounts set', value: f.maps }, rs('received, not posted', unposted)], preview: [rs('Received in student ledger', f.paid), rs('Received in accounts', f.postedpaid), { label: 'Posted up to', value: f.lastto ? nice(f.lastto) : 'Not posted yet' }] },
    { key: 'refunds', title: 'Refunds', subtitle: 'Refund requests, approvals, payments and their accounting', icon: 'receipt', color: '#be123c', pages: ['requests', 'refunded', 'workflow'], stats: [{ label: 'waiting approval', value: f.waiting }, { label: 'to be paid', value: f.topay }], preview: [rs('To be paid', f.topayamount), rs('Refunded in student ledger', f.refunded), rs('Refunds in accounts', f.postedrefunded, { warn: f.refunded !== f.postedrefunded })] },
    { key: 'budget', title: 'Budgeting and budgetary control', subtitle: 'Budgets, approvals, commitments and variance', icon: 'wallet', color: '#059669', progress: b.areas.find(a => a.key === 'control').progress, pages: b.areas.flatMap(a => a.pages), stats: [rs('revised budget', b.tiles[0].value), { label: 'awaiting approval', value: b.hero[1].value }], preview: b.tiles.slice(1).map(t => rs(t.label, t.value, { warn: t.value < 0 })) },
    { key: 'cost', title: 'Cost accounting', subtitle: 'Cost centres, programmes and cost for each student', icon: 'donut', color: '#7c3aed', pages: c.areas.flatMap(a => a.pages), stats: [rs('cost per student', c.hero[0].value), rs('revenue per student', c.hero[1].value)], preview: c.areas.find(a => a.key === 'centres').preview.slice(0, 4) },
    fa.analytics, fa.audit
  ];
}

function Desk() {
  const [params, setParams] = useSearchParams(), p = k => params.get(k) || '', s = p('s'), page = p('page'), area = p('area'), add = p('add') === '1';
  const nav = useCallback(next => { const q = new URLSearchParams(); for (const [k, v] of Object.entries(next)) if (v) q.set(k, v); setParams(q); }, [setParams]);
  const [data, setData] = useState(null), [fy, setFy] = useState(''), [busy, setBusy] = useState(true), [error, setError] = useState(''), [turn, setTurn] = useState(0), [ledger, setLedger] = useState(null), [voucher, setVoucher] = useState(''), [toast, setToast] = useState(''), seq = useRef(0);
  const refresh = useCallback(() => setTurn(t => t + 1), []), clearToast = useCallback(() => setToast(''), []), openAccount = useCallback((account, period) => setLedger({ account, period }), []);
  useEffect(() => { const n = ++seq.current; setBusy(true); setError(''); call('/summary', { financialyear: fy }).then(d => { if (n === seq.current) setData(d); }).catch(e => { if (n === seq.current) setError(e.response?.status === 403 ? 'You do not have access to this dashboard. Ask the administrator to allow it in Menu access.' : e.response?.status === 404 ? 'This is not available on the server yet. Restart or deploy the backend.' : errorText(e)); }).finally(() => { if (n === seq.current) setBusy(false); }); }, [fy, turn]);
  useEffect(() => { setLedger(null); setVoucher(''); }, [s, page, area]);
  // The figures are read again when you come back to the first screen, because entries may have changed inside.
  const inside = !!s, was = useRef(inside); useEffect(() => { if (was.current && !inside) refresh(); was.current = inside; }, [inside, refresh]);
  const cards = useMemo(() => (data ? cardsOf(data) : []), [data]), card = cards.find(c => c.key === s), module = s === 'budget' || s === 'cost' ? s : 'fa', sub = module !== 'fa' ? data?.[module].areas.find(a => a.key === area) : null, pages = data?.pages[module], setup = useMemo(() => new Set(pages?.setup || []), [pages]);
  const openCard = useCallback(key => nav({ s: key }), [nav]), addTo = useCallback((key, view) => nav({ s: key, page: view, add: '1' }), [nav]), openArea = useCallback(key => nav({ s, area: key }), [nav, s]), addArea = useCallback((key, view) => nav({ s, area: key, page: view, add: '1' }), [nav, s]), openPage = (view, adding) => nav({ s, area, page: view, add: adding ? '1' : '' });
  const named = pages?.titles[page] && !['coa', 'bank', 'fees', 'refunds'].includes(s), manage = s === 'coa' && page === 'accounts';
  const crumbs = [['Financial Accounting Dashboard', {}], card && [card.title, { s }], sub && [sub.title, { s, area }], named && [pages.titles[page], null], manage && ['Add or edit accounts', null]].filter(Boolean), back = crumbs[crumbs.length - 2]?.[1];
  const year = data?.financialyear || fy, common = { nav, onVoucher: setVoucher, onChanged: refresh, onToast: setToast };
  return <Stack spacing={2.5} sx={{ p: { xs: 2, md: 3 }, minWidth: 0, maxWidth: 1600, mx: 'auto' }}>
    <Box sx={{ borderRadius: '22px', p: s ? { xs: 2, md: 2.25 } : { xs: 2.5, md: 3.5 }, color: '#fff', position: 'relative', overflow: 'hidden', background: theme.hero }}><Box sx={{ position: 'absolute', right: -50, top: -70, width: 240, height: 240, borderRadius: '50%', bgcolor: 'rgba(255,255,255,.08)' }} />
      <Stack direction={{ xs: 'column', lg: 'row' }} gap={2.5} alignItems={{ lg: 'center' }} justifyContent="space-between" sx={{ position: 'relative' }}><Stack direction="row" gap={2} alignItems="center"><Avatar sx={{ width: 56, height: 56, bgcolor: 'rgba(255,255,255,.16)', color: '#fff' }}><AccountBalanceOutlined fontSize="large" /></Avatar><Box>{!s && <Typography sx={{ opacity: 0.85 }}>Welcome{global1.name ? `, ${global1.name}` : ''}</Typography>}<Typography component="div" role="heading" aria-level={1} sx={{ fontSize: { xs: '23px !important', md: s ? '24px !important' : '30px !important' }, fontWeight: 800, lineHeight: 1.2 }}>{card?.title || 'Financial Accounting Dashboard'}</Typography><Typography sx={{ opacity: 0.85, mt: 0.5 }}>{card?.subtitle || theme.tagline}</Typography></Box></Stack>
        <Stack direction="row" gap={1.25} flexWrap="wrap" alignItems="center">{!s && data?.fa.hero.map(h => <Box key={h.label} sx={{ px: 2, py: 1.25, borderRadius: '14px', bgcolor: 'rgba(255,255,255,.14)', minWidth: 110 }}><Typography component="div" sx={{ fontSize: '21px !important', fontWeight: 800 }}>{show(h.value, h.currency)}</Typography><Typography variant="caption" sx={{ opacity: 0.85 }}>{h.label}</Typography></Box>)}
          {data && !page && !['coa', 'bank', 'fees', 'refunds'].includes(s) && <Autocomplete size="small" disableClearable options={data.years} value={year} onChange={(_, v) => setFy(v)} sx={{ width: 170, '& .MuiOutlinedInput-root': { bgcolor: 'rgba(255,255,255,.95)', borderRadius: '12px' } }} renderInput={x => <TextField {...x} placeholder="Financial year" inputProps={{ ...x.inputProps, 'aria-label': 'Financial year' }} />} />}</Stack></Stack></Box>
    <Stack direction="row" alignItems="center" gap={1}>{s && back && <Button startIcon={<ArrowBack />} onClick={() => nav(back)} sx={{ fontWeight: 700 }}>Back</Button>}<Breadcrumbs sx={{ flex: 1 }}>{crumbs.map(([label, to], i) => (i < crumbs.length - 1 && to ? <Link key={label} component="button" underline="hover" onClick={() => nav(to)} sx={{ fontWeight: 600 }}>{label}</Link> : <Typography key={label} fontWeight={700} color="text.primary">{label}</Typography>))}</Breadcrumbs><Tooltip title="Refresh"><span><IconButton onClick={refresh} disabled={busy} aria-label="Refresh dashboard"><Refresh /></IconButton></span></Tooltip></Stack>
    {busy && <LinearProgress sx={{ borderRadius: 2 }} />}{error && <Alert severity="error" sx={{ borderRadius: '12px' }} action={<Button color="inherit" onClick={refresh}>Retry</Button>}>{error}</Alert>}
    {!data ? !error && <GridBox min={340}>{[0, 1, 2, 3, 4, 5].map(i => <Skeleton key={i} variant="rounded" height={280} sx={{ borderRadius: '16px' }} />)}</GridBox>
      : !card ? <>{s && <Alert severity="warning">This section was not found.</Alert>}{data.fa.alerts.map(a => <Alert key={a} severity="warning" sx={{ borderRadius: '12px' }}>{a}</Alert>)}<Tiles tiles={data.fa.tiles} /><Trend trend={data.fa.trend} /><GridBox min={340}>{cards.map(a => <AreaCard key={a.key} area={a} onOpen={openCard} onAdd={addTo} />)}</GridBox></>
        : s === 'coa' ? manage ? <PageBody module="fa" view="accounts" /> : <ChartExplorer fy={year} years={data.years} onAccount={openAccount} onManage={() => nav({ s, page: 'accounts' })} />
          : s === 'bank' ? <FinDeskBank banks={data.banks} options={data} account={p('account')} page={page} {...common} />
            : s === 'fees' ? <FeesDesk fees={data.fees} fy={year} years={data.years} page={['feemaps', 'feemodes', 'runs'].includes(page) ? page : ''} {...common} />
              : s === 'refunds' ? <RefundsDesk page={['refunded', 'workflow'].includes(page) ? page : ''} desk={p('desk')} fy={year} {...common} />
                : module === 'fa' ? page && named ? OWN(page) ? <StatementView key={page} view={page} title={pages.titles[page]} fy={year} years={data.years} onAccount={openAccount} /> : <PageBody key={`${page}-${add}`} module="fa" view={page} autoAdd={add} /> : <AreaView area={card} titles={pages.titles} setupViews={SETUP} onPage={openPage} />
                  : page && named ? <PageBody key={`${page}-${add}`} module={module} view={page} autoAdd={add} /> : sub ? <AreaView area={sub} titles={pages.titles} setupViews={setup} onPage={openPage} />
                    : <>{data[module].alerts.map(a => <Alert key={a} severity="warning" sx={{ borderRadius: '12px' }}>{a}</Alert>)}<Tiles tiles={data[module].tiles} /><Trend trend={data[module].trend} /><GridBox min={340}>{data[module].areas.map(a => <AreaCard key={a.key} area={a} onOpen={openArea} onAdd={addArea} />)}</GridBox></>}
    {ledger && <LedgerPopup {...ledger} onVoucher={setVoucher} onClose={() => setLedger(null)} />}{voucher && <VoucherPopup id={voucher} onClose={() => setVoucher('')} />}<Toast text={toast} clear={clearToast} />
  </Stack>;
}
export default function FinancialAccountingDashboard() { return <MenuPageShell title="Finance"><Desk /></MenuPageShell>; }
