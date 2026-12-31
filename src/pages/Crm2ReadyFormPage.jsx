// Public page of a predesigned lead form: /crm2-enquiry/<key>. No login. Name, email and mobile, then Level > Type > Program,
// then Country > State > District > City. The lists come with the form; the server checks every answer again.
import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Alert, Autocomplete, Avatar, Box, Button, ButtonBase, CircularProgress, Skeleton, Stack, TextField, Typography } from '@mui/material';
import { ArrowForward, CheckCircle, LocationOnOutlined, PersonOutline, SchoolOutlined, ShieldOutlined } from '@mui/icons-material';
import ep1 from '../api/ep1';
import { FieldTheme, inputScope } from './crm2FieldTheme';
import { BRAND, FormHero, tint } from './AdmissionSmartParts';
import { bandOf, pageColours } from './readyFormColours';
import { SECTIONS, blankPerson, isOther, levelsOf, personErrors, programsFor, sectionsOf, settle, typesOf, uniq } from './readyFormRules';

const card = { p: { xs: 2, sm: 3 }, borderRadius: '22px', bgcolor: 'var(--campus-skin-card, #fff)', border: '1px solid var(--enquiry-line, #e6eaf2)', boxShadow: '0 14px 40px rgba(15,23,42,.06)' };
const INK = 'var(--enquiry-text, #0f172a)', SOFT = 'var(--enquiry-soft, #475569)', RED = 'var(--enquiry-red, #d32f2f)', ON = 'var(--enquiry-on, #fff)';
const two = { display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: '1fr 1fr' }, gap: 2 };
const Section = ({ icon: Icon, step, title, note, children }) => <Box component="section" aria-label={title} data-box sx={card}>
  <Stack direction="row" alignItems="center" gap={1.5} sx={{ mb: 2.25 }}><Avatar variant="rounded" sx={{ width: 44, height: 44, borderRadius: '14px', bgcolor: tint(BRAND, 0.12), color: BRAND }}><Icon /></Avatar>
    <Box><Typography component="h2" sx={{ fontSize: '18px !important', fontWeight: 800, color: INK, m: 0, lineHeight: 1.25 }}>{step}. {title}</Typography><Typography variant="body2" sx={{ color: SOFT }}>{note}</Typography></Box></Stack>{children}</Box>;
const Txt = memo(function Txt({ name, label, value, error, onField, ...more }) { return <TextField fullWidth required name={name} label={label} value={value} onChange={e => onField(name, e.target.value)} error={!!error} helperText={error || ' '} FormHelperTextProps={{ sx: { minHeight: 20 } }} {...more} />; });
const Choices = memo(function Choices({ label, name, options, value, error, onField }) {
  return <Box role="radiogroup" aria-label={label} aria-invalid={!!error || undefined}><Typography sx={{ fontWeight: 700, fontSize: '14px !important', mb: 1, color: error ? RED : 'var(--enquiry-text, #334155)' }}>{label} *</Typography>
    <Stack direction="row" gap={1} flexWrap="wrap">{options.map(o => { const on = o === value; return <ButtonBase key={o} role="radio" aria-checked={on} onClick={() => onField(name, o)} sx={{ px: 2.25, py: 1.25, borderRadius: '14px', border: '1.5px solid', borderColor: on ? BRAND : 'var(--enquiry-line, #e2e8f0)', bgcolor: on ? BRAND : 'var(--enquiry-field, #fff)', color: on ? ON : 'var(--enquiry-text, #334155)', fontWeight: 700, fontSize: 14.5, textAlign: 'left', transition: 'all .15s', '&:hover': { borderColor: BRAND }, '&:focus-visible': { outline: `3px solid ${tint(BRAND, 0.35)}` } }}>{o}</ButtonBase>; })}</Stack>
    {error && <Typography variant="caption" sx={{ color: RED }}>{error}</Typography>}</Box>;
});
const LABEL = { country: 'Country', state: 'State', district: 'District' };
// A list from Address configuration that ends with Other. Other opens a box to type the name; without a list it is typed.
const Place = memo(function Place({ k, value, names, ready, other, error, onField, onOther }) {
  const label = LABEL[k]; if (ready && !names.length) return <Txt name={k} label={label} value={value} error={error} onField={onField} inputProps={{ maxLength: 100 }} />;
  return <><Autocomplete disabled={!ready} options={[...names, 'Other']} value={other ? 'Other' : value || null} onChange={(_, v) => onOther(k, v === 'Other', v || '')} renderInput={p => <TextField {...p} required label={label} error={!other && !!error} helperText={other ? ' ' : error || ' '} />} />
    {other && <Txt name={k} label={`${label} name`} value={value} error={error} onField={onField} autoFocus inputProps={{ maxLength: 100 }} />}</>;
});
const toError = () => setTimeout(() => { const el = document.querySelector('[data-enquiry] [aria-invalid="true"]'); if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.focus?.(); } }, 60);

