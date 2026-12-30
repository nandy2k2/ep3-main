// Fees dashboard admin > Fees setup > Quotas and categories: the lists behind the Quota and Category dropdowns.
// AddNames is also opened from the two assign popups, beside the dropdowns.
import React, { memo, useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Alert, Avatar, Box, Button, Card, Chip, CircularProgress, IconButton, InputAdornment, Skeleton, Stack, Switch, TextField, Tooltip } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { Add, CategoryOutlined, CloudUpload, DeleteOutline, EditOutlined, FormatListBulleted, GroupsOutlined, LockOutlined, Search, WorkspacesOutlined } from '@mui/icons-material';
import { get, post, msg, fmt } from './feesDashboardApi';
import { BigBox, Badge, Empty } from './feesDashboardUi';
import { Kpis, Output, Popup, T, panel } from './FeesReportParts';
import { Shell } from './FeesDeskKit';
import { DeskUpload } from './MiscFees';
import global1 from './global1';

const COLOR = '#be185d', low = v => String(v || '').trim().toLowerCase();
export const FEE_LISTS = 'fee-lists';
export const listCrumbs = v => (v === FEE_LISTS ? [['Quotas and categories', { view: v }]] : []);
export const LISTS = {
  quota: { label: 'Quota', many: 'Quotas', max: 60, color: '#7c3aed', icon: WorkspacesOutlined, example: 'Management, Government, NRI', text: 'How the student was admitted. Saved in Quota master.' },
  category: { label: 'Category', many: 'Categories', max: 40, color: '#0f766e', icon: CategoryOutlined, example: 'EWS, SEBC, Minority', text: 'General, SC, ST and OBC are always there. Others are saved in Category master.' }
};
export const splitNames = v => String(v || '').split(/[,;\n]/).map(x => x.trim().replace(/\s+/g, ' ')).filter(Boolean);
export function nameError(kind, s) {
  const { max } = LISTS[kind];
  return s.length < 2 || s.length > max ? `Use 2 to ${max} letters` : /[|<>]/.test(s) ? 'Do not use | < or >' : /^(na|n\/a|all|any|none|both)$/i.test(s) ? 'This name has a special meaning in fee structures' : '';
}
export function namesError(kind, value, have = []) {
  const list = splitNames(value), seen = new Set(), known = new Set(have.map(low)); if (!list.length) return `Enter at least one ${low(LISTS[kind].label)}`; if (list.length > 50) return 'Add at most 50 at a time';
  for (const n of list) { const e = nameError(kind, n); if (e) return `${n}: ${e}`; if (seen.has(low(n))) return `${n} is entered twice`; if (known.has(low(n))) return `${n} is already in the list`; seen.add(low(n)); }
  return '';
}
const solidOf = color => ({ bgcolor: color, borderRadius: '12px', fontWeight: 700, '&:hover': { bgcolor: color, filter: 'brightness(.92)' } });

export function ListsBox({ revision, go }) {
  const [s, setS] = useState(null), n = v => (v === undefined ? '–' : fmt(v));
  useEffect(() => { const c = new AbortController(); get('/dropdowns/summary', {}, c.signal).then(r => setS(r.data)).catch(() => {}); return () => c.abort(); }, [revision]);
  return <BigBox icon={FormatListBulleted} color={COLOR} title="Quotas and categories" text="Add or edit the choices of the Quota and Category dropdowns used when a fee structure is assigned." stats={[[n(s?.quotas), 'quotas', LISTS.quota.color], [n(s?.categories), 'categories', LISTS.category.color]]} action="Open quotas and categories" onClick={() => go({ view: FEE_LISTS })} />;
}

