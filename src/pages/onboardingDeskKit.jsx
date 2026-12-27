// Shared by Exam duty, Practical batch new, Fees Assign, Student GR, Leave request, Remark and Material pages (menu Onboarding).
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Autocomplete, Box, Button, Checkbox, TextField, ToggleButton, ToggleButtonGroup, Tooltip, Typography } from '@mui/material';
import { Add, CloudUploadOutlined, DeleteOutline, GridViewOutlined, TableRowsOutlined } from '@mui/icons-material';
import ep1 from '../api/ep1';
import global1 from './global1';
import templates from './onboardingTemplates.json';
import { BulkUpload, ConfirmDelete, HeroButton, Page, problem, readUpload, saveTemplate } from './OnboardingKit';
import { Empty, Failed, Loading, RefreshButton, SearchBox, Tiles, Toast, Toolbar, fmt, plural, surface } from './Crm2CampusVisitScreens';
import { Grid, Output, SelectionBar, has, htmlTable, letterhead, printPage } from './payrollKit';

export const ROOT = '/api/v2/onboarding-desk', key = v => String(v || '').trim().toLowerCase(), same = (a, b) => key(a) === key(b), natural = (a, b) => String(a).localeCompare(String(b), undefined, { numeric: true });
const auth = extra => ({ headers: { Authorization: `Bearer ${global1.token}` }, ...extra });
export const read = async (path, params) => (await ep1.get(`${ROOT}${path}`, auth({ params }))).data;
export const send = async (path, body) => (await ep1.post(`${ROOT}${path}`, body, auth())).data;
export async function getFile(row) {
  let data; try { ({ data } = await ep1.get(`${ROOT}/material/file/${row._id}`, auth({ responseType: 'blob' }))); } catch (e) { let text = ''; try { text = JSON.parse(await e.response.data.text()).message; } catch { /* not a message from our server */ } throw text ? Error(text) : e; }
  const url = URL.createObjectURL(data), a = document.createElement('a'); a.href = url; a.download = row.filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
}
export const showDay = d => (d ? new Date(`${d}T00:00:00Z`).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '');
export const daysOf = (from, to) => (from && to && to >= from ? Math.round((new Date(`${to}T00:00:00Z`) - new Date(`${from}T00:00:00Z`)) / 86400000) + 1 : 0);
export const uniq = (list, of = x => x) => { const m = new Map(); for (const x of list) { const k = key(of(x)); if (k && !m.has(k)) m.set(k, x); } return [...m.values()]; };
// Loads again when the path, the parameters or rev change. path '' loads nothing. An old answer never replaces a newer one.
export function useRead(path, params, rev = 0) {
  const id = JSON.stringify([path, params]), [state, setState] = useState({ data: null, error: '', loading: !!path, id });
  useEffect(() => { const [p, q] = JSON.parse(id); if (!p) { setState({ data: null, error: '', loading: false, id }); return undefined; } let on = true; setState(s => ({ data: s.id === id ? s.data : null, error: '', loading: true, id })); read(p, q || undefined).then(data => on && setState({ data, error: '', loading: false, id })).catch(e => on && setState(s => ({ ...s, error: problem(e).message, loading: false }))); return () => { on = false; }; }, [id, rev]);
  return state.id === id ? state : { data: null, error: '', loading: !!path };
}

