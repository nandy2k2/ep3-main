import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Alert, Autocomplete, Avatar, Box, Button, CircularProgress, IconButton, LinearProgress, Skeleton, Stack, TextField, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { AutoAwesomeOutlined, BadgeOutlined, CheckCircle, ContentCopyOutlined, DeleteOutline, ErrorOutline, GroupsOutlined, HourglassEmpty, LibraryBooksOutlined, LoginOutlined, OpenInNew, PlayArrowRounded, SchoolOutlined, StorageOutlined, WorkspacePremiumOutlined } from '@mui/icons-material';
import ep1 from '../api/ep1';
import global1 from './global1';
import MenuPageShell from './MenuPageShell';
import { Cancel, card, colors, errorText, ghostSx, Hero, heroButtonSx, inputSx, Modal, Pill, solidSx, theme, Tiles } from './AyurvedaExamUi';

// Settings > Ayurveda exam dummy data generator (/settings-ayurveda-exam-dummy-data). colid comes from the login token on the server.
const api = async (path, data) => (await ep1({ url: `/api/v2/ayurveda-exam-dummy-data${path}`, method: data === undefined ? 'get' : 'post', data, headers: { Authorization: 'Bearer ' + global1.token } })).data;
export const examinerErrors = list => list.map((e, i) => (!e ? `Choose examiner ${i + 1}` : list.some((x, j) => j < i && x && x.email.toLowerCase() === e.email.toLowerCase()) ? 'Already chosen above' : ''));
const box = { ...card(theme.main, false), p: { xs: 2, md: 3 }, mb: 3 }, title = { fontSize: 18, fontWeight: 800 };
const Heading = ({ icon: Icon, children, note, action }) => <Stack direction="row" alignItems="center" gap={1.5} sx={{ mb: 2 }}><Avatar variant="rounded" sx={{ borderRadius: '12px', bgcolor: theme.soft, color: theme.main }}><Icon /></Avatar><Box sx={{ flex: 1, minWidth: 0 }}><Typography component="div" role="heading" aria-level={2} sx={title}>{children}</Typography>{note && <Typography variant="body2" color="text.secondary">{note}</Typography>}</Box>{action}</Stack>;
const statusColor = s => (s === 'Released' ? colors.green : /hold/i.test(s) ? colors.amber : colors.slate);

function Setup({ info, chosen, setChosen, touched }) {
  const errors = examinerErrors(chosen);
  return <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' }, gap: { lg: 3 } }}>
    <Box sx={box}><Heading icon={BadgeOutlined} note="They will be able to log in and enter marks">Examiners from your staff users</Heading>
      <Stack gap={2}>{[0, 1, 2].map(i => <Autocomplete key={i} options={info.staff} value={chosen[i]} onChange={(_, v) => setChosen(chosen.map((c, j) => (j === i ? v : c)))} getOptionLabel={o => `${o.name} (${o.email})`} isOptionEqualToValue={(a, b) => a.email === b.email} getOptionDisabled={o => chosen.some((c, j) => j !== i && c?.email === o.email)}
        renderInput={p => <TextField {...p} size="small" label={`Examiner ${i + 1} *`} error={touched && !!errors[i]} helperText={(touched && errors[i]) || (i === 2 ? 'Also does the rechecking' : ' ')} sx={inputSx} />} />)}</Stack>
      <Alert severity="info" sx={{ borderRadius: '12px' }}>Choose people whose logins you can use. You are filled in as examiner 1.</Alert>
    </Box>
    <Box sx={box}><Heading icon={GroupsOutlined} note="Their own records are not changed">Students from your student users</Heading>
      {info.students.length < 5 && <Alert severity="error" sx={{ mb: 2, borderRadius: '12px' }}>Five active users with role Student and a registration number are needed. Found {info.students.length}.</Alert>}
      <Stack gap={1}>{info.students.map((s, i) => <Stack key={s.regno} direction="row" gap={1.5} alignItems="center" sx={{ p: 1.25, borderRadius: '12px', bgcolor: alpha(theme.main, 0.04) }}><Avatar sx={{ width: 32, height: 32, fontSize: 13, fontWeight: 800, bgcolor: theme.main }}>{i + 1}</Avatar><Box sx={{ minWidth: 0 }}><Typography sx={{ fontWeight: 700, fontSize: 14 }}>{s.name}</Typography><Typography variant="caption" color="text.secondary">{[s.regno, s.program].filter(Boolean).join(' · ')}</Typography></Box></Stack>)}</Stack>
    </Box>
  </Box>;
}

