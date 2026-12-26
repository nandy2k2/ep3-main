import React, { memo, useCallback, useMemo, useRef, useState } from 'react';
import { Alert, Box, Button, Chip, Divider, IconButton, MenuItem, Stack, Switch, TextField, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { Add, ArrowBack, ArrowDownward, ArrowDropDownCircleOutlined, ArrowUpward, CalendarMonth, ContentCopy, DeleteOutline, DescriptionOutlined, DragIndicator, ErrorOutline, LockOutlined, Notes, Numbers, Save, ShortText, ToggleOn, TouchApp, UploadFile, ViewAgendaOutlined, Visibility } from '@mui/icons-material';
import { DndContext, DragOverlay, KeyboardSensor, PointerSensor, closestCenter, pointerWithin, useDraggable, useDroppable, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { FieldTheme, inputScope } from './crm2FieldTheme';
import { Heading, Pill, Popup, SaveActions, exportExcel, plural, primary, surface } from './Crm2CampusVisitScreens';
import { IMPORT_SAMPLE, READY_FIELDS, TYPES, TYPE_NAMES, addRows, check, dropField, insertField, moveField, newDocument, newField, newSection, patchField, readRows, serverIssues, splitOptions, toPayload } from './examFormModel';

export const ACCENT = '#4f46e5';
const DOC = '#0d9488', BAD = '#dc2626';
export const LOOK = { Text: [ShortText, '#2563eb', 'Name, number, one line'], Textarea: [Notes, '#7c3aed', 'Address or remarks'], Number: [Numbers, '#0891b2', 'Digits only'], Date: [CalendarMonth, '#d97706', 'Calendar date'], Dropdown: [ArrowDropDownCircleOutlined, '#db2777', 'Choose from a list'], 'Yes/No': [ToggleOn, '#059669', 'Yes or No answer'], Document: [DescriptionOutlined, DOC, 'File to upload'] };
export const Badge = ({ type, size = 32 }) => { const [Icon, color] = LOOK[type]; return <Box sx={{ width: size, height: size, borderRadius: '10px', display: 'grid', placeItems: 'center', bgcolor: alpha(color, 0.1), color, flexShrink: 0 }}><Icon sx={{ fontSize: size * 0.56 }} /></Box>; };

export const PaletteItem = memo(function PaletteItem({ type, onAdd }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: `new:${type}` });
  const name = TYPE_NAMES[type] || type;
  return <Box ref={setNodeRef} {...attributes} {...listeners} role="button" tabIndex={0} aria-label={`Add ${name}`} onClick={() => onAdd(type)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onAdd(type); } }}
    sx={{ display: 'flex', gap: 1.1, alignItems: 'center', p: 1, borderRadius: '13px', border: '1px solid #e6eaf2', bgcolor: '#fff', cursor: 'grab', opacity: isDragging ? 0.4 : 1, touchAction: 'none', userSelect: 'none', transition: 'box-shadow .15s, transform .15s, border-color .15s', '&:hover, &:focus-visible': { borderColor: alpha(LOOK[type][1], 0.5), boxShadow: `0 8px 18px ${alpha(LOOK[type][1], 0.14)}`, transform: 'translateY(-1px)', outline: 'none' } }}>
    <Badge type={type} /><Box sx={{ minWidth: 0 }}><Typography component="div" sx={{ fontWeight: 700, fontSize: '13.5px !important' }}>{name}</Typography><Typography component="div" noWrap sx={{ fontSize: '11.5px !important', color: '#64748b' }}>{LOOK[type][2]}</Typography></Box>
  </Box>;
});

