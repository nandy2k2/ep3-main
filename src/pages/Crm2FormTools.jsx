// Tools for the CRM 2 form setup (Crm2FormSetup.jsx): changing the order of pages and of sections inside pages, and
// making a copy of a form. The order functions are pure: pages in, pages out.
import React, { memo, useMemo, useState } from 'react';
import { Alert, Avatar, Box, Button, Chip, CircularProgress, Dialog, DialogContent, FormControlLabel, IconButton, MenuItem, Stack, Switch, TextField, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { ArrowDownward, ArrowUpward, CheckCircle, Close, ContentCopy, DragIndicator, RemoveCircleOutline, SwapVert, ViewAgendaOutlined } from '@mui/icons-material';
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { FieldTheme, inputScope } from './crm2FieldTheme';

const PAGE = '#4f46e5', SECTION = '#0ea5e9', COPY = '#0d9488';
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const fieldsOf = page => page.sections.reduce((t, s) => t + s.fields.length, 0);
export const sectionName = s => String(s.name || '').trim() || 'Additional Details';

/* ---------- order ---------- */
const shift = (list, from, to) => (from < 0 || to < 0 || from === to || from >= list.length || to >= list.length ? list : arrayMove(list, from, to));
export const movePage = (pages, id, to) => shift(pages, pages.findIndex(p => p.id === id), to);
export const moveSection = (pages, pageId, id, to) => pages.map(p => (p.id !== pageId ? p : { ...p, sections: shift(p.sections, p.sections.findIndex(s => s.id === id), to) }));
// Applicants see one section per name on a page, so sections that arrive with the same name are joined.
export const joinSections = (sections, extra) => extra.reduce((list, s) => (list.some(x => sectionName(x) === sectionName(s)) ? list.map(x => (sectionName(x) === sectionName(s) ? { ...x, fields: [...x.fields, ...s.fields] } : x)) : [...list, s]), sections);
export function sectionToPage(pages, fromId, id, toId) {
  const section = pages.find(p => p.id === fromId)?.sections.find(s => s.id === id);
  if (!section || fromId === toId || !pages.some(p => p.id === toId)) return pages;
  return pages.map(p => {
    if (p.id === toId) return { ...p, sections: joinSections(p.sections, [section]) };
    if (p.id !== fromId) return p;
    const rest = p.sections.filter(s => s.id !== id);
    return { ...p, sections: rest.length ? rest : [{ id: `${id}-empty`, name: 'New section', fields: [] }] };
  });
}
// The first free name: "New section", "New section 2"...
export const freeName = (base, used, start = 2) => { let n = start, name = base; while (used.includes(name)) { name = `${base} ${n}`; n += 1; } return name; };
// Names repeated on one page: they would be joined on the applicant's form.
export function sectionProblem(pages) {
  for (const p of pages) { const seen = new Set(); for (const s of p.sections) { const n = sectionName(s); if (seen.has(n)) return `Two sections on ${p.name || 'a page'} are named "${n}"`; seen.add(n); } }
  return '';
}

export const MoveButtons = ({ label, index, count, onMove, vertical = true }) => <>
  <Tooltip title={index ? `Move ${vertical ? 'up' : 'earlier'}` : 'Already first'}><span><IconButton size="small" disabled={!index} onClick={() => onMove(index - 1)} aria-label={`Move ${label} ${vertical ? 'up' : 'earlier'}`}><ArrowUpward fontSize="small" sx={vertical ? undefined : { transform: 'rotate(-90deg)' }} /></IconButton></span></Tooltip>
  <Tooltip title={index < count - 1 ? `Move ${vertical ? 'down' : 'later'}` : 'Already last'}><span><IconButton size="small" disabled={index >= count - 1} onClick={() => onMove(index + 1)} aria-label={`Move ${label} ${vertical ? 'down' : 'later'}`}><ArrowDownward fontSize="small" sx={vertical ? undefined : { transform: 'rotate(-90deg)' }} /></IconButton></span></Tooltip>
</>;

/* ---------- arrange popup ---------- */
export function useOrderSensors() { return useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })); }
export function Handle({ sortable, label }) {
  return <IconButton size="small" {...sortable.attributes} {...sortable.listeners} aria-label={`Drag ${label}`} sx={{ cursor: 'grab', color: '#94a3b8', touchAction: 'none' }}><DragIndicator fontSize="small" /></IconButton>;
}
export const styleOf = s => ({ transform: CSS.Translate.toString(s.transform), transition: s.transition, opacity: s.isDragging ? 0.6 : 1, zIndex: s.isDragging ? 2 : undefined, position: 'relative' });

