import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert, Autocomplete, Avatar, Box, Breadcrumbs, Button, Card, CardActionArea, Checkbox, Chip, Collapse, Dialog, DialogContent,
  IconButton, InputAdornment, LinearProgress, Link, MenuItem, Skeleton, Snackbar, Stack, TextField, Tooltip, Typography
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import {
  Add, AdminPanelSettings, ArrowForward, Autorenew, Category, Close, ContentCopy, ExpandMore, GroupAdd, Groups, Lock, PersonAdd, Refresh, Save, School, Search,
  Shield, SwapVert, UnfoldLess, UnfoldMore, Visibility, VisibilityOff, Inbox
} from '@mui/icons-material';
import { DataGrid } from '@mui/x-data-grid';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import MenuPageShell from './MenuPageShell';
import global1 from './global1';
import { managementRequest, RoleEditor } from './ManageAllUsersPages';
import { getActiveMenuPages } from './MenuAccessControlPage';
import { changedMenuPages, menu2Groups, roleMenuPages } from '../utils/menuAccess2State';
import { invalidateEffectiveMenu } from '../utils/effectiveMenuAccess';
import { studentMenuFlatItems, studentMenuTitle } from './studentMenuData';
import { UserProfileDialog, UserQuickSearch } from './UserProfileDialog';
import { CategoryField, MasterField, SectionField } from './StudentMasterFields';
import StudentBulkUpload, { QuotaSelect } from './StudentBulkUpload';
import AccessTransfer, { roleSource, studentSource } from './AccessTransfer';

const home = '/user-management-dashboard';
const accents = ['#4f46e5', '#0d9488', '#db2777', '#d97706', '#2563eb', '#7c3aed', '#059669', '#dc2626'];
const errorText = e => e?.response?.data?.message || e?.message || 'Something went wrong';
const initials = t => String(t || '').split(/[\s_-]+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?';
const plural = (n, word, many = word + 's') => `${n} ${n === 1 ? word : many}`;
const isStudent = role => /^student$/i.test(role || '');
// All and Sysadmin see every page; their access is controlled by the app.
const appControlled = role => /^(all|sysadmin)$/i.test(role || '');
// Built-in roles that cannot be added from the role list.
const reservedRole = role => /^(student|all|sysadmin)$/i.test(String(role || '').trim());
const accentFor = name => accents[[...String(name)].reduce((s, c) => s + c.charCodeAt(0), 0) % accents.length];

/* ---------- shared visuals ---------- */

const cardSx = accent => ({
  height: '100%', borderRadius: '18px', border: '1px solid', borderColor: 'divider', boxShadow: '0 1px 2px rgba(16,24,40,.06)',
  position: 'relative', overflow: 'hidden', transition: 'transform .18s ease, box-shadow .18s ease, border-color .18s ease',
  '&:before': { content: '""', position: 'absolute', inset: '0 0 auto 0', height: 4, background: `linear-gradient(90deg, ${accent}, ${alpha(accent, 0.3)})` },
  '&:hover': { transform: 'translateY(-3px)', boxShadow: `0 14px 30px ${alpha(accent, 0.18)}`, borderColor: alpha(accent, 0.45) }
});
const areaSx = { height: '100%', p: 2.5, display: 'flex', flexDirection: 'column', alignItems: 'stretch', justifyContent: 'flex-start' };
const Grid = ({ children, min = 280 }) => <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: `repeat(auto-fill, minmax(${min}px, 1fr))` }, gap: 2.5 }}>{children}</Box>;
const IconBadge = ({ icon: Icon, color, size = 44 }) => <Avatar variant="rounded" sx={{ width: size, height: size, borderRadius: '12px', bgcolor: alpha(color, 0.12), color }}><Icon /></Avatar>;
const Open = ({ color, children }) => <Stack direction="row" alignItems="center" gap={0.5} sx={{ color, fontWeight: 600, fontSize: 14, mt: 'auto', pt: 2 }}>{children}<ArrowForward sx={{ fontSize: 18 }} /></Stack>;
const Empty = ({ icon: Icon = Inbox, title, text, action }) => (
  <Stack alignItems="center" spacing={1} sx={{ py: 7, px: 2, textAlign: 'center', border: '1px dashed', borderColor: 'divider', borderRadius: '16px' }}>
    <Avatar sx={{ width: 56, height: 56, bgcolor: 'action.hover', color: 'text.secondary' }}><Icon /></Avatar>
    <Typography fontWeight={600}>{title}</Typography>
    {text && <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 420 }}>{text}</Typography>}
    {action}
  </Stack>
);
const DialogHeader = ({ icon, accent, title, subtitle, onClose, children }) => (
  <Box sx={{ px: 3, pt: 3, pb: 2, background: `linear-gradient(135deg, ${alpha(accent, 0.13)}, transparent 70%)` }}>
    <Stack direction="row" gap={2} alignItems="center">
      <IconBadge icon={icon} color={accent} size={52} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography sx={{ fontSize: '22px !important', fontWeight: 800 }}>{title}</Typography>
        {subtitle && <Typography variant="body2" color="text.secondary">{subtitle}</Typography>}
      </Box>
      {children}
      <IconButton aria-label="Close" onClick={onClose}><Close /></IconButton>
    </Stack>
  </Box>
);

// Bars of users per group (department for staff, program for students).
const GroupBars = ({ groups, total, accent, limit = 4 }) => {
  const shown = groups.slice(0, limit), rest = groups.length - shown.length;
  if (!groups.length) return <Typography variant="body2" color="text.secondary">No users yet</Typography>;
  return (
    <Stack spacing={1}>
      {shown.map(g => (
        <Box key={g.group}>
          <Stack direction="row" justifyContent="space-between" gap={1}>
            <Typography variant="body2" noWrap title={g.group} sx={{ minWidth: 0 }}>{g.group}</Typography>
            <Typography variant="body2" fontWeight={700}>{g.count}</Typography>
          </Stack>
          <LinearProgress variant="determinate" value={total ? (100 * g.count) / total : 0}
            sx={{ height: 6, borderRadius: 3, bgcolor: alpha(accent, 0.12), '& .MuiLinearProgress-bar': { borderRadius: 3, bgcolor: accent } }} />
        </Box>
      ))}
      {rest > 0 && <Typography variant="caption" color="text.secondary">+ {plural(rest, 'more group')}</Typography>}
    </Stack>
  );
};

/* ---------- level 1: roles ---------- */