function Progress({ steps, run, working }) {
  const n = run?.done.length || 0, failed = run?.status === 'Failed', percent = Math.round((n / steps.length) * 100);
  return <Box sx={box} aria-live="polite">
    <Heading icon={HourglassEmpty} note={failed ? 'Stopped. Delete the dummy data and generate it again.' : n === steps.length ? 'Every step is finished' : working ? steps[n]?.title : 'Paused. Click Continue to go on.'} action={<Typography sx={{ fontSize: 26, fontWeight: 800, color: failed ? colors.red : theme.main }}>{percent}%</Typography>}>Progress</Heading>
    <LinearProgress variant="determinate" value={percent} aria-label="Progress" sx={{ height: 10, borderRadius: 5, mb: 2.5, bgcolor: alpha(theme.main, 0.1), '& .MuiLinearProgress-bar': { borderRadius: 5, background: failed ? colors.red : theme.hero } }} />
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, columnGap: 3, rowGap: 0.5 }}>{steps.map((s, i) => { const done = run?.done[i], now = i === n && working, bad = i === n && failed; return <Stack key={s.title} direction="row" gap={1.25} sx={{ py: 1, opacity: done || now || bad ? 1 : 0.5 }}>
      <Box sx={{ width: 24, pt: '2px' }}>{done ? <CheckCircle sx={{ color: colors.green, fontSize: 21 }} /> : bad ? <ErrorOutline sx={{ color: colors.red, fontSize: 21 }} /> : now ? <CircularProgress size={18} thickness={5} /> : <Box sx={{ width: 17, height: 17, ml: '2px', borderRadius: '50%', border: '2px solid', borderColor: 'divider' }} />}</Box>
      <Box sx={{ minWidth: 0 }}><Typography sx={{ fontWeight: 700, fontSize: 14 }}>{s.title}</Typography><Typography variant="caption" color="text.secondary" component="div">{done?.message || s.pages}</Typography></Box>
    </Stack>; })}</Box>
    {failed && <Alert severity="error" sx={{ mt: 2, borderRadius: '12px' }}>{run.error}</Alert>}
  </Box>;
}

function Result({ run }) {
  const total = run.result.counts.reduce((t, c) => t + c.count, 0), sheets = run.result.marksheets;
  return <>
    <Tiles tiles={[{ label: 'Subjects', value: 5, color: colors.blue, icon: LibraryBooksOutlined }, { label: 'Students', value: sheets.length, color: colors.violet, icon: SchoolOutlined }, { label: 'Marksheets released', value: sheets.filter(s => s.status === 'Released').length, color: colors.green, icon: WorkspacePremiumOutlined }, { label: 'Records created', value: total.toLocaleString('en-IN'), color: colors.amber, icon: StorageOutlined }]} />
    <Box sx={box}><Heading icon={WorkspacePremiumOutlined} note={`${run.tag} Completed exam, on Ayurveda Marks > Marksheet`} action={<Button component={RouterLink} to="/ayurveda-marks/marksheet" sx={ghostSx} endIcon={<OpenInNew />}>Open marksheets</Button>}>Final result</Heading>
      <Box sx={{ overflowX: 'auto' }}><Box component="table" sx={{ width: '100%', minWidth: 720, borderCollapse: 'collapse', '& th, & td': { textAlign: 'left !important', border: '0 !important', borderBottom: '1px solid #e8ecf2 !important', p: 1.25, fontVariantNumeric: 'tabular-nums' }, '& th': { fontSize: 12, color: '#64748b !important', fontWeight: '700 !important' }, '& td': { fontSize: '14px !important', color: '#1e293b !important', fontWeight: '400 !important' } }}>
        <thead><tr>{['Seat no', 'Student', 'Marks', 'Percentage', 'Grace', 'Result', 'Marksheet'].map(h => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>{sheets.map(s => <tr key={s.regno}><td>{s.seatno}</td><td><b>{s.name}</b><Typography variant="caption" color="text.secondary" component="div">{s.regno}</Typography></td><td>{s.total} / {s.max}</td><td>{s.percentage}%</td><td>{s.grace || '—'}</td><td><Pill label={s.result} color={s.result === 'Pass' ? colors.green : colors.red} /></td><td><Pill label={s.status} color={statusColor(s.status)} /></td></tr>)}</tbody>
      </Box></Box>
    </Box>
  </>;
}

function Logins({ run }) {
  const [copied, setCopied] = useState('');
  const copy = async email => { try { await navigator.clipboard.writeText(email); setCopied(email); } catch { setCopied(''); } };
  const missing = [...new Set(run.logins.flatMap(l => l.tasks.filter(t => !t.access).map(t => `${t.group} > ${t.page} (${l.role})`)))];
  return <Box sx={box}><Heading icon={LoginOutlined} note="Log in with each person's own password. Passwords are never shown or changed.">Logins to try next</Heading>
    {missing.length > 0 && <Alert severity="warning" sx={{ mb: 2, borderRadius: '12px' }}>Some people cannot open a page yet. Grant it in Menu access: {missing.join(', ')}.</Alert>}
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr', lg: 'repeat(3, 1fr)' }, gap: 2 }}>{run.logins.map((l, i) => { const color = [colors.blue, colors.violet, colors.cyan, colors.green][i % 4]; return <Box key={l.who} sx={{ ...card(color, false), p: 2.25, gridColumn: l.tasks.length > 8 ? { md: '1 / -1' } : undefined }}>
      <Stack direction="row" alignItems="center" gap={1.5} sx={{ mb: 1.5 }}><Avatar sx={{ bgcolor: alpha(color, 0.14), color, fontWeight: 800 }}>{String(l.name || l.email).replace(/^(Dr|Mr|Mrs|Ms)\.?\s+/i, '').charAt(0).toUpperCase()}</Avatar>
        <Box sx={{ flex: 1, minWidth: 0 }}><Typography sx={{ fontWeight: 800 }}>{l.name}</Typography><Stack direction="row" alignItems="center" gap={0.5} sx={{ minWidth: 0 }}><Typography title={l.email} variant="body2" color="text.secondary" noWrap sx={{ fontSize: '13px !important', letterSpacing: 'normal !important' }}>{l.email}</Typography><Tooltip title={copied === l.email ? 'Copied' : 'Copy login email'}><IconButton size="small" aria-label={`Copy ${l.email}`} onClick={() => copy(l.email)}><ContentCopyOutlined sx={{ fontSize: 15 }} /></IconButton></Tooltip></Stack></Box>
        <Stack alignItems="flex-end" gap={0.5}><Pill label={l.who} color={color} />{!l.active && <Pill label="Login inactive" color={colors.red} />}</Stack></Stack>
      <Box sx={{ display: 'grid', gridTemplateColumns: l.tasks.length > 8 ? { xs: '1fr', md: '1fr 1fr 1fr' } : '1fr', gap: 1 }}>{l.tasks.map(t => <Stack key={t.path} direction="row" alignItems="center" gap={1} sx={{ p: 1.25, borderRadius: '12px', bgcolor: alpha(color, 0.05) }}>
        <Box sx={{ flex: 1, minWidth: 0 }}><Typography sx={{ fontWeight: 700, fontSize: 13.5 }}>{t.group} &gt; {t.page}</Typography>{t.what && <Typography variant="caption" color="text.secondary" component="div">{t.what}</Typography>}</Box>
        {t.access ? <Tooltip title="Opens with your login"><IconButton size="small" component={RouterLink} to={t.path} aria-label={`Open ${t.page}`}><OpenInNew sx={{ fontSize: 17, color }} /></IconButton></Tooltip> : <Pill label="No access" color={colors.amber} />}
      </Stack>)}</Box>
    </Box>; })}</Box>
  </Box>;
}

