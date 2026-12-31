// CRM 2 form setup, opened from the Form setup card on CRM 2 Admin Dashboard 2 (?view=forms).
// First cards: Application forms, Lead forms and Email templates (Crm2LeadFormCenter.jsx, ?section=leadforms or
// emailtemplates), and Campus visit form (Crm2CampusVisit.jsx, ?section=campus).
// Application forms, level 1: one card per admission form (fields, pages, validation criteria, programs assigned).
// Level 2: two boxes. "Form & validation" opens the drag-and-drop builder (pages, sections, fields, validation
// criteria, preview); "Assigned programs" assigns the form to academic years and programs (CRM 2 Program form mapping).
// Data: /api/v2/crm2-form-setup (same records as Dynamic admission form and Program form mapping; colid from login).
import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Alert, Autocomplete, Avatar, Box, Breadcrumbs, Button, Card, CardActionArea, Checkbox, Chip, CircularProgress, Dialog, DialogContent, Divider, FormControlLabel,
  IconButton, InputAdornment, LinearProgress, Link, MenuItem, Snackbar, Stack, Switch, Tab, Tabs, TextField, Tooltip, Typography
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import {
  Add, ArrowDropDownCircleOutlined, ArrowForward, CalendarMonthOutlined, CheckCircle, Close, ContentCopy, Delete, DescriptionOutlined, DragIndicator, DynamicFormOutlined, EditNote, ErrorOutline,
  EventOutlined, ForwardToInboxOutlined, GppGoodOutlined, HomeOutlined, LibraryAddCheckOutlined, Lock, NotesOutlined, NumbersOutlined, Preview, Rule, Save, School, Search, ShortTextOutlined, SwapVert,
  ViewAgendaOutlined, WorkspacesOutlined
} from '@mui/icons-material';
import { DndContext, DragOverlay, KeyboardSensor, PointerSensor, closestCorners, useDraggable, useDroppable, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import QRCode from 'qrcode';
import ep1 from '../api/ep1';
import global1 from './global1';
import { FieldTheme, inputScope } from './crm2FieldTheme';
import { CampusVisitCard, CampusVisitDashboard } from './Crm2CampusVisit';
import { LeadFormCards, LeadFormCenter } from './Crm2LeadFormCenter';
import { ReadyForms, ReadyFormsCard } from './Crm2ReadyForms';
import { FormAiChoice, aiProblem, aiToSave } from './Crm2FormAi';
import FormEmails from './Crm2FormEmails';
import ApplicationNumberCard from './Crm2ApplicationNumber';
import PdfColoursCard from './Crm2PdfColours';
import { EmailAnalyticsCard } from './Crm2EmailAnalytics';
import { FormYearsBox, formYears } from './admissionFormYears';
import { FormProgramsBox } from './admissionFormPrograms';
import { ArrangeDialog, DuplicateDialog, MoveButtons, freeName, joinSections, movePage, moveSection, sectionProblem } from './Crm2FormTools';
import { DocumentsEditor, documentProblems, fromDocuments, toDocuments } from './Crm2FormDocuments';

import { placeBoards } from './admissionSmartRules';
const root = '/api/v2/crm2-form-setup';
const auth = () => ({ headers: { Authorization: `Bearer ${global1.token}` } });
const api = { get: (url, params, signal) => ep1.get(root + url, { ...auth(), params, signal }), post: (url, body) => ep1.post(root + url, body, auth()) };
const msg = (e, fallback = 'Something went wrong') => e?.response?.data?.message || e?.message || fallback;
const fmt = n => Number(n || 0).toLocaleString('en-IN');
const plural = (n, w, many = `${w}s`) => `${fmt(n)} ${n === 1 ? w : many}`;
const ACCENT = '#0ea5e9', ASSIGN = '#0d9488', RULES = '#7c3aed';
const cardSx = color => ({ borderRadius: '20px', border: '1px solid', borderColor: alpha(color, 0.2), boxShadow: `0 12px 32px ${alpha(color, 0.08)}`, overflow: 'hidden', transition: 'transform .15s, box-shadow .15s', '&:hover': { transform: 'translateY(-2px)', boxShadow: `0 16px 36px ${alpha(color, 0.16)}` } });
let uidSeq = 0;
const uid = p => `${p}${Date.now().toString(36)}${(uidSeq++).toString(36)}`;
// Same rule as the server (and Dynamic admission form) for field names.
export const cleanName = v => String(v || '').trim().replace(/[^a-zA-Z0-9_]/g, '_').replace(/_+/g, '_').toLowerCase();

export const TYPES = {
  text: { label: 'Short text', icon: ShortTextOutlined, hint: 'Names, IDs, one line' },
  number: { label: 'Number', icon: NumbersOutlined, hint: 'Marks, income, age' },
  date: { label: 'Date', icon: EventOutlined, hint: 'Date picker' },
  dropdown: { label: 'Dropdown', icon: ArrowDropDownCircleOutlined, hint: 'Pick one option' },
  textarea: { label: 'Long text', icon: NotesOutlined, hint: 'Paragraph answer' },
  addresspanel: { label: 'Address block', icon: HomeOutlined, hint: 'Country, state, city, address', panel: true },
  addresspanel2: { label: 'Address block 2', icon: HomeOutlined, hint: 'Permanent and correspondence address', panel: true, canRequire: true },
  addresspanel3: { label: 'Address block 3', icon: HomeOutlined, hint: 'Permanent and correspondence address with city', panel: true, canRequire: true },
  educationpanel10th: { label: 'Class 10 block', icon: School, hint: 'Board, year, marks', panel: true },
  educationpanel12th: { label: 'Class 12 block', icon: School, hint: 'Board, year, marks, subjects', panel: true },
  diplomapanel: { label: 'Diploma block', icon: School, hint: 'Program, university, college, year, medium, result', panel: true, canRequire: true },
  educationpanelug: { label: 'UG degree block', icon: School, hint: 'University, year, marks', panel: true },
  educationpanelpg: { label: 'PG degree block', icon: School, hint: 'University, year, marks', panel: true }
};
// Address block 2 and 3 save into the same columns, so a form shows only one of them.
const OTHER_BLOCK = { addresspanel2: 'addresspanel3', addresspanel3: 'addresspanel2' };
const typeOf = t => TYPES[t] || TYPES.text;

/* ---------- builder state: pages > sections > fields ---------- */
export function toPages(fields) {
  const pages = [];
  for (const f of fields) {
    const pageName = f.page || 'Page 1', sectionName = f.section || 'Additional Details';
    let page = pages.find(p => p.name === pageName);
    if (!page) { page = { id: uid('p'), name: pageName, sections: [] }; pages.push(page); }
    let section = page.sections.find(s => s.name === sectionName);
    if (!section) { section = { id: uid('s'), name: sectionName, fields: [] }; page.sections.push(section); }
    section.fields.push({ uid: f._id ? String(f._id) : uid('f'), saved: !!f._id, fieldname: f.fieldname || '', label: f.label || '', type: f.type || 'text', options: f.options || [], isrequired: f.isrequired === 'Yes', isactive: f.isactive !== 'No', nameTouched: true });
  }
  if (!pages.length) pages.push({ id: uid('p'), name: 'Page 1', sections: [{ id: uid('s'), name: 'Basic details', fields: [] }] });
  return pages;
}
export function toFields(pages) {
  return pages.flatMap(p => p.sections.flatMap(s => s.fields.map(f => ({ fieldname: f.fieldname, label: f.label, type: f.type, options: f.options, isrequired: f.isrequired ? 'Yes' : 'No', isactive: f.isactive ? 'Yes' : 'No', page: p.name, section: s.name }))));
}
// Problems shown on the field and that block saving.
export function problems(pages) {
  const all = pages.flatMap(p => p.sections.flatMap(s => s.fields)), names = new Map(), out = new Map(), panels = new Map();
  for (const f of all) { const n = TYPES[f.type]?.panel ? f.fieldname || f.type : cleanName(f.fieldname || f.label); names.set(n, (names.get(n) || 0) + 1); if (TYPES[f.type]?.panel) panels.set(f.type, (panels.get(f.type) || 0) + 1); }
  for (const f of all) {
    const list = [], n = TYPES[f.type]?.panel ? f.fieldname || f.type : cleanName(f.fieldname || f.label);
    if (!f.label.trim()) list.push('Enter a label');
    if (f.type === 'dropdown' && !f.options.length) list.push('Add at least one option');
    if (n && names.get(n) > 1) list.push(`Field name "${n}" is used twice`);
    if (TYPES[f.type]?.panel && panels.get(f.type) > 1) list.push('This block can be added only once');
    if (OTHER_BLOCK[f.type] && f.isactive && all.some(x => x.type === OTHER_BLOCK[f.type] && x.isactive)) list.push(`Use Address block 2 or Address block 3, not both. Remove one of them`);
    if (list.length) out.set(f.uid, list);
  }
  return out;
}
const blankField = type => ({ uid: uid('f'), saved: false, fieldname: '', label: TYPES[type]?.panel ? TYPES[type].label.replace(' block', '') : '', type, options: type === 'dropdown' ? ['Option 1'] : [], isrequired: false, isactive: true, nameTouched: false });

/* ---------- dashboard card ---------- */
export const FormSetupCard = memo(function FormSetupCard({ onOpen }) {
  const [summary, setSummary] = useState(null), [denied, setDenied] = useState(false);
  useEffect(() => {
    const c = new AbortController();
    api.get('/forms', undefined, c.signal).then(r => setSummary(r.data.summary)).catch(e => { if (!c.signal.aborted && e?.response?.status === 403) setDenied(true); });
    return () => c.abort();
  }, []);
  if (denied) return null;
  return <Card elevation={0} sx={cardSx(ACCENT)}>
    <CardActionArea onClick={onOpen} sx={{ p: 2.5 }} aria-label="Form setup">
      <Stack direction={{ xs: 'column', sm: 'row' }} gap={2} alignItems={{ sm: 'center' }}>
        <Avatar variant="rounded" sx={{ width: 52, height: 52, borderRadius: '16px', bgcolor: alpha(ACCENT, 0.12), color: ACCENT }}><DynamicFormOutlined /></Avatar>
        <Box sx={{ flex: 1 }}>
          <Typography sx={{ fontWeight: 800, fontSize: 17 }}>Form setup</Typography>
          <Typography variant="body2" color="text.secondary">Application forms (fields, documents, validation criteria, programs) lead forms, email templates, and the campus visit form with its queue.</Typography>
        </Box>
        <Stack direction="row" gap={1.25}>
          {[[summary?.forms, 'forms', ACCENT], [summary?.withcriteria, 'with criteria', RULES], [summary?.programs, 'program-years', ASSIGN], [summary?.unassigned, 'unassigned', '#d97706']].map(([n, label, color]) => (
            <Box key={label} sx={{ px: 1.75, py: 1, borderRadius: '14px', bgcolor: alpha(color, 0.08), minWidth: 84, textAlign: 'center' }}>
              <Typography component="div" sx={{ fontSize: '22px !important', fontWeight: 800, color }}>{summary ? fmt(n) : '–'}</Typography>
              <Typography variant="caption" color="text.secondary">{label}</Typography>
            </Box>))}
        </Stack>
        <ArrowForward sx={{ color: ACCENT, display: { xs: 'none', sm: 'block' } }} />
      </Stack>
    </CardActionArea>
  </Card>;
});

const loadYears = signal => api.get('/programs', undefined, signal).then(r => r.data.years || []);
/* ---------- level 1 and 2 ---------- */
const FormSearch = memo(function FormSearch({ onChange }) {
  const [value, setValue] = useState('');
  useEffect(() => { const t = setTimeout(() => onChange(value.trim().toLowerCase()), 200); return () => clearTimeout(t); }, [value, onChange]);
  return <TextField size="small" placeholder="Search forms" value={value} onChange={e => setValue(e.target.value)} sx={{ width: { xs: '100%', sm: 300 } }} inputProps={{ 'aria-label': 'Search forms' }}
    InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment> }} />;
});
const Stat = ({ n, label, color }) => <Box sx={{ px: 1.25, py: 0.75, borderRadius: '12px', bgcolor: alpha(color, 0.07), textAlign: 'center', minWidth: 64 }}>
  <Typography component="div" sx={{ fontSize: '19px !important', fontWeight: 800, color, lineHeight: 1.2 }}>{fmt(n)}</Typography><Typography variant="caption" color="text.secondary">{label}</Typography></Box>;