export const ItemCard = memo(function ItemCard({ item, kind, selected, issue, onSelect, onRemove, overlay }) {
  const s = useSortable({ id: item.uid, disabled: Boolean(overlay) }), doc = kind === 'doc', type = doc ? 'Document' : item.fieldtype, label = doc ? item.documenttype : item.label, color = LOOK[type][1];
  return <Box ref={overlay ? undefined : s.setNodeRef} style={overlay ? undefined : { transform: CSS.Transform.toString(s.transform), transition: s.transition }} onClick={() => onSelect?.(item.uid)} data-testid={`item-${label || type}`}
    sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 1.1, pr: 1, pl: 0.25, borderRadius: '14px', bgcolor: '#fff', cursor: 'pointer', opacity: s.isDragging && !overlay ? 0.3 : 1, border: '1.5px solid', borderColor: issue ? '#fca5a5' : selected ? color : '#e6eaf2', boxShadow: overlay ? '0 20px 44px rgba(15,23,42,.22)' : selected ? `0 0 0 4px ${alpha(color, 0.12)}` : 'none' }}>
    <IconButton size="small" {...(overlay ? {} : s.attributes)} {...(overlay ? {} : s.listeners)} aria-label={`Drag ${label || type}`} sx={{ cursor: 'grab', color: '#94a3b8', touchAction: 'none' }}><DragIndicator fontSize="small" /></IconButton>
    <Badge type={type} size={34} />
    <Box sx={{ flex: 1, minWidth: 0 }}>
      <Typography component="div" sx={{ fontWeight: 700, fontSize: '14.5px !important', overflowWrap: 'anywhere' }}>{label || <span style={{ color: BAD }}>{doc ? 'Untitled document' : 'Untitled question'}</span>}{item.required && <span style={{ color: BAD }}> *</span>}</Typography>
      <Typography component="div" sx={{ fontSize: '12px !important', color: issue ? BAD : '#64748b' }}>{issue || `${doc ? 'Document upload' : TYPE_NAMES[type]}${type === 'Dropdown' ? ` · ${plural(item.options.length, 'option')}` : ''}${item.required ? ' · required' : ''}`}</Typography>
    </Box>
    {!overlay && <Tooltip title="Remove"><IconButton size="small" aria-label={`Remove ${label || type}`} onClick={e => { e.stopPropagation(); onRemove(item.uid); }}><DeleteOutline fontSize="small" /></IconButton></Tooltip>}
  </Box>;
});

export function DropZone({ id, items, label, color, children, empty }) {
  const { setNodeRef, isOver } = useDroppable({ id: `zone:${id}` });
  return <SortableContext id={id} items={items} strategy={verticalListSortingStrategy}><Stack ref={setNodeRef} role="group" aria-label={label} spacing={1} sx={{ minHeight: 60, borderRadius: '14px', transition: 'background .15s', bgcolor: isOver ? alpha(color, 0.07) : 'transparent' }}>{children}{!items.length && <Box sx={{ p: 2.25, borderRadius: '14px', border: '1.5px dashed', borderColor: isOver ? color : '#cbd5e1', textAlign: 'center', color: '#64748b', fontSize: 13 }}>{empty}</Box>}</Stack></SortableContext>;
}

export const SectionCard = memo(function SectionCard({ section, index, count, issue, issues, selected, onSelect, onRemoveField, onRename, onShift, onDelete }) {
  return <Box sx={{ ...surface, p: 2, borderLeft: `4px solid ${ACCENT}` }}>
    <Stack direction="row" alignItems="flex-start" gap={1} sx={{ mb: 1.5 }}>
      <Box sx={{ width: 28, height: 28, mt: 0.6, borderRadius: '9px', bgcolor: ACCENT, color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: 13, flexShrink: 0 }}>{index + 1}</Box>
      <TextField size="small" fullWidth placeholder="Section name" value={section.title} error={Boolean(issue)} helperText={issue} onChange={e => onRename(section.uid, e.target.value)} inputProps={{ 'aria-label': `Section ${index + 1} name` }} />
      <Tooltip title="Move up"><span><IconButton size="small" disabled={!index} aria-label={`Move section ${index + 1} up`} onClick={() => onShift(index, -1)}><ArrowUpward fontSize="small" /></IconButton></span></Tooltip>
      <Tooltip title="Move down"><span><IconButton size="small" disabled={index === count - 1} aria-label={`Move section ${index + 1} down`} onClick={() => onShift(index, 1)}><ArrowDownward fontSize="small" /></IconButton></span></Tooltip>
      <Tooltip title={section.fields.length ? 'Move or remove its fields first' : 'Delete section'}><span><IconButton size="small" disabled={section.fields.length > 0 || count < 2} aria-label={`Delete section ${index + 1}`} onClick={() => onDelete(section.uid)}><DeleteOutline fontSize="small" /></IconButton></span></Tooltip>
    </Stack>
    <DropZone id={section.uid} items={section.fields.map(f => f.uid)} label={`Fields in ${section.title || `section ${index + 1}`}`} color={ACCENT} empty="Drag a field here, or click one on the left">
      {section.fields.map(f => <ItemCard key={f.uid} item={f} kind="field" selected={selected === f.uid} issue={issues[f.uid]} onSelect={onSelect} onRemove={onRemoveField} />)}
    </DropZone>
  </Box>;
});