/* ---------- academic year, program, program code, semester, section ---------- */
export const BLANK = { academicyear: null, program: null, semester: null, section: null };
export const scopeOf = v => ({ academicyear: v.academicyear || '', programcode: v.program?.programcode || '', semester: v.semester || '' });
export const ready = v => !!(v.academicyear && v.program && v.semester);
// term false hides the semester. termOptional: the class may be left open, which means all semesters and sections.
// rows: { academicyear, program, programcode, semester, section }. semesters: a fixed list instead of the semesters in the rows.
export function ScopeFields({ rows, semesters, value, onChange, errors = {}, section, year = true, yearHint = 'No academic years in the student records', termKey = key, semesterLabel = 'Semester', required = true, disabled, term = true, termOptional }) {
  const v = value, star = required ? ' *' : '', years = useMemo(() => uniq(rows, r => r.academicyear).map(r => r.academicyear).sort(natural).reverse(), [rows]);
  const programs = useMemo(() => uniq(rows.filter(r => !year || !v.academicyear || same(r.academicyear, v.academicyear)), r => r.programcode).map(({ program, programcode }) => ({ program, programcode })).sort((a, b) => natural(a.program, b.program)), [rows, year, v.academicyear]);
  const inClass = useMemo(() => rows.filter(r => (!year || !v.academicyear || same(r.academicyear, v.academicyear)) && (!v.program || same(r.programcode, v.program.programcode))), [rows, year, v.academicyear, v.program]);
  const terms = useMemo(() => semesters || uniq(inClass, r => termKey(r.semester)).map(r => r.semester).sort(natural), [semesters, inClass, termKey]), parts = useMemo(() => (section ? uniq(inClass.filter(r => !v.semester || termKey(r.semester) === termKey(v.semester)), r => r.section).map(r => r.section).sort(natural) : []), [section, inClass, v.semester, termKey]);
  const box = (field, label, list, change, off, extra) => <Autocomplete size="small" options={list} value={v[field]} disabled={disabled || off} onChange={(_, x) => onChange(change(x))} {...extra} renderInput={p => <TextField {...p} label={label} InputLabelProps={{ ...p.InputLabelProps, shrink: true }} placeholder={required && !(termOptional && ['semester', 'section'].includes(field)) ? 'Select' : 'All'} error={!!errors[field]} helperText={errors[field] || undefined} />} />;
  return <>{year && box('academicyear', `Academic year${star}`, years, x => ({ ...BLANK, academicyear: x }), false, { noOptionsText: yearHint })}
    {box('program', `Program${star}`, programs, x => ({ ...v, program: x, semester: null, section: null }), year && required && !v.academicyear, { getOptionLabel: p => p.program || p.programcode, isOptionEqualToValue: (a, b) => same(a.programcode, b.programcode), renderOption: (p, o) => <li {...p} key={o.programcode}>{o.program} ({o.programcode})</li> })}
    <TextField size="small" label="Program code" value={v.program?.programcode || ''} placeholder="Automatic" InputLabelProps={{ shrink: true }} InputProps={{ readOnly: true }} sx={{ '& .MuiInputBase-root': { bgcolor: '#f1f5f9' } }} />
    {term && box('semester', `${semesterLabel}${termOptional ? '' : star}`, terms, x => ({ ...v, semester: x, section: null }), required && !v.program)}
    {section && box('section', 'Section', parts, x => ({ ...v, section: x }), required && !v.semester)}</>;
}
export const scopeErrors = (v, year = true) => ({ ...(year && !v.academicyear ? { academicyear: 'Choose the academic year' } : {}), ...(!v.program ? { program: 'Choose the program' } : {}), ...(!v.semester ? { semester: 'Choose the semester' } : {}) });
// "1", "Sem 1", "Semester 1" and "I" are the same semester.
const ROMAN = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10, xi: 11, xii: 12 };
export const semKey = s => { const t = key(s), m = /^(?:sem(?:ester)?[\s.-]*)?(\d+|[ivx]+)(?:st|nd|rd|th)?(?:[\s.-]*sem(?:ester)?)?$/.exec(t), n = m && (Number(m[1]) || ROMAN[m[1]]); return n ? String(n) : t; };
export const inScope = (r, v) => (!v.academicyear || same(r.academicyear, v.academicyear)) && (!v.program || same(r.programcode, v.program.programcode)) && (!v.semester || same(r.semester, v.semester)) && (!v.section || (Array.isArray(r.sections) ? r.sections.some(s => same(s, v.section)) : same(r.section, v.section)));
export const FieldGrid = ({ children, sx }) => <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: 1.75, alignItems: 'start', ...sx }}>{children}</Box>;
export function StudentPicker({ list, value, onChange, multiple, loading, error, helper, disabled, label = 'Student *' }) {
  const all = multiple && list.length > 0 && value.length === list.length;
  return <Box><Autocomplete multiple={multiple} size="small" disableCloseOnSelect={multiple} limitTags={6} options={list} value={value} disabled={disabled} loading={loading} onChange={(_, x) => onChange(x)} getOptionLabel={s => `${s.name} (${s.regno})`} isOptionEqualToValue={(a, b) => a._id === b._id} filterOptions={(o, s) => { const q = s.inputValue.trim().toLowerCase(); return o.filter(x => has(q, x.name, x.regno, x.rollno, `${x.name} (${x.regno})`)).slice(0, 100); }}
    renderOption={(p, s, { selected }) => <li {...p} key={s._id}>{multiple && <Checkbox size="small" checked={selected} sx={{ mr: 0.5 }} />}<Box sx={{ flex: 1 }}><Typography sx={{ fontWeight: 600 }}>{s.name}</Typography><Typography variant="caption" color="text.secondary">{[s.regno, s.rollno && `Roll no ${s.rollno}`].filter(Boolean).join(', ')}</Typography></Box><Typography variant="caption">{s.section}</Typography></li>} renderInput={p => <TextField {...p} label={label} InputLabelProps={{ ...p.InputLabelProps, shrink: true }} placeholder={multiple && value.length ? '' : 'Type a name or reg no'} error={!!error} helperText={error || helper} />} />
    {multiple && list.length > 1 && <Button size="small" onClick={() => onChange(all ? [] : list)} sx={{ mt: 0.5 }}>{all ? 'Clear all' : `Select all ${list.length}`}</Button>}</Box>;
}
export const Notice = ({ error }) => (error && !error.errors ? <Alert severity="error" sx={{ borderRadius: '14px' }}>{error.message}</Alert> : null);

