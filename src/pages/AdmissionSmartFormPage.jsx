// Smart admission form: tab-by-tab applicant view for Dynamic admission forms.
// Public: /admission-apply-smart?colid=..&formid=..[&level=..][&applicationid=..]
// CRM 2: embedded by Crm2Applications with crmContext (counselor, CRM admin, lead portal) — same contract as the
// older PublicAdmissionApplyTabbedProgramDraftPage, so saving, submitting and payments use the same records.
// Each Next / Save checks the current tab: instant field checks, then the form's validation criteria (AI, scoped to the tab).
import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Alert, Box, Button, Checkbox, Chip, CircularProgress, Dialog, DialogContent, Divider, FormControlLabel, IconButton, InputAdornment, LinearProgress, Link,
  MenuItem, Snackbar, Stack, TextField, Tooltip, Typography
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import {
  AccountCircleOutlined, ArrowBack, ArrowForward, AutoAwesome, CheckCircle, CloudUpload, Delete, Description, Edit, GppGoodOutlined, HomeOutlined, Lock, Login,
  Logout, MailOutline, Payments, PersonOutline, Print, Save, School, Search, Send, Visibility, VisibilityOff, WarningAmberRounded
} from '@mui/icons-material';
import defaultApi from '../api/ep1';
import { FieldTheme, inputScope } from './crm2FieldTheme';
import ApplicantFeePay from './ApplicantFeePay';
import { formYears } from './admissionFormYears';
import { BRAND, BRAND2, tint, FormHero, StepRail } from './AdmissionSmartParts';
import {
  ADDRESS_COLUMNS, ADDRESS_PARTS, DIPLOMA, DIPLOMA_COLUMNS, DIPLOMA_LABELS, DIPLOMA_MEDIUMS, EDUCATION_PANELS, GRADES, MARKS_TYPES, MIN_AGE, RESULT_STATUSES, SAME_ADDRESS, addressInputs, addressText, afterDiploma, calculateAge, copyPermanent, diplomaYears, documentList, documentsFor, fileProblem, groupPages, isAddressBlock, isOther, isPhoto, latestBirthDate, placeBoards, stepLabels, validateCore, validateDocuments, validatePersonal, validateSections
} from './admissionSmartRules';

const blankSubject = () => ({ subject: '', marks: '' });
const todayString = () => new Date().toISOString().slice(0, 10);
const msgOf = (e, fallback) => e?.response?.data?.msg || e?.response?.data?.message || e?.message || fallback;
// The server names the repeated field(s) when the email or mobile is already used in another application.
const duplicateErrors = e => {
  const data = e?.response?.data;
  if (data?.code !== 'DUPLICATE_APPLICANT') return null;
  const text = what => `This ${what} is already used in another application. Log in to continue it, or enter a different one.`;
  const all = { email: text('email'), phone: text('mobile number') }, fields = data.fields?.length ? data.fields : ['email', 'phone'];
  return Object.fromEntries(fields.map(f => [f, all[f]]));
};
const focusFirstError = () => setTimeout(() => { const el = document.querySelector('[data-smart-form] [aria-invalid="true"]'); if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.focus?.(); } }, 60);
const card = { p: { xs: 2, md: 2.75 }, borderRadius: '20px', bgcolor: 'var(--campus-skin-card, #fff)', border: '1px solid #e6eaf2', boxShadow: '0 10px 30px rgba(15,23,42,.04)' };

const newForm = () => ({
  academicyear: '', name: '', email: '', phone: '', username: '', password: '', confirmpassword: '', address: '', pin: '', gender: '', category: '', ews: 'No', ph: 'No', minority: 'No',
  dateofbirth: '', dateofapplication: todayString(), age: '', programtype: '', programapplied: '', programcode: '', country_form: '', state_form: '', district_form: '',
  ...Object.fromEntries(ADDRESS_COLUMNS.map(k => [k, ''])), [SAME_ADDRESS]: 'No', ...Object.fromEntries(DIPLOMA_COLUMNS.map(k => [k, ''])),
  tenthsubjectmarks: [blankSubject()], twelvesubjectmarks: [blankSubject()], documents: [], extraFields: {}
});
const fromApplication = (a = {}) => {
  const f = { ...newForm(), ...a, tenthsubjectmarks: a.tenthsubjectmarks?.length ? a.tenthsubjectmarks : [blankSubject()], twelvesubjectmarks: a.twelvesubjectmarks?.length ? a.twelvesubjectmarks : [blankSubject()], documents: a.documents || [], extraFields: a.extraFields || {} };
  delete f.confirmpassword;
  if (/^not specified$/i.test(f.gender || '')) f.gender = ''; // no longer offered
  for (const c of Object.values(EDUCATION_PANELS)) { if (Number(f[c.marks]) === 0) f[c.marks] = ''; if (f[c.cgpa] === 'NA') f[c.cgpa] = ''; }
  return f;
};

/* ---------- inputs (memoised: a keystroke re-renders only its own field) ---------- */
// A label too long for its box is written above it, on two lines if needed, instead of being cut.
const LongLabel = ({ children, required, error }) => <Typography component="div" aria-hidden sx={{ fontSize: '13px !important', fontWeight: 600, lineHeight: 1.35, mb: 0.75, color: error ? '#d32f2f' : '#475569', overflowWrap: 'anywhere' }}>{children}{required && <Box component="span" sx={{ color: '#d32f2f' }}> *</Box>}</Typography>;
const isLong = label => String(label || '').length > 22;
const Txt = memo(function Txt({ name, label, value, onChange, error, hint, required, type = 'text', multiline, disabled, wrap = false, span = 1, adornment, inputProps }) {
  const above = wrap && isLong(label) && !(multiline && String(label).length < 70);
  return <Box sx={{ gridColumn: { xs: '1 / -1', md: span === 3 ? '1 / -1' : `span ${span}` } }}>
    {above && <LongLabel required={required} error={!!error}>{label}</LongLabel>}
    <TextField fullWidth size="small" name={name} label={above ? undefined : label} required={required} type={type} value={value ?? ''} disabled={disabled} multiline={multiline} minRows={multiline ? 2 : undefined}
      onChange={e => onChange(name, e.target.value)} error={!!error} helperText={error || hint || ' '} InputLabelProps={type === 'date' ? { shrink: true } : undefined}
      InputProps={adornment} inputProps={{ 'aria-label': label, ...inputProps }} />
  </Box>;
});
const Sel = memo(function Sel({ name, label, value, options, onChange, error, hint, required, disabled, blank = !required, span = 1, aria = label }) {
  const above = isLong(label);
  return <Box sx={{ gridColumn: { xs: '1 / -1', md: `span ${span}` } }}>
    {above && <LongLabel required={required} error={!!error}>{label}</LongLabel>}
    <TextField select fullWidth size="small" name={name} label={above ? undefined : label} required={required} value={value ?? ''} disabled={disabled} onChange={e => onChange(name, e.target.value)}
      error={!!error} helperText={error || hint || ' '} SelectProps={{ MenuProps: { PaperProps: { sx: { maxHeight: 320, maxWidth: 'min(560px, calc(100vw - 32px))' } } } }} inputProps={{ 'aria-label': aria }}
      sx={{ '& .MuiSelect-select.MuiSelect-select': { whiteSpace: 'normal', overflowWrap: 'anywhere', height: 'auto', lineHeight: 1.4 } }}>
      {blank && <MenuItem value=""><em>Not selected</em></MenuItem>}
      {options.map(o => <MenuItem key={o} value={o} sx={{ whiteSpace: 'normal', overflowWrap: 'anywhere' }}>{o}</MenuItem>)}
    </TextField>
  </Box>;
});
const Grid3 = ({ children }) => <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' }, columnGap: 2, rowGap: 0.5, alignItems: 'end' }}>{children}</Box>;
const Section = ({ icon: Icon = Description, title, subtitle, children, tone = BRAND }) => <Box sx={card}>
  <Stack direction="row" gap={1.25} alignItems="center" sx={{ mb: 2 }}>
    <Box sx={{ width: 38, height: 38, borderRadius: '12px', display: 'grid', placeItems: 'center', bgcolor: tint(tone, 0.1), color: tone }}><Icon fontSize="small" /></Box>
    <Box><Typography component="div" sx={{ fontWeight: 800, fontSize: '16px !important', color: 'var(--campus-skin-text, inherit)' }}>{title}</Typography>{subtitle && <Typography component="div" sx={{ fontSize: '12.5px !important', color: '#64748b' }}>{subtitle}</Typography>}</Box>
  </Stack>
  {children}
</Box>;

function AiPanel({ result, busy }) {
  if (busy) return <Alert icon={<CircularProgress size={18} />} severity="info" sx={{ borderRadius: '14px' }}>Checking this step against the admission criteria…</Alert>;
  if (!result || result.skipped) return null;
  if (result.error) return <Alert severity="info" sx={{ borderRadius: '14px' }}>Criteria check could not run right now ({result.error}). You can continue; it runs again on submit.</Alert>;
  if (!result.mandatory.length && !result.other.length) return <Alert icon={<GppGoodOutlined />} severity="success" sx={{ borderRadius: '14px' }}>This step meets the admission criteria.</Alert>;
  return <Stack spacing={1}>
    {result.mandatory.length > 0 && <Alert severity="error" icon={<GppGoodOutlined />} sx={{ borderRadius: '14px' }}><b>Must be fixed before you continue</b>
      <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>{result.mandatory.map((i, n) => <li key={n}>{i.field ? <b>{i.field}: </b> : null}{i.comment || 'Does not meet the criteria'}</li>)}</ul></Alert>}
    {result.other.length > 0 && <Alert severity="warning" icon={<WarningAmberRounded />} sx={{ borderRadius: '14px' }}><b>Please check</b>
      <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>{result.other.map((i, n) => <li key={n}>{i.field ? <b>{i.field}: </b> : null}{i.comment || 'Please review'}</li>)}</ul></Alert>}
  </Stack>;
}