// Its draft lives here, so typing does not re-render the popup or page behind it.
export const AddNames = memo(function AddNames({ kind, have = [], start = '', onClose, onAdded }) {
  const K = LISTS[kind], [value, setValue] = useState(start), [tried, setTried] = useState(false), [busy, setBusy] = useState(false), [server, setServer] = useState(''), wrong = namesError(kind, value, have), error = server || (tried ? wrong : ''), list = splitNames(value);
  const save = async () => { setTried(true); if (wrong) return; setBusy(true); setServer(''); try { const { data } = await post('/dropdowns/add', { kind, names: list }); onAdded(data); } catch (e) { setServer(msg(e, 'Unable to add')); setBusy(false); } };
  return <Popup open onClose={busy ? undefined : onClose} title={`Add ${low(K.many)}`} subtitle={K.text} icon={K.icon} color={K.color} width="sm" actions={<><Button disabled={busy} onClick={onClose}>Cancel</Button><Button variant="contained" disabled={busy} startIcon={busy ? <CircularProgress size={16} color="inherit" /> : <Add />} onClick={save} sx={solidOf(K.color)}>{list.length > 1 ? `Add ${list.length}` : 'Add'}</Button></>}>
    <TextField autoFocus fullWidth multiline minRows={2} label={`${K.many} *`} value={value} onChange={e => { setValue(e.target.value); setServer(''); }} error={!!error} helperText={error || `For more than one, use commas or new lines. Example: ${K.example}`} />
    {list.length > 0 && !wrong && <Stack direction="row" gap={1} flexWrap="wrap" sx={{ mt: 2 }}>{list.map(n => <Chip key={n} label={n} sx={{ fontWeight: 700, color: K.color, bgcolor: alpha(K.color, 0.1) }} />)}</Stack>}
    <T muted size={13} sx={{ mt: 2 }}>The same list is used in the student form, uploads and fee collection. Write the name exactly as it should be on the student.</T>
  </Popup>;
});
export const AddButton = ({ kind, onClick }) => <Button size="small" startIcon={<Add />} onClick={onClick} aria-label={`Add ${low(LISTS[kind].label)}`} sx={{ color: LISTS[kind].color, fontWeight: 700, whiteSpace: 'nowrap' }}>Add {low(LISTS[kind].label)}</Button>;

const EditName = memo(function EditName({ row, onClose, onSaved }) {
  const K = LISTS[row.kind], [f, setF] = useState({ name: row.name, description: row.description, active: row.active }), [busy, setBusy] = useState(false), [error, setError] = useState(''), [server, setServer] = useState({});
  const set = patch => { setF(x => ({ ...x, ...patch })); setServer({}); setError(''); }, name = f.name.trim().replace(/\s+/g, ' '), locked = !!row.used, e = { name: (name !== row.name && nameError(row.kind, name)) || server.name, description: server.description };
  const save = async () => { if (e.name) return; setBusy(true); try { onSaved((await post('/dropdowns/update', { kind: row.kind, id: row._id, ...f, name })).data.message); } catch (x) { setServer(x?.response?.data?.errors || {}); setError(msg(x, 'Unable to save')); setBusy(false); } };
  return <Popup open onClose={busy ? undefined : onClose} title={`Edit ${row.name}`} subtitle={K.label} icon={K.icon} color={K.color} width="sm" actions={<><Button disabled={busy} onClick={onClose}>Cancel</Button><Button variant="contained" disabled={busy || !!e.name} onClick={save} sx={solidOf(K.color)}>Save</Button></>}><Stack gap={2}>
    <TextField label="Name *" value={f.name} disabled={locked} onChange={x => set({ name: x.target.value })} error={!!e.name} helperText={e.name || (locked ? `Used by ${row.used}, so the name cannot be changed.` : '')} />
    <TextField label="Description" value={f.description} onChange={x => set({ description: x.target.value })} inputProps={{ maxLength: 200 }} error={!!e.description} helperText={e.description || 'Optional'} />
    <Stack direction="row" alignItems="center"><Box sx={{ flex: 1 }}><T bold>Show in the dropdown</T><T muted size={13}>When it is off, saved assignments and students stay as they are.</T></Box><Switch checked={f.active === 'Yes'} onChange={x => set({ active: x.target.checked ? 'Yes' : 'No' })} inputProps={{ 'aria-label': 'Show in the dropdown' }} /></Stack>
    {error && !server.name && <Alert severity="error">{error}</Alert>}</Stack></Popup>;
});

