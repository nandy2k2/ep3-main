import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Alert, Avatar, Box, Button, ButtonBase, Checkbox, FormControlLabel, LinearProgress, MenuItem, Radio, Skeleton, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { AccountBalanceOutlined, AutoAwesomeOutlined, BarChartOutlined, DeleteOutline, DescriptionOutlined, ErrorOutline, OpenInNew, PaymentsOutlined, PlayArrowRounded, ReceiptLongOutlined, SavingsOutlined, ShoppingCartOutlined, StorageOutlined, TaskAltOutlined, TrendingUpOutlined, TuneOutlined, VerifiedOutlined } from '@mui/icons-material';
import ep1 from '../api/ep1';
import global1 from './global1';
import MenuPageShell from './MenuPageShell';
import { Cancel, card, colors, Empty, errorText, Hero, heroButtonSx, inputSx, Modal, Pill, rupees, solidSx, Tiles } from './AyurvedaExamUi';
import { box, Heading, Num, Progress, whole } from './FinanceDummyDataPage';

// Settings > GST data generator (/settings-gst-data-generator). colid comes from the login token on the server.
const api = async (path, data) => (await ep1({ url: `/api/v2/gst-data-generator${path}`, method: data === undefined ? 'get' : 'post', data, headers: { Authorization: 'Bearer ' + global1.token } })).data;
const OUT = 'Leave out', NEW = '__new', wholeRupees = n => rupees(Math.round(n)).replace(/\s/g, '');
export const hsnError = r => (r.treatment === OUT || /^\d{4,8}$/.test(r.hsn.trim()) ? '' : '4 to 8 numbers');
export const mustConfirm = own => own.records > 0 || own.journals > 0;
export function formErrors(form, info, rows) {
  const e = {}, put = (k, v) => { if (v) e[k] = v; };
  put('financialyear', info.years.list.includes(form.financialyear) ? '' : 'Choose the financial year'); put('institution', form.institution ? '' : 'Choose the institution'); put('statecode', info.states.some(s => s.code === form.statecode) ? '' : 'Choose the state');
  if (form.source === 'sample') put('permonth', whole(form.permonth, info.limit.permonth));
  else if (!rows) put('accounts', 'Wait until the accounts are loaded');
  else {
    const used = rows.filter(r => r.treatment !== OUT), bad = used.filter(hsnError).length, lines = used.reduce((t, r) => t + r.lines, 0);
    put('accounts', !rows.length ? 'There are no income or expense vouchers in this year' : !used.length ? 'Choose a GST treatment for at least one account' : bad ? `Enter the HSN or SAC of ${bad} account${bad === 1 ? '' : 's'}` : lines > info.limit.lines ? `${lines} entries are too many. Leave out some accounts, the limit is ${info.limit.lines}` : '');
  }
  if (mustConfirm(info.own) && !form.acknowledge) e.acknowledge = 'Tick this box to go on';
  return e;
}
const payload = (f, rows) => ({ source: f.source, financialyear: f.financialyear, institution: f.institution === NEW ? '' : f.institution, statecode: f.statecode, acknowledge: f.acknowledge, ...(f.source === 'sample' ? { permonth: Number(f.permonth) } : { inclusive: f.inclusive === 'yes', extras: f.extras, choices: rows.map(r => ({ code: r.code, treatment: r.treatment, hsn: r.hsn.trim(), itc: r.itc })) }) });

const Source = ({ on, title, text, icon: Icon, color, onClick, note }) => <ButtonBase role="radio" aria-checked={on} aria-label={title} onClick={onClick} sx={{ ...card(color), p: 2.5, textAlign: 'left', alignItems: 'flex-start', justifyContent: 'flex-start', gap: 2, borderWidth: 2, borderColor: on ? color : 'divider', bgcolor: on ? alpha(color, 0.05) : 'background.paper' }}>
  <Avatar variant="rounded" sx={{ width: 48, height: 48, borderRadius: '14px', bgcolor: on ? color : alpha(color, 0.1), color: on ? '#fff' : color }}><Icon /></Avatar>
  <Box sx={{ flex: 1, minWidth: 0 }}><Typography sx={{ fontWeight: 800, fontSize: 17 }}>{title}</Typography><Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>{text}</Typography><Pill label={note} color={color} /></Box><Radio checked={on} tabIndex={-1} sx={{ p: 0, '&.Mui-checked': { color } }} /></ButtonBase>;