export default function Crm2ReadyFormPage() {
  const { key } = useParams(), base = `/api/v2/crm2-lead-forms/ready/public/${encodeURIComponent(key)}`;
  const [form, setForm] = useState(null), [problem, setProblem] = useState(''), [v, setV] = useState(blankPerson), [other, setOther] = useState({}), [errors, setErrors] = useState({}), [sum, setSum] = useState(null), [answer, setAnswer] = useState(''), [busy, setBusy] = useState(false), [note, setNote] = useState(''), [done, setDone] = useState(null), [turn, setTurn] = useState(0), locked = useRef(false);
  useEffect(() => {
    let on = true; setProblem(''); setForm(null);
    ep1.get(base).then(({ data }) => { if (!on) return; setForm(data); setSum(data.captcha); setV(x => settle(x, data.programs)); }).catch(e => { if (on) setProblem(e?.response?.status === 404 ? 'This form is closed or the link is not correct. Ask the institution for a new link.' : e?.response?.data?.message || 'The form could not be opened. Check your internet and try again.'); });
    return () => { on = false; };
  }, [base, turn]);
  const programs = useMemo(() => form?.programs || [], [form]), places = useMemo(() => form?.places || [], [form]);
  const clear = useCallback((...ks) => setErrors(e => { if (!ks.some(k => e[k])) return e; const n = { ...e }; ks.forEach(k => delete n[k]); return n; }), []);
  const onField = useCallback((k, value) => {
    setNote(''); clear(k, ...(k === 'level' ? ['type', 'program'] : k === 'type' ? ['program'] : []));
    setV(x => (k === 'level' || k === 'type' ? settle({ ...x, [k]: value, programcode: '', ...(k === 'level' ? { type: '' } : {}) }, programs) : { ...x, [k]: value }));
  }, [clear, programs]);
  // A new country clears the state, the district and the city; a new state clears the district and the city.
  const onOther = useCallback((k, isOn, value) => {
    const below = k === 'country' ? ['state', 'district', 'city'] : k === 'state' ? ['district', 'city'] : []; clear(k, ...below); setNote('');
    setOther(o => ({ ...o, [k]: isOn, ...Object.fromEntries(below.map(b => [b, false])) })); setV(x => ({ ...x, [k]: isOn ? '' : value, ...Object.fromEntries(below.map(b => [b, ''])) }));
  }, [clear]);
  const levels = useMemo(() => levelsOf(programs), [programs]), types = useMemo(() => typesOf(programs, v.level), [programs, v.level]), list = useMemo(() => programsFor(programs, v.level, v.type), [programs, v.level, v.type]), program = list.find(p => p.programcode === v.programcode) || null;
  const names = useMemo(() => { const of = (rows, k) => uniq(rows.map(r => r[k])).filter(x => !isOther(x)).sort(), c = places.filter(r => r.country === v.country), s = c.filter(r => r.state === v.state); return { country: of(places, 'country'), state: of(c, 'state'), district: of(s, 'district') }; }, [places, v.country, v.state]);
  const newSum = async () => { try { setSum((await ep1.get(`${base}/captcha`)).data); setAnswer(''); } catch { setNote('A new sum could not be loaded. Wait a minute and try again.'); } };
  const submit = async e => {
    e.preventDefault(); if (locked.current) return; const bad = personErrors(v); if (!answer.trim()) bad.captcha = 'Enter the answer'; setErrors(bad); if (Object.keys(bad).length) { setNote('Correct the fields marked in red.'); toError(); return; }
    locked.current = true; setBusy(true); setNote('');
    try { const { data } = await ep1.post(base, { ...v, captchaid: sum?.id, captchaanswer: answer.trim() }); setDone(data); window.scrollTo?.(0, 0); }
    catch (x) { const d = x?.response?.data || {}; setErrors(d.errors || {}); setNote(d.message || 'Your enquiry was not sent. Check your internet and try again.'); if (!d.errors || d.errors.captcha) await newSum(); toError(); }
    locked.current = false; setBusy(false);
  };
  const again = () => { setDone(null); setV(settle(blankPerson, programs)); setOther({}); setErrors({}); newSum(); };
  const look = useMemo(() => pageColours(form?.colours), [form]);
  // The sections, drawn in the order chosen for this form.
  const draw = {
    details: (step, title) => <Section icon={PersonOutline} step={step} title={title} note="We use these to contact you"><Box sx={two}><Box sx={{ gridColumn: '1 / -1' }}><Txt name="name" label="Full name" value={v.name} error={errors.name} onField={onField} autoComplete="name" inputProps={{ maxLength: 100 }} /></Box><Txt name="email" label="Email" type="email" value={v.email} error={errors.email} onField={onField} autoComplete="email" inputProps={{ maxLength: 150 }} /><Txt name="phone" label="Mobile number" type="tel" value={v.phone} error={errors.phone} onField={onField} autoComplete="tel" inputProps={{ maxLength: 20 }} /></Box></Section>,
    program: (step, title) => <Section icon={SchoolOutlined} step={step} title={title} note={`Academic year ${form.academicyear}`}><Stack gap={2.25}>
      <Choices label="Level" name="level" options={levels} value={v.level} error={errors.level} onField={onField} />{v.level && <Choices label="Type" name="type" options={types} value={v.type} error={errors.type} onField={onField} />}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: '2fr 1fr' }, gap: 2 }}><Autocomplete disabled={!v.type} options={list} value={program} getOptionLabel={p => p.program} isOptionEqualToValue={(a, b) => a.programcode === b.programcode} onChange={(_, p) => { onField('programcode', p?.programcode || ''); clear('program'); }} renderOption={(p, o) => <li {...p} key={o.programcode}>{o.program}</li>} renderInput={p => <TextField {...p} required label="Program" error={!!errors.program} helperText={errors.program || (v.type ? ' ' : 'Choose the level and type first')} />} /><TextField label="Program code" value={v.programcode} disabled InputLabelProps={{ shrink: true }} helperText="Filled automatically" /></Box></Stack></Section>,
    place: (step, title) => <Section icon={LocationOnOutlined} step={step} title={title} note="Choose Other if your place is not in the list"><Box sx={two}><Place k="country" value={v.country} names={names.country} ready other={!!other.country} error={errors.country} onField={onField} onOther={onOther} />
      <Place k="state" value={v.state} names={names.state} ready={!!v.country || !places.length} other={!!other.state} error={errors.state} onField={onField} onOther={onOther} /><Place k="district" value={v.district} names={names.district} ready={!!v.state || !places.length} other={!!other.district} error={errors.district} onField={onField} onOther={onOther} /><Txt name="city" label="City" value={v.city} error={errors.city} onField={onField} inputProps={{ maxLength: 100 }} /></Box></Section>
  };
  return <FieldTheme><Box data-enquiry sx={{ ...inputScope, ...look?.sx, minHeight: '100vh', bgcolor: 'var(--campus-skin-page, #f4f6fb)', pb: 6 }}><Box sx={{ maxWidth: 860, mx: 'auto', p: { xs: 0, md: 3 } }}>
    {problem ? <Box sx={{ p: 2, pt: 6 }}><Alert severity="warning" sx={{ borderRadius: '16px' }} action={<Button onClick={() => setTurn(t => t + 1)}>Try again</Button>}>{problem}</Alert></Box> : !form ? <Stack gap={2} sx={{ p: 2 }} aria-label="Loading"><Skeleton variant="rounded" height={140} sx={{ borderRadius: '26px' }} /><Skeleton variant="rounded" height={320} sx={{ borderRadius: '22px' }} /></Stack> : <>
      <FormHero institution={form.institution} form={{ title: form.title, description: form.heading }} {...(look ? { band: bandOf(look.c), ink: look.c.headingtext } : {})} />
      <Box sx={{ px: { xs: 1.5, md: 0 }, pt: 2.5 }}>
        {done ? <Stack role="status" data-box alignItems="center" gap={1.5} sx={{ ...card, py: 6, textAlign: 'center' }}><CheckCircle sx={{ fontSize: 76, color: '#059669' }} /><Typography component="h2" sx={{ fontSize: '26px !important', fontWeight: 800, color: INK, m: 0 }}>Enquiry received</Typography><Typography sx={{ maxWidth: 520, color: SOFT }}>{done.message}</Typography>
          <Typography sx={{ fontWeight: 700 }}>{done.program} · {form.academicyear}</Typography>{done.email && <Typography variant="body2" sx={{ color: SOFT }}>Please check your email, including the spam folder.</Typography>}
          <Stack direction="row" gap={1.5} flexWrap="wrap" justifyContent="center" sx={{ mt: 1 }}><Button variant="contained" size="large" href={done.loginlink} endIcon={<ArrowForward />} sx={{ borderRadius: '14px', bgcolor: BRAND, color: ON, textTransform: 'none', fontWeight: 700, '&:hover': { bgcolor: BRAND } }}>Log in</Button><Button size="large" onClick={again} sx={{ color: BRAND, textTransform: 'none' }}>Send another enquiry</Button></Stack></Stack>
          : !programs.length ? <Alert severity="info" sx={{ borderRadius: '16px' }}>No programs are open for {form.academicyear} now. Please contact the institution.</Alert>
            : <Stack component="form" noValidate onSubmit={submit} gap={2.5}>
              {sectionsOf(form.sections).map((k, i) => <React.Fragment key={k}>{draw[k](i + 1, SECTIONS.find(x => x[0] === k)[1])}</React.Fragment>)}
              <Box data-box sx={card}><Stack direction={{ xs: 'column', sm: 'row' }} gap={2} alignItems={{ sm: 'flex-start' }}><Stack direction="row" gap={1.5} alignItems="center" sx={{ flex: 1 }}><ShieldOutlined sx={{ color: BRAND }} /><TextField required label={`What is ${sum?.question || '…'}?`} value={answer} onChange={e => { setAnswer(e.target.value); clear('captcha'); }} error={!!errors.captcha} helperText={errors.captcha || 'This shows that you are a person'} inputProps={{ inputMode: 'numeric', maxLength: 4 }} sx={{ flex: 1, maxWidth: 280 }} /></Stack>
                <Button type="submit" variant="contained" size="large" disabled={busy} endIcon={busy ? <CircularProgress size={18} color="inherit" /> : <ArrowForward />} sx={{ borderRadius: '16px', px: 4, py: 1.6, bgcolor: BRAND, color: ON, textTransform: 'none', fontWeight: 800, fontSize: 16, '&:hover': { bgcolor: BRAND, filter: 'brightness(.93)' } }}>{busy ? 'Sending' : 'Submit enquiry'}</Button></Stack>{note && <Alert severity="error" sx={{ mt: 2, borderRadius: '14px' }}>{note}</Alert>}</Box>
            </Stack>}
      </Box></>}
  </Box></Box></FieldTheme>;
}
