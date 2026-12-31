import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Alert, Autocomplete, Avatar, Box, Button, Checkbox, CircularProgress, FormControlLabel, IconButton, LinearProgress, MenuItem, Skeleton, Stack, TextField, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { AccountBalanceOutlined, AccountTreeOutlined, AutoAwesomeOutlined, BadgeOutlined, CheckCircle, DeleteOutline, ErrorOutline, GroupsOutlined, HourglassEmpty, OpenInNew, PlayArrowRounded, ReceiptLongOutlined, SavingsOutlined, SchoolOutlined, StorageOutlined, TaskAltOutlined, TrendingUpOutlined, VerifiedOutlined } from '@mui/icons-material';
import ep1 from '../api/ep1';
import global1 from './global1';
import MenuPageShell from './MenuPageShell';
import { Cancel, card, colors, errorText, Hero, heroButtonSx, inputSx, Modal, Pill, rupees, solidSx, theme, Tiles } from './AyurvedaExamUi';

// Settings > Finance dummy data generator (/settings-finance-dummy-data). colid comes from the login token on the server.
const api = async (path, data) => (await ep1({ url: `/api/v2/finance-dummy-data${path}`, method: data === undefined ? 'get' : 'post', data, headers: { Authorization: 'Bearer ' + global1.token } })).data;
export const box = { ...card(theme.main, false), p: { xs: 2, md: 3 }, mb: 3 };
export const Heading = ({ icon: Icon, children, note, action, color = theme.main }) => <Stack direction="row" alignItems="center" gap={1.5} sx={{ mb: 2 }}><Avatar variant="rounded" sx={{ borderRadius: '12px', bgcolor: alpha(color, 0.1), color }}><Icon /></Avatar><Box sx={{ flex: 1, minWidth: 0 }}><Typography component="div" role="heading" aria-level={2} sx={{ fontSize: 18, fontWeight: 800 }}>{children}</Typography>{note && <Typography variant="body2" color="text.secondary">{note}</Typography>}</Box>{action}</Stack>;

export const whole = (v, [min, max]) => (/^\d+$/.test(String(v).trim()) && Number(v) >= min && Number(v) <= max ? '' : `Enter a whole number from ${min} to ${max}`);
const some = (list, [min, max], word) => (list.length < min || list.length > max ? `Choose ${min} to ${max} ${word}` : '');
export const needsConfirm = (form, own) => form.existingusers || own.accounts > 0 || own.vouchers > 0;
export function formErrors(form, info) {
  const { limit, own, years } = info, e = {}, put = (k, v) => { if (v) e[k] = v; };
  put('financialyear', years.list.includes(form.financialyear) ? '' : 'Choose the financial year');
  if (form.existingprograms) put('programs', some(form.programs, limit.programs, 'programs')); else put('programcount', whole(form.programcount, limit.programs));
  if (form.existingusers) {
    put('staff', some(form.staff, limit.staff, 'employees')); put('students', some(form.students, limit.students, 'students'));
    const codes = form.programs.map(p => p.programcode), out = form.existingprograms && form.students.find(s => !codes.includes(s.programcode)); if (!e.students && out) e.students = `${out.name} is not in a chosen program`;
  } else { put('staffcount', whole(form.staffcount, limit.staff)); put('studentcount', whole(form.studentcount, limit.students)); }
  if (needsConfirm(form, own) && !form.acknowledge) e.acknowledge = 'Tick this box to go on';
  return e;
}
const payload = f => ({ financialyear: f.financialyear, existingusers: f.existingusers, existingprograms: f.existingprograms, acknowledge: f.acknowledge, ...(f.existingprograms ? { programs: f.programs.map(p => p.programcode) } : { programcount: Number(f.programcount) }), ...(f.existingusers ? { students: f.students.map(s => s._id), staff: f.staff.map(s => s._id) } : { studentcount: Number(f.studentcount), staffcount: Number(f.staffcount) }) });

