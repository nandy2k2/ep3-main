// AI agents section of CRM 2 Admin Dashboard 2: ?view=agents, then &section=voice | followups | keys.
import React, { memo, useCallback, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Alert, Avatar, Box, Breadcrumbs, Button, Card, CardActionArea, IconButton, Link, Skeleton, Stack, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { Add, AutoAwesome, DeleteOutline, EditOutlined, GraphicEq, KeyOutlined, SmartToyOutlined, WarningAmberRounded } from '@mui/icons-material';
import { Empty, Failed, Figure, Heading, Loading, Pill, Toast, plural, primary, surface, useLoad } from './Crm2CampusVisitScreens';
import { HomeCard } from './Crm2LeadFormCenter';
import { ConfirmDelete } from './OnboardingKit';
import { AI, FOLLOW, KEY, KeyEditor, OK, PROVIDER, VOICE, WARN, post, root, when } from './Crm2AiKit';
import { VoiceAgents } from './Crm2AiVoice';
import { FollowupAgents } from './Crm2AiFollowups';

export const AiAgentsCard = memo(function AiAgentsCard({ onOpen, revision = 0 }) {
  const { data, error, loading } = useLoad(`${root}/summary`, {}, revision), d = data?.voices && data.agents ? data : null, on = d ? d.voices.filter(v => v.active).length + d.agents.filter(a => a.enabled).length : 0, bad = d?.agents.filter(a => a.enabled && a.lasterror).length;
  return <Card elevation={0} sx={{ borderRadius: '20px', border: '1px solid', borderColor: alpha(AI, 0.25), background: `linear-gradient(110deg, ${alpha(AI, 0.08)}, #fff 55%)`, boxShadow: `0 12px 32px ${alpha(AI, 0.1)}`, transition: 'transform .15s', '&:hover': { transform: 'translateY(-2px)' } }}><CardActionArea onClick={onOpen} aria-label="AI agents" sx={{ p: 2.5 }}><Stack direction={{ xs: 'column', lg: 'row' }} gap={2} alignItems={{ lg: 'center' }}>
    <Box sx={{ width: 52, height: 52, flexShrink: 0, borderRadius: '16px', display: 'grid', placeItems: 'center', background: 'linear-gradient(135deg, #2563eb, #7c3aed)', color: '#fff' }}><AutoAwesome /></Box>
    <Box sx={{ flex: 1, minWidth: 0 }}><Heading>AI agents</Heading><Typography variant="body2" color="text.secondary">A chatbot visitors can type or talk to, and agents that follow up on profiles, applications, documents and payments.</Typography>{error && <Typography variant="body2" color="error">{error}</Typography>}{d && <Stack direction="row" gap={0.75} flexWrap="wrap" sx={{ mt: 1 }}>{bad > 0 ? <Pill color={WARN} icon={<WarningAmberRounded />} label={`${plural(bad, 'agent')} with a problem`} /> : on > 0 && <Pill color={OK} label={`${plural(on, 'agent')} on`} />}{!d.keys && <Pill color={WARN} icon={<WarningAmberRounded />} label="Add an AI key to begin" />}</Stack>}</Box>
    {loading && !d ? <Skeleton variant="rounded" width={400} height={62} /> : d && <Stack direction="row" gap={1.25} flexWrap="wrap"><Figure value={d.voices.length} label="voice agents" color={VOICE} /><Figure value={d.agents.length} label="follow-up agents" color={FOLLOW} /><Figure value={d.chats} label="questions, 30 days" color={VOICE} /><Figure value={d.sent} label="emails, 30 days" color={OK} /></Stack>}
  </Stack></CardActionArea></Card>;
});
function Keys({ options, error, loading, reload, notify }) {
  const [popup, setPopup] = useState(null), keys = options?.keys || [], close = () => setPopup(null), add = <Button variant="contained" startIcon={<Add />} disabled={!options} onClick={() => setPopup({ kind: 'edit', row: {} })} sx={primary(KEY)}>Add an API key</Button>;
  return <Stack spacing={2.5}><Failed error={error} retry={reload} />{loading && !options && <Loading />}{options && !keys.length && <Empty icon={KeyOutlined} color={KEY} title="No API key yet" text="Add a key from Claude, OpenAI or Gemini. Agents then use it with the model you choose." action={add} />}
    {keys.length > 0 && <><Stack direction="row" alignItems="center" gap={1} flexWrap="wrap"><Alert severity="info" sx={{ flex: 1, borderRadius: '14px' }}>Keys are stored encrypted and are never shown again. Only the last 4 characters are visible.</Alert>{add}</Stack><Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', xl: 'repeat(3, 1fr)' }, gap: 2 }}>{keys.map(k => { const [color, note] = PROVIDER[k.provider]; return <Box key={k._id} sx={{ ...surface, p: 2.25, borderTop: `4px solid ${color}` }}><Stack direction="row" gap={1.5} alignItems="center"><Avatar variant="rounded" sx={{ borderRadius: '14px', bgcolor: alpha(color, 0.12), color }}><KeyOutlined /></Avatar><Box sx={{ flex: 1, minWidth: 0 }}><Heading>{k.name}</Heading><Typography variant="body2" color="text.secondary">{k.provider} · {note} · ends in {k.last4}</Typography><Typography variant="caption" color="text.secondary">Updated {when(k.updatedAt)}</Typography></Box><Tooltip title="Edit"><IconButton aria-label={`Edit ${k.name}`} onClick={() => setPopup({ kind: 'edit', row: k })}><EditOutlined /></IconButton></Tooltip><Tooltip title="Delete"><IconButton color="error" aria-label={`Delete ${k.name}`} onClick={() => setPopup({ kind: 'delete', row: k })}><DeleteOutline /></IconButton></Tooltip></Stack></Box>; })}</Box></>}
    {popup?.kind === 'edit' && <KeyEditor record={popup.row} keys={keys} onClose={close} onSaved={r => { close(); notify(r.message); reload(); }} />}{popup?.kind === 'delete' && <ConfirmDelete title="Delete API key" text={`${popup.row.name} will be removed. A key that an agent uses cannot be deleted.`} onClose={close} action={() => post('/keys/delete', { id: popup.row._id })} onDone={m => { close(); notify(m); reload(); }} />}
  </Stack>;
}
const TITLES = { voice: 'Voice AI agents', followups: 'Follow-up agents', keys: 'AI keys' };
function Home({ open }) {
  const state = useLoad(`${root}/summary`, {}, 0), d = state.data?.voices ? state.data : { voices: [], agents: [], keys: 0 }, on = d.agents.filter(a => a.enabled), bad = on.filter(a => a.lasterror).length;
  return <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'repeat(3, 1fr)' }, gap: 2.5 }}>
    <HomeCard icon={GraphicEq} color={VOICE} title="Voice AI agents" note="A chatbot that answers from your documents. Share a link or QR code, and visitors type or talk." state={state} figures={[[d.voices.length, 'agents'], [d.voices.filter(v => v.active).length, 'on'], [d.chats, 'questions, 30 days']]} names={d.voices.map(v => v.name)} action="Open voice agents" onOpen={() => open('voice')} />
    <HomeCard icon={SmartToyOutlined} color={FOLLOW} title="Follow-up agents" note="Email people about incomplete profiles, unfinished applications, missing documents, application fees and fee payments." state={state} figures={[[d.agents.length, 'agents'], [on.length, 'on'], [d.sent, 'emails, 30 days']]} names={d.agents.map(a => a.name)} warn={bad > 0 && `${plural(bad, 'agent')} with a problem`} action="Open follow-up agents" onOpen={() => open('followups')} />
    <HomeCard icon={KeyOutlined} color={KEY} title="AI keys" note="Your Claude, OpenAI and Gemini keys. Each agent uses the key and model you choose for it." state={state} figures={[[d.keys, 'keys']]} names={[]} warn={!!state.data && !d.keys && 'Add a key before creating an agent'} action="Open AI keys" onOpen={() => open('keys')} />
  </Box>;
}
export function AiAgentsFlow({ rootCrumb }) {
  const [params, setParams] = useSearchParams(), section = TITLES[params.get('section')] ? params.get('section') : '', [toast, setToast] = useState(''), [revision, setRevision] = useState(0), { data: options, error, loading } = useLoad(`${root}/options`, {}, revision), reload = useCallback(() => setRevision(v => v + 1), []);
  const open = next => { const p = new URLSearchParams(params); if (next) p.set('section', next); else p.delete('section'); setParams(p); }, crumbs = [rootCrumb, ['AI agents', () => open('')], ...(section ? [[TITLES[section]]] : [])];
  return <Stack spacing={2.5}><Breadcrumbs>{crumbs.map(([label, go], i) => (i < crumbs.length - 1 ? <Link key={label} component="button" underline="hover" onClick={go} sx={{ fontWeight: 600 }}>{label}</Link> : <Typography key={label} fontWeight={700} color="text.primary">{label}</Typography>))}</Breadcrumbs>
    {!section && <Home open={open} />}{section && section !== 'keys' && <Failed error={error} retry={reload} />}
    {section === 'voice' && <VoiceAgents options={options} reloadOptions={reload} notify={setToast} />}{section === 'followups' && <FollowupAgents options={options} optionsLoading={loading} reloadOptions={reload} notify={setToast} />}{section === 'keys' && <Keys options={options} error={error} loading={loading} reload={reload} notify={setToast} />}
    <Toast text={toast} clear={() => setToast('')} /></Stack>;
}
