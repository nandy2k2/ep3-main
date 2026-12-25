// Student ledger master, Student ledger CRUD and Student ledger adjustment, redesigned for Fees dashboard admin.
// Changes go through /reports/ledger/* : checked on the server and written to the change log.
import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Accordion, AccordionDetails, AccordionSummary, Alert, Autocomplete, Box, Button, Card, CardActionArea, Chip, FormControlLabel, IconButton, InputAdornment, LinearProgress, MenuItem, Stack, Switch, Table, TableBody, TableCell, TableHead, TableRow, TextField, Tooltip } from '@mui/material';
import { Add, DeleteOutline, Edit, ExpandMore, FileDownload, Groups, History, HourglassBottom, Payments, Percent, ReceiptLong, Search, UploadFile } from '@mui/icons-material';
import * as XLSX from 'xlsx';
import { get, post, msg, fmt, inr } from './feesDashboardApi';
import { FieldTheme, inputScope } from './crm2FieldTheme';
import { Empty, cardSx } from './feesDashboardUi';
import global1 from './global1';
import { DATES, ENTRY_FIELDS, ENTRY_REQUIRED, ENTRY_SECTIONS, MONEY, dayOf, entryErrors, labelOf, ledgerTemplate, readLedgerSheet, reportOf, show } from './feesReportsConfig';
import { Applied, Cut, FilterBar, Kpis, List, Output, Popup, T, cols, moneyKpi, panel } from './FeesReportParts';

const BASE = reportOf('analytics'), money = v => Math.round((Number(v) || 0) * 100) / 100;
const serverErrors = e => e?.response?.data?.errors || {};
const valuesOf = row => Object.fromEntries(ENTRY_FIELDS.map(f => [f, DATES.includes(f) ? dayOf(row[f]) : MONEY.includes(f) ? String(row[f] ?? 0) : String(row[f] ?? '')]));
const was = r => ({ amount: r.amount, paid: r.paid, concession: r.concession });