/* ---------- page ---------- */
export default function AdmissionSmartFormPage({ crmContext = null }) {
  const location = useLocation();
  const query = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const crm = !!crmContext;
  const colid = crmContext?.colid || query.get('colid');
  const formid = crmContext?.application?.formid || query.get('formid') || 'default';
  const levelParam = query.get('level') || '';
  const idParam = crmContext?.application?._id || query.get('applicationid') || '';
  const api = useMemo(() => (crmContext ? {
    get: (url, options) => (url === '/admission-dynamic/application'
      ? (crmContext.api || defaultApi).get(`${crmContext.endpoint || '/api/v2/crm2/applications'}/application`, { ...options, params: { ...options?.params, ...crmContext.scope } })
      : defaultApi.get(url, options)),
    post: (url, data, options) => (['/admission-dynamic/applications-draft-save', '/admission-dynamic/applications-draft-submit'].includes(url)
      ? (crmContext.api || defaultApi).post(`${crmContext.endpoint || '/api/v2/crm2/applications'}/save`, { ...data, ...crmContext.scope, submit: url.endsWith('-submit') }, options)
      : defaultApi.post(url, data, options))
  } : defaultApi), [crmContext]);

  const [meta, setMeta] = useState({ institution: null, form: null, fields: [], address: [], boards: [], documents: [], criteria: null, loaded: false });
  const [form, setForm] = useState(newForm);
  const [appId, setAppId] = useState('');
  const [editable, setEditable] = useState(true);
  const [loadingApp, setLoadingApp] = useState(!!idParam);
  const [active, setActive] = useState(0);
  const [errors, setErrors] = useState({});
  const [stepState, setStepState] = useState({});
  const [ai, setAi] = useState({});
  const [aiBusy, setAiBusy] = useState(false);
  const [busy, setBusy] = useState('');
  const [toast, setToast] = useState(null);
  const [declared, setDeclared] = useState(false);
  const [submitted, setSubmitted] = useState(null);
  const [loginOpen, setLoginOpen] = useState(false);
  const [programs, setPrograms] = useState({ groups: [], loading: false });
  const formRef = useRef(form); formRef.current = form;
  const { years, defaultYear } = useMemo(() => formYears(meta.form), [meta.form]);
  // A form that offers only its linked programs shows all of them, whatever their level.
  const linkedOnly = meta.form?.programchoice === 'Linked';
  const level = linkedOnly ? '' : levelParam || meta.form?.level || '';

  /* load form definition and masters */
  useEffect(() => {
    if (!colid) return undefined;
    let live = true;
    const safe = p => p.then(r => r.data).catch(() => null);
    Promise.all([
      safe(api.get(`/vins?colid=${colid}`)), safe(api.get(`/admission-dynamic/form?colid=${colid}&formid=${encodeURIComponent(formid)}`)),
      safe(api.get(`/admission-dynamic/fields?colid=${colid}&formid=${encodeURIComponent(formid)}`)),
      safe(api.get('/admission-address-configuration', { params: { colid, isactive: 'Yes' } })), safe(api.get('/admission-board-configuration', { params: { colid, isactive: 'Yes' } })),
      safe(api.get('/admission-validation-criteria', { params: { colid, formid } })), safe(api.get('/admission-form-documents', { params: { colid, formid, status: 'Active' } }))
    ]).then(([institution, formDef, fields, address, boards, criteria, documents]) => {
      if (!live) return;
      const crit = (Array.isArray(criteria) ? criteria : []).find(c => c.formid === formid) || (Array.isArray(criteria) ? criteria[0] : null);
      setMeta({ institution, form: formDef, fields: Array.isArray(fields) ? fields : [], address: Array.isArray(address) ? address : [], boards: Array.isArray(boards) ? boards : [], documents: Array.isArray(documents?.data) ? documents.data : [], criteria: crit && (crit.mandatorycriteria || crit.validationcriteria) ? crit : null, loaded: true });
    });
    return () => { live = false; };
  }, [api, colid, formid]);

  /* only the years set for this form are offered; an earlier draft for another year must choose again */
  useEffect(() => {
    if (crm || !meta.loaded || !editable || submitted || years.includes(form.academicyear)) return;
    if (form.academicyear) setToast({ severity: 'warning', text: `Applications for ${form.academicyear} are no longer open on this form. Please choose your program for ${defaultYear}.` });
    setForm(f => ({ ...f, academicyear: defaultYear, programtype: '', programapplied: '', programcode: '' }));
  }, [crm, meta.loaded, editable, submitted, years, defaultYear, form.academicyear]);

  /* programs for the chosen year (public only) */
  useEffect(() => {
    if (crm || !colid || !form.academicyear) return undefined;
    let live = true;
    const lv = level ? `&level=${encodeURIComponent(level)}` : '';
    setPrograms(p => ({ ...p, loading: true }));
    (async () => {
      try {
        const types = (await api.get(`/admission-dynamic/program-types?colid=${colid}&formid=${encodeURIComponent(formid)}&year=${encodeURIComponent(form.academicyear)}${lv}`)).data || [];
        const groups = await Promise.all(types.map(async type => ({ type, items: ((await api.get(`/admission-dynamic/programs?colid=${colid}&formid=${encodeURIComponent(formid)}&year=${encodeURIComponent(form.academicyear)}&type=${encodeURIComponent(type)}${lv}`)).data || [])
          .map(p => ({ program: p.program || p.name || '', programcode: p.programcode || '', order: Number(p.Order ?? p.order ?? 0) || 0 })).sort((a, b) => a.order - b.order || a.program.localeCompare(b.program)) })));
        if (live) setPrograms({ groups: groups.filter(g => g.items.length), loading: false });
      } catch { if (live) setPrograms({ groups: [], loading: false }); }
    })();
    return () => { live = false; };
  }, [api, colid, formid, crm, form.academicyear, level]);

  /* steps */
  const pages = useMemo(() => groupPages(meta.fields), [meta.fields]);
  const steps = useMemo(() => [
    { key: 'core', kind: 'core', label: crm ? 'Program' : 'Program & account', icon: School },
    { key: 'personal', kind: 'personal', label: 'About you', icon: PersonOutline },
    ...pages.map(p => ({ key: `page:${p.page}`, kind: 'page', label: p.page, sections: p.sections, icon: Description })),
    { key: 'documents', kind: 'documents', label: 'Documents', icon: CloudUpload },
    { key: 'review', kind: 'review', label: 'Review & submit', icon: Send }
  ], [crm, pages]);
  const step = steps[Math.min(active, steps.length - 1)];

  const documents = useMemo(() => documentList(meta.documents), [meta.documents]);
  const validateStep = useCallback((s, f = formRef.current) => {
    if (s.kind === 'core') return validateCore(f, { crm, needPassword: !crm && !f._id });
    if (s.kind === 'personal') return validatePersonal(f);
    if (s.kind === 'page') return validateSections(s.sections, f);
    if (s.kind === 'documents') return validateDocuments(documents, f);
    return {};
  }, [crm, documents]);

  /* field updates */
  const clearError = useCallback(key => setErrors(prev => { if (!prev[key]) return prev; const n = { ...prev }; delete n[key]; return n; }), []);
  const setField = useCallback((name, value) => {
    setForm(prev => {
      const next = { ...prev, [name]: value };
      if (name === 'dateofbirth' || name === 'dateofapplication') next.age = calculateAge(next.dateofbirth, next.dateofapplication);
      if (name === 'academicyear') Object.assign(next, { programtype: '', programapplied: '', programcode: '' });
      if (name === 'country_form') Object.assign(next, { state_form: '', district_form: '' });
      if (name === 'state_form') next.district_form = '';
      for (const c of Object.values(EDUCATION_PANELS)) {
        if (name === c.result && value === 'Awaited') Object.assign(next, { [c.inst]: '', [c.type]: '', [c.marks]: '', [c.cgpa]: '' });
        if (name === c.type) { next[c.marks] = ''; next[c.cgpa] = ''; }
      }
      return copyPermanent(afterDiploma(next, name));
    });
    clearError(name);
    if (name === 'diploma_score_type' || name === 'diploma_result_status') ['diploma_score_type', 'diploma_score', 'diploma_year'].forEach(clearError);
    if (name === SAME_ADDRESS) Object.values(ADDRESS_PARTS.correspondence).forEach(clearError);
  }, [clearError]);
  const setExtra = useCallback((name, value) => {
    const key = name.slice(2);
    setForm(prev => ({ ...prev, extraFields: { ...(prev.extraFields || {}), [key]: value } }));
    clearError(name);
  }, [clearError]);
  const pickProgram = useCallback((group, item) => { setForm(prev => ({ ...prev, programtype: group, programapplied: item.program, programcode: item.programcode })); clearError('programcode'); }, [clearError]);

  /* load application (CRM, payment return, login) */
  const openApplication = useCallback(async (app, { viaLogin } = {}) => {
    const canEdit = app.applicationstatus === 'Draft' || (crmContext?.allowSubmitted && app.applicationstatus === 'Applied');
    setAppId(String(app._id || ''));
    setForm(fromApplication(app));
    setEditable(canEdit);
    setErrors({}); setStepState({}); setAi({});
    if (!canEdit || (app.applicationstatus === 'Applied' && !crmContext)) {
      setSubmitted({ app });
    } else if (viaLogin) setToast({ severity: 'success', text: 'Welcome back! Your application is loaded — carry on where you left off.' });
  }, [crmContext]);

  useEffect(() => {
    if (!colid || !idParam) return undefined;
    let live = true;
    (async () => {
      try {
        const r = await api.get('/admission-dynamic/application', { params: { colid, id: idParam } });
        if (!live) return;
        const app = r.data;
        if (!crm && app?.applicationstatus === 'Draft') { setForm(f => ({ ...f, username: app.email || '' })); setLoginOpen(true); }
        else if (app) await openApplication(app);
      } catch (e) { if (live) setToast({ severity: 'error', text: msgOf(e, 'Unable to load the application') }); }
      finally { if (live) setLoadingApp(false); }
    })();
    return () => { live = false; };
  }, [api, colid, crm, idParam, openApplication]);

  /* payload + save */
  const payload = useCallback((status, extra = {}) => {
    const f = formRef.current, out = { ...f, ...extra };
    delete out.confirmpassword;
    for (const c of Object.values(EDUCATION_PANELS)) { out[c.marks] = Number(out[c.marks] || 0); if (!out[c.cgpa]) out[c.cgpa] = out[c.type] === 'Percentage' || !out[c.type] ? 'NA' : out[c.cgpa]; }
    Object.assign(out, {
      id: appId || undefined, colid, formid, smartform: true, applicationstatus: status, tenthmarks: 0, twelvemarks: 0, externaltheorymarks: 0, englishmarks: 0,
      tenthsubjectmarks: (f.tenthsubjectmarks || []).filter(r => r.subject), twelvesubjectmarks: (f.twelvesubjectmarks || []).filter(r => r.subject),
      twelvesubjects: (f.twelvesubjectmarks || []).filter(r => r.subject).map(r => r.subject).join(', ')
    });
    if (crm) delete out.password; else out.username = String(f.username || f.email || '').trim();
    return out;
  }, [appId, colid, crm, formid]);

  /* a repeated email or mobile: back to the first step with the field marked */
  const showSaveError = useCallback((e, fallback) => {
    const dup = duplicateErrors(e);
    if (dup) { setErrors(prev => ({ ...prev, ...dup })); setStepState(prev => ({ ...prev, core: 'error' })); setActive(0); focusFirstError(); }
    setToast({ severity: 'error', text: msgOf(e, fallback) });
  }, []);
  const submittedAlready = form.applicationstatus === 'Applied';
  const saveDraft = useCallback(async ({ quiet } = {}) => {
    const f = formRef.current;
    if (!editable) return null;
    const core = validateCore(f, { crm, needPassword: !crm && !f._id });
    const blocking = ['name', 'email', 'phone', 'password', 'confirmpassword'].filter(k => core[k]);
    if (blocking.length) {
      setErrors(prev => ({ ...prev, ...Object.fromEntries(blocking.map(k => [k, core[k]])) }));
      if (!quiet) { setToast({ severity: 'warning', text: crm ? 'Name, email and phone are needed to save.' : 'To save, first fill in your name, email, mobile and a password on the first step.' }); setActive(0); }
      return null;
    }
    setBusy('save');
    try {
      const r = await api.post('/admission-dynamic/applications-draft-save', payload('Draft'));
      const saved = r.data;
      setAppId(String(saved._id || ''));
      setForm(prev => ({ ...prev, _id: saved._id, applicationid: saved.applicationid, applicationnumber: saved.applicationnumber, applicationstatus: saved.applicationstatus, confirmpassword: undefined }));
      return saved;
    } catch (e) { showSaveError(e, 'Unable to save. Please try again.'); return null; }
    finally { setBusy(''); }
  }, [api, crm, editable, payload, showSaveError]);

  /* criteria (AI) check for one step */
  const criteriaCheck = useCallback(async (s, { scoped = true } = {}) => {
    if (!meta.criteria) return { skipped: true, mandatory: [], other: [] };
    const f = formRef.current;
    const sig = JSON.stringify(s.kind === 'page' ? [s.key, s.sections.map(x => x.fields.map(fl => (EDUCATION_PANELS[fl.type] ? Object.values(EDUCATION_PANELS[fl.type]).map(k => f[k]) : fl.type === DIPLOMA ? DIPLOMA_COLUMNS.map(k => f[k]) : isAddressBlock(fl.type) ? ADDRESS_COLUMNS.map(k => f[k]) : fl.type === 'addresspanel' ? [f.country_form, f.state_form, f.district_form] : f.extraFields?.[fl.fieldname])))] : s.kind === 'documents' ? f.documents : payload('Draft'));
    // Only passes are reused; a failed or errored check always runs again so a wrong verdict never traps the applicant.
    if (scoped && ai[s.key]?.sig === sig && !ai[s.key].error && !ai[s.key].mandatory.length) return ai[s.key];
    setAiBusy(true);
    try {
      const r = await defaultApi.post('/admission-dynamic/validate-application-ai', { ...payload('Draft'), colid, formid, ...(scoped ? { validationscope: { tab: s.label, fields: stepLabels(s), documents: s.kind === 'documents' } } : {}) });
      const issues = (r.data?.criteriaissues || []).filter(i => /^fail$/i.test(String(i.status || '')));
      const result = { sig, skipped: !!r.data?.skipped, mandatory: issues.filter(i => /mandatory/i.test(String(i.criteriaType || i.type || ''))), other: issues.filter(i => !/mandatory/i.test(String(i.criteriaType || i.type || ''))), status: r.data?.validationstatus, comments: r.data?.validationcomments, mandatoryFailed: !!r.data?.mandatoryFailed };
      if (scoped) setAi(prev => ({ ...prev, [s.key]: result }));
      return result;
    } catch (e) {
      const result = { sig: '', error: msgOf(e, 'service unavailable'), mandatory: [], other: [] };
      if (scoped) setAi(prev => ({ ...prev, [s.key]: result }));
      return result;
    } finally { setAiBusy(false); }
  }, [ai, colid, formid, meta.criteria, payload]);

  const markStep = (key, state) => setStepState(prev => (prev[key] === state ? prev : { ...prev, [key]: state }));

  const checkStep = useCallback(async s => {
    const errs = validateStep(s);
    setErrors(prev => ({ ...prev, ...errs }));
    if (Object.keys(errs).length) { markStep(s.key, 'error'); return { errs, crit: null }; }
    const crit = s.kind === 'review' ? null : await criteriaCheck(s);
    markStep(s.key, crit?.mandatory?.length ? 'error' : crit?.other?.length ? 'warn' : 'done');
    return { errs, crit };
  }, [criteriaCheck, validateStep]);

  const goNext = async () => {
    const { errs, crit } = await checkStep(step);
    const count = Object.keys(errs).length;
    if (count) { setToast({ severity: 'error', text: `${count === 1 ? '1 field needs' : `${count} fields need`} your attention on this step.` }); focusFirstError(); return; }
    if (crit?.mandatory?.length) { setToast({ severity: 'error', text: 'This step does not meet a mandatory admission criterion yet. See the notes above.' }); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    // Not saved (repeated email or mobile, or no connection): stay on this step.
    if (editable && !await saveDraft({ quiet: true })) return;
    setActive(i => Math.min(i + 1, steps.length - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  // Saves what is filled in so far, on any step, without the criteria check. Next and Submit still check everything.
  const saveAsDraft = async () => {
    if (!await saveDraft()) return;
    const left = Object.keys(validateStep(step, formRef.current)).length;
    setToast({ severity: 'success', text: `Draft saved.${left ? ` ${left === 1 ? '1 field' : `${left} fields`} on this step still to fill in before you submit.` : ''}${crm ? '' : ' Log in any time with your email and password to continue.'}` });
  };
  const saveNow = async () => {
    const { errs, crit } = await checkStep(step);
    const saved = await saveDraft();
    if (!saved) return;
    const count = Object.keys(errs).length, issues = (crit?.mandatory?.length || 0) + (crit?.other?.length || 0);
    setToast(count || issues
      ? { severity: 'warning', text: `Saved. ${count ? `${count} field${count > 1 ? 's' : ''}` : ''}${count && issues ? ' and ' : ''}${issues ? `${issues} criteria note${issues > 1 ? 's' : ''}` : ''} on this step still need attention.` }
      : { severity: 'success', text: crm ? 'Application saved.' : 'Saved. You can log in any time with your email and password to continue.' });
    if (count) focusFirstError();
  };
  // The step list follows the same rule as Next: the first step must be complete and saved before any later step opens.
  const pickRef = useRef(null);
  pickRef.current = async i => {
    if (busy || aiBusy) return;
    if (i > active && editable && step.kind === 'core') {
      const errs = validateStep(step), count = Object.keys(errs).length;
      if (count) { setErrors(prev => ({ ...prev, ...errs })); markStep(step.key, 'error'); setToast({ severity: 'error', text: `Please complete “${step.label}” first.` }); focusFirstError(); return; }
      if (!await saveDraft({ quiet: true })) return;
    }
    setActive(i); window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const pickStep = useCallback(i => pickRef.current(i), []);

  const submit = async () => {
    for (let i = 0; i < steps.length - 1; i += 1) {
      const errs = validateStep(steps[i]);
      if (Object.keys(errs).length) { setErrors(prev => ({ ...prev, ...errs })); markStep(steps[i].key, 'error'); setActive(i); setToast({ severity: 'error', text: `Please complete “${steps[i].label}” first.` }); focusFirstError(); return; }
      markStep(steps[i].key, stepState[steps[i].key] === 'warn' ? 'warn' : 'done');
    }
    if (!declared) { setToast({ severity: 'warning', text: 'Please tick the declaration to submit.' }); return; }
    const full = await criteriaCheck(step, { scoped: false });
    setAi(prev => ({ ...prev, review: full }));
    if (full.mandatory.length || full.mandatoryFailed) {
      for (const issue of full.mandatory) { const at = steps.findIndex(s => s.label.toLowerCase() === String(issue.tab || '').toLowerCase()); if (at >= 0) markStep(steps[at].key, 'error'); }
      setToast({ severity: 'error', text: 'Your application does not meet a mandatory admission criterion. Please correct it and submit again.' });
      return;
    }
    setBusy('submit');
    try {
      const draft = appId ? { _id: appId } : await api.post('/admission-dynamic/applications-draft-save', payload('Draft')).then(r => r.data);
      const extra = full.skipped || full.error ? {} : { validationstatus: full.status || 'Pass', validationcomments: full.comments || '' };
      const r = await api.post('/admission-dynamic/applications-draft-submit', { ...payload('Applied', extra), id: draft?._id || appId });
      const app = r.data;
      setAppId(String(app._id || ''));
      setForm(fromApplication(app));
      setEditable(!!crmContext?.allowSubmitted);
      setSubmitted({ app, justSubmitted: true });
    } catch (e) { showSaveError(e, 'Unable to submit the application. Please try again.'); }
    finally { setBusy(''); }
  };

  /* CRM dialog close asks us to save */
  useEffect(() => {
    if (!crmContext?.saveRef) return undefined;
    crmContext.saveRef.current = async () => {
      if (busy) return false;
      if (loadingApp || !formRef.current._id || !editable || submitted) return true;
      return Boolean(await saveDraft({ quiet: true }));
    };
    return () => { crmContext.saveRef.current = null; };
  });

  /* ---------- render ---------- */
  const hero = <FormHero institution={meta.institution} form={meta.form} applicationNo={appId} status={form.applicationstatus} compact={crm} />;
  const stepsView = useMemo(() => steps.map(s => ({ key: s.key, label: s.label, state: stepState[s.key] || 'todo', hint: stepState[s.key] === 'error' ? 'Needs attention' : stepState[s.key] === 'warn' ? 'Check the notes' : stepState[s.key] === 'done' ? 'Complete' : s.kind === 'review' ? 'Final check' : '' })), [stepState, steps]);
  const progress = Math.round((steps.filter(s => s.kind !== 'review' && stepState[s.key] === 'done').length / Math.max(1, steps.length - 1)) * 100);

  if (!colid) return <Box sx={{ maxWidth: 680, mx: 'auto', p: 3 }}><Alert severity="error">This admission link is incomplete: the institution id is missing.</Alert></Box>;
  if (!meta.loaded || loadingApp) return <Box sx={{ maxWidth: 1180, mx: 'auto', p: { xs: 0, md: 3 } }}>{hero}<LinearProgress sx={{ mt: 2, borderRadius: 2 }} /><Typography sx={{ mt: 2, textAlign: 'center', color: '#64748b' }}>Loading your application…</Typography></Box>;

  return <FieldTheme><Box data-smart-form sx={{ ...inputScope, bgcolor: crm ? 'transparent' : 'var(--campus-skin-page, #f4f6fb)', minHeight: crm ? 0 : '100vh', pb: 6 }}>
    <Box sx={{ maxWidth: 1240, mx: 'auto', px: { xs: 0, md: 3 }, pt: { xs: 0, md: crm ? 0 : 3 } }}>
      {hero}
      {submitted
        ? <SuccessView data={submitted} form={form} meta={meta} colid={colid} crm={crm} canEdit={!!crmContext?.allowSubmitted}
          onEdit={() => { setSubmitted(null); setActive(0); }} onRestart={() => { setSubmitted(null); setForm(newForm()); setAppId(''); setEditable(true); setStepState({}); setAi({}); setActive(0); setDeclared(false); }} />
        : <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: '270px minmax(0, 1fr)' }, gap: { xs: 2, md: 3 }, mt: { xs: 2, md: 3 }, px: { xs: 1.5, md: 0 } }}>
          <Box sx={{ position: { md: 'sticky' }, top: 16, alignSelf: 'start' }}>
            <StepRail steps={stepsView} active={active} onPick={pickStep} progress={progress} />
            {!crm && !appId && <Button fullWidth startIcon={<Login />} onClick={() => setLoginOpen(true)} sx={{ mt: 1.5, borderRadius: '14px', py: 1.1, bgcolor: '#fff', border: '1px solid #e6eaf2' }}>Already started? Log in</Button>}
            {!crm && appId && <Typography component="div" sx={{ mt: 1.5, fontSize: '12.5px !important', color: '#64748b', textAlign: 'center' }}><Lock sx={{ fontSize: 14, verticalAlign: 'middle', mr: 0.5 }} />Log in later with <b>{form.username || form.email}</b> and your password.</Typography>}
          </Box>
          <Stack spacing={2.25} sx={{ minWidth: 0 }}>
            <Stack direction="row" alignItems="center" gap={1.5}>
              <Box sx={{ width: 46, height: 46, borderRadius: '15px', display: 'grid', placeItems: 'center', color: '#fff', background: `linear-gradient(135deg, ${BRAND}, ${BRAND2})`, boxShadow: `0 10px 24px ${tint(BRAND, 0.35)}` }}>{React.createElement(step.icon, {})}</Box>
              <Box sx={{ flex: 1 }}><Typography component="div" sx={{ fontSize: '12px !important', color: '#64748b', fontWeight: 700, letterSpacing: 0.6, textTransform: 'uppercase' }}>Step {active + 1} of {steps.length}</Typography>
                <Typography component="div" sx={{ fontSize: '22px !important', fontWeight: 800, color: 'var(--campus-skin-text, inherit)' }}>{step.label}</Typography></Box>
              {meta.criteria && step.kind !== 'review' && <Tooltip title="Each step is checked against this form's admission criteria when you press Next"><Chip icon={<AutoAwesome />} label="Smart checks on" sx={{ fontWeight: 700, bgcolor: tint(BRAND, 0.08), color: BRAND }} /></Tooltip>}
            </Stack>
            {!editable && <Alert severity="info" sx={{ borderRadius: '14px' }}>This application has been submitted and can no longer be changed.</Alert>}
            <AiPanel result={ai[step.key]} busy={aiBusy} />

            {step.kind === 'core' && <CoreStep years={years} form={form} errors={errors} crm={crm} programs={programs} onField={setField} onPick={pickProgram} disabled={!editable} isNew={!form._id} onLogin={() => setLoginOpen(true)} />}
            {step.kind === 'personal' && <PersonalStep form={form} errors={errors} onField={setField} disabled={!editable} />}
            {step.kind === 'page' && placeBoards(step.sections).map(s => <Section key={s.section} title={s.section} icon={Description}>
              <Grid3>{s.items.map(({ field: f, year, board }) => <CustomField key={`${f._id || f.fieldname}${board ? '-board' : ''}`} field={f} year={year} board={board} form={form} errors={errors} aiIssues={ai[step.key]} onField={setField} onExtra={setExtra} meta={meta} disabled={!editable} />)}</Grid3>
            </Section>)}
            {step.kind === 'documents' && <DocumentsStep list={documents} errors={errors} clearError={clearError} form={form} setForm={setForm} colid={colid} formid={formid} disabled={!editable} onMessage={setToast} />}
            {step.kind === 'review' && <ReviewStep steps={steps} form={form} meta={meta} stepState={stepState} onEdit={pickStep} declared={declared} setDeclared={setDeclared} />}

            <Box sx={{ ...card, p: 1.5, position: 'sticky', bottom: 12, zIndex: 3, display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap', boxShadow: '0 18px 40px rgba(15,23,42,.12)' }}>
              <Button startIcon={<ArrowBack />} disabled={active === 0 || !!busy} onClick={() => pickStep(active - 1)} sx={{ borderRadius: '12px' }}>Back</Button>
              <Box sx={{ flex: 1 }} />
              {editable && <Button variant="outlined" startIcon={busy === 'save' ? <CircularProgress size={16} /> : <Save />} disabled={!!busy || aiBusy} onClick={submittedAlready ? saveNow : saveAsDraft} sx={{ borderRadius: '12px' }}>{submittedAlready ? 'Save' : 'Save as draft'}</Button>}
              {step.kind !== 'review'
                ? <Button variant="contained" endIcon={aiBusy ? <CircularProgress size={16} color="inherit" /> : <ArrowForward />} disabled={!!busy || aiBusy} onClick={goNext} sx={{ borderRadius: '12px', px: 3, background: `linear-gradient(90deg, ${BRAND}, ${BRAND2})` }}>Next</Button>
                : editable && (form.applicationstatus === 'Applied'
                  ? <Button variant="contained" startIcon={<Payments />} disabled={!!busy} onClick={async () => { const s = await saveDraft(); if (s) setSubmitted({ app: s }); }} sx={{ borderRadius: '12px', px: 3 }}>Save & view payments</Button>
                  : <Button variant="contained" color="success" startIcon={busy === 'submit' || aiBusy ? <CircularProgress size={16} color="inherit" /> : <Send />} disabled={!!busy || aiBusy} onClick={submit} sx={{ borderRadius: '12px', px: 3 }}>Submit application</Button>)}
            </Box>
          </Stack>
        </Box>}
    </Box>
    {!crm && <LoginDialog open={loginOpen} onClose={() => setLoginOpen(false)} colid={colid} formid={formid} initial={form.username || form.email} onLoggedIn={app => { setLoginOpen(false); openApplication(app, { viaLogin: true }); }} />}
    <Snackbar open={!!toast} autoHideDuration={6500} onClose={(_, reason) => { if (reason !== 'clickaway') setToast(null); }} anchorOrigin={{ vertical: 'top', horizontal: 'center' }}>
      {toast ? <Alert variant="filled" severity={toast.severity} onClose={() => setToast(null)} sx={{ borderRadius: '12px' }}>{toast.text}</Alert> : <span />}
    </Snackbar>
  </Box></FieldTheme>;
}

/* ---------- steps ---------- */
function CoreStep({ years, form, errors, crm, programs, onField, onPick, disabled, isNew, onLogin }) {
  const [search, setSearch] = useState('');
  const [showPw, setShowPw] = useState(false);
  const total = programs.groups.reduce((t, g) => t + g.items.length, 0);
  const q = search.trim().toLowerCase();
  return <>
    <Section icon={School} title={crm ? 'Program' : 'Choose your program'} subtitle={crm ? 'Chosen when the application was created' : 'Pick the academic year, then the program you are applying for'}>
      {crm ? <Grid3><Txt name="academicyear" label="Academic year" value={form.academicyear} onChange={onField} disabled /><Txt name="programapplied" label="Program" value={form.programapplied} onChange={onField} disabled span={2} /></Grid3>
        : <>
          <Stack direction={{ xs: 'column', sm: 'row' }} gap={2} sx={{ mb: 1 }}>
            <Box sx={{ width: { sm: 220 } }}><Sel name="academicyear" label="Academic year" required value={form.academicyear} options={disabled && form.academicyear ? [form.academicyear] : years} onChange={onField} error={errors.academicyear} disabled={disabled} span={3} /></Box>
            {total > 8 && <TextField size="small" placeholder="Search programs" value={search} onChange={e => setSearch(e.target.value)} sx={{ flex: 1 }} inputProps={{ 'aria-label': 'Search programs' }} InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment> }} />}
          </Stack>
          {programs.loading && <LinearProgress sx={{ mb: 1, borderRadius: 2 }} />}
          {!programs.loading && form.programcode && !programs.groups.some(g => g.items.some(i => i.programcode === form.programcode)) && <Alert severity="info" sx={{ mb: 1.5, borderRadius: '12px' }}>Your program: <b>{form.programapplied || form.programcode}</b>. It is not in the list below any more, but you can still complete this application.</Alert>}
          {!programs.loading && !total && <Alert severity="warning" sx={{ borderRadius: '12px' }}>No programs are open for {form.academicyear} yet.</Alert>}
          {errors.programcode && <Typography role="alert" sx={{ color: '#dc2626', fontWeight: 600, mb: 1, fontSize: '13px !important' }}>{errors.programcode}</Typography>}
          <Stack spacing={2} role="radiogroup" aria-label="Program">
            {programs.groups.map(g => {
              const items = g.items.filter(i => !q || `${i.program} ${i.programcode}`.toLowerCase().includes(q));
              if (!items.length) return null;
              return <Box key={g.type}>
                <Typography component="div" sx={{ fontSize: '12px !important', fontWeight: 800, color: '#64748b', letterSpacing: 0.6, textTransform: 'uppercase', mb: 1 }}>{g.type}</Typography>
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' }, gap: 1.25 }}>
                  {items.map(i => {
                    const on = form.programcode === i.programcode;
                    return <Box key={i.programcode || i.program} role="radio" aria-checked={on} tabIndex={0} onClick={() => !disabled && onPick(g.type, i)} onKeyDown={e => { if ((e.key === 'Enter' || e.key === ' ') && !disabled) { e.preventDefault(); onPick(g.type, i); } }}
                      sx={{ p: 1.5, borderRadius: '14px', cursor: disabled ? 'default' : 'pointer', border: '1.5px solid', borderColor: on ? BRAND : '#e6eaf2', bgcolor: on ? tint(BRAND, 0.06) : '#fff', boxShadow: on ? `0 0 0 4px ${tint(BRAND, 0.12)}` : 'none', display: 'flex', gap: 1.25, alignItems: 'center', transition: 'all .15s', '&:hover': disabled ? {} : { borderColor: tint(BRAND, 0.6) } }}>
                      <Box sx={{ width: 20, height: 20, borderRadius: '50%', border: `2px solid ${on ? BRAND : '#cbd5e1'}`, display: 'grid', placeItems: 'center', flexShrink: 0 }}>{on && <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: BRAND }} />}</Box>
                      <Box sx={{ minWidth: 0 }}><Typography component="div" sx={{ fontWeight: 700, fontSize: '14px !important' }}>{i.program}</Typography><Typography component="div" sx={{ fontSize: '12px !important', color: '#64748b' }}>{i.programcode}</Typography></Box>
                    </Box>;
                  })}
                </Box>
              </Box>;
            })}
          </Stack>
        </>}
    </Section>
    <Section icon={AccountCircleOutlined} title="Your contact details" subtitle="We send updates about your application here">
      <Grid3>
        <Txt name="name" label="Full name (as on marksheet)" required value={form.name} onChange={onField} error={errors.name} disabled={disabled} />
        <Txt name="email" label="Email" required type="email" value={form.email} onChange={onField} error={errors.email} disabled={disabled} />
        <Txt name="phone" label="Mobile number" required value={form.phone} onChange={onField} error={errors.phone} disabled={disabled} inputProps={{ inputMode: 'tel' }} />
      </Grid3>
    </Section>
    {!crm && <Section icon={Lock} title={isNew ? 'Create your login' : 'Your login'} subtitle={isNew ? 'Use your email (or mobile) and this password to come back and finish later' : 'Use these to log in and continue later'} tone="var(--campus-skin-main, #0d9488)">
      {isNew && <Alert severity="info" icon={<Login />} sx={{ mb: 2, borderRadius: '12px' }} action={<Button size="small" onClick={onLogin}>Log in</Button>}>Started an application before? Log in instead of filling it again.</Alert>}
      <Grid3>
        <Txt name="username" label="Username" value={form.username} onChange={onField} hint={`Leave blank to use your email${form.email ? ` (${form.email})` : ''}`} disabled={disabled} />
        <Txt name="password" label="Password" required={isNew} type={showPw ? 'text' : 'password'} value={form.password} onChange={onField} error={errors.password} hint="At least 6 characters" disabled={disabled}
          adornment={{ endAdornment: <InputAdornment position="end"><IconButton size="small" onClick={() => setShowPw(v => !v)} aria-label={showPw ? 'Hide password' : 'Show password'}>{showPw ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}</IconButton></InputAdornment> }} />
        {isNew && <Txt name="confirmpassword" label="Confirm password" required type={showPw ? 'text' : 'password'} value={form.confirmpassword} onChange={onField} error={errors.confirmpassword} disabled={disabled} />}
      </Grid3>
    </Section>}
  </>;
}