const Choice = memo(function Choice({ checked, onChange, label, on, off, icon: Icon, color }) {
  return <FormControlLabel sx={{ m: 0, mb: 2, p: 1.5, width: '100%', alignItems: 'flex-start', borderRadius: '14px', border: '1.5px solid', borderColor: checked ? color : '#dbe1ea', bgcolor: checked ? alpha(color, 0.05) : 'transparent', transition: 'all .15s', '& .MuiFormControlLabel-label': { flex: 1 } }}
    control={<Checkbox checked={checked} onChange={e => onChange(e.target.checked)} sx={{ p: 0.5, mr: 1, '&.Mui-checked': { color } }} />}
    label={<Stack direction="row" gap={1} alignItems="center"><Box sx={{ flex: 1 }}><Typography sx={{ fontWeight: 800, fontSize: 15 }}>{label}</Typography><Typography variant="body2" color="text.secondary">{checked ? on : off}</Typography></Box><Icon sx={{ color, opacity: 0.8 }} /></Stack>} />;
});
export const Num = ({ label, value, onChange, error, hint }) => <TextField fullWidth size="small" label={label} value={value} onChange={e => onChange(e.target.value)} inputProps={{ inputMode: 'numeric', maxLength: 2 }} error={!!error} helperText={error || hint} sx={inputSx} />;
const Many = ({ label, options, value, onChange, error, hint, text, onSearch, loading }) => <Autocomplete multiple disableCloseOnSelect limitTags={4} options={options} value={value} onChange={(_, v) => onChange(v)} loading={loading} getOptionLabel={text} isOptionEqualToValue={(a, b) => (a._id || a.programcode) === (b._id || b.programcode)}
  {...(onSearch ? { filterOptions: x => x, onInputChange: (_, v, why) => { if (why === 'input') onSearch(v); } } : {})} renderOption={(p, o, { selected }) => <li {...p} key={o._id || o.programcode}><Checkbox size="small" checked={selected} sx={{ mr: 1 }} />{text(o)}</li>}
  ChipProps={{ size: 'small' }} sx={{ '& .MuiOutlinedInput-root': { height: 'auto !important', minHeight: 42, py: '4px !important' } }} renderInput={p => <TextField {...p} size="small" label={label} error={!!error} helperText={error || hint} sx={inputSx} />} />;