const RoleCard = memo(function RoleCard({ role, onOpen }) {
  const accent = accentFor(role.name);
  return (
    <Card sx={cardSx(accent)}>
      <CardActionArea onClick={() => onOpen(role.name)} sx={areaSx}>
        <Stack direction="row" gap={1.5} alignItems="center">
          <Avatar variant="rounded" sx={{ width: 48, height: 48, borderRadius: '14px', bgcolor: alpha(accent, 0.12), color: accent, fontWeight: 700 }}>
            {isStudent(role.name) ? <School /> : initials(role.name)}
          </Avatar>
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography fontWeight={700} noWrap sx={{ fontSize: '17px !important' }}>{role.name}</Typography>
            <Typography variant="caption" color="text.secondary" noWrap component="div">{role.description || (isStudent(role.name) ? 'Grouped by program' : 'Grouped by department')}</Typography>
          </Box>
        </Stack>
        <Stack direction="row" alignItems="baseline" gap={1} sx={{ mt: 2.5 }}>
          <Typography sx={{ fontSize: '38px !important', fontWeight: 800, lineHeight: 1, color: accent }}>{role.users}</Typography>
          <Typography color="text.secondary">{role.users === 1 ? 'user' : 'users'}</Typography>
        </Stack>
        <Box sx={{ mt: 2 }}><GroupBars groups={role.groups} total={role.users} accent={accent} /></Box>
        <Stack direction="row" gap={1} flexWrap="wrap" sx={{ mt: 2 }}>
          {role.fullaccess
            ? <Chip size="small" icon={<AdminPanelSettings />} label="Full access · set by the app" color="success" variant="outlined" />
            : isStudent(role.name)
              ? <Chip size="small" icon={<Shield />} label={`${plural(role.studentmenus || 0, 'program menu')} · ${plural(role.pages, 'page')}`} />
              : <Chip size="small" icon={<Shield />} label={`${plural(role.pages, 'page')} · ${plural(role.menugroups, 'group')}`} />}
        </Stack>
        <Open color={accent}>Manage role</Open>
      </CardActionArea>
    </Card>
  );
});

const AddRoleCard = ({ onClick }) => (
  <Card sx={{ height: '100%', minHeight: 220, borderRadius: '18px', border: '2px dashed', borderColor: 'divider', boxShadow: 'none', bgcolor: 'transparent', transition: 'border-color .18s, background-color .18s', '&:hover': { borderColor: 'primary.main', bgcolor: theme => alpha(theme.palette.primary.main, 0.04) } }}>
    <CardActionArea onClick={onClick} sx={{ height: '100%', display: 'flex', flexDirection: 'column', gap: 1, p: 3 }}>
      <Avatar sx={{ width: 56, height: 56, bgcolor: theme => alpha(theme.palette.primary.main, 0.12), color: 'primary.main' }}><Add /></Avatar>
      <Typography fontWeight={700}>Add role</Typography>
      <Typography variant="body2" color="text.secondary" textAlign="center">Create a role, then give it menu access and users</Typography>
    </CardActionArea>
  </Card>
);

// The lists used while adding users: institutions, departments, programs, sections, quotas and so on.
const MASTERS = ['Institutions', 'Faculties', 'Departments', 'Designations', 'Programs', 'Regulations', 'Semesters', 'Sections', 'Categories', 'Quotas'];
const MastersCard = memo(function MastersCard({ onOpen }) {
  return (
    <Card sx={{ height: '100%', borderRadius: '18px', color: '#fff', position: 'relative', overflow: 'hidden', background: 'linear-gradient(135deg, #1e1b4b, #4338ca 55%, #0891b2)', boxShadow: '0 10px 26px rgba(67,56,202,.28)', transition: 'transform .18s ease, box-shadow .18s ease', '&:hover': { transform: 'translateY(-3px)', boxShadow: '0 18px 36px rgba(67,56,202,.38)' } }}>
      <Box sx={{ position: 'absolute', right: -50, top: -50, width: 160, height: 160, borderRadius: '50%', bgcolor: 'rgba(255,255,255,.08)' }} />
      <CardActionArea onClick={onOpen} aria-label="Open masters" sx={areaSx}>
        <Stack direction="row" gap={1.5} alignItems="center">
          <Avatar variant="rounded" sx={{ width: 44, height: 44, borderRadius: '12px', bgcolor: 'rgba(255,255,255,.18)', color: '#fff' }}><Category /></Avatar>
          <Box><Typography sx={{ fontSize: '18px !important', fontWeight: 800, color: '#fff' }}>Masters</Typography><Typography variant="body2" sx={{ opacity: 0.85, color: '#fff' }}>Lists used when you add users</Typography></Box>
        </Stack>
        <Stack direction="row" gap={0.75} flexWrap="wrap" sx={{ mt: 2 }}>{MASTERS.map(m => <Chip key={m} size="small" label={m} sx={{ bgcolor: 'rgba(255,255,255,.16)', color: '#fff', fontWeight: 600 }} />)}</Stack>
        <Open color="#fff">Open masters</Open>
      </CardActionArea>
    </Card>
  );
});

/* ---------- access control popup ---------- */

// Search text stays local; only the debounced query is passed up.
const SearchBox = memo(function SearchBox({ placeholder, onSearch, width = 340 }) {
  const [text, setText] = useState('');
  useEffect(() => { const t = setTimeout(() => onSearch(text.trim().toLowerCase()), 250); return () => clearTimeout(t); }, [text, onSearch]);
  return (
    <TextField size="small" placeholder={placeholder} value={text} onChange={e => setText(e.target.value)} sx={{ width: { xs: '100%', sm: width } }}
      InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment>,
        endAdornment: text ? <InputAdornment position="end"><IconButton size="small" aria-label="Clear search" onClick={() => setText('')}><Close fontSize="small" /></IconButton></InputAdornment> : null }} />
  );
});

const pageMatches = (page, group, q) => `${group} ${page.title} ${page.displaytitle || ''} ${page.path}`.toLowerCase().includes(q);

const GroupNode = memo(function GroupNode({ group, query, open, onToggleOpen, onToggle, accent }) {
  const visible = query ? group.pages.filter(p => pageMatches(p, group.name, query)) : group.pages;
  const allowed = group.pages.filter(p => p.access === 'Allow').length;
  const all = allowed === group.pages.length, some = allowed > 0 && !all;
  const expanded = open || Boolean(query);
  return (
    <Box component="li" role="treeitem" aria-expanded={expanded} sx={{ listStyle: 'none', borderRadius: '12px', border: '1px solid', borderColor: allowed ? alpha(accent, 0.35) : 'divider', bgcolor: allowed ? alpha(accent, 0.03) : 'background.paper', mb: 1, overflow: 'hidden' }}>
      <Stack direction="row" alignItems="center" sx={{ pl: 0.5, pr: 1.5, py: 0.25, cursor: 'pointer' }} onClick={() => onToggleOpen(group.name)}>
        <IconButton size="small" aria-label={expanded ? `Collapse ${group.name}` : `Expand ${group.name}`} sx={{ transform: expanded ? 'rotate(0deg)' : 'rotate(-90deg)', transition: 'transform .15s' }}><ExpandMore /></IconButton>
        <Checkbox checked={all} indeterminate={some} inputProps={{ 'aria-label': `Select group ${group.name}` }}
          onClick={e => e.stopPropagation()} onChange={e => onToggle(group.pages.map(p => p.path), e.target.checked)} sx={{ color: accent, '&.Mui-checked, &.MuiCheckbox-indeterminate': { color: accent } }} />
        <Typography fontWeight={700} sx={{ flex: 1, minWidth: 0 }} noWrap title={group.name}>{group.display || group.name}</Typography>
        <Chip size="small" label={`${allowed}/${group.pages.length}`} sx={{ fontWeight: 700, bgcolor: allowed ? alpha(accent, 0.12) : 'action.hover', color: allowed ? accent : 'text.secondary' }} />
      </Stack>
      <Collapse in={expanded} unmountOnExit>
        <Box component="ul" role="group" sx={{ m: 0, pl: { xs: 2, sm: 7 }, pr: 1.5, pb: 1, display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0,1fr))' }, columnGap: 2 }}>
          {visible.map(page => (
            <Stack key={page.path} component="li" role="treeitem" direction="row" alignItems="center" sx={{ listStyle: 'none', borderRadius: '8px', '&:hover': { bgcolor: 'action.hover' } }}>
              <Checkbox size="small" checked={page.access === 'Allow'} onChange={e => onToggle([page.path], e.target.checked)} inputProps={{ 'aria-label': `Allow ${page.title}` }}
                sx={{ '&.Mui-checked': { color: accent } }} />
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="body2" noWrap title={page.title}>{page.displaytitle || page.title}</Typography>
                <Typography variant="caption" color="text.secondary" noWrap component="div">{page.path}</Typography>
              </Box>
            </Stack>
          ))}
        </Box>
      </Collapse>
    </Box>
  );
});

