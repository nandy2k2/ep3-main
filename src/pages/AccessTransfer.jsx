// Excel export and bulk upload of role access control (User management dashboard): staff roles, and student menus by year and program.
import React, { useMemo, useState } from 'react';
import { Alert, Button, CircularProgress, Tooltip } from '@mui/material';
import { CloudUploadOutlined, DownloadOutlined } from '@mui/icons-material';
import { BulkUpload } from './OnboardingKit';
import { managementRequest } from './ManageAllUsersPages';
import { getActiveMenuPages } from './MenuAccessControlPage';
import global1 from './global1';
import { roleMenuPages } from '../utils/menuAccess2State';
import { invalidateEffectiveMenu } from '../utils/effectiveMenuAccess';
import { readSheet, saveSheet, sheetChanges, sheetColumns } from './accessSheet';

const low = v => String(v ?? '').trim().toLowerCase().replace(/\s+/g, ' '), errorText = e => e?.response?.data?.message || e?.message || 'Something went wrong';
// At most five requests at a time.
async function each(list, fn) { const out = Array(list.length); let next = 0; await Promise.all(Array.from({ length: Math.min(5, list.length) }, async () => { while (next < list.length) { const i = next++; out[i] = await fn(list[i], i); } })); return out; }
const parts = (list, n) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));

// Staff roles: the target is a role name.
export function roleSource(names) {
  const catalog = getActiveMenuPages();
  return {
    word: 'Role', file: names.length === 1 ? `access_${names[0]}` : 'access_all_roles', targets: names.map(name => ({ label: name, role: name })),
    load: async t => roleMenuPages(catalog, await managementRequest(`/menu2?role=${encodeURIComponent(t.role)}`), t.role),
    refuse: label => (/^(all|sysadmin)$/i.test(label) ? `${label} sees every page and cannot be changed. Remove this column.` : /^student$/i.test(label) ? 'Student menus are set by program. Open the Student role to upload them.' : names.length === 1 ? `The column ${label} is not the role ${names[0]}. Remove it, or use Bulk upload access on the first screen for several roles.` : `${label} is not a role. Check the spelling or add the role first.`),
    guard: (t, page, next) => (next === 'Deny' && page.path === '/user-management-dashboard' && low(t.role) === low(global1.role) ? 'You would lose this dashboard yourself' : ''),
    warn: () => [],
    save: async (t, rows) => { for (const part of parts(rows, 500)) await managementRequest('/menu2', { role: t.role, pages: part.map(({ page: p, next }) => (next === 'Allow' ? { ...p, access: 'Allow' } : { ...p, access: 'Deny', displaytitle: '', groupdisplaytitle: '', groupname: p.menugroup })) }); }
  };
}
// Student menus: the target is "academic year | program code".
export const programLabel = p => `${p.academicyear} | ${p.programcode}`;
export function studentSource(programs, chosen, pagesOf) {
  return {
    word: 'Program', file: chosen ? `student_menu_${chosen.academicyear}_${chosen.programcode}` : 'student_menus', all: programs.map(p => ({ label: programLabel(p), ...p })), targets: (chosen ? [chosen] : programs).map(p => ({ label: programLabel(p), ...p })),
    load: async t => pagesOf(await managementRequest('/umd/student-menu?' + new URLSearchParams({ academicyear: t.academicyear, programcode: t.programcode }))),
    refuse: label => `${label} is not a program of the chosen academic year. A heading looks like 2026-27 | BCOM.`, guard: () => '',
    warn: (t, rows) => { const now = t.pages.filter(p => p.access === 'Allow').length, add = rows.filter(r => r.next === 'Allow').length, left = now + add - rows.filter(r => r.next === 'Deny').length; return !now && add ? [`${t.label} has no menu of its own yet. After the upload its students see only ${add === 1 ? 'this 1 page' : `these ${add} pages`}, not the default student menu.`] : now && !left ? [`${t.label} will have no page left, so its students go back to the default student menu.`] : []; },
    save: async (t, rows) => { for (const part of parts(rows, 1000)) await managementRequest('/umd/student-menu', { academicyear: t.academicyear, programcode: t.programcode, program: t.program, add: part.filter(r => r.next === 'Allow').map(({ page: p }) => ({ path: p.path, title: p.title, menugroup: p.menugroup, order: p.order })), remove: part.filter(r => r.next === 'Deny').map(r => r.page.path) }); }
  };
}
const withPages = (source, targets) => each(targets, async t => ({ ...t, pages: await source.load(t) }));
const exportAccess = async source => saveSheet(source.file, await withPages(source, source.targets), source.word);