function DeleteDialog({ run, onClose, onDone }) {
  const [typed, setTyped] = useState(''), [touched, setTouched] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState(''), bad = typed.trim() !== run.tag;
  const go = async () => { setTouched(true); if (bad) return; setBusy(true); setError(''); try { onDone((await api(`/${run._id}/delete`, { confirm: run.tag })).deleted); } catch (err) { setError(errorText(err)); setBusy(false); } };
  return <Modal title="Delete dummy data" subtitle={run.tag} onClose={busy ? undefined : onClose} actions={<><Cancel onClick={onClose} /><Button variant="contained" disabled={busy} onClick={go} sx={{ ...solidSx, bgcolor: colors.red, '&:hover': { bgcolor: '#b91c1c' } }}>{busy ? 'Deleting…' : 'Delete for good'}</Button></>}>
    {error && <Alert severity="error" sx={{ mb: 2, borderRadius: '12px' }}>{error}</Alert>}
    <Alert severity="warning" sx={{ mb: 2.5, borderRadius: '12px' }}>This deletes the program {run.program.programcode}, its subjects, both exams and everything entered for them, including marks added later on the pages. It cannot be undone. Your users and other exams stay as they are.</Alert>
    <TextField fullWidth size="small" autoFocus label={`Type ${run.tag} to confirm *`} value={typed} onChange={e => setTyped(e.target.value)} error={touched && bad} helperText={touched && bad ? `Type ${run.tag} exactly` : ' '} sx={inputSx} />
  </Modal>;
}