// The form keeps its own state, so typing does not redraw the page around it.
const Setup = memo(function Setup({ info, busy, onStart }) {
  const { limit, own, years } = info;
  const [form, setForm] = useState({ financialyear: years.suggested, existingusers: false, existingprograms: false, programcount: '3', studentcount: '10', staffcount: '3', programs: [], students: [], staff: info.staff.slice(0, Math.min(3, info.staff.length)), acknowledge: false });
  const [touched, setTouched] = useState(false), [options, setOptions] = useState([]), [loading, setLoading] = useState(false), [listError, setListError] = useState(''), wanted = useRef(0), timer = useRef();
  const set = patch => setForm(f => ({ ...f, ...patch })), errors = formErrors(form, info), err = k => (touched ? errors[k] : ''), codes = form.existingprograms ? form.programs.map(p => p.programcode).join('|') : '';
  const find = useCallback(async (q, first) => {
    const turn = ++wanted.current; setLoading(true); setListError('');
    try { const { students } = await api('/students', { q, programs: codes ? codes.split('|') : [] }); if (turn !== wanted.current) return; setOptions(students); if (first) setForm(f => ({ ...f, students: students.slice(0, 10) })); } catch (e) { if (turn === wanted.current) setListError(errorText(e)); }
    if (turn === wanted.current) setLoading(false);
  }, [codes]);
  useEffect(() => { if (form.existingusers) find('', true); }, [form.existingusers, find]);
  useEffect(() => () => { clearTimeout(timer.current); wanted.current++; }, []);
  const search = v => { clearTimeout(timer.current); timer.current = setTimeout(() => find(v), 300); };
  const confirm = needsConfirm(form, own), go = () => { setTouched(true); if (!Object.keys(errors).length) onStart(payload(form)); };
  return <>
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' }, gap: { lg: 3 } }}>
      <Box sx={{ ...box, ...card(colors.blue, false) }}><Heading icon={GroupsOutlined} color={colors.blue} note="Fees are for the students, salaries for the employees">Students and employees</Heading>
        <Choice checked={form.existingusers} onChange={v => set({ existingusers: v })} label="Use existing users" on="Choose from the people you already have" off="New people are created. Their names start with DUMMY and they cannot log in." icon={BadgeOutlined} color={colors.blue} />
        {form.existingusers ? <Stack gap={2}>
          <Many label="Students *" options={options} value={form.students} onChange={v => set({ students: v })} error={err('students')} hint={`${form.students.length} chosen. Type a name or reg no to find more.`} text={s => `${s.name} (${s.regno})`} onSearch={search} loading={loading} />
          {listError && <Alert severity="error" action={<Button color="inherit" onClick={() => find('')}>Try again</Button>}>{listError}</Alert>}
          <Many label="Employees *" options={info.staff} value={form.staff} onChange={v => set({ staff: v })} error={err('staff')} hint="Shown as parties in the salary vouchers" text={s => `${s.name} (${s.role})`} />
          <Alert severity="warning" sx={{ borderRadius: '12px' }}>Dummy fees will show in these students' ledgers and in fee reports until you delete the dummy data. All of them are fully settled, so nobody has a balance to pay.</Alert>
        </Stack> : <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}><Num label="New students *" value={form.studentcount} onChange={v => set({ studentcount: v })} error={err('studentcount')} hint={`${limit.students[0]} to ${limit.students[1]}`} /><Num label="New employees *" value={form.staffcount} onChange={v => set({ staffcount: v })} error={err('staffcount')} hint={`${limit.staff[0]} to ${limit.staff[1]}`} /></Box>}
      </Box>
      <Box sx={{ ...box, ...card(colors.violet, false) }}><Heading icon={SchoolOutlined} color={colors.violet} note="Used for income, cost and cost per student">Programs and year</Heading>
        <Choice checked={form.existingprograms} onChange={v => set({ existingprograms: v })} label="Use existing programs" on="Choose from your Program master" off="New programs are added to Program master. Their names start with DUMMY." icon={AccountTreeOutlined} color={colors.violet} />
        <Stack gap={2}>
          {form.existingprograms ? <Many label="Programs *" options={info.programs} value={form.programs} onChange={v => set({ programs: v })} error={err('programs')} hint={info.programs.length ? 'Programs with the most students are listed first' : 'No program was found in Program master'} text={p => `${p.program} (${p.programcode}), ${p.students} students`} /> : <Num label="New programs *" value={form.programcount} onChange={v => set({ programcount: v })} error={err('programcount')} hint={`${limit.programs[0]} to ${limit.programs[1]}`} />}
          <TextField select fullWidth size="small" label="Financial year *" value={form.financialyear} onChange={e => set({ financialyear: e.target.value })} error={!!err('financialyear')} helperText={err('financialyear') || 'Vouchers are dated up to today. The year before is added for comparison.'} sx={inputSx}>{years.list.map(y => <MenuItem key={y} value={y}>{y}</MenuItem>)}</TextField>
        </Stack>
      </Box>
    </Box>
    <Box sx={box}>
      {confirm ? <><Alert severity="warning" sx={{ borderRadius: '12px', mb: 1.5 }}>{own.accounts + own.vouchers > 0 ? `You already have ${own.accounts} accounts and ${own.vouchers} vouchers. Until you delete the dummy data, your balance sheet, trial balance and other statements will include the dummy figures too.` : "Dummy fees will be added to real students' ledgers."}</Alert>
        <FormControlLabel control={<Checkbox checked={form.acknowledge} onChange={e => set({ acknowledge: e.target.checked })} />} label="I understand that dummy figures will be added to our data" />{err('acknowledge') && <Typography role="alert" variant="body2" sx={{ color: colors.red, ml: 4 }}>{errors.acknowledge}</Typography>}</>
        : <Alert severity="info" sx={{ borderRadius: '12px' }}>Everything is marked DUMMY and can be deleted again from this page. No email or message is sent.</Alert>}
      <Stack direction="row" justifyContent="flex-end" alignItems="center" gap={2} sx={{ mt: 2 }}>{touched && Object.keys(errors).length > 0 && <Typography variant="body2" sx={{ color: colors.red }}>Correct the marked fields first</Typography>}<Button variant="contained" size="large" startIcon={<AutoAwesomeOutlined />} disabled={busy} onClick={go} sx={solidSx}>{busy ? 'Starting…' : 'Generate dummy data'}</Button></Stack>
    </Box>
  </>;
});

