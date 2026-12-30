// User management dashboard > a role > Menu order. Drag the menu groups, and the pages inside a group, into the order that
// everybody with this role should see. It never changes which pages the role can open.
import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Avatar, Box, Breadcrumbs, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, InputAdornment, Link, Popover, Skeleton, Snackbar, Stack, TextField, Tooltip, Typography } from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import { ArrowBack, Close, DragIndicator, KeyboardArrowDown, KeyboardArrowUp, RestartAlt, Save, Search, SortByAlpha, SwapVert, VerticalAlignBottom, VerticalAlignTop } from '@mui/icons-material';
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import MenuPageShell from './MenuPageShell';
import { managementRequest } from './ManageAllUsersPages';
import { roleMenuGroups } from './menucas1';
import { isStudentMenuGroupHidden } from './menustud1';
import { studentDefaultMenuGroups, studentMenuTitle } from './studentMenuData';
import { sortMenuGroups } from '../utils/savedMenuOrder';
import { movedRule } from '../utils/movedPages';
import { invalidateEffectiveMenu } from '../utils/effectiveMenuAccess';

const HOME = '/user-management-dashboard', GROUP = '#4f46e5', PAGE = '#0d9488';
const quiet = { borderRadius: '12px', '&.Mui-disabled': { bgcolor: 'transparent !important', color: '#94a3b8 !important' } };
const plural = (n, word) => `${Number(n).toLocaleString('en-IN')} ${n === 1 ? word : `${word}s`}`;
const problem = e => e?.response?.data?.message || e?.message || 'Something went wrong';
const same = (a, b) => JSON.stringify(a.map(g => [g.name, g.pages.map(p => p.path)])) === JSON.stringify(b.map(g => [g.name, g.pages.map(p => p.path)]));

// Student menus differ by program, so all their headings and pages are arranged together.
export function studentMenuGroups(extra = []) {
  const groups = new Map();
  const put = (name, page) => { if (isStudentMenuGroupHidden(name)) return; if (!groups.has(name)) groups.set(name, { name, pages: [] }); const own = groups.get(name).pages; if (!own.some(p => p.path === page.path)) own.push({ path: page.path, title: studentMenuTitle(page.path, page.title) }); };
  for (const g of studentDefaultMenuGroups) for (const p of g.items) put(g.group, p);
  for (const r of extra) put(r.group, r);
  return [...groups.values()];
}
export function moveItem(list, from, to) {
  const at = Math.max(0, Math.min(list.length - 1, to));
  if (from < 0 || from === at) return list;
  const next = [...list]; next.splice(at, 0, next.splice(from, 1)[0]); return next;
}