function PersonalStep({ form, errors, onField, disabled }) {
  // Only personal details here. Address, marks and anything else come from the form's own pages.
  return <>
    <Section icon={PersonOutline} title="Personal details">
      <Grid3>
        <Sel name="gender" label="Gender" value={form.gender} options={['Male', 'Female']} blank={false} onChange={onField} disabled={disabled} />
        <Txt name="dateofbirth" label="Date of birth" required type="date" value={form.dateofbirth} onChange={onField} error={errors.dateofbirth} hint={form.age !== '' && form.age !== undefined && form.age !== null ? `Age ${form.age}` : `At least ${MIN_AGE} years old`} disabled={disabled} inputProps={{ max: latestBirthDate() }} />
        <Txt name="dateofapplication" label="Date of application" type="date" value={form.dateofapplication} onChange={onField} disabled={disabled} />
        <Sel name="category" label="Category" value={form.category} options={['General', 'SC', 'ST', 'OBC']} onChange={onField} disabled={disabled} />
        <Sel name="ews" label="EWS" required value={form.ews || 'No'} options={['No', 'Yes']} onChange={onField} disabled={disabled} />
        <Sel name="ph" label="Person with disability (PH)" required value={form.ph || 'No'} options={['No', 'Yes']} onChange={onField} disabled={disabled} />
        <Sel name="minority" label="Minority" required value={form.minority || 'No'} options={['No', 'Yes']} onChange={onField} disabled={disabled} />
      </Grid3>
    </Section>
  </>;
}