export function Progress({ steps, run, working, note }) {
  const n = run.done.length, failed = run.status === 'Failed', percent = Math.round((n / steps.length) * 100);
  return <Box sx={box} aria-live="polite">
    <Heading icon={HourglassEmpty} note={note || failed ? note || 'Stopped. Delete the dummy data and generate it again.' : n === steps.length ? 'Every step is finished' : working ? steps[n]?.title : 'Paused. Click Continue to go on.'} action={<Typography sx={{ fontSize: 26, fontWeight: 800, color: failed ? colors.red : theme.main }}>{percent}%</Typography>}>Progress</Heading>
    <LinearProgress variant="determinate" value={percent} aria-label="Progress" sx={{ height: 10, borderRadius: 5, mb: 2.5, bgcolor: alpha(theme.main, 0.1), '& .MuiLinearProgress-bar': { borderRadius: 5, background: failed ? colors.red : theme.hero } }} />
    {failed && <Alert severity="error" sx={{ mb: 2, borderRadius: '12px' }}>{run.error}</Alert>}
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, columnGap: 3, rowGap: 0.5 }}>{steps.map((s, i) => { const done = run.done[i], now = i === n && working, bad = i === n && failed; return <Stack key={s.title} direction="row" gap={1.25} sx={{ py: 1, opacity: done || now || bad ? 1 : 0.5 }}>
      <Box sx={{ width: 24, pt: '2px' }}>{done ? <CheckCircle sx={{ color: colors.green, fontSize: 21 }} /> : bad ? <ErrorOutline sx={{ color: colors.red, fontSize: 21 }} /> : now ? <CircularProgress size={18} thickness={5} /> : <Box sx={{ width: 17, height: 17, ml: '2px', borderRadius: '50%', border: '2px solid', borderColor: 'divider' }} />}</Box>
      <Box sx={{ minWidth: 0 }}><Typography sx={{ fontWeight: 700, fontSize: 14 }}>{s.title}</Typography><Typography variant="caption" color="text.secondary" component="div">{done?.message || s.pages}</Typography></Box>
    </Stack>; })}</Box>
  </Box>;
}

