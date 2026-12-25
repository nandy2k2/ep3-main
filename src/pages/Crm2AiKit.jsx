// Shared by the AI agents screens of CRM 2 Admin Dashboard 2: saving with field errors, API keys and the provider/key/model choice.
import React, { useState } from 'react';
import { Alert, Autocomplete, Box, Button, ButtonBase, CircularProgress, IconButton, InputAdornment, Stack, TextField, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { Add, BoltOutlined, CheckCircle, KeyOutlined, Visibility, VisibilityOff } from '@mui/icons-material';
import ep1 from '../api/ep1';
import { Heading, Popup, SaveActions, auth, msg } from './Crm2CampusVisitScreens';

export const root = '/api/v2/crm2-ai-agents', AI = '#4f46e5', VOICE = '#7c3aed', FOLLOW = '#0891b2', KEY = '#b45309', OK = '#059669', WARN = '#b45309', BAD = '#dc2626', MUTED = '#64748b';
export const PROVIDER = { Claude: ['#c2410c', 'Anthropic'], OpenAI: ['#0f766e', 'GPT models'], Gemini: ['#2563eb', 'Google'] };
export const post = (path, body) => ep1.post(root + path, body, auth()).then(r => r.data);
export const same = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();
export const when = v => (v ? new Date(v).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }) : '');
// Like useSave, and also keeps the field errors the server sends back.
export function useSubmit(request, onDone) {
  const [state, setState] = useState({ busy: false, error: '', fields: {} });
  const run = async (...a) => { setState({ busy: true, error: '', fields: {} }); try { const r = await request(...a); setState({ busy: false, error: '', fields: {} }); onDone(r); } catch (e) { setState({ busy: false, error: msg(e), fields: e?.response?.data?.errors || {} }); } };
  return { ...state, run, clear: () => setState(s => (s.error ? { ...s, error: '', fields: {} } : s)) };
}
export const ProviderPicker = ({ value, onChange, disabled, error }) => <Box><Stack direction="row" gap={1} role="radiogroup" aria-label="AI provider">{Object.entries(PROVIDER).map(([p, [color, note]]) => { const on = value === p;
  return <ButtonBase key={p} role="radio" aria-checked={on} aria-label={p} disabled={disabled} onClick={() => onChange(p)} sx={{ flex: 1, p: 1.25, borderRadius: '14px', border: '2px solid', borderColor: on ? color : '#e6eaf2', bgcolor: on ? alpha(color, 0.07) : '#fff', opacity: disabled && !on ? 0.45 : 1, flexDirection: 'column' }}>
    <Stack direction="row" alignItems="center" gap={0.5}>{on && <CheckCircle sx={{ fontSize: 16, color }} />}<Typography component="div" sx={{ fontWeight: 800, color: on ? color : '#334155' }}>{p}</Typography></Stack><Typography variant="caption" color="text.secondary">{note}</Typography></ButtonBase>; })}</Stack>{error && <Typography variant="caption" color="error">{error}</Typography>}</Box>;