/* ---------- add / edit one entry ---------- */
const Field = memo(function Field({ f, value, error, onChange, options, disabled }) {
  const label = `${labelOf(f)}${ENTRY_REQUIRED.includes(f) ? ' *' : ''}`, common = { size: 'small', fullWidth: true, label, error: !!error, helperText: error || undefined, disabled };
  if (DATES.includes(f)) return <TextField {...common} type="date" value={value} onChange={e => onChange(f, e.target.value)} InputLabelProps={{ shrink: true }} />;
  if (MONEY.includes(f)) return <TextField {...common} type="number" value={value} onChange={e => onChange(f, e.target.value)} inputProps={{ min: 0, step: '0.01' }} InputProps={{ startAdornment: <InputAdornment position="start">₹</InputAdornment> }} />;
  if (f === 'refundable') return <TextField {...common} select value={/^yes$/i.test(value) ? 'Yes' : 'No'} onChange={e => onChange(f, e.target.value)}><MenuItem value="Yes">Yes</MenuItem><MenuItem value="No">No</MenuItem></TextField>;
  if (options?.length) return <Autocomplete freeSolo size="small" options={options} inputValue={value} disabled={disabled} onInputChange={(_, v, why) => { if (why !== 'reset' || v) onChange(f, v); }} renderInput={p => <TextField {...p} {...common} size="small" />} />;
  return <TextField {...common} value={value} onChange={e => onChange(f, e.target.value)} multiline={['comments', 'refundcomments'].includes(f)} />;
});
function FindStudent({ onPick }) {
  const [text, setText] = useState(''), [list, setList] = useState([]), [busy, setBusy] = useState(false);
  useEffect(() => {
    if (text.trim().length < 2) { setList([]); return undefined; }
    let live = true; setBusy(true);
    const t = setTimeout(() => get('/reports/ledger/find-student', { search: text.trim() }).then(r => { if (live) setList(r.data.students); }).catch(() => {}).finally(() => { if (live) setBusy(false); }), 300);
    return () => { live = false; clearTimeout(t); };
  }, [text]);
  return <Autocomplete size="small" options={list} loading={busy} filterOptions={x => x} getOptionLabel={s => `${s.student} (${s.regno})`} isOptionEqualToValue={(a, b) => a.regno === b.regno} onInputChange={(_, v, why) => { if (why === 'input') setText(v); }} onChange={(_, s) => s && onPick(s)}
    noOptionsText={text.trim().length < 2 ? 'Type 2 or more letters' : 'No student found'} renderOption={(p, s) => <li {...p} key={`${s.regno}${s.user}`}><Box><T bold>{s.student}</T><T muted size={12.5}>{[s.regno, s.program || s.programcode, s.semester && `Sem ${s.semester}`].filter(Boolean).join(' · ')}</T></Box></li>}
    renderInput={p => <TextField {...p} label="Find a student" placeholder="Name, reg no or email" InputProps={{ ...p.InputProps, startAdornment: <InputAdornment position="start"><Search /></InputAdornment> }} />} />;
}
export function EntryDialog({ entry, screen, choices, onClose, onSaved }) {
  const isNew = !entry._id, first = useMemo(() => ({ ...valuesOf(entry), ...(isNew ? { amount: entry.amount ?? '', status: 'Active', refundable: 'No', classdate: dayOf(new Date()) } : {}) }), [entry, isNew]);
  const [v, setV] = useState(first), [errors, setErrors] = useState({}), [error, setError] = useState(''), [same, setSame] = useState(''), [busy, setBusy] = useState(false);
  const set = useCallback((f, x) => { setV(o => (o[f] === x ? o : { ...o, [f]: x })); setErrors(o => (o[f] ? { ...o, [f]: undefined } : o)); setSame(''); }, []);
  const pick = s => setV(o => ({ ...o, ...Object.fromEntries(['student', 'regno', 'program', 'programcode', 'semester', 'regulation', 'admissionyear', 'academicyear', 'institution', 'major', 'minor'].filter(f => s[f]).map(f => [f, String(s[f])])) }));
  const changed = Object.fromEntries(Object.entries(v).filter(([f, x]) => (isNew ? x !== '' : x !== first[f]))), balance = money(money(v.amount) - money(v.paid) - money(v.concession));
  const save = async allowsame => {
    const found = entryErrors(v, isNew), keep = isNew ? found : Object.fromEntries(Object.entries(found).filter(([f]) => f in changed || (f === 'paid' && ('amount' in changed || 'concession' in changed)) || (f === 'paiddate' && 'paid' in changed)));
    setErrors(keep); if (Object.keys(keep).length) { setError('Correct the fields marked in red.'); return; }
    setBusy(true); setError('');
    try { await post('/reports/ledger/save', { screen, id: entry._id, was: isNew ? undefined : was(entry), values: changed, allowsame }); onSaved(isNew ? 'Entry added' : 'Entry updated'); }
    catch (e) { if (e?.response?.data?.code === 'SAME') setSame(msg(e, '')); else { setErrors(serverErrors(e)); setError(msg(e, 'Unable to save')); } } finally { setBusy(false); }
  };
  const list = f => choices?.options?.[f], grid = { display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(3, 1fr)' } };
  return <Popup open onClose={busy ? undefined : onClose} width="lg" icon={isNew ? Add : Edit} title={isNew ? 'Add ledger entry' : 'Edit ledger entry'} subtitle={isNew ? 'One fee item for one student' : `${entry.student} · ${entry.regno} · ${entry.feeitem}`}
    actions={<><Box sx={{ mr: 'auto', px: 2, py: 0.75, borderRadius: '10px', bgcolor: balance < 0 ? '#fff1f2' : '#f0fdfa' }}><T size={13} muted component="span">Balance </T><T component="span" bold sx={{ color: balance < 0 ? '#be123c' : '#0f766e' }}>{inr(balance)}</T></Box><Button onClick={onClose} disabled={busy}>Cancel</Button>
      {same ? <Button variant="contained" color="warning" disabled={busy} onClick={() => save(true)}>Save anyway</Button> : <Button variant="contained" disabled={busy || !Object.keys(changed).length} onClick={() => save(false)}>{busy ? 'Saving…' : 'Save entry'}</Button>}</>}>
    <Stack gap={2}>
      {error && <Alert severity="error">{error}</Alert>}{same && <Alert severity="warning">{same} Check it before you save a second one.</Alert>}
      {!isNew && money(entry.paid) > 0 && <Alert severity="info">This entry has a payment of {inr(entry.paid)}. Changing the paid amount here does not change the receipt.</Alert>}
      {isNew && !entry.regno && <FindStudent onPick={pick} />}
      <Box sx={grid}>{['student', 'regno'].map(f => <Field key={f} f={f} value={v[f]} error={errors[f]} onChange={set} disabled={isNew && !!entry.regno} />)}</Box>
      {ENTRY_SECTIONS.map(([title, fields], i) => (i === 4 ? <Accordion key={title} disableGutters elevation={0} defaultExpanded={fields.some(f => errors[f])} sx={{ border: '1px solid #e2e8f0', borderRadius: '14px !important', '&:before': { display: 'none' } }}><AccordionSummary expandIcon={<ExpandMore />}><T bold>{title}</T></AccordionSummary><AccordionDetails><Box sx={grid}>{fields.map(f => <Field key={f} f={f} value={v[f]} error={errors[f]} onChange={set} options={list(f)} />)}</Box></AccordionDetails></Accordion>
        : <Box key={title}><T bold sx={{ mb: 1.25, color: '#4338ca' }}>{title}</T><Box sx={grid}>{fields.map(f => <Field key={f} f={f} value={v[f]} error={errors[f]} onChange={set} options={list(f)} />)}</Box></Box>))}
    </Stack>
  </Popup>;
}
export function DeleteDialog({ rows, screen, onClose, onDone }) {
  const [remarks, setRemarks] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false), paid = rows.filter(r => money(r.paid) > 0).length, free = rows.length - paid;
  const run = async () => {
    if (remarks.trim().length < 5) { setError('Give a reason of at least 5 characters'); return; }
    setBusy(true); setError('');
    try { const { data } = await post('/reports/ledger/delete', { screen, ids: rows.map(r => r._id), remarks: remarks.trim() }); onDone(`${fmt(data.deleted)} deleted${data.kept ? `, ${fmt(data.kept)} kept because they have a payment` : ''}`); } catch (e) { setError(msg(e, 'Unable to delete')); setBusy(false); }
  };
  return <Popup open onClose={busy ? undefined : onClose} width="sm" color="#dc2626" icon={DeleteOutline} title={rows.length === 1 ? 'Delete this entry?' : `Delete ${fmt(rows.length)} entries?`} subtitle={rows.length === 1 ? `${rows[0].student} · ${rows[0].feeitem} · ${inr(rows[0].amount)}` : `${inr(rows.reduce((t, r) => t + money(r.amount), 0))} in total`}
    actions={<><Button onClick={onClose} disabled={busy}>Cancel</Button><Button variant="contained" color="error" onClick={run} disabled={busy || !free}>{busy ? 'Deleting…' : `Delete ${fmt(free)}`}</Button></>}>
    <Stack gap={2}>{paid > 0 && <Alert severity="warning">{fmt(paid)} {paid === 1 ? 'entry has' : 'entries have'} a payment and will be kept. Cancel or refund the payment first.</Alert>}<Alert severity="info">This cannot be undone. The change log keeps a copy of what was deleted.</Alert>
      <TextField label="Reason *" value={remarks} onChange={e => { setRemarks(e.target.value); setError(''); }} multiline minRows={2} error={!!error} helperText={error || 'At least 5 characters'} inputProps={{ maxLength: 500 }} /></Stack>
  </Popup>;
}
export function UploadDialog({ screen, onClose, onDone }) {
  const [rows, setRows] = useState(null), [name, setName] = useState(''), [check, setCheck] = useState(null), [error, setError] = useState(''), [busy, setBusy] = useState(false), input = useRef(null);
  const read = async file => {
    if (!file) return; setError(''); setCheck(null); setRows(null); setName(file.name);
    if (!/\.(xlsx|xls|csv)$/i.test(file.name)) { setError('Choose an Excel or CSV file'); return; }
    if (file.size > 8 * 1024 * 1024) { setError('The file is larger than 8 MB'); return; }
    setBusy(true);
    try { const list = readLedgerSheet(XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: false })); if (!list.length) throw Error('The file has no rows, or its headings do not match the template'); const { data } = await post('/reports/ledger/bulk', { screen, rows: list }); setRows(list); setCheck(data); } catch (e) { setError(msg(e, 'Unable to read this file')); } finally { setBusy(false); }
  };
  const save = async () => { setBusy(true); setError(''); try { const { data } = await post('/reports/ledger/bulk', { screen, rows, save: true }); onDone(`${fmt(data.inserted)} entries added${data.errors.length ? `, ${fmt(data.errors.length)} rows skipped` : ''}`); } catch (e) { setError(msg(e, 'Unable to upload')); setBusy(false); } };
  return <Popup open onClose={busy ? undefined : onClose} width="md" color="#0d9488" icon={UploadFile} title="Upload ledger entries" subtitle="Add many entries from one Excel file"
    actions={<><Button onClick={onClose} disabled={busy}>Cancel</Button><Button variant="contained" onClick={save} disabled={busy || !check?.ready}>{busy ? 'Please wait…' : `Save ${fmt(check?.ready)} entries`}</Button></>}>
    <Stack gap={2}>{busy && <LinearProgress />}{error && <Alert severity="error">{error}</Alert>}
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
        <Card elevation={0} sx={panel}><T bold>1. Download the template</T><T muted size={13} sx={{ my: 1 }}>It has two sample rows and a sheet that explains each column. Replace the samples with your own rows.</T><Button variant="outlined" startIcon={<FileDownload />} onClick={() => XLSX.writeFile(ledgerTemplate(), 'student-ledger-template.xlsx')}>Template</Button></Card>
        <Card elevation={0} sx={panel}><T bold>2. Choose your file</T><T muted size={13} sx={{ my: 1 }}>{name || 'Every row is checked before anything is saved.'}</T><Button variant="contained" startIcon={<UploadFile />} disabled={busy} onClick={() => input.current.click()}>Choose file</Button><input ref={input} hidden type="file" aria-label="Ledger file" accept=".xlsx,.xls,.csv" onChange={e => { read(e.target.files[0]); e.target.value = ''; }} /></Card>
      </Box>
      {check && <Alert severity={check.ready ? 'success' : 'warning'}>{fmt(check.ready)} rows are ready ({inr(check.amount)}). {check.errors.length ? `${fmt(check.errors.length)} rows have a problem and will be skipped.` : 'No problems found.'}</Alert>}
      {check?.errors.length > 0 && <Box sx={{ maxHeight: 260, overflow: 'auto' }}><Table size="small" stickyHeader><TableHead><TableRow><TableCell width={90}>Excel row</TableCell><TableCell>Problem</TableCell></TableRow></TableHead><TableBody>{check.errors.slice(0, 300).map((x, i) => <TableRow key={i}><TableCell>{x.row}</TableCell><TableCell>{x.message}</TableCell></TableRow>)}</TableBody></Table></Box>}
    </Stack>
  </Popup>;
}
export function LogDialog({ entry, onClose }) {
  const [log, setLog] = useState(null), [error, setError] = useState('');
  useEffect(() => { get('/reports/ledger/log', entry?._id ? { id: entry._id } : {}).then(r => setLog(r.data.log)).catch(e => setError(msg(e, 'Unable to load the change log'))); }, [entry]);
  const old = (entry?.approvalhistory || []).filter(h => h.action);
  return <Popup open onClose={onClose} color="#475569" icon={History} title="Change log" subtitle={entry?._id ? `${entry.student} · ${entry.feeitem}` : 'The last 300 changes made from this dashboard'}>
    {error && <Alert severity="error">{error}</Alert>}{!log && !error && <LinearProgress />}
    {log && !log.length && !old.length && <Empty title="No changes yet" text="Changes made from this dashboard are listed here." />}
    <Stack gap={1.25}>{(log || []).map(x => <Box key={x._id} sx={{ borderLeft: '3px solid', borderColor: x.action === 'Deleted' ? '#dc2626' : x.action === 'Edited' ? '#4f46e5' : '#0d9488', pl: 1.75, py: 0.5 }}><T bold>{x.action}{!entry?._id && ` · ${x.student || ''} (${x.regno || ''}) · ${x.feeitem || ''}`}</T><T muted size={12.5}>{new Date(x.createdAt).toLocaleString('en-IN')} · {x.username || x.user}</T>
      {x.action !== 'Deleted' && x.changes.map(c => <T key={c.field} size={13}>{labelOf(c.field)}: {String(show(c.field, c.from) || 'blank')} → {String(show(c.field, c.to) || 'blank')}</T>)}{x.remarks && <T size={13}>Reason: {x.remarks}</T>}</Box>)}
      {old.length > 0 && <><T bold sx={{ mt: 1 }}>Approvals and concessions</T>{[...old].reverse().map((h, i) => <Box key={i} sx={{ borderLeft: '3px solid #cbd5e1', pl: 1.75 }}><T>{h.action}{h.newconcession !== undefined && h.newconcession !== null ? `: ${inr(h.oldconcession)} → ${inr(h.newconcession)}` : ''}</T><T muted size={12.5}>{h.date ? new Date(h.date).toLocaleString('en-IN') : ''} · {h.user}{h.remarks ? ` · ${h.remarks}` : ''}</T></Box>)}</>}</Stack>
  </Popup>;
}
const NoRight = ({ allowed, title, path }) => (allowed ? null : <Alert severity="info" sx={{ borderRadius: '14px' }}>You can view this screen. To make changes, ask an admin to grant <b>{title}</b> ({path}) in Menu access.</Alert>);
const PATH = { master: '/studentledgermaster', crud: '/studentledgercrud', adjust: '/studentledgeradjustment' };
const useChoices = () => { const [c, set] = useState(null); useEffect(() => { let live = true; get('/reports/options', { source: 'ledger' }).then(r => live && set(r.data)).catch(() => {}); return () => { live = false; }; }, []); return c; };
const FILTERS = { key: 'ledger', source: 'ledger', primary: BASE.primary, more: BASE.more, dates: '' };
const totalsKpis = t => [moneyKpi('Amount', t.amount, '#2563eb', ReceiptLong), moneyKpi('Paid', t.paid, '#0d9488', Payments), moneyKpi('Concession', t.concession, '#7c3aed', Percent), moneyKpi('Balance', t.balance, '#e11d48', HourglassBottom), { label: 'Students', value: fmt(t.students), note: `${fmt(t.count)} entries`, color: '#0369a1', icon: Groups }];

