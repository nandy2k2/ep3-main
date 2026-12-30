// Lead portal (/lead-login): leads sign in with the email or username their admissions team created, then manage
// their profile, education, documents, programs, applications, payments, queries and password.
// The lead session token is separate from staff login; every request is scoped by the server to the lead's own record.
import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert, Autocomplete, Avatar, Badge, Box, Button, Checkbox, Chip, CircularProgress, Collapse, Dialog, DialogActions, DialogContent,
  DialogTitle, FormControlLabel, Grid, IconButton, InputAdornment, LinearProgress, Paper, Skeleton, Snackbar, Stack, Switch, Tab, Tabs,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Tooltip, Typography, useMediaQuery, useTheme
} from '@mui/material';
import {
  AccountBalanceWalletOutlined, BadgeOutlined, CategoryOutlined, ContactPhoneOutlined, EventOutlined, FamilyRestroom, PlaceOutlined,
  ReceiptLongOutlined, SavingsOutlined, SupervisorAccountOutlined,
  ArrowForward, AssignmentOutlined, AutoAwesome, CameraAlt, CheckCircle, ChevronRight, CloudUpload, Delete, DescriptionOutlined,
  EmailOutlined, FolderOpenOutlined, ForumOutlined, HomeOutlined, Image as ImageIcon, InfoOutlined, KeyboardCapslock, LockOutlined,
  Login, Logout, OpenInNew, PaymentsOutlined, PersonOutline, PhoneOutlined, PictureAsPdf, RadioButtonUnchecked, Refresh, Save,
  SchoolOutlined, Security, ShieldOutlined, SpaceDashboardOutlined, StarOutline, TuneOutlined, Undo, Visibility, VisibilityOff,
  WorkOutline
} from '@mui/icons-material';
import { ThemeProvider } from '@mui/material/styles';
import { INPUT_COMPONENTS } from './crm2FieldTheme';
import { Link } from 'react-router-dom';
import ep1 from '../api/ep1';
import { loadColourScheme } from '../utils/colourScheme';
import { ProgramChoice } from './Crm2ProgramPages';
import Crm2ProgramsInterested from './Crm2ProgramsInterested';
import Crm2Education from './Crm2Education';
import Crm2Applications from './Crm2Applications';
import LeadPhotoAvatar from './LeadPhotoAvatar';
import ApplicantFeePay from './ApplicantFeePay';
import { ReceiptActions } from './FeeReceiptPopup';
import LeadQueryInbox from './Crm2LeadQueries';

const root = '/api/v2/lead-portal', storage = 'crm2LeadPortalToken';
const LOGO = 'https://campus.technology/images/logo.png';
const INK = '#0f172a', MUTED = '#64748b', LINE = '#e6eaf2';
const GRADIENT = 'linear-gradient(135deg, #312e81 0%, #4f46e5 45%, #7c3aed 75%, #0891b2 100%)';
const BUTTON_GRADIENT = 'linear-gradient(135deg, var(--campus-skin-button, #4f46e5), var(--campus-skin-button, #7c3aed))';
// Settings > Colour scheme > Lead login; without it the page keeps these colours.
const MAIN = 'var(--campus-skin-main, #4f46e5)', DEEP = 'var(--campus-skin-main, #3730a3)', SOFT = 'color-mix(in srgb, var(--campus-skin-main, #6366f1) 11%, #fff)';

const readToken = () => sessionStorage.getItem(storage) || localStorage.getItem(storage) || '';
const dropToken = () => { sessionStorage.removeItem(storage); localStorage.removeItem(storage); };
const keepToken = (token, remember) => { dropToken(); (remember ? localStorage : sessionStorage).setItem(storage, token); };
const message = error => error?.response?.data?.message || error?.response?.data?.msg || error?.message || 'Something went wrong';
const readable = field => field.label.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, text => text.toUpperCase());
const dateInput = value => value ? String(value).slice(0, 10) : '';
const filled = value => Array.isArray(value) ? value.length > 0 : typeof value === 'boolean' || (value !== undefined && value !== null && String(value).trim() !== '');
const rupees = value => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(Number(value) || 0);
const day = value => value ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
const tone = status => /paid|approved|admitted|accepted|complete|enrolled|confirmed/i.test(status || '') ? 'success'
  : /reject|fail|cancel|expired/i.test(status || '') ? 'error' : /pending|due/i.test(status || '') ? 'warning' : /draft/i.test(status || '') ? 'default' : 'info';
const GROUP_ICONS = { Identity: PersonOutline, 'Family & Address': HomeOutlined, 'Education & Work': WorkOutline, 'Additional Details': TuneOutlined };
const SECTION_ICONS = { Overview: SpaceDashboardOutlined, Education: SchoolOutlined, Documents: FolderOpenOutlined, 'Programs interested': StarOutline, Applications: AssignmentOutlined, Payments: PaymentsOutlined, Queries: ForumOutlined, Security: LockOutlined };
const EXTRA = ['Education', 'Documents', 'Programs interested', 'Applications', 'Payments', 'Queries', 'Security'];
const AUTOSAVE_BEFORE = ['Applications', 'Security'];
// Profile tabs are shown as blocks of related fields. Fields the server sends that are not listed here appear in an
// "Other details" block of their own tab; HIDDEN fields are never shown to the lead.
const HIDDEN = new Set(['uilanguage', 'scholarshipapplicationrevision', 'feecategory', 'feecategorytransferrevision', 'comments', 'enrollmentprofilerevision', 'degree', 'academicyear', 'department', 'joiningdate', 'utmsource', 'photo']);
const WIDE = { wide: true }, AREA = { wide: true, multiline: true };
const PROFILE_LAYOUT = {
  Identity: [
    { title: 'Personal details', icon: PersonOutline, fields: [['name', 'Full name'], ['gender', 'Gender'], ['nationality', 'Nationality']] },
    { title: 'Contact details', icon: PhoneOutlined, fields: [['email', 'Email'], ['phone', 'Mobile number'], ['googleemail', 'Google email']] }
  ],
  'Family & Address': [
    { title: 'Parents', icon: FamilyRestroom, fields: [['fathername', "Father's name"], ['fathermobile', "Father's mobile"], ['mothername', "Mother's name"], ['mothermobile', "Mother's mobile"]] },
    { title: 'Guardian', icon: SupervisorAccountOutlined, fields: [['guardianname', "Guardian's name"], ['guardianmobile', "Guardian's mobile"], ['guardianemail', "Guardian's email"]] },
    { title: 'Current address', icon: HomeOutlined, fields: [['address', 'Address', AREA], ['city', 'City'], ['district', 'District'], ['state', 'State'], ['country', 'Country'], ['pincode', 'PIN code']] },
    { title: 'Permanent and present address', icon: PlaceOutlined, fields: [['permanentaddress', 'Permanent address', AREA], ['presentaddress', 'Present address', AREA], ['samestate', 'Same state as the institution']] },
    { title: 'Family background', icon: AccountBalanceWalletOutlined, fields: [['annualincome', 'Annual family income'], ['freeshipcardholder', 'Freeship card holder'], ['quota', 'Quota']] }
  ],
  'Education & Work': [
    { title: 'Class 12', icon: SchoolOutlined, fields: [['12thinstitution', 'School / college', WIDE], ['12thboard', 'Board'], ['12thpassingyear', 'Passing year'], ['12thmarks', 'Marks (%)'], ['12thgrade', 'Grade']] },
    { title: 'Class 10', icon: SchoolOutlined, fields: [['10thinstitution', 'School', WIDE], ['10thboard', 'Board'], ['10thpassingyear', 'Passing year'], ['10thmarks', 'Marks (%)'], ['10thgrade', 'Grade']] },
    { title: 'Other details', icon: WorkOutline, fields: [['Mediumofinstruction', 'Medium of instruction'], ['skills', 'Skills', WIDE]] }
  ],
  'Additional Details': [
    { title: 'Category', icon: CategoryOutlined, fields: [['category', 'Category']] },
    { title: 'Identity documents', icon: BadgeOutlined, fields: [['aadhar', 'Aadhaar number'], ['pan', 'PAN']] },
    { title: 'Other contact', icon: ContactPhoneOutlined, fields: [['contact', 'Alternate contact number']] }
  ]
};
const CATEGORIES = ['General', 'SC', 'ST', 'OBC'];
const NATIONALITIES = ['Indian', ...'Afghan|Albanian|Algerian|American|Andorran|Angolan|Antiguan|Argentine|Armenian|Australian|Austrian|Azerbaijani|Bahamian|Bahraini|Bangladeshi|Barbadian|Belarusian|Belgian|Belizean|Beninese|Bhutanese|Bolivian|Bosnian|Botswanan|Brazilian|British|Bruneian|Bulgarian|Burkinabe|Burmese|Burundian|Cambodian|Cameroonian|Canadian|Cape Verdean|Central African|Chadian|Chilean|Chinese|Colombian|Comoran|Congolese|Costa Rican|Croatian|Cuban|Cypriot|Czech|Danish|Djiboutian|Dominican|Dutch|East Timorese|Ecuadorian|Egyptian|Emirati|Equatorial Guinean|Eritrean|Estonian|Eswatini|Ethiopian|Fijian|Filipino|Finnish|French|Gabonese|Gambian|Georgian|German|Ghanaian|Greek|Grenadian|Guatemalan|Guinea-Bissauan|Guinean|Guyanese|Haitian|Honduran|Hungarian|Icelandic|Indonesian|Iranian|Iraqi|Irish|Israeli|Italian|Ivorian|Jamaican|Japanese|Jordanian|Kazakh|Kenyan|Kiribati|Kuwaiti|Kyrgyz|Lao|Latvian|Lebanese|Liberian|Libyan|Liechtensteiner|Lithuanian|Luxembourgish|Macedonian|Malagasy|Malawian|Malaysian|Maldivian|Malian|Maltese|Marshallese|Mauritanian|Mauritian|Mexican|Micronesian|Moldovan|Monegasque|Mongolian|Montenegrin|Moroccan|Mozambican|Namibian|Nauruan|Nepalese|New Zealander|Nicaraguan|Nigerian|Nigerien|North Korean|Norwegian|Omani|Pakistani|Palauan|Palestinian|Panamanian|Papua New Guinean|Paraguayan|Peruvian|Polish|Portuguese|Qatari|Romanian|Russian|Rwandan|Saint Lucian|Salvadoran|Samoan|San Marinese|Sao Tomean|Saudi|Senegalese|Serbian|Seychellois|Sierra Leonean|Singaporean|Slovak|Slovenian|Solomon Islander|Somali|South African|South Korean|South Sudanese|Spanish|Sri Lankan|Sudanese|Surinamese|Swedish|Swiss|Syrian|Taiwanese|Tajik|Tanzanian|Thai|Togolese|Tongan|Trinidadian|Tunisian|Turkish|Turkmen|Tuvaluan|Ugandan|Ukrainian|Uruguayan|Uzbek|Vanuatuan|Vatican|Venezuelan|Vietnamese|Yemeni|Zambian|Zimbabwean'.split('|')];
const PHONE_FIELDS = /mobile|phone|contact/i, NUMERIC_FIELDS = /pincode|passingyear|marks|annualincome|aadhar/i;

function buildLayout(fields) {
  const byName = new Map(fields.filter(field => !HIDDEN.has(field.field)).map(field => [field.field, field]));
  const used = new Set(), tabs = {};
  for (const [tab, blocks] of Object.entries(PROFILE_LAYOUT)) {
    tabs[tab] = blocks.map(block => ({ ...block, fields: block.fields.filter(([name]) => byName.has(name)).map(([name, label, options = {}]) => { used.add(name); return { ...byName.get(name), label, ...options }; }) })).filter(block => block.fields.length);
  }
  for (const field of byName.values()) {
    if (used.has(field.field)) continue;
    const tab = PROFILE_LAYOUT[field.group] ? field.group : 'Additional Details';
    let other = tabs[tab].find(block => block.title === 'Other details');
    if (!other) { other = { title: 'Other details', icon: TuneOutlined, fields: [] }; tabs[tab].push(other); }
    other.fields.push({ ...field, label: readable(field) });
  }
  return Object.fromEntries(Object.entries(tabs).filter(([, blocks]) => blocks.length));
}