export const Options = memo(function Options({ options, onChange }) {
  const [value, setValue] = useState('');
  const add = () => { const next = splitOptions([...options, value].join(',')); setValue(''); if (next.length !== options.length) onChange(next); };
  return <Box>
    <Stack direction="row" gap={1}><TextField size="small" fullWidth label="Add option" value={value} onChange={e => setValue(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} helperText="Press Enter. Separate several with commas." /><Button disabled={!value.trim()} onClick={add} sx={{ alignSelf: 'flex-start' }}>Add</Button></Stack>
    <Stack direction="row" flexWrap="wrap" gap={0.75} sx={{ mt: 1 }}>{options.map(o => <Chip key={o} label={o} onDelete={() => onChange(options.filter(x => x !== o))} sx={{ fontWeight: 600 }} />)}</Stack>
  </Box>;
});

function Settings({ item, kind, draft, used, issue, onField, onDocument, onMove, onDuplicate }) {
  if (!item) return <Stack alignItems="center" spacing={1} sx={{ py: 6, textAlign: 'center', color: '#64748b' }}><Box sx={{ width: 62, height: 62, borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: alpha(ACCENT, 0.08), color: ACCENT }}><TouchApp /></Box><Heading size={15}>Nothing selected</Heading><Typography variant="body2">Click a field or document to change its question, type and options.</Typography></Stack>;
  const required = <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ p: 1.25, borderRadius: '14px', bgcolor: '#f8fafc', border: '1px solid #e6eaf2' }}><Box><Typography sx={{ fontWeight: 700, fontSize: '14px !important' }}>Required</Typography><Typography variant="caption" color="text.secondary">The form cannot be submitted without it</Typography></Box><Switch checked={item.required} inputProps={{ 'aria-label': 'Required' }} onChange={e => (kind === 'doc' ? onDocument : onField)(item.uid, { required: e.target.checked })} /></Stack>;
  const lock = used && item.saved && <Alert severity="info" icon={<LockOutlined fontSize="small" />} sx={{ borderRadius: '12px' }}>{kind === 'doc' ? 'Students have submitted this form, so the document name cannot change.' : 'Students have answered this field, so its type cannot change.'}</Alert>;
  if (kind === 'doc') return <Stack spacing={2}><Stack direction="row" gap={1.25} alignItems="center"><Badge type="Document" size={38} /><Heading size={16}>Document</Heading></Stack><TextField key={item.uid} size="small" label="Document name" autoFocus={!item.documenttype} required disabled={used && item.saved} value={item.documenttype} error={Boolean(issue)} helperText={issue} onChange={e => onDocument(item.uid, { documenttype: e.target.value })} />{required}{lock}</Stack>;
  const section = draft.tabs.find(t => t.fields.some(f => f.uid === item.uid));
  return <Stack spacing={2}>
    <Stack direction="row" gap={1.25} alignItems="center"><Badge type={item.fieldtype} size={38} /><Heading size={16}>{TYPE_NAMES[item.fieldtype]}</Heading></Stack>
    <TextField key={item.uid} size="small" label="Question" autoFocus={!item.label} required multiline maxRows={4} value={item.label} error={Boolean(issue)} helperText={issue} onChange={e => onField(item.uid, { label: e.target.value })} />
    <TextField select size="small" label="Type" disabled={used && item.saved} value={item.fieldtype} onChange={e => onField(item.uid, { fieldtype: e.target.value })}>{TYPES.map(t => <MenuItem key={t} value={t}>{TYPE_NAMES[t]}</MenuItem>)}</TextField>
    {item.fieldtype === 'Dropdown' && <Options key={`o-${item.uid}`} options={item.options} onChange={options => onField(item.uid, { options })} />}
    {required}
    {draft.tabs.length > 1 && <TextField select size="small" label="Section" value={section?.uid || ''} onChange={e => onMove(item.uid, e.target.value)}>{draft.tabs.map((t, i) => <MenuItem key={t.uid} value={t.uid}>{t.title || `Section ${i + 1}`}</MenuItem>)}</TextField>}
    {lock}
    <Button startIcon={<ContentCopy />} onClick={() => onDuplicate(item)} sx={{ alignSelf: 'flex-start' }}>Duplicate</Button>
  </Stack>;
}