const Row = memo(function Row({ id, index, count, title, sub, badge, color, active, locked, kind, onMove, onOpen, onPlace }) {
  const { setNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({ id, disabled: locked });
  return <Box ref={setNodeRef} component="li" data-testid={`${kind}-${title}`} style={{ transform: CSS.Transform.toString(transform), transition }} sx={{
    listStyle: 'none', display: 'flex', alignItems: 'center', gap: 0.75, p: 0.75, mb: 0.75, borderRadius: '14px', border: '1px solid', position: 'relative', zIndex: isDragging ? 2 : 'auto',
    borderColor: active || isDragging ? alpha(color, 0.6) : '#e6eaf2', bgcolor: active ? alpha(color, 0.07) : '#fff', boxShadow: isDragging ? `0 14px 30px ${alpha(color, 0.28)}` : 'none', '&:hover': { borderColor: alpha(color, 0.45) } }}>
    <Tooltip title={locked ? 'Clear the search to drag' : 'Drag to move'}><span><IconButton size="small" disabled={locked} {...attributes} {...listeners} aria-label={`Drag ${title}`} sx={{ cursor: 'grab', touchAction: 'none', color: '#94a3b8' }}><DragIndicator fontSize="small" /></IconButton></span></Tooltip>
    <Tooltip title="Type a position"><Box component="button" type="button" aria-label={`Position ${index + 1} of ${title}`} onClick={e => onPlace({ el: e.currentTarget, id, title, index, count, kind })} sx={{ border: 0, p: 0, display: 'grid', placeItems: 'center', lineHeight: 1, flexShrink: 0, cursor: 'pointer', minWidth: 34, height: 28, borderRadius: '9px', fontWeight: 800, fontSize: 13, bgcolor: alpha(color, 0.12), color }}>{index + 1}</Box></Tooltip>
    <Box onClick={onOpen ? () => onOpen(id) : undefined} sx={{ flex: 1, minWidth: 0, cursor: onOpen ? 'pointer' : 'default', py: 0.25 }}>
      {onOpen ? <Box component="button" type="button" aria-pressed={active} aria-label={`Open ${title}`} sx={{ all: 'unset', cursor: 'pointer', fontWeight: 700, fontSize: 14.5, overflowWrap: 'anywhere', '&:focus-visible': { outline: `2px solid ${color}`, borderRadius: '6px' } }}>{title}</Box> : <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{title}</Typography>}
      {sub && <Typography variant="caption" color="text.secondary" component="div" sx={{ overflowWrap: 'anywhere' }}>{sub}</Typography>}
    </Box>
    {badge && <Chip size="small" label={badge} sx={{ fontWeight: 700, bgcolor: alpha(color, 0.1), color }} />}
    <IconButton size="small" aria-label={`Move ${title} up`} disabled={!index} onClick={() => onMove(id, index - 1)}><KeyboardArrowUp fontSize="small" /></IconButton>
    <IconButton size="small" aria-label={`Move ${title} down`} disabled={index === count - 1} onClick={() => onMove(id, index + 1)}><KeyboardArrowDown fontSize="small" /></IconButton>
  </Box>;
});

// Search text stays here; only the finished word is passed up.
const Find = memo(function Find({ label, onSearch }) {
  const [text, setText] = useState('');
  useEffect(() => { const t = setTimeout(() => onSearch(text.trim().toLowerCase()), 200); return () => clearTimeout(t); }, [text, onSearch]);
  return <TextField size="small" fullWidth placeholder={label} value={text} onChange={e => setText(e.target.value)} inputProps={{ 'aria-label': label }} InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment>, endAdornment: text ? <InputAdornment position="end"><IconButton size="small" aria-label={`Clear ${label}`} onClick={() => setText('')}><Close fontSize="small" /></IconButton></InputAdornment> : null }} />;
});

const SortList = memo(function SortList({ kind, label, items, color, query, activeId, onMove, onOpen, onPlace }) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const ids = useMemo(() => items.map(x => x.id), [items]), shown = query ? items.map((x, i) => [x, i]).filter(([x]) => x.find.includes(query)) : items.map((x, i) => [x, i]);
  const drop = ({ active, over }) => { if (over && active.id !== over.id) onMove(active.id, ids.indexOf(over.id)); };
  return <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={drop}><SortableContext items={ids} strategy={verticalListSortingStrategy}>
    <Box component="ol" aria-label={label} sx={{ m: 0, p: 0.5, maxHeight: { xs: 460, md: 'calc(100vh - 330px)' }, minHeight: 200, overflowY: 'auto', overflowX: 'hidden' }}>
      {shown.map(([x, i]) => <Row key={x.id} id={x.id} index={i} count={items.length} title={x.title} sub={x.sub} badge={x.badge} color={color} kind={kind} active={x.id === activeId} locked={!!query} onMove={onMove} onOpen={onOpen} onPlace={onPlace} />)}
      {!shown.length && <Typography color="text.secondary" sx={{ p: 4, textAlign: 'center' }}>Nothing matches this search.</Typography>}
    </Box></SortableContext></DndContext>;
});

const Panel = ({ color, title, note, action, children }) => <Box sx={{ bgcolor: '#fff', borderRadius: '20px', border: '1px solid #e6eaf2', boxShadow: '0 10px 30px rgba(15,23,42,.05)', overflow: 'hidden', minWidth: 0 }}>
  <Box sx={{ height: 4, background: `linear-gradient(90deg, ${color}, ${alpha(color, 0.25)})` }} />
  <Box sx={{ p: 2 }}><Stack direction="row" alignItems="center" gap={1} sx={{ mb: 1.5 }}><Box sx={{ flex: 1, minWidth: 0 }}><Typography component="div" role="heading" aria-level={2} sx={{ fontSize: '17px !important', fontWeight: 800, overflowWrap: 'anywhere' }}>{title}</Typography><Typography variant="caption" color="text.secondary">{note}</Typography></Box>{action}</Stack>{children}</Box>