const NEXT = [
  ['Financial accounting', colors.blue, AccountBalanceOutlined, [['Financial Accounting Dashboard', '/financial-accounting-dashboard'], ['Balance Sheet', '/fa-statements/balance-sheet'], ['Trading Account', '/fa-statements/trading-account'], ['Trial Balance', '/fa-statements/trial-balance'], ['Voucher entry', '/fa-statements/vouchers']]],
  ['Fees mapping and bank', colors.green, ReceiptLongOutlined, [['Fees mapping and posting', '/financial-accounting-dashboard?s=fees'], ['Match the open bank lines', '/financial-accounting-dashboard?s=bank'], ['Refunds', '/financial-accounting-dashboard?s=refunds']]],
  ['Cost accounting', colors.violet, AccountTreeOutlined, [['Cost centre income and cost', '/cost-accounting/costcentre-ie'], ['Programme surplus', '/cost-accounting/programme-surplus'], ['Cost per student', '/cost-accounting/cost-per-student'], ['Allocation report', '/cost-accounting/allocation-apportionment'], ['Direct and indirect cost', '/cost-accounting/direct-indirect']]],
  ['Budgets', colors.amber, SavingsOutlined, [['Approve the waiting budget', '/budget-control/budgets'], ['Approve the waiting revision', '/budget-control/revisions'], ['Budget against actual', '/budget-control/budget-vs-actual'], ['Committed expenditure', '/budget-control/committed-expenditure']]]
];
function Result({ run }) {
  const r = run.result, most = Math.max(1, ...r.programs.flatMap(p => [p.income, p.cost]));
  return <>
    <Tiles tiles={[{ label: `Income ${run.financialyear}`, value: rupees(Math.round(r.income)), color: colors.green, icon: TrendingUpOutlined }, { label: 'Expenditure', value: rupees(Math.round(r.expenditure)), color: colors.amber, icon: ReceiptLongOutlined }, { label: r.surplus < 0 ? 'Deficit' : 'Surplus', value: rupees(Math.abs(Math.round(r.surplus))), color: r.surplus < 0 ? colors.red : colors.blue, icon: SavingsOutlined }, { label: 'Fees received and posted', value: rupees(r.feespaid), color: colors.violet, icon: SchoolOutlined }]} />
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '3fr 2fr' }, gap: { lg: 3 } }}>
      <Box sx={box}><Heading icon={AccountTreeOutlined} note="Total cost includes the shared cost of administration, library and canteen">Income and cost of each program</Heading>
        <Stack gap={2.25}>{r.programs.map(p => <Box key={p.program}><Stack direction="row" justifyContent="space-between" gap={1} flexWrap="wrap"><Typography sx={{ fontWeight: 700, fontSize: 14 }}>{p.program}</Typography><Typography variant="body2" color="text.secondary">{p.students} students, {rupees(Math.round(p.perstudent))} cost per student</Typography></Stack>
          {[['Income', p.income, colors.blue], ['Total cost', p.cost, colors.amber]].map(([label, value, color]) => <Stack key={label} direction="row" alignItems="center" gap={1.5} sx={{ mt: 0.75 }}><Typography variant="caption" sx={{ width: 66 }} color="text.secondary">{label}</Typography><Box sx={{ flex: 1 }}><Box sx={{ height: 10, minWidth: 2, borderRadius: '0 4px 4px 0', width: `${Math.max(0, value / most * 100)}%`, bgcolor: color }} /></Box><Typography variant="caption" sx={{ width: 100, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{rupees(Math.round(value))}</Typography></Stack>)}</Box>)}</Stack></Box>
      <Box sx={box}><Heading icon={VerifiedOutlined} color={colors.green} note="Checked on the dummy records alone">Do the figures agree?</Heading>
        <Stack gap={1.25}>{r.checks.map(c => <Stack key={c.label} direction="row" alignItems="center" gap={1.25} sx={{ p: 1.5, borderRadius: '12px', bgcolor: alpha(c.ok ? colors.green : colors.red, 0.06) }}>{c.ok ? <TaskAltOutlined sx={{ color: colors.green }} /> : <ErrorOutline sx={{ color: colors.red }} />}<Typography sx={{ flex: 1, fontSize: 14, fontWeight: 600 }}>{c.label}</Typography><Pill label={c.ok ? 'Agrees' : 'Differs'} color={c.ok ? colors.green : colors.red} /></Stack>)}</Stack></Box>
    </Box>
    <Box sx={box}><Heading icon={OpenInNew} note="These screens open in this window">What to try next</Heading>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(4, 1fr)' }, gap: 2 }}>{NEXT.map(([title, color, Icon, links]) => <Box key={title} sx={{ ...card(color, false), p: 2 }}><Stack direction="row" gap={1} alignItems="center" sx={{ mb: 1 }}><Icon sx={{ color }} /><Typography sx={{ fontWeight: 800 }}>{title}</Typography></Stack>{links.map(([label, to]) => <Stack key={to} direction="row" alignItems="center" sx={{ borderTop: '1px solid', borderColor: 'divider', py: 0.25 }}><Typography sx={{ flex: 1, fontSize: 13.5 }}>{label}</Typography><Tooltip title="Open"><IconButton size="small" component={RouterLink} to={to} aria-label={`Open ${label}`}><OpenInNew sx={{ fontSize: 17, color }} /></IconButton></Tooltip></Stack>)}</Box>)}</Box></Box>
  </>;
}

function DeleteDialog({ run, onClose, onDone }) {
  const [typed, setTyped] = useState(''), [touched, setTouched] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState(''), bad = typed.trim() !== run.tag;
  const go = async () => { setTouched(true); if (bad) return; setBusy(true); setError(''); try { onDone((await api(`/${run._id}/delete`, { confirm: run.tag })).deleted); } catch (err) { setError(errorText(err)); setBusy(false); } };
  return <Modal title="Delete dummy data" subtitle={run.tag} onClose={busy ? undefined : onClose} actions={<><Cancel onClick={onClose} /><Button variant="contained" disabled={busy} onClick={go} sx={{ ...solidSx, bgcolor: colors.red, '&:hover': { bgcolor: '#b91c1c' } }}>{busy ? 'Deleting…' : 'Delete for good'}</Button></>}>
    {error && <Alert severity="error" sx={{ mb: 2, borderRadius: '12px' }}>{error}</Alert>}
    <Alert severity="warning" sx={{ mb: 2.5, borderRadius: '12px' }}>This deletes everything marked {run.tag}: accounts, vouchers, cost centres, budgets, fee mapping, bank lines and student fees{run.existingusers ? '' : ', the new students and employees'}{run.existingprograms ? '' : ', the new programs'}. Practice entries made only with dummy accounts are deleted too. It cannot be undone. Your own records stay.</Alert>
    <TextField fullWidth size="small" autoFocus label={`Type ${run.tag} to confirm *`} value={typed} onChange={e => setTyped(e.target.value)} error={touched && bad} helperText={touched && bad ? `Type ${run.tag} exactly` : ' '} sx={inputSx} />
  </Modal>;
}

export function FinanceDummyData() {
  const [info, setInfo] = useState(null), [run, setRun] = useState(null), [working, setWorking] = useState(false), [removing, setRemoving] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState(''), alive = useRef(true);
  const load = useCallback(async () => { setError(''); try { const d = await api('/'); if (alive.current) { setInfo(d); setRun(d.run); } } catch (err) { if (alive.current) setError(errorText(err)); } }, []);
  useEffect(() => { alive.current = true; load(); return () => { alive.current = false; }; }, [load]);
  // One request per step, so the progress bar shows what is really finished.
  const drive = useCallback(async current => { setWorking(true); setError(''); try { while (alive.current && current.status === 'Running') { current = (await api(`/${current._id}/next`, {})).run; if (alive.current) setRun(current); } } catch (err) { if (alive.current) setError(errorText(err)); } if (alive.current) setWorking(false); }, []);
  const generate = useCallback(async body => { setNotice(''); setError(''); setWorking(true); let started; try { started = (await api('/start', body)).run; } catch (err) { setError(errorText(err)); setWorking(false); window.scrollTo?.(0, 0); return; } setRun(started); window.scrollTo?.(0, 0); await drive(started); }, [drive]);
  const finished = run?.status === 'Completed' && run.result;
  return <>
    <Hero eyebrow="Settings" title="Finance dummy data generator" subtitle="Accounts, vouchers, fee accounts mapping, budgets and cost accounting with sample figures" icon={AutoAwesomeOutlined}
      action={run && !working && <Stack direction="row" gap={1} flexWrap="wrap">{run.status === 'Running' && <Button sx={heroButtonSx} startIcon={<PlayArrowRounded />} onClick={() => drive(run)}>Continue</Button>}<Button sx={heroButtonSx} startIcon={<DeleteOutline />} onClick={() => setRemoving(true)}>Delete dummy data</Button></Stack>} />
    {error && <Alert severity="error" sx={{ mb: 2, borderRadius: '12px' }} action={!info && <Button color="inherit" onClick={load}>Try again</Button>}>{error}</Alert>}
    {notice && <Alert severity="success" sx={{ mb: 2, borderRadius: '12px' }} onClose={() => setNotice('')}>{notice}</Alert>}
    {!info && !error && <><Skeleton variant="rounded" height={90} sx={{ mb: 3, borderRadius: '16px' }} /><Skeleton variant="rounded" height={320} sx={{ borderRadius: '16px' }} /></>}
    {info && !run && <Setup info={info} busy={working} onStart={generate} />}
    {info && run && <>
      {finished && <Result run={run} />}
      <Progress steps={info.steps} run={run} working={working} />
      {finished && <Box sx={box}><Heading icon={StorageOutlined} note={`Everything is marked ${run.tag}. Generated by ${run.createdBy}.`}>What was created</Heading><Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(3, 1fr)' }, columnGap: 4 }}>{run.result.counts.filter(c => c.count).map(c => <Stack key={c.label} direction="row" justifyContent="space-between" sx={{ py: 0.9, borderBottom: '1px solid', borderColor: 'divider' }}><Typography variant="body2">{c.label}</Typography><Typography variant="body2" sx={{ fontWeight: 800 }}>{c.count}</Typography></Stack>)}</Box></Box>}
    </>}
    {removing && <DeleteDialog run={run} onClose={() => setRemoving(false)} onDone={n => { setRemoving(false); setRun(null); setInfo(null); setNotice(`Dummy data deleted (${n} records).`); load(); }} />}
  </>;
}
export default function FinanceDummyDataPage() {
  return <MenuPageShell title="Settings"><Box sx={{ p: { xs: 1.5, md: 3 }, maxWidth: 1480, mx: 'auto' }}><FinanceDummyData /></Box></MenuPageShell>;
}