function aiMessageFor(aiIssues, label) {
  const l = String(label || '').toLowerCase();
  const hit = [...(aiIssues?.mandatory || []), ...(aiIssues?.other || [])].find(i => String(i.field || '').toLowerCase() === l);
  return hit ? hit.comment || 'Does not meet the criteria' : '';
}

/* One address of Address block 2 or 3 (3 also asks for the city). Country, state and district come from Address configuration; without it they are typed.
   In block 3 each list ends with Other: it opens a box to type the place, and the typed name is what is saved. */
const AddressPart = memo(function AddressPart({ part, type, form, errors, onField, places, required, disabled }) {
  const c = ADDRESS_PARTS[part], v = k => form[c[k]] || '', city = addressInputs(type).includes('city');
  const list = (key, rows, now) => [...new Set([...rows.map(r => r[key]), now].filter(Boolean))].sort();
  const inCountry = places.filter(r => r.country === v('country')), inState = inCountry.filter(r => r.state === v('state'));
  const pick = useCallback((name, value) => { onField(name, value); if (name === c.country) onField(c.state, ''); if (name !== c.district) { onField(c.district, ''); if (city) onField(c.city, ''); } }, [c, city, onField]);
  const [typing, setTyping] = useState({}); // lists where Other is chosen; a saved place that is not in the list counts as Other
  const typed = (k, label, more) => <Txt name={c[k]} label={label} required={required} value={v(k)} onChange={onField} disabled={disabled} inputProps={{ 'aria-label': `${c.title}: ${label}`, maxLength: 100 }} {...more} />;
  const withOther = (k, label, rows, ready) => {
    const names = [...new Set(rows.map(r => r[k]).filter(x => x && !isOther(x)))].sort(), other = (!disabled && typing[k]) ?? (!!v(k) && !names.includes(v(k))), on = other || (disabled && !!v(k) && !names.includes(v(k))), key = c[k];
    if (ready && !names.length) return typed(k, label, { error: errors[key] && !v(k) ? `Type the ${label.toLowerCase()}` : errors[key] });
    return <React.Fragment key={k}>
      <Sel name={key} label={label} aria={`${c.title}: ${label}`} required={required} value={on ? 'Other' : v(k)} options={[...names, 'Other']} disabled={disabled || !ready} error={on ? '' : errors[key]}
        onChange={(name, value) => { const o = value === 'Other'; setTyping(t => ({ ...(k === 'country' ? {} : k === 'state' ? { country: t.country } : t), [k]: o })); pick(name, o ? '' : value); }} />
      {on && typed(k, `${label} name`, { required: required || on, hint: `Type your ${label.toLowerCase()}`, error: errors[key] && !v(k) ? `Type your ${label.toLowerCase()}` : errors[key] })}
    </React.Fragment>;
  };
  const place = (k, label, rows, ready) => (city && places.length ? withOther(k, label, rows, ready) : places.length
    ? <Sel name={c[k]} label={label} aria={`${c.title}: ${label}`} required={required} value={v(k)} options={list(k, rows, v(k))} onChange={pick} error={errors[c[k]]} disabled={disabled || !ready} />
    : <Txt name={c[k]} label={label} required={required} value={v(k)} onChange={onField} error={errors[c[k]]} disabled={disabled} inputProps={{ 'aria-label': `${c.title}: ${label}`, maxLength: 100 }} />);
  return <Grid3>
    <Txt name={c.address} label="Address" required={required} multiline value={v('address')} onChange={onField} error={errors[c.address]} hint={city ? 'House no, street, area' : 'House no, street, area, city'} disabled={disabled} span={3} inputProps={{ 'aria-label': c.title, maxLength: 500 }} />
    {place('country', 'Country', places, true)}{place('state', 'State', inCountry, v('country'))}{place('district', 'District', inState, v('state'))}
    {city && <Txt name={c.city} label="City" required={required} value={v('city')} onChange={onField} error={errors[c.city]} disabled={disabled} inputProps={{ 'aria-label': `${c.title}: City`, maxLength: 100 }} />}
    <Txt name={c.pin} label="PIN code" required={required} value={v('pin')} onChange={onField} error={errors[c.pin]} disabled={disabled} inputProps={{ 'aria-label': `${c.title}: PIN code`, maxLength: 10 }} />
  </Grid3>;
});
function AddressBlock({ type, form, errors, onField, places, required, disabled }) {
  const same = form[SAME_ADDRESS] === 'Yes', box = { gridColumn: '1 / -1', p: 1.75, mb: 1.5, borderRadius: '16px', bgcolor: '#f8fafc', border: '1px solid #eef2f7' };
  const title = (part, icon) => <Stack direction="row" gap={1} alignItems="center" sx={{ mb: 1.5, color: BRAND }}>{icon}<Typography component="div" sx={{ fontWeight: 800, fontSize: '14px !important', color: '#0f172a' }}>{ADDRESS_PARTS[part].title}</Typography></Stack>;
  const props = { type, form, errors, onField, places, required };
  return <>
    <Box sx={box}>{title('permanent', <HomeOutlined fontSize="small" />)}<AddressPart part="permanent" {...props} disabled={disabled} /></Box>
    <Box sx={box}>{title('correspondence', <MailOutline fontSize="small" />)}
      <FormControlLabel sx={{ mb: 1.5 }} control={<Checkbox checked={same} disabled={disabled} onChange={e => onField(SAME_ADDRESS, e.target.checked ? 'Yes' : 'No')} />} label={<Typography component="div" sx={{ fontSize: '13.5px !important', fontWeight: 600 }}>Same as permanent address</Typography>} />
      <AddressPart part="correspondence" {...props} disabled={disabled || same} /></Box>
  </>;
}