/* ---------- Excel ---------- */
export const lists = o => ({ Programs: o.programs.map(p => ({ Program: p.program, 'Program code': p.programcode })), Semesters: o.semesters.map(s => ({ Semester: s })), Teachers: o.teachers.map(t => ({ Teacher: t.name, 'Teacher email': t.email })), Sections: o.sections.map(s => ({ 'Program code': s.programcode, Semester: s.semester, Section: s.section })), Types: o.types.map(t => ({ 'Material type': t })), 'Attendance types': o.types.map(t => ({ Type: t })), 'Exam types': ['Internal exam', 'University exam'].map(t => ({ 'Exam type': t })), 'Question types': [1, 2, 3, 4, 5, 7, 10, 15].map(n => ({ 'Question type': `${n} mark${n === 1 ? '' : 's'}` })) });
export function DeskUpload({ kind, path, file, title, note, color, columns, sheets = [], more, options, result = [['name', 'Name']], onClose, onDone, ...rest }) {
  const check = useCallback(async f => send(`${path}/check`, { rows: await readUpload(kind, f) }), [kind, path]), all = { ...(options ? lists(options) : {}), ...more };
  return <BulkUpload title={title} note={note} color={color} columns={columns} onTemplate={() => saveTemplate(kind, file, templates[kind].samples, Object.fromEntries(sheets.map(s => [s, all[s]])))} check={check} send={async (rows, progress) => { const r = await send(path, { rows }); progress(100); return r.results; }} onClose={onClose} onDone={onDone} resultColumns={result} {...rest} />;
}
export const excelRows = (columns, rows) => rows.map(r => Object.fromEntries(columns.filter(c => c.label && c.key !== 'actions').map(c => [c.label, c.text ? c.text(r) : r[c.key] ?? ''])));
export const pdf = (title, columns, rows, options, foot) => printPage(title, `${letterhead(options?.institution)}<h2>${title}</h2><p>${rows.length} records</p>${htmlTable(columns.filter(c => c.label && c.key !== 'actions'), rows, foot)}`, columns.length > 6);
export const Export = ({ name, title, columns, rows, options, foot }) => <Output name={name} disabled={!rows.length} rows={() => excelRows(columns, rows)} doc={() => pdf(title, columns, rows, options, foot)} />;