const Pick = ({ label, value, onChange, error, hint, children, ...p }) => <TextField select fullWidth size="small" label={label} value={value} onChange={e => onChange(e.target.value)} error={!!error} helperText={error || hint} sx={inputSx} {...p}>{children}</TextField>;

// The app's own table style centres cells and turns them blue.
const plainCells = { '& td, & th': { textAlign: 'left !important', color: '#0f172a !important', borderTop: '0 !important', borderBottom: '1px solid #e2e8f0 !important' }, '& td:nth-of-type(2), & th:nth-of-type(2)': { textAlign: 'right !important' }, '& tbody tr:last-of-type td': { borderBottom: '0 !important' }, '& .MuiSelect-select': { textAlign: 'left' } };
// One account: only the changed row is drawn again.
const AccountRow = memo(function AccountRow({ r, treatments, itc, onChange, show }) {
  const out = r.treatment === OUT, bad = show ? hsnError(r) : '', cell = { fontSize: 13.5, py: 1, opacity: out ? 0.6 : 1 }, small = { ...inputSx, m: 0 };
  return <TableRow hover>
    <TableCell sx={{ ...cell, minWidth: 190 }}><Typography sx={{ fontWeight: 700, fontSize: 14 }}>{r.name}</Typography><Typography variant="caption" color="text.secondary">{r.code}{r.group ? `, ${r.group}` : ''}</Typography></TableCell>
    <TableCell align="right" sx={{ ...cell, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>{wholeRupees(r.amount)}<Typography variant="caption" color="text.secondary" component="div">{r.lines} {r.lines === 1 ? 'line' : 'lines'}</Typography></TableCell>
    <TableCell sx={{ py: 1 }}><TextField select size="small" value={r.treatment} onChange={e => onChange(r.code, { treatment: e.target.value })} inputProps={{ 'aria-label': `GST treatment of ${r.name}` }} sx={{ ...small, width: 185 }}>{treatments.filter(t => r.direction === 'Purchase' || !t.startsWith('Reverse')).map(t => <MenuItem key={t} value={t}>{t}</MenuItem>)}</TextField></TableCell>
    <TableCell sx={{ py: 1 }}><TextField size="small" value={out ? '' : r.hsn} disabled={out} onChange={e => onChange(r.code, { hsn: e.target.value.replace(/\D/g, '') })} error={!!bad} helperText={bad} inputProps={{ 'aria-label': `HSN or SAC of ${r.name}`, maxLength: 8, inputMode: 'numeric' }} sx={{ ...small, width: 120 }} /></TableCell>
    {r.direction === 'Purchase' && <TableCell sx={{ py: 1 }}><TextField select size="small" value={r.itc} disabled={!/\d%/.test(r.treatment)} onChange={e => onChange(r.code, { itc: e.target.value })} inputProps={{ 'aria-label': `Input credit of ${r.name}` }} sx={{ ...small, width: 130 }}>{itc.map(t => <MenuItem key={t} value={t}>{t}</MenuItem>)}</TextField></TableCell>}
  </TableRow>;
});
function Accounts({ title, note, color, icon, rows, info, onChange, show }) {
  const used = rows.filter(r => r.treatment !== OUT); if (!rows.length) return null;
  return <Box sx={{ mb: 2.5 }}><Stack direction="row" alignItems="center" gap={1} sx={{ mb: 1 }} flexWrap="wrap">{icon}<Typography sx={{ fontWeight: 800 }}>{title}</Typography><Typography variant="body2" color="text.secondary" sx={{ flex: 1 }}>{note}</Typography><Pill label={`${used.length} of ${rows.length} used`} color={color} /></Stack>
    <TableContainer sx={{ border: '1px solid', borderColor: 'divider', borderRadius: '14px', maxHeight: 420, ...plainCells }}><Table size="small" stickyHeader><TableHead><TableRow>{['Account', 'Amount', 'GST treatment', 'HSN / SAC', ...(rows[0].direction === 'Purchase' ? ['Input credit'] : [])].map((h, i) => <TableCell key={h} align={i === 1 ? 'right' : 'left'} sx={{ fontWeight: 800, bgcolor: '#f8fafc', color: '#1e293b', whiteSpace: 'nowrap' }}>{h}</TableCell>)}</TableRow></TableHead><TableBody>{rows.map(r => <AccountRow key={r.code} r={r} treatments={info.treatments} itc={info.itc} onChange={onChange} show={show} />)}</TableBody></Table></TableContainer></Box>;
}

// The form keeps its own state, so typing does not redraw the page around it.
const Setup = memo(function Setup({ info, busy, onStart }) {
  const [form, setForm] = useState({ source: 'sample', financialyear: info.years.suggested, institution: info.institutions[0] || NEW, statecode: info.statecode, permonth: '12', inclusive: 'yes', extras: true, acknowledge: false });
  const [touched, setTouched] = useState(false), [rows, setRows] = useState(null), [failed, setFailed] = useState(''), turn = useRef(0);
  const set = patch => setForm(f => ({ ...f, ...patch })), fromAccounts = form.source === 'accounts', errors = formErrors(form, info, rows), err = k => (touched ? errors[k] : '');
  const load = useCallback(async financialyear => { const now = ++turn.current; setRows(null); setFailed(''); try { const d = await api('/accounts', { financialyear }); if (now === turn.current) setRows(d.accounts); } catch (e) { if (now === turn.current) setFailed(errorText(e)); } }, []);
  useEffect(() => { const last = turn; if (fromAccounts) load(form.financialyear); return () => { last.current++; }; }, [fromAccounts, form.financialyear, load]);
  const change = useCallback((code, patch) => setRows(list => list.map(r => (r.code === code ? { ...r, ...patch } : r))), []);
  const sales = useMemo(() => (rows || []).filter(r => r.direction === 'Sales'), [rows]), purchases = useMemo(() => (rows || []).filter(r => r.direction === 'Purchase'), [rows]);
  const go = () => { setTouched(true); if (!Object.keys(errors).length) onStart(payload(form, rows)); };
  return <>
    <Box role="radiogroup" aria-label="Where the data comes from" sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2.5, mb: 3 }}>
      <Source on={!fromAccounts} onClick={() => set({ source: 'sample' })} title="Sample figures" text="Made-up sales and purchases of every kind, for training and demonstration." note="Nothing needed first" icon={AutoAwesomeOutlined} color={colors.violet} />
      <Source on={fromAccounts} onClick={() => set({ source: 'accounts' })} title="From Financial Accounting" text="Your income vouchers become sales, and your expense vouchers become purchases." note={`${info.vouchers[form.financialyear] || 0} vouchers in ${form.financialyear}`} icon={AccountBalanceOutlined} color={colors.blue} />
    </Box>
    <Box sx={box}><Heading icon={TuneOutlined} note="The data gets its own made-up GSTIN, so your own GST registration is not used">Year and registration</Heading>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(4, 1fr)' }, gap: 2 }}>
        <Pick label="Financial year *" value={form.financialyear} onChange={v => set({ financialyear: v })} error={err('financialyear')} hint="Entries are dated up to today">{info.years.list.map(y => <MenuItem key={y} value={y}>{y}</MenuItem>)}</Pick>
        <Pick label="Institution *" value={form.institution} onChange={v => set({ institution: v })} error={err('institution')} hint="From Institution master">{[...info.institutions.map(n => <MenuItem key={n} value={n}>{n}</MenuItem>), <MenuItem key={NEW} value={NEW}>Make a new dummy institution</MenuItem>]}</Pick>
        <Pick label="State *" value={form.statecode} onChange={v => set({ statecode: v })} error={err('statecode')} hint="Decides IGST, or CGST and SGST">{info.states.map(s => <MenuItem key={s.code} value={s.code}>{s.name} ({s.code})</MenuItem>)}</Pick>
        {fromAccounts ? <Pick label="Voucher amounts *" value={form.inclusive} onChange={v => set({ inclusive: v })} hint="How GST is worked out"><MenuItem value="yes">Include GST</MenuItem><MenuItem value="no">Are before GST</MenuItem></Pick>
          : <Num label="Entries for each month *" value={form.permonth} onChange={v => set({ permonth: v })} error={err('permonth')} hint={`${info.limit.permonth[0]} to ${info.limit.permonth[1]}`} />}
      </Box>
      {fromAccounts && <FormControlLabel sx={{ mt: 1.5, alignItems: 'flex-start' }} control={<Checkbox checked={form.extras} onChange={e => set({ extras: e.target.checked })} sx={{ pt: 0.25 }} />} label={<><Typography sx={{ fontWeight: 700 }}>Add sample entries for what the vouchers do not have</Typography><Typography variant="body2" color="text.secondary">Such as exports, reverse charge, credit notes and ITC reversals. Then every GST report has data.</Typography></>} />}
    </Box>
    {fromAccounts && <Box sx={{ ...box, ...card(colors.blue, false) }}><Heading icon={ReceiptLongOutlined} color={colors.blue} note="Suggested from the account names. Check them and change what is wrong; this is not tax advice.">GST treatment of each account</Heading>
      {failed ? <Alert severity="error" action={<Button color="inherit" onClick={() => load(form.financialyear)}>Try again</Button>}>{failed}</Alert> : !rows ? <><LinearProgress sx={{ borderRadius: 4, mb: 2 }} /><Skeleton variant="rounded" height={180} /></> : !rows.length ? <Empty icon={AccountBalanceOutlined} title={`No income or expense vouchers in ${form.financialyear}`} text="Choose the other year, add vouchers in Financial Accounting > Voucher entry, or use Sample figures." />
        : <><Accounts title="Sales" note="Income accounts" color={colors.green} icon={<TrendingUpOutlined sx={{ color: colors.green }} />} rows={sales} info={info} onChange={change} show={touched} /><Accounts title="Purchases" note="Expense accounts and additions to fixed assets" color={colors.amber} icon={<ShoppingCartOutlined sx={{ color: colors.amber }} />} rows={purchases} info={info} onChange={change} show={touched} /><Typography variant="body2" color="text.secondary">A party without a GSTIN in Party master gets a made-up one for taxable purchases.</Typography></>}
      {err('accounts') && <Typography role="alert" variant="body2" sx={{ color: colors.red, mt: 1 }}>{errors.accounts}</Typography>}
    </Box>}
    <Box sx={box}>
      <Alert severity="info" sx={{ borderRadius: '12px', mb: mustConfirm(info.own) ? 1.5 : 0 }}>For practice only: the GSTIN, statements, challans and return numbers are made up, so do not file a return from them. Nothing is sent to the GST portal, and your vouchers are not changed.</Alert>
      {mustConfirm(info.own) && <><Alert severity="warning" sx={{ borderRadius: '12px', mb: 1 }}>You already have {info.own.records} GST records and {info.own.journals} ledger lines. GST reports and the older ledger reports will include the generated figures too, until you delete them.</Alert><FormControlLabel control={<Checkbox checked={form.acknowledge} onChange={e => set({ acknowledge: e.target.checked })} />} label="I understand that generated figures will be added to our data" />{err('acknowledge') && <Typography role="alert" variant="body2" sx={{ color: colors.red, ml: 4 }}>{errors.acknowledge}</Typography>}</>}
      <Stack direction="row" justifyContent="flex-end" alignItems="center" gap={2} sx={{ mt: 2 }}>{touched && Object.keys(errors).length > 0 && <Typography variant="body2" sx={{ color: colors.red }}>Correct the marked fields first</Typography>}<Button variant="contained" size="large" startIcon={<AutoAwesomeOutlined />} disabled={busy} onClick={go} sx={solidSx}>{busy ? 'Starting…' : 'Generate GST data'}</Button></Stack>
    </Box>
  </>;
});