function FieldBlock({ title, icon: Icon, done, total, children }) {
  const complete = total > 0 && done === total;
  return <Box sx={{ borderRadius: 3.5, border: `1px solid ${LINE}`, bgcolor: '#fff', overflow: 'hidden' }}>
    <Stack direction="row" alignItems="center" spacing={1.25} sx={{ px: 2.25, py: 1.5, bgcolor: '#fafbff', borderBottom: `1px solid ${LINE}` }}>
      <Box sx={{ width: 32, height: 32, borderRadius: 2, display: 'grid', placeItems: 'center', bgcolor: SOFT, color: MAIN }}><Icon sx={{ fontSize: 18 }} /></Box>
      <Typography component="div" role="heading" aria-level={3} sx={{ fontWeight: 750, color: INK, flex: 1 }}>{title}</Typography>
      <Chip size="small" icon={complete ? <CheckCircle sx={{ fontSize: '16px !important' }} /> : undefined} label={`${done}/${total}`}
        sx={{ fontWeight: 700, bgcolor: complete ? '#ecfdf5' : '#f1f5f9', color: complete ? '#047857' : MUTED, '& .MuiChip-icon': { color: '#059669' } }} />
    </Stack>
    <Box sx={{ p: 2.25 }}>{children}</Box>
  </Box>;
}

const card = { borderRadius: 4, border: `1px solid ${LINE}`, boxShadow: '0 1px 2px rgba(15,23,42,.04), 0 12px 32px -18px rgba(15,23,42,.18)', bgcolor: '#fff' };
const FONT = '"Inter", "SF Pro Text", system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
// The app's global stylesheet forces every <p> to 1rem (with !important), so this page renders text as div/span.
const VARIANTS = { body1: 'div', body2: 'div', subtitle1: 'div', subtitle2: 'div', caption: 'span', overline: 'span' };
const fontScope = { fontFamily: FONT, '& *, & *::before, & *::after': { boxSizing: 'border-box' }, '& .MuiInputBase-root input, & .MuiInputBase-root textarea': { margin: 0 }, '& .MuiInputBase-input': { boxSizing: 'content-box' }, '& .MuiTypography-root, & .MuiButton-root, & .MuiInputBase-root, & .MuiInputLabel-root, & .MuiChip-root, & .MuiTab-root, & .MuiAlert-message, & .MuiFormHelperText-root, & .MuiFormControlLabel-label': { fontFamily: FONT } };
// Shared look for every text box, dropdown and date field (crm2FieldTheme.js, also used by the staff lead editor).

const quiet = () => typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent);

function Ring({ value, size = 76, thickness = 4.5, color = '#fff', track = 'rgba(255,255,255,.22)', children }) {
  return <Box sx={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
    <CircularProgress aria-hidden variant="determinate" value={100} size={size} thickness={thickness} sx={{ color: track, position: 'absolute' }} />
    <CircularProgress aria-label="Profile completion" variant="determinate" value={value} size={size} thickness={thickness} sx={{ color, position: 'absolute', '& circle': { strokeLinecap: 'round' } }} />
    <Box sx={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}>{children}</Box>
  </Box>;
}

function strength(password) {
  const checks = [password.length >= 8, /[A-Z]/.test(password), /[a-z]/.test(password), /\d/.test(password), /[^A-Za-z0-9]/.test(password)];
  const score = checks.filter(Boolean).length;
  return { score, label: !password ? '' : score <= 2 ? 'Weak' : score <= 4 ? 'Good' : 'Strong', color: score <= 2 ? 'error' : score <= 4 ? 'warning' : 'success' };
}

/* ------------------------------------------------------------------ Login ------------------------------------------------------------------ */

const JOURNEY = [['Profile', PersonOutline], ['Apply', AssignmentOutlined], ['Pay', PaymentsOutlined], ['Admitted', SchoolOutlined]];
const FEATURES = [
  [AssignmentOutlined, 'Track applications', 'See every application and its status live.'],
  [FolderOpenOutlined, 'Upload documents', 'Photos, marksheets and certificates in one place.'],
  [ShieldOutlined, 'Pay securely', 'Pay fees online and get instant receipts.'],
  [ForumOutlined, 'Talk to admissions', 'Ask questions and get replies here.']
];

function LoginHero() {
  return <Box sx={{ display: { xs: 'none', md: 'flex' }, flex: 1.1, position: 'relative', overflow: 'hidden', background: GRADIENT, color: '#fff', p: { md: 6, lg: 8 }, flexDirection: 'column', justifyContent: 'space-between' }}>
    {[['-10%', '-8%', 420, 'rgba(56,189,248,.45)'], ['55%', '60%', 380, 'rgba(236,72,153,.35)'], ['20%', '70%', 260, 'rgba(255,255,255,.18)']].map(([top, left, size, color]) =>
      <Box key={top} aria-hidden sx={{ position: 'absolute', top, left, width: size, height: size, borderRadius: '50%', background: color, filter: 'blur(70px)', animation: 'leadFloat 14s ease-in-out infinite alternate', '@keyframes leadFloat': { from: { transform: 'translate(0,0)' }, to: { transform: 'translate(30px,-24px)' } } }} />)}
    <Stack direction="row" alignItems="center" spacing={1.5} sx={{ position: 'relative' }}>
      <Box sx={{ bgcolor: '#fff', borderRadius: 2.5, px: 1.5, py: 0.75, display: 'flex' }}><Box component="img" src={LOGO} alt="Campus Technology" sx={{ height: 30, width: 'auto' }} /></Box>
      <Chip label="Admissions portal" size="small" sx={{ bgcolor: 'rgba(255,255,255,.16)', color: '#fff', fontWeight: 700, backdropFilter: 'blur(6px)' }} />
    </Stack>
    <Box sx={{ position: 'relative', maxWidth: 560 }}>
      <Typography sx={{ fontSize: { md: 40, lg: 48 }, fontWeight: 800, lineHeight: 1.08, letterSpacing: '-0.02em' }}>Your admission journey, all in one place.</Typography>
      <Typography sx={{ mt: 2, fontSize: 17, opacity: 0.86, maxWidth: 480 }}>Complete your profile, apply to programs, upload documents, pay fees and talk to the admissions team.</Typography>
      <Stack direction="row" alignItems="center" sx={{ mt: 4 }} flexWrap="wrap" rowGap={1.5}>
        {JOURNEY.map(([label, Icon], index) => <React.Fragment key={label}>
          <Stack alignItems="center" spacing={0.75}>
            <Box sx={{ width: 48, height: 48, borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: 'rgba(255,255,255,.14)', border: '1px solid rgba(255,255,255,.35)', backdropFilter: 'blur(8px)' }}><Icon /></Box>
            <Typography variant="caption" sx={{ fontWeight: 700, letterSpacing: '.04em' }}>{label}</Typography>
          </Stack>
          {index < JOURNEY.length - 1 && <Box aria-hidden sx={{ width: 44, height: 2, mx: 1, mb: 3, background: 'linear-gradient(90deg, rgba(255,255,255,.7), rgba(255,255,255,.15))', borderRadius: 1 }} />}
        </React.Fragment>)}
      </Stack>
    </Box>
    <Grid container spacing={1.5} sx={{ position: 'relative' }}>
      {FEATURES.map(([Icon, title, text]) => <Grid item xs={6} key={title}>
        <Box sx={{ p: 2, borderRadius: 3, bgcolor: 'rgba(255,255,255,.1)', border: '1px solid rgba(255,255,255,.18)', backdropFilter: 'blur(10px)', height: '100%' }}>
          <Icon sx={{ fontSize: 22, mb: 0.75 }} />
          <Typography sx={{ fontWeight: 700, fontSize: 14 }}>{title}</Typography>
          <Typography sx={{ fontSize: 12.5, opacity: 0.8 }}>{text}</Typography>
        </Box>
      </Grid>)}
    </Grid>
  </Box>;
}

function LoginScreen({ onLoggedIn }) {
  const initialColid = useMemo(() => new URLSearchParams(window.location.search).get('colid') || '', []);
  const [credentials, setCredentials] = useState({ email: '', password: '', colid: initialColid });
  const [visible, setVisible] = useState(false), [caps, setCaps] = useState(false), [remember, setRemember] = useState(false);
  const [showColid, setShowColid] = useState(Boolean(initialColid)), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const [forgot, setForgot] = useState(false);
  const colidRef = useRef(null);
  const set = key => event => { setCredentials(previous => ({ ...previous, [key]: event.target.value })); setError(''); };
  const capsCheck = event => setCaps(Boolean(event.getModifierState?.('CapsLock')));
  const submit = async event => {
    event.preventDefault(); setBusy(true); setError('');
    try {
      const result = await ep1.post(`${root}/login`, credentials);
      keepToken(result.data.token, remember);
      onLoggedIn(result.data.token);
    } catch (failure) {
      const text = message(failure);
      setError(text);
      if (/institution id/i.test(text)) { setShowColid(true); setTimeout(() => colidRef.current?.focus(), 50); }
    } finally { setBusy(false); }
  };
  return <Box sx={{ minHeight: '100vh', display: 'flex', bgcolor: '#f5f7fb' }}>
    <LoginHero />
    <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
      <Box sx={{ display: { xs: 'block', md: 'none' }, background: GRADIENT, color: '#fff', px: 3, pt: 3, pb: 7 }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Box sx={{ bgcolor: '#fff', borderRadius: 2, px: 1.25, py: 0.5, display: 'flex' }}><Box component="img" src={LOGO} alt="Campus Technology" sx={{ height: 26 }} /></Box>
          <IconButton component={Link} to="/" aria-label="Back to website" sx={{ color: '#fff' }}><HomeOutlined /></IconButton>
        </Stack>
        <Typography sx={{ mt: 3, fontSize: 26, fontWeight: 800, lineHeight: 1.15 }}>Your admission journey, all in one place.</Typography>
      </Box>
      <Box sx={{ flex: 1, display: 'grid', placeItems: 'center', px: { xs: 2, sm: 4 }, py: { xs: 0, md: 6 }, mt: { xs: -5, md: 0 } }}>
        <Paper component="form" onSubmit={submit} elevation={0} sx={{ ...card, width: '100%', maxWidth: 440, p: { xs: 3, sm: 4.5 }, position: 'relative' }}>
          <Stack spacing={2.5}>
            <Box>
              <Typography component="div" role="heading" aria-level={1} sx={{ fontSize: 28, fontWeight: 800, color: INK, letterSpacing: '-0.01em' }}>Welcome back</Typography>
              <Typography sx={{ color: MUTED, mt: 0.5 }}>Sign in with the email or username your admissions team shared with you.</Typography>
            </Box>
            <Collapse in={Boolean(error)} unmountOnExit><Alert severity="error" variant="outlined" sx={{ borderRadius: 3 }}>{error}</Alert></Collapse>
            <TextField required autoFocus autoComplete="username" label="Email or username" value={credentials.email} onChange={set('email')}
              InputProps={{ startAdornment: <InputAdornment position="start"><PersonOutline sx={{ color: MUTED }} /></InputAdornment> }} />
            <TextField required autoComplete="current-password" label="Password" type={visible ? 'text' : 'password'} value={credentials.password} onChange={set('password')}
              onKeyUp={capsCheck} onKeyDown={capsCheck}
              helperText={caps ? <Stack component="span" direction="row" spacing={0.5} alignItems="center"><KeyboardCapslock sx={{ fontSize: 16 }} /><span>Caps Lock is on</span></Stack> : ' '}
              FormHelperTextProps={{ sx: { color: 'warning.main', mx: 0.5 } }}
              InputProps={{
                startAdornment: <InputAdornment position="start"><LockOutlined sx={{ color: MUTED }} /></InputAdornment>,
                endAdornment: <InputAdornment position="end"><IconButton aria-label={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible(previous => !previous)} edge="end">{visible ? <VisibilityOff /> : <Visibility />}</IconButton></InputAdornment>
              }} />
            <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mt: '-8px !important' }}>
              <FormControlLabel control={<Checkbox size="small" checked={remember} onChange={event => setRemember(event.target.checked)} />} label={<Typography variant="body2">Keep me signed in</Typography>} />
              <Button size="small" onClick={() => setForgot(true)} sx={{ textTransform: 'none', fontWeight: 700 }}>Forgot password?</Button>
            </Stack>
            {showColid
              ? <TextField inputRef={colidRef} label="Institution ID" value={credentials.colid} onChange={set('colid')} inputProps={{ inputMode: 'numeric' }}
                helperText="Needed only if you applied to more than one institution with the same email." />
              : <Button size="small" onClick={() => setShowColid(true)} sx={{ alignSelf: 'flex-start', textTransform: 'none', color: MUTED, mt: '-8px !important' }}>Applied to more than one institution? Add institution ID</Button>}
            <Button type="submit" variant="contained" size="large" disabled={busy}
              startIcon={busy ? <CircularProgress size={18} color="inherit" /> : <Login />}
              sx={{ py: 1.4, borderRadius: 3, fontWeight: 800, fontSize: 16, textTransform: 'none', background: BUTTON_GRADIENT, boxShadow: '0 12px 24px -10px rgba(79,70,229,.7)', '&:hover': { background: BUTTON_GRADIENT, filter: 'brightness(1.08)' } }}>Log in</Button>
            <Stack direction="row" spacing={1} alignItems="flex-start" sx={{ p: 1.5, borderRadius: 3, bgcolor: '#f1f5ff' }}>
              <InfoOutlined sx={{ color: MAIN, fontSize: 20, mt: '2px' }} />
              <Typography variant="body2" sx={{ color: DEEP }}>New here? Your login is created by the admissions team after you enquire. Ask your counsellor to send it by WhatsApp or email.</Typography>
            </Stack>
          </Stack>
        </Paper>
      </Box>
      <Stack direction="row" justifyContent="center" spacing={2} sx={{ py: 2.5, color: MUTED }}>
        <Button component={Link} to="/" size="small" startIcon={<HomeOutlined />} sx={{ textTransform: 'none', color: MUTED }}>Back to website</Button>
      </Stack>
    </Box>
    <Dialog open={forgot} onClose={() => setForgot(false)} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: 4 } }}>
      <DialogTitle sx={{ fontWeight: 800 }}>Forgot your password?</DialogTitle>
      <DialogContent>
        <Typography color="text.secondary">For your security, passwords are reset by the admissions team.</Typography>
        <Stack spacing={1.25} sx={{ mt: 2 }}>
          {['Contact your admissions counsellor by phone, WhatsApp or email.', 'They set a new password for you and can send it by WhatsApp or email.', 'Sign in with it, then change it under Security in your portal.'].map((step, index) =>
            <Stack direction="row" spacing={1.5} key={step} alignItems="flex-start">
              <Box sx={{ width: 24, height: 24, borderRadius: '50%', bgcolor: SOFT, color: MAIN, fontWeight: 800, fontSize: 13, display: 'grid', placeItems: 'center', flexShrink: 0 }}>{index + 1}</Box>
              <Typography variant="body2">{step}</Typography>
            </Stack>)}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}><Button variant="contained" onClick={() => setForgot(false)} sx={{ borderRadius: 2.5, textTransform: 'none', fontWeight: 700 }}>Got it</Button></DialogActions>
    </Dialog>
  </Box>;
}