export function Preview({ draft, exam, onClose }) {
  const [answers, setAnswers] = useState({});
  return <Popup title={draft.formname || 'Form preview'} note={`${exam.exam} · as students see it. Nothing is saved.`} icon={Visibility} color={ACCENT} maxWidth="md" onClose={onClose}>
    <Stack spacing={2.5}>{draft.instructions && <Alert severity="info" sx={{ borderRadius: '14px', whiteSpace: 'pre-wrap' }}>{draft.instructions}</Alert>}
      {draft.tabs.map((t, i) => <Box key={t.uid} sx={{ ...surface, p: 2.25 }}><Heading size={16} sx={{ mb: 1.75 }}>{i + 1}. {t.title || 'Untitled section'}</Heading>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>{t.fields.map(f => { const list = f.fieldtype === 'Yes/No' ? ['Yes', 'No'] : f.options, select = ['Dropdown', 'Yes/No'].includes(f.fieldtype);
          return <TextField key={f.uid} size="small" label={f.label || 'Untitled question'} required={f.required} select={select} multiline={f.fieldtype === 'Textarea'} minRows={f.fieldtype === 'Textarea' ? 3 : undefined} type={f.fieldtype === 'Date' ? 'date' : f.fieldtype === 'Number' ? 'number' : 'text'} InputLabelProps={f.fieldtype === 'Date' ? { shrink: true } : undefined} value={answers[f.uid] || ''} onChange={e => setAnswers(a => ({ ...a, [f.uid]: e.target.value }))} sx={{ gridColumn: f.fieldtype === 'Textarea' ? '1 / -1' : undefined }}>{select ? list.map(o => <MenuItem key={o} value={o}>{o}</MenuItem>) : undefined}</TextField>; })}{!t.fields.length && <Typography color="text.secondary">No fields in this section.</Typography>}</Box></Box>)}
      {draft.documents.length > 0 && <Box sx={{ ...surface, p: 2.25 }}><Heading size={16} sx={{ mb: 1.5 }}>Documents</Heading><Stack direction="row" flexWrap="wrap" gap={1.25}>{draft.documents.map(d => <Stack key={d.uid} direction="row" gap={1} alignItems="center" sx={{ p: 1.25, borderRadius: '14px', border: '1.5px dashed #cbd5e1' }}><UploadFile sx={{ color: DOC }} /><Typography sx={{ fontWeight: 700 }}>{d.documenttype || 'Untitled document'}{d.required ? ' *' : ''}</Typography></Stack>)}</Stack></Box>}
    </Stack></Popup>;
}