/* ---------- Student ledger master ---------- */
const MASTER_COLS = ['student', 'regno', 'academicyear', 'program', 'programcode', 'semester', 'feegroup', 'feeitem', 'feecategory', 'installment', 'amount', 'paid', 'concession', 'balance', 'status', 'classdate', 'duedate', 'paiddate', 'paymode', 'paydetails', 'feebook', 'cashbook', 'regulation', 'major', 'minor', 'refundable', 'Latefinedue', 'Latefinepaid', 'refundamount', 'refundedamount', 'comments', 'feeid', 'name', 'user'];
const HIDDEN = Object.fromEntries(['programcode', 'feecategory', 'installment', 'paymode', 'paydetails', 'feebook', 'cashbook', 'regulation', 'major', 'minor', 'refundable', 'Latefinedue', 'Latefinepaid', 'refundamount', 'refundedamount', 'comments', 'feeid', 'name', 'user', 'classdate'].map(f => [f, false]));
export function LedgerMaster({ year, can, institution, onToast }) {
  const choices = useChoices(), [query, setQuery] = useState({ filters: year ? { academicyear: [year] } : {}, from: '', to: '' }), [data, setData] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState(''), [ids, setIds] = useState([]), [popup, setPopup] = useState(null), seq = useRef(0);
  const load = useCallback(async () => { const n = ++seq.current; setBusy(true); setError(''); try { const r = await post('/reports/ledger/list', query); if (n === seq.current) { setData(r.data); setIds([]); } } catch (e) { if (n === seq.current) setError(msg(e, 'Unable to load the ledger')); } finally { if (n === seq.current) setBusy(false); } }, [query]);
  useEffect(() => { load(); }, [load]);
  const done = t => { setPopup(null); onToast(t); load(); };
  const columns = useMemo(() => [{ field: 'actions', headerName: '', width: can ? 118 : 50, sortable: false, filterable: false, disableColumnMenu: true, renderCell: ({ row }) => <>{can && <><Tooltip title="Edit"><IconButton size="small" color="primary" aria-label={`Edit ${row.feeitem} of ${row.student}`} onClick={() => setPopup({ kind: 'edit', row })}><Edit fontSize="small" /></IconButton></Tooltip><Tooltip title="Delete"><IconButton size="small" color="error" aria-label={`Delete ${row.feeitem} of ${row.student}`} onClick={() => setPopup({ kind: 'delete', rows: [row] })}><DeleteOutline fontSize="small" /></IconButton></Tooltip></>}<Tooltip title="Change log"><IconButton size="small" aria-label="Change log" onClick={() => setPopup({ kind: 'log', row })}><History fontSize="small" /></IconButton></Tooltip></> }, ...cols(MASTER_COLS.map(f => [f, labelOf(f)]))], [can]);
  const make = () => ({ institution, title: 'Student ledger master', by: global1.name, totals: totalsKpis(data.totals).map(k => [k.label, k.note?.startsWith('₹') ? k.note : k.value]), sections: [{ title: 'Ledger entries', columns: MASTER_COLS.map(f => [f, labelOf(f)]), rows: data.rows, detail: true }] });
  const rows = data?.rows || [], hidden = useMemo(() => ({ pagination: { paginationModel: { pageSize: 25 } }, columns: { columnVisibilityModel: HIDDEN } }), []);
  return <Stack gap={2.5}>
    <NoRight allowed={can} title="Student ledger master" path={PATH.master} />
    <FilterBar report={FILTERS} value={query} choices={choices} busy={busy} onRun={setQuery} />
    <Stack direction="row" gap={1} flexWrap="wrap" alignItems="center"><Box sx={{ mr: 'auto' }}><Applied report={FILTERS} value={query} programs={choices?.programs} onChange={setQuery} /></Box>
      {can && <><Button variant="contained" startIcon={<Add />} onClick={() => setPopup({ kind: 'edit', row: {} })} sx={{ borderRadius: '10px' }}>Add entry</Button><Button variant="outlined" startIcon={<UploadFile />} onClick={() => setPopup({ kind: 'upload' })} sx={{ borderRadius: '10px' }}>Upload Excel</Button></>}
      <Output name="Student ledger master" make={make} disabled={!rows.length || busy} /><Button startIcon={<History />} onClick={() => setPopup({ kind: 'log' })}>Change log</Button></Stack>
    {busy && <LinearProgress />}{error && <Alert severity="error">{error}</Alert>}
    {data && <><Kpis items={totalsKpis(data.totals)} /><Cut data={data} />
      {rows.length ? <Card elevation={0} sx={panel}><Stack direction="row" alignItems="center" sx={{ mb: 1, minHeight: 40 }}><T bold size={17} sx={{ mr: 'auto' }}>{ids.length ? `${fmt(ids.length)} selected` : `${fmt(rows.length)} entries`}</T>{can && ids.length > 0 && <Button color="error" variant="contained" startIcon={<DeleteOutline />} onClick={() => { const s = new Set(ids); setPopup({ kind: 'delete', rows: rows.filter(r => s.has(r._id)) }); }} disabled={ids.length > 1000}>{ids.length > 1000 ? 'Select up to 1,000' : 'Delete selected'}</Button>}</Stack>
        <List height={620} rows={rows} columns={columns} checkboxSelection={can} rowSelectionModel={ids} onRowSelectionModelChange={setIds} initialState={hidden} /></Card> : <Empty title="No ledger entries" text="Nothing matches these filters. Remove a filter, or add an entry." />}</>}
    {popup?.kind === 'edit' && <EntryDialog entry={popup.row} screen="master" choices={choices} onClose={() => setPopup(null)} onSaved={done} />}
    {popup?.kind === 'delete' && <DeleteDialog rows={popup.rows} screen="master" onClose={() => setPopup(null)} onDone={done} />}
    {popup?.kind === 'upload' && <UploadDialog screen="master" onClose={() => setPopup(null)} onDone={done} />}
    {popup?.kind === 'log' && <LogDialog entry={popup.row} onClose={() => setPopup(null)} />}
  </Stack>;
}