</Box>;

function PlacePopover({ at, onClose, onMove }) {
  const [text, setText] = useState(String(at.index + 1)), n = Number(text), bad = !Number.isInteger(n) || n < 1 || n > at.count;
  const go = to => { onMove(at.kind, at.id, to); onClose(); };
  return <Popover open anchorEl={at.el} onClose={onClose} anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }} PaperProps={{ sx: { borderRadius: '16px', p: 2, width: 270 } }}>
    <Typography sx={{ fontWeight: 700, mb: 1.5, overflowWrap: 'anywhere' }}>Move {at.title}</Typography>
    <Stack component="form" direction="row" gap={1} alignItems="flex-start" onSubmit={e => { e.preventDefault(); if (!bad) go(n - 1); }}><TextField autoFocus size="small" label="Position" value={text} onChange={e => setText(e.target.value.replace(/\D/g, ''))} error={bad} helperText={bad ? `Type 1 to ${at.count}` : ' '} inputProps={{ inputMode: 'numeric' }} /><Button type="submit" variant="contained" disabled={bad} sx={{ borderRadius: '10px', mt: 0.25 }}>Move</Button></Stack>
    <Stack direction="row" gap={1}><Button size="small" startIcon={<VerticalAlignTop />} disabled={!at.index} onClick={() => go(0)}>Top</Button><Button size="small" startIcon={<VerticalAlignBottom />} disabled={at.index === at.count - 1} onClick={() => go(at.count - 1)}>Bottom</Button></Stack>
  </Popover>;
}

