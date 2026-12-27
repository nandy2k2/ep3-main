// Financial Accounting Dashboard: two-sided statements, schedules, chart of accounts and the ledger and voucher popups.
import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Box, Button, ButtonBase, Chip, LinearProgress, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { AccountTreeOutlined, Download, FactCheckOutlined, MenuBookOutlined, Print, ReceiptLongOutlined } from '@mui/icons-material';
import ep1 from '../api/ep1';
import global1 from './global1';
import { api, errorText, money, ReportFilters } from './FinLedgerControls';
import { EmptyState, printReport, themes } from './FinLedgerPage';
import { Heading, Pill, Popup, SearchBox, exportExcel, fmt, surface } from './Crm2CampusVisitScreens';
import { SimpleTable } from './OnboardingKit';


export const call = async (path, body) => (await ep1({ url: `/api/v2/financial-accounting-dashboard${path}`, method: body === undefined ? 'get' : 'post', data: body, headers: { Authorization: `Bearer ${global1.token}` } })).data;
export const rupees = n => `${Number(n) < 0 ? '-' : ''}₹ ${money(Math.abs(Number(n) || 0))}`, theme = themes.desk;
export const nice = d => (d ? new Date(`${String(d).slice(0, 10)}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
export const NATURE = { Asset: '#2563eb', Liability: '#d97706', 'Capital Fund': '#7c3aed', Income: '#059669', Expenditure: '#db2777' };
const drcr = n => `${money(Math.abs(n))} ${n < 0 ? 'Cr' : 'Dr'}`, noTotalStyle = { fontVariantNumeric: 'tabular-nums' };
export const many = (n, one, more = `${one}s`) => `${fmt(n)} ${n === 1 ? one : more}`;
// The site's older global styles centre table cells and draw dark lines; amounts are aligned right by column number.
const line = '1px solid #eef1f6 !important';
export const DeskTable = ({ right = [], ...p }) => <Box sx={{ '& td, & th': { textAlign: 'left !important', border: '0 !important', borderBottom: line }, ...Object.fromEntries(right.map(i => [`& td:nth-of-type(${i + 1}), & th:nth-of-type(${i + 1})`, { textAlign: 'right !important', fontVariantNumeric: 'tabular-nums' }])) }}><SimpleTable {...p} /></Box>;
export const Tool = ({ icon, children, ...p }) => <Button size="small" startIcon={icon} {...p} sx={{ fontWeight: 700, borderRadius: '10px', px: 1.5, border: '1px solid', borderColor: alpha(theme.main, 0.35), ...p.sx }}>{children}</Button>;

// Loads once when opened and again when the inputs change; a slower, older answer is ignored.
export function useFetch(fn, deps) {
  const [state, setState] = useState({ data: null, error: '', loading: true }), seq = useRef(0);
  const run = useCallback(fn, deps); // eslint-disable-line react-hooks/exhaustive-deps
  const reload = useCallback(async () => { const n = ++seq.current; setState(s => ({ ...s, loading: true, error: '' })); try { const data = await run(); if (n === seq.current) setState({ data, error: '', loading: false }); } catch (e) { if (n === seq.current) setState(s => ({ ...s, error: errorText(e), loading: false })); } }, [run]);
  useEffect(() => { const s = seq; reload(); return () => { s.current++; }; }, [reload]);
  return { ...state, reload };
}

export function VoucherPopup({ id, onClose }) {
  const { data: v, error } = useFetch(() => call(`/voucher/${id}`), [id]);
  return <Popup title={v ? `${v.vouchertype} ${v.voucherno}` : 'Voucher'} note={v ? `${nice(v.date)} · Financial year ${v.financialyear}` : 'Loading'} icon={ReceiptLongOutlined} color="#7c3aed" maxWidth="md" onClose={onClose}>
    {error && <Alert severity="error">{error}</Alert>}{!v && !error && <LinearProgress />}
    {v && <Stack spacing={2}>
      <Stack direction="row" gap={1} flexWrap="wrap"><Pill color="#7c3aed" label={rupees(v.amount)} />{v.reference && <Pill color="#2563eb" label={`Reference ${v.reference}`} />}{v.source === 'fees' && <Pill color="#0f766e" label="From fee posting" />}{v.reversedby && <Pill color="#dc2626" label={`Reversed by ${v.reversedby}`} />}{v.reversalof && <Pill color="#d97706" label={`Reverses ${v.reversalof}`} />}</Stack>
      {v.narration && <Typography>{v.narration}</Typography>}
      <DeskTable right={[4, 5]} head={['Account', 'Party', 'Cost centre', 'Programme', 'Debit', 'Credit']} rows={v.lines.map((l, i) => ({ key: i, cells: [`${l.accountname || l.account} (${l.account})`, l.party, l.costcentre, l.program, l.debit ? money(l.debit) : '', l.credit ? money(l.credit) : ''] }))} />
      <Typography variant="caption" color="text.secondary">Entered by {v.createdBy || 'not recorded'}</Typography>
    </Stack>}
  </Popup>;
}
export function LedgerPopup({ account, period, onVoucher, onClose }) {
  const { data, error } = useFetch(() => call('/ledger', { account, financialyear: period.financialyear, from: period.from, to: period.to }), [account, period]);
  const rows = data?.rows || [], cols = [['date', 'Date'], ['voucherno', 'Voucher'], ['vouchertype', 'Type'], ['narration', 'Narration'], ['party', 'Party'], ['debit', 'Debit'], ['credit', 'Credit'], ['balance', 'Balance']];
  const title = data ? `${data.account.name} (${data.account.code})` : 'Ledger';
  return <Popup title={title} note={`${nice(period.from)} to ${nice(period.to)}`} icon={MenuBookOutlined} color="#2563eb" maxWidth="lg" onClose={onClose} actions={data && <><Button startIcon={<Download />} disabled={!rows.length} onClick={() => exportExcel(`ledger-${data.account.code}`, rows.map(r => Object.fromEntries(cols.map(([k, l]) => [l, r[k]]))))}>Excel</Button><Button startIcon={<Print />} disabled={!rows.length} onClick={() => printReport(title, `${period.from} to ${period.to}`, cols.map(([field, headerName]) => ({ field, headerName, type: ['debit', 'credit', 'balance'].includes(field) ? 'number' : '', money: ['debit', 'credit', 'balance'].includes(field) })), rows, [{ label: 'Opening', value: drcr(data.opening) }, { label: 'Closing', value: drcr(data.closing) }])}>Print</Button><Button onClick={onClose}>Close</Button></>}>
    {error && <Alert severity="error">{error}</Alert>}{!data && !error && <LinearProgress />}
    {data && <Stack spacing={2}>
      <Stack direction="row" gap={1} flexWrap="wrap"><Pill color={NATURE[data.account.nature] || '#475569'} label={data.account.nature} /><Pill color="#475569" label={`Opening ${drcr(data.opening)}`} /><Pill color="#2563eb" label={`Closing ${drcr(data.closing)}`} /><Pill color="#475569" label={many(rows.length, 'entry', 'entries')} /></Stack>
      {rows.length ? <><DeskTable right={[5, 6, 7]} height={440} head={cols.map(c => c[1])} rows={rows.slice(0, 500).map(r => ({ key: r.id, cells: [nice(r.date), <Button size="small" onClick={() => onVoucher(r.voucherid)} sx={{ fontWeight: 700, p: 0, minWidth: 0 }}>{r.voucherno}</Button>, r.vouchertype, r.narration, r.party, r.debit ? money(r.debit) : '', r.credit ? money(r.credit) : '', drcr(r.balance)] }))} />{rows.length > 500 && <Typography variant="caption">First 500 entries are shown. Excel and print have all {rows.length}.</Typography>}</> : <Alert severity="info">No entries in this period.</Alert>}
    </Stack>}
  </Popup>;
}

/* ---------- two-sided statements ---------- */
const DEBIT = [['Debit', 'Debit (Dr)', '#db2777'], ['Credit', 'Credit (Cr)', '#059669']];
export const SIDES = {
  'balance-sheet': [['Liabilities and Capital Fund', 'Liabilities and capital fund', '#d97706'], ['Assets', 'Assets', '#2563eb']], 'trading-account': DEBIT, 'profit-loss': DEBIT,
  'income-expenditure': [['Expenditure', 'Expenditure', '#db2777'], ['Income', 'Income', '#059669']], 'receipts-payments': [['Receipts', 'Receipts', '#059669'], ['Payments', 'Payments', '#db2777']]
};
export function sidesOf(view, rows) {
  return SIDES[view].map(([key, label, color]) => {
    const groups = new Map(); for (const r of rows.filter(x => x.side === key)) { const g = r.group || 'Accounts'; groups.set(g, [...(groups.get(g) || []), r]); }
    const list = [...groups].map(([name, items]) => ({ name, items, total: items.reduce((t, r) => t + Number(r.amount || 0), 0) })); return { key, label, color, groups: list, total: list.reduce((t, g) => t + g.total, 0) };
  });
}
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const statementHtml = (title, period, sides) => `<!doctype html><html><head><title>${esc(title)}</title><style>body{font-family:Inter,Arial,sans-serif;margin:28px;color:#0f172a}h1{font-size:22px;margin:0;text-align:center}p{color:#64748b;text-align:center;margin:4px 0 18px}.s{display:grid;grid-template-columns:1fr 1fr;border:1px solid #334155}.s>div{display:flex;flex-direction:column}.s>div+div{border-left:1px solid #334155}table{border-collapse:collapse;width:100%;font-size:12px}td,th{padding:6px 10px;text-align:left}th{background:#f1f5f9;border-bottom:1px solid #334155}td.n,th.n{text-align:right;font-variant-numeric:tabular-nums}.g td{font-weight:700;padding-top:12px}.i td:first-child{padding-left:22px}.t{margin-top:auto;border-top:1px solid #334155;font-weight:800;display:flex;justify-content:space-between;padding:8px 10px;font-size:13px}@media print{button{display:none}}</style></head><body><button onclick="window.print()">Print</button><h1>${esc(title)}</h1><p>${esc(nice(period.from))} to ${esc(nice(period.to))}</p><div class="s">${sides.map(s => `<div><table><tr><th>${esc(s.label)}</th><th class="n">Amount (Rs)</th></tr>${s.groups.map(g => `<tr class="g"><td>${esc(g.name)}</td><td class="n">${money(g.total)}</td></tr>${g.items.map(r => `<tr class="i"><td>${esc(r.account)}</td><td class="n">${money(r.amount)}</td></tr>`).join('')}`).join('')}</table><div class="t"><span>Total</span><span>${money(s.total)}</span></div></div>`).join('')}</div></body></html>`;

const Side = memo(function Side({ side, onAccount }) {
  return <Box sx={{ ...surface, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
    <Stack direction="row" justifyContent="space-between" sx={{ px: 2.5, py: 1.75, bgcolor: alpha(side.color, 0.09), borderBottom: '1px solid', borderColor: alpha(side.color, 0.25) }}><Heading size={16}>{side.label}</Heading><Typography variant="caption" sx={{ alignSelf: 'center', fontWeight: 700 }}>Amount (₹)</Typography></Stack>
    <Box sx={{ p: 1.25, flex: 1 }}>{!side.groups.length && <Typography color="text.secondary" sx={{ p: 2 }}>No amounts.</Typography>}
      {side.groups.map(g => <Box key={g.name} sx={{ mb: 1 }}>
        <Stack direction="row" justifyContent="space-between" gap={2} sx={{ px: 1.25, py: 0.75 }}><Typography sx={{ fontWeight: 800, color: side.color }}>{g.name}</Typography><Typography sx={{ fontWeight: 800, ...noTotalStyle }}>{money(g.total)}</Typography></Stack>
        {g.items.map(r => { const content = <><Typography component="span" sx={{ flex: 1, textAlign: 'left', fontSize: 14, fontWeight: r.balancing ? 700 : 400 }}>{r.account}{r.schedule ? <Typography component="span" variant="caption" color="text.secondary"> · Schedule {r.schedule}</Typography> : null}</Typography><Typography component="span" sx={{ fontSize: 14, ...noTotalStyle, color: r.amount < 0 ? '#dc2626' : 'inherit' }}>{money(r.amount)}</Typography></>, sx = { display: 'flex', width: '100%', gap: 2, pl: 3, pr: 1.25, py: 0.6, borderRadius: '8px' };
          return r.code ? <ButtonBase key={r.id} aria-label={`Open ledger ${r.account}`} onClick={() => onAccount(r.code)} sx={{ ...sx, '&:hover': { bgcolor: alpha(side.color, 0.07) } }}>{content}</ButtonBase> : <Box key={r.id} sx={sx}>{content}</Box>; })}
      </Box>)}
    </Box>
    <Stack direction="row" justifyContent="space-between" sx={{ px: 2.5, py: 1.75, borderTop: '2px solid', borderColor: side.color }}><Heading size={16}>Total</Heading><Heading size={16} sx={noTotalStyle}>{rupees(side.total)}</Heading></Stack>
  </Box>;
});
const Schedules = memo(function Schedules({ rows, onAccount }) {
  const list = useMemo(() => { const m = new Map(); for (const r of rows) m.set(r.schedule, [...(m.get(r.schedule) || []), r]); return [...m]; }, [rows]);
  return <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(auto-fill, minmax(400px, 1fr))' }, gap: 2, alignItems: 'start' }}>{list.map(([name, items]) => { const color = NATURE[items[0].nature] || '#475569', one = items.every(i => i.nature === items[0].nature);
    return <Box key={name} sx={{ ...surface, overflow: 'hidden' }}><Stack direction="row" gap={1} alignItems="center" sx={{ px: 2, py: 1.5, bgcolor: alpha(color, 0.08) }}><Box sx={{ flex: 1 }}><Heading size={16}>{name === 'Unscheduled' ? 'No schedule given' : `Schedule ${name}`}</Heading><Typography variant="caption" color="text.secondary">{[...new Set(items.map(i => i.group))].join(', ')}</Typography></Box>{one && <Heading size={16} sx={{ color }}>{rupees(items.reduce((t, i) => t + i.amount, 0))}</Heading>}</Stack>
      <Box sx={{ p: 1 }}>{items.map(i => <ButtonBase key={i.id} onClick={() => onAccount(i.code)} aria-label={`Open ledger ${i.account}`} sx={{ display: 'flex', width: '100%', gap: 2, px: 1.25, py: 0.75, borderRadius: '8px', '&:hover': { bgcolor: alpha(color, 0.07) } }}><Typography sx={{ flex: 1, textAlign: 'left', fontSize: 14 }}>{i.account} <Typography component="span" variant="caption" color="text.secondary">{i.code}{one ? '' : ` · ${i.nature}`}</Typography></Typography><Typography sx={{ fontSize: 14, ...noTotalStyle }}>{money(i.amount)}</Typography></ButtonBase>)}</Box></Box>; })}</Box>;
});

function useReport(view, fy) {
  const [state, setState] = useState({ data: null, busy: true, error: '' }), seq = useRef(0);
  const load = useCallback(async f => { const n = ++seq.current; setState(s => ({ ...s, busy: true, error: '' })); try { const data = await api('fa', view, '/report', f); if (n === seq.current) setState({ data, busy: false, error: '' }); } catch (e) { if (n === seq.current) setState(s => ({ ...s, busy: false, error: errorText(e) })); } }, [view]);
  useEffect(() => { load({ financialyear: fy }); }, [load, fy]); return { ...state, load };
}
const yearsFirst = (fy, years) => ({ financialyears: [fy, ...years.filter(y => y !== fy)] }), NONE = [];
export function StatementView({ view, title, fy, years, onAccount }) {
  const { data, busy, error, load } = useReport(view, fy), options = useMemo(() => yearsFirst(fy, years), [fy, years]), [blocked, setBlocked] = useState(false);
  const schedules = view === 'schedule-statements', rows = data?.rows || NONE, sides = useMemo(() => (schedules ? NONE : sidesOf(view, rows)), [view, rows, schedules]), open = useCallback(code => onAccount(code, data.period), [onAccount, data]);
  const print = () => { if (schedules) return setBlocked(!printReport(title, `${data.period.from} to ${data.period.to}`, data.columns, rows, [])); const w = window.open('', '_blank', 'width=1100,height=800'); setBlocked(!w); if (w) { w.document.write(statementHtml(title, data.period, sides)); w.document.close(); } return null; };
  return <Stack spacing={2}>
    <ReportFilters options={options} busy={busy} onLoad={load} theme={theme} />
    {busy && <LinearProgress sx={{ borderRadius: 2 }} />}{error && <Alert severity="error">{error}</Alert>}{blocked && <Alert severity="warning">Allow pop-ups to open the print view.</Alert>}
    {data && <><Stack direction={{ xs: 'column', md: 'row' }} gap={1.5} alignItems={{ md: 'center' }}><Box sx={{ flex: 1 }}><Heading size={22}>{title}</Heading><Typography color="text.secondary">{view === 'balance-sheet' ? `As at ${nice(data.period.to)}` : `${nice(data.period.from)} to ${nice(data.period.to)}`}. Click an account to see its ledger.</Typography></Box>
      <Tool icon={<Print />} onClick={print} disabled={!rows.length}>Print</Tool><Tool icon={<Download />} disabled={!rows.length} onClick={() => exportExcel(view, rows.map(r => Object.fromEntries(data.columns.map(c => [c.headerName, r[c.field] ?? '']))))}>Excel</Tool></Stack>
      <Stack direction="row" gap={1.5} flexWrap="wrap">{data.totals.map(t => <Box key={t.label} sx={{ ...surface, px: 2.25, py: 1.5, flex: '1 1 200px' }}><Typography variant="body2" color="text.secondary">{t.label}</Typography><Heading size={21} sx={{ color: t.value < 0 ? '#dc2626' : theme.main }}>{t.currency ? rupees(t.value) : t.value}</Heading></Box>)}</Stack>
      {data.notes.map(n => <Alert key={n} severity="warning" sx={{ borderRadius: '12px' }}>{n}</Alert>)}
      {!rows.length ? <EmptyState theme={theme} title="No amounts in this period" hint="Choose another financial year, or enter vouchers first." /> : schedules ? <Schedules rows={rows} onAccount={open} /> : <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' }, gap: 2 }}>{sides.map(s => <Side key={s.key} side={s} onAccount={open} />)}</Box>}
    </>}
  </Stack>;
}

/* ---------- chart of accounts ---------- */
const AccountRows = memo(function AccountRows({ groups, onAccount }) {
  const grid = { display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'minmax(220px, 2fr) repeat(4, minmax(100px, 1fr)) 70px' }, gap: 1.5, px: 2, width: '100%', alignItems: 'center' };
  return <Stack spacing={1.5}>{groups.map(([key, items]) => { const color = NATURE[items[0].nature]; return <Box key={key} sx={{ ...surface, overflow: 'hidden' }}>
    <Stack direction="row" gap={1} alignItems="center" sx={{ px: 2, py: 1.25, bgcolor: alpha(color, 0.07) }}><Heading size={15} sx={{ flex: 1 }}>{items[0].group}</Heading><Chip size="small" label={items[0].nature} sx={{ bgcolor: alpha(color, 0.13), color, fontWeight: 700 }} /><Heading size={15} sx={{ color }}>{rupees(items.reduce((t, i) => t + i.balance, 0))}</Heading></Stack>
    <Box sx={{ ...grid, py: 0.75, display: { xs: 'none', md: 'grid' }, color: '#64748b' }}>{['Account', 'Opening', 'Debit', 'Credit', 'Closing', 'Entries'].map((h, i) => <Typography key={h} variant="caption" sx={{ fontWeight: 700, textAlign: i ? 'right' : 'left' }}>{h}</Typography>)}</Box>
    {items.map(r => <ButtonBase key={r.id} onClick={() => onAccount(r.code)} aria-label={`Open ledger ${r.account}`} sx={{ ...grid, py: 1, borderTop: '1px solid #f1f5f9', textAlign: 'left', '&:hover': { bgcolor: alpha(color, 0.05) } }}><Box sx={{ opacity: r.active === 'No' ? 0.55 : 1 }}><Typography sx={{ fontWeight: 700, fontSize: 14 }}>{r.account}</Typography><Typography variant="caption" color="text.secondary">{r.code}{r.schedule ? ` · Schedule ${r.schedule}` : ''}{r.active === 'No' ? ' · Inactive' : ''}</Typography></Box>
      {[`${money(r.opening)} ${r.openingdrcr}`, money(r.debit), money(r.credit), `${money(r.closing)} ${r.drcr}`, r.entries].map((v, i) => <Typography key={i} sx={{ fontSize: 13.5, textAlign: 'right', fontWeight: i === 3 ? 800 : 400, ...noTotalStyle }}>{v}</Typography>)}</ButtonBase>)}
  </Box>; })}</Stack>;
});
export function ChartExplorer({ fy, years, onAccount, onManage }) {
  const { data, busy, error, load } = useReport('chart-accounts', fy), options = useMemo(() => yearsFirst(fy, years), [fy, years]), [nature, setNature] = useState(''), [q, setQ] = useState('');
  const rows = data?.rows || NONE, shown = useMemo(() => rows.filter(r => (!nature || r.nature === nature) && (!q || [r.code, r.account, r.group, r.schedule].some(v => String(v).toLowerCase().includes(q)))), [rows, nature, q]);
  const groups = useMemo(() => { const m = new Map(); for (const r of shown) { const k = `${r.nature}|${r.group}`; m.set(k, [...(m.get(k) || []), r]); } return [...m]; }, [shown]), open = useCallback(code => onAccount(code, data.period), [onAccount, data]);
  return <Stack spacing={2}>
    <ReportFilters options={options} busy={busy} onLoad={load} theme={theme} />{busy && <LinearProgress sx={{ borderRadius: 2 }} />}{error && <Alert severity="error">{error}</Alert>}
    {data && <><Box role="group" aria-label="Nature" sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(5, 1fr)' }, gap: 1.5 }}>{Object.entries(NATURE).map(([n, color]) => { const list = rows.filter(r => r.nature === n), on = nature === n; return <ButtonBase key={n} aria-pressed={on} onClick={() => setNature(on ? '' : n)} sx={{ display: 'block', textAlign: 'left', p: 2, borderRadius: '18px', border: '1px solid', borderColor: on ? color : '#e6eaf2', bgcolor: on ? alpha(color, 0.1) : '#fff' }}><Typography variant="body2" sx={{ fontWeight: 700, color }}>{n}</Typography><Heading size={19}>{rupees(list.reduce((t, r) => t + r.balance, 0))}</Heading><Typography variant="caption" color="text.secondary">{many(list.length, 'account')}</Typography></ButtonBase>; })}</Box>
      <Stack direction="row" gap={1.25} alignItems="center" flexWrap="wrap" sx={{ ...surface, p: 1.5 }}><SearchBox label="Search account, code, group or schedule" onSearch={setQ} /><Box sx={{ flex: 1 }} /><Tool icon={<Print />} disabled={!shown.length} onClick={() => printReport('Chart of accounts', `${data.period.from} to ${data.period.to}`, data.columns, shown)}>Print</Tool><Tool icon={<Download />} disabled={!shown.length} onClick={() => exportExcel('chart-of-accounts', shown.map(r => ({ Nature: r.nature, Group: r.group, Schedule: r.schedule, Code: r.code, Account: r.account, Opening: r.opening, 'Opening Dr / Cr': r.openingdrcr, Debit: r.debit, Credit: r.credit, Closing: r.closing, 'Closing Dr / Cr': r.drcr, Entries: r.entries })))}>Excel</Tool><Button variant="contained" startIcon={<AccountTreeOutlined />} onClick={onManage} sx={{ borderRadius: '10px', bgcolor: theme.main }}>Add or edit accounts</Button></Stack>
      {groups.length ? <AccountRows groups={groups} onAccount={open} /> : <EmptyState icon={FactCheckOutlined} theme={theme} title="No accounts found" hint={rows.length ? 'Clear the search or the nature filter.' : 'Add your chart of accounts, or upload it from Excel.'} />}
    </>}
  </Stack>;
}