/* ---------- student cards, shared by CRUD and adjustment ---------- */
const SearchBox = memo(function SearchBox({ onSearch }) {
  const [t, setT] = useState(''), first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return undefined; } const id = setTimeout(() => onSearch(t.trim()), 350); return () => clearTimeout(id); }, [t, onSearch]);
  return <Box sx={{ ...inputScope, flex: 1, minWidth: 220, maxWidth: 420 }}><FieldTheme><TextField fullWidth size="small" value={t} onChange={e => setT(e.target.value)} placeholder="Student name, reg no or email" inputProps={{ 'aria-label': 'Search students' }} InputProps={{ startAdornment: <InputAdornment position="start"><Search /></InputAdornment> }} /></FieldTheme></Box>;
});
function StudentPicker({ year, choices, revision, color, onOpen, actions }) {
  const [query, setQuery] = useState({ filters: year ? { academicyear: [year] } : {}, from: '', to: '' }), [search, setSearch] = useState(''), [due, setDue] = useState(false), [page, setPage] = useState(0), [data, setData] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState(''), seq = useRef(0);
  useEffect(() => { const n = ++seq.current; setBusy(true); setError(''); post('/reports/ledger/students', { filters: query.filters, search, due, page }).then(r => { if (n === seq.current) setData(r.data); }).catch(e => { if (n === seq.current) setError(msg(e, 'Unable to load students')); }).finally(() => { if (n === seq.current) setBusy(false); }); }, [query, search, due, page, revision]);
  const find = useCallback(s => { setPage(0); setSearch(s); }, []), run = useCallback(q => { setPage(0); setQuery(q); }, []), total = data?.totals.students || 0;
  return <>
    <FilterBar report={FILTERS} value={query} choices={choices} busy={busy} onRun={run} />
    <Applied report={FILTERS} value={query} programs={choices?.programs} onChange={run} />
    <Stack direction="row" gap={1.5} flexWrap="wrap" alignItems="center"><SearchBox onSearch={find} /><FormControlLabel control={<Switch checked={due} onChange={e => { setPage(0); setDue(e.target.checked); }} />} label="Only with a balance" sx={{ mr: 'auto' }} />{actions}</Stack>
    {busy && <LinearProgress />}{error && <Alert severity="error">{error}</Alert>}
    {data && <><Kpis items={totalsKpis(data.totals)} />
      {data.students.length ? <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))' }}>{data.students.map(s => <Card key={s.regno} elevation={0} sx={cardSx(color)}><CardActionArea onClick={() => onOpen(s, query.filters)} aria-label={`Open ${s.student}`} sx={{ p: 2.25, height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch', justifyContent: 'flex-start' }}>
        <T bold size={16}>{s.student}</T><T muted size={13}>{s.regno}</T><T muted size={13}>{[s.program, s.semester && `Semester ${s.semester}`].filter(Boolean).join(' · ')}</T>
        <Box sx={{ display: 'flex', gap: '2px', height: 8, mt: 'auto' }}>{[['paid', '#0d9488'], ['concession', '#7c3aed'], ['balance', '#e11d48']].filter(([f]) => s[f] > 0).map(([f, c]) => <Box key={f} sx={{ flex: s[f], bgcolor: c, borderRadius: '4px' }} />)}</Box>
        <Stack direction="row" justifyContent="space-between" sx={{ mt: 1 }}>{[['Amount', s.amount], ['Paid', s.paid], ['Balance', s.balance]].map(([l, n]) => <Box key={l}><T muted size={12}>{l}</T><T bold size={14.5}>{inr(n)}</T></Box>)}</Stack><T muted size={12.5} sx={{ mt: 0.75 }}>{fmt(s.count)} entries</T>
      </CardActionArea></Card>)}</Box> : <Empty title="No students found" text="Only students who already have a ledger entry are listed. Change the search or filters." />}
      {total > data.size && <Stack direction="row" justifyContent="center" alignItems="center" gap={2}><Button disabled={!page || busy} onClick={() => setPage(p => p - 1)}>Previous</Button><T muted>{fmt(page * data.size + 1)}–{fmt(Math.min(total, (page + 1) * data.size))} of {fmt(total)} students</T><Button disabled={(page + 1) * data.size >= total || busy} onClick={() => setPage(p => p + 1)}>Next</Button></Stack>}</>}
  </>;
}
const useStudentRows = (student, filters) => {
  const [rows, setRows] = useState(null), [error, setError] = useState(''), [n, setN] = useState(0);
  useEffect(() => { let live = true; post('/reports/ledger/list', { filters: { ...filters, regno: [student.regno] } }).then(r => { if (live) setRows(r.data.rows); }).catch(e => { if (live) setError(msg(e, 'Unable to load the entries')); }); return () => { live = false; }; }, [student, filters, n]);
  return { rows, error, reload: () => setN(x => x + 1) };
};
const all = {};