function FormCard({ form, onOpen, onDuplicate }) {
  const inactive = form.isactive !== 'Yes';
  return <Card elevation={0} sx={{ ...cardSx(ACCENT), opacity: inactive ? 0.7 : 1, display: 'flex', flexDirection: 'column' }}>
    <CardActionArea onClick={() => onOpen(form.formid)} sx={{ p: 2.25, flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'stretch', justifyContent: 'flex-start' }} aria-label={`Open form ${form.title}`}>
      <Stack spacing={1.5}>
        <Stack direction="row" gap={1.25} alignItems="flex-start">
          <Avatar variant="rounded" sx={{ borderRadius: '14px', bgcolor: alpha(ACCENT, 0.12), color: ACCENT }}><DynamicFormOutlined /></Avatar>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={{ fontWeight: 800, fontSize: 16 }} noWrap>{form.title}</Typography>
            <Typography variant="caption" color="text.secondary" component="div" noWrap>{form.formid}{form.level ? ` · ${form.level}` : ''}</Typography>
          </Box>
          <Chip size="small" label={inactive ? 'Inactive' : 'Active'} sx={{ fontWeight: 700, bgcolor: alpha(inactive ? '#64748b' : '#059669', 0.1), color: inactive ? '#64748b' : '#059669' }} />
        </Stack>
        <Stack direction="row" gap={1}><Stat n={form.fields} label="fields" color={ACCENT} /><Stat n={form.pages} label="pages" color="#4f46e5" /><Stat n={form.required} label="required" color="#db2777" /></Stack>
        <Stack direction="row" gap={1} alignItems="center" sx={{ p: 1.25, borderRadius: '12px', bgcolor: alpha(RULES, 0.05) }}>
          <Rule sx={{ color: RULES }} fontSize="small" />
          <Typography variant="body2" sx={{ fontWeight: 600, flex: 1 }}>{form.mandatory || form.additional ? `${plural(form.mandatory, 'mandatory rule')} · ${plural(form.additional, 'additional rule')}` : 'No validation criteria yet'}</Typography>
          {form.ai && <Tooltip title={form.ai.lasterror ? `Last check failed: ${form.ai.lasterror}` : `Checked by ${form.ai.provider}, ${form.ai.model}`}><Chip size="small" label={form.ai.lasterror ? `${form.ai.provider}: check failed` : form.ai.provider} sx={{ fontWeight: 700, bgcolor: alpha(form.ai.lasterror ? '#dc2626' : RULES, 0.12), color: form.ai.lasterror ? '#b91c1c' : RULES }} /></Tooltip>}
        </Stack>
        <Stack direction="row" gap={1} alignItems="center" sx={{ p: 1.25, borderRadius: '12px', bgcolor: alpha(ASSIGN, 0.05) }}>
          <WorkspacesOutlined sx={{ color: ASSIGN }} fontSize="small" />
          <Typography variant="body2" sx={{ fontWeight: 600, flex: 1 }}>{form.programs ? `${plural(form.programs, 'program')} · ${form.years.slice(0, 3).join(', ')}${form.years.length > 3 ? '…' : ''}` : 'Not assigned to any program'}</Typography>
        </Stack>
      </Stack>
    </CardActionArea>
    <Stack direction="row" justifyContent="flex-end" sx={{ px: 1.5, py: 0.75, borderTop: '1px solid #eef2f7' }}><Button size="small" startIcon={<ContentCopy />} onClick={() => onDuplicate(form)} aria-label={`Duplicate ${form.title}`} sx={{ borderRadius: '10px' }}>Duplicate</Button></Stack>
  </Card>;
}

// Link + QR of the applicant-facing Smart admission form for this form.
export function SmartLink({ form, onCopied }) {
  const link = `${window.location.origin}/admission-apply-smart?colid=${global1.colid}&formid=${encodeURIComponent(form.formid)}${form.level ? `&level=${encodeURIComponent(form.level)}` : ''}`;
  const [qr, setQr] = useState('');
  useEffect(() => { let live = true; QRCode.toDataURL(link, { width: 220, margin: 1, color: { dark: '#1e1b4b' } }).then(d => live && setQr(d)).catch(() => {}); return () => { live = false; }; }, [link]);
  const copy = async () => { try { await navigator.clipboard.writeText(link); onCopied(); } catch { window.prompt('Copy this link', link); } };
  return <Card elevation={0} sx={{ ...cardSx('#4f46e5'), p: 2.5, display: 'flex', gap: 2.5, alignItems: 'center', flexDirection: { xs: 'column', sm: 'row' } }}>
    {qr && <Box component="a" href={qr} download={`${form.formid}-smart-form-qr.png`} title="Download QR code"><Box component="img" src={qr} alt={`QR code for ${form.title}`} sx={{ width: 120, height: 120, borderRadius: '14px', border: '1px solid #e6eaf2', p: 0.75 }} /></Box>}
    <Box sx={{ flex: 1, minWidth: 0 }}>
      <Typography sx={{ fontWeight: 800, fontSize: 17 }}>Applicant link · Smart admission form</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.25 }}>Tab-by-tab form that checks each step against this form's validation criteria, lets applicants log in to continue, and takes fee payments after submission. Click the QR code to download it.</Typography>
      <Stack direction="row" gap={1} flexWrap="wrap" alignItems="center">
        <Box component="code" sx={{ flex: 1, minWidth: 220, px: 1.5, py: 1, borderRadius: '10px', bgcolor: '#f1f5f9', fontSize: 13, wordBreak: 'break-all' }}>{link}</Box>
        <Button variant="contained" onClick={copy} sx={{ borderRadius: '10px' }}>Copy link</Button>
        <Button variant="outlined" href={link} target="_blank" rel="noreferrer" sx={{ borderRadius: '10px' }}>Open</Button>
      </Stack>
    </Box>
  </Card>;
}

export function BigBox({ icon: Icon, color, title, note, lines, names, action, onClick }) {
  return <Card elevation={0} sx={cardSx(color)}>
    <CardActionArea onClick={onClick} sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch', justifyContent: 'flex-start' }} aria-label={title}>
      <Stack spacing={2}>
        <Stack direction="row" alignItems="center" gap={1.5}><Avatar variant="rounded" sx={{ width: 52, height: 52, borderRadius: '16px', bgcolor: alpha(color, 0.12), color }}><Icon /></Avatar>
          <Typography sx={{ fontWeight: 800, fontSize: 19, flex: 1 }}>{title}</Typography><ArrowForward sx={{ color }} /></Stack>
        {note && <Typography variant="body2" color="text.secondary">{note}</Typography>}
        <Stack direction="row" gap={1.25} flexWrap="wrap">{lines.map(([n, label]) => <Box key={label} sx={{ px: 2, py: 1.25, borderRadius: '14px', bgcolor: alpha(color, 0.07), minWidth: 96 }}>
          <Typography component="div" sx={{ fontSize: '26px !important', fontWeight: 800, color, lineHeight: 1.1 }}>{typeof n === 'number' ? fmt(n) : n}</Typography><Typography variant="caption" color="text.secondary">{label}</Typography></Box>)}</Stack>
        {names?.length > 0 && <Stack direction="row" gap={0.75} flexWrap="wrap">{names.slice(0, 5).map((n, i) => <Chip key={`${n}-${i}`} size="small" label={n} sx={{ fontWeight: 600, maxWidth: 220 }} />)}{names.length > 5 && <Chip size="small" variant="outlined" label={`+${names.length - 5} more`} />}</Stack>}
        <Typography sx={{ color, fontWeight: 700 }}>{action}</Typography>
      </Stack>
    </CardActionArea>
  </Card>;
}