export function AyurvedaExamDummyData() {
  const [info, setInfo] = useState(null), [run, setRun] = useState(null), [chosen, setChosen] = useState([null, null, null]), [touched, setTouched] = useState(false), [working, setWorking] = useState(false), [removing, setRemoving] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState(''), alive = useRef(true);
  const load = useCallback(async () => {
    setError('');
    try { const d = await api('/'); if (!alive.current) return; setInfo(d); setRun(d.run); setChosen([0, 1, 2].map(i => d.staff.find(s => s.email === d.suggested[i]) || null)); } catch (err) { if (alive.current) setError(errorText(err)); }
  }, []);
  useEffect(() => { alive.current = true; load(); return () => { alive.current = false; }; }, [load]);
  // One request per step, so the progress bar shows what is really finished.
  const drive = async current => { setWorking(true); setError(''); try { while (alive.current && current.status === 'Running') { current = (await api(`/${current._id}/next`, {})).run; if (alive.current) setRun(current); } } catch (err) { if (alive.current) setError(errorText(err)); } if (alive.current) setWorking(false); };
  const generate = async () => {
    setTouched(true); setNotice(''); setError(''); if (examinerErrors(chosen).some(Boolean) || info.students.length < 5) return;
    setWorking(true); let started; try { started = (await api('/start', { examiners: chosen.map(c => c.email) })).run; } catch (err) { setError(errorText(err)); setWorking(false); return; }
    setRun(started); await drive(started);
  };
  const finished = run?.status === 'Completed', action = !info ? null : !run ? <Button sx={heroButtonSx} startIcon={<AutoAwesomeOutlined />} disabled={working || info.students.length < 5} onClick={generate}>{working ? 'Starting…' : 'Generate dummy data'}</Button> : <Stack direction="row" gap={1} flexWrap="wrap">{run.status === 'Running' && !working && <Button sx={heroButtonSx} startIcon={<PlayArrowRounded />} onClick={() => drive(run)}>Continue</Button>}{!working && <Button sx={heroButtonSx} startIcon={<DeleteOutline />} onClick={() => setRemoving(true)}>Delete dummy data</Button>}</Stack>;
  return <>
    <Hero eyebrow="Settings" title="Ayurveda exam dummy data generator" subtitle="5 students, 5 subjects and 2 exams across every Ayurveda exam module" icon={AutoAwesomeOutlined} action={action} />
    {error && <Alert severity="error" sx={{ mb: 2, borderRadius: '12px' }} action={!info && <Button color="inherit" onClick={load}>Try again</Button>}>{error}</Alert>}
    {notice && <Alert severity="success" sx={{ mb: 2, borderRadius: '12px' }} onClose={() => setNotice('')}>{notice}</Alert>}
    {!info && !error && <><Skeleton variant="rounded" height={90} sx={{ mb: 3, borderRadius: '16px' }} /><Skeleton variant="rounded" height={320} sx={{ borderRadius: '16px' }} /></>}
    {info && !run && <>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2, mb: 3 }}>
        <Box sx={{ ...card(colors.green, false), p: 2.5 }}><Typography sx={{ fontWeight: 800, mb: 0.5 }}>Completed exam</Typography><Typography variant="body2" color="text.secondary">Finished from exam form to marksheet, with a rechecking, grace marks, a failed student and a UFM hold.</Typography></Box>
        <Box sx={{ ...card(colors.blue, false), p: 2.5 }}><Typography sx={{ fontWeight: 800, mb: 0.5 }}>Practice exam</Typography><Typography variant="body2" color="text.secondary">Ready for examiners, with marks left open so you can log in and enter them yourself.</Typography></Box>
      </Box>
      <Setup info={info} chosen={chosen} setChosen={setChosen} touched={touched} />
      <Alert severity="info" sx={{ borderRadius: '12px' }}>A new program and 5 new subjects are added to your masters, with codes that start with DUMMY. No user is created or changed and no email is sent. You can delete everything again from this page.</Alert>
    </>}
    {info && run && <>
      {finished && run.result && <Result run={run} />}
      {finished && <Logins run={run} />}
      <Progress steps={info.steps} run={run} working={working} />
      {finished && run.result && <Box sx={box}><Heading icon={StorageOutlined} note={`Program ${run.program.programcode}, generated by ${run.createdBy}`}>What was created</Heading><Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(3, 1fr)' }, columnGap: 4 }}>{run.result.counts.filter(c => c.count).map(c => <Stack key={c.label} direction="row" justifyContent="space-between" sx={{ py: 0.9, borderBottom: '1px solid', borderColor: 'divider' }}><Typography variant="body2">{c.label}</Typography><Typography variant="body2" sx={{ fontWeight: 800 }}>{c.count}</Typography></Stack>)}</Box></Box>}
    </>}
    {removing && <DeleteDialog run={run} onClose={() => setRemoving(false)} onDone={n => { setRemoving(false); setRun(null); setNotice(`Dummy data deleted (${n} records).`); load(); }} />}
  </>;
}
export default function AyurvedaExamDummyDataPage() {
  return <MenuPageShell title="Settings"><Box sx={{ p: { xs: 1.5, md: 3 }, maxWidth: 1480, mx: 'auto' }}><AyurvedaExamDummyData /></Box></MenuPageShell>;
}