const SectionRow = memo(function SectionRow({ section, index, count, page, targets, onChange }) {
  const sortable = useSortable({ id: section.id }), name = sectionName(section);
  return <Stack ref={sortable.setNodeRef} style={styleOf(sortable)} data-testid={`arrange-section-${name}`} direction="row" alignItems="center" gap={0.75} flexWrap={{ xs: 'wrap', sm: 'nowrap' }} sx={{ p: 0.75, borderRadius: '12px', bgcolor: '#fff', border: '1px solid #e6eaf2' }}>
    <Handle sortable={sortable} label={`section ${name}`} />
    <ViewAgendaOutlined fontSize="small" sx={{ color: SECTION }} />
    <Typography sx={{ fontWeight: 700, flex: 1, minWidth: 90 }} noWrap>{name}</Typography>
    <Chip size="small" label={plural(section.fields.length, 'field')} />
    {targets.length > 0 && <TextField select size="small" value="" SelectProps={{ displayEmpty: true, renderValue: () => 'Move to page', inputProps: { 'aria-label': `Move section ${name} to page` } }} onChange={e => onChange(ps => sectionToPage(ps, page.id, section.id, e.target.value))} sx={{ width: 150 }}>
      {targets.map(t => <MenuItem key={t.id} value={t.id}>{t.label}</MenuItem>)}</TextField>}
    <MoveButtons label={`section ${name}`} index={index} count={count} onMove={to => onChange(ps => moveSection(ps, page.id, section.id, to))} />
  </Stack>;
});

function PageRow({ page, index, pages, onChange }) {
  const sortable = useSortable({ id: page.id }), sensors = useOrderSensors(), name = page.name.trim() || 'Untitled page';
  const targets = useMemo(() => pages.map((p, i) => ({ id: p.id, label: `${i + 1}. ${p.name || 'Untitled'}` })).filter(t => t.id !== page.id), [pages, page.id]);
  const drop = ({ active, over }) => { if (over && active.id !== over.id) onChange(ps => { const at = ps.find(p => p.id === page.id); return moveSection(ps, page.id, active.id, at.sections.findIndex(s => s.id === over.id)); }); };
  return <Box ref={sortable.setNodeRef} style={styleOf(sortable)} role="group" aria-label={`Page ${name}`} sx={{ borderRadius: '18px', border: '1px solid', borderColor: alpha(PAGE, sortable.isDragging ? 0.6 : 0.2), bgcolor: '#f8fafc', p: 1.5 }}>
    <Stack direction="row" alignItems="center" gap={1} sx={{ mb: 1 }}>
      <Handle sortable={sortable} label={`page ${name}`} />
      <Box sx={{ width: 30, height: 30, borderRadius: '10px', display: 'grid', placeItems: 'center', bgcolor: alpha(PAGE, 0.12), color: PAGE, fontWeight: 800, flexShrink: 0 }}>{index + 1}</Box>
      <Box sx={{ flex: 1, minWidth: 0 }}><Typography sx={{ fontWeight: 800 }} noWrap>{name}</Typography><Typography variant="caption" color="text.secondary">{plural(page.sections.length, 'section')} · {plural(fieldsOf(page), 'field')}</Typography></Box>
      <MoveButtons label={`page ${name}`} index={index} count={pages.length} onMove={to => onChange(ps => movePage(ps, page.id, to))} />
    </Stack>
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={drop}>
      <SortableContext items={page.sections.map(s => s.id)} strategy={verticalListSortingStrategy}>
        <Stack spacing={0.75} sx={{ pl: { xs: 0, sm: 4.5 } }}>{page.sections.map((s, i) => <SectionRow key={s.id} section={s} index={i} count={page.sections.length} page={page} targets={targets} onChange={onChange} />)}</Stack>
      </SortableContext>
    </DndContext>
  </Box>;
}

const Head = ({ icon: Icon, color, title, note, onClose, disabled }) => <Stack direction="row" alignItems="center" gap={1.5} sx={{ px: 3, py: 2, color: '#fff', background: `linear-gradient(120deg, #0f172a, ${color})` }}>
  <Avatar sx={{ bgcolor: 'rgba(255,255,255,.18)' }}><Icon /></Avatar>
  <Box sx={{ flex: 1, minWidth: 0 }}><Typography component="div" sx={{ fontSize: '20px !important', fontWeight: 800 }} noWrap>{title}</Typography><Typography variant="body2" sx={{ opacity: 0.9 }}>{note}</Typography></Box>
  <IconButton onClick={onClose} disabled={disabled} sx={{ color: '#fff' }} aria-label="Close"><Close /></IconButton>
</Stack>;
const paper = { sx: { borderRadius: '22px', overflow: 'hidden' } };

