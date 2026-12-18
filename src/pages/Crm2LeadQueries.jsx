/* localized enum labels */
/* localized dynamic presentation */
/* localized report labels */
/* localized dynamic props */
import Localized, {UiText} from '../localization/Localized';
import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Box, Button, Chip, Dialog, DialogContent, DialogTitle, Divider, LinearProgress, List, ListItemButton, MenuItem, Paper, Snackbar, Stack, Tab, Tabs, TextField, Typography } from '@mui/material';
import { Add, AttachFile, Close, Refresh, Send } from '@mui/icons-material';
import ep1 from '../api/ep1';
import global1 from './global1';
import MenuPageShell from './MenuPageShell';
const date = value => value ? new Date(value).toLocaleString('en-IN') : '';
const id = () => Array.from(window.crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2, '0')).join('');
const staffApi = {
  get: (url, config) => ep1.get(url, { ...config, headers: { Authorization: `Bearer ${global1.token}` } }),
  post: (url, data, config) => ep1.post(url, data, { ...config, headers: { Authorization: `Bearer ${global1.token}` } })
};
const Inbox = memo(function Inbox({ rows, selected, portal, onSelect }) {
  return <List disablePadding>{rows.map(row => <React.Fragment key={row._id}><ListItemButton selected={selected === row._id} onClick={() => onSelect(row._id)} sx={{ alignItems: 'flex-start', py: 1.5 }}><Box sx={{ width: '100%', minWidth: 0 }}><Typography fontWeight={row[portal ? 'unreadLead' : 'unreadStaff'] ? 800 : 400} sx={{ overflowWrap: 'anywhere' }}>{row.subject}</Typography><Typography variant="body2" color="text.secondary"><UiText text={portal ? row.counsellorname || row.counselloremail : row.leadname}/></Typography><Typography variant="caption" color="text.secondary">{date(row.updatedAt)}</Typography></Box></ListItemButton><Divider/></React.Fragment>)}{!rows.length && <Typography color="text.secondary" sx={{ p: 2 }}><UiText text="No messages."/></Typography>}</List>;
});
function MessageEditor({ api, uploadUrl, onSend, subject = false }) {
  const [title, setTitle] = useState(''), [body, setBody] = useState(''), [attachments, setAttachments] = useState([]), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const requestid = useRef(id());
  const upload = async event => {
    const files = Array.from(event.target.files || []); event.target.value = '';
    if (attachments.length + files.length > 10) { setError('Maximum 10 attachments'); return; }
    setBusy(true); setError('');
    try {
      for (const file of files) {
        if (file.size > 25 * 1024 * 1024) throw Error('Maximum file size is 25 MB');
        const data = new FormData(); data.append('file', file); data.append('kind', 'document');
        const result = await api.post(uploadUrl, data);
        setAttachments(prev => [...prev, { name: file.name, url: result.data.url }]);
      }
    } catch (err) { setError(err.response?.data?.message || err.message); }
    finally { setBusy(false); }
  };
  const send = async () => {
    setBusy(true); setError('');
    try { await onSend({ subject: title, body, attachments, requestid: requestid.current }); setTitle(''); setBody(''); setAttachments([]); requestid.current = id(); }
    catch (err) { setError(err.response?.data?.message || err.message); }
    finally { setBusy(false); }
  };
  return <Stack spacing={1.5}>
    {subject && <TextField label={<UiText text="Subject"/>}  value={title} disabled={busy} onChange={e => setTitle(e.target.value)} inputProps={{ maxLength: 200 }}/>}
    <Localized  fields={["label"]} element={<TextField label={subject ? 'Your query' : 'Reply'} multiline minRows={4} value={body} disabled={busy} onChange={e => setBody(e.target.value)} inputProps={{ maxLength: 20000 }}/>}/>
    <Stack direction="row" gap={1} flexWrap="wrap">{attachments.map((file, index) => <Localized key={`${file.url}-${index}`} fields={["label"]} element={<Chip key={`${file.url}-${index}`} label={file.name} disabled={busy} onDelete={() => setAttachments(prev => prev.filter((_, i) => i !== index))}/>}/>)}</Stack>
    <Stack direction="row" spacing={1}><Button component="label" startIcon={<AttachFile/>} disabled={busy || attachments.length >= 10}><UiText text="Attach documents"/><input aria-label="Attach documents" type="file" multiple hidden onChange={upload}/></Button><Button variant="contained" startIcon={<Send/>} disabled={busy || (!body.trim() && !attachments.length) || (subject && !title.trim())} onClick={send}><UiText text={subject ? 'Raise query' : 'Send reply'}/></Button></Stack>
    {busy && <LinearProgress/>}
    <Snackbar open={!!error} autoHideDuration={8000} onClose={() => setError('')} anchorOrigin={{ vertical: 'top', horizontal: 'center' }}><Alert variant="filled" severity="error" onClose={() => setError('')}><UiText text={error}/></Alert></Snackbar>
  </Stack>;
}
export default function LeadQueryInbox({ api = staffApi, portal = false, onRead, initialQueryId }) {
  const root = portal ? '/api/v2/lead-portal/queries' : '/api/v2/crm2-lead-queries';
  const [rows, setRows] = useState([]), [thread, setThread] = useState(null), [creating, setCreating] = useState(false), [busy, setBusy] = useState(false), [notice, setNotice] = useState('');
  const [status, setStatus] = useState('Open');
  const request = useRef(null);
  const refresh = useCallback(async signal => {
    const result = await api.get(root, { signal }); if (!signal?.aborted) setRows(result.data.data);
  }, [api, root]);
  useEffect(() => {
    const controller = new AbortController(); setBusy(true);
    refresh(controller.signal).catch(err => { if (!controller.signal.aborted) setNotice(err.response?.data?.message || err.message); }).finally(() => { if (!controller.signal.aborted) setBusy(false); });
    return () => { controller.abort(); request.current?.abort(); };
  }, [refresh]);
  const open = useCallback(async key => {
    request.current?.abort(); const controller = new AbortController(); request.current = controller;
    setBusy(true); setThread(null);
    try { const result = await api.get(`${root}/${key}`, { signal: controller.signal }); if (!controller.signal.aborted) { setThread(result.data.data); setStatus(result.data.data.status || 'Open'); await refresh(controller.signal); onRead?.(); } }
    catch (err) { if (!controller.signal.aborted) setNotice(err.response?.data?.message || err.message); }
    finally { if (!controller.signal.aborted) setBusy(false); }
  }, [api, root, refresh, onRead]);
  useEffect(() => {
    const key = initialQueryId || new URLSearchParams(window.location.search).get('query');
    if (!portal && key) open(key);
  }, [open, portal, initialQueryId]);
  const changeStatus = async value => {
    setBusy(true);
    try { const result = await api.post(`${root}/${thread._id}/status`, { status: value }); setThread(result.data.data); setStatus(value); await refresh(); }
    catch (err) { setNotice(err.response?.data?.message || err.message); }
    finally { setBusy(false); }
  };
  const send = useCallback(async data => {
    const result = await api.post(creating ? root : `${root}/${thread._id}/replies`, data);
    const key = creating ? result.data.data._id : thread._id;
    setCreating(false); await open(key);
  }, [api, creating, root, thread, open]);
  return <Stack spacing={2}>
    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} justifyContent="space-between"><Typography variant="h6"><UiText text={portal ? 'My queries' : 'Lead messages'}/></Typography><Stack direction="row" sx={{ '& .MuiButton-root': { whiteSpace: 'nowrap' } }}>{portal && <Button startIcon={<Add/>} onClick={() => setCreating(true)}><UiText text="New query"/></Button>}<Button startIcon={<Refresh/>} disabled={busy} onClick={() => refresh().catch(err => setNotice(err.message))}><UiText text="Refresh"/></Button></Stack></Stack>
    {busy && <LinearProgress/>}
    <Tabs value={status} onChange={(_, value) => { setStatus(value); setThread(null); request.current?.abort(); }} variant="scrollable" scrollButtons="auto" aria-label="Query status">{['Open', 'Pending', 'Closed'].map(value => <Tab key={value} disabled={busy} value={value} label={<UiText text={`${value} (${rows.filter(row => (row.status || 'Open') === value).length})`}/>}/>)}</Tabs>
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '320px minmax(0, 1fr)' }, border: '1px solid', borderColor: 'divider', minHeight: 520 }}>
      <Box sx={{ borderRight: { md: '1px solid' }, borderColor: 'divider', maxHeight: 650, overflowY: 'auto' }}><Inbox rows={rows.filter(row => (row.status || 'Open') === status)} selected={thread?._id} portal={portal} onSelect={open}/></Box>
      <Stack spacing={2} sx={{ p: 2, minWidth: 0 }}>{!thread ? <Typography color="text.secondary"><UiText text="Select a subject to view the conversation."/></Typography> : <>
        <Box><Typography variant="h6" sx={{ overflowWrap: 'anywhere' }}>{thread.subject}</Typography><Typography variant="body2" color="text.secondary">{thread.leadname}<UiText text="· Assigned to "/>{thread.counsellorname || thread.counselloremail}</Typography></Box>
        {portal ? <Localized  fields={["label"]} element={<Chip label={thread.status || 'Open'} sx={{ alignSelf: 'flex-start' }}/>}/> : <TextField select size="small" label={<UiText text="Query status"/>}  value={thread.status || 'Open'} disabled={busy} onChange={event => changeStatus(event.target.value)} sx={{ width: 180 }}>{['Open', 'Pending', 'Closed'].map(value => <MenuItem key={value} value={value}><UiText text={value}/></MenuItem>)}</TextField>}
        <Stack spacing={2} sx={{ maxHeight: 450, overflowY: 'auto' }}>{thread.messages.map(message => <Paper variant="outlined" key={message._id} sx={{ p: 1.5, borderRadius: 1, bgcolor: message.sender === 'Lead' ? '#f1f7fc' : '#f1faf5' }}><Typography fontWeight={700}>{message.name} · {message.sender}</Typography><Typography variant="caption" color="text.secondary">{date(message.sentat)}</Typography><Typography sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', my: 1 }}>{message.body}</Typography>{message.attachments?.map((file, i) => <Button key={i} component="a" href={file.url} target="_blank" rel="noopener noreferrer" startIcon={<AttachFile/>} sx={{ overflowWrap: 'anywhere', maxWidth: '100%' }}>{file.name}</Button>)}</Paper>)}</Stack>
        <Divider/><MessageEditor key={thread._id} api={api} uploadUrl={portal ? '/api/v2/lead-portal/upload' : `${root}/upload`} onSend={send}/>
      </>}</Stack>
    </Box>
    <Dialog open={creating} onClose={() => setCreating(false)} fullWidth maxWidth="md"><DialogTitle><UiText text="New query"/><Localized  fields={["title"]} element={<Button title="Close" sx={{ float: 'right', minWidth: 36 }} onClick={() => setCreating(false)}><Close/></Button>}/></DialogTitle><DialogContent sx={{ pt: '12px !important' }}>{creating && <MessageEditor subject api={api} uploadUrl="/api/v2/lead-portal/upload" onSend={send}/>}</DialogContent></Dialog>
    <Snackbar open={!!notice} autoHideDuration={8000} onClose={() => setNotice('')} anchorOrigin={{ vertical: 'top', horizontal: 'center' }}><Alert variant="filled" severity="error" onClose={() => setNotice('')}><UiText text={notice}/></Alert></Snackbar>
  </Stack>;
}
export function Crm2LeadMessagesPage() {
  return <MenuPageShell title="Lead messages"><Box sx={{ p: { xs: 1, md: 2 } }}><LeadQueryInbox/></Box></MenuPageShell>;
}