export default function RoleMenuOrderPage() {
  const { role: roleParam } = useParams(), role = roleParam || '', student = /^student$/i.test(role), theme = useTheme(), navigate = useNavigate(), { search } = useLocation();
  const embedded = new URLSearchParams(search).get('embedded') === '1', go = path => navigate(path + (embedded ? '?embedded=1' : ''));
  const [groups, setGroups] = useState(null), [info, setInfo] = useState({ revision: 0 }), [open, setOpen] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false), [notice, setNotice] = useState(''), [rev, setRev] = useState(0);
  const [findGroup, setFindGroup] = useState(''), [findPage, setFindPage] = useState(''), [place, setPlace] = useState(null), [ask, setAsk] = useState(''), base = useRef([]), standard = useRef([]);
  useEffect(() => {
    const c = new AbortController(); setGroups(null); setError('');
    Promise.all([managementRequest(`/umd/menu-order?role=${encodeURIComponent(role)}`, undefined, c.signal), student ? [] : managementRequest(`/menu2?role=${encodeURIComponent(role)}`, undefined, c.signal)]).then(([saved, rules]) => {
      if (c.signal.aborted) return;
      standard.current = student ? studentMenuGroups(saved.extra) : roleMenuGroups(role, rules.map(movedRule));
      const list = sortMenuGroups(standard.current, saved.groups); base.current = list; setInfo(saved); setGroups(list); setOpen(o => (list.some(g => g.name === o) ? o : list[0]?.name || ''));
    }).catch(e => { if (!c.signal.aborted) setError(problem(e)); });
    return () => c.abort();
  }, [role, student, rev]);
  const dirty = useMemo(() => !!groups && !same(groups, base.current), [groups, info]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!dirty) return undefined; const stop = e => { e.preventDefault(); e.returnValue = ''; }; window.addEventListener('beforeunload', stop); return () => window.removeEventListener('beforeunload', stop); }, [dirty]);
  const current = groups?.find(g => g.name === open);
  const moveGroup = useCallback((id, to) => setGroups(l => moveItem(l, l.findIndex(g => g.name === id), to)), []);
  const movePage = useCallback((id, to) => setGroups(l => l.map(g => (g.name === open ? { ...g, pages: moveItem(g.pages, g.pages.findIndex(p => p.path === id), to) } : g))), [open]);
  const groupItems = useMemo(() => (groups || []).map(g => ({ id: g.name, title: g.name, badge: plural(g.pages.length, 'page'), find: `${g.name} ${g.pages.map(p => p.title).join(' ')}`.toLowerCase() })), [groups]);
  const pageItems = useMemo(() => (current?.pages || []).map(p => ({ id: p.path, title: p.title || p.path, sub: p.path, find: `${p.title} ${p.path}`.toLowerCase() })), [current?.pages]);
  const sortGroups = () => setGroups(l => [...l].sort((a, b) => a.name.localeCompare(b.name))), sortPages = () => setGroups(l => l.map(g => (g.name === open ? { ...g, pages: [...g.pages].sort((a, b) => a.title.localeCompare(b.title)) } : g)));
  const total = useMemo(() => (groups || []).reduce((n, g) => n + g.pages.length, 0), [groups]);
  const run = async (work, list) => { setBusy(true); setError(''); try { const r = await work(); base.current = list; setGroups(list); setInfo(r); setNotice(r.message); invalidateEffectiveMenu(); } catch (e) { setError(problem(e)); } finally { setBusy(false); } };
  const save = () => run(() => managementRequest('/umd/menu-order', { role, revision: info.revision, groups: groups.map(g => ({ name: g.name, pages: g.pages.map(p => p.path) })) }), groups);
  const reset = () => { setAsk(''); run(() => managementRequest('/umd/menu-order/reset', { role }), standard.current); };
  const leave = path => (dirty ? setAsk(path) : go(path)), roleHome = `${HOME}/${encodeURIComponent(role)}`, main = theme.palette.primary.main;
  const az = (label, onClick, disabled) => <Tooltip title={label}><span><IconButton aria-label={label} disabled={disabled} onClick={onClick}><SortByAlpha /></IconButton></span></Tooltip>;
  return <MenuPageShell title="Menu order"><Stack spacing={2.5} sx={{ p: { xs: 2, md: 3 }, minWidth: 0 }}>
    <Stack direction="row" alignItems="center" gap={1} flexWrap="wrap"><Button startIcon={<ArrowBack />} onClick={() => leave(roleHome)} sx={{ borderRadius: '10px' }}>Back to {role}</Button><Breadcrumbs>{[['All roles', HOME], [role, roleHome]].map(([t, p]) => <Link key={p} component="button" underline="hover" onClick={() => leave(p)} sx={{ fontWeight: 600 }}>{t}</Link>)}<Typography fontWeight={700} color="text.primary">Menu order</Typography></Breadcrumbs></Stack>
    <Box sx={{ borderRadius: '22px', p: { xs: 2.5, md: 3 }, color: '#fff', background: `linear-gradient(120deg, ${main}, ${alpha(theme.palette.primary.dark || main, 0.95)} 50%, ${PAGE})` }}><Stack direction={{ xs: 'column', md: 'row' }} gap={2} alignItems={{ md: 'center' }}>
      <Avatar variant="rounded" sx={{ width: 56, height: 56, borderRadius: '16px', bgcolor: 'rgba(255,255,255,.18)', color: '#fff' }}><SwapVert /></Avatar>
      <Box sx={{ flex: 1, minWidth: 0 }}><Typography component="h1" sx={{ fontSize: { xs: '22px !important', md: '27px !important' }, fontWeight: 800, lineHeight: 1.2 }}>Menu order of {role}</Typography><Typography sx={{ opacity: 0.9, mt: 0.5 }}>Drag the groups and pages. Everybody with this role in your institution sees the menu in this order.</Typography></Box>
      {groups && <Stack direction="row" gap={1.25} flexWrap="wrap">{[['Groups', groups.length], ['Pages', total], ['Order', info.revision ? 'Arranged' : 'Standard']].map(([t, v]) => <Box key={t} sx={{ px: 2, py: 1, borderRadius: '14px', bgcolor: 'rgba(255,255,255,.16)', minWidth: 84 }}><Typography sx={{ fontSize: '20px !important', fontWeight: 800, lineHeight: 1.2 }}>{v.toLocaleString('en-IN')}</Typography><Typography variant="caption" sx={{ opacity: 0.9 }}>{t}</Typography></Box>)}</Stack>}
    </Stack></Box>
    {error && <Alert severity="error" sx={{ borderRadius: '14px' }} action={<Button color="inherit" onClick={() => setRev(n => n + 1)}>Reload</Button>}>{error}</Alert>}
    {student && groups && <Alert severity="info" sx={{ borderRadius: '14px' }}>Each program can have its own student menu. This one order is used for all of them; a student sees only the groups and pages of their own menu.</Alert>}
    {!groups && !error && <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2.5 }}>{[0, 1].map(i => <Skeleton key={i} variant="rounded" height={420} sx={{ borderRadius: '20px' }} />)}</Box>}
    {groups && !groups.length && <Alert severity="info" sx={{ borderRadius: '14px' }}>This role has no menu pages yet. Give it pages in Access control first.</Alert>}
    {groups?.length > 0 && <>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0,1fr)', md: 'repeat(2, minmax(0,1fr))' }, gap: 2.5, alignItems: 'start' }}>
        <Panel color={GROUP} title="Menu groups" note="Click a group to arrange its pages" action={az('Sort groups A to Z', sortGroups, busy)}><Find label="Search groups or pages" onSearch={setFindGroup} /><Box sx={{ mt: 1.25 }}><SortList kind="group" label="Menu groups" items={groupItems} color={GROUP} query={findGroup} activeId={open} onMove={moveGroup} onOpen={setOpen} onPlace={setPlace} /></Box></Panel>
        <Panel color={PAGE} title={`Pages in ${current?.name || ''}`} note={plural(pageItems.length, 'page')} action={az('Sort pages A to Z', sortPages, busy || pageItems.length < 2)}><Find key={open} label="Search pages in this group" onSearch={setFindPage} /><Box sx={{ mt: 1.25 }}><SortList key={open} kind="page" label={`Pages in ${open}`} items={pageItems} color={PAGE} query={findPage} onMove={movePage} onPlace={setPlace} /></Box></Panel>
      </Box>
      <Stack direction="row" alignItems="center" gap={1.25} flexWrap="wrap" sx={{ position: { xs: 'static', sm: 'sticky' }, bottom: 12, zIndex: 5, p: 1.5, borderRadius: '18px', bgcolor: '#fff', border: '1px solid #e6eaf2', boxShadow: '0 14px 34px rgba(15,23,42,.14)' }}>
        <Typography variant="body2" aria-live="polite" sx={{ flex: '1 1 220px', pl: 1, color: dirty ? '#b45309' : 'text.secondary', fontWeight: dirty ? 700 : 400 }}>{dirty ? 'The new order is not saved yet' : info.revision ? `Saved${info.savedby ? ` by ${info.savedby}` : ''}${info.savedat ? ` on ${new Date(info.savedat).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}` : ''}` : 'This role has the standard order'}</Typography>
        <Button color="inherit" startIcon={<RestartAlt />} disabled={busy || !info.revision} onClick={() => setAsk('reset')} sx={quiet}>Use standard order</Button>
        <Button variant="outlined" disabled={busy || !dirty} onClick={() => setGroups(base.current)} sx={quiet}>Undo changes</Button>
        <Button variant="contained" disabled={busy || !dirty} startIcon={busy ? <CircularProgress size={18} color="inherit" /> : <Save />} onClick={save} sx={{ borderRadius: '12px', px: 3 }}>Save order</Button>
      </Stack></>}
    {place && <PlacePopover at={place} onClose={() => setPlace(null)} onMove={(kind, id, to) => (kind === 'group' ? moveGroup : movePage)(id, to)} />}
    <Dialog open={!!ask} onClose={() => setAsk('')} PaperProps={{ sx: { borderRadius: '20px' } }}><DialogTitle sx={{ fontSize: '20px !important', fontWeight: 800 }}>{ask === 'reset' ? 'Use the standard order?' : 'Leave without saving?'}</DialogTitle><DialogContent><Typography color="text.secondary">{ask === 'reset' ? `The order arranged for ${role} is removed. The pages this role can open stay the same.` : 'The new order is not saved yet and will be lost.'}</Typography></DialogContent><DialogActions sx={{ p: 2 }}><Button onClick={() => setAsk('')}>Cancel</Button><Button variant="contained" onClick={() => (ask === 'reset' ? reset() : go(ask))} sx={{ borderRadius: '12px' }}>{ask === 'reset' ? 'Use standard order' : 'Leave'}</Button></DialogActions></Dialog>
    <Snackbar open={!!notice} autoHideDuration={5000} onClose={() => setNotice('')} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}><Alert variant="filled" severity="success" onClose={() => setNotice('')}>{notice}</Alert></Snackbar>
  </Stack></MenuPageShell>;
}