export function FormSetupFlow({ rootCrumb }) {
  const [params, setParams] = useSearchParams();
  const formid = params.get('form') || '', panel = params.get('panel') || '', section = formid ? 'applications' : params.get('section') || '';
  const nav = useCallback(next => { const p = new URLSearchParams(params); for (const k of ['form', 'panel', 'section', 'screen']) p.delete(k); for (const [k, v] of Object.entries(next)) if (v) p.set(k, v); setParams(p); }, [params, setParams]);
  const [state, setState] = useState({ loading: true, rows: [], summary: null }), [revision, setRevision] = useState(0), [query, setQuery] = useState(''), [toast, setToast] = useState(''), [copying, setCopying] = useState(null);
  useEffect(() => {
    const c = new AbortController();
    setState(s => ({ ...s, loading: true, error: '' }));
    api.get('/forms', undefined, c.signal).then(r => setState({ loading: false, rows: r.data.rows, summary: r.data.summary })).catch(e => { if (!c.signal.aborted) setState(s => ({ ...s, loading: false, error: msg(e, 'Unable to load forms') })); });
    return () => c.abort();
  }, [revision]);
  const refresh = useCallback(text => { if (text) setToast(text); setRevision(v => v + 1); }, []);
  const form = state.rows.find(r => r.formid === formid);
  const duplicate = async draft => { const r = await api.post(`/forms/${encodeURIComponent(copying.formid)}/duplicate`, draft); setCopying(null); refresh(r.data.message); nav({ form: r.data.formid }); };
  const list = useMemo(() => state.rows.filter(r => !query || [r.title, r.formid, r.level, ...(r.years || [])].some(v => String(v || '').toLowerCase().includes(query))), [state.rows, query]);
  const applications = section === 'applications', toApplications = () => nav({ section: 'applications' });
  if (section === 'leadforms' || section === 'emailtemplates') return <LeadFormCenter key={section} section={section} crumbs={[rootCrumb, ['Form setup', () => nav({})]]} onSection={next => nav({ section: next })} />;
  if (section === 'readyforms') return <ReadyForms crumbs={[rootCrumb, ['Form setup', () => nav({})], ['Lead forms', () => nav({ section: 'leadforms' })]]} />;
  if (section === 'campus') return <CampusVisitDashboard crumbs={[rootCrumb, ['Form setup', () => nav({})]]} screen={params.get('screen') || ''} onScreen={screen => nav({ section: 'campus', screen })} />;
  const crumbs = [rootCrumb, ['Form setup', () => nav({})], ...(applications ? [['Application forms', toApplications]] : []), ...(formid ? [[form?.title || formid, () => nav({ form: formid })]] : [])];
  return <Stack spacing={2.5}>
    <Stack direction="row" alignItems="center" gap={1} flexWrap="wrap">
      <Breadcrumbs sx={{ flex: 1 }}>{crumbs.map(([label, go], i) => (i < crumbs.length - 1 ? <Link key={label} component="button" underline="hover" onClick={go} sx={{ fontWeight: 600 }}>{label}</Link> : <Typography key={label} fontWeight={700} color="text.primary">{label}</Typography>))}</Breadcrumbs>
      {applications && !formid && <FormSearch onChange={setQuery} />}
      {applications && !formid && <Button variant="contained" startIcon={<Add />} onClick={() => nav({ form: 'new', panel: 'builder' })} sx={{ borderRadius: '10px' }}>New form</Button>}
    </Stack>
    {state.loading && <LinearProgress sx={{ borderRadius: 2 }} />}
    {state.error && <Alert severity="error" action={<Button onClick={() => refresh()}>Retry</Button>}>{state.error}</Alert>}
    {!section && <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' }, gap: 2.5 }}>
      {state.summary && <BigBox icon={DynamicFormOutlined} color={ACCENT} title="Application forms" note="Admission forms applicants fill in: fields, documents, validation criteria and the programs each form is used for."
        lines={[[state.summary.forms, 'active forms'], [state.summary.inactive || 0, 'inactive'], [state.summary.fields, 'fields'], [state.rows.reduce((t, r) => t + (r.documents || 0), 0), 'documents'], [state.summary.withcriteria, 'with criteria'], [state.summary.programs, 'program-years'], [state.summary.unassigned, 'not assigned']]}
        names={state.rows.map(r => r.title)} action="Open application forms" onClick={toApplications} />}
      <LeadFormCards onOpen={next => nav({ section: next })} />
      <ReadyFormsCard onOpen={() => nav({ section: 'readyforms' })} />
      <CampusVisitCard onOpen={() => nav({ section: 'campus' })} />
    </Box>}
    {applications && !formid && state.summary && <>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(5, 1fr)' }, gap: 1.5 }}>
        {[[state.summary.forms, 'Active forms', ACCENT], [state.summary.fields, 'Fields', '#4f46e5'], [state.summary.withcriteria, 'With validation criteria', RULES], [state.summary.programs, 'Program-years assigned', ASSIGN], [state.summary.unassigned, 'Forms not assigned', '#d97706']].map(([n, label, color]) => (
          <Box key={label} sx={{ p: 2, borderRadius: '16px', bgcolor: '#fff', border: '1px solid', borderColor: alpha(color, 0.18) }}>
            <Typography component="div" sx={{ fontSize: '26px !important', fontWeight: 800, color }}>{fmt(n)}</Typography><Typography variant="caption" color="text.secondary">{label}</Typography></Box>))}
      </Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(auto-fill, minmax(320px, 1fr))' }, gap: 2 }}>
        {!query && <ApplicationNumberCard onSaved={setToast} />}
        {!query && <PdfColoursCard onSaved={setToast} />}
        {!query && <EmailAnalyticsCard />}
        {list.map(f => <FormCard key={f.formid} form={f} onOpen={id => nav({ form: id })} onDuplicate={setCopying} />)}
        <Card elevation={0} sx={{ borderRadius: '20px', border: `2px dashed ${alpha(ACCENT, 0.35)}`, bgcolor: alpha(ACCENT, 0.03) }}>
          <CardActionArea onClick={() => nav({ form: 'new', panel: 'builder' })} sx={{ p: 3, height: '100%', minHeight: 200, display: 'grid', placeItems: 'center' }} aria-label="Create a new form">
            <Stack alignItems="center" spacing={1}><Avatar sx={{ bgcolor: alpha(ACCENT, 0.12), color: ACCENT, width: 52, height: 52 }}><Add /></Avatar><Typography sx={{ fontWeight: 800 }}>New form</Typography><Typography variant="caption" color="text.secondary">Build it with drag and drop</Typography></Stack>
          </CardActionArea>
        </Card>
      </Box>
      {query && !list.length && <Typography color="text.secondary">No form matches “{query}”.</Typography>}
    </>}
    {formid && formid !== 'new' && form && <>
      <Stack direction="row" alignItems="center" gap={2}>
        <Avatar variant="rounded" sx={{ width: 56, height: 56, borderRadius: '16px', bgcolor: alpha(ACCENT, 0.12), color: ACCENT }}><DynamicFormOutlined /></Avatar>
        <Box sx={{ flex: 1 }}><Typography component="div" sx={{ fontSize: '24px !important', fontWeight: 800 }}>{form.title}</Typography><Typography variant="body2" color="text.secondary">{form.formid}{form.description ? ` · ${form.description}` : ''}</Typography></Box>
        {form.programchoice === 'Linked' && <Chip icon={<School />} label="Shows only linked programs" sx={{ fontWeight: 700, bgcolor: alpha(ASSIGN, 0.1), color: ASSIGN, '& .MuiChip-icon': { color: ASSIGN } }} />}
        <Button variant="outlined" startIcon={<ContentCopy />} onClick={() => setCopying(form)} sx={{ borderRadius: '10px' }}>Duplicate form</Button>
        <Chip label={form.isactive === 'Yes' ? 'Active' : 'Inactive'} sx={{ fontWeight: 700, bgcolor: alpha(form.isactive === 'Yes' ? '#059669' : '#64748b', 0.1), color: form.isactive === 'Yes' ? '#059669' : '#64748b' }} />
      </Stack>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(auto-fit, minmax(340px, 1fr))' }, gap: 2.5 }}>
        <BigBox icon={EditNote} color={ACCENT} title="Form & validation" lines={[[form.fields, 'fields'], [form.pages, 'pages'], [form.required, 'required'], [form.documents || 0, 'documents'], [form.mandatory + form.additional, 'validation rules']]} action="Open the form builder" onClick={() => nav({ form: formid, panel: 'builder' })} />
        <BigBox icon={WorkspacesOutlined} color={ASSIGN} title="Assigned programs" lines={[[form.programs, 'programs'], [form.years.length, 'academic years'], [form.assignments, 'program-years']]} action="Assign to programs" onClick={() => nav({ form: formid, panel: 'assign' })} />
        <BigBox icon={ForwardToInboxOutlined} color="#4f46e5" title="Emails" note="Welcome email, form submitted, application, entrance test and provisional fee paid: sender, design, PDF attachments and who opened them." lines={[[form.emails ?? 'Not set up', form.emails == null ? 'nothing is sent yet' : 'of 5 emails on']]} action="Set up the emails" onClick={() => nav({ form: formid, panel: 'emails' })} />
      </Box>
      <SmartLink form={form} onCopied={() => setToast('Smart admission form link copied')} />
    </>}
    {formid && formid !== 'new' && !form && !state.loading && !state.error && <Alert severity="warning" action={<Button onClick={toApplications}>All forms</Button>}>This form was not found for your institution.</Alert>}
    {panel === 'builder' && (formid === 'new' || form) && <FormBuilder key={formid} formid={formid === 'new' ? '' : formid} onClose={() => nav(formid === 'new' ? { section: 'applications' } : { form: formid })} onSaved={(text, id) => { refresh(text); nav({ form: id }); }} />}
    {panel === 'assign' && form && <AssignDialog key={formid} form={form} onClose={() => nav({ form: formid })} onChanged={refresh} />}
    {panel === 'emails' && form && <FormEmails key={formid} form={form} onClose={() => nav({ form: formid })} onSaved={text => { refresh(text); nav({ form: formid }); }} />}
    {copying && <DuplicateDialog form={copying} forms={state.rows} cleanName={cleanName} onCopy={duplicate} onClose={() => setCopying(null)} />}
    <Snackbar open={!!toast} autoHideDuration={4500} onClose={() => setToast('')} message={toast} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }} />
  </Stack>;
}