export async function checkAccess(source, grid) {
  const sheet = sheetColumns(grid), known = new Map((source.all || source.targets).map(t => [low(t.label), t])), wrong = sheet.targets.find(t => !known.has(low(t.label))); if (wrong) throw Error(source.refuse(wrong.label));
  const targets = await withPages(source, sheet.targets.map(t => ({ ...known.get(low(t.label)), i: t.i }))), { rows, same } = sheetChanges(sheet, targets, source.guard), warnings = targets.flatMap(t => source.warn(t, rows.filter(r => !r.error && r.target === t.label)));
  if (!rows.length) throw Error('Nothing to change: the file is the same as the saved access.');
  return { rows, warnings: [...(same ? [`${same.toLocaleString('en-IN')} ${same === 1 ? 'cell is' : 'cells are'} the same as the saved access and not listed.`] : []), ...warnings] };
}
export async function sendAccess(source, rows, progress = () => {}) {
  const groups = new Map(); for (const r of rows) { if (!groups.has(r.target)) groups.set(r.target, []); groups.get(r.target).push(r); } const results = []; let done = 0;
  for (const [label, list] of groups) { let error = ''; try { await source.save((source.all || source.targets).find(t => t.label === label), list); } catch (e) { error = errorText(e); } results.push(...list.map(({ page, ...r }) => ({ ...r, status: error ? 'Failed' : 'Saved', error }))); progress(Math.round((100 * ++done) / groups.size)); }
  invalidateEffectiveMenu(); return results.sort((a, b) => a.rowNumber - b.rowNumber);
}

// The two buttons. Uploading waits until ticks on the screen are saved, so that they are not lost.
export default function AccessTransfer({ source, dirty = false, disabled = false, onDone, title, note, exportLabel = 'Export Excel', uploadLabel = 'Bulk upload', color = '#4f46e5', variant = 'outlined' }) {
  const [open, setOpen] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState(''), word = source.word, columns = useMemo(() => [['target', word], ['group', 'Menu group'], ['title', 'Page'], ['path', 'Page address'], ['now', 'Now'], ['next', 'New']], [word]);
  const get = async () => { setBusy(true); setError(''); try { await exportAccess(source); } catch (e) { setError(errorText(e)); } setBusy(false); };
  return <><Tooltip title={dirty ? 'The file has the saved access, without your unsaved ticks' : ''}><span><Button size="small" variant={variant} disabled={busy || disabled || !source.targets.length} startIcon={busy ? <CircularProgress size={16} /> : <DownloadOutlined />} onClick={get} sx={{ borderRadius: '10px' }}>{exportLabel}</Button></span></Tooltip>
    <Tooltip title={dirty ? 'Save or undo your changes first' : ''}><span><Button size="small" variant={variant} disabled={dirty || disabled || !source.targets.length} startIcon={<CloudUploadOutlined />} onClick={() => setOpen(true)} sx={{ borderRadius: '10px' }}>{uploadLabel}</Button></span></Tooltip>
    {error && <Alert severity="error" onClose={() => setError('')} sx={{ width: '100%' }}>{error}</Alert>}
    {open && <BulkUpload title={title} note={note} color={color} columns={columns} resultColumns={[['target', word], ['title', 'Page'], ['next', 'Access']]} onTemplate={get} check={async f => checkAccess(source, await readSheet(f))} send={(rows, progress) => sendAccess(source, rows, progress)} settings={<Alert severity="info" sx={{ borderRadius: '14px' }}>The template has every page with the access saved now. Write Allow or Deny in the {word.toLowerCase()} column. Only cells that you change are uploaded; blank cells and missing pages stay as they are.{error ? ` ${error}` : ''}</Alert>} onClose={() => setOpen(false)} onDone={onDone} />}</>;
}