function DiplomaBlock({ field, form, errors, onField, required, disabled }) {
  const status = form.diploma_result_status, type = form.diploma_score_type, declared = status === 'Declared', L = DIPLOMA_LABELS;
  const must = required || DIPLOMA_COLUMNS.some(k => form[k]); // once started, the whole block is needed
  const common = k => ({ name: k, label: L[k], required: must, value: form[k] || '', onChange: onField, error: errors[k], disabled });
  return <Box sx={{ gridColumn: '1 / -1', p: 1.75, borderRadius: '16px', bgcolor: '#f8fafc', border: '1px solid #eef2f7' }}>
    <Stack direction="row" gap={1} alignItems="center" sx={{ mb: 1.5, color: BRAND }}><School fontSize="small" /><Typography component="div" sx={{ fontWeight: 800, fontSize: '14px !important', color: '#0f172a' }}>{field.label || 'Diploma'}</Typography></Stack>
    <Grid3>
      {['diploma_program', 'diploma_university', 'diploma_college'].map(k => <Txt key={k} {...common(k)} inputProps={{ maxLength: 200 }} />)}
      <Sel {...common('diploma_year')} blank={!required} options={diplomaYears(status, form.diploma_year)} />
      <Sel {...common('diploma_medium')} blank={!required} options={DIPLOMA_MEDIUMS} />
      <Sel {...common('diploma_result_status')} blank={!required} options={RESULT_STATUSES} hint={status === 'Awaited' ? 'The score is not needed until your result is declared' : ''} />
      {declared && <Sel {...common('diploma_score_type')} options={MARKS_TYPES} />}
      {declared && type && <Txt {...common('diploma_score')} hint={{ Percentage: 'Out of 100', CGPA: 'Out of 10', Grade: 'For example A+' }[type]} inputProps={{ inputMode: type === 'Grade' ? 'text' : 'decimal', maxLength: 20 }} />}
    </Grid3>
  </Box>;
}