/* ---------- builder ---------- */
function PaletteItem({ type, onAdd, used, instead }) {
  const meta = TYPES[type], disabled = meta.panel && (used || !!instead);
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: `new:${type}`, disabled });
  return <Box ref={setNodeRef} {...attributes} {...listeners} role="button" tabIndex={0} aria-label={`Add ${meta.label}`} aria-disabled={disabled}
    onClick={() => !disabled && onAdd(type)} onKeyDown={e => { if ((e.key === 'Enter' || e.key === ' ') && !disabled) { e.preventDefault(); onAdd(type); } }}
    sx={{ display: 'flex', gap: 1.25, alignItems: 'center', p: 1.1, borderRadius: '12px', border: '1px solid #e6eaf2', bgcolor: '#fff', cursor: disabled ? 'not-allowed' : 'grab', opacity: disabled ? 0.45 : isDragging ? 0.4 : 1, touchAction: 'none', userSelect: 'none',
      '&:hover': disabled ? {} : { borderColor: alpha(ACCENT, 0.5), boxShadow: `0 6px 16px ${alpha(ACCENT, 0.12)}` } }}>
    <Box sx={{ width: 32, height: 32, borderRadius: '9px', display: 'grid', placeItems: 'center', bgcolor: alpha(meta.panel ? '#7c3aed' : ACCENT, 0.1), color: meta.panel ? '#7c3aed' : ACCENT }}><meta.icon sx={{ fontSize: 18 }} /></Box>
    <Box sx={{ minWidth: 0 }}><Typography sx={{ fontWeight: 700, fontSize: '13.5px !important' }} component="div">{meta.label}</Typography><Typography variant="caption" color="text.secondary" component="div" noWrap>{used && meta.panel ? 'Already on the form' : instead ? `Remove ${instead} first` : meta.hint}</Typography></Box>
  </Box>;
}

const FieldCard = memo(function FieldCard({ field, selected, issues, onSelect, onRemove, overlay }) {
  const sortable = useSortable({ id: field.uid, disabled: overlay });
  const meta = typeOf(field.type);
  const style = overlay ? undefined : { transform: CSS.Transform.toString(sortable.transform), transition: sortable.transition };
  return <Box ref={overlay ? undefined : sortable.setNodeRef} style={style} onClick={() => onSelect?.(field.uid)} data-testid={`field-${field.label || field.type}`}
    sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 1.25, pl: 0.5, borderRadius: '14px', bgcolor: '#fff', cursor: 'pointer', opacity: sortable.isDragging && !overlay ? 0.35 : field.isactive ? 1 : 0.55,
      border: '1.5px solid', borderColor: issues ? '#fca5a5' : selected ? ACCENT : '#e6eaf2', boxShadow: overlay ? `0 18px 40px ${alpha('#0f172a', 0.2)}` : selected ? `0 0 0 4px ${alpha(ACCENT, 0.12)}` : 'none' }}>
    <IconButton size="small" {...(overlay ? {} : sortable.attributes)} {...(overlay ? {} : sortable.listeners)} aria-label={`Drag ${field.label || meta.label}`} sx={{ cursor: 'grab', color: '#94a3b8', touchAction: 'none' }}><DragIndicator fontSize="small" /></IconButton>
    <Box sx={{ width: 34, height: 34, borderRadius: '10px', display: 'grid', placeItems: 'center', bgcolor: alpha(meta.panel ? '#7c3aed' : ACCENT, 0.1), color: meta.panel ? '#7c3aed' : ACCENT, flexShrink: 0 }}><meta.icon sx={{ fontSize: 18 }} /></Box>
    <Box sx={{ flex: 1, minWidth: 0 }}>
      <Typography sx={{ fontWeight: 700 }} noWrap>{field.label || <span style={{ color: '#dc2626' }}>Untitled field</span>}{field.isrequired && <span style={{ color: '#dc2626' }}> *</span>}</Typography>
      <Typography variant="caption" color="text.secondary" component="div" noWrap>{meta.label}{field.type === 'dropdown' ? ` · ${plural(field.options.length, 'option')}` : ''} · {field.fieldname || cleanName(field.label) || '—'}{!field.isactive ? ' · hidden' : ''}</Typography>
    </Box>
    {issues && <Tooltip title={issues.join(' · ')}><ErrorOutline sx={{ color: '#dc2626' }} fontSize="small" /></Tooltip>}
    {!overlay && <Tooltip title="Remove field"><IconButton size="small" aria-label={`Remove ${field.label || meta.label}`} onClick={e => { e.stopPropagation(); onRemove(field.uid); }}><Delete fontSize="small" /></IconButton></Tooltip>}
  </Box>;
});

function SectionBox({ section, selected, issues, onSelect, onRemove, onRename, onDelete, onMove, index, count }) {
  const canDelete = count > 1;
  const { setNodeRef, isOver } = useDroppable({ id: `sec:${section.id}` });
  return <Box role="group" aria-label={`Section ${section.name}`} sx={{ borderRadius: '18px', border: '1px solid', borderColor: isOver ? ACCENT : '#e6eaf2', bgcolor: isOver ? alpha(ACCENT, 0.04) : '#f8fafc', p: 1.75, transition: 'border-color .15s, background .15s' }}>
    <Stack direction="row" alignItems="center" gap={1} sx={{ mb: 1.25 }}>
      <ViewAgendaOutlined sx={{ color: '#64748b' }} fontSize="small" />
      <TextField variant="standard" value={section.name} onChange={e => onRename(e.target.value)} inputProps={{ 'aria-label': 'Section name' }} sx={{ flex: 1, '& input': { fontWeight: 800, fontSize: '15px !important', padding: '2px 0 !important', margin: '0 !important', border: '0 !important' } }} />
      <Chip size="small" label={plural(section.fields.length, 'field')} />
      {count > 1 && <MoveButtons label={`section ${section.name}`} index={index} count={count} onMove={onMove} />}
      <Tooltip title={canDelete ? 'Delete section (its fields move to the section above)' : 'A page needs at least one section'}><span><IconButton size="small" disabled={!canDelete} onClick={onDelete} aria-label={`Delete section ${section.name}`}><Delete fontSize="small" /></IconButton></span></Tooltip>
    </Stack>
    <SortableContext id={section.id} items={section.fields.map(f => f.uid)} strategy={verticalListSortingStrategy}>
      <Stack ref={setNodeRef} spacing={1} sx={{ minHeight: 56 }}>
        {section.fields.map(f => <FieldCard key={f.uid} field={f} selected={selected === f.uid} issues={issues.get(f.uid)} onSelect={onSelect} onRemove={onRemove} />)}
        {!section.fields.length && <Box sx={{ p: 2, borderRadius: '12px', border: '1.5px dashed #cbd5e1', textAlign: 'center', color: '#94a3b8', fontSize: 13 }}>Drag fields here, or click a field type on the left</Box>}
      </Stack>
    </SortableContext>
  </Box>;
}

const OptionsEditor = memo(function OptionsEditor({ options, onChange }) {
  const [input, setInput] = useState('');
  const add = () => { const items = input.split(',').map(v => v.trim()).filter(Boolean); if (items.length) onChange([...new Set([...options, ...items])]); setInput(''); };
  return <Box>
    <Stack direction="row" gap={1}><TextField size="small" fullWidth label="Add option" value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} helperText="Press Enter; separate several with commas" />
      <Button onClick={add} disabled={!input.trim()} sx={{ alignSelf: 'flex-start', mt: 0.25 }}>Add</Button></Stack>
    <Stack direction="row" gap={0.75} flexWrap="wrap" sx={{ mt: 1 }}>{options.map(o => <Chip key={o} label={o} onDelete={() => onChange(options.filter(x => x !== o))} sx={{ fontWeight: 600 }} />)}</Stack>
  </Box>;
});