function AccessDialog({ role, accent, onClose }) {
  const catalog = useMemo(getActiveMenuPages, []);
  const [pages, setPages] = useState(null), [error, setError] = useState(''), [busy, setBusy] = useState(false), [notice, setNotice] = useState('');
  const [query, setQuery] = useState(''), [open, setOpen] = useState(() => new Set()), [onlyAllowed, setOnlyAllowed] = useState(false), [revision, setRevision] = useState(0);
  const saved = useRef([]), source = useMemo(() => roleSource([role]), [role]);
  useEffect(() => {
    const c = new AbortController();
    managementRequest(`/menu2?role=${encodeURIComponent(role)}`, undefined, c.signal)
      .then(rules => { if (c.signal.aborted) return; const next = roleMenuPages(catalog, rules, role); saved.current = next; setPages(next); })
      .catch(e => { if (!c.signal.aborted) setError(errorText(e)); });
    return () => c.abort();
  }, [role, catalog, revision]);

  const groups = useMemo(() => (pages ? menu2Groups(pages) : []), [pages]);
  const shown = useMemo(() => groups.filter(g => (!query || g.pages.some(p => pageMatches(p, g.name, query))) && (!onlyAllowed || g.pages.some(p => p.access === 'Allow'))), [groups, query, onlyAllowed]);
  const changes = useMemo(() => (pages ? changedMenuPages(saved.current, pages) : []), [pages]);
  const [added, removed] = useMemo(() => {
    const before = new Map(saved.current.map(p => [p.path, p.access]));
    return [changes.filter(p => p.access === 'Allow' && before.get(p.path) !== 'Allow').length, changes.filter(p => p.access !== 'Allow' && before.get(p.path) === 'Allow').length];
  }, [changes]);
  const allowedCount = pages ? pages.filter(p => p.access === 'Allow').length : 0;

  const toggle = useCallback((paths, allow) => {
    const set = new Set(paths);
    setPages(prev => prev.map(p => (!set.has(p.path) ? p : allow ? { ...p, access: 'Allow' } : { ...p, access: 'Deny', displaytitle: '', groupdisplaytitle: '', groupname: p.menugroup })));
  }, []);
  const toggleOpen = useCallback(name => setOpen(prev => { const next = new Set(prev); next.has(name) ? next.delete(name) : next.add(name); return next; }), []);
  const visiblePaths = () => shown.flatMap(g => (query ? g.pages.filter(p => pageMatches(p, g.name, query)) : g.pages).map(p => p.path));

  const save = async () => {
    if (!changes.length) return;
    setBusy(true); setError('');
    try {
      const r = await managementRequest('/menu2', { role, pages: changes });
      saved.current = pages; setPages([...pages]); setNotice(r.message || 'Access saved'); invalidateEffectiveMenu();
    } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };
  const close = () => { if (!changes.length || window.confirm('Discard unsaved access changes?')) onClose(); };

  return (
    <Dialog open fullWidth maxWidth="lg" onClose={close} PaperProps={{ sx: { borderRadius: '20px', height: '92vh' } }}>
      <DialogHeader icon={Shield} accent={accent} title={`Access control · ${role}`} subtitle={pages ? `${plural(allowedCount, 'page')} allowed across ${plural(groups.filter(g => g.pages.some(p => p.access === 'Allow')).length, 'menu group')}` : 'Loading menu…'} onClose={close} />
      <Box sx={{ px: 3, pb: 1.5 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} gap={1.5} alignItems={{ md: 'center' }}>
          <SearchBox placeholder="Search menu groups or pages…" onSearch={setQuery} />
          <Chip clickable label="Allowed only" color={onlyAllowed ? 'primary' : 'default'} variant={onlyAllowed ? 'filled' : 'outlined'} onClick={() => setOnlyAllowed(v => !v)} />
          <Box sx={{ flex: 1 }} />
          <Button size="small" disabled={!pages || busy} onClick={() => toggle(visiblePaths(), true)}>Tick shown</Button>
          <Button size="small" disabled={!pages || busy} onClick={() => toggle(visiblePaths(), false)}>Untick shown</Button>
          <Tooltip title="Expand all"><IconButton onClick={() => setOpen(new Set(groups.map(g => g.name)))}><UnfoldMore /></IconButton></Tooltip>
          <Tooltip title="Collapse all"><IconButton onClick={() => setOpen(new Set())}><UnfoldLess /></IconButton></Tooltip>
        </Stack>
        <Stack direction="row" gap={1} flexWrap="wrap" sx={{ mt: 1.5 }}>
          <AccessTransfer source={source} dirty={changes.length > 0} disabled={!pages || busy} color={accent} title={`Upload access of ${role}`} note="Give or take away many pages with one Excel file" onDone={() => setRevision(v => v + 1)} />
        </Stack>
      </Box>
      <DialogContent dividers sx={{ bgcolor: theme => alpha(theme.palette.text.primary, 0.015) }}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {!pages && !error && <Stack spacing={1}>{[0, 1, 2, 3, 4].map(i => <Skeleton key={i} variant="rounded" height={48} sx={{ borderRadius: '12px' }} />)}</Stack>}
        {pages && (shown.length
          ? <Box component="ul" role="tree" aria-label={`Menu access for ${role}`} sx={{ m: 0, p: 0 }}>{shown.map(g => <GroupNode key={g.name} group={g} query={query} open={open.has(g.name)} onToggleOpen={toggleOpen} onToggle={toggle} accent={accent} />)}</Box>
          : <Empty icon={Search} title="No matching menu" text="Try another word, or clear the search." />)}
      </DialogContent>
      <Stack direction="row" alignItems="center" gap={1.5} sx={{ px: 3, py: 2 }}>
        {busy && <LinearProgress sx={{ flex: 1, maxWidth: 160 }} />}
        <Typography variant="body2" color="text.secondary" sx={{ flex: 1 }}>
          {changes.length ? <><b style={{ color: '#059669' }}>+{added} added</b> · <b style={{ color: '#dc2626' }}>−{removed} removed</b> · not saved yet</> : 'No unsaved changes'}
        </Typography>
        <Button disabled={busy || !changes.length} onClick={() => setPages(saved.current)}>Undo changes</Button>
        <Button variant="contained" startIcon={<Save />} disabled={busy || !changes.length} onClick={save} sx={{ borderRadius: '10px', px: 3 }}>Save access</Button>
      </Stack>
      <Snackbar open={!!notice} autoHideDuration={5000} onClose={() => setNotice('')} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}><Alert variant="filled" severity="success" onClose={() => setNotice('')}>{notice}</Alert></Snackbar>
    </Dialog>
  );
}