function CustomField({ field, year, board, form, errors, aiIssues, onField, onExtra, meta, disabled }) {
  const required = field.isrequired === 'Yes';
  if (field.type === DIPLOMA) return <DiplomaBlock field={field} form={form} errors={errors} onField={onField} required={required} disabled={disabled} />;
  if (isAddressBlock(field.type)) return <AddressBlock type={field.type} form={form} errors={errors} onField={onField} places={meta.address} required={required} disabled={disabled} />;
  if (field.type === 'addresspanel') {
    const countries = [...new Set(meta.address.map(r => r.country).filter(Boolean))].sort();
    const states = [...new Set(meta.address.filter(r => r.country === form.country_form).map(r => r.state).filter(Boolean))].sort();
    const districts = [...new Set(meta.address.filter(r => r.country === form.country_form && r.state === form.state_form).map(r => r.district).filter(Boolean))].sort();
    return <Box sx={{ gridColumn: '1 / -1' }}><Typography component="div" sx={{ fontWeight: 700, mb: 1, fontSize: '14px !important' }}>{field.label}</Typography><Grid3>
      <Sel name="country_form" label="Country" required={required} value={form.country_form} options={countries} onChange={onField} error={errors.country_form} disabled={disabled} />
      <Sel name="state_form" label="State" required={required} value={form.state_form} options={states} onChange={onField} error={errors.state_form} disabled={disabled || !form.country_form} />
      <Sel name="district_form" label="District" required={required} value={form.district_form} options={districts} onChange={onField} error={errors.district_form} disabled={disabled || !form.state_form} />
    </Grid3></Box>;
  }
  const c = EDUCATION_PANELS[field.type];
  if (c) {
    const boards = [...new Set(meta.boards.filter(r => r.level === c.level).map(r => r.board).filter(Boolean))].sort();
    const declared = form[c.result] === 'Declared';
    // On its own at the top (board) or inside the block; see placeBoards.
    const must = declared || (!!board && required && form[c.result] !== 'Awaited'), boardLabel = board ? `${c.title} ${c.instLabel.toLowerCase()}` : c.instLabel;
    const boardInput = boards.length ? <Sel name={c.inst} label={boardLabel} required={must} value={form[c.inst]} options={boards} onChange={onField} error={errors[c.inst]} disabled={disabled} />
      : <Txt name={c.inst} label={boardLabel} required={must} value={form[c.inst]} onChange={onField} error={errors[c.inst]} disabled={disabled} />;
    if (board) return boardInput;
    return <Box sx={{ gridColumn: '1 / -1', p: 1.75, borderRadius: '16px', bgcolor: '#f8fafc', border: '1px solid #eef2f7' }}>
      <Typography component="div" sx={{ fontWeight: 800, mb: 1.25, fontSize: '14px !important' }}>{field.label || c.title}</Typography>
      <Grid3>
        <Sel name={c.result} label="Result status" required={required} value={form[c.result]} options={RESULT_STATUSES} onChange={onField} error={errors[c.result]} hint={form[c.result] === 'Awaited' ? 'You can update marks once results are out' : ''} disabled={disabled} />
        {year ? <CustomField field={year} form={form} errors={errors} aiIssues={aiIssues} onField={onField} onExtra={onExtra} meta={meta} disabled={disabled} /> : declared && boardInput}
        {declared && <Sel name={c.type} label="Marks given as" required value={form[c.type]} options={MARKS_TYPES} onChange={onField} error={errors[c.type]} disabled={disabled} />}
        {declared && form[c.type] === 'Percentage' && <Txt name={c.marks} label="Percentage" required type="number" value={form[c.marks]} onChange={onField} error={errors[c.marks]} disabled={disabled} inputProps={{ min: 0, max: 100, step: 0.01 }} />}
        {declared && form[c.type] === 'CGPA' && <Txt name={c.cgpa} label="CGPA" required type="number" value={form[c.cgpa]} onChange={onField} error={errors[c.cgpa]} disabled={disabled} inputProps={{ min: 0, max: 10, step: 0.01 }} />}
        {declared && form[c.type] === 'Grade' && <Sel name={c.cgpa} label="Grade" required value={form[c.cgpa]} options={GRADES} onChange={onField} error={errors[c.cgpa]} disabled={disabled} />}
      </Grid3>
    </Box>;
  }
  const name = `x:${field.fieldname}`, value = form.extraFields?.[field.fieldname] ?? '', aiMsg = aiMessageFor(aiIssues, field.label);
  if (field.type === 'dropdown') return <Sel name={name} label={field.label} required={required} value={value} options={field.options || []} onChange={onExtra} error={errors[name]} hint={aiMsg} disabled={disabled} />;
  return <Txt wrap name={name} label={field.label} required={required} type={field.type === 'number' || field.type === 'date' ? field.type : 'text'} multiline={field.type === 'textarea'} span={field.type === 'textarea' ? 3 : 1}
    value={value} onChange={onExtra} error={errors[name] || (aiMsg && aiIssues?.mandatory?.some(i => String(i.field || '').toLowerCase() === String(field.label).toLowerCase()) ? aiMsg : '')} hint={aiMsg} disabled={disabled} />;
}

