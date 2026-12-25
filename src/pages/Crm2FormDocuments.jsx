import React, { memo, useCallback } from 'react';
import { Alert, Box, Button, Chip, FormControlLabel, IconButton, Stack, Switch, TextField, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { Add, ArrowDownward, ArrowUpward, Delete, DescriptionOutlined, PlaylistAddCheck } from '@mui/icons-material';
import { MAX_FILE_MB, STANDARD_DOCUMENTS, fileTypes, isPhoto, megabytes } from './admissionSmartRules';

// Documents tab of the CRM 2 form editor. Same records as the Form documents page (/admission-form-documents).
const COLOR = '#0d9488', GROUPS = [['PDF', ['pdf']], ['JPG', ['jpg', 'jpeg']], ['PNG', ['png']], ['Word', ['doc', 'docx']], ['Excel', ['xls', 'xlsx']]];
const IMAGES = ['jpg', 'jpeg', 'png'], known = new Set(GROUPS.flatMap(g => g[1]));
let seq = 0;
export const newDocument = (documentname = '') => ({ uid: `d${Date.now().toString(36)}${(seq++).toString(36)}`, _id: '', documentname, description: '', required: false, types: isPhoto(documentname) ? IMAGES : ['pdf', ...IMAGES], size: '', active: true });
// Every form asks for a photo: that row is always first in a new list, and cannot be renamed, hidden or removed.
const photoFirst = docs => { const i = docs.findIndex(d => isPhoto(d.documentname)); return i < 0 ? [{ ...newDocument('Photo'), description: 'Recent passport size photo', locked: true }, ...docs] : docs.map((d, n) => (n === i ? { ...d, active: true, locked: true } : d)); };
export const toDocuments = rows => photoFirst((rows || []).map(d => ({ uid: d._id, _id: d._id, documentname: d.documentname || '', savedName: d.documentname || '', description: d.description || '', required: d.required === 'Yes', types: fileTypes(d.allowedfiletypes), size: d.maxfilesize ? String(Number(megabytes(d.maxfilesize).toFixed(2))) : '', active: d.status !== 'Inactive' })));
export const fromDocuments = docs => docs.map(d => ({ _id: d._id, documentname: d.documentname.trim(), description: d.description.trim(), required: d.required ? 'Yes' : 'No', allowedfiletypes: d.types.filter(t => !isPhoto(d.documentname) || IMAGES.includes(t)).join(','), maxfilesize: d.size, status: d.active ? 'Active' : 'Inactive' }));
// Problems shown on the document and that block saving: uid -> { name, types, size }.
export function documentProblems(docs) {
  const names = new Map(), out = new Map();
  for (const d of docs) { const n = d.documentname.trim().toLowerCase(); names.set(n, (names.get(n) || 0) + 1); }
  for (const d of docs) {
    const e = {}, n = d.documentname.trim(), size = Number(d.size);
    if (!n) e.name = 'Enter the document name'; else if (n.length > 100) e.name = 'Keep the name under 100 characters'; else if (names.get(n.toLowerCase()) > 1) e.name = 'This document is listed twice';
    if (!d.types.some(t => !isPhoto(n) || IMAGES.includes(t))) e.types = isPhoto(n) ? 'A photo must allow JPG or PNG' : 'Choose at least one file type';
    if (d.size !== '' && !(size > 0 && size <= MAX_FILE_MB)) e.size = `Between 0 and ${MAX_FILE_MB}`;
    if (Object.keys(e).length) out.set(d.uid, e);
  }
  return out;
}

const DocumentRow = memo(function DocumentRow({ doc, index, last, error, onPatch, onMove, onRemove }) {
  const set = patch => onPatch(doc.uid, patch), name = doc.documentname || `Document ${index + 1}`, photo = isPhoto(doc.documentname);
  const groups = [...GROUPS.filter(([, t]) => !photo || IMAGES.includes(t[0])), ...(photo ? [] : doc.types.filter(t => !known.has(t)).map(t => [t.toUpperCase(), [t]]))];
  return <Box data-testid={`document-${name}`} sx={{ p: 2, borderRadius: '18px', bgcolor: '#fff', border: '1px solid', borderColor: error ? '#fca5a5' : '#e6eaf2', opacity: doc.active ? 1 : 0.65, boxShadow: '0 6px 18px rgba(15,23,42,.04)' }}>
    <Stack direction="row" gap={1.5} alignItems="flex-start">
      <Box sx={{ width: 34, height: 34, borderRadius: '10px', display: 'grid', placeItems: 'center', bgcolor: alpha(COLOR, 0.1), color: COLOR, fontWeight: 800, flexShrink: 0 }}>{index + 1}</Box>
      <Box sx={{ flex: 1, minWidth: 0, display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1.2fr 1.6fr 130px' }, gap: 1.5 }}>
        <TextField size="small" label="Document name *" disabled={doc.locked} value={doc.documentname} onChange={e => set({ documentname: e.target.value })} error={!!error?.name} helperText={error?.name || (doc.locked ? 'Always asked for. Linked to the applicant.' : doc.savedName && doc.savedName !== doc.documentname.trim() ? `Files already uploaded stay under “${doc.savedName}”` : '')} inputProps={{ 'aria-label': `Document ${index + 1} name` }} />
        <TextField size="small" label="Instructions for the applicant" value={doc.description} onChange={e => set({ description: e.target.value })} inputProps={{ 'aria-label': `${name} instructions`, maxLength: 500 }} />
        <TextField size="small" label="Max size (MB)" InputLabelProps={{ shrink: true }} value={doc.size} placeholder={String(MAX_FILE_MB)} onChange={e => set({ size: e.target.value.trim() })} error={!!error?.size} helperText={error?.size} inputProps={{ inputMode: 'decimal', 'aria-label': `${name} max size` }} />
      </Box>
      <Stack direction="row">
        <Tooltip title="Move up"><span><IconButton size="small" disabled={!index} aria-label={`Move ${name} up`} onClick={() => onMove(doc.uid, -1)}><ArrowUpward fontSize="small" /></IconButton></span></Tooltip>
        <Tooltip title="Move down"><span><IconButton size="small" disabled={last} aria-label={`Move ${name} down`} onClick={() => onMove(doc.uid, 1)}><ArrowDownward fontSize="small" /></IconButton></span></Tooltip>
        {!doc.locked && <Tooltip title="Remove"><IconButton size="small" aria-label={`Remove ${name}`} onClick={() => onRemove(doc.uid)}><Delete fontSize="small" /></IconButton></Tooltip>}
      </Stack>
    </Stack>
    <Stack direction="row" gap={0.75} alignItems="center" flexWrap="wrap" sx={{ mt: 1, pl: { md: 6 } }}>
      <Typography variant="caption" color="text.secondary" sx={{ mr: 0.5 }}>File types</Typography>
      {groups.map(([label, types]) => { const on = types.some(t => doc.types.includes(t)); return <Chip key={label} size="small" label={label} aria-label={`${name} ${label}`} aria-pressed={on} onClick={() => set({ types: on ? doc.types.filter(t => !types.includes(t)) : [...doc.types, ...types] })} sx={{ fontWeight: 700, bgcolor: on ? COLOR : '#f1f5f9', color: on ? '#fff' : '#475569', '&:hover': { bgcolor: on ? '#0f766e' : '#e2e8f0' } }} />; })}
      {error?.types && <Typography variant="caption" color="error">{error.types}</Typography>}
      <Box sx={{ flex: 1 }} />
      <FormControlLabel control={<Switch size="small" checked={doc.required} onChange={e => set({ required: e.target.checked })} inputProps={{ 'aria-label': `${name} required` }} />} label="Required" />
      {!doc.locked && <FormControlLabel control={<Switch size="small" checked={doc.active} onChange={e => set({ active: e.target.checked })} inputProps={{ 'aria-label': `${name} shown` }} />} label="Show on the form" />}
    </Stack>
  </Box>;
});

export function DocumentsEditor({ docs, issues, onChange, onRemoved }) {
  const patch = useCallback((id, p) => onChange(list => list.map(d => (d.uid === id ? { ...d, ...p } : d))), [onChange]);
  const move = useCallback((id, by) => onChange(list => { const i = list.findIndex(d => d.uid === id), out = [...list]; [out[i], out[i + by]] = [out[i + by], out[i]]; return out; }), [onChange]);
  const remove = useCallback(id => { onRemoved(id); onChange(list => list.filter(d => d.uid !== id)); }, [onChange, onRemoved]);
  const left = STANDARD_DOCUMENTS.filter(n => !isPhoto(n) && !docs.some(d => d.documentname.trim().toLowerCase() === n.toLowerCase())), shown = docs.filter(d => d.active).length;
  return <Box sx={{ p: { xs: 2, md: 2.5 }, maxWidth: 1100, mx: 'auto' }}>
    <Alert severity="info" icon={<DescriptionOutlined />} sx={{ borderRadius: '14px', mb: 2 }}>{shown > 1 ? 'Applicants upload only these documents on the Documents step of the Smart admission form, in this order. Required documents must be uploaded before they can submit.' : 'Only the photo is asked for on this form. Add the other documents applicants must upload.'}</Alert>
    <Stack spacing={1.5}>{docs.map((d, i) => <DocumentRow key={d.uid} doc={d} index={i} last={i === docs.length - 1} error={issues.get(d.uid)} onPatch={patch} onMove={move} onRemove={remove} />)}</Stack>
    <Stack direction="row" gap={1} sx={{ mt: 2 }} flexWrap="wrap">
      <Button variant="contained" startIcon={<Add />} onClick={() => onChange(list => [...list, newDocument()])} sx={{ borderRadius: '12px', bgcolor: COLOR, '&:hover': { bgcolor: '#0f766e' } }}>Add document</Button>
      {docs.every(d => d.locked) && <Button variant="outlined" startIcon={<PlaylistAddCheck />} onClick={() => onChange(list => [...list, ...STANDARD_DOCUMENTS.filter(n => !isPhoto(n)).map(n => newDocument(n))])} sx={{ borderRadius: '12px', color: COLOR, borderColor: alpha(COLOR, 0.5) }}>Start with the standard list</Button>}
    </Stack>
    {left.length > 0 && <Stack direction="row" gap={0.75} flexWrap="wrap" alignItems="center" sx={{ mt: 2 }}><Typography variant="caption" color="text.secondary">Quick add</Typography>{left.map(n => <Chip key={n} size="small" variant="outlined" icon={<Add />} label={n} onClick={() => onChange(list => [...list, newDocument(n)])} />)}</Stack>}
  </Box>;
}