const monthName = p => new Date(`${p}-01T00:00:00`).toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
const Bars = memo(function Bars({ months }) {
  const most = Math.max(1, ...months.flatMap(m => [m.output, m.credit])), series = [['Output tax', 'output', colors.blue], ['Input credit', 'credit', colors.amber]];
  return <><Stack direction="row" gap={2.5} sx={{ mb: 1.5 }}>{series.map(([label, , color]) => <Stack key={label} direction="row" gap={0.75} alignItems="center"><Box sx={{ width: 11, height: 11, borderRadius: '3px', bgcolor: color }} /><Typography variant="caption">{label}</Typography></Stack>)}</Stack>
    <Stack gap={1.1}>{months.map(m => <Stack key={m.period} direction="row" gap={1.5} alignItems="center"><Typography variant="caption" color="text.secondary" sx={{ width: 48 }}>{monthName(m.period)}</Typography><Box sx={{ flex: 1 }}>{series.map(([label, k, color]) => <Tooltip key={k} title={`${label}, ${monthName(m.period)}: ${wholeRupees(m[k])}`}><Stack direction="row" alignItems="center" gap={1} sx={{ height: 17 }}><Box sx={{ height: 9, minWidth: 2, width: `${Math.max(0, m[k]) / most * 78}%`, borderRadius: '0 4px 4px 0', bgcolor: color }} /><Typography sx={{ fontSize: '11.5px !important', lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>{wholeRupees(m[k])}</Typography></Stack></Tooltip>)}</Box></Stack>)}</Stack></>;
});
const PAGES = [['GST registrations and GL mapping', 'setup-registration'], ['GST book entries', 'setup-books'], ['GSTR-1 import', 'setup-gstr1'], ['GSTR-2B import', 'setup-gstr2b'], ['GSTR-3B import', 'setup-gstr3b'], ['ITC adjustments', 'setup-adjustment'], ['Payments', 'setup-payment'], ['Filing', 'setup-filing'], ['Tax master', 'setup-taxmaster']];
const PageLink = ({ title, to, note, color }) => <ButtonBase component={RouterLink} to={`/gst/${to}`} aria-label={`Open ${title}`} sx={{ ...card(color), p: 1.5, justifyContent: 'flex-start', textAlign: 'left', gap: 1 }}><Box sx={{ flex: 1, minWidth: 0 }}><Typography sx={{ fontSize: 13.5, fontWeight: 700 }}>{title}</Typography>{note && <Typography variant="caption" color="text.secondary">{note}</Typography>}</Box><OpenInNew sx={{ fontSize: 17, color }} /></ButtonBase>;
const PRACTICE = ['GSTR-1 and GSTR-2B: find the missing entry, the wrong amount and the entry that is only in the statement.', 'GSTR-3B: find the month where the summary differs from the books.', 'Filing: complete the latest return, which is still a draft.', 'Ledger: enter the GST set-off of the last paid month.'];
function Result({ run }) {
  const r = run.result, grid = { display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(4, 1fr)' }, gap: 1.5 };
  return <>
    <Tiles tiles={[{ label: 'Sales value', value: wholeRupees(r.sales), color: colors.green, icon: TrendingUpOutlined }, { label: 'Purchase value', value: wholeRupees(r.purchases), color: colors.amber, icon: ShoppingCartOutlined }, { label: 'GST liability', value: wholeRupees(r.output), color: colors.blue, icon: ReceiptLongOutlined }, { label: 'Net input credit', value: wholeRupees(r.credit), color: colors.violet, icon: SavingsOutlined }, { label: 'Paid by challan', value: wholeRupees(r.paid), color: colors.cyan, icon: PaymentsOutlined }]} />
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '3fr 2fr' }, gap: { lg: 3 } }}>
      <Box sx={box}><Heading icon={BarChartOutlined} color={colors.blue} note={`GSTIN ${run.gstin}, ${run.institution}, ${run.financialyear}`}>Tax and credit of each month</Heading><Bars months={r.months} /></Box>
      <Box><Box sx={box}><Heading icon={VerifiedOutlined} color={colors.green} note="Checked with the reports of the GST module">Do the figures agree?</Heading><Stack gap={1}>{r.checks.map(c => <Stack key={c.label} direction="row" alignItems="center" gap={1.25} sx={{ p: 1.25, borderRadius: '12px', bgcolor: alpha(c.ok ? colors.green : colors.red, 0.06) }}>{c.ok ? <TaskAltOutlined sx={{ color: colors.green }} /> : <ErrorOutline sx={{ color: colors.red }} />}<Typography sx={{ flex: 1, fontSize: 13.5, fontWeight: 600 }}>{c.label}</Typography><Pill label={c.ok ? 'Agrees' : 'Differs'} color={c.ok ? colors.green : colors.red} /></Stack>)}</Stack></Box>
        <Box sx={box}><Heading icon={TaskAltOutlined} color={colors.violet} note="Left open on purpose">Try this</Heading><Box component="ol" sx={{ m: 0, pl: 2.5, '& li': { fontSize: 14, mb: 0.75 } }}>{PRACTICE.map(p => <li key={p}>{p}</li>)}</Box></Box></Box>
    </Box>
    <Box sx={box}><Heading icon={DescriptionOutlined} color={colors.blue} note={`Click Load on a report to see its rows. Filter GSTIN by ${run.gstin} to see only this data.`}>GST reports</Heading><Box sx={grid}>{r.reports.map(x => <PageLink key={x.view} title={x.title} to={x.view} note={x.count ? `${x.count} ${x.count === 1 ? 'row' : 'rows'}` : 'No rows'} color={colors.blue} />)}</Box></Box>
    <Box sx={box}><Heading icon={StorageOutlined} note="Where the entries are kept">Entry pages</Heading><Box sx={grid}>{PAGES.map(([title, to]) => <PageLink key={to} title={title} to={to} color={colors.violet} />)}</Box></Box>
  </>;
}