const Row = memo(function Row({ r, busy, onEdit, onSwitch, onDelete }) {
  const K = LISTS[r.kind], on = r.active === 'Yes';
  return <Stack direction="row" gap={1.5} alignItems="center" sx={{ p: 1.5, borderRadius: '14px', border: '1px solid #e8edf5', bgcolor: on ? '#fff' : '#f8fafc', '&:hover': { borderColor: alpha(K.color, 0.4) } }}>
    <Avatar variant="rounded" sx={{ width: 38, height: 38, borderRadius: '12px', fontSize: 14, fontWeight: 800, color: on ? K.color : '#64748b', bgcolor: alpha(on ? K.color : '#64748b', 0.12) }}>{r.name.slice(0, 2).toUpperCase()}</Avatar>
    <Box sx={{ flex: 1, minWidth: 0 }}><T bold sx={{ overflowWrap: 'anywhere' }}>{r.name}</T><T muted size={12.5}>{fmt(r.students)} student{r.students === 1 ? '' : 's'} · {fmt(r.structures)} assignment{r.structures === 1 ? '' : 's'}{r.description ? ` · ${r.description}` : ''}</T></Box>
    {r.always ? <Chip size="small" icon={<LockOutlined />} label="Always there" /> : <><Switch checked={on} disabled={busy} onChange={() => onSwitch(r)} inputProps={{ 'aria-label': `Show ${r.name} in the dropdown` }} /><IconButton size="small" aria-label={`Edit ${r.name}`} onClick={() => onEdit(r)}><EditOutlined fontSize="small" /></IconButton>
      <Tooltip title={r.used ? `Used by ${r.used}. Switch it off instead.` : 'Delete'}><span><IconButton size="small" color="error" disabled={!!r.used || busy} aria-label={`Delete ${r.name}`} onClick={() => onDelete(r)}><DeleteOutline fontSize="small" /></IconButton></span></Tooltip></>}
  </Stack>;
});
const Panel = ({ kind, data, find, busy, onAdd, ...acts }) => {
  const K = LISTS[kind], rows = data.rows.filter(r => !find || low(`${r.name} ${r.description}`).includes(find));
  return <Card elevation={0} component="section" aria-label={K.many} sx={panel}><Stack direction="row" gap={1.5} alignItems="center" sx={{ mb: 2 }}><Badge icon={K.icon} color={K.color} size={44} /><Box sx={{ flex: 1, minWidth: 0 }}><T bold size={18}>{K.many}</T><T muted size={13}>{K.text}</T></Box><Button variant="contained" startIcon={<Add />} onClick={() => onAdd(kind)} sx={{ ...solidOf(K.color), whiteSpace: 'nowrap', flexShrink: 0 }}>Add {low(K.label)}</Button></Stack>
    {data.missing.length > 0 && !find && <Alert severity="warning" sx={{ mb: 2, borderRadius: '14px' }}><T bold size={13.5}>On students, but not in this list. Click one to add it.</T><Stack direction="row" gap={1} flexWrap="wrap" sx={{ mt: 1 }}>{data.missing.map(m => <Chip key={m.name} size="small" clickable icon={<Add />} label={`${m.name} (${fmt(m.students)})`} onClick={() => onAdd(kind, m.name)} />)}</Stack></Alert>}
    {rows.length ? <Stack gap={1} sx={{ maxHeight: 560, overflow: 'auto', pr: 0.5 }}>{rows.map(r => <Row key={r._id || r.name} r={r} busy={busy} {...acts} />)}</Stack> : <Empty title={find ? 'Nothing matches the search' : `No ${low(K.many)} yet`} text={find ? 'Try another word.' : `Add ${low(K.many)} such as ${K.example}.`} />}
  </Card>;
};
const Find = memo(function Find({ onFind }) { const [q, setQ] = useState(''); useEffect(() => { const t = setTimeout(() => onFind(low(q)), 250); return () => clearTimeout(t); }, [q, onFind]); return <TextField size="small" placeholder="Find a quota or category" value={q} onChange={e => setQ(e.target.value)} inputProps={{ 'aria-label': 'Find a quota or category' }} InputProps={{ startAdornment: <InputAdornment position="start"><Search /></InputAdornment> }} sx={{ width: { xs: '100%', sm: 300 } }} />; });

const COLUMNS = [['list', 'List'], ['name', 'Name'], ['description', 'Description'], ['shown', 'In the dropdown'], ['students', 'Students'], ['structures', 'Assignments']], SHOW = [['kind', 'List'], ['name', 'Name'], ['description', 'Description'], ['active', 'Active']];
const samples = [{ List: 'Quota', Name: 'Management', Description: 'Management seats', Active: 'Yes' }, { List: 'Quota', Name: 'NRI', Description: '', Active: 'Yes' }, { List: 'Category', Name: 'EWS', Description: 'Economically weaker section', Active: 'Yes' }];
const guide = [['List', 'Required. Quota or Category.'], ['Name', 'Required. As it is written on the student.'], ['Description', 'Optional, up to 200 letters.'], ['Active', 'Yes or No. Blank means Yes.']].map(([Column, How]) => ({ Column, 'How to fill': How }));