/* ---------- student access popup (Student menu management rules) ---------- */

// Student menu catalogue, one entry per path (first group wins, as in Student menu management).
const studentCatalog = (() => { const seen = new Set(); return studentMenuFlatItems.filter(i => !seen.has(i.path) && seen.add(i.path)).map(i => ({ ...i, title: studentMenuTitle(i.path, i.title) })); })();
const studentPages = rules => {
  const allowed = new Map(rules.map(r => [r.path, r]));
  const pages = studentCatalog.map(i => ({ path: i.path, title: i.title, menugroup: i.menugroup, order: i.order, access: allowed.has(i.path) ? 'Allow' : 'Deny', displaytitle: allowed.get(i.path)?.title !== i.title ? allowed.get(i.path)?.title || '' : '' }));
  const known = new Set(pages.map(p => p.path));
  for (const r of rules) if (!known.has(r.path)) pages.push({ path: r.path, title: r.title, menugroup: r.menugroup || 'Other', order: r.order, access: 'Allow', displaytitle: '' });
  return pages;
};
const studentGroups = pages => { const map = new Map(); for (const p of pages) { if (!map.has(p.menugroup)) map.set(p.menugroup, { name: p.menugroup, display: '', pages: [] }); map.get(p.menugroup).pages.push(p); } return [...map.values()]; };

function StudentAccessDialog({ accent, onClose }) {
  const [options, setOptions] = useState(null), [year, setYear] = useState(''), [program, setProgram] = useState(null);
  const [pages, setPages] = useState(null), [loading, setLoading] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState('');
  const [query, setQuery] = useState(''), [open, setOpen] = useState(() => new Set()), [onlyAllowed, setOnlyAllowed] = useState(false), [revision, setRevision] = useState(0);
  const saved = useRef(new Set());
  useEffect(() => {
    const c = new AbortController();
    managementRequest('/umd/student-menu/options', undefined, c.signal)
      .then(r => { if (!c.signal.aborted) { setOptions(r); setYear(y => y || r.years[0] || ''); } })
      .catch(e => { if (!c.signal.aborted) setError(errorText(e)); });
    return () => c.abort();
  }, []);
  const programs = useMemo(() => (options?.programs || []).filter(p => p.academicyear === year), [options, year]);
  const source = useMemo(() => studentSource(programs, program, studentPages), [programs, program]);
  useEffect(() => {
    setPages(null);
    if (!year || !program) return undefined;
    const c = new AbortController();
    setLoading(true); setError('');
    managementRequest('/umd/student-menu?' + new URLSearchParams({ academicyear: year, programcode: program.programcode }), undefined, c.signal)
      .then(rules => { if (c.signal.aborted) return; saved.current = new Set(rules.map(r => r.path)); setPages(studentPages(rules)); })
      .catch(e => { if (!c.signal.aborted) setError(errorText(e)); })
      .finally(() => { if (!c.signal.aborted) setLoading(false); });
    return () => c.abort();
  }, [year, program, revision]);

  const groups = useMemo(() => (pages ? studentGroups(pages) : []), [pages]);
  const shown = useMemo(() => groups.filter(g => (!query || g.pages.some(p => pageMatches(p, g.name, query))) && (!onlyAllowed || g.pages.some(p => p.access === 'Allow'))), [groups, query, onlyAllowed]);
  const add = useMemo(() => (pages || []).filter(p => p.access === 'Allow' && !saved.current.has(p.path)), [pages]);
  const remove = useMemo(() => (pages || []).filter(p => p.access !== 'Allow' && saved.current.has(p.path)).map(p => p.path), [pages]);
  const dirty = add.length + remove.length > 0;
  const allowedCount = pages ? pages.filter(p => p.access === 'Allow').length : 0;
  const toggle = useCallback((paths, allow) => { const set = new Set(paths); setPages(prev => prev.map(p => (set.has(p.path) ? { ...p, access: allow ? 'Allow' : 'Deny' } : p))); }, []);
  const toggleOpen = useCallback(name => setOpen(prev => { const next = new Set(prev); next.has(name) ? next.delete(name) : next.add(name); return next; }), []);
  const visiblePaths = () => shown.flatMap(g => (query ? g.pages.filter(p => pageMatches(p, g.name, query)) : g.pages).map(p => p.path));
  const leave = fn => { if (!dirty || window.confirm('Discard unsaved student menu changes?')) fn(); };
  const save = async () => {
    if (!allowedCount && !window.confirm('Removing every page deletes this program\u2019s custom menu, so its students go back to the default student menu. Continue?')) return;
    setBusy(true); setError('');
    try {
      const r = await managementRequest('/umd/student-menu', { academicyear: year, programcode: program.programcode, program: program.program, add: add.map(({ path, title, menugroup, order }) => ({ path, title, menugroup, order })), remove });
      setNotice(r.message || 'Student menu saved'); setRevision(v => v + 1);
    } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };

  return (
    <Dialog open fullWidth maxWidth="lg" onClose={() => leave(onClose)} PaperProps={{ sx: { borderRadius: '20px', height: '92vh' } }}>
      <DialogHeader icon={School} accent={accent} title="Access control · Student" subtitle="Student menus are set per academic year and program, the same as Student menu management" onClose={() => leave(onClose)} />
      <Box sx={{ px: 3, pb: 1.5 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} gap={1.5}>
          <TextField select size="small" label="Academic year" value={year} sx={{ minWidth: 170 }} disabled={!options}
            onChange={e => { const v = e.target.value; leave(() => { setYear(v); setProgram(null); }); }}>
            {(options?.years || []).map(y => <MenuItem key={y} value={y}>{y}</MenuItem>)}
          </TextField>
          <Autocomplete size="small" options={programs} value={program} disabled={!year} sx={{ flex: 1, minWidth: 260 }}
            isOptionEqualToValue={(a, b) => a.programcode === b.programcode} getOptionLabel={p => `${p.program} (${p.programcode})`}
            onChange={(_, v) => leave(() => setProgram(v))} renderInput={p => <TextField {...p} label="Program" />} />
        </Stack>
        <Stack direction="row" gap={1} flexWrap="wrap" sx={{ mt: 1.5 }}>
          <AccessTransfer source={source} dirty={dirty} disabled={!programs.length || busy} color={accent} title="Upload student menus" note={`Programs of ${year}. Each column is one academic year and program`} exportLabel={program ? 'Export Excel' : `Export all programs of ${year || 'the year'}`} onDone={() => setRevision(v => v + 1)} />
        </Stack>
        {pages && (
          <Stack direction={{ xs: 'column', md: 'row' }} gap={1.5} alignItems={{ md: 'center' }} sx={{ mt: 1.5 }}>
            <SearchBox placeholder="Search student menu…" onSearch={setQuery} />
            <Chip clickable label="Allowed only" color={onlyAllowed ? 'primary' : 'default'} variant={onlyAllowed ? 'filled' : 'outlined'} onClick={() => setOnlyAllowed(v => !v)} />
            <Box sx={{ flex: 1 }} />
            <Button size="small" disabled={busy} onClick={() => toggle(visiblePaths(), true)}>Tick shown</Button>
            <Button size="small" disabled={busy} onClick={() => toggle(visiblePaths(), false)}>Untick shown</Button>
            <Tooltip title="Expand all"><IconButton onClick={() => setOpen(new Set(groups.map(g => g.name)))}><UnfoldMore /></IconButton></Tooltip>
            <Tooltip title="Collapse all"><IconButton onClick={() => setOpen(new Set())}><UnfoldLess /></IconButton></Tooltip>
          </Stack>
        )}
      </Box>
      <DialogContent dividers sx={{ bgcolor: theme => alpha(theme.palette.text.primary, 0.015) }}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {options && !options.programs.length && <Empty icon={School} title="No programs found" text="Add programs or students first; student menus are set per academic year and program." />}
        {options && !!options.programs.length && !program && <Empty icon={School} title="Choose an academic year and program" text="Each program can have its own student menu for each academic year." />}
        {loading && <Stack spacing={1}>{[0, 1, 2, 3].map(i => <Skeleton key={i} variant="rounded" height={48} sx={{ borderRadius: '12px' }} />)}</Stack>}
        {pages && !saved.current.size && <Alert severity="info" sx={{ mb: 2 }}>{program.program} has no custom student menu for {year}, so its students see the default student menu. Tick pages and save to create one.</Alert>}
        {pages && (shown.length
          ? <Box component="ul" role="tree" aria-label="Student menu access" sx={{ m: 0, p: 0 }}>{shown.map(g => <GroupNode key={g.name} group={g} query={query} open={open.has(g.name)} onToggleOpen={toggleOpen} onToggle={toggle} accent={accent} />)}</Box>
          : <Empty icon={Search} title="No matching menu" text="Try another word, or clear the search." />)}
      </DialogContent>
      <Stack direction="row" alignItems="center" gap={1.5} sx={{ px: 3, py: 2 }}>
        {busy && <LinearProgress sx={{ flex: 1, maxWidth: 160 }} />}
        <Typography variant="body2" color="text.secondary" sx={{ flex: 1 }}>
          {!pages ? '' : dirty ? <><b style={{ color: '#059669' }}>+{add.length} added</b> · <b style={{ color: '#dc2626' }}>−{remove.length} removed</b> · not saved yet</> : `${plural(allowedCount, 'page')} in this program\u2019s menu`}
        </Typography>
        <Button disabled={busy || !dirty} onClick={() => setRevision(v => v + 1)}>Undo changes</Button>
        <Button variant="contained" startIcon={<Save />} disabled={busy || !dirty} onClick={save} sx={{ borderRadius: '10px', px: 3 }}>Save student menu</Button>
      </Stack>
      <Snackbar open={!!notice} autoHideDuration={5000} onClose={() => setNotice('')} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}><Alert variant="filled" severity="success" onClose={() => setNotice('')}>{notice}</Alert></Snackbar>
    </Dialog>
  );
}