/* ------------------------------------------------------------------ Portal ------------------------------------------------------------------ */

const NavTabs = memo(function NavTabs({ sections, tab, onChange, vertical, unread, complete }) {
  return <Tabs value={tab} onChange={(_, value) => onChange(value)} orientation={vertical ? 'vertical' : 'horizontal'} variant="scrollable" scrollButtons="auto" allowScrollButtonsMobile
    TabIndicatorProps={{ sx: vertical ? { left: 0, width: 3, borderRadius: 2, background: BUTTON_GRADIENT } : { height: 3, borderRadius: 2, background: BUTTON_GRADIENT } }}
    sx={{ '& .MuiTab-root': { textTransform: 'none', fontWeight: 600, color: MUTED, minHeight: 46, justifyContent: vertical ? 'flex-start' : 'center', borderRadius: 2.5, mx: vertical ? 1 : 0, px: 1.75, gap: 0.5 },
      '& .Mui-selected': { color: 'var(--campus-skin-main, #4338ca) !important', bgcolor: vertical ? SOFT : 'transparent' } }}>
    {sections.map(section => {
      const Icon = GROUP_ICONS[section] || SECTION_ICONS[section] || DescriptionOutlined;
      const label = section === 'Queries'
        ? <Badge badgeContent={unread} color="error" max={999} sx={{ pr: unread ? 1.5 : 0 }}>Queries</Badge>
        : <Stack direction="row" alignItems="center" spacing={0.75} component="span">{section}{complete[section] && <CheckCircle aria-hidden sx={{ fontSize: 15, color: 'success.main' }} />}</Stack>;
      return <Tab key={section} value={section} icon={<Icon sx={{ fontSize: 20 }} />} iconPosition="start" label={label}
        aria-label={section === 'Queries' ? `Queries, ${unread} unread replies` : undefined} />;
    })}
  </Tabs>;
});

function SectionCard({ title, subtitle, icon: Icon, action, children, progress }) {
  return <Paper elevation={0} sx={{ ...card, overflow: 'hidden' }}>
    <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ sm: 'center' }} justifyContent="space-between" spacing={1.5} sx={{ px: { xs: 2.5, md: 3.5 }, pt: 3, pb: 2 }}>
      <Stack direction="row" spacing={1.75} alignItems="center" sx={{ minWidth: 0 }}>
        {Icon && <Box sx={{ width: 44, height: 44, borderRadius: 3, display: 'grid', placeItems: 'center', background: SOFT, color: MAIN, flexShrink: 0 }}><Icon /></Box>}
        <Box sx={{ minWidth: 0 }}>
          <Typography component="div" role="heading" aria-level={2} sx={{ fontSize: 20, fontWeight: 800, color: INK }}>{title}</Typography>
          {subtitle && <Typography variant="body2" sx={{ color: MUTED }}>{subtitle}</Typography>}
        </Box>
      </Stack>
      {action}
    </Stack>
    {progress !== undefined && <LinearProgress variant="determinate" value={progress} sx={{ mx: { xs: 2.5, md: 3.5 }, height: 6, borderRadius: 3, bgcolor: '#eef2f7', '& .MuiLinearProgress-bar': { borderRadius: 3, background: BUTTON_GRADIENT } }} />}
    <Box sx={{ px: { xs: 2.5, md: 3.5 }, pt: 2.5, pb: 3.5 }}>{children}</Box>
  </Paper>;
}

function Empty({ icon: Icon, title, text, action }) {
  return <Stack alignItems="center" spacing={1} sx={{ py: 5, textAlign: 'center' }}>
    <Box sx={{ width: 64, height: 64, borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: '#f1f5f9', color: '#94a3b8' }}><Icon sx={{ fontSize: 30 }} /></Box>
    <Typography sx={{ fontWeight: 700, color: INK }}>{title}</Typography>
    {text && <Typography variant="body2" sx={{ color: MUTED, maxWidth: 380 }}>{text}</Typography>}
    {action}
  </Stack>;
}

function StatCard({ icon: Icon, label, value, hint, color, onClick }) {
  return <Paper elevation={0} onClick={onClick} role={onClick ? 'button' : undefined} tabIndex={onClick ? 0 : undefined}
    onKeyDown={event => { if (onClick && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); onClick(); } }}
    sx={{ ...card, p: 2.25, height: '100%', cursor: onClick ? 'pointer' : 'default', transition: 'transform .18s, box-shadow .18s', '&:hover': onClick ? { transform: 'translateY(-3px)', boxShadow: '0 18px 36px -18px rgba(79,70,229,.45)' } : {} }}>
    <Stack direction="row" spacing={1.75} alignItems="center">
      <Box sx={{ width: 46, height: 46, borderRadius: 3, display: 'grid', placeItems: 'center', bgcolor: `${color}14`, color, flexShrink: 0 }}><Icon /></Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="body2" sx={{ color: MUTED, fontWeight: 600 }}>{label}</Typography>
        <Typography sx={{ fontSize: 24, fontWeight: 800, color: INK, lineHeight: 1.2 }}>{value}</Typography>
        {hint && <Typography variant="caption" sx={{ color: MUTED }} noWrap component="div">{hint}</Typography>}
      </Box>
    </Stack>
  </Paper>;
}

function fileIcon(url = '') {
  if (/\.pdf($|\?)/i.test(url)) return <PictureAsPdf sx={{ color: '#dc2626' }} />;
  if (/\.(png|jpe?g|webp|gif)($|\?)/i.test(url)) return <ImageIcon sx={{ color: '#0891b2' }} />;
  return <DescriptionOutlined sx={{ color: MAIN }} />;
}

function DropZone({ disabled, onFile, accept, label, hint }) {
  const [over, setOver] = useState(false);
  return <Box component="label" onDragOver={event => { event.preventDefault(); if (!disabled) setOver(true); }} onDragLeave={() => setOver(false)}
    onDrop={event => { event.preventDefault(); setOver(false); if (!disabled && event.dataTransfer.files?.[0]) onFile(event.dataTransfer.files[0]); }}
    sx={{ display: 'block', textAlign: 'center', p: 3.5, borderRadius: 4, border: `2px dashed ${over ? MAIN : '#cbd5e1'}`, bgcolor: over ? SOFT : '#f8fafc', cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.6 : 1, transition: 'all .15s', '&:hover': disabled ? {} : { borderColor: MAIN, bgcolor: '#f5f7ff' } }}>
    <CloudUpload sx={{ fontSize: 38, color: MAIN }} />
    <Typography sx={{ fontWeight: 700, color: INK, mt: 0.5 }}>{label}</Typography>
    <Typography variant="body2" sx={{ color: MUTED }}>{hint}</Typography>
    <input hidden type="file" accept={accept} disabled={disabled} onChange={event => { const file = event.target.files?.[0]; event.target.value = ''; if (file) onFile(file); }} />
  </Box>;
}

function PasswordPanel({ api, email, onChanged, beforeChange }) {
  const [form, setForm] = useState({ current: '', password: '', confirm: '' }), [show, setShow] = useState(false), [busy, setBusy] = useState(false);
  const [error, setError] = useState(''), [done, setDone] = useState('');
  const meter = strength(form.password);
  const mismatch = form.confirm && form.confirm !== form.password;
  const set = key => event => { setForm(previous => ({ ...previous, [key]: event.target.value })); setError(''); setDone(''); };
  const submit = async event => {
    event.preventDefault();
    if (form.password.length < 8) return setError('New password must be at least 8 characters');
    if (mismatch) return setError('The new passwords do not match');
    if (!await beforeChange()) return;
    setBusy(true);
    try {
      const result = await api.post(`${root}/password`, { current: form.current, password: form.password });
      setForm({ current: '', password: '', confirm: '' }); setDone(result.data.message || 'Password changed');
      onChanged(result.data.token);
    } catch (failure) { setError(message(failure)); }
    finally { setBusy(false); }
  };
  const type = show ? 'text' : 'password';
  return <SectionCard title="Security" subtitle="Your login details and password" icon={Security}>
    <Grid container spacing={3}>
      <Grid item xs={12} md={5}>
        <Stack spacing={1.5} sx={{ p: 2.5, borderRadius: 3, bgcolor: '#f8fafc', border: `1px solid ${LINE}` }}>
          <Typography variant="overline" sx={{ color: MUTED, fontWeight: 700 }}>You sign in with</Typography>
          <Stack direction="row" spacing={1.25} alignItems="center"><EmailOutlined sx={{ color: MAIN }} /><Typography sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>{email}</Typography></Stack>
          <Typography variant="body2" sx={{ color: MUTED }}>or the username your admissions team gave you.</Typography>
          <Alert severity="info" icon={<ShieldOutlined />} sx={{ borderRadius: 2.5 }}>Changing your password signs you out on every other device.</Alert>
        </Stack>
      </Grid>
      <Grid item xs={12} md={7}>
        <Stack component="form" onSubmit={submit} spacing={2}>
          <Typography sx={{ fontWeight: 800, color: INK }}>Change password</Typography>
          {error && <Alert severity="error" sx={{ borderRadius: 2.5 }}>{error}</Alert>}
          {done && <Alert severity="success" sx={{ borderRadius: 2.5 }}>{done}</Alert>}
          <TextField required size="small" type={type} label="Current password" autoComplete="current-password" value={form.current} onChange={set('current')} />
          <Box>
            <TextField required fullWidth size="small" type={type} label="New password" autoComplete="new-password" value={form.password} onChange={set('password')}
              InputProps={{ endAdornment: <InputAdornment position="end"><IconButton size="small" aria-label={show ? 'Hide passwords' : 'Show passwords'} onClick={() => setShow(previous => !previous)}>{show ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}</IconButton></InputAdornment> }} />
            {form.password && <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 1 }}>
              <LinearProgress variant="determinate" value={meter.score * 20} color={meter.color} sx={{ flex: 1, height: 6, borderRadius: 3 }} />
              <Typography variant="caption" sx={{ fontWeight: 700, minWidth: 48 }} color={`${meter.color}.main`}>{meter.label}</Typography>
            </Stack>}
            <Typography variant="caption" sx={{ color: MUTED }}>At least 8 characters. Mix capitals, small letters, numbers and a symbol for a strong password.</Typography>
          </Box>
          <TextField required size="small" type={type} label="Confirm new password" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} error={Boolean(mismatch)} helperText={mismatch ? 'Passwords do not match' : ' '} />
          <Button type="submit" variant="contained" disabled={busy} startIcon={busy ? <CircularProgress size={16} color="inherit" /> : <LockOutlined />} sx={{ alignSelf: 'flex-start', borderRadius: 2.5, textTransform: 'none', fontWeight: 700, background: BUTTON_GRADIENT }}>Update password</Button>
        </Stack>
      </Grid>
    </Grid>
  </SectionCard>;
}