export function ImportFields({ draft, onClose, onAdd, sample = IMPORT_SAMPLE, name = 'Exam form fields template' }) {
  const [rows, setRows] = useState(null), [error, setError] = useState('');
  const choose = async e => {
    const file = e.target.files?.[0]; e.target.value = ''; if (!file) return; setError(''); setRows(null);
    try {
      if (!/\.(xlsx|xls|csv)$/i.test(file.name)) throw Error('Choose an Excel file (.xlsx, .xls or .csv)');
      if (file.size > 5 * 1024 * 1024) throw Error('The file is larger than 5 MB');
      const XLSX = await import('xlsx'), book = XLSX.read(new Uint8Array(await file.arrayBuffer()), { type: 'array' }), read = readRows(XLSX.utils.sheet_to_json(book.Sheets[book.SheetNames[0]], { defval: '', blankrows: true }), draft);
      if (!read.length) throw Error('No questions were found. Use the template.'); if (read.length > 150) throw Error('Upload at most 150 questions at a time'); setRows(read);
    } catch (err) { setError(err.message || 'The file could not be read'); }
  };
  const good = (rows || []).filter(r => !r.error);
  return <Popup title="Upload fields from Excel" note="Sections that do not exist yet are created" icon={UploadFile} color={ACCENT} maxWidth="md" onClose={onClose} actions={<SaveActions onClose={onClose} onSave={() => onAdd(good)} label={`Add ${plural(good.length, 'field')}`} color={ACCENT} disabled={!good.length} />}>
    <Stack spacing={2}><Stack direction="row" flexWrap="wrap" gap={1}><Button variant="outlined" onClick={() => exportExcel(name, sample)}>Download template with sample rows</Button><Button component="label" variant="contained" startIcon={<UploadFile />} sx={primary(ACCENT)}>Choose file<input hidden type="file" aria-label="Choose fields file" accept=".xlsx,.xls,.csv" onChange={choose} /></Button></Stack>
      {error && <Alert severity="error">{error}</Alert>}
      {rows && good.length < rows.length && <Alert severity="warning">{plural(rows.length - good.length, 'row')} with errors will be skipped.</Alert>}
      {rows && <Stack spacing={0.75} sx={{ maxHeight: 340, overflow: 'auto' }}>{rows.map(r => <Stack key={r.rowNumber} direction="row" alignItems="center" gap={1.25} sx={{ p: 1, borderRadius: '12px', bgcolor: r.error ? '#fef2f2' : '#f8fafc' }}><Badge type={r.fieldtype || 'Text'} size={28} /><Box sx={{ flex: 1, minWidth: 0 }}><Typography sx={{ fontWeight: 700, fontSize: '14px !important' }}>{r.label || 'No question'}</Typography><Typography variant="caption" sx={{ color: r.error ? BAD : 'text.secondary' }}>Row {r.rowNumber} · {r.error || r.section}</Typography></Box></Stack>)}</Stack>}
    </Stack></Popup>;
}

