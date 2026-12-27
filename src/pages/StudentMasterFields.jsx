// Student fields that come only from their masters: institution, program, years, regulation, semester, section and category.
// Typing in a box searches its list; a value that is not in the master cannot be entered.
import React, { useState } from 'react';
import { Alert, Autocomplete, Box, Button, Stack, TextField, Typography } from '@mui/material';
import { Add } from '@mui/icons-material';
import ep1 from '../api/ep1';
import global1 from './global1';
import { AddSections } from './SectionMasterPage';
import { AddCategories } from './CategoryMasterPage';

const key = v => String(v ?? '').trim().toLowerCase(), same = (a, b) => key(a) === key(b), natural = (a, b) => String(a).localeCompare(String(b), undefined, { numeric: true });
export const MASTER_FIELDS = ['institution', 'program', 'programcode', 'admissionyear', 'academicyear', 'regulation', 'semester', 'section', 'category'];
const EMPTY = { institution: 'Add institutions in Institution master first', admissionyear: 'Add programs with an academic year in Program master first', academicyear: 'Add programs with an academic year in Program master first', regulation: 'Add regulations in Regulation master first', semester: 'Add semesters in Semester master first', category: 'Add categories in Category master first' };
const LIST = { institution: 'institutions', admissionyear: 'academicyears', academicyear: 'academicyears', regulation: 'regulations', semester: 'semesters', category: 'categories' };
export const sectionsOf = (masters, programcode, semester) => (programcode && semester ? (masters?.sections || []).filter(s => same(s.programcode, programcode) && same(s.semester, semester)).map(s => s.section) : []);
// What changes with one choice: the code follows the program, and the section must belong to the program and semester.
export function choose(masters, now, field, value) {
  const next = field === 'program' ? { program: value?.program || '', programcode: value?.programcode || '' } : { [field]: value || '' };
  if (field === 'program' || field === 'semester') { const v = { ...now, ...next }, list = sectionsOf(masters, v.programcode, v.semester); next.section = list.find(s => same(s, now.section)) || (list.length === 1 ? list[0] : ''); }
  return next;
}
export function MasterSelect({ label, value, options, onChange, required, disabled, helper, size, sx }) {
  const list = value && !options.some(o => o === value) ? [value, ...options] : options;
  return <Autocomplete fullWidth size={size} sx={sx} options={list} value={value || null} disabled={disabled} disableClearable={!!required && !!value} onChange={(_, v) => onChange(v || '')} noOptionsText="Not in the list" renderInput={p => <TextField {...p} required={required} label={label} helperText={helper} />} />;
}
function ProgramSelect({ now, masters, onChange, required, size }) {
  const own = masters.programs.find(p => same(p.programcode, now.programcode) && same(p.program, now.program)), value = own || (now.program || now.programcode ? { program: now.program, programcode: now.programcode, label: now.program || now.programcode } : null), options = value && !own ? [value, ...masters.programs] : masters.programs;
  return <Autocomplete fullWidth size={size} options={options} value={value} disableClearable={!!required && !!value} onChange={(_, p) => onChange(p)} getOptionLabel={p => p.label || p.program || ''} isOptionEqualToValue={(a, b) => same(a.programcode, b.programcode) && same(a.program, b.program)} filterOptions={(list, s) => { const q = key(s.inputValue); return list.filter(p => !q || key(`${p.label} ${p.programcode}`).includes(q)).slice(0, 200); }} noOptionsText="No program found in Program master" renderOption={(props, p) => <li {...props} key={`${p.programcode}|${p.program}`}><Box><Typography sx={{ fontWeight: 600, fontSize: 14 }}>{p.program}</Typography><Typography variant="caption" color="text.secondary">{p.programcode}</Typography></Box></li>} renderInput={p => <TextField {...p} required={required} label="Program" />} />;
}
// One field. now: the student's present values; onPatch receives every value that changes with this choice.
export function MasterField({ field, label, now, masters, onPatch, required, size }) {
  const put = v => onPatch(choose(masters, now, field, v));
  if (field === 'program') return <ProgramSelect now={now} masters={masters} onChange={put} required={required} size={size} />;
  if (field === 'programcode') return <TextField fullWidth size={size} label={label} value={now.programcode || ''} placeholder="Automatic" InputLabelProps={{ shrink: true }} InputProps={{ readOnly: true }} sx={{ '& .MuiInputBase-root': { bgcolor: '#f1f5f9' } }} />;
  if (field === 'section') { const list = sectionsOf(masters, now.programcode, now.semester), ready = now.programcode && now.semester; return <MasterSelect label={label} value={now.section} options={list} onChange={put} required={required} size={size} disabled={!ready && !now.section} helper={!ready ? 'Choose the program and semester first' : !list.length ? 'No active section for this program and semester' : ''} />; }
  const options = masters[LIST[field]] || [];
  return <MasterSelect label={label} value={now[field]} options={options} onChange={put} required={required} size={size} helper={options.length ? '' : EMPTY[field]} />;
}
// Section with an Add button, for a program and semester whose section is not in Section master yet.
export function SectionField({ now, masters, onPatch, onMasters }) {
  const [data, setData] = useState(null), [error, setError] = useState(''), [busy, setBusy] = useState(false), ready = !!(now.programcode && now.semester);
  const open = async () => { setBusy(true); setError(''); try { setData((await ep1.get('/api/v2/section-master', { headers: { Authorization: `Bearer ${global1.token}` } })).data); } catch (e) { setError(e?.response?.data?.message || 'The sections could not be opened. Try again.'); } setBusy(false); };
  const saved = r => { const { programcode, semester } = now, sections = [...masters.sections, ...r.sections.map(section => ({ programcode, semester, section }))].sort((a, b) => natural(a.section, b.section)); setData(null); onMasters({ ...masters, sections }); onPatch({ section: r.sections[0] }); };
  return <Box><Stack direction="row" gap={1} alignItems="flex-start"><MasterField field="section" label="Section" now={now} masters={masters} onPatch={onPatch} required /><Button variant="outlined" startIcon={<Add />} aria-label="Add section" disabled={!ready || busy} onClick={open} sx={{ borderRadius: '10px', height: 40, flexShrink: 0 }}>Add</Button></Stack>{error && <Alert severity="error" sx={{ mt: 1 }}>{error}</Alert>}
    {data && <AddSections data={data} locked start={{ program: { program: now.program, programcode: now.programcode, label: now.program }, semesters: [now.semester] }} onClose={() => setData(null)} onSaved={saved} />}</Box>;
}
// Category with an Add button, for a category that is not in Category master yet.
export function CategoryField({ now, masters, onPatch, onMasters }) {
  const [rows, setRows] = useState(null), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const open = async () => { setBusy(true); setError(''); try { setRows((await ep1.get('/api/v2/category-master', { headers: { Authorization: `Bearer ${global1.token}` } })).data.rows); } catch (e) { setError(e?.response?.data?.message || 'The categories could not be opened. Try again.'); } setBusy(false); };
  const saved = r => { setRows(null); if (r.active !== 'Yes') return; onMasters({ ...masters, categories: [...masters.categories, ...r.categories].sort(natural) }); onPatch({ category: r.categories[0] }); };
  return <Box><Stack direction="row" gap={1} alignItems="flex-start"><MasterField field="category" label="Category" now={now} masters={masters} onPatch={onPatch} /><Button variant="outlined" startIcon={<Add />} aria-label="Add category" disabled={busy} onClick={open} sx={{ borderRadius: '10px', height: 40, flexShrink: 0 }}>Add</Button></Stack>{error && <Alert severity="error" sx={{ mt: 1 }}>{error}</Alert>}{rows && <AddCategories rows={rows} onClose={() => setRows(null)} onSaved={saved} />}</Box>;
}