function Properties({ field, pages, location, onChange, onMove, issues }) {
  if (!field) return <Stack alignItems="center" spacing={1} sx={{ py: 6, color: '#94a3b8', textAlign: 'center' }}><EditNote sx={{ fontSize: 44 }} /><Typography>Select a field to edit its label, type, options and whether it is required.</Typography></Stack>;
  const meta = typeOf(field.type), set = patch => onChange(field.uid, patch);
  return <Stack spacing={2}>
    <Stack direction="row" gap={1.25} alignItems="center"><Box sx={{ width: 38, height: 38, borderRadius: '11px', display: 'grid', placeItems: 'center', bgcolor: alpha(ACCENT, 0.1), color: ACCENT }}><meta.icon /></Box><Typography sx={{ fontWeight: 800, fontSize: 16 }}>{meta.label}</Typography></Stack>
    {issues && <Alert severity="error" sx={{ borderRadius: '12px' }}>{issues.join(' · ')}</Alert>}
    <TextField size="small" label="Label" required value={field.label} onChange={e => set({ label: e.target.value, ...(field.nameTouched || field.saved ? {} : { fieldname: cleanName(e.target.value) }) })} autoFocus={!field.label} />
    <TextField size="small" label="Field name" value={field.fieldname} disabled={field.saved} onChange={e => set({ fieldname: cleanName(e.target.value), nameTouched: true })}
      helperText={field.saved ? 'Locked: submitted applications store answers under this name' : 'Used to store the answer; letters, numbers and _'} InputProps={field.saved ? { endAdornment: <InputAdornment position="end"><Lock fontSize="small" /></InputAdornment> } : undefined} />
    {!meta.panel && <TextField select size="small" label="Type" value={field.type} onChange={e => set({ type: e.target.value, options: e.target.value === 'dropdown' && !field.options.length ? ['Option 1'] : field.options })}>
      {Object.entries(TYPES).filter(([, m]) => !m.panel).map(([k, m]) => <MenuItem key={k} value={k}>{m.label}</MenuItem>)}</TextField>}
    {field.type === 'dropdown' && <OptionsEditor options={field.options} onChange={options => set({ options })} />}
    {meta.panel && <Alert severity="info" sx={{ borderRadius: '12px' }}>{meta.label} adds its own set of inputs ({meta.hint.toLowerCase()}) on the applicant form.</Alert>}
    {(!meta.panel || meta.canRequire) && <FormControlLabel control={<Switch checked={field.isrequired} onChange={e => set({ isrequired: e.target.checked })} />} label={<Box><Typography fontWeight={700}>Required</Typography><Typography variant="caption" color="text.secondary">Applicants must fill it in</Typography></Box>} />}
    <FormControlLabel control={<Switch checked={field.isactive} onChange={e => set({ isactive: e.target.checked })} />} label={<Box><Typography fontWeight={700}>Show on the form</Typography><Typography variant="caption" color="text.secondary">Off hides it but keeps earlier answers</Typography></Box>} />
    <Divider />
    <TextField select size="small" label="Move to section" value={`${location.page}|${location.section}`} onChange={e => onMove(field.uid, ...e.target.value.split('|'))}>
      {pages.flatMap(p => p.sections.map(s => <MenuItem key={`${p.id}|${s.id}`} value={`${p.id}|${s.id}`}>{p.name} › {s.name}</MenuItem>))}
    </TextField>
  </Stack>;
}

const SUGGESTIONS = ['Class 12 aggregate must be at least 50% (45% for SC/ST/OBC).', 'Applicant must have passed Class 12 with Mathematics.', 'Age must be 17 or more on 31 December of the admission year.',
  'Uploaded marksheets must match the marks entered in the form.', 'Graduation must be from a recognised university.', 'Name on the ID proof must match the applicant name.'];
const RuleList = memo(function RuleList({ title, hint, color, rules, onChange, suggestions }) {
  return <Box sx={{ borderRadius: '18px', border: '1px solid', borderColor: alpha(color, 0.25), bgcolor: '#fff', overflow: 'hidden' }} role="group" aria-label={title}>
    <Box sx={{ px: 2, py: 1.5, bgcolor: alpha(color, 0.06), borderBottom: '1px solid', borderColor: alpha(color, 0.15) }}>
      <Typography component="div" sx={{ fontWeight: 800 }}>{title} <Chip size="small" label={rules.filter(r => r.trim()).length} sx={{ ml: 0.5, height: 20, fontWeight: 800, bgcolor: alpha(color, 0.12), color }} /></Typography>
      <Typography variant="caption" color="text.secondary">{hint}</Typography>
    </Box>
    <Stack spacing={1.25} sx={{ p: 2 }}>
      {rules.map((r, i) => <Stack key={i} direction="row" gap={1} alignItems="flex-start">
        <Box sx={{ mt: 1, width: 24, height: 24, borderRadius: '8px', display: 'grid', placeItems: 'center', bgcolor: alpha(color, 0.1), color, fontWeight: 800, fontSize: 12, flexShrink: 0 }}>{i + 1}</Box>
        <TextField size="small" fullWidth multiline value={r} placeholder="Describe the rule in plain words" onChange={e => onChange(rules.map((x, j) => (j === i ? e.target.value : x)))} inputProps={{ 'aria-label': `${title} rule ${i + 1}` }} />
        <IconButton aria-label={`Remove ${title} rule ${i + 1}`} onClick={() => onChange(rules.filter((_, j) => j !== i))}><Delete fontSize="small" /></IconButton>
      </Stack>)}
      <Button startIcon={<Add />} onClick={() => onChange([...rules, ''])} sx={{ alignSelf: 'flex-start' }}>Add rule</Button>
      {suggestions && <Stack direction="row" gap={0.75} flexWrap="wrap">{suggestions.filter(s => !rules.includes(s)).slice(0, 4).map(s => <Chip key={s} size="small" variant="outlined" label={s} onClick={() => onChange([...rules.filter(r => r.trim()), s])} icon={<Add />} />)}</Stack>}
    </Stack>
  </Box>;
});

function PreviewForm({ pages }) {
  const [page, setPage] = useState(0), current = pages[Math.min(page, pages.length - 1)];
  return <Box sx={{ maxWidth: 900, mx: 'auto' }}>
    <Stack direction="row" gap={1} sx={{ mb: 2 }} flexWrap="wrap">{pages.map((p, i) => <Chip key={p.id} label={`${i + 1}. ${p.name}`} onClick={() => setPage(i)} color={i === page ? 'primary' : 'default'} sx={{ fontWeight: 700 }} />)}</Stack>
    <Stack spacing={2}>{placeBoards(current.sections.map(s => ({ ...s, fields: s.fields.filter(f => f.isactive) }))).map(s => <Box key={s.id} sx={{ p: 2.5, borderRadius: '18px', bgcolor: '#fff', border: '1px solid #e6eaf2' }}>
      <Typography sx={{ fontWeight: 800, mb: 2 }}>{s.name}</Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 2, alignItems: 'end' }}>
        {s.items.map(({ field: f, year, board }) => {
          const meta = typeOf(f.type);
          if (board) return <TextField key={`${f.uid}-board`} size="small" label={f.type === 'educationpanel10th' ? 'Class 10 board' : 'Class 12 board'} required={f.isrequired} value="" />;
          if (meta.panel) return <Box key={f.uid} sx={{ gridColumn: '1 / -1', p: 2, borderRadius: '14px', border: `1.5px dashed ${alpha('#7c3aed', 0.4)}`, bgcolor: alpha('#7c3aed', 0.03), display: 'flex', gap: 1.5, alignItems: 'center' }}><meta.icon sx={{ color: '#7c3aed' }} /><Box><Typography fontWeight={700}>{f.label}</Typography><Typography variant="caption" color="text.secondary">{year ? `Result status, ${year.label}, marks` : meta.hint}</Typography></Box></Box>;
          const above = f.type !== 'textarea' && f.label.length > 22; // long labels go above the box, as on the applicant's form
          return <Box key={f.uid} sx={f.type === 'textarea' ? { gridColumn: '1 / -1' } : undefined}>{above && <Typography component="div" sx={{ fontSize: '13px !important', fontWeight: 600, mb: 0.75, overflowWrap: 'anywhere' }}>{f.label}{f.isrequired ? ' *' : ''}</Typography>}<TextField fullWidth size="small" label={above ? undefined : f.label} inputProps={{ 'aria-label': f.label }} required={f.isrequired} select={f.type === 'dropdown'} value="" multiline={f.type === 'textarea'} minRows={f.type === 'textarea' ? 2 : undefined}
            type={f.type === 'number' || f.type === 'date' ? f.type : 'text'} InputLabelProps={f.type === 'date' ? { shrink: true } : undefined}>
            {f.type === 'dropdown' ? f.options.map(o => <MenuItem key={o} value={o} sx={{ whiteSpace: 'normal' }}>{o}</MenuItem>) : null}</TextField></Box>;
        })}
      </Box>
    </Box>)}</Stack>
  </Box>;
}