function DeleteDialog({ run, onClose, onDone }) {
  const [typed, setTyped] = useState(''), [touched, setTouched] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState(''), bad = typed.trim() !== run.tag;
  const go = async () => { setTouched(true); if (bad) return; setBusy(true); setError(''); try { onDone((await api(`/${run._id}/delete`, { confirm: run.tag })).deleted); } catch (err) { setError(errorText(err)); setBusy(false); } };
  return <Modal title="Delete generated GST data" subtitle={run.gstin} onClose={busy ? undefined : onClose} actions={<><Cancel onClick={onClose} /><Button variant="contained" disabled={busy} onClick={go} sx={{ ...solidSx, bgcolor: colors.red, '&:hover': { bgcolor: '#b91c1c' } }}>{busy ? 'Deleting…' : 'Delete for good'}</Button></>}>
    {error && <Alert severity="error" sx={{ mb: 2, borderRadius: '12px' }}>{error}</Alert>}
    <Alert severity="warning" sx={{ mb: 2.5, borderRadius: '12px' }}>This deletes every GST record of {run.gstin}, including entries you added for practice with this GSTIN, its sample tax rates, ledger accounts and ledger lines{run.newinstitution ? `, and the institution ${run.institution}` : ''}. It cannot be undone. Your own GST records and accounting vouchers stay.</Alert>
    <TextField fullWidth size="small" autoFocus label={`Type ${run.tag} to confirm *`} value={typed} onChange={e => setTyped(e.target.value)} error={touched && bad} helperText={touched && bad ? `Type ${run.tag} exactly` : ' '} sx={inputSx} />
  </Modal>;
}