export function KeyEditor({ record = {}, keys, onClose, onSaved }) {
  const [k, setK] = useState({ name: '', provider: '', secret: '', ...record }), [tried, setTried] = useState(false), [show, setShow] = useState(false);
  const { busy, error, fields, run, clear } = useSubmit(() => post('/keys/save', { id: record._id, name: k.name, provider: k.provider, secret: k.secret }), r => onSaved(r, k));
  const set = p => { setK(v => ({ ...v, ...p })); clear(); }, name = k.name.trim();
  const e = { name: !name ? 'Enter a name for this key' : name.length > 60 ? 'Keep the name under 60 characters' : keys.some(x => x._id !== record._id && same(x.name, name)) ? 'This name is already used' : '', provider: k.provider ? '' : 'Choose the provider', secret: !k.secret.trim() ? (record._id ? '' : 'Paste the API key') : k.secret.trim().length < 15 || /\s/.test(k.secret.trim()) ? 'This does not look like an API key' : '' };
  const err = f => (tried && e[f]) || fields[f] || '';
  return <Popup title={record._id ? 'Edit API key' : 'Add an API key'} note="Stored encrypted. It is never shown again after saving." icon={KeyOutlined} color={KEY} busy={busy} onClose={onClose} actions={<SaveActions busy={busy} onClose={onClose} label="Save key" color={KEY} onSave={() => { setTried(true); if (!Object.values(e).some(Boolean)) run(); }} />}>
    <Stack spacing={2.25}>{error && <Alert severity="error">{error}</Alert>}
      <ProviderPicker value={k.provider} onChange={provider => set({ provider })} disabled={!!record._id} error={err('provider')} />
      <TextField size="small" label="Name of the key *" placeholder="Admission office key" value={k.name} onChange={x => set({ name: x.target.value })} error={!!err('name')} helperText={err('name')} />
      <TextField size="small" label={record._id ? 'New API key' : 'API key *'} type={show ? 'text' : 'password'} autoComplete="new-password" value={k.secret} onChange={x => set({ secret: x.target.value })} error={!!err('secret')} helperText={err('secret') || (record._id ? `Leave empty to keep the key ending in ${record.last4}` : 'Copy it from your account with the provider')}
        InputProps={{ endAdornment: <InputAdornment position="end"><IconButton size="small" aria-label={show ? 'Hide key' : 'Show key'} onClick={() => setShow(v => !v)}>{show ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}</IconButton></InputAdornment> }} />
    </Stack></Popup>;
}
// Provider, key and model of one agent. New keys can be added here, and the key and model can be tried before saving.
export function AiChoice({ options, value, onChange, errors, onReload, note }) {
  const [adding, setAdding] = useState(false), [asking, setAsking] = useState(''), [result, setResult] = useState(null), [loaded, setLoaded] = useState({}), keys = options.keys.filter(k => k.provider === value.provider), chosen = keys.find(k => k._id === value.keyid) || null, color = PROVIDER[value.provider]?.[0] || AI;
  const set = p => { setResult(null); onChange(p); }, models = loaded[value.keyid] || options.models[value.provider] || [];
  const ask = async (kind, path) => { setAsking(kind); setResult(null); try { const r = await post(path, { provider: value.provider, keyid: value.keyid, model: value.model }); if (r.models) { setLoaded(l => ({ ...l, [value.keyid]: r.models })); setResult({ ok: true, text: `${r.models.length} models found for this key. Open the Model list to choose.` }); } else setResult({ ok: true, text: r.message }); } catch (e) { setResult({ ok: false, text: msg(e) }); } setAsking(''); };
  return <Box sx={{ p: 2, borderRadius: '18px', border: '1px solid', borderColor: alpha(color, 0.25), bgcolor: alpha(color, 0.03) }}><Stack spacing={1.75}>
    <Box><Heading size={15}>AI provider, key and model</Heading>{note && <Typography variant="caption" color="text.secondary">{note}</Typography>}</Box>
    <ProviderPicker value={value.provider} error={errors.provider} onChange={provider => { if (provider === value.provider) return; const own = options.keys.filter(k => k.provider === provider); set({ provider, keyid: own.length === 1 ? own[0]._id : '', model: options.models[provider]?.[0] || '' }); }} />
    {value.provider && <><Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.5 }}>
      <Autocomplete options={keys} value={chosen} getOptionLabel={k => `${k.name} (…${k.last4})`} isOptionEqualToValue={(a, b) => a._id === b._id} noOptionsText={`No ${value.provider} key yet. Add one.`} onChange={(_, k) => set({ keyid: k?._id || '' })} renderInput={p => <TextField {...p} size="small" label="API key *" error={!!errors.keyid} helperText={errors.keyid} />} />
      <Autocomplete freeSolo options={models} value={value.model || ''} inputValue={value.model || ''} filterOptions={(o, s) => (o.includes(s.inputValue) ? o : o.filter(m => m.includes(s.inputValue)))} onInputChange={(_, model) => { if (model !== value.model) set({ model }); }} renderInput={p => <TextField {...p} size="small" label="Model *" error={!!errors.model} helperText={errors.model || 'Choose or type the model'} />} />
    </Box>
    <Stack direction="row" gap={1} flexWrap="wrap"><Button size="small" startIcon={<Add />} onClick={() => setAdding(true)}>Add {value.provider} key</Button><Button size="small" disabled={!chosen || !!asking} startIcon={asking === 'models' ? <CircularProgress size={14} /> : null} onClick={() => ask('models', '/keys/models')}>Load models for this key</Button><Tooltip title="Sends one short question to the provider"><span><Button size="small" disabled={!chosen || !value.model || !!asking} startIcon={asking === 'test' ? <CircularProgress size={14} /> : <BoltOutlined />} onClick={() => ask('test', '/keys/test')}>Test</Button></span></Tooltip></Stack>
    {result && <Alert severity={result.ok ? 'success' : 'error'}>{result.text}</Alert>}</>}
    {adding && <KeyEditor record={{ provider: value.provider }} keys={options.keys} onClose={() => setAdding(false)} onSaved={(r, k) => { setAdding(false); onReload(); set({ provider: k.provider, keyid: r._id, model: k.provider === value.provider ? value.model : options.models[k.provider]?.[0] || '' }); }} />}
  </Stack></Box>;
}
export const aiErrors = v => ({ provider: v.provider ? '' : 'Choose Claude, OpenAI or Gemini', keyid: v.provider && !v.keyid ? 'Choose the API key' : '', model: v.provider && !String(v.model || '').trim() ? 'Choose the model' : '' });
export const Section = ({ title, note, children }) => <Box><Heading size={15}>{title}</Heading>{note && <Typography variant="caption" color="text.secondary">{note}</Typography>}<Stack spacing={1.75} sx={{ mt: 1.25 }}>{children}</Stack></Box>;