/* ---------- users popup ---------- */

const staffColumns = [['name', 'Name', 200], ['email', 'Email / username', 230], ['phone', 'Phone', 140], ['department', 'Department', 190], ['designation', 'Designation', 170], ['status', 'Status', 100]];
const studentColumns = [['name', 'Name', 200], ['regno', 'Enrollment no', 150], ['email', 'Email / username', 220], ['phone', 'Phone', 130], ['program', 'Program', 200], ['semester', 'Semester', 100], ['section', 'Section', 90], ['academicyear', 'Academic year', 130], ['status', 'Status', 100]];

const UserGrid = memo(function UserGrid({ rows, student, loading, onOpen }) {
  const columns = useMemo(() => (student ? studentColumns : staffColumns).map(([field, headerName, width]) => ({
    field, headerName, width, sortable: false,
    ...(field === 'name' ? { renderCell: ({ row }) => <Stack direction="row" gap={1.25} alignItems="center" sx={{ minWidth: 0 }}><Avatar sx={{ width: 30, height: 30, fontSize: 13, bgcolor: alpha(accentFor(row.name), 0.14), color: accentFor(row.name), fontWeight: 700 }}>{initials(row.name)}</Avatar><Typography variant="body2" fontWeight={600} noWrap>{row.name}</Typography></Stack> } : {}),
    ...(field === 'status' ? { renderCell: ({ value }) => <Chip size="small" label={Number(value) === 1 ? 'Active' : value ?? '—'} color={Number(value) === 1 ? 'success' : 'default'} variant="outlined" /> } : {})
  })), [student]);
  return <Box sx={{ height: 520 }}><DataGrid rows={rows} getRowId={r => r._id} columns={columns} loading={loading} disableRowSelectionOnClick disableColumnMenu hideFooter rowHeight={52} onRowClick={onOpen ? ({ row }) => onOpen(row._id) : undefined} sx={{ border: 0, '& .MuiDataGrid-row': { cursor: onOpen ? 'pointer' : 'default' }, '& .MuiDataGrid-columnHeaders': { bgcolor: 'action.hover', borderRadius: '10px' } }} /></Box>;
});

const blankUser = { name: '', email: '', phone: '', password: '', institution: '', department: '', designation: '', gender: '', category: '', quota: '', regno: '', program: '', programcode: '', admissionyear: '', academicyear: '', regulation: '', semester: '', section: '', rollno: '' };
// 12-character random password from the browser's secure generator: at least one upper, lower, digit and symbol,
// no look-alike characters (0/O, 1/l/I), and rejection sampling so every character is equally likely.
const PASSWORD_SETS = ['ABCDEFGHJKLMNPQRSTUVWXYZ', 'abcdefghijkmnpqrstuvwxyz', '23456789', '@#$%&*!?'];
export function makePassword(length = 12) {
  const randomInt = n => { const a = new Uint32Array(1), limit = 2 ** 32 - (2 ** 32 % n); do window.crypto.getRandomValues(a); while (a[0] >= limit); return a[0] % n; };
  const all = PASSWORD_SETS.join(''), pick = set => set[randomInt(set.length)];
  const chars = [...PASSWORD_SETS.map(pick), ...Array.from({ length: length - PASSWORD_SETS.length }, () => pick(all))];
  for (let i = chars.length - 1; i > 0; i--) { const j = randomInt(i + 1); [chars[i], chars[j]] = [chars[j], chars[i]]; }
  return chars.join('');
}