/* ---------- Student ledger CRUD ---------- */
function StudentEntries({ student, can, choices, institution, onClose, onChanged }) {
  const { rows, error, reload } = useStudentRows(student, all), [popup, setPopup] = useState(null), t = f => (rows || []).reduce((x, r) => x + money(r[f]), 0);
  const done = text => { setPopup(null); reload(); onChanged(text); };
  const make = () => ({ institution, title: 'Student ledger', subtitle: `${student.student} · ${student.regno} · ${student.program}`, by: global1.name, totals: ['amount', 'paid', 'concession', 'balance'].map(f => [labelOf(f), inr(t(f))]), sections: [{ title: 'Ledger entries', columns: ['academicyear', 'semester', 'feegroup', 'feeitem', 'amount', 'paid', 'concession', 'balance', 'duedate', 'paiddate', 'paymode', 'paydetails', 'status', 'comments'].map(f => [f, labelOf(f)]), rows, detail: true }] });
  const base = rows?.[0] || {};
  return <Popup open onClose={onClose} width="lg" icon={ReceiptLong} title={student.student} subtitle={`${student.regno} · ${student.program} · all years`} actions={<>{can && <Button variant="contained" startIcon={<Add />} disabled={!rows} onClick={() => setPopup({ kind: 'edit', row: Object.fromEntries(['student', 'regno', 'academicyear', 'semester', 'programcode', 'program', 'regulation', 'admissionyear', 'institution', 'major', 'minor'].map(f => [f, base[f] || student[f] || ''])) })} sx={{ mr: 'auto' }}>Add entry</Button>}<Output name={`Student-ledger-${student.regno}`} make={make} disabled={!rows?.length} /><Button onClick={onClose}>Close</Button></>}>
    {error && <Alert severity="error">{error}</Alert>}{!rows && !error && <LinearProgress />}
    {rows && <Stack gap={2}><Stack direction="row" gap={1} flexWrap="wrap">{['amount', 'paid', 'concession', 'balance'].map(f => <Chip key={f} label={`${labelOf(f)} ${inr(t(f))}`} sx={{ fontWeight: 700 }} />)}</Stack>
      <Box sx={{ overflow: 'auto' }}><Table size="small"><TableHead><TableRow>{['Year / semester', 'Fee', 'Amount', 'Paid', 'Concession', 'Balance', 'Due', 'Status', ''].map((h, i) => <TableCell key={i} align={i > 1 && i < 6 ? 'right' : 'left'}>{h}</TableCell>)}</TableRow></TableHead>
        <TableBody>{rows.map(r => <TableRow key={r._id} hover><TableCell>{r.academicyear}<T muted size={12.5}>{r.semester && `Semester ${r.semester}`}</T></TableCell><TableCell><T bold>{r.feeitem}</T><T muted size={12.5}>{r.feegroup}</T></TableCell>{['amount', 'paid', 'concession', 'balance'].map(f => <TableCell key={f} align="right">{inr(r[f])}</TableCell>)}<TableCell>{show('duedate', r.duedate)}</TableCell><TableCell>{r.status}</TableCell>
          <TableCell sx={{ whiteSpace: 'nowrap' }}>{can && <><IconButton size="small" color="primary" aria-label={`Edit ${r.feeitem}`} onClick={() => setPopup({ kind: 'edit', row: r })}><Edit fontSize="small" /></IconButton><Tooltip title={money(r.paid) > 0 ? 'Has a payment, so it cannot be deleted' : 'Delete'}><span><IconButton size="small" color="error" aria-label={`Delete ${r.feeitem}`} disabled={money(r.paid) > 0} onClick={() => setPopup({ kind: 'delete', rows: [r] })}><DeleteOutline fontSize="small" /></IconButton></span></Tooltip></>}<IconButton size="small" aria-label={`Change log of ${r.feeitem}`} onClick={() => setPopup({ kind: 'log', row: r })}><History fontSize="small" /></IconButton></TableCell></TableRow>)}</TableBody></Table></Box></Stack>}
    {popup?.kind === 'edit' && <EntryDialog entry={popup.row} screen="crud" choices={choices} onClose={() => setPopup(null)} onSaved={done} />}
    {popup?.kind === 'delete' && <DeleteDialog rows={popup.rows} screen="crud" onClose={() => setPopup(null)} onDone={done} />}
    {popup?.kind === 'log' && <LogDialog entry={popup.row} onClose={() => setPopup(null)} />}
  </Popup>;
}
export function LedgerCrud({ year, can, institution, onToast }) {
  const choices = useChoices(), [open, setOpen] = useState(null), [popup, setPopup] = useState(''), [rev, setRev] = useState(0), changed = t => { onToast(t); setRev(n => n + 1); };
  return <Stack gap={2.5}><NoRight allowed={can} title="Student ledger CRUD" path={PATH.crud} />
    <StudentPicker year={year} choices={choices} revision={rev} color="#4f46e5" onOpen={s => setOpen(s)} actions={can && <><Button variant="contained" startIcon={<Add />} onClick={() => setPopup('add')} sx={{ borderRadius: '10px' }}>Add entry</Button><Button variant="outlined" startIcon={<UploadFile />} onClick={() => setPopup('upload')} sx={{ borderRadius: '10px' }}>Upload Excel</Button></>} />
    {open && <StudentEntries student={open} can={can} choices={choices} institution={institution} onClose={() => setOpen(null)} onChanged={changed} />}
    {popup === 'add' && <EntryDialog entry={all} screen="crud" choices={choices} onClose={() => setPopup('')} onSaved={t => { setPopup(''); changed(t); }} />}
    {popup === 'upload' && <UploadDialog screen="crud" onClose={() => setPopup('')} onDone={t => { setPopup(''); changed(t); }} />}
  </Stack>;
}