// The app's global stylesheet forces td { color: blue; text-align: center; font-weight: bolder } with !important.
const CELL_RESET = {
  '& td, & th': { color: `${INK} !important`, textAlign: 'left !important', fontSize: '14px !important', fontWeight: '400 !important', borderTop: '0 !important', fontFamily: 'inherit !important' },
  '& td.MuiTableCell-alignRight, & th.MuiTableCell-alignRight': { textAlign: 'right !important' },
  '& td.MuiTableCell-alignCenter, & th.MuiTableCell-alignCenter': { textAlign: 'center !important' },
  '& th': { color: `${MUTED} !important`, fontSize: '12px !important', fontWeight: '700 !important', textTransform: 'uppercase', letterSpacing: '.04em' }
};
const smUp = { display: { xs: 'none', sm: 'table-cell' } };
const DOC_TONE = { Pending: ['#b45309', '#fffbeb', 'Under review'], Approved: ['#047857', '#ecfdf5', 'Approved'], 'Sent back': ['#b91c1c', '#fef2f2', 'Sent back'] };
function DocStatusBadge({ status }) {
  const [color, bg, label] = DOC_TONE[status.status] || DOC_TONE.Pending;
  return <Box sx={{ my: 0.5 }}>
    <Chip size="small" label={status.status === 'Pending' ? `${label} · step ${status.step} of ${status.steps}` : label} sx={{ height: 22, fontWeight: 700, color, bgcolor: bg }} />
    {status.status === 'Sent back' && status.remarks && <Typography variant="caption" sx={{ display: 'block', color, mt: 0.5, whiteSpace: 'normal' }}>{status.remarks}</Typography>}
  </Box>;
}
const FEE_TONE = { Due: ['#b45309', '#fffbeb'], Paid: ['#047857', '#ecfdf5'], Upcoming: ['#475569', '#f1f5f9'], Waived: ['#6d28d9', '#f5f3ff'] };

// Program fees from fee configuration for one of the lead's programs interested; due items can be paid online.
function ProgramFees({ api, lead, go, onStarted }) {
  const programs = useMemo(() => (lead.programsinterested || []).filter(row => row.academicyear && row.programcode), [lead.programsinterested]);
  const keyOf = row => `${row.academicyear}|${row.programcode}`;
  const [selected, setSelected] = useState(() => programs[0] ? keyOf(programs[0]) : '');
  const [state, setState] = useState({ loading: false, data: null, error: '' });
  const [chosen, setChosen] = useState(() => new Set()), [busy, setBusy] = useState(false), [checkout, setCheckout] = useState(null), [payError, setPayError] = useState(''), [useCredit, setUseCredit] = useState(true);
  const current = programs.find(row => keyOf(row) === selected) || programs[0];
  const year = current?.academicyear, code = current?.programcode;
  const load = useCallback(async () => {
    if (!year || !code) return;
    setState(previous => ({ ...previous, loading: true, error: '' })); setPayError('');
    try {
      const result = await api.get(`${root}/fees`, { params: { academicyear: year, programcode: code } });
      const data = result.data.data || {};
      setState({ loading: false, data, error: '' });
      setChosen(new Set((data.items || []).filter(item => item.status === 'Due').map(item => item.feeid)));
    } catch (error) { setState({ loading: false, data: null, error: message(error) }); }
  }, [api, year, code]);
  useEffect(() => { load(); }, [load]);
  const items = state.data?.items || [];
  const due = items.filter(item => item.status === 'Due');
  const selectedTotal = due.filter(item => chosen.has(item.feeid)).reduce((sum, item) => sum + item.amount, 0);
  // Same rule as the server: at least ₹1 goes to the gateway unless the credit covers everything.
  const credit = state.data?.credit || 0, raw = useCredit ? Math.min(credit, selectedTotal) : 0, rest = Math.round((selectedTotal - raw) * 100) / 100, toPay = rest > 0 && rest < 1 ? Math.min(1, selectedTotal) : rest, creditUsed = Math.round((selectedTotal - toPay) * 100) / 100;
  const toggle = feeid => setChosen(previous => { const next = new Set(previous); if (next.has(feeid)) next.delete(feeid); else next.add(feeid); return next; });
  const toggleAll = () => setChosen(previous => previous.size === due.length ? new Set() : new Set(due.map(item => item.feeid)));
  const pay = async () => {
    setBusy(true); setPayError('');
    try {
      const result = await api.post(`${root}/fees/pay`, { academicyear: year, programcode: code, feeids: [...chosen], ...(creditUsed > 0 ? { usecredit: true } : {}) });
      setCheckout(result.data.data); onStarted?.(); if (result.data.data?.creditamount) load();
    } catch (error) { setPayError(message(error)); }
    finally { setBusy(false); }
  };
  const head = { bgcolor: '#f8fafc', borderBottom: `1px solid ${LINE}` };

  return <SectionCard title="Program fees" subtitle="Fees for your program from the institution's fee structure" icon={ReceiptLongOutlined}
    action={current && <Button onClick={load} startIcon={<Refresh />} disabled={state.loading} sx={{ textTransform: 'none', fontWeight: 700 }}>Refresh</Button>}>
    {!programs.length ? <Empty icon={StarOutline} title="Choose a program first" text="Fees are shown for the programs you are interested in."
      action={<Button variant="contained" onClick={() => go('Programs interested')} sx={{ mt: 1, borderRadius: 2.5, textTransform: 'none', fontWeight: 700, background: BUTTON_GRADIENT }}>Choose programs</Button>} />
      : <Stack spacing={2.5}>
        <Box>
          <Typography variant="body2" sx={{ color: MUTED, fontWeight: 600, mb: 1 }}>Program</Typography>
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap role="radiogroup" aria-label="Program">
            {programs.map(row => { const active = keyOf(row) === keyOf(current); return <Chip key={keyOf(row)} role="radio" aria-checked={active} clickable onClick={() => setSelected(keyOf(row))}
              label={`${row.program || row.programcode} · ${row.academicyear}`} icon={active ? <CheckCircle /> : undefined}
              sx={{ height: 38, borderRadius: 3, px: 0.5, fontWeight: 700, bgcolor: active ? SOFT : '#fff', color: active ? DEEP : INK, border: `1.5px solid ${active ? MAIN : LINE}`, '& .MuiChip-icon': { color: MAIN } }} />; })}
          </Stack>
        </Box>
        {state.loading && !state.data ? <Stack spacing={1}>{[0, 1, 2].map(key => <Skeleton key={key} variant="rounded" height={44} />)}</Stack>
          : state.error ? <Alert severity="error" sx={{ borderRadius: 3 }} action={<Button color="inherit" onClick={load}>Try again</Button>}>{state.error}</Alert>
            : state.data?.needsCategory ? <Alert severity="info" sx={{ borderRadius: 3 }} action={<Button color="inherit" onClick={() => go('Additional Details')}>Choose category</Button>}>Choose your category (General, SC, ST or OBC) in Additional details to see your fees.</Alert>
              : !items.length ? <Empty icon={ReceiptLongOutlined} title="No fees found yet" text={`No fees are set up for ${state.data?.program || 'this program'} in the ${state.data?.category || 'your'} category for ${state.data?.academicyear || 'this year'}. Contact the admissions team if you expected to pay now.`} />
                : <>
                  <Box><Grid container spacing={2}>
                    <Grid item xs={12} sm={4}><StatCard icon={PaymentsOutlined} label="Due now" value={rupees(state.data.payable)} hint={`${due.length} item${due.length === 1 ? '' : 's'}`} color="#d97706" /></Grid>
                    <Grid item xs={6} sm={4}><StatCard icon={CheckCircle} label="Paid" value={rupees(state.data.paid)} hint={`Category ${state.data.category}`} color="#059669" /></Grid>
                    <Grid item xs={6} sm={4}><StatCard icon={EventOutlined} label="Due later" value={rupees(state.data.upcoming)} hint="Not payable yet" color="#64748b" /></Grid>
                  </Grid></Box>
                  <TableContainer sx={{ borderRadius: 3, border: `1px solid ${LINE}`, ...CELL_RESET }}>
                    <Table size="small" aria-label="Fee structure">
                      <TableHead><TableRow>
                        <TableCell padding="checkbox" sx={head}>{due.length > 0 && <Checkbox size="small" checked={chosen.size === due.length} indeterminate={chosen.size > 0 && chosen.size < due.length} onChange={toggleAll} inputProps={{ 'aria-label': 'Select all due fees' }} />}</TableCell>
                        <TableCell sx={{ ...head, ...smUp }}>Semester</TableCell><TableCell sx={head}>Fee</TableCell><TableCell sx={{ ...head, ...smUp }}>Due date</TableCell>
                        <TableCell sx={head} align="right">Amount</TableCell><TableCell sx={head} align="center">Status</TableCell>
                      </TableRow></TableHead>
                      <TableBody>
                        {items.map(item => { const [color, bg] = FEE_TONE[item.status]; return <TableRow key={item.feeid} hover sx={{ bgcolor: item.status === 'Due' && chosen.has(item.feeid) ? '#fffdf5' : 'transparent', '& td': { borderColor: LINE, py: 1.25 } }}>
                          <TableCell padding="checkbox">{item.status === 'Due' && <Checkbox size="small" checked={chosen.has(item.feeid)} onChange={() => toggle(item.feeid)} inputProps={{ 'aria-label': `Pay ${item.feeitem}` }} />}</TableCell>
                          <TableCell sx={smUp}><Box component="span" sx={{ fontWeight: 600 }}>{item.semester || '—'}</Box></TableCell>
                          <TableCell><Typography sx={{ fontWeight: 700, color: INK, fontSize: 14.5 }}>{item.feeitem}</Typography>
                            <Typography variant="caption" sx={{ color: MUTED }}>{[item.feegroup, item.feetype].filter(Boolean).join(' · ')}</Typography>
                            <Typography variant="caption" sx={{ color: MUTED, display: { xs: 'block', sm: 'none' } }}>{[item.semester && `Sem ${item.semester}`, item.duedate && `Due ${day(item.duedate)}`].filter(Boolean).join(' · ')}</Typography></TableCell>
                          <TableCell sx={{ whiteSpace: 'nowrap', ...smUp }}><Box component="span" sx={{ color: MUTED }}>{day(item.duedate) || '—'}</Box></TableCell>
                          <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                            {item.adjusted && <Box component="span" sx={{ display: 'block', color: MUTED, textDecoration: 'line-through', fontSize: 12.5 }}>{rupees(item.originalamount)}</Box>}
                            <Box component="span" sx={{ fontWeight: 700, color: item.adjusted ? '#6d28d9' : INK }}>{rupees(item.amount)}</Box></TableCell>
                          <TableCell align="center"><Chip size="small" label={item.status === 'Upcoming' ? 'Due later' : item.status === 'Waived' ? 'Waived' : item.status} sx={{ fontWeight: 700, color, bgcolor: bg }} /></TableCell>
                        </TableRow>; })}
                        <TableRow sx={{ '& td': { borderBottom: 0, bgcolor: '#f8fafc' } }}>
                          <TableCell /><TableCell colSpan={3} sx={{ display: { xs: 'none', sm: 'table-cell' } }}><Box component="span" sx={{ fontWeight: 800 }}>Total fee structure</Box></TableCell>
                          <TableCell sx={{ display: { xs: 'table-cell', sm: 'none' } }}><Box component="span" sx={{ fontWeight: 800 }}>Total</Box></TableCell>
                          <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}><Box component="span" sx={{ fontWeight: 800 }}>{rupees(state.data.total)}</Box></TableCell><TableCell />
                        </TableRow>
                      </TableBody>
                    </Table>
                  </TableContainer>
                  {credit > 0 && <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }} sx={{ p: 2, borderRadius: 3.5, border: '1.5px solid #ddd6fe', background: 'linear-gradient(120deg,#faf5ff,#eef2ff)' }}>
                    <Avatar variant="rounded" sx={{ bgcolor: '#7c3aed', borderRadius: 2.5 }}><SavingsOutlined /></Avatar>
                    <Box sx={{ flex: 1 }}><Typography sx={{ fontWeight: 800, color: INK }}>You have {rupees(credit)} credit</Typography><Typography variant="body2" sx={{ color: MUTED }}>Money you already paid, such as a provisional fee. It is taken off the amount you pay now.</Typography></Box>
                    <FormControlLabel sx={{ mr: 0 }} control={<Switch checked={useCredit} onChange={event => setUseCredit(event.target.checked)} />} label="Use my credit" />
                  </Stack>}
                  {payError && <Alert severity="warning" sx={{ borderRadius: 3 }}>{payError}</Alert>}
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }} justifyContent="space-between" sx={{ p: 2.25, borderRadius: 3.5, color: '#fff', background: due.length ? 'linear-gradient(120deg,#1e1b4b,#4338ca)' : 'linear-gradient(120deg,#065f46,#059669)' }}>
                    <Box>
                      <Typography sx={{ opacity: 0.8, fontSize: 13, fontWeight: 600 }}>{due.length ? (creditUsed > 0 ? 'To pay after credit' : 'Selected to pay now') : 'Nothing due right now'}</Typography>
                      <Typography sx={{ fontSize: 26, fontWeight: 800 }}>{rupees(due.length ? toPay : 0)}</Typography>
                      {due.length > 0 && creditUsed > 0 && <Typography sx={{ opacity: 0.85, fontSize: 13 }}>{rupees(selectedTotal)} selected, less {rupees(creditUsed)} credit</Typography>}
                      {!due.length && state.data.upcoming > 0 && <Typography sx={{ opacity: 0.85, fontSize: 13 }}>{rupees(state.data.upcoming)} becomes payable on the due dates shown.</Typography>}
                    </Box>
                    {due.length > 0 && <Button variant="contained" size="large" disabled={busy || !selectedTotal} onClick={pay} startIcon={busy ? <CircularProgress size={18} color="inherit" /> : <LockOutlined />}
                      sx={{ bgcolor: '#fff', color: '#312e81', fontWeight: 800, borderRadius: 3, textTransform: 'none', px: 3, '&:hover': { bgcolor: SOFT } }}>{creditUsed > 0 && !toPay ? `Pay with ${rupees(creditUsed)} credit` : `Pay ${rupees(toPay)} securely`}</Button>}
                  </Stack>
                </>}
      </Stack>}
    <Dialog open={Boolean(checkout)} onClose={() => setCheckout(null)} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: 4 } }}>
      <DialogTitle component="div" sx={{ fontWeight: 800, fontSize: '20px !important' }}>{checkout?.status === 'Paid' ? 'Paid from your credit' : 'Your payment is ready'}</DialogTitle>
      <DialogContent>
        {checkout?.creditamount > 0 && <Alert severity="success" sx={{ mb: 2, borderRadius: 3 }}>{rupees(checkout.creditamount)} {checkout.status === 'Paid' ? 'was paid from your credit.' : 'of your credit is set aside for this payment.'}</Alert>}
        {checkout?.status === 'Paid' ? <Typography color="text.secondary">Nothing more to pay. Receipt {checkout.receiptno}</Typography> : <>
        <Typography sx={{ fontSize: 30, fontWeight: 800, color: INK }}>{rupees(checkout?.amount)}</Typography>
        <Typography color="text.secondary" sx={{ mt: 0.5 }}>You will pay on the secure payment page by UPI, card or net banking. Come back here and press Refresh after paying.</Typography></>}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={() => setCheckout(null)} sx={{ textTransform: 'none' }}>{checkout?.status === 'Paid' ? 'Close' : 'Later'}</Button>
        {checkout?.status !== 'Paid' && <Button variant="contained" href={checkout ? `/crm2-lead-pay?token=${encodeURIComponent(checkout.paytoken)}` : undefined} endIcon={<ArrowForward />} sx={{ borderRadius: 2.5, textTransform: 'none', fontWeight: 800, background: BUTTON_GRADIENT }}>Continue to payment</Button>}
      </DialogActions>
    </Dialog>
  </SectionCard>;
}