const NO_MASTERS = { institutions: [], programs: [], academicyears: [], regulations: [], semesters: [], sections: [], categories: [] };
// Isolated editor: keystrokes only re-render this form. Role is fixed, never a dropdown.
const UserEditor = memo(function UserEditor({ role, accent, onSaved, onCancel }) {
  const student = isStudent(role);
  const [draft, setDraft] = useState(blankUser), [options, setOptions] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState(''), [show, setShow] = useState(false), [copied, setCopied] = useState(false);
  useEffect(() => { const c = new AbortController(); managementRequest('/umd/user-options', undefined, c.signal).then(r => { if (c.signal.aborted) return; setOptions(r); const own = (student ? r?.masters?.institutions : r?.institutions) || []; if (own.length === 1) setDraft(d => (d.institution ? d : { ...d, institution: own[0] })); }).catch(() => { if (!c.signal.aborted) setOptions({}); }); return () => c.abort(); }, [student]);
  const set = field => e => { if (field === 'password') setCopied(false); setDraft(d => ({ ...d, [field]: e.target.value })); };
  const free = (field, label, list = [], required) => (
    <Autocomplete freeSolo options={list} value={draft[field]} onInputChange={(_, v) => setDraft(d => ({ ...d, [field]: v }))}
      renderInput={p => <TextField {...p} required={required} label={label} />} />
  );
  const masters = options?.masters || NO_MASTERS, patch = p => setDraft(d => ({ ...d, ...p }));
  const master = (field, label, required) => <MasterField field={field} label={label} required={required} now={draft} masters={masters} onPatch={patch} />;
  const save = async e => {
    e.preventDefault(); setBusy(true); setError('');
    try { const r = await managementRequest('/umd/users', { role, draft }); onSaved(r.user); }
    catch (err) { setError(errorText(err)); } finally { setBusy(false); }
  };
  const two = { display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0,1fr))' }, gap: 2 };
  return (
    <Stack component="form" spacing={2.5} onSubmit={save} sx={{ pt: 1 }}>
      <Stack direction="row" alignItems="center" gap={1}>
        <Typography variant="body2" color="text.secondary">Role</Typography>
        <Chip icon={<Lock />} label={role} sx={{ fontWeight: 700, bgcolor: alpha(accent, 0.12), color: accent, '& .MuiChip-icon': { color: accent } }} />
      </Stack>
      {error && <Alert severity="error">{error}</Alert>}
      <Typography variant="overline" color="text.secondary">Account</Typography>
      <Box sx={two}>
        <TextField required autoFocus label="Full name" value={draft.name} onChange={set('name')} />
        <TextField required type="email" label="Email (login username)" value={draft.email} onChange={set('email')} />
        <TextField required label="Phone" value={draft.phone} onChange={set('phone')} inputProps={{ inputMode: 'tel' }} />
        <TextField required label="Password" type={show ? 'text' : 'password'} value={draft.password} onChange={set('password')} helperText={copied ? 'Copied to clipboard' : 'At least 6 characters · use ⟳ for a strong 12-character password'}
          InputProps={{ endAdornment: <InputAdornment position="end">
            <Tooltip title="Generate a 12-character password"><IconButton aria-label="Generate password" onClick={() => { setDraft(d => ({ ...d, password: makePassword(12) })); setShow(true); setCopied(false); }}><Autorenew /></IconButton></Tooltip>
            {draft.password && <Tooltip title="Copy password"><IconButton aria-label="Copy password" onClick={() => navigator.clipboard?.writeText(draft.password).then(() => setCopied(true), () => {})}><ContentCopy fontSize="small" /></IconButton></Tooltip>}
            <IconButton aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(v => !v)}>{show ? <VisibilityOff /> : <Visibility />}</IconButton>
          </InputAdornment> }} />
      </Box>
      <Typography variant="overline" color="text.secondary">{student ? 'Student details' : 'Work details'}</Typography>
      {!options ? <LinearProgress /> : student ? (
        <Box sx={two}>
          {master('institution', 'Institution')}
          <TextField required label="Enrollment no" value={draft.regno} onChange={set('regno')} />
          <TextField label="Roll no" value={draft.rollno} onChange={set('rollno')} />
          {master('program', 'Program', true)}
          {master('programcode', 'Program code')}
          {master('admissionyear', 'Admission year', true)}
          {master('academicyear', 'Academic year')}
          {master('regulation', 'Regulation')}
          {master('semester', 'Semester', true)}
          <SectionField now={draft} masters={masters} onPatch={patch} onMasters={m => setOptions(o => ({ ...o, masters: m }))} />
          <TextField select label="Gender" value={draft.gender} onChange={set('gender')}>{['', 'Male', 'Female', 'Other'].map(g => <MenuItem key={g} value={g}>{g || '—'}</MenuItem>)}</TextField>
          <CategoryField now={draft} masters={masters} onPatch={patch} onMasters={m => setOptions(o => ({ ...o, masters: m }))} />
          <QuotaSelect value={draft.quota} list={options.quotas || []} onChange={v => setDraft(d => ({ ...d, quota: v }))} onList={quotas => setOptions(o => ({ ...o, quotas }))} />
        </Box>
      ) : (
        <Box sx={two}>
          {free('institution', 'Institution', options.institutions)}
          {free('department', 'Department', options.departments, true)}
          {free('designation', 'Designation', options.designations)}
          <TextField select label="Gender" value={draft.gender} onChange={set('gender')}>{['', 'Male', 'Female', 'Other'].map(g => <MenuItem key={g} value={g}>{g || '—'}</MenuItem>)}</TextField>
        </Box>
      )}
      <Stack direction="row" gap={1} justifyContent="flex-end">
        <Button disabled={busy} onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="contained" startIcon={<PersonAdd />} disabled={busy} sx={{ borderRadius: '10px', px: 3 }}>Add user</Button>
      </Stack>
    </Stack>
  );
});

function UsersDialog({ role, accent, onClose, onChanged, onOpenUser }) {
  const student = isStudent(role);
  const [query, setQuery] = useState(''), [data, setData] = useState({ rows: [], total: 0 }), [loading, setLoading] = useState(true), [error, setError] = useState(''), [adding, setAdding] = useState(false), [uploading, setUploading] = useState(false), [notice, setNotice] = useState(''), [revision, setRevision] = useState(0);
  useEffect(() => {
    const c = new AbortController();
    setLoading(true); setError('');
    managementRequest('/umd/users?' + new URLSearchParams({ role, search: query }), undefined, c.signal)
      .then(r => { if (!c.signal.aborted) setData(r); })
      .catch(e => { if (!c.signal.aborted) setError(errorText(e)); })
      .finally(() => { if (!c.signal.aborted) setLoading(false); });
    return () => c.abort();
  }, [role, query, revision]);
  const more = async () => {
    setLoading(true);
    try { const r = await managementRequest('/umd/users?' + new URLSearchParams({ role, search: query, skip: data.rows.length })); setData(d => ({ rows: [...d.rows, ...r.rows], total: r.total })); }
    catch (e) { setError(errorText(e)); } finally { setLoading(false); }
  };
  const saved = user => { setAdding(false); setNotice(`${user?.name || 'User'} added to ${role}`); setRevision(v => v + 1); onChanged(); };
  return (
    <Dialog open fullWidth maxWidth="lg" onClose={onClose} PaperProps={{ sx: { borderRadius: '20px', minHeight: '80vh' } }}>
      <DialogHeader icon={student ? School : Groups} accent={accent} title={`Users · ${role}`} subtitle={`${plural(data.total, 'user')}${query ? ' match your search' : ''}`} onClose={onClose}>
        {student && <Button variant="outlined" startIcon={<GroupAdd />} onClick={() => setUploading(true)} sx={{ borderRadius: '10px', mr: 1 }}>Upload students</Button>}
        <Button variant="contained" startIcon={<PersonAdd />} onClick={() => setAdding(true)} sx={{ borderRadius: '10px' }}>Add user</Button>
      </DialogHeader>
      <DialogContent>
        <Stack spacing={2}>
          <SearchBox placeholder={student ? 'Search name, enrollment no, program…' : 'Search name, email, phone, department…'} onSearch={setQuery} width={380} />
          {error && <Alert severity="error" action={<Button onClick={() => setRevision(v => v + 1)}>Retry</Button>}>{error}</Alert>}
          {!loading && !data.rows.length && !error
            ? <Empty icon={Groups} title={query ? 'No matching users' : 'No users in this role yet'} text={query ? 'Try another search.' : `Add the first ${role} user.`} action={!query && <Button variant="contained" startIcon={<PersonAdd />} onClick={() => setAdding(true)}>Add user</Button>} />
            : <UserGrid rows={data.rows} student={student} loading={loading} onOpen={onOpenUser} />}
          {data.rows.length < data.total && <Button onClick={more} disabled={loading} sx={{ alignSelf: 'center' }}>Load more ({data.total - data.rows.length} left)</Button>}
        </Stack>
      </DialogContent>
      {uploading && <StudentBulkUpload onClose={() => setUploading(false)} onDone={() => { setRevision(v => v + 1); onChanged(); }} />}
      <Dialog open={adding} fullWidth maxWidth="md" onClose={() => setAdding(false)} PaperProps={{ sx: { borderRadius: '20px' } }}>
        <DialogHeader icon={PersonAdd} accent={accent} title="Add user" subtitle={student ? 'Student account with academic details' : `New ${role} account`} onClose={() => setAdding(false)} />
        <DialogContent>{adding && <UserEditor role={role} accent={accent} onSaved={saved} onCancel={() => setAdding(false)} />}</DialogContent>
      </Dialog>
      <Snackbar open={!!notice} autoHideDuration={5000} onClose={() => setNotice('')} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}><Alert variant="filled" severity="success" onClose={() => setNotice('')}>{notice}</Alert></Snackbar>
    </Dialog>
  );
}