export function FormBuilder({ formid, onClose, onSaved }) {
  const [loading, setLoading] = useState(!!formid), [error, setError] = useState(''), [saving, setSaving] = useState(false);
  const [meta, setMeta] = useState({ title: '', newformid: '', level: '', description: '', isactive: 'Yes', academicyears: [], defaultacademicyear: '', programchoice: 'All' }), [linking, setLinking] = useState(false), [linkRevision, setLinkRevision] = useState(0);
  const [pages, setPages] = useState(() => toPages([])), [pageIdx, setPageIdx] = useState(0), [selected, setSelected] = useState(''), [tab, setTab] = useState(0);
  const [aiChoice, setAiChoice] = useState(null), [mandatory, setMandatory] = useState(['']), [additional, setAdditional] = useState(['']), [docs, setDocs] = useState([]), [removedDocs, setRemovedDocs] = useState([]), [dirty, setDirty] = useState(false), [dragging, setDragging] = useState(null), [arranging, setArranging] = useState(false);
  useEffect(() => {
    if (!formid) return undefined;
    const c = new AbortController();
    api.get(`/forms/${encodeURIComponent(formid)}`, undefined, c.signal).then(r => {
      const { form, fields, criteria, documents } = r.data;
      setDocs(toDocuments(documents)); setRemovedDocs([]);
      setMeta({ title: form.title || '', newformid: '', level: form.level || '', description: form.description || '', isactive: form.isactive || 'Yes', academicyears: form.academicyears || [], defaultacademicyear: form.defaultacademicyear || '', programchoice: form.programchoice === 'Linked' ? 'Linked' : 'All' });
      setPages(toPages(fields));
      const split = t => { const l = String(t || '').split(/\n+/).map(x => x.trim()).filter(Boolean); return l.length ? l : ['']; };
      setMandatory(split(criteria.mandatorycriteria)); setAdditional(split(criteria.validationcriteria)); setAiChoice(criteria.ai || null);
      setLoading(false);
    }).catch(e => { if (!c.signal.aborted) { setError(msg(e, 'Unable to open the form')); setLoading(false); } });
    return () => c.abort();
  }, [formid]);
  const mutate = useCallback(fn => { setPages(p => fn(p)); setDirty(true); }, []);
  const page = pages[Math.min(pageIdx, pages.length - 1)];
  const issues = useMemo(() => problems(pages), [pages]);
  const docIssues = useMemo(() => documentProblems(docs), [docs]);
  const changeDocs = useCallback(fn => { setDocs(fn); setDirty(true); }, []);
  // Only saved documents have an id to delete; the server ignores anything else.
  const removeDoc = useCallback(id => setRemovedDocs(list => [...list, id]), []);
  const allFields = useMemo(() => pages.flatMap(p => p.sections.flatMap(s => s.fields)), [pages]);
  const usedPanels = useMemo(() => new Set(allFields.filter(f => typeOf(f.type).panel).map(f => f.type)), [allFields]);
  const locate = useCallback(id => { for (const p of pages) for (const s of p.sections) { const i = s.fields.findIndex(f => f.uid === id); if (i >= 0) return { page: p.id, section: s.id, index: i }; } return null; }, [pages]);
  const selectedField = allFields.find(f => f.uid === selected);

  const addField = useCallback((type, sectionId, index) => {
    const f = blankField(type);
    mutate(ps => ps.map(p => (p.id !== page.id ? p : { ...p, sections: p.sections.map((s, si) => ((sectionId ? s.id === sectionId : si === p.sections.length - 1) ? { ...s, fields: index === undefined ? [...s.fields, f] : [...s.fields.slice(0, index), f, ...s.fields.slice(index)] } : s)) })));
    setSelected(f.uid);
  }, [mutate, page]);
  const updateField = useCallback((id, patch) => mutate(ps => ps.map(p => ({ ...p, sections: p.sections.map(s => ({ ...s, fields: s.fields.map(f => (f.uid === id ? { ...f, ...patch } : f)) })) }))), [mutate]);
  const removeField = useCallback(id => { mutate(ps => ps.map(p => ({ ...p, sections: p.sections.map(s => ({ ...s, fields: s.fields.filter(f => f.uid !== id) })) }))); setSelected(v => (v === id ? '' : v)); }, [mutate]);
  const moveField = useCallback((id, pageId, sectionId) => mutate(ps => {
    let moving; const without = ps.map(p => ({ ...p, sections: p.sections.map(s => { const f = s.fields.find(x => x.uid === id); if (f) moving = f; return { ...s, fields: s.fields.filter(x => x.uid !== id) }; }) }));
    return moving ? without.map(p => (p.id !== pageId ? p : { ...p, sections: p.sections.map(s => (s.id === sectionId ? { ...s, fields: [...s.fields, moving] } : s)) })) : ps;
  }), [mutate]);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const containerOf = id => (String(id).startsWith('sec:') ? String(id).slice(4) : locate(id)?.section);
  const onDragStart = ({ active }) => setDragging(String(active.id));
  const onDragOver = ({ active, over }) => {
    if (!over || String(active.id).startsWith('new:')) return;
    const from = containerOf(active.id), to = containerOf(over.id);
    if (!from || !to || from === to) return;
    mutate(ps => ps.map(p => {
      if (p.id !== page.id) return p;
      const src = p.sections.find(s => s.id === from), item = src?.fields.find(f => f.uid === active.id);
      if (!item) return p;
      return { ...p, sections: p.sections.map(s => {
        if (s.id === from) return { ...s, fields: s.fields.filter(f => f.uid !== active.id) };
        if (s.id === to) { const at = s.fields.findIndex(f => f.uid === over.id); const i = at < 0 ? s.fields.length : at; return { ...s, fields: [...s.fields.slice(0, i), item, ...s.fields.slice(i)] }; }
        return s;
      }) };
    }));
  };
  const onDragEnd = ({ active, over }) => {
    setDragging(null);
    if (!over) return;
    const id = String(active.id), to = containerOf(over.id);
    if (id.startsWith('new:')) { if (!to) return; const s = page.sections.find(x => x.id === to); const at = s?.fields.findIndex(f => f.uid === over.id); addField(id.slice(4), to, at >= 0 ? at : undefined); return; }
    const from = containerOf(id);
    if (from && from === to && id !== over.id) mutate(ps => ps.map(p => (p.id !== page.id ? p : { ...p, sections: p.sections.map(s => (s.id !== from ? s : { ...s, fields: arrayMove(s.fields, s.fields.findIndex(f => f.uid === id), s.fields.findIndex(f => f.uid === over.id)) })) })));
  };

  // Reorders and keeps the same page open.
  const arrange = fn => { const next = fn(pages); if (next === pages) return; mutate(() => next); setPageIdx(Math.max(0, next.findIndex(p => p.id === page.id))); };
  const addPage = () => { mutate(ps => [...ps, { id: uid('p'), name: freeName(`Page ${ps.length + 1}`, ps.map(p => p.name)), sections: [{ id: uid('s'), name: 'New section', fields: [] }] }]); setPageIdx(pages.length); };
  const renamePage = name => mutate(ps => ps.map(p => (p.id === page.id ? { ...p, name } : p)));
  const deletePage = () => {
    if (pages.length < 2) return;
    const count = page.sections.reduce((t, s) => t + s.fields.length, 0);
    if (count && !window.confirm(`Delete ${page.name}? Its ${plural(count, 'field')} move to the previous page.`)) return;
    const idx = pages.findIndex(p => p.id === page.id), target = idx === 0 ? 1 : idx - 1;
    mutate(ps => ps.map((p, i) => (i === target ? { ...p, sections: joinSections(p.sections, page.sections.filter(s => s.fields.length)) } : p)).filter(p => p.id !== page.id));
    setPageIdx(Math.max(0, target - (target > idx ? 1 : 0)));
  };
  const addSection = () => mutate(ps => ps.map(p => (p.id === page.id ? { ...p, sections: [...p.sections, { id: uid('s'), name: freeName('New section', p.sections.map(s => s.name)), fields: [] }] } : p)));
  const renameSection = (id, name) => mutate(ps => ps.map(p => (p.id !== page.id ? p : { ...p, sections: p.sections.map(s => (s.id === id ? { ...s, name } : s)) })));
  const deleteSection = id => mutate(ps => ps.map(p => {
    if (p.id !== page.id || p.sections.length < 2) return p;
    const i = p.sections.findIndex(s => s.id === id), target = i === 0 ? 1 : i - 1;
    return { ...p, sections: p.sections.map((s, j) => (j === target ? { ...s, fields: [...s.fields, ...p.sections[i].fields] } : s)).filter(s => s.id !== id) };
  }));

  const pageNames = pages.map(p => p.name.trim());
  const blocking = [!meta.title.trim() && 'Enter the form title', issues.size && `${plural(issues.size, 'field')} need attention`, docIssues.size && `${plural(docIssues.size, 'document')} need attention`, !allFields.length && 'Add at least one field', new Set(pageNames).size !== pageNames.length && 'Two pages have the same name', pageNames.some(n => !n) && 'Every page needs a name', sectionProblem(pages), aiProblem(aiChoice)].filter(Boolean);
  const save = async () => {
    setSaving(true); setError('');
    try {
      const r = await api.post('/forms/save', { form: { formid, ...meta }, fields: toFields(pages), documents: fromDocuments(docs), removeddocuments: removedDocs, criteria: { mandatorycriteria: mandatory.map(x => x.trim()).filter(Boolean).join('\n'), validationcriteria: additional.map(x => x.trim()).filter(Boolean).join('\n'), ai: aiToSave(aiChoice) } });
      setDirty(false); onSaved(r.data.message, r.data.formid);
    } catch (e) { setError(msg(e, 'Unable to save the form')); } finally { setSaving(false); }
  };
  const close = () => { if (dirty && !window.confirm('Close without saving your changes?')) return; onClose(); };
  const setMetaField = useCallback(patch => { setMeta(m => ({ ...m, ...patch })); setDirty(true); }, []), openLinks = useCallback(() => setLinking(true), []);
  const offered = useMemo(() => formYears({ academicyears: meta.academicyears }).years, [meta.academicyears]);
  // Read again after programs are linked or removed.
  const loadLinked = useCallback(signal => api.get(`/forms/${encodeURIComponent(formid)}/linked-programs`, { revision: linkRevision }, signal).then(r => r.data.rows || []), [formid, linkRevision]);
  const dragField = dragging && !dragging.startsWith('new:') ? allFields.find(f => f.uid === dragging) : null;
  const dragType = dragging?.startsWith('new:') ? dragging.slice(4) : null;

  // The top menu bar stays above popups, so the builder starts below it and Save form can be clicked.
  const [belowMenu] = useState(() => Math.max(0, ...[...document.querySelectorAll('header.MuiAppBar-positionFixed')].filter(h => Number(getComputedStyle(h).zIndex) > 1300).map(h => { const r = h.getBoundingClientRect(); return r.top <= 0 ? Math.ceil(r.bottom) : 0; })));

  return <Dialog open fullScreen onClose={close} sx={{ top: belowMenu }} PaperProps={{ sx: { bgcolor: '#f1f5f9' } }}>
    <Box sx={{ px: { xs: 2, md: 3 }, py: 1.5, color: '#fff', background: `linear-gradient(120deg, #0f172a, #0369a1 55%, ${ACCENT})` }}>
      <Stack direction="row" alignItems="center" gap={1.5} sx={{ flexWrap: { xs: 'wrap', lg: 'nowrap' } }}>
        <Avatar sx={{ bgcolor: 'rgba(255,255,255,.16)' }}><DynamicFormOutlined /></Avatar>
        <Box sx={{ flex: 1, minWidth: 0 }}><Typography component="div" sx={{ fontSize: '19px !important', fontWeight: 800 }} noWrap>{formid ? meta.title || 'Form' : 'New admission form'}</Typography>
          <Typography variant="caption" component="div" noWrap sx={{ opacity: 0.85 }}>{plural(allFields.length, 'field')} · {plural(pages.length, 'page')}{dirty ? ' · unsaved changes' : ''}</Typography></Box>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} textColor="inherit" variant="scrollable" allowScrollButtonsMobile TabIndicatorProps={{ sx: { bgcolor: '#fff', height: 3, borderRadius: 2 } }} sx={{ order: { xs: 5, lg: 0 }, width: { xs: '100%', lg: 'auto' }, '& .MuiTab-root': { textTransform: 'none', fontWeight: 700, color: 'rgba(255,255,255,.75)', minHeight: 44 }, '& .Mui-selected': { color: '#fff !important' } }}>
          <Tab icon={<EditNote fontSize="small" />} iconPosition="start" label="Fields" /><Tab icon={<DescriptionOutlined fontSize="small" />} iconPosition="start" label={`Documents (${docs.length})`} /><Tab icon={<GppGoodOutlined fontSize="small" />} iconPosition="start" label="Validation criteria" /><Tab icon={<Preview fontSize="small" />} iconPosition="start" label="Preview" />
        </Tabs>
        <Tooltip title={blocking.join(' · ')} describeChild><span><Button variant="contained" onClick={save} disabled={saving || loading || blocking.length > 0} startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <Save />} sx={{ bgcolor: '#fff', color: '#0369a1', borderRadius: '12px', boxShadow: 'none', whiteSpace: 'nowrap', '&:hover': { bgcolor: '#e0f2fe' } }}>Save form</Button></span></Tooltip>
        <IconButton onClick={close} sx={{ color: '#fff' }} aria-label="Close builder"><Close /></IconButton>
      </Stack>
    </Box>
    {loading && <LinearProgress />}
    {error && <Alert severity="error" sx={{ m: 2, mb: 0, borderRadius: '12px' }} onClose={() => setError('')}>{error}</Alert>}
    {!loading && <FieldTheme><Box sx={{ ...inputScope, flex: 1, overflow: 'auto' }}>
      <Box sx={{ p: { xs: 2, md: 2.5 }, pb: 0 }}>
        <Box sx={{ p: 2, borderRadius: '18px', bgcolor: '#fff', border: '1px solid #e6eaf2', display: 'grid', gridTemplateColumns: { xs: '1fr', md: '2fr 1fr 1fr auto' }, gap: 2, alignItems: 'center' }}>
          <TextField size="small" label="Form title" required value={meta.title} onChange={e => setMetaField({ title: e.target.value })} />
          {formid ? <TextField size="small" label="Form ID" value={formid} disabled InputProps={{ endAdornment: <InputAdornment position="end"><Lock fontSize="small" /></InputAdornment> }} />
            : <TextField size="small" label="Form ID (optional)" value={meta.newformid} placeholder={cleanName(meta.title) || 'from the title'} onChange={e => setMetaField({ newformid: cleanName(e.target.value) })} />}
          <TextField size="small" label="Level (e.g. UG, PG)" value={meta.level} onChange={e => setMetaField({ level: e.target.value })} />
          <FormControlLabel control={<Switch checked={meta.isactive === 'Yes'} onChange={e => setMetaField({ isactive: e.target.checked ? 'Yes' : 'No' })} />} label="Active" />
          <TextField size="small" label="Description" value={meta.description} onChange={e => setMetaField({ description: e.target.value })} sx={{ gridColumn: '1 / -1' }} />
        </Box>
        <FormYearsBox years={meta.academicyears} chosen={meta.defaultacademicyear} onChange={setMetaField} loadYears={loadYears} />
        <FormProgramsBox value={meta.programchoice} onChange={setMetaField} years={offered} saved={!!formid} load={loadLinked} onAssign={openLinks} />
        {linking && <AssignDialog form={{ formid, title: meta.title }} onClose={() => { setLinking(false); setLinkRevision(v => v + 1); }} onChanged={() => {}} />}
      </Box>
      {tab === 0 && <DndContext sensors={sensors} collisionDetection={closestCorners} onDragStart={onDragStart} onDragOver={onDragOver} onDragEnd={onDragEnd} onDragCancel={() => setDragging(null)}>
        <Box sx={{ p: { xs: 2, md: 2.5 }, display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '250px minmax(0, 1fr) 320px' }, gap: 2, alignItems: 'start' }}>
          <Box sx={{ p: 1.75, borderRadius: '18px', bgcolor: '#fff', border: '1px solid #e6eaf2', position: { lg: 'sticky' }, top: 16 }}>
            <Typography sx={{ fontWeight: 800, mb: 0.5 }}>Field types</Typography>
            <Typography variant="caption" color="text.secondary" component="div" sx={{ mb: 1.5 }}>Drag onto a section, or click to add to the last section.</Typography>
            <Stack spacing={0.75}>{Object.keys(TYPES).filter(t => !TYPES[t].panel).map(t => <PaletteItem key={t} type={t} onAdd={addField} />)}</Stack>
            <Typography sx={{ fontWeight: 800, mt: 2, mb: 1 }}>Ready-made blocks</Typography>
            <Stack spacing={0.75}>{Object.keys(TYPES).filter(t => TYPES[t].panel).map(t => <PaletteItem key={t} type={t} onAdd={addField} used={usedPanels.has(t)} instead={allFields.some(f => f.type === OTHER_BLOCK[t] && f.isactive) ? TYPES[OTHER_BLOCK[t]].label : ''} />)}</Stack>
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Stack direction="row" alignItems="center" gap={1} sx={{ mb: 1.5 }} flexWrap="wrap">
              <Tabs value={Math.min(pageIdx, pages.length - 1)} onChange={(_, v) => setPageIdx(v)} variant="scrollable" sx={{ flex: 1, minHeight: 40, '& .MuiTab-root': { textTransform: 'none', fontWeight: 700, minHeight: 40 } }}>
                {pages.map((p, i) => <Tab key={p.id} label={`${i + 1}. ${p.name || 'Untitled'} (${p.sections.reduce((t, s) => t + s.fields.length, 0)})`} />)}
              </Tabs>
              <Button size="small" startIcon={<Add />} onClick={addPage}>Page</Button>
              <Button size="small" variant="outlined" startIcon={<SwapVert />} onClick={() => setArranging(true)} sx={{ borderRadius: '10px' }}>Arrange</Button>
            </Stack>
            <Stack direction="row" gap={1} alignItems="center" sx={{ mb: 1.5 }}>
              <TextField size="small" label="Page name" value={page.name} onChange={e => renamePage(e.target.value)} sx={{ flex: 1, bgcolor: '#fff', borderRadius: '12px' }} />
              {pages.length > 1 && <MoveButtons vertical={false} label="page" index={Math.min(pageIdx, pages.length - 1)} count={pages.length} onMove={to => arrange(ps => movePage(ps, page.id, to))} />}
              <Tooltip title={pages.length < 2 ? 'A form needs at least one page' : 'Delete this page'}><span><IconButton disabled={pages.length < 2} onClick={deletePage} aria-label="Delete page"><Delete /></IconButton></span></Tooltip>
            </Stack>
            <Stack spacing={1.75}>
              {page.sections.map((s, i) => <SectionBox key={s.id} section={s} selected={selected} issues={issues} onSelect={setSelected} onRemove={removeField} onRename={name => renameSection(s.id, name)} onDelete={() => deleteSection(s.id)} index={i} count={page.sections.length} onMove={to => arrange(ps => moveSection(ps, page.id, s.id, to))} />)}
              <Button startIcon={<Add />} onClick={addSection} sx={{ alignSelf: 'flex-start', borderRadius: '12px' }} variant="outlined">Add section</Button>
            </Stack>
          </Box>
          <Box sx={{ p: 2, borderRadius: '18px', bgcolor: '#fff', border: '1px solid #e6eaf2', position: { lg: 'sticky' }, top: 16 }}>
            <Properties field={selectedField} pages={pages} location={selectedField ? locate(selectedField.uid) : null} onChange={updateField} onMove={moveField} issues={selectedField ? issues.get(selectedField.uid) : null} />
          </Box>
        </Box>
        <DragOverlay>{dragField ? <FieldCard field={dragField} overlay /> : dragType ? <Box sx={{ p: 1.25, borderRadius: '12px', bgcolor: '#fff', boxShadow: `0 18px 40px ${alpha('#0f172a', 0.2)}`, fontWeight: 700, display: 'flex', gap: 1, alignItems: 'center' }}>{React.createElement(TYPES[dragType].icon, { sx: { color: ACCENT } })}{TYPES[dragType].label}</Box> : null}</DragOverlay>
      </DndContext>}
      {tab === 1 && <DocumentsEditor docs={docs} issues={docIssues} onChange={changeDocs} onRemoved={removeDoc} />}
      {tab === 2 && <Box sx={{ p: { xs: 2, md: 2.5 }, maxWidth: 1100, mx: 'auto' }}>
        <Alert severity="info" icon={<GppGoodOutlined />} sx={{ borderRadius: '14px', mb: 2 }}>When an applicant submits this form, AI application validation checks the answers and documents against these rules. Mandatory rules must all pass; additional rules are checked and reported. Write each rule in plain words.</Alert>
        <FormAiChoice value={aiChoice} hasRules={[...mandatory, ...additional].some(x => x.trim())} onChange={v => { setAiChoice(v); setDirty(true); }} />
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>
          <RuleList title="Mandatory criteria" hint="Every rule must pass, or the application fails validation" color="#dc2626" rules={mandatory} onChange={v => { setMandatory(v); setDirty(true); }} suggestions={SUGGESTIONS.slice(0, 3)} />
          <RuleList title="Additional criteria" hint="Checked and reported, but do not fail the application on their own" color={RULES} rules={additional} onChange={v => { setAdditional(v); setDirty(true); }} suggestions={SUGGESTIONS.slice(3)} />
        </Box>
      </Box>}
      {tab === 3 && <Box sx={{ p: { xs: 2, md: 2.5 } }}><PreviewForm pages={pages} /></Box>}
    </Box></FieldTheme>}
    {arranging && <ArrangeDialog pages={pages} onChange={arrange} onClose={() => setArranging(false)} />}
  </Dialog>;
}