/* ---------- one page with cards, list, add, edit, delete, Excel ---------- */
const idOf = r => r._id;
// c.top is shown above the list and stays while the list loads.
// c.viewOnly hides everything that changes a record; c.Open then shows one record.
// c: { kind, title, subtitle, icon, color, hero, word, words, columns, search(row), name(row), tiles(rows), tileOf(row), Card, Editor, Filters, filter(row, f), blank, upload }
export function DeskPage({ c }) {
  const [rev, setRev] = useState(0), options = useRead('/options', null, rev), list = useRead(c.listPath || `/list/${c.kind}`, null, rev), [q, setQ] = useState(''), [tile, setTile] = useState(''), [view, setView] = useState('cards'), [f, setF] = useState(c.blank || {}), [ids, setIds] = useState([]), [popup, setPopup] = useState(null), [toast, setToast] = useState(''), [shown, setShown] = useState(24);
  const all = useMemo(() => list.data?.rows || [], [list.data]), o = options.data, reload = useCallback(() => setRev(n => n + 1), []), close = useCallback(() => setPopup(null), []), saved = useCallback(r => { setPopup(null); setIds([]); setToast(typeof r === 'string' ? r : r.message); setRev(n => n + 1); }, []);
  const found = useMemo(() => all.filter(r => (!c.filter || c.filter(r, f)) && has(q, ...c.search(r))), [all, f, q, c]), rows = useMemo(() => (tile ? found.filter(r => c.tileOf(r) === tile) : found), [found, tile, c]), chosen = useMemo(() => { const s = new Set(ids); return rows.filter(r => s.has(r._id)); }, [rows, ids]);
  useEffect(() => setShown(24), [rows]);
  const classes = useMemo(() => [...all, ...(o?.programs || []), ...(o?.groups || [])], [all, o]);
  const edit = useCallback(row => setPopup({ kind: 'edit', row }), []), remove = useCallback(list0 => setPopup({ kind: 'delete', rows: list0 }), []), many = n => plural(n, c.word, c.words);
  const columns = useMemo(() => (c.viewOnly ? c.columns : [...c.columns, { key: 'actions', label: 'Actions', plain: true, render: r => <Button size="small" color="error" aria-label={`Delete ${c.name(r)}`} onClick={e => { e.stopPropagation(); remove([r]); }}><DeleteOutline fontSize="small" /></Button> }]), [c, remove]), Card = c.Card, Editor = c.Editor, Icon = c.icon;
  const add = <Button variant="contained" startIcon={<Add />} disabled={!o} onClick={() => setPopup({ kind: 'edit', row: null })} sx={{ borderRadius: '12px', bgcolor: c.color, '&:hover': { bgcolor: c.color, filter: 'brightness(.93)' } }}>{c.add}</Button>;
  return <Page group={c.group} title={c.title} subtitle={c.subtitle} icon={Icon} hero={c.hero} actions={!c.viewOnly && <><HeroButton solid color={c.color} startIcon={<Add />} disabled={!o} onClick={() => setPopup({ kind: 'edit', row: null })}>{c.add}</HeroButton><HeroButton startIcon={<CloudUploadOutlined />} disabled={!o} onClick={() => setPopup({ kind: 'upload' })}>Bulk upload</HeroButton></>}>
    <Failed error={options.error || list.error} retry={reload} />{c.top}
    {!list.data ? !list.error && <Loading /> : <>
      <Tiles items={c.tiles(found)} value={tile} onChange={k => c.tileOf && setTile(t => (t === k ? '' : k))} />
      {c.Filters && <Box sx={{ ...surface, p: 2 }}><c.Filters f={f} setF={setF} rows={classes} /></Box>}
      <Toolbar><SearchBox label={c.searchLabel || 'Search'} onSearch={setQ} /><Box sx={{ flex: 1 }} /><ToggleButtonGroup size="small" exclusive value={view} onChange={(_, v) => v && setView(v)}><ToggleButton value="cards" aria-label="Cards"><GridViewOutlined fontSize="small" /></ToggleButton><ToggleButton value="list" aria-label="List"><TableRowsOutlined fontSize="small" /></ToggleButton></ToggleButtonGroup><Export name={c.file} title={c.title} columns={c.columns} rows={rows} options={o} /><RefreshButton loading={list.loading} onClick={reload} /></Toolbar>
      {list.data.more && <Alert severity="info" sx={{ borderRadius: '14px' }}>The latest 5,000 records are shown.</Alert>}
      <SelectionBar n={chosen.length} onClear={() => setIds([])}><Tooltip title="Delete the selected records"><Button size="small" startIcon={<DeleteOutline />} sx={{ color: '#fecaca' }} onClick={() => remove(chosen)}>Delete</Button></Tooltip></SelectionBar>
      {!rows.length ? <Empty icon={Icon} color={c.color} title={all.length ? 'Nothing matches' : `No ${c.words || `${c.word}s`} yet`} text={all.length ? 'Change the search or the filters.' : c.emptyText} action={!all.length && !c.viewOnly && add} /> : view === 'list' ? <Grid rows={rows} columns={columns} idOf={idOf} selected={c.viewOnly ? undefined : ids} onSelect={c.viewOnly ? undefined : setIds} onOpen={edit} openLabel={c.name} /> : <>
        <Box sx={{ display: 'grid', gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${c.cardWidth || 290}px), 1fr))`, gap: 2 }}>{rows.slice(0, shown).map(r => <Card key={r._id} r={r} onEdit={c.viewOnly ? undefined : edit} onDelete={c.viewOnly ? undefined : remove} />)}</Box>
        {rows.length > shown && <Box sx={{ textAlign: 'center' }}><Button onClick={() => setShown(n => n + 24)}>Show more ({fmt(rows.length - shown)} left)</Button></Box>}</>}</>}
    {popup?.kind === 'edit' && c.viewOnly && <c.Open row={popup.row} onClose={close} />}{popup?.kind === 'edit' && !c.viewOnly && <Editor row={popup.row} rows={all} options={o} onClose={close} onSaved={saved} />}
    {popup?.kind === 'delete' && <ConfirmDelete title={`Delete ${many(popup.rows.length)}`} text={popup.rows.length === 1 ? c.name(popup.rows[0]) : `${many(popup.rows.length)} will be deleted.`} action={() => send(c.deletePath || `/delete/${c.kind}`, { ids: popup.rows.map(idOf) })} onClose={close} onDone={saved} />}
    {popup?.kind === 'upload' && c.Upload && <c.Upload options={o} onClose={close} onDone={reload} />}{popup?.kind === 'upload' && !c.Upload && <DeskUpload {...c.upload} path={c.uploadPath || `/upload/${c.kind}`} color={c.color} options={o} onClose={close} onDone={reload} />}
    <Toast text={toast} clear={() => setToast('')} /></Page>;
}
// Keeps what the user types in one cell, so the grid around it is not drawn again.
export function CellInput({ value, onEdit, onLeave, error, disabled, label, type = 'text', width = 150, ...props }) {
  const [text, setText] = useState(value), last = useRef(value); useEffect(() => { if (value !== last.current) { last.current = value; setText(value); } }, [value]);
  return <TextField size="small" type={type} value={text} disabled={disabled} error={!!error} helperText={error || undefined} onClick={e => e.stopPropagation()} onChange={e => { last.current = e.target.value; setText(e.target.value); onEdit(e.target.value); }} onBlur={onLeave} inputProps={{ 'aria-label': label, ...props }} sx={{ width, '& .MuiInputBase-root': { bgcolor: disabled ? '#f8fafc' : '#fff' }, '& .MuiFormHelperText-root': { whiteSpace: 'normal', mx: 0.5 } }} />;
}