/* ---------- level 2: one role ---------- */

const BigBox = ({ icon, accent, title, count, unit, caption, action, onClick, locked }) => (
  <Card sx={locked ? { ...cardSx(accent), '&:hover': {} } : cardSx(accent)}>
    <CardActionArea disabled={locked} onClick={onClick} sx={{ ...areaSx, p: 3, minHeight: 230 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
        <Typography fontWeight={700} sx={{ fontSize: '18px !important' }}>{title}</Typography>
        <IconBadge icon={icon} color={accent} size={52} />
      </Stack>
      <Stack direction="row" alignItems="baseline" gap={1} sx={{ mt: 1 }}>
        <Typography sx={{ fontSize: '52px !important', fontWeight: 800, lineHeight: 1, color: accent }}>{count}</Typography>
        <Typography color="text.secondary">{unit}</Typography>
      </Stack>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>{caption}</Typography>
      {locked
        ? <Stack direction="row" alignItems="center" gap={0.75} sx={{ mt: 'auto', pt: 2, color: 'text.secondary', fontWeight: 600, fontSize: 14 }}><Lock sx={{ fontSize: 18 }} />{action}</Stack>
        : <Open color={accent}>{action}</Open>}
    </CardActionArea>
  </Card>
);

/* ---------- page ---------- */

export default function UserManagementDashboard() {
  const theme = useTheme();
  const { role: roleParam } = useParams();
  const navigate = useNavigate(), { search } = useLocation();
  const embedded = new URLSearchParams(search).get('embedded') === '1';
  const go = useCallback(path => navigate(path + (embedded ? '?embedded=1' : '')), [navigate, embedded]);
  const [roles, setRoles] = useState(null), [error, setError] = useState(''), [busy, setBusy] = useState(false), [revision, setRevision] = useState(0);
  const [dialog, setDialog] = useState(null), [roleBusy, setRoleBusy] = useState(false), [notice, setNotice] = useState(''), [profileId, setProfileId] = useState('');

  useEffect(() => {
    const c = new AbortController();
    setBusy(true); setError('');
    managementRequest('/umd/roles', undefined, c.signal)
      .then(r => { if (!c.signal.aborted) setRoles(r); })
      .catch(e => { if (!c.signal.aborted) setError(errorText(e)); })
      .finally(() => { if (!c.signal.aborted) setBusy(false); });
    return () => c.abort();
  }, [revision]);

  const reload = useCallback(() => setRevision(v => v + 1), []);
  const openRole = useCallback(name => go(home + '/' + encodeURIComponent(name)), [go]);
  const openMasters = useCallback(() => go('/user-management-masters'), [go]);
  const role = roleParam && roles?.find(r => r.name.toLowerCase() === roleParam.toLowerCase());
  const accent = role ? accentFor(role.name) : theme.palette.primary.main;
  const totals = useMemo(() => roles && { roles: roles.length, users: roles.reduce((s, r) => s + r.users, 0), staff: roles.filter(r => !isStudent(r.name)).reduce((s, r) => s + r.users, 0) }, [roles]);

  const saveRole = async ({ name, description }) => {
    if (reservedRole(name)) { setNotice(`${String(name).trim()} is a built-in role and cannot be added`); return; }
    setRoleBusy(true);
    try { await managementRequest('/roles', { name, description }); setDialog(null); setNotice(`Role “${name}” created`); reload(); }
    catch (e) { setNotice(errorText(e)); } finally { setRoleBusy(false); }
  };
  const primary = theme.palette.primary.main;
  const access = useMemo(() => roleSource((roles || []).map(r => r.name).filter(n => !isStudent(n) && !appControlled(n))), [roles]);

  return (
    <MenuPageShell title="User management dashboard">
      <Stack spacing={3} sx={{ p: { xs: 2, md: 3 }, minWidth: 0 }}>
        <Box sx={{ borderRadius: '22px', p: { xs: 2.5, md: 3.5 }, color: '#fff', position: 'relative', overflow: 'hidden', background: `linear-gradient(120deg, ${primary}, ${alpha(theme.palette.primary.dark || primary, 0.95)} 50%, #0d9488)` }}>
          <Box sx={{ position: 'absolute', right: -70, top: -70, width: 240, height: 240, borderRadius: '50%', bgcolor: 'rgba(255,255,255,.08)' }} />
          <Box sx={{ position: 'absolute', right: 120, bottom: -100, width: 200, height: 200, borderRadius: '50%', bgcolor: 'rgba(255,255,255,.06)' }} />
          <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" gap={2} sx={{ position: 'relative' }}>
            <Box>
              <Typography sx={{ opacity: 0.85 }}>{global1.insname || global1.institution || 'Your institution'}</Typography>
              <Typography sx={{ fontSize: { xs: '24px !important', md: '30px !important' }, fontWeight: 800, lineHeight: 1.2 }}>User management</Typography>
              <Typography sx={{ opacity: 0.85, mt: 0.5 }}>Roles, who is in them, and what each role can open.</Typography>
              <Box sx={{ mt: 2 }}><UserQuickSearch light onPick={setProfileId} /></Box>
            </Box>
            {totals && (
              <Stack direction="row" gap={1.5}>
                {[['Roles', totals.roles], ['Users', totals.users], ['Staff', totals.staff]].map(([label, n]) => (
                  <Box key={label} sx={{ px: 2, py: 1.25, borderRadius: '14px', bgcolor: 'rgba(255,255,255,.14)', backdropFilter: 'blur(6px)', minWidth: 88 }}>
                    <Typography sx={{ fontSize: '26px !important', fontWeight: 800, lineHeight: 1.1 }}>{n.toLocaleString()}</Typography>
                    <Typography variant="caption" sx={{ opacity: 0.9 }}>{label}</Typography>
                  </Box>
                ))}
              </Stack>
            )}
          </Stack>
        </Box>

        <Stack direction="row" alignItems="center" gap={1} flexWrap="wrap">
          <Breadcrumbs sx={{ flex: 1 }}>
            {roleParam ? <Link component="button" underline="hover" onClick={() => go(home)} sx={{ fontWeight: 600 }}>All roles</Link> : <Typography fontWeight={700} color="text.primary">All roles</Typography>}
            {roleParam && <Typography fontWeight={700} color="text.primary">{role?.name || roleParam}</Typography>}
          </Breadcrumbs>
          {!roleParam && roles && <AccessTransfer source={access} color={primary} title="Upload access of several roles" note="One column for each role" exportLabel="Export access" uploadLabel="Bulk upload access" onDone={reload} />}
          {!roleParam && <Button variant="contained" startIcon={<Add />} onClick={() => setDialog({ kind: 'role' })} sx={{ borderRadius: '10px' }}>Add role</Button>}
          <Tooltip title="Refresh"><span><IconButton disabled={busy} onClick={reload}><Refresh /></IconButton></span></Tooltip>
        </Stack>
        {busy && <LinearProgress sx={{ borderRadius: 2 }} />}
        {error && <Alert severity="error" action={<Button onClick={reload}>Retry</Button>}>{error}</Alert>}

        {!roleParam && (!roles ? !error && <Grid>{[0, 1, 2, 3].map(i => <Skeleton key={i} variant="rounded" height={260} sx={{ borderRadius: '18px' }} />)}</Grid> : (
          <Grid>
            <MastersCard onOpen={openMasters} />
            {roles.map(r => <RoleCard key={r.name} role={r} onOpen={openRole} />)}
            <AddRoleCard onClick={() => setDialog({ kind: 'role' })} />
          </Grid>
        ))}

        {roleParam && roles && (role ? (
          <>
            <Stack direction="row" alignItems="center" gap={2}>
              <Avatar variant="rounded" sx={{ width: 56, height: 56, borderRadius: '16px', bgcolor: alpha(accent, 0.12), color: accent, fontWeight: 800, fontSize: 20 }}>{isStudent(role.name) ? <School /> : initials(role.name)}</Avatar>
              <Box>
                <Typography sx={{ fontSize: '24px !important', fontWeight: 800 }}>{role.name}</Typography>
                <Typography variant="body2" color="text.secondary">{role.description || `${plural(role.groups.length, isStudent(role.name) ? 'program' : 'department')} · ${plural(role.users, 'user')}`}</Typography>
              </Box>
            </Stack>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0,1fr))', lg: 'repeat(3, minmax(0,1fr))' }, gap: 2.5 }}>
              {appControlled(role.name)
                ? <BigBox locked icon={AdminPanelSettings} accent={accent} title="Access control" count="All" unit="pages"
                    caption={`${role.name} sees every menu page. This is controlled by the app and cannot be changed here.`} action="Controlled by the app" />
                : isStudent(role.name)
                  ? <BigBox icon={Shield} accent={accent} title="Access control" count={role.studentmenus || 0} unit={(role.studentmenus || 0) === 1 ? 'program menu' : 'program menus'}
                      caption={`${plural(role.pages, 'page')} across academic years and programs. Programs without a menu use the default student menu.`}
                      action="Edit student menu" onClick={() => setDialog({ kind: 'access' })} />
                  : <BigBox icon={Shield} accent={accent} title="Access control" count={role.pages} unit={role.pages === 1 ? 'page allowed' : 'pages allowed'}
                      caption={`${plural(role.menugroups, 'menu group')} · applies to all ${plural(role.users, 'user')} in this role`}
                      action="Edit menu access" onClick={() => setDialog({ kind: 'access' })} />}
              <BigBox icon={isStudent(role.name) ? School : Groups} accent={accents[(accents.indexOf(accent) + 1) % accents.length]} title="Users" count={role.users.toLocaleString()} unit={role.users === 1 ? 'user' : 'users'}
                caption={`Across ${plural(role.groups.length, isStudent(role.name) ? 'program' : 'department')}`} action="View and add users" onClick={() => setDialog({ kind: 'users' })} />
              {/^sysadmin$/i.test(role.name)
                ? <BigBox locked icon={SwapVert} accent="#0d9488" title="Menu order" count="Standard" unit="" caption="Sysadmin always sees the full standard menu, so there is always one login with nothing moved." action="Standard order" />
                : <BigBox icon={SwapVert} accent="#0d9488" title="Menu order" count={role.menuorder ? 'Arranged' : 'Standard'} unit=""
                    caption="Drag and drop to sort the menu groups, and the pages inside each group, for everybody in this role." action="Arrange the menu" onClick={() => go(`${home}/${encodeURIComponent(role.name)}/menu-order`)} />}
            </Box>
            <Card sx={{ borderRadius: '18px', border: '1px solid', borderColor: 'divider', boxShadow: 'none', p: 3 }}>
              <Typography fontWeight={700} sx={{ mb: 2 }}>Users by {isStudent(role.name) ? 'program' : 'department'}</Typography>
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0,1fr))' }, columnGap: 4 }}>
                <GroupBars groups={role.groups} total={role.users} accent={accent} limit={1000} />
              </Box>
            </Card>
          </>
        ) : <Empty icon={Shield} title="Role not found" text="This role does not exist for your institution." action={<Button onClick={() => go(home)}>Back to all roles</Button>} />)}

        {dialog?.kind === 'role' && (
          <Dialog open fullWidth maxWidth="sm" onClose={() => !roleBusy && setDialog(null)} PaperProps={{ sx: { borderRadius: '20px' } }}>
            <DialogHeader icon={Add} accent={primary} title="Add role" subtitle="You can set its menu access right after" onClose={() => setDialog(null)} />
            <DialogContent><RoleEditor busy={roleBusy} onSave={saveRole} onCancel={() => setDialog(null)} /></DialogContent>
          </Dialog>
        )}
        {dialog?.kind === 'access' && role && !appControlled(role.name) && (isStudent(role.name)
          ? <StudentAccessDialog accent={accent} onClose={() => { setDialog(null); reload(); }} />
          : <AccessDialog role={role.name} accent={accent} onClose={() => { setDialog(null); reload(); }} />)}
        {dialog?.kind === 'users' && role && <UsersDialog role={role.name} accent={accent} onClose={() => setDialog(null)} onChanged={reload} onOpenUser={setProfileId} />}
        {profileId && <UserProfileDialog key={profileId} id={profileId} roles={(roles || []).map(r => r.name).filter(n => !isStudent(n))} onClose={() => setProfileId('')} onSaved={reload} />}
        <Snackbar open={!!notice} autoHideDuration={5000} onClose={() => setNotice('')} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}><Alert variant="filled" severity="info" onClose={() => setNotice('')}>{notice}</Alert></Snackbar>
      </Stack>
    </MenuPageShell>
  );
}