// Application, entrance test and provisional admission fee of every submitted application, with their receipts.
function AdmissionFees({ lead, applications, go }) {
  const [seen, setSeen] = useState({}), sent = useMemo(() => (applications || []).filter(app => app._id && app.applicationstatus && app.applicationstatus !== 'Draft'), [applications]);
  const drafts = (applications || []).length - sent.length, none = sent.length > 0 && sent.every(app => seen[app._id] === 0);
  const report = useMemo(() => Object.fromEntries(sent.map(app => [app._id, fees => setSeen(old => (old[app._id] === fees.length ? old : { ...old, [app._id]: fees.length }))])), [sent]);
  return <SectionCard title="Application and admission fees" subtitle="Pay the fees of your application, such as the application fee and entrance test fee, and download the receipts" icon={AssignmentOutlined}>
    {applications === null ? <Skeleton variant="rounded" height={150} /> : !sent.length ? <Empty icon={AssignmentOutlined} title={drafts ? 'Submit your application first' : 'No applications yet'} text={drafts ? 'You can pay the fees here as soon as your application is submitted.' : 'Start an application. Its fees will appear here after you submit it.'} action={<Button variant="contained" onClick={() => go('Applications')} sx={{ borderRadius: 2.5, textTransform: 'none', fontWeight: 800, background: BUTTON_GRADIENT }}>Go to applications</Button>} />
      : <>{sent.map(app => <ApplicantFeePay key={app._id} colid={lead.colid} applicationid={String(app._id)} onFees={report[app._id]} heading={app.programapplied || app.programcode || 'Application'} note={[app.academicyear, `Application ${app.applicationnumber || app._id}`].filter(Boolean).join(' · ')} />)}
        {none && <Empty icon={PaymentsOutlined} title="No fee to pay" text="No fee is set for your program." />}</>}
  </SectionCard>;
}

function PaymentReceipt({ api, id }) {
  const [data, setData] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const open = async () => { setBusy(true); setError(''); try { setData((await api.post(`${root}/payments/${id}/receipt`, {})).data.data); } catch (e) { setError(e?.response?.data?.message || 'Unable to open the receipt'); } setBusy(false); };
  return data ? <ReceiptActions data={data} size="small" options={{ group: false, semester: false, address: false }} /> : <Box><Button size="small" variant="outlined" color="success" disabled={busy} onClick={open} sx={{ borderRadius: 2.5, textTransform: 'none', fontWeight: 700 }}>{busy ? 'Opening…' : 'Get receipt'}</Button>{error && <Typography variant="caption" color="error" component="div">{error}</Typography>}</Box>;
}

function PaymentsPanel({ api, lead, go, payments, applications, onRefresh, loading }) {
  const list = payments || [];
  return <Stack spacing={3}>
    <AdmissionFees lead={lead} applications={applications} go={go} />
    <ProgramFees api={api} lead={lead} go={go} onStarted={onRefresh} />
    <SectionCard title="Payment history" subtitle="Receipts and payments requested by the admissions team" icon={PaymentsOutlined}
      action={<Button onClick={onRefresh} startIcon={<Refresh />} disabled={loading} sx={{ textTransform: 'none', fontWeight: 700 }}>Refresh</Button>}>
      {payments === null ? <Stack spacing={1.5}>{[0, 1].map(key => <Skeleton key={key} variant="rounded" height={84} />)}</Stack>
        : !list.length ? <Empty icon={PaymentsOutlined} title="No payments yet" text="Your paid fees and any payment the admissions team requests will appear here." />
          : <Stack spacing={1.5}>{list.map(row => <Paper key={row._id} elevation={0} sx={{ p: 2.25, borderRadius: 3, border: `1px solid ${row.status === 'Pending' ? '#fde68a' : LINE}`, bgcolor: row.status === 'Pending' ? '#fffbeb' : '#fff' }}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }} justifyContent="space-between">
              <Box sx={{ minWidth: 0 }}>
                <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                  <Typography sx={{ fontWeight: 800, color: INK }}>{row.purpose || 'Payment'}</Typography>
                  <Chip size="small" label={row.status} color={tone(row.status)} variant={row.status === 'Paid' ? 'filled' : 'outlined'} />
                </Stack>
                <Typography variant="body2" sx={{ color: MUTED }}>{[row.program, row.academicyear, row.mode === 'Manual' ? row.method : 'Online', row.status === 'Paid' ? `Paid ${day(row.paiddate)}` : `Requested ${day(row.createdAt)}`].filter(Boolean).join(' · ')}</Typography>
                {row.items?.length > 0 && <Typography variant="body2" sx={{ color: MUTED }}>{row.items.map(item => item.feeitem).join(', ')}</Typography>}
                {row.creditamount > 0 && <Typography variant="caption" sx={{ color: '#6d28d9', fontWeight: 700, display: 'block' }}>{rupees(row.creditamount)} from credit</Typography>}
                {row.receiptno && <Typography variant="caption" sx={{ color: '#047857', fontWeight: 700 }}>Receipt {row.receiptno}</Typography>}
                {row.status === 'Pending' && row.expiresAt && <Typography variant="caption" sx={{ color: '#b45309', display: 'block' }}>Pay by {day(row.expiresAt)}</Typography>}
                {row.status === 'Expired' && <Typography variant="caption" sx={{ color: 'error.main', display: 'block' }}>This payment link has expired.</Typography>}
              </Box>
              <Stack direction="row" spacing={1.5} alignItems="center" sx={{ flexShrink: 0 }}>
                <Typography sx={{ fontSize: 22, fontWeight: 800, color: INK }}>{rupees(row.amount)}</Typography>
                {row.status === 'Paid' && <PaymentReceipt api={api} id={row._id} />}
                {row.paytoken && <Button variant="contained" endIcon={<OpenInNew />} href={`/crm2-lead-pay?token=${encodeURIComponent(row.paytoken)}`}
                  sx={{ borderRadius: 2.5, textTransform: 'none', fontWeight: 800, background: BUTTON_GRADIENT }}>Pay now</Button>}
              </Stack>
            </Stack>
          </Paper>)}</Stack>}
    </SectionCard>
  </Stack>;
}