/* ---------- Student ledger adjustment ---------- */
function Adjust({ student, filters, can, institution, onClose, onChanged }) {
  const { rows, error: loadError, reload } = useStudentRows(student, filters), [draft, setDraft] = useState({}), [errors, setErrors] = useState({}), [remarks, setRemarks] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false), [log, setLog] = useState(null);
  const now = r => (draft[r._id] === undefined ? money(r.concession) : money(draft[r._id])), most = r => Math.max(0, money(money(r.amount) - money(r.paid)));
  const changed = (rows || []).filter(r => draft[r._id] !== undefined && (draft[r._id] === '' || Number(draft[r._id]) !== money(r.concession)));
  const save = async () => {
    const e = {}; for (const r of changed) { const v = draft[r._id]; if (v === '' || !(Number(v) >= 0)) e[r._id] = 'Enter 0 or more'; else if (money(v) > most(r)) e[r._id] = `At most ${inr(most(r))}`; }
    if (remarks.trim().length < 5) e.remarks = 'Give a reason of at least 5 characters';
    setErrors(e); if (Object.keys(e).length) return;
    setBusy(true); setError('');
    try { const { data } = await post('/reports/ledger/concession', { remarks: remarks.trim(), items: changed.map(r => ({ id: r._id, concession: Number(draft[r._id]), was: was(r) })) }); setDraft({}); setRemarks(''); reload(); onChanged(`Concession saved for ${fmt(data.saved)} fee items${data.failed.length ? `; ${data.failed.length} changed meanwhile, check them again` : ''}`); } catch (x) { setErrors(serverErrors(x)); setError(msg(x, 'Unable to save')); } finally { setBusy(false); }
  };
  const sum = f => (rows || []).reduce((t, r) => t + (f === 'concession' ? now(r) : f === 'balance' ? money(r.amount) - money(r.paid) - now(r) : money(r[f])), 0);
  const groups = f => [...(rows || []).reduce((m, r) => { const k = r[f] || 'Not specified', g = m.get(k) || { label: k, count: 0, amount: 0, paid: 0, concession: 0, balance: 0 }; g.count++; for (const x of ['amount', 'paid', 'concession', 'balance']) g[x] += money(r[x]); return m.set(k, g); }, new Map()).values()];
  const G = ['count', 'amount', 'paid', 'concession', 'balance'].map(f => [f, labelOf(f)]);
  const make = () => ({ institution, title: 'Student ledger', subtitle: `${student.student} · ${student.regno} · ${student.program}`, by: global1.name, totals: ['amount', 'paid', 'concession', 'balance'].map(f => [labelOf(f), inr(rows.reduce((t, r) => t + money(r[f]), 0))]),
    sections: [{ title: 'By fee group', columns: [['label', 'Fee group'], ...G], rows: groups('feegroup') }, { title: 'By fee item', columns: [['label', 'Fee item'], ...G], rows: groups('feeitem') }, { title: 'Ledger entries', columns: ['academicyear', 'semester', 'feegroup', 'feeitem', 'amount', 'paid', 'concession', 'balance', 'duedate', 'status', 'comments'].map(f => [f, labelOf(f)]), rows, detail: true }] });
  return <Popup open onClose={busy ? undefined : onClose} width="lg" color="#7c3aed" icon={Percent} title={student.student} subtitle={`${student.regno} · ${student.program}`} actions={<><Box sx={{ mr: 'auto' }}><Output name={`Student-ledger-${student.regno}`} make={make} disabled={!rows?.length || changed.length > 0} /></Box><Button onClick={onClose} disabled={busy}>Close</Button>{can && <Button variant="contained" onClick={save} disabled={busy || !changed.length}>{busy ? 'Saving…' : `Save ${changed.length || ''} change${changed.length === 1 ? '' : 's'}`}</Button>}</>}>
    {(error || loadError) && <Alert severity="error" sx={{ mb: 2 }}>{error || loadError}</Alert>}{!rows && !loadError && <LinearProgress />}
    {rows && <Stack gap={2}><Stack direction="row" gap={1} flexWrap="wrap">{['amount', 'paid', 'concession', 'balance'].map(f => <Chip key={f} label={`${labelOf(f)} ${inr(sum(f))}`} sx={{ fontWeight: 700 }} color={changed.length && ['concession', 'balance'].includes(f) ? 'secondary' : 'default'} />)}</Stack>
      <Box sx={{ overflow: 'auto' }}><Table size="small"><TableHead><TableRow>{['Fee', 'Year / semester', 'Amount', 'Paid', 'Concession', 'New balance', 'Status', ''].map((h, i) => <TableCell key={i} align={i > 1 && i < 6 ? 'right' : 'left'}>{h}</TableCell>)}</TableRow></TableHead>
        <TableBody>{rows.map(r => <TableRow key={r._id} sx={{ bgcolor: changed.includes(r) ? '#f5f3ff' : undefined }}><TableCell><T bold>{r.feeitem}</T><T muted size={12.5}>{r.feegroup}</T></TableCell><TableCell>{r.academicyear}<T muted size={12.5}>{r.semester && `Semester ${r.semester}`}</T></TableCell><TableCell align="right">{inr(r.amount)}</TableCell><TableCell align="right">{inr(r.paid)}</TableCell>
          <TableCell align="right"><TextField size="small" type="number" disabled={!can || busy || (!most(r) && !money(r.concession))} value={draft[r._id] ?? String(money(r.concession))} onChange={e => { const x = e.target.value; setDraft(d => ({ ...d, [r._id]: x })); setErrors(o => ({ ...o, [r._id]: undefined })); }} error={!!errors[r._id]} helperText={errors[r._id] || undefined} inputProps={{ min: 0, max: most(r), step: '0.01', 'aria-label': `Concession for ${r.feeitem}` }} sx={{ width: 140 }} /></TableCell>
          <TableCell align="right">{inr(money(r.amount) - money(r.paid) - now(r))}</TableCell><TableCell>{r.status}</TableCell><TableCell><IconButton size="small" aria-label={`Change log of ${r.feeitem}`} onClick={() => setLog(r)}><History fontSize="small" /></IconButton></TableCell></TableRow>)}</TableBody></Table></Box>
      {can && changed.length > 0 && <><TextField label="Reason *" value={remarks} onChange={e => { setRemarks(e.target.value); setErrors(o => ({ ...o, remarks: undefined })); }} multiline minRows={2} error={!!errors.remarks} helperText={errors.remarks || 'Saved with each changed fee item'} inputProps={{ maxLength: 500 }} /><Alert severity="info">A changed fee item goes back to status “Added”, so it needs ledger approval again.</Alert></>}</Stack>}
    {log && <LogDialog entry={log} onClose={() => setLog(null)} />}
  </Popup>;
}
export function LedgerAdjust({ year, can, institution, onToast }) {
  const choices = useChoices(), [open, setOpen] = useState(null), [rev, setRev] = useState(0);
  return <Stack gap={2.5}><NoRight allowed={can} title="Student ledger adjustment" path={PATH.adjust} />
    <StudentPicker year={year} choices={choices} revision={rev} color="#7c3aed" onOpen={(s, filters) => setOpen({ s, filters })} />
    {open && <Adjust student={open.s} filters={open.filters} can={can} institution={institution} onClose={() => setOpen(null)} onChanged={t => { onToast(t); setRev(n => n + 1); }} />}
  </Stack>;
}