export default function FeeDropdowns({ onChanged, onToast }) {
  const [data, setData] = useState(null), [error, setError] = useState(''), [turn, setTurn] = useState(0), [q, setQ] = useState(''), [adding, setAdding] = useState(null), [editing, setEditing] = useState(null), [removing, setRemoving] = useState(null), [upload, setUpload] = useState(false), [busy, setBusy] = useState(false), find = useDeferredValue(q);
  useEffect(() => { const c = new AbortController(); setError(''); get('/dropdowns/list', {}, c.signal).then(r => setData(r.data)).catch(e => { if (!c.signal.aborted) setError(msg(e, 'Unable to load the lists')); }); return () => c.abort(); }, [turn]);
  const changed = useCallback(() => { setTurn(t => t + 1); onChanged(); }, [onChanged]), done = useCallback(text => { setAdding(null); setEditing(null); setRemoving(null); onToast(text); changed(); }, [changed, onToast]);
  const added = useCallback(d => done(d.message), [done]), closeAdd = useCallback(() => setAdding(null), []), closeEdit = useCallback(() => setEditing(null), []), openAdd = useCallback((kind, start = '') => setAdding({ kind, start }), []);
  const flip = useCallback(async r => { setBusy(true); setError(''); try { await post('/dropdowns/update', { kind: r.kind, id: r._id, name: r.name, description: r.description, active: r.active === 'Yes' ? 'No' : 'Yes' }); done(`${r.name} ${r.active === 'Yes' ? 'is hidden from' : 'shows in'} the dropdown`); } catch (e) { setError(msg(e, 'Unable to save')); } setBusy(false); }, [done]);
  const remove = async () => { setBusy(true); try { done((await post('/dropdowns/delete', { kind: removing.kind, id: removing._id })).data.message); } catch (e) { setRemoving(r => ({ ...r, error: msg(e, 'Unable to delete') })); } setBusy(false); };
  const rows = useMemo(() => (data ? [...data.quota.rows, ...data.category.rows] : []), [data]), acts = { onEdit: setEditing, onSwitch: flip, onDelete: setRemoving, onAdd: openAdd, busy, find };
  const line = { color: '#fff', borderColor: 'rgba(255,255,255,.55)', borderRadius: '12px', '&:hover': { borderColor: '#fff' } };
  return <Shell>
    <Box sx={{ p: 3, borderRadius: '22px', color: '#fff', background: 'linear-gradient(120deg, #831843, #be185d 45%, #7c3aed)' }}><Stack direction="row" gap={2} alignItems="center" flexWrap="wrap"><FormatListBulleted sx={{ fontSize: 44 }} /><Box sx={{ flex: 1, minWidth: 260 }}><T bold size={24}>Quotas and categories</T><T sx={{ opacity: 0.9 }}>The choices you see when you assign a fee structure to students.</T></Box><Button variant="outlined" startIcon={<CloudUpload />} disabled={!data} onClick={() => setUpload(true)} sx={line}>Upload from Excel</Button></Stack></Box>
    {error && <Alert severity="error" action={<Button onClick={() => setTurn(t => t + 1)}>Retry</Button>}>{error}</Alert>}
    {!data && !error && <Skeleton variant="rounded" height={360} />}
    {data && <><Kpis items={[{ label: 'Quotas in the dropdown', value: fmt(data.quotas.length), color: LISTS.quota.color, icon: WorkspacesOutlined }, { label: 'Categories in the dropdown', value: fmt(data.categories.length), color: LISTS.category.color, icon: CategoryOutlined }, { label: 'On students, not in the lists', value: fmt(data.quota.missing.length + data.category.missing.length), color: '#b45309', icon: GroupsOutlined }]} />
      <Stack direction="row" gap={1} flexWrap="wrap" alignItems="center"><Find onFind={setQ} /><Box sx={{ flex: 1 }} /><Output name="quotas_and_categories" disabled={!rows.length} make={() => ({ institution: data.institution, title: 'Quotas and categories', by: global1.name, subtitle: 'Choices of the fee structure dropdowns', sections: [{ title: 'Quotas and categories', columns: COLUMNS, rows: rows.map(r => ({ ...r, list: LISTS[r.kind].label, shown: r.active })), money: [], detail: true }] })} /></Stack>
      <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'repeat(2, minmax(0, 1fr))' }, alignItems: 'start' }}><Panel kind="quota" data={data.quota} {...acts} /><Panel kind="category" data={data.category} {...acts} /></Box></>}
    {adding && <AddNames key={`${adding.kind}${adding.start}`} kind={adding.kind} start={adding.start} have={data?.[adding.kind === 'quota' ? 'quotas' : 'categories']} onClose={closeAdd} onAdded={added} />}
    {editing && <EditName row={editing} onClose={closeEdit} onSaved={done} />}
    {removing && <Popup open onClose={busy ? undefined : () => setRemoving(null)} title={`Delete ${removing.name}?`} icon={DeleteOutline} color="#b91c1c" width="xs" actions={<><Button disabled={busy} onClick={() => setRemoving(null)}>Keep</Button><Button variant="contained" color="error" disabled={busy} onClick={remove}>Delete</Button></>}><T>It is removed from the {low(LISTS[removing.kind].label)} dropdown on every screen. This cannot be undone.</T>{removing.error && <Alert severity="error" sx={{ mt: 2 }}>{removing.error}</Alert>}</Popup>}
    {upload && <DeskUpload kind="fee-lists" path="/dropdowns" title="Upload quotas and categories" note="One row for each name, up to 500 rows. Names already in the list are refused." color={COLOR} samples={samples} guide={guide} dates={[]} columns={SHOW} resultColumns={SHOW} onClose={() => setUpload(false)} onDone={changed} />}
  </Shell>;
}