function Overview({ lead, percent, steps, applications, payments, unread, go }) {
  const due = (payments || []).filter(row => row.status === 'Pending');
  const paid = (payments || []).filter(row => row.status === 'Paid');
  const apps = applications || [];
  const next = steps.find(step => !step.done);
  return <Stack spacing={3}>
    <Box><Grid container spacing={2}>
      <Grid item xs={6} lg={3}><StatCard icon={PersonOutline} label="Profile" value={`${percent}%`} hint={percent === 100 ? 'All done' : 'Complete your details'} color="#4f46e5" onClick={() => go(steps[1]?.section || 'Identity')} /></Grid>
      <Grid item xs={6} lg={3}><StatCard icon={AssignmentOutlined} label="Applications" value={applications === null ? '–' : apps.length} hint={apps[0]?.applicationstatus || 'None started'} color="#0891b2" onClick={() => go('Applications')} /></Grid>
      <Grid item xs={6} lg={3}><StatCard icon={PaymentsOutlined} label="Payments due" value={payments === null ? '–' : rupees(due.reduce((sum, row) => sum + row.amount, 0))} hint={`${paid.length} paid`} color="#d97706" onClick={() => go('Payments')} /></Grid>
      <Grid item xs={6} lg={3}><StatCard icon={ForumOutlined} label="New replies" value={unread} hint="From admissions" color="#db2777" onClick={() => go('Queries')} /></Grid>
    </Grid></Box>
    {due.filter(row => row.paytoken).slice(0, 2).map(row => <Paper key={row._id} elevation={0} sx={{ p: 2.5, borderRadius: 4, color: '#fff', background: 'linear-gradient(120deg,#f59e0b,#ea580c)', boxShadow: '0 18px 36px -20px rgba(234,88,12,.8)' }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }} justifyContent="space-between">
        <Box><Typography sx={{ fontWeight: 800, fontSize: 18 }}>{rupees(row.amount)} due · {row.purpose || 'Payment'}</Typography><Typography sx={{ opacity: 0.9 }} variant="body2">{row.expiresAt ? `Pay by ${day(row.expiresAt)}` : 'Pay securely online'}</Typography></Box>
        <Button variant="contained" href={`/crm2-lead-pay?token=${encodeURIComponent(row.paytoken)}`} target="_blank" rel="noopener" endIcon={<ArrowForward />} sx={{ bgcolor: '#fff', color: '#9a3412', fontWeight: 800, borderRadius: 2.5, textTransform: 'none', '&:hover': { bgcolor: '#fff7ed' } }}>Pay now</Button>
      </Stack>
    </Paper>)}
    <Box><Grid container spacing={3}>
      <Grid item xs={12} md={6}>
        <SectionCard title="Your next steps" subtitle={next ? `Up next: ${next.label}` : 'You are all set. We will be in touch.'} icon={AutoAwesome}>
          <Stack spacing={0.5}>
            {steps.map(step => <Stack key={step.label} direction="row" spacing={1.5} alignItems="center" role="button" tabIndex={0} onClick={() => go(step.section)}
              onKeyDown={event => { if (event.key === 'Enter') go(step.section); }}
              sx={{ p: 1.25, borderRadius: 2.5, cursor: 'pointer', '&:hover': { bgcolor: '#f8fafc' } }}>
              {step.done ? <CheckCircle sx={{ color: 'success.main' }} /> : <RadioButtonUnchecked sx={{ color: '#cbd5e1' }} />}
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography sx={{ fontWeight: 700, color: step.done ? MUTED : INK, textDecoration: step.done ? 'line-through' : 'none' }}>{step.label}</Typography>
                {step.hint && <Typography variant="caption" sx={{ color: MUTED }}>{step.hint}</Typography>}
              </Box>
              <ChevronRight sx={{ color: '#cbd5e1' }} />
            </Stack>)}
          </Stack>
        </SectionCard>
      </Grid>
      <Grid item xs={12} md={6}>
        <SectionCard title="Applications" subtitle="Latest status of your applications" icon={AssignmentOutlined}
          action={<Button onClick={() => go('Applications')} endIcon={<ArrowForward />} sx={{ textTransform: 'none', fontWeight: 700 }}>Open</Button>}>
          {applications === null ? <Stack spacing={1}>{[0, 1, 2].map(key => <Skeleton key={key} variant="rounded" height={56} />)}</Stack>
            : !apps.length ? <Empty icon={AssignmentOutlined} title="No applications yet" text={lead.programsinterested?.length ? 'Start an application for a program you are interested in.' : 'Choose the programs you are interested in, then start an application.'}
              action={<Button variant="contained" onClick={() => go(lead.programsinterested?.length ? 'Applications' : 'Programs interested')} sx={{ mt: 1, borderRadius: 2.5, textTransform: 'none', fontWeight: 700, background: BUTTON_GRADIENT }}>{lead.programsinterested?.length ? 'Start an application' : 'Choose programs'}</Button>} />
              : <Stack spacing={1.25}>{apps.slice(0, 5).map(app => <Stack key={app._id} direction="row" spacing={1.5} alignItems="center" sx={{ p: 1.5, borderRadius: 3, border: `1px solid ${LINE}` }}>
                <Box sx={{ width: 40, height: 40, borderRadius: 2.5, bgcolor: '#ecfeff', color: '#0891b2', display: 'grid', placeItems: 'center', flexShrink: 0 }}><SchoolOutlined /></Box>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 700, color: INK }} noWrap>{app.programapplied || app.programcode || 'Application'}</Typography>
                  <Typography variant="caption" sx={{ color: MUTED }}>{[app.academicyear, app.applicationnumber || app.applicationid].filter(Boolean).join(' · ')}</Typography>
                </Box>
                <Stack spacing={0.5} alignItems="flex-end">
                  <Chip size="small" label={app.applicationstatus || 'Draft'} color={tone(app.applicationstatus || 'Draft')} />
                  {app.paymentstatus && <Typography variant="caption" sx={{ color: tone(app.paymentstatus) === 'success' ? '#047857' : MUTED, fontWeight: 600 }}>Fee {String(app.paymentstatus).toLowerCase()}</Typography>}
                </Stack>
              </Stack>)}</Stack>}
        </SectionCard>
      </Grid>
    </Grid></Box>
  </Stack>;
}

export default function LeadLoginPortal() {
  const outer = useTheme();
  const theme = useMemo(() => ({
    ...outer,
    components: { ...outer.components, ...INPUT_COMPONENTS, MuiTypography: { ...outer.components?.MuiTypography, defaultProps: { ...outer.components?.MuiTypography?.defaultProps, variantMapping: VARIANTS } } }
  }), [outer]);
  return <ThemeProvider theme={theme}><Box sx={fontScope}><LeadPortalApp /></Box></ThemeProvider>;
}