function DocumentsStep({ list, errors, clearError, form, setForm, colid, formid, disabled, onMessage }) {
  const [uploading, setUploading] = useState('');
  // Files uploaded under a name no longer on the form's list stay visible.
  const extra = [...new Set((form.documents || []).map(d => d.documenttype).filter(t => t && !list.some(d => d.name.toLowerCase() === String(t).trim().toLowerCase())))];
  const upload = async (doc, file) => {
    if (!file) return;
    const type = doc.name, problem = fileProblem(doc, file);
    if (problem) { onMessage({ severity: 'warning', text: problem }); return; }
    setUploading(type);
    try {
      const body = new FormData();
      body.append('colid', colid); body.append('formid', formid); body.append('smartform', 'true'); body.append('documenttype', type); body.append('description', ''); body.append('file', file);
      const r = await defaultApi.post('/admission-dynamic/application-document-upload', body, { headers: { 'Content-Type': 'multipart/form-data' } });
      setForm(prev => ({ ...prev, documents: [...(prev.documents || []), r.data] }));
      clearError(`doc:${type}`);
      onMessage({ severity: 'success', text: `${type} uploaded. Press Save as draft or Next to keep it with your application.` });
    } catch (e) { onMessage({ severity: 'error', text: msgOf(e, 'Upload failed. Please try again.') }); }
    finally { setUploading(''); }
  };
  return <Section icon={CloudUpload} title="Upload your documents" subtitle="Clear scans or photos. Documents marked * are required.">
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' }, gap: 1.5 }}>
      {[...list, ...extra.map(name => ({ name, hint: 'Uploaded earlier', types: [], old: true }))].map(doc => {
        const type = doc.name, error = errors[`doc:${type}`], docs = documentsFor(form, type), done = docs.length > 0, id = `smart-doc-${type.replace(/[^a-z0-9]/gi, '-')}`;
        return <Box key={type} sx={{ p: 1.75, borderRadius: '16px', border: '1.5px dashed', borderColor: error ? '#dc2626' : done ? alpha('#059669', 0.5) : '#d6dce8', bgcolor: done ? alpha('#059669', 0.04) : '#fbfcfe' }}>
          <Stack direction="row" alignItems="center" gap={1}>
            {done ? <CheckCircle sx={{ color: '#059669' }} /> : <Description sx={{ color: '#94a3b8' }} />}
            <Typography component="div" sx={{ fontWeight: 700, flex: 1, fontSize: '14px !important' }}>{type}{doc.required && <Box component="span" sx={{ color: '#dc2626' }}> *</Box>}</Typography>
            {!disabled && !doc.old && <Button size="small" component="label" htmlFor={id} disabled={!!uploading} startIcon={uploading === type ? <CircularProgress size={14} /> : <CloudUpload />}>{done ? 'Add' : 'Upload'}
              <input id={id} hidden type="file" aria-label={`Upload ${type}`} aria-invalid={!!error} accept={doc.types.length ? doc.types.map(t => `.${t}`).join(',') : undefined} onChange={e => { upload(doc, e.target.files?.[0]); e.target.value = ''; }} /></Button>}
          </Stack>
          <Typography component="div" sx={{ fontSize: '12px !important', color: '#64748b', pl: 4, overflowWrap: 'anywhere' }}>{[doc.hint, doc.types.length > 0 && doc.types.join(', ').toUpperCase(), doc.mb && `up to ${Number(doc.mb.toFixed(2))} MB`].filter(Boolean).join(' · ')}</Typography>
          {error && <Typography component="div" role="alert" sx={{ fontSize: '12.5px !important', color: '#dc2626', fontWeight: 600, pl: 4 }}>{error}</Typography>}
          {docs.map((d, i) => <Stack key={`${d.url || d.filename}-${i}`} direction="row" alignItems="center" gap={1} sx={{ mt: 1, pl: 4 }}>
            <Link href={d.url} target="_blank" rel="noreferrer" sx={{ flex: 1, minWidth: 0, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.originalname || d.filename || 'View file'}</Link>
            {!disabled && <IconButton size="small" aria-label={`Remove ${type} ${d.originalname || ''}`} onClick={() => setForm(prev => ({ ...prev, documents: prev.documents.filter(x => x !== d) }))}><Delete fontSize="small" /></IconButton>}
          </Stack>)}
        </Box>;
      })}
    </Box>
  </Section>;
}

function ReviewStep({ steps, form, meta, stepState, onEdit, declared, setDeclared }) {
  const rows = s => {
    if (s.kind === 'core') return [['Academic year', form.academicyear], ['Program', form.programapplied && `${form.programapplied} (${form.programcode})`], ['Name', form.name], ['Email', form.email], ['Mobile', form.phone]];
    if (s.kind === 'personal') return [['Gender', form.gender], ['Date of birth', form.dateofbirth && `${form.dateofbirth}${form.age !== '' ? ` · age ${form.age}` : ''}`], ['Category', form.category], ['EWS / PH / Minority', [form.ews, form.ph, form.minority].join(' / ')]];
    if (s.kind === 'documents') return [['Documents uploaded', (form.documents || []).map(d => d.documenttype).join(', ') || 'None']];
    if (s.kind === 'page') return s.sections.flatMap(sec => sec.fields.flatMap(f => {
      if (f.type === DIPLOMA) return DIPLOMA_COLUMNS.filter(k => form.diploma_result_status === 'Declared' || !k.startsWith('diploma_score')).map(k => [DIPLOMA_LABELS[k], form[k]]);
      if (isAddressBlock(f.type)) return Object.keys(ADDRESS_PARTS).map(part => [ADDRESS_PARTS[part].title, addressText(form, part, f.type)]);
      if (f.type === 'addresspanel') return [[f.label, [form.district_form, form.state_form, form.country_form].filter(Boolean).join(', ')]];
      const c = EDUCATION_PANELS[f.type];
      if (c) return [[f.label || c.title, form[c.result] === 'Declared' ? [form[c.inst], form[c.type] === 'Percentage' ? `${form[c.marks]}%` : form[c.cgpa]].filter(Boolean).join(' · ') : form[c.result]]];
      return [[f.label, form.extraFields?.[f.fieldname]]];
    }));
    return [];
  };
  const rules = [meta.criteria?.mandatorycriteria, meta.criteria?.validationcriteria].join('\n').split(/\n+/).map(x => x.trim()).filter(Boolean);
  return <Stack spacing={2}>
    {steps.filter(s => s.kind !== 'review').map((s, i) => <Box key={s.key} sx={card}>
      <Stack direction="row" alignItems="center" gap={1} sx={{ mb: 1.25 }}>
        {stepState[s.key] === 'error' ? <WarningAmberRounded sx={{ color: '#dc2626' }} /> : stepState[s.key] === 'done' ? <CheckCircle sx={{ color: '#059669' }} /> : <Box sx={{ width: 22 }} />}
        <Typography component="div" sx={{ fontWeight: 800, flex: 1, fontSize: '15px !important' }}>{s.label}</Typography>
        <Button size="small" startIcon={<Edit />} onClick={() => onEdit(i)} aria-label={`Edit ${s.label}`}>Edit</Button>
      </Stack>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' }, columnGap: 3, rowGap: 0.75 }}>
        {rows(s).map(([label, value]) => <Stack key={label} direction="row" gap={1} sx={{ minWidth: 0 }}><Typography component="div" sx={{ fontSize: '13px !important', color: '#64748b', minWidth: 150 }}>{label}</Typography>
          <Typography component="div" sx={{ fontSize: '13px !important', fontWeight: 600, wordBreak: 'break-word', color: value ? '#0f172a' : '#94a3b8' }}>{value || '—'}</Typography></Stack>)}
      </Box>
    </Box>)}
    {rules.length > 0 && <Box sx={{ ...card, borderColor: tint(BRAND, 0.25), bgcolor: tint(BRAND, 0.02) }}>
      <Stack direction="row" gap={1} alignItems="center" sx={{ mb: 1 }}><GppGoodOutlined sx={{ color: BRAND }} /><Typography component="div" sx={{ fontWeight: 800, fontSize: '15px !important' }}>Admission criteria</Typography></Stack>
      <Typography component="div" sx={{ fontSize: '13px !important', color: '#64748b', mb: 1 }}>Your application is checked against these rules when you submit.</Typography>
      <ul style={{ margin: 0, paddingLeft: 20 }}>{rules.map((r, i) => <li key={i}><Typography component="span" sx={{ fontSize: '13.5px !important' }}>{r}</Typography></li>)}</ul>
    </Box>}
    <Box sx={card}>
      <FormControlLabel control={<Checkbox checked={declared} onChange={e => setDeclared(e.target.checked)} />} label={<Typography component="div" sx={{ fontSize: '13.5px !important' }}>I declare that the information in this application is true and correct. I understand admission depends on verification of documents, eligibility and seat availability, and may be cancelled if any information is found to be incorrect.</Typography>} />
    </Box>
  </Stack>;
}

/* ---------- after submission: acknowledgement + payments ---------- */
function SuccessView({ data, form, meta, colid, crm, canEdit, onEdit, onRestart }) {
  const { app, justSubmitted } = data;
  const [fees, setFees] = useState([]);
  const pending = fees.some(f => f.status === 'Pending');
  const details = [['Application number', app.applicationnumber || app._id], ['Name', app.name], ['Email', app.email], ['Mobile', app.phone], ['Academic year', app.academicyear], ['Program', `${app.programapplied || ''} (${app.programcode || ''})`], ['Submitted on', app.updatedAt ? new Date(app.updatedAt).toLocaleString('en-IN') : '—'], ['Status', app.applicationstatus]];
  return <Box sx={{ px: { xs: 1.5, md: 0 }, mt: 3 }}>
    <style>{'@media print { body * { visibility: hidden !important; } #smart-ack, #smart-ack * { visibility: visible !important; } #smart-ack { position: absolute; left: 0; top: 0; width: 100%; box-shadow: none !important; } .smart-no-print { display: none !important; } }'}</style>
    <Box className="smart-no-print" sx={{ ...card, textAlign: 'center', py: 4, mb: 2.5, background: `linear-gradient(180deg, ${alpha('#10b981', 0.08)}, #fff)` }}>
      <Box sx={{ width: 72, height: 72, mx: 'auto', borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: alpha('#10b981', 0.15), mb: 1.5 }}><CheckCircle sx={{ fontSize: 44, color: '#059669' }} /></Box>
      <Typography component="div" sx={{ fontSize: '24px !important', fontWeight: 800 }}>{justSubmitted ? 'Application submitted!' : 'Your application'}</Typography>
      <Typography component="div" sx={{ color: '#64748b', mt: 0.5 }}>Application number <b style={{ fontFamily: 'monospace' }}>{app.applicationnumber || app._id}</b>{pending ? ' · complete the payment below' : ''}</Typography>
      <Stack direction="row" justifyContent="center" gap={1} sx={{ mt: 2 }} flexWrap="wrap">
        <Button variant="outlined" startIcon={<Print />} onClick={() => window.print()} sx={{ borderRadius: '12px' }}>Print acknowledgement</Button>
        {canEdit && <Button startIcon={<Edit />} onClick={onEdit} sx={{ borderRadius: '12px' }}>Edit application</Button>}
        {!crm && <Button startIcon={<Logout />} onClick={onRestart} sx={{ borderRadius: '12px' }}>Done</Button>}
      </Stack>
      {!crm && justSubmitted && app.leadlogin && <Typography component="div" sx={{ mt: 1.5, color: '#334155' }}>You can also follow your application, documents and payments in the <a href={`/lead-login?colid=${colid}`} style={{ color: '#4f46e5', fontWeight: 700 }}>applicant portal</a>. Log in with {app.email} and the same password.</Typography>}
    </Box>
    <Box className="smart-no-print"><ApplicantFeePay colid={colid} applicationid={String(app._id || app.applicationid || '')} onFees={setFees} later={crm ? '' : `You can also pay later: open this form again and log in with ${form.username || app.email} and your password.`} /></Box>
    <Box id="smart-ack" sx={card}>
      <Stack direction="row" gap={2} alignItems="center" sx={{ mb: 2 }}>
        {meta.institution?.logolink && <Box component="img" src={meta.institution.logolink} alt="" sx={{ height: 56, objectFit: 'contain' }} />}
        <Box sx={{ flex: 1 }}><Typography component="div" sx={{ fontWeight: 800, fontSize: '18px !important' }}>{meta.institution?.institutionname || 'Admissions'}</Typography>
          <Typography component="div" sx={{ fontSize: '13px !important', color: '#64748b' }}>{meta.form?.title || 'Admission application'} · Acknowledgement</Typography></Box>
        {(app.documents || []).filter(d => isPhoto(d.documenttype) && d.url).pop() && <Box component="img" src={(app.documents || []).filter(d => isPhoto(d.documenttype) && d.url).pop().url} alt="Applicant" sx={{ width: 84, height: 100, objectFit: 'cover', borderRadius: '10px', border: '1px solid #e2e8f0' }} />}
      </Stack>
      <Divider sx={{ mb: 2 }} />
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' }, gap: 1.25 }}>
        {[...details, ...fees.map(f => [{ Provisional: 'Provisional admission fee', Entrance: 'Entrance test fee' }[f.kind] || 'Application fee', `₹${Number(f.amount || 0).toLocaleString('en-IN')} · ${f.status === 'Paid' ? `Paid${f.ref ? ` · ref ${f.ref}` : ''}` : f.status === 'Checking' ? 'Being checked' : 'Pending'}`])]
          .map(([l, v]) => <Box key={l} sx={{ p: 1.25, borderRadius: '12px', bgcolor: '#f8fafc' }}><Typography component="div" sx={{ fontSize: '11.5px !important', color: '#64748b' }}>{l}</Typography><Typography component="div" sx={{ fontSize: '14px !important', fontWeight: 700, wordBreak: 'break-word' }}>{v || '—'}</Typography></Box>)}
      </Box>
      {(app.documents || []).length > 0 && <Typography component="div" sx={{ mt: 2, fontSize: '13px !important' }}><b>Documents:</b> {(app.documents || []).map(d => d.documenttype).join(', ')}</Typography>}
      <Typography component="div" sx={{ mt: 2, fontSize: '12px !important', color: '#64748b' }}>Admission is subject to verification of documents, eligibility and seat availability.</Typography>
    </Box>
  </Box>;
}

/* ---------- login to continue ---------- */
function LoginDialog({ open, onClose, colid, formid, initial, onLoggedIn }) {
  const [mode, setMode] = useState('login');
  const [username, setUsername] = useState(initial || '');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState(null);
  useEffect(() => { if (open) { setUsername(u => u || initial || ''); setNote(null); } }, [open, initial]);
  const login = async e => {
    e.preventDefault(); setBusy(true); setNote(null);
    try { const r = await defaultApi.post('/admission-dynamic/application-credential-retrieve', { colid, formid, username: username.trim(), password }); setPassword(''); onLoggedIn(r.data); }
    catch (err) { setNote({ severity: 'error', text: msgOf(err, 'Login failed. Check your username and password.') }); }
    finally { setBusy(false); }
  };
  const forgot = async e => {
    e.preventDefault(); setBusy(true); setNote(null);
    try { const r = await defaultApi.post('/admission-dynamic/application-forgot-password', { colid, formid, email: email.trim() }); setNote({ severity: 'success', text: r.data?.msg || 'Your login details have been emailed to you.' }); }
    catch (err) { setNote({ severity: 'error', text: msgOf(err, 'Unable to send your login details.') }); }
    finally { setBusy(false); }
  };
  return <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: '22px', overflow: 'hidden' } }}>
    <Box sx={{ p: 3, color: '#fff', background: `linear-gradient(120deg, #1e1b4b, ${BRAND})` }}>
      <Login /><Typography component="div" sx={{ fontSize: '20px !important', fontWeight: 800, mt: 1 }}>{mode === 'login' ? 'Continue your application' : 'Forgot your password?'}</Typography>
      <Typography component="div" sx={{ fontSize: '13px !important', opacity: 0.85 }}>{mode === 'login' ? 'Log in with the email, mobile or username and the password you chose.' : 'We will email your login details to you.'}</Typography>
    </Box>
    <DialogContent sx={{ p: 3 }}>
      <FieldTheme><Box sx={inputScope}>
        {note && <Alert severity={note.severity} sx={{ mb: 2, borderRadius: '12px' }}>{note.text}</Alert>}
        {mode === 'login' ? <form onSubmit={login}><Stack spacing={2}>
          <TextField size="small" label="Email, mobile or username" value={username} onChange={e => setUsername(e.target.value)} autoFocus required inputProps={{ 'aria-label': 'Email, mobile or username' }} />
          <TextField size="small" label="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} required inputProps={{ 'aria-label': 'Password' }} />
          <Button type="submit" variant="contained" disabled={busy || !username.trim() || !password} startIcon={busy ? <CircularProgress size={16} color="inherit" /> : <Login />} sx={{ borderRadius: '12px', py: 1.1 }}>Log in</Button>
          <Link component="button" type="button" onClick={() => { setMode('forgot'); setNote(null); }} sx={{ alignSelf: 'center' }}>Forgot password?</Link>
        </Stack></form> : <form onSubmit={forgot}><Stack spacing={2}>
          <TextField size="small" label="Email used in the application" type="email" value={email} onChange={e => setEmail(e.target.value)} autoFocus required inputProps={{ 'aria-label': 'Email used in the application' }} />
          <Button type="submit" variant="contained" disabled={busy || !email.trim()} sx={{ borderRadius: '12px', py: 1.1 }}>Email my login details</Button>
          <Link component="button" type="button" onClick={() => { setMode('login'); setNote(null); }} sx={{ alignSelf: 'center' }}>Back to log in</Link>
        </Stack></form>}
      </Box></FieldTheme>
    </DialogContent>
  </Dialog>;
}