export function GstDataGenerator() {
  const [info, setInfo] = useState(null), [run, setRun] = useState(null), [working, setWorking] = useState(false), [removing, setRemoving] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState(''), alive = useRef(true);
  const load = useCallback(async () => { setError(''); try { const d = await api('/'); if (alive.current) { setInfo(d); setRun(d.run); } } catch (err) { if (alive.current) setError(errorText(err)); } }, []);
  useEffect(() => { alive.current = true; load(); return () => { alive.current = false; }; }, [load]);
  // One request per step, so the progress bar shows what is really finished.
  const drive = useCallback(async current => { setWorking(true); setError(''); try { while (alive.current && current.status === 'Running') { current = (await api(`/${current._id}/next`, {})).run; if (alive.current) setRun(current); } } catch (err) { if (alive.current) setError(errorText(err)); } if (alive.current) setWorking(false); }, []);
  const generate = useCallback(async body => { setNotice(''); setError(''); setWorking(true); let started; try { started = (await api('/start', body)).run; } catch (err) { setError(errorText(err)); setWorking(false); window.scrollTo?.(0, 0); return; } setRun(started); window.scrollTo?.(0, 0); await drive(started); }, [drive]);
  const finished = run?.status === 'Completed' && run.result;
  return <>
    <Hero eyebrow="Settings" title="GST data generator" subtitle="Fill every GST page and report, from sample figures or from Financial Accounting" icon={ReceiptLongOutlined}
      action={run && !working && <Stack direction="row" gap={1} flexWrap="wrap">{run.status === 'Running' && <Button sx={heroButtonSx} startIcon={<PlayArrowRounded />} onClick={() => drive(run)}>Continue</Button>}<Button sx={heroButtonSx} startIcon={<DeleteOutline />} onClick={() => setRemoving(true)}>Delete generated data</Button></Stack>} />
    {error && <Alert severity="error" sx={{ mb: 2, borderRadius: '12px' }} action={!info && <Button color="inherit" onClick={load}>Try again</Button>}>{error}</Alert>}
    {notice && <Alert severity="success" sx={{ mb: 2, borderRadius: '12px' }} onClose={() => setNotice('')}>{notice}</Alert>}
    {!info && !error && <><Skeleton variant="rounded" height={120} sx={{ mb: 3, borderRadius: '16px' }} /><Skeleton variant="rounded" height={320} sx={{ borderRadius: '16px' }} /></>}
    {info && !run && <Setup info={info} busy={working} onStart={generate} />}
    {info && run && <>
      {finished && <Result run={run} />}
      <Progress steps={info.steps} run={run} working={working} />
      {finished && <Box sx={box}><Heading icon={StorageOutlined} note={`${run.source === 'accounts' ? 'From Financial Accounting' : 'Sample figures'}. Generated by ${run.createdBy}.`}>What was created</Heading><Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(3, 1fr)' }, columnGap: 4 }}>{run.result.counts.map(c => <Stack key={c.label} direction="row" justifyContent="space-between" sx={{ py: 0.9, borderBottom: '1px solid', borderColor: 'divider' }}><Typography variant="body2">{c.label}</Typography><Typography variant="body2" sx={{ fontWeight: 800 }}>{c.count}</Typography></Stack>)}</Box></Box>}
    </>}
    {removing && <DeleteDialog run={run} onClose={() => setRemoving(false)} onDone={n => { setRemoving(false); setRun(null); setInfo(null); setNotice(`Generated GST data deleted (${n} records).`); load(); }} />}
  </>;
}
export default function GstDataGeneratorPage() {
  return <MenuPageShell title="Settings"><Box sx={{ p: { xs: 1.5, md: 3 }, maxWidth: 1480, mx: 'auto' }}><GstDataGenerator /></Box></MenuPageShell>;
}