function LeadPortalApp() {
  const [token, setToken] = useState(readToken);
  const [lead, setLead] = useState(null), [fields, setFields] = useState([]), [tab, setTab] = useState(() => (new URLSearchParams(window.location.search).get('tab') === 'Payments' ? 'Payments' : 'Overview')); // the payment page comes back here
  const [unreadReplies, setUnreadReplies] = useState(0), [applications, setApplications] = useState(null), [payments, setPayments] = useState(null);
  const [loading, setLoading] = useState(false), [saving, setSaving] = useState(false), [uploading, setUploading] = useState(false), [loadError, setLoadError] = useState('');
  const [dirty, setDirty] = useState(false), [notice, setNotice] = useState(null), [documentType, setDocumentType] = useState(null), [reload, setReload] = useState(0);
  const leadRef = useRef(null), savedRef = useRef(null);
  leadRef.current = lead;
  const theme = useTheme();
  const vertical = useMediaQuery(theme.breakpoints.up('md'));
  const toast = useCallback((text, severity = 'success') => setNotice({ text, severity }), []);
  // After login the institution is known even when the link did not name it.
  const institution = lead?.colid;
  useEffect(() => { if (institution) loadColourScheme(institution); }, [institution]);
  const signedOut = useCallback(() => { dropToken(); setToken(''); setLead(null); setDirty(false); setApplications(null); setPayments(null); setTab('Overview'); }, []);

  const api = useMemo(() => {
    const request = async (method, url, data, config = {}) => {
      try { return await ep1.request({ ...config, method, url, data, headers: { ...config.headers, Authorization: `Bearer ${token}` } }); }
      catch (error) {
        if (error.response?.status === 401) { signedOut(); setNotice({ text: 'Your session has ended. Please log in again.', severity: 'info' }); }
        throw error;
      }
    };
    return { get: (url, config) => request('get', url, undefined, config), post: (url, data, config) => request('post', url, data, config) };
  }, [token, signedOut]);

  const refreshUnread = useCallback(async () => {
    if (!token) return;
    try { const result = await api.get(`${root}/queries/unread-count`); setUnreadReplies(Number(result.data.count) || 0); }
    catch { /* The inbox reports request errors; background badge polling remains quiet. */ }
  }, [api, token]);
  useEffect(() => {
    if (!token) { setUnreadReplies(0); return undefined; }
    refreshUnread();
    const interval = setInterval(refreshUnread, 30000);
    window.addEventListener('focus', refreshUnread);
    return () => { clearInterval(interval); window.removeEventListener('focus', refreshUnread); };
  }, [token, refreshUnread]);

  useEffect(() => {
    if (!token) return undefined;
    const controller = new AbortController(); setLoading(true); setLoadError('');
    api.get(`${root}/profile`, { signal: controller.signal })
      .then(result => { if (!controller.signal.aborted) { const loaded = (result.data.fields || []).some(field => field.field === 'nationality') && !result.data.data.nationality ? { ...result.data.data, nationality: 'Indian' } : result.data.data; setLead(loaded); savedRef.current = loaded; setFields(result.data.fields || []); setDirty(false); } })
      .catch(error => { if (!controller.signal.aborted && error.response?.status !== 401) setLoadError(message(error)); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [token, api, reload]);

  const leadId = lead?._id;
  const loadApplications = useCallback(async () => {
    try { const result = await api.get(`${root}/applications`); setApplications(Array.isArray(result.data.data) ? result.data.data : []); }
    catch { setApplications(previous => previous || []); }
  }, [api]);
  const loadPayments = useCallback(async () => {
    try { const result = await api.get(`${root}/payments`); setPayments(Array.isArray(result.data.data) ? result.data.data : []); }
    catch (error) { setPayments(previous => previous || []); if (error.response?.status !== 401) toast(message(error), 'error'); }
  }, [api, toast]);
  useEffect(() => {
    if (!leadId) return;
    if (tab === 'Overview') { loadApplications(); loadPayments(); }
    if (tab === 'Payments') { loadApplications(); loadPayments(); }
  }, [leadId, tab, loadApplications, loadPayments]);
  // Approval status of each uploaded document (Lead document approval), reloaded when documents change.
  const [docStatus, setDocStatus] = useState({});
  const documentKey = (lead?.documents || []).map(document => document.url).join('|');
  useEffect(() => {
    if (!leadId || !['Documents', 'Overview'].includes(tab) || !documentKey) return undefined;
    let live = true;
    const timer = setTimeout(() => api.get(`${root}/documents/status`).then(result => {
      if (!live) return;
      const map = {};
      for (const row of result.data.data || []) if (!map[row.url]) map[row.url] = row;
      setDocStatus(map);
    }).catch(() => {}), 400);
    return () => { live = false; clearTimeout(timer); };
  }, [api, leadId, tab, documentKey]);
  const sentBack = (lead?.documents || []).filter(document => docStatus[document.url]?.status === 'Sent back');

  useEffect(() => {
    if (!dirty) return undefined;
    const warn = event => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const change = (field, value) => { setLead(previous => ({ ...previous, [field]: value })); setDirty(true); };
  const save = useCallback(async (data = leadRef.current, success = 'Profile saved') => {
    setSaving(true);
    try { const result = await api.post(`${root}/profile`, data); setLead(result.data.data); savedRef.current = result.data.data; setDirty(false); if (success) toast(success); return true; }
    catch (error) { if (error.response?.status !== 401) toast(message(error), 'error'); return false; }
    finally { setSaving(false); }
  }, [api, toast]);
  const discard = () => { setLead(savedRef.current); setDirty(false); toast('Changes discarded', 'info'); };
  const go = useCallback(async next => {
    if (next === tab) return;
    if (AUTOSAVE_BEFORE.includes(next) && dirty && !await save(leadRef.current, 'Profile saved')) return;
    setTab(next);
    if (!quiet()) window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [tab, dirty, save]);
  const logout = async () => {
    if (dirty && !window.confirm('Your profile has unsaved changes. Log out without saving?')) return;
    try { await api.post(`${root}/logout`, {}); } catch { /* Expired sessions can still be cleared locally. */ }
    signedOut();
  };
  const upload = async (file, kind) => {
    if (file.size > 25 * 1024 * 1024) return toast('Maximum file size is 25 MB', 'error');
    if (kind === 'photo' && !/^image\//.test(file.type)) return toast('Choose a JPG, PNG, WEBP or GIF image', 'error');
    const body = new FormData(); body.append('file', file); body.append('kind', kind === 'photo' ? 'photo' : 'document'); setUploading(true);
    try {
      const result = await api.post(`${root}/upload`, body);
      const current = leadRef.current;
      const next = kind === 'photo' ? { ...current, photo: result.data.url }
        : { ...current, documents: [...(current.documents || []), { documentname: documentType.name, title: result.data.title || file.name, url: result.data.url }] };
      setLead(next); setDirty(true);
      await save(next, kind === 'photo' ? 'Photo updated' : 'Document uploaded');
    } catch (error) { if (error.response?.status !== 401) toast(message(error), 'error'); }
    finally { setUploading(false); }
  };
  const removeDocument = async index => {
    const current = leadRef.current, document = current.documents[index];
    if (!window.confirm(`Remove ${document.documentname || 'this document'}?`)) return;
    const next = { ...current, documents: current.documents.filter((_, i) => i !== index) };
    setLead(next); setDirty(true); await save(next, 'Document removed');
  };
  const passwordChanged = newToken => {
    if (!newToken) return;
    keepToken(newToken, Boolean(localStorage.getItem(storage)));
    setToken(newToken);
    toast('Password changed. Other devices have been signed out.');
  };

  const layout = useMemo(() => buildLayout(fields), [fields]);
  const groups = useMemo(() => Object.keys(layout), [layout]);
  const progress = useMemo(() => {
    if (!lead) return { groups: {}, blocks: {}, percent: 0 };
    const byGroup = {}, blocks = {};
    for (const group of groups) {
      const list = layout[group].flatMap(block => block.fields);
      byGroup[group] = { done: list.filter(field => filled(lead[field.field])).length, total: list.length };
      for (const block of layout[group]) blocks[`${group}/${block.title}`] = { done: block.fields.filter(field => filled(lead[field.field])).length, total: block.fields.length };
    }
    const extras = [filled(lead.photo), filled(lead.education), filled(lead.documents), filled(lead.programsinterested)];
    const done = Object.values(byGroup).reduce((sum, row) => sum + row.done, 0) + extras.filter(Boolean).length;
    const total = Object.values(byGroup).reduce((sum, row) => sum + row.total, 0) + extras.length;
    return { groups: byGroup, blocks, percent: total ? Math.round(done / total * 100) : 0 };
  }, [lead, layout, groups]);
  const complete = useMemo(() => {
    const result = Object.fromEntries(Object.entries(progress.groups).map(([group, row]) => [group, row.total > 0 && row.done === row.total]));
    if (lead) Object.assign(result, { Education: filled(lead.education), Documents: filled(lead.documents), 'Programs interested': filled(lead.programsinterested) });
    return result;
  }, [progress, lead]);
  const steps = useMemo(() => {
    if (!lead) return [];
    const incomplete = groups.find(group => !complete[group]);
    const totals = Object.values(progress.groups).reduce((sum, row) => ({ done: sum.done + row.done, total: sum.total + row.total }), { done: 0, total: 0 });
    const list = [
      { label: 'Add your photo', done: filled(lead.photo), section: groups[0] || 'Identity' },
      { label: 'Fill in your details', done: !incomplete, section: incomplete || groups[0] || 'Identity', hint: `${totals.done} of ${totals.total} fields filled` },
      { label: 'Add your education', done: filled(lead.education), section: 'Education' },
      { label: 'Upload your documents', done: filled(lead.documents), section: 'Documents', hint: filled(lead.documents) ? `${lead.documents.length} uploaded` : 'Marksheets, ID proof, certificates' },
      { label: 'Choose programs', done: filled(lead.programsinterested), section: 'Programs interested' },
      { label: 'Start an application', done: Boolean(applications?.length), section: 'Applications' }
    ];
    const due = (payments || []).filter(row => row.status === 'Pending');
    if ((payments || []).length) list.push({ label: 'Pay your fees', done: !due.length, section: 'Payments', hint: due.length ? `${rupees(due.reduce((sum, row) => sum + row.amount, 0))} due` : 'All paid' });
    return list;
  }, [lead, groups, complete, progress, applications, payments]);
  const sections = useMemo(() => ['Overview', ...groups, ...EXTRA], [groups]);

  const renderField = field => {
    const value = lead[field.field] ?? '', set = next => change(field.field, next), label = field.label;
    const choose = (options, current) => <Autocomplete options={current && !options.includes(current) ? [current, ...options] : options} value={current || null}
      onChange={(_, next) => set(next || '')} renderInput={params => <TextField {...params} size="small" label={label} />} />;
    if (field.field === 'nationality') return choose(NATIONALITIES, value);
    if (field.field === 'category') return choose(CATEGORIES, value);
    if (['quota', 'Mediumofinstruction'].includes(field.field)) {
      return <ProgramChoice api={api} title={label} endpoint={`${root}/options`} params={{ field: field.field }} value={value ? { name: value } : null} onChange={option => set(option?.name || '')} />;
    }
    if (field.type === 'Boolean') return <Autocomplete options={['Yes', 'No']} value={value === true ? 'Yes' : value === false ? 'No' : null} onChange={(_, next) => set(next === 'Yes' ? true : next === 'No' ? false : '')} renderInput={params => <TextField {...params} size="small" label={label} />} />;
    if (field.options?.length) return choose(field.options, value);
    const numeric = field.type === 'Number' || NUMERIC_FIELDS.test(field.field), phone = PHONE_FIELDS.test(field.field);
    return <TextField fullWidth size="small" label={label} type={field.type === 'Date' ? 'date' : field.type === 'Number' ? 'number' : field.field.includes('email') ? 'email' : 'text'}
      InputLabelProps={field.type === 'Date' ? { shrink: true } : undefined} value={field.type === 'Date' ? dateInput(value) : value} onChange={event => set(event.target.value)}
      inputProps={{ inputMode: phone ? 'tel' : numeric ? 'numeric' : undefined, autoComplete: phone ? 'tel' : undefined }}
      multiline={Boolean(field.multiline)} minRows={field.multiline ? 2 : undefined} />;
  };

  if (!token) return <>
    <LoginScreen onLoggedIn={setToken} />
    <Snackbar open={Boolean(notice)} autoHideDuration={6000} onClose={() => setNotice(null)} anchorOrigin={{ vertical: 'top', horizontal: 'center' }}><Alert variant="filled" severity={notice?.severity || 'success'} onClose={() => setNotice(null)}>{notice?.text}</Alert></Snackbar>
  </>;

  const profileSection = groups.includes(tab);
  const sectionIcon = GROUP_ICONS[tab] || SECTION_ICONS[tab] || DescriptionOutlined;

  return <Box sx={{ minHeight: '100vh', bgcolor: '#f5f7fb', backgroundImage: 'radial-gradient(1200px 400px at 10% -10%, rgba(99,102,241,.10), transparent), radial-gradient(900px 380px at 100% 0%, rgba(8,145,178,.08), transparent)', pb: dirty ? 12 : 4 }}>
    <Box component="header" sx={{ position: 'sticky', top: 0, zIndex: 10, bgcolor: 'rgba(255,255,255,.78)', backdropFilter: 'saturate(180%) blur(14px)', borderBottom: `1px solid ${LINE}` }}>
      <Stack direction="row" alignItems="center" spacing={1.5} sx={{ maxWidth: 1360, mx: 'auto', px: { xs: 2, md: 3 }, height: 64 }}>
        <Box component="img" src={LOGO} alt="Campus Technology" sx={{ height: 34, width: 'auto' }} />
        <Box sx={{ width: '1px', height: 26, bgcolor: LINE, display: { xs: 'none', sm: 'block' } }} />
        <Typography sx={{ fontWeight: 800, color: INK, flex: 1, display: { xs: 'none', sm: 'block' } }}>Admissions portal</Typography>
        <Box sx={{ flex: { xs: 1, sm: 0 } }} />
        <Tooltip title="Back to website"><IconButton component={Link} to="/" aria-label="Home"><HomeOutlined /></IconButton></Tooltip>
        {lead && <Stack direction="row" alignItems="center" spacing={1} sx={{ display: { xs: 'none', sm: 'flex' } }}>
          <LeadPhotoAvatar photo={lead.photo} name={lead.name} size={34} />
          <Typography variant="body2" sx={{ fontWeight: 700, maxWidth: 160 }} noWrap>{lead.name}</Typography>
        </Stack>}
        <Button startIcon={<Logout />} onClick={logout} sx={{ textTransform: 'none', fontWeight: 700, color: INK }}>Log out</Button>
      </Stack>
      {(loading || saving) && <LinearProgress sx={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 2 }} />}
    </Box>

    {!lead ? <Box sx={{ maxWidth: 1360, mx: 'auto', px: { xs: 2, md: 3 }, py: 4 }}>
      {loadError ? <Paper elevation={0} sx={{ ...card, p: 4, maxWidth: 520, mx: 'auto' }}>
        <Empty icon={InfoOutlined} title="We could not load your portal" text={loadError} action={<Stack direction="row" spacing={1} sx={{ mt: 1 }}><Button variant="contained" startIcon={<Refresh />} onClick={() => setReload(value => value + 1)}>Try again</Button><Button onClick={signedOut}>Log in again</Button></Stack>} />
      </Paper> : <Stack spacing={3}><Skeleton variant="rounded" height={170} sx={{ borderRadius: 5 }} /><Grid container spacing={2}>{[0, 1, 2, 3].map(key => <Grid item xs={6} lg={3} key={key}><Skeleton variant="rounded" height={92} sx={{ borderRadius: 4 }} /></Grid>)}</Grid></Stack>}
    </Box> : <Box sx={{ maxWidth: 1360, mx: 'auto', px: { xs: 2, md: 3 }, py: { xs: 2.5, md: 3.5 } }}>
      <Paper elevation={0} sx={{ position: 'relative', overflow: 'hidden', borderRadius: 5, background: GRADIENT, color: '#fff', p: { xs: 2.5, md: 3.5 }, mb: 3, boxShadow: '0 24px 48px -28px rgba(79,70,229,.9)' }}>
        <Box aria-hidden sx={{ position: 'absolute', right: -60, top: -80, width: 280, height: 280, borderRadius: '50%', background: 'rgba(255,255,255,.08)' }} />
        <Box aria-hidden sx={{ position: 'absolute', right: 140, bottom: -120, width: 220, height: 220, borderRadius: '50%', background: 'rgba(56,189,248,.18)', filter: 'blur(10px)' }} />
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={{ xs: 2, sm: 3 }} alignItems={{ sm: 'center' }} sx={{ position: 'relative' }}>
          <Box sx={{ position: 'relative', width: 'fit-content' }}>
            <Box sx={{ p: '3px', borderRadius: '50%', background: 'rgba(255,255,255,.35)' }}><LeadPhotoAvatar photo={lead.photo} name={lead.name} size={88} /></Box>
            <Tooltip title="Change photo"><IconButton component="label" aria-label="Change photo" disabled={uploading} size="small" sx={{ position: 'absolute', right: -2, bottom: -2, bgcolor: '#fff', color: MAIN, boxShadow: 2, '&:hover': { bgcolor: SOFT } }}>
              {uploading ? <CircularProgress size={16} /> : <CameraAlt fontSize="small" />}
              <input hidden type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={event => { const file = event.target.files?.[0]; event.target.value = ''; if (file) upload(file, 'photo'); }} />
            </IconButton></Tooltip>
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={{ opacity: 0.8, fontWeight: 600, fontSize: 13, letterSpacing: '.06em', textTransform: 'uppercase' }}>Welcome</Typography>
            <Typography component="div" role="heading" aria-level={1} sx={{ fontSize: { xs: 26, md: 32 }, fontWeight: 800, lineHeight: 1.15, overflowWrap: 'anywhere' }}>{lead.name || 'Your portal'}</Typography>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={{ xs: 1, sm: 3 }} sx={{ mt: 1.5 }}>
              {[[EmailOutlined, 'Email', lead.email], [PhoneOutlined, 'Mobile', lead.phone]].map(([Icon, title, text]) => <Stack key={title} direction="row" spacing={1.25} alignItems="center" sx={{ minWidth: 0 }}>
                <Box sx={{ width: 34, height: 34, borderRadius: 2.5, display: 'grid', placeItems: 'center', bgcolor: 'rgba(255,255,255,.16)', flexShrink: 0 }}><Icon sx={{ fontSize: 18 }} /></Box>
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontSize: 11.5, opacity: 0.75, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.06em' }}>{title}</Typography>
                  <Typography sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>{text || 'Not added'}</Typography>
                </Box>
              </Stack>)}
            </Stack>
          </Box>
          <Stack direction="row" spacing={2} alignItems="center" sx={{ bgcolor: 'rgba(255,255,255,.12)', border: '1px solid rgba(255,255,255,.2)', borderRadius: 4, p: 1.75, backdropFilter: 'blur(8px)' }}>
            <Ring value={progress.percent} color={progress.percent === 100 ? '#6ee7b7' : '#fff'}><Typography sx={{ fontWeight: 800, fontSize: 18 }}>{progress.percent}%</Typography></Ring>
            <Box>
              <Typography sx={{ fontWeight: 800 }}>Profile {progress.percent === 100 ? 'complete' : 'progress'}</Typography>
              <Typography variant="body2" sx={{ opacity: 0.85, maxWidth: 180 }}>{progress.percent === 100 ? 'Great work. Everything is filled in.' : 'A complete profile speeds up your admission.'}</Typography>
            </Box>
          </Stack>
        </Stack>
      </Paper>

      <Grid container spacing={3}>
        <Grid item xs={12} md={3}>
          <Paper elevation={0} sx={{ ...card, py: vertical ? 1.5 : 0, position: { md: 'sticky' }, top: { md: 88 } }}>
            {vertical && <Typography variant="overline" sx={{ px: 2.75, color: MUTED, fontWeight: 800 }}>Menu</Typography>}
            <NavTabs sections={sections} tab={tab} onChange={go} vertical={vertical} unread={unreadReplies} complete={complete} />
          </Paper>
        </Grid>
        <Grid item xs={12} md={9}>
          {tab === 'Overview' && sentBack.length > 0 && <Alert severity="warning" sx={{ mb: 2.5, borderRadius: 3 }} action={<Button color="inherit" onClick={() => go('Documents')}>View</Button>}>
            {sentBack.map(document => document.documentname).join(', ')} {sentBack.length === 1 ? 'was' : 'were'} sent back by the admissions team. Please upload a corrected file.</Alert>}
          {tab === 'Overview' && <Overview lead={lead} percent={progress.percent} steps={steps} applications={applications} payments={payments} unread={unreadReplies} go={go} />}

          {profileSection && <SectionCard title={tab} icon={sectionIcon} progress={progress.groups[tab]?.total ? progress.groups[tab].done / progress.groups[tab].total * 100 : undefined}
            subtitle={progress.groups[tab] ? `${progress.groups[tab].done} of ${progress.groups[tab].total} filled` : ''}
            action={<Button variant="contained" startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <Save />} disabled={saving || uploading} onClick={() => save()} sx={{ borderRadius: 2.5, textTransform: 'none', fontWeight: 700, background: BUTTON_GRADIENT }}>Save profile</Button>}>
            {tab === (groups[0] || 'Identity') && <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2.5} alignItems={{ sm: 'center' }} sx={{ p: 2, mb: 3, borderRadius: 3, bgcolor: '#f8fafc', border: `1px solid ${LINE}` }}>
              <LeadPhotoAvatar photo={lead.photo} name={lead.name} size={72} />
              <Stack spacing={1} sx={{ flex: 1, minWidth: 0 }}>
                <Typography sx={{ fontWeight: 700 }}>Profile photo</Typography>
                <TextField fullWidth size="small" label="Photo link" value={lead.photo || ''} onChange={event => change('photo', event.target.value)} />
              </Stack>
              <Stack direction={{ xs: 'row', sm: 'column' }} spacing={1}>
                <Button component="label" variant="outlined" disabled={saving || uploading} startIcon={<CloudUpload />} sx={{ borderRadius: 2.5, textTransform: 'none', fontWeight: 700 }}>Upload photo
                  <input hidden type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={event => { const file = event.target.files?.[0]; event.target.value = ''; if (file) upload(file, 'photo'); }} />
                </Button>
                {lead.photo && <Button color="inherit" startIcon={<Delete />} onClick={() => change('photo', '')} sx={{ textTransform: 'none', color: MUTED }}>Remove</Button>}
              </Stack>
            </Stack>}
            <Stack spacing={2.5}>
              {(layout[tab] || []).map(block => { const count = progress.blocks[`${tab}/${block.title}`] || { done: 0, total: 0 }; return <FieldBlock key={block.title} title={block.title} icon={block.icon} done={count.done} total={count.total}>
                <Grid container spacing={2}>{block.fields.map(field => <Grid item xs={12} sm={field.wide ? 12 : 6} lg={field.wide ? (field.multiline ? 12 : 8) : 4} key={field.field}>{renderField(field)}</Grid>)}</Grid>
              </FieldBlock>; })}
            </Stack>
          </SectionCard>}

          {tab === 'Education' && <SectionCard title="Education" subtitle="Your schools, colleges and results" icon={SchoolOutlined}
            action={<Button variant="contained" startIcon={<Save />} disabled={saving} onClick={() => save()} sx={{ borderRadius: 2.5, textTransform: 'none', fontWeight: 700, background: BUTTON_GRADIENT }}>Save profile</Button>}>
            <Grid container spacing={2}><Crm2Education allowAi={false} value={lead.education || []} onChange={value => change('education', value)} /></Grid>
          </SectionCard>}

          {tab === 'Programs interested' && <SectionCard title="Programs interested" subtitle="Pick the programs you would like to apply to, in order of preference" icon={StarOutline}
            action={<Button variant="contained" startIcon={<Save />} disabled={saving} onClick={() => save()} sx={{ borderRadius: 2.5, textTransform: 'none', fontWeight: 700, background: BUTTON_GRADIENT }}>Save profile</Button>}>
            <Grid container spacing={2}><Crm2ProgramsInterested api={api} portal value={lead.programsinterested || []} onChange={value => change('programsinterested', value)} /></Grid>
          </SectionCard>}

          {tab === 'Documents' && <SectionCard title="Documents" subtitle="Upload marksheets, ID proof and certificates. Files are saved straight away." icon={FolderOpenOutlined}>
            <Grid container spacing={3}>
              <Grid item xs={12} md={5}>
                <Stack spacing={2}>
                  <ProgramChoice api={api} title="Document type" endpoint={`${root}/options`} params={{ field: 'document' }} value={documentType} onChange={setDocumentType} />
                  <DropZone disabled={!documentType || uploading} onFile={file => upload(file, 'document')} label={uploading ? 'Uploading…' : 'Upload document'} hint={documentType ? 'Drag a file here or click to choose · up to 25 MB' : 'Choose the document type first'} />
                  {uploading && <LinearProgress sx={{ borderRadius: 2 }} />}
                </Stack>
              </Grid>
              <Grid item xs={12} md={7}>
                {sentBack.length > 0 && <Alert severity="warning" sx={{ mb: 2, borderRadius: 3 }}>
                  {sentBack.length === 1 ? 'One document was' : `${sentBack.length} documents were`} sent back by the admissions team. Upload a corrected file of the same type, then remove the old one.
                </Alert>}
                {!(lead.documents || []).length ? <Empty icon={FolderOpenOutlined} title="No documents yet" text="Your uploaded documents will appear here." />
                  : <Grid container spacing={1.5}>{lead.documents.map((document, index) => <Grid item xs={12} sm={6} key={`${document.url}-${index}`}>
                    <Stack direction="row" spacing={1.5} alignItems="center" sx={{ p: 1.5, borderRadius: 3, border: `1px solid ${LINE}`, height: '100%', '&:hover': { borderColor: '#c7d2fe', bgcolor: '#fafbff' } }}>
                      <Box sx={{ width: 42, height: 42, borderRadius: 2.5, bgcolor: '#f8fafc', display: 'grid', placeItems: 'center', flexShrink: 0 }}>{fileIcon(document.url)}</Box>
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography sx={{ fontWeight: 700, color: INK }} noWrap>{document.documentname || 'Document'}</Typography>
                        {docStatus[document.url] && <DocStatusBadge status={docStatus[document.url]} />}
                        <Typography variant="caption" component="a" href={document.url} target="_blank" rel="noreferrer" sx={{ color: MAIN, display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{document.title || 'View document'}</Typography>
                      </Box>
                      <Tooltip title="Open"><IconButton size="small" component="a" href={document.url} target="_blank" rel="noreferrer" aria-label={`Open ${document.documentname || 'document'}`}><OpenInNew fontSize="small" /></IconButton></Tooltip>
                      <Tooltip title="Remove"><IconButton size="small" aria-label="Remove document" onClick={() => removeDocument(index)}><Delete fontSize="small" /></IconButton></Tooltip>
                    </Stack>
                  </Grid>)}</Grid>}
              </Grid>
            </Grid>
          </SectionCard>}

          {tab === 'Applications' && <SectionCard title="Applications" subtitle="Start, continue and track your applications" icon={AssignmentOutlined}>
            <Crm2Applications lead={lead} api={api} portal />
          </SectionCard>}

          {tab === 'Payments' && <PaymentsPanel api={api} lead={lead} go={go} payments={payments} applications={applications} loading={loading} onRefresh={loadPayments} />}

          {tab === 'Queries' && <SectionCard title="Queries" subtitle="Ask the admissions team anything and see their replies" icon={ForumOutlined}>
            <LeadQueryInbox api={api} portal onRead={refreshUnread} />
          </SectionCard>}

          {tab === 'Security' && <PasswordPanel api={api} email={lead.email} onChanged={passwordChanged} beforeChange={async () => !dirty || save(leadRef.current, 'Profile saved')} />}
        </Grid>
      </Grid>
    </Box>}

    <Collapse in={dirty && Boolean(lead)} unmountOnExit>
      <Paper elevation={0} role="region" aria-label="Unsaved changes" sx={{ position: 'fixed', left: '50%', transform: 'translateX(-50%)', bottom: 20, zIndex: 20, width: 'calc(100% - 32px)', maxWidth: 640, px: 2.5, py: 1.5, borderRadius: 4, bgcolor: INK, color: '#fff', boxShadow: '0 24px 48px -16px rgba(15,23,42,.55)' }}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#fbbf24', flexShrink: 0 }} />
          <Typography sx={{ flex: 1, fontWeight: 600 }}>You have unsaved changes</Typography>
          <Button onClick={discard} startIcon={<Undo />} disabled={saving} sx={{ color: '#cbd5e1', textTransform: 'none' }}>Discard</Button>
          <Button onClick={() => save()} variant="contained" disabled={saving || uploading} startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <Save />} sx={{ borderRadius: 2.5, textTransform: 'none', fontWeight: 800, background: BUTTON_GRADIENT }}>Save changes</Button>
        </Stack>
      </Paper>
    </Collapse>
    <Snackbar open={Boolean(notice)} autoHideDuration={6000} onClose={() => setNotice(null)} anchorOrigin={{ vertical: 'top', horizontal: 'center' }}><Alert variant="filled" severity={notice?.severity || 'success'} onClose={() => setNotice(null)}>{notice?.text}</Alert></Snackbar>
  </Box>;
}