export function ArrangeDialog({ pages, onChange, onClose }) {
  const sensors = useOrderSensors();
  const drop = ({ active, over }) => { if (over && active.id !== over.id) onChange(ps => movePage(ps, active.id, ps.findIndex(p => p.id === over.id))); };
  return <Dialog open onClose={onClose} fullWidth maxWidth="md" PaperProps={paper}>
    <Head icon={SwapVert} color={PAGE} title="Arrange pages and sections" note="Applicants see them in this order. Drag the handle or use the arrows." onClose={onClose} />
    <DialogContent sx={{ p: { xs: 1.5, sm: 3 }, bgcolor: '#fff' }}><FieldTheme><Box sx={inputScope}>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={drop}>
        <SortableContext items={pages.map(p => p.id)} strategy={verticalListSortingStrategy}><Stack spacing={1.5}>{pages.map((p, i) => <PageRow key={p.id} page={p} index={i} pages={pages} onChange={onChange} />)}</Stack></SortableContext>
      </DndContext>
      <Typography variant="caption" color="text.secondary" component="div" sx={{ mt: 1.5 }}>A section moved to a page that already has a section with the same name joins that section.</Typography>
    </Box></FieldTheme></DialogContent>
    <Stack direction="row" alignItems="center" gap={1} sx={{ px: 3, py: 1.75, borderTop: '1px solid #e6eaf2' }}><Typography variant="body2" color="text.secondary" sx={{ flex: 1 }}>Press Save form afterwards to keep the new order.</Typography><Button variant="contained" onClick={onClose} sx={{ borderRadius: '12px' }}>Done</Button></Stack>
  </Dialog>;
}

/* ---------- duplicate a form ---------- */
const same = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();
export function DuplicateDialog({ form, forms, cleanName, onCopy, onClose }) {
  const [draft, setDraft] = useState(() => ({ title: freeName(`${form.title} copy`, forms.map(f => f.title)), newformid: '', level: form.level || '', active: false }));
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const set = patch => { setDraft(d => ({ ...d, ...patch })); setError(''); };
  const title = draft.title.trim();
  const titleError = !title ? 'Enter a title for the new form' : title.length > 200 ? 'Keep the title under 200 characters' : forms.some(f => same(f.title, title)) ? 'Another form already has this title' : '';
  const idError = draft.newformid && forms.some(f => f.formid === draft.newformid) ? 'Another form already uses this ID' : '';
  const copy = async () => { setBusy(true); try { await onCopy({ ...draft, title }); } catch (e) { setError(e?.response?.data?.message || e?.message || 'Unable to duplicate the form'); setBusy(false); } };
  const line = (ok, text) => <Stack key={text} direction="row" gap={1} alignItems="center">{ok ? <CheckCircle fontSize="small" sx={{ color: COPY }} /> : <RemoveCircleOutline fontSize="small" sx={{ color: '#94a3b8' }} />}<Typography variant="body2">{text}</Typography></Stack>;
  return <Dialog open onClose={busy ? undefined : onClose} fullWidth maxWidth="sm" PaperProps={paper}>
    <Head icon={ContentCopy} color={COPY} title={`Duplicate ${form.title}`} note="Makes a separate form. The original does not change." onClose={onClose} disabled={busy} />
    <DialogContent sx={{ p: 3 }}><FieldTheme><Stack spacing={2} sx={inputScope}>
      {error && <Alert severity="error" sx={{ borderRadius: '12px' }}>{error}</Alert>}
      <TextField size="small" label="New form title" required value={draft.title} onChange={e => set({ title: e.target.value })} error={!!titleError} helperText={titleError} autoFocus />
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
        <TextField size="small" label="Form ID (optional)" value={draft.newformid} placeholder={cleanName(title) || 'from the title'} onChange={e => set({ newformid: cleanName(e.target.value) })} error={!!idError} helperText={idError || 'Cannot be changed later'} />
        <TextField size="small" label="Level (e.g. UG, PG)" value={draft.level} onChange={e => set({ level: e.target.value })} />
      </Box>
      <FormControlLabel control={<Switch checked={draft.active} onChange={e => set({ active: e.target.checked })} />} label={<Box><Typography fontWeight={700}>Active now</Typography><Typography variant="caption" color="text.secondary">Leave off until you have checked the copy</Typography></Box>} />
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.5 }}>
        <Stack spacing={0.75} sx={{ p: 1.75, borderRadius: '14px', bgcolor: alpha(COPY, 0.06) }}><Typography sx={{ fontWeight: 800 }}>Copied</Typography>{['Pages, sections and fields', 'Documents', 'Validation criteria', 'AI choice'].map(t => line(true, t))}</Stack>
        <Stack spacing={0.75} sx={{ p: 1.75, borderRadius: '14px', bgcolor: '#f8fafc' }}><Typography sx={{ fontWeight: 800 }}>Not copied</Typography>{['Assigned programs', 'Submitted applications'].map(t => line(false, t))}</Stack>
      </Box>
    </Stack></FieldTheme></DialogContent>
    <Stack direction="row" justifyContent="flex-end" gap={1} sx={{ px: 3, py: 1.75, borderTop: '1px solid #e6eaf2' }}><Button onClick={onClose} disabled={busy}>Cancel</Button>
      <Button variant="contained" onClick={copy} disabled={busy || !!titleError || !!idError} startIcon={busy ? <CircularProgress size={16} color="inherit" /> : <ContentCopy />} sx={{ borderRadius: '12px', bgcolor: COPY, '&:hover': { bgcolor: '#0f766e' } }}>Create copy</Button></Stack>
  </Dialog>;
}