/* ---------- assign to programs ---------- */
export function AssignDialog({ form, onClose, onChanged }) {
  const [options, setOptions] = useState(null), [mappings, setMappings] = useState([]), [years, setYears] = useState([]), [codes, setCodes] = useState([]);
  const [preview, setPreview] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState(''), [picked, setPicked] = useState([]), [revision, setRevision] = useState(0);
  useEffect(() => {
    const c = new AbortController();
    Promise.all([api.get('/programs', undefined, c.signal), api.get(`/forms/${encodeURIComponent(form.formid)}`, undefined, c.signal)])
      .then(([p, f]) => { setOptions(p.data); setMappings(f.data.mappings || []); setYears(y => (y.length ? y : p.data.years.slice(0, 1))); })
      .catch(e => { if (!c.signal.aborted) setError(msg(e, 'Unable to load programs')); });
    return () => c.abort();
  }, [form.formid, revision]);
  useEffect(() => {
    if (!years.length || !codes.length) { setPreview(null); return undefined; }
    let live = true;
    const t = setTimeout(() => api.post(`/forms/${encodeURIComponent(form.formid)}/assign`, { academicyears: years, programcodes: codes, preview: true }).then(r => live && setPreview(r.data)).catch(e => live && setError(msg(e))), 300);
    return () => { live = false; clearTimeout(t); };
  }, [years, codes, form.formid, revision]);
  const programs = useMemo(() => (options?.programs || []).filter(p => !years.length || p.years.some(y => years.includes(y))), [options, years]);
  const assign = async () => {
    setBusy(true); setError('');
    try { const r = await api.post(`/forms/${encodeURIComponent(form.formid)}/assign`, { academicyears: years, programcodes: codes }); setNotice(r.data.message); setCodes([]); setRevision(v => v + 1); onChanged(r.data.message); }
    catch (e) { setError(msg(e, 'Unable to assign')); } finally { setBusy(false); }
  };
  const remove = async ids => {
    if (!window.confirm(`Remove ${plural(ids.length, 'assignment')}? Applicants of those program-years will no longer be offered this form.`)) return;
    setBusy(true); setError('');
    try { const r = await api.post(`/forms/${encodeURIComponent(form.formid)}/unassign`, { ids }); setNotice(r.data.message); setPicked([]); setRevision(v => v + 1); onChanged(r.data.message); }
    catch (e) { setError(msg(e, 'Unable to remove')); } finally { setBusy(false); }
  };
  const byYear = useMemo(() => { const m = new Map(); for (const x of mappings) m.set(x.academicyear, [...(m.get(x.academicyear) || []), x]); return [...m.entries()]; }, [mappings]);
  return <Dialog open onClose={busy ? undefined : onClose} fullWidth maxWidth="lg" PaperProps={{ sx: { borderRadius: '22px', overflow: 'hidden' } }}>
    <Stack direction="row" alignItems="center" gap={1.5} sx={{ px: 3, py: 2, color: '#fff', background: `linear-gradient(120deg, #064e3b, ${ASSIGN})` }}>
      <Avatar sx={{ bgcolor: 'rgba(255,255,255,.18)' }}><WorkspacesOutlined /></Avatar>
      <Box sx={{ flex: 1 }}><Typography component="div" sx={{ fontSize: '20px !important', fontWeight: 800 }}>Assign {form.title}</Typography><Typography variant="body2" sx={{ opacity: 0.9 }}>Applicants of these academic years and programs are offered this form (CRM 2 Program form mapping).</Typography></Box>
      <IconButton onClick={onClose} sx={{ color: '#fff' }} aria-label="Close"><Close /></IconButton>
    </Stack>
    <DialogContent sx={{ p: { xs: 2, md: 3 }, bgcolor: '#f8fafc' }}>
      {!options && !error && <LinearProgress />}
      {error && <Alert severity="error" sx={{ mb: 2, borderRadius: '12px' }} onClose={() => setError('')}>{error}</Alert>}
      {notice && <Alert severity="success" sx={{ mb: 2, borderRadius: '12px' }} onClose={() => setNotice('')}>{notice}</Alert>}
      {options && <FieldTheme><Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1.1fr 1fr' }, gap: 2.5, ...inputScope }}>
        <Box sx={{ p: 2.5, borderRadius: '18px', bgcolor: '#fff', border: '1px solid #e6eaf2' }}>
          <Typography sx={{ fontWeight: 800, mb: 1 }}><CalendarMonthOutlined sx={{ verticalAlign: 'middle', mr: 0.75, color: ASSIGN }} />Academic years</Typography>
          <Stack direction="row" gap={0.75} flexWrap="wrap" sx={{ mb: 2.5 }}>
            {options.years.map(y => <Chip key={y} label={y} onClick={() => setYears(v => (v.includes(y) ? v.filter(x => x !== y) : [...v, y]))} icon={years.includes(y) ? <CheckCircle /> : undefined} color={years.includes(y) ? 'success' : 'default'} variant={years.includes(y) ? 'filled' : 'outlined'} sx={{ fontWeight: 700 }} aria-pressed={years.includes(y)} />)}
            {!options.years.length && <Typography color="text.secondary">No academic years in Program master.</Typography>}
          </Stack>
          <Typography sx={{ fontWeight: 800, mb: 1 }}><School sx={{ verticalAlign: 'middle', mr: 0.75, color: ASSIGN }} />Programs</Typography>
          <Autocomplete multiple disableCloseOnSelect options={programs} value={programs.filter(p => codes.includes(p.programcode))} onChange={(_, v) => setCodes(v.map(p => p.programcode))}
            getOptionLabel={p => `${p.program} (${p.programcode})`} isOptionEqualToValue={(a, b) => a.programcode === b.programcode} limitTags={4}
            renderOption={(props, p, { selected }) => <li {...props} key={p.programcode}><Checkbox size="small" checked={selected} sx={{ mr: 1 }} />{p.program}<Typography component="span" variant="caption" color="text.secondary" sx={{ ml: 1 }}>{p.programcode}</Typography></li>}
            renderInput={params => <TextField {...params} size="small" placeholder={codes.length ? '' : 'Search programs'} inputProps={{ ...params.inputProps, 'aria-label': 'Programs' }} />} />
          <Stack direction="row" gap={1} sx={{ mt: 1 }}><Button size="small" onClick={() => setCodes(programs.map(p => p.programcode))} disabled={!programs.length}>Select all {programs.length}</Button>{codes.length > 0 && <Button size="small" onClick={() => setCodes([])}>Clear</Button>}</Stack>
          {preview && <Stack spacing={1} sx={{ mt: 2, p: 1.75, borderRadius: '14px', bgcolor: alpha(ASSIGN, 0.06) }} aria-live="polite">
            <Typography sx={{ fontWeight: 700 }}>{plural(preview.create.length, 'new program-year')} will be assigned</Typography>
            {preview.already.length > 0 && <Typography variant="body2" color="text.secondary">{plural(preview.already.length, 'program-year')} already use this form</Typography>}
            {preview.notoffered.length > 0 && <Typography variant="body2" color="text.secondary">{plural(preview.notoffered.length, 'combination')} skipped: program not offered that year</Typography>}
            {preview.shared.length > 0 && <Alert severity="info" sx={{ borderRadius: '10px', py: 0 }}>{plural(preview.shared.length, 'program-year')} also offer another form ({[...new Set(preview.shared.flatMap(s => s.forms))].slice(0, 3).join(', ')}). Applicants choose between them.</Alert>}
          </Stack>}
          <Button variant="contained" color="success" size="large" startIcon={busy ? <CircularProgress size={16} color="inherit" /> : <LibraryAddCheckOutlined />} disabled={busy || !preview?.create.length} onClick={assign} sx={{ mt: 2, borderRadius: '12px' }}>Assign form</Button>
        </Box>
        <Box sx={{ p: 2.5, borderRadius: '18px', bgcolor: '#fff', border: '1px solid #e6eaf2' }}>
          <Stack direction="row" alignItems="center" sx={{ mb: 1.5 }}><Typography sx={{ fontWeight: 800, flex: 1 }}>Currently assigned ({fmt(mappings.length)})</Typography>
            {picked.length > 0 && <Button color="error" size="small" startIcon={<Delete />} onClick={() => remove(picked)} disabled={busy}>Remove {picked.length}</Button>}</Stack>
          {!mappings.length && <Typography color="text.secondary">Not assigned to any program yet.</Typography>}
          <Stack spacing={1.5} sx={{ maxHeight: 460, overflowY: 'auto' }}>{byYear.map(([year, list]) => <Box key={year}>
            <Stack direction="row" alignItems="center"><Typography variant="caption" sx={{ fontWeight: 800, color: '#64748b', flex: 1 }}>{year} · {plural(list.length, 'program')}</Typography>
              <Button size="small" onClick={() => setPicked(p => (list.every(x => p.includes(x._id)) ? p.filter(id => !list.some(x => x._id === id)) : [...new Set([...p, ...list.map(x => x._id)])]))}>{list.every(x => picked.includes(x._id)) ? 'Unselect' : 'Select'} all</Button></Stack>
            <Stack direction="row" gap={0.75} flexWrap="wrap">{list.map(x => <Chip key={x._id} label={`${x.program || x.programcode} (${x.programcode})`} onClick={() => setPicked(p => (p.includes(x._id) ? p.filter(i => i !== x._id) : [...p, x._id]))}
              color={picked.includes(x._id) ? 'error' : 'default'} variant={picked.includes(x._id) ? 'filled' : 'outlined'} onDelete={() => remove([x._id])} aria-label={`Assignment ${x.program || x.programcode} ${year}`} />)}</Stack>
          </Box>)}</Stack>
        </Box>
      </Box></FieldTheme>}
    </DialogContent>
  </Dialog>;
}
