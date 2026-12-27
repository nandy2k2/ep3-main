// Validation criteria tab of the form builder: which AI checks the applications of this form. Uses the API keys of CRM 2 AI agents.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Box, Button, ButtonBase, CircularProgress, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { AutoAwesome, CheckCircle, SettingsSuggestOutlined } from '@mui/icons-material';
import ep1 from '../api/ep1';
import { Heading, auth, msg } from './Crm2CampusVisitScreens';
import { AiChoice, aiErrors, root, when } from './Crm2AiKit';

const COLOR = '#7c3aed';
// null: the institution's default AI configuration. Otherwise { provider, keyid, model }.
export const aiProblem = v => (v && Object.values(aiErrors(v)).some(Boolean) ? 'Choose the AI provider, key and model in Validation criteria' : '');
export const aiToSave = v => (v ? { provider: v.provider, keyid: v.keyid, model: String(v.model || '').trim() } : null);

const Option = ({ on, icon: Icon, title, note, onClick }) => <ButtonBase role="radio" aria-checked={on} aria-label={title} onClick={onClick} sx={{ p: 1.75, borderRadius: '16px', border: '2px solid', borderColor: on ? COLOR : '#e6eaf2', bgcolor: on ? alpha(COLOR, 0.06) : '#fff', justifyContent: 'flex-start', textAlign: 'left', gap: 1.5, transition: 'border-color .15s, background-color .15s', '&:hover': { borderColor: on ? COLOR : alpha(COLOR, 0.4) } }}>
  <Box sx={{ width: 42, height: 42, borderRadius: '12px', display: 'grid', placeItems: 'center', flexShrink: 0, bgcolor: alpha(COLOR, on ? 0.16 : 0.08), color: COLOR }}><Icon /></Box>
  <Box sx={{ flex: 1, minWidth: 0 }}><Typography component="div" sx={{ fontWeight: 800 }}>{title}</Typography><Typography variant="body2" color="text.secondary">{note}</Typography></Box>{on && <CheckCircle sx={{ color: COLOR }} />}</ButtonBase>;

export function FormAiChoice({ value, onChange, hasRules }) {
  const [options, setOptions] = useState(null), [error, setError] = useState(''), last = useRef(value), chosen = !!value;
  const load = useCallback(() => { setError(''); return ep1.get(`${root}/options`, auth()).then(r => setOptions(r.data)).catch(e => setError(msg(e))); }, []);
  useEffect(() => { if (chosen && !options) load(); }, [chosen, options, load]);
  const pick = on => { if (on === chosen) return; if (!on) last.current = value; onChange(on ? last.current || { provider: '', keyid: '', model: '' } : null); };
  return <Box component="section" aria-label="AI that checks this form" sx={{ mb: 2.5, p: { xs: 2, md: 2.5 }, borderRadius: '20px', bgcolor: '#fff', border: '1px solid', borderColor: alpha(COLOR, 0.18), boxShadow: `0 12px 32px ${alpha(COLOR, 0.07)}` }}><Stack spacing={2}>
    <Box><Heading size={17}>AI that checks this form</Heading><Typography variant="body2" color="text.secondary">Answers, and uploaded documents when a rule needs them, are sent to this AI.</Typography></Box>
    <Box role="radiogroup" aria-label="AI for validation" sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 1.5 }}>
      <Option on={!chosen} icon={SettingsSuggestOutlined} title="Default AI" note="Gemini key from AI configuration" onClick={() => pick(false)} />
      <Option on={chosen} icon={AutoAwesome} title="Choose the AI for this form" note="Claude, OpenAI or Gemini, with your model" onClick={() => pick(true)} />
    </Box>
    {chosen && value.lasterror && <Alert severity="error"><b>The last check failed{value.lasterrorat ? ` on ${when(value.lasterrorat)}` : ''}.</b> {value.lasterror}. Applicants can continue the Smart admission form without the check until this is fixed.</Alert>}
    {chosen && (error ? <Alert severity="error" action={<Button color="inherit" size="small" onClick={load}>Try again</Button>}>{error}</Alert> : !options ? <Stack direction="row" gap={1} alignItems="center"><CircularProgress size={18} /><Typography variant="body2">Loading your API keys…</Typography></Stack> : <AiChoice options={options} value={value} errors={value.touched ? aiErrors(value) : {}} onReload={load} note="Only this provider is used. Your account with the provider is charged for each check." onChange={p => onChange({ ...value, ...p, touched: true, lasterror: '', lasterrorat: undefined })} />)}
    {chosen && !hasRules && <Alert severity="info">Add at least one rule below. Without rules, the AI has nothing to check.</Alert>}
  </Stack></Box>;
}