export default function ExamFormBuilder({ initial, isNew, used, exam, onBack, onSave, onDirty }) {
  const [draft, setDraft] = useState(initial), [selected, setSelected] = useState(''), [dragging, setDragging] = useState(''), [tried, setTried] = useState(false), [remote, setRemote] = useState({}), [error, setError] = useState(''), [busy, setBusy] = useState(false), [popup, setPopup] = useState('');
  const latest = useRef(draft); latest.current = draft;
  const change = useCallback(fn => { setDraft(fn); setRemote({}); onDirty(true); }, [onDirty]);
  const found = useMemo(() => check(draft), [draft]), issues = useMemo(() => ({ ...(tried ? found : {}), ...remote }), [tried, found, remote]);
  const field = draft.tabs.flatMap(t => t.fields).find(f => f.uid === selected), doc = draft.documents.find(d => d.uid === selected);
  const count = draft.tabs.reduce((n, t) => n + t.fields.length, 0);

  const patch = useCallback((id, values) => change(d => patchField(d, id, values)), [change]);
  const patchDoc = useCallback((id, values) => change(d => ({ ...d, documents: d.documents.map(x => (x.uid === id ? { ...x, ...values } : x)) })), [change]);
  const add = useCallback((type, section, at, extra) => {
    if (type === 'Document') { const item = newDocument(); change(d => ({ ...d, documents: at === undefined || at < 0 ? [...d.documents, item] : [...d.documents.slice(0, at), item, ...d.documents.slice(at)] })); setSelected(item.uid); return; }
    const d = latest.current, near = d.tabs.find(t => t.fields.some(f => f.uid === selected)), target = section || (near || d.tabs[d.tabs.length - 1])?.uid, item = newField(type, extra);
    change(x => insertField(x, target, item, at)); setSelected(item.uid);
  }, [change, selected]);
  const addOne = useCallback(type => add(type), [add]);
  const remove = useCallback(id => {
    const d = latest.current, item = [...d.tabs.flatMap(t => t.fields), ...d.documents].find(x => x.uid === id);
    if (used && item?.saved) { setError(`Students have already submitted this form, so "${item.label || item.documenttype}" cannot be removed.`); return; }
    change(x => { const y = dropField(x, id); return { ...y, documents: y.documents.filter(z => z.uid !== id) }; }); setSelected(s => (s === id ? '' : s));
  }, [change, used]);
  const rename = useCallback((id, title) => change(d => ({ ...d, tabs: d.tabs.map(t => (t.uid === id ? { ...t, title } : t)) })), [change]);
  const shift = useCallback((i, by) => change(d => ({ ...d, tabs: arrayMove(d.tabs, i, i + by) })), [change]);
  const deleteSection = useCallback(id => change(d => ({ ...d, tabs: d.tabs.filter(t => t.uid !== id) })), [change]);
  const duplicate = item => { const s = draft.tabs.find(t => t.fields.some(f => f.uid === item.uid)); add(item.fieldtype, s.uid, s.fields.findIndex(f => f.uid === item.uid) + 1, { label: `${item.label} (copy)`, required: item.required, options: [...item.options] }); };

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const collide = useCallback(args => { const hit = pointerWithin(args), items = hit.filter(h => !String(h.id).startsWith('zone:')); return items.length ? items : hit.length ? hit : closestCenter(args); }, []);
  const zoneOf = (d, id) => { const key = String(id); if (key.startsWith('zone:')) return key.slice(5); return d.documents.some(x => x.uid === key) ? 'docs' : d.tabs.find(t => t.fields.some(f => f.uid === key))?.uid; };
  const onDragOver = ({ active, over }) => {
    if (!over || String(active.id).startsWith('new:')) return;
    const from = zoneOf(draft, active.id), to = zoneOf(draft, over.id);
    if (!from || !to || from === to || from === 'docs' || to === 'docs') return;
    change(d => moveField(d, active.id, to, d.tabs.find(t => t.uid === to).fields.findIndex(f => f.uid === over.id)));
  };
  const onDragEnd = ({ active, over }) => {
    setDragging(''); if (!over) return;
    const id = String(active.id), to = zoneOf(draft, over.id);
    if (!to) return;
    const items = to === 'docs' ? draft.documents : draft.tabs.find(t => t.uid === to).fields, at = items.findIndex(x => x.uid === over.id);
    if (id.startsWith('new:')) { const type = id.slice(4); if ((type === 'Document') !== (to === 'docs')) { setError(type === 'Document' ? 'Drop documents in the Documents area.' : 'Drop fields in a section. The Documents area takes only documents.'); return; } add(type, to, at); return; }
    if (zoneOf(draft, id) !== to || at < 0 || id === over.id) return;
    const from = items.findIndex(x => x.uid === id);
    change(d => (to === 'docs' ? { ...d, documents: arrayMove(d.documents, from, at) } : { ...d, tabs: d.tabs.map(t => (t.uid === to ? { ...t, fields: arrayMove(t.fields, from, at) } : t)) }));
  };
  const save = async () => {
    setTried(true); setError('');
    if (Object.keys(found).length) { const first = Object.keys(found).find(k => /^[fd]\w/.test(k) && !['formname', 'form'].includes(k)); if (first) setSelected(first); setError(found.form || `Correct ${plural(Object.keys(found).length, 'highlighted item')} before saving.`); return; }
    setBusy(true);
    try { await onSave(toPayload(draft)); } catch (e) { const body = e.response?.data || {}; setRemote(serverIssues(draft, body.errors)); setError(e.response?.status === 404 && !body.message ? 'This is not available on the server yet. Restart or deploy the backend.' : body.message || 'Unable to save the form'); setBusy(false); }
  };
  const dragged = dragging.startsWith('new:') ? null : draft.tabs.flatMap(t => t.fields).find(f => f.uid === dragging) || draft.documents.find(d => d.uid === dragging);
  return <FieldTheme><Box sx={{ ...inputScope, display: 'flex', flexDirection: 'column', minHeight: 0, flex: 1 }}>
    <Stack direction="row" alignItems="center" flexWrap="wrap" gap={1.25} sx={{ px: { xs: 2, md: 3 }, py: 1.5, borderBottom: '1px solid #e6eaf2', bgcolor: '#fff' }}>
      <Button startIcon={<ArrowBack />} disabled={busy} onClick={onBack}>All forms</Button><Divider orientation="vertical" flexItem />
      <Box sx={{ flex: 1, minWidth: 160 }}><Heading size={17}>{draft.formname || 'New exam form'}</Heading><Typography variant="caption" color="text.secondary">{plural(draft.tabs.length, 'section')} · {plural(count, 'field')} · {plural(draft.documents.length, 'document')}{isNew ? ' · not saved yet' : ''}</Typography></Box>
      <Button startIcon={<UploadFile />} onClick={() => setPopup('import')}>Upload fields</Button><Button startIcon={<Visibility />} onClick={() => setPopup('preview')}>Preview</Button>
      <Button variant="contained" startIcon={<Save />} disabled={busy} onClick={save} sx={primary(ACCENT)}>{busy ? 'Saving…' : 'Save form'}</Button>
    </Stack>
    <DndContext sensors={sensors} collisionDetection={collide} onDragStart={({ active }) => setDragging(String(active.id))} onDragOver={onDragOver} onDragEnd={onDragEnd} onDragCancel={() => setDragging('')}>
      <Box sx={{ flex: 1, minHeight: 0, overflow: { xs: 'auto', lg: 'hidden' }, display: 'grid', gridTemplateColumns: { xs: '1fr', md: '230px minmax(0,1fr)', lg: '240px minmax(0,1fr) 310px' }, bgcolor: '#f4f6fb' }}>
        <Box sx={{ p: 2, overflow: 'auto', borderRight: '1px solid #e6eaf2', bgcolor: '#fafbff' }}>
          <Heading size={14}>Drag onto the form</Heading><Typography variant="caption" color="text.secondary">or click to add</Typography>
          <Stack spacing={1} sx={{ mt: 1.25 }}>{[...TYPES, 'Document'].map(t => <PaletteItem key={t} type={t} onAdd={addOne} />)}</Stack>
          <Heading size={14} sx={{ mt: 2.5, mb: 1 }}>Ready questions</Heading>
          <Stack direction="row" flexWrap="wrap" gap={0.75}>{READY_FIELDS.map(f => { const on = draft.tabs.some(t => t.fields.some(x => x.label.trim().toLowerCase() === f.label.toLowerCase())); return <Chip key={f.label} size="small" icon={<Add />} label={f.label} disabled={on} onClick={() => add(f.fieldtype, undefined, undefined, { ...f })} sx={{ fontWeight: 600, bgcolor: '#fff', border: '1px solid #e6eaf2' }} />; })}</Stack>
        </Box>
        <Box sx={{ p: { xs: 2, md: 2.5 }, overflow: 'auto' }}><Stack spacing={2} sx={{ maxWidth: 780, mx: 'auto' }}>
          {error && <Alert severity="error" icon={<ErrorOutline />} onClose={() => setError('')} sx={{ borderRadius: '14px' }}>{error}</Alert>}
          {used && <Alert severity="info" sx={{ borderRadius: '14px' }}>Students have already submitted this form. You can add, reorder and reword fields, but not remove them.</Alert>}
          <Box sx={{ ...surface, p: 2.25, borderTop: `5px solid ${ACCENT}` }}><Stack spacing={2}>
            <Stack direction={{ xs: 'column', sm: 'row' }} gap={2}><TextField size="small" fullWidth required label="Form name" value={draft.formname} error={Boolean(issues.formname)} helperText={issues.formname} onChange={e => { const { value } = e.target; change(d => ({ ...d, formname: value })); }} />
              <TextField select size="small" label="Status" value={draft.status} onChange={e => { const { value } = e.target; change(d => ({ ...d, status: value })); }} sx={{ minWidth: 150 }}><MenuItem value="Active">Active</MenuItem><MenuItem value="Inactive">Inactive</MenuItem></TextField></Stack>
            <TextField size="small" fullWidth multiline maxRows={5} label="Instructions for students" value={draft.instructions} error={Boolean(issues.instructions)} helperText={issues.instructions} onChange={e => { const { value } = e.target; change(d => ({ ...d, instructions: value })); }} />
            <Stack direction="row" flexWrap="wrap" gap={0.75}><Pill color={ACCENT} label={exam.exam} />{exam.examcode && <Pill color="#7c3aed" label={`Exam code ${exam.examcode}`} />}<Pill color="#2563eb" label={exam.type} /></Stack>
          </Stack></Box>
          {draft.tabs.map((s, i) => <SectionCard key={s.uid} section={s} index={i} count={draft.tabs.length} issue={issues[s.uid]} issues={issues} selected={selected} onSelect={setSelected} onRemoveField={remove} onRename={rename} onShift={shift} onDelete={deleteSection} />)}
          <Button startIcon={<ViewAgendaOutlined />} onClick={() => change(d => ({ ...d, tabs: [...d.tabs, newSection()] }))} sx={{ py: 1.4, borderRadius: '16px', border: `1.5px dashed ${alpha(ACCENT, 0.4)}`, bgcolor: alpha(ACCENT, 0.03) }}>Add section</Button>
          <Box sx={{ ...surface, p: 2, borderLeft: `4px solid ${DOC}` }}><Stack direction="row" alignItems="center" gap={1} sx={{ mb: 1.5 }}><Badge type="Document" size={28} /><Heading size={15} sx={{ flex: 1 }}>Documents to upload</Heading><Button size="small" startIcon={<Add />} onClick={() => add('Document')} sx={{ color: DOC }}>Add document</Button></Stack>
            <DropZone id="docs" items={draft.documents.map(d => d.uid)} label="Documents" color={DOC} empty="Drag Document here, or click Add document">{draft.documents.map(d => <ItemCard key={d.uid} item={d} kind="doc" selected={selected === d.uid} issue={issues[d.uid]} onSelect={setSelected} onRemove={remove} />)}</DropZone></Box>
        </Stack></Box>
        <Box sx={{ p: 2.25, overflow: 'auto', bgcolor: '#fff', borderLeft: '1px solid #e6eaf2', gridColumn: { md: '1 / -1', lg: 'auto' } }}><Settings item={field || doc} kind={doc ? 'doc' : 'field'} draft={draft} used={used} issue={issues[selected]} onField={patch} onDocument={patchDoc} onMove={(id, s) => change(d => moveField(d, id, s))} onDuplicate={duplicate} /></Box>
      </Box>
      <DragOverlay>{dragged ? <ItemCard item={dragged} kind={dragged.documenttype === undefined ? 'field' : 'doc'} overlay /> : dragging.startsWith('new:') ? <Stack direction="row" alignItems="center" gap={1} sx={{ p: 1, borderRadius: '13px', bgcolor: '#fff', boxShadow: '0 20px 44px rgba(15,23,42,.22)', fontWeight: 700 }}><Badge type={dragging.slice(4)} />{TYPE_NAMES[dragging.slice(4)] || 'Document'}</Stack> : null}</DragOverlay>
    </DndContext>
    {popup === 'preview' && <Preview draft={draft} exam={exam} onClose={() => setPopup('')} />}
    {popup === 'import' && <ImportFields draft={draft} onClose={() => setPopup('')} onAdd={rows => { change(d => addRows(d, rows)); setPopup(''); }} />}
  </Box></FieldTheme>;
}
