import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Alert, Avatar, Box, Button, ButtonBase, Checkbox, FormControlLabel, IconButton, Skeleton, Stack, TextField, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { ArrowForward, AssessmentOutlined, AutoAwesomeOutlined, BlockOutlined, BiotechOutlined, BuildOutlined, CoPresentOutlined, ContentCopyOutlined, DeleteOutline, EventNoteOutlined, FactCheckOutlined, GradingOutlined, LoginOutlined, MenuBookOutlined, OpenInNew, PlayArrowRounded, ReplayOutlined, SchoolOutlined, SettingsOutlined, StorageOutlined, TuneOutlined, VisibilityOffOutlined, VisibilityOutlined, WorkspacePremiumOutlined } from '@mui/icons-material';
import ep1 from '../api/ep1';
import global1 from './global1';
import MenuPageShell from './MenuPageShell';
import { Cancel, card, colors, errorText, Hero, heroButtonSx, inputSx, Modal, Pill, solidSx, Tiles } from './AyurvedaExamUi';
import { box, Heading, Progress } from './FinanceDummyDataPage';

// Settings > Menu dummy data generator (/settings-menu-dummy-data). colid comes from the login token on the server.
const api = async (path, data) => (await ep1({ url: `/api/v2/menu-dummy-data${path}`, method: data === undefined ? 'get' : 'post', data, headers: { Authorization: 'Bearer ' + global1.token } })).data;
const count = (n, word) => `${n.toLocaleString('en-IN')} ${word}${n === 1 ? '' : 's'}`;
// What each menu gets: colour, icon, text.
const LOOK = {
  'Menu System': [colors.blue, SettingsOutlined, 'An employee, a role with menu access, a linked username and a quota change'],
  'Menu Master': [colors.violet, TuneOutlined, 'Fees heads, fees of each semester, classes, subjects, syllabus, batches and exam duty'],
  'Menu Students': [colors.green, SchoolOutlined, 'Registrations, fees and receipts, GR numbers, leave, remarks, sessions and queries'],
  'Menu Teacher': [colors.amber, CoPresentOutlined, 'Attendance, homework, study material, mentorship, health records, meetings and leave'],
  'Menu Utility': [colors.cyan, BuildOutlined, 'Letters, certificates, circulars, notices, roll numbers, placement and scholarships'],
  Reports: [colors.blue, AssessmentOutlined, 'Collections, student lists, faculty profile, registers, mentorship and attendance'],
  'Exam Ayurveda': [colors.violet, FactCheckOutlined, 'Two exams with examiners, marks, final results and marksheets'],
  'Pre Exam Ayurveda': [colors.green, EventNoteOutlined, 'Schedule, exam forms, seat numbers, question papers, barcodes and internal marks'],
  'Ayurveda Post Exam': [colors.amber, MenuBookOutlined, 'Attendance, answer books, OMR, assessment orders, rechecking and a UFM case'],
  'Ayurveda Practical': [colors.cyan, BiotechOutlined, 'Practical allocation and marks'],
  'Ayurveda Marks': [colors.blue, GradingOutlined, 'Examiner marks, grace marks, final marks and released marksheets']
};
const grid = { display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(4, 1fr)' }, gap: 2 };
const MenuCard = ({ group, foot, onOpen }) => {
  const [color, Icon, what] = LOOK[group] || [colors.slate, StorageOutlined, ''], inside = <>
    <Stack direction="row" alignItems="center" gap={1.25} sx={{ mb: 1 }}><Avatar variant="rounded" sx={{ width: 38, height: 38, borderRadius: '11px', bgcolor: alpha(color, 0.12), color }}><Icon /></Avatar><Typography sx={{ fontWeight: 800, flex: 1, minWidth: 0 }}>{group}</Typography></Stack>
    <Typography variant="body2" color="text.secondary" sx={{ flex: 1, mb: 1.5 }}>{what}</Typography>
    <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1}><Typography variant="body2" sx={{ fontWeight: 700, color }}>{foot}</Typography>{onOpen && <ArrowForward sx={{ fontSize: 18, color }} />}</Stack>
  </>, sx = { ...card(color, !!onOpen), p: 2.25, display: 'flex', flexDirection: 'column', alignItems: 'stretch', textAlign: 'left' };
  return onOpen ? <ButtonBase component="button" type="button" onClick={onOpen} aria-label={`Open ${group}`} sx={{ ...sx, width: '100%', '&.Mui-focusVisible': { outline: `3px solid ${alpha(color, 0.4)}` } }}>{inside}</ButtonBase> : <Box sx={sx}>{inside}</Box>;
};

function Setup({ info, busy, onStart }) {
  const [sure, setSure] = useState(false), [touched, setTouched] = useState(false), go = () => { setTouched(true); if (sure) onStart(); };
  return <>
    <Heading icon={StorageOutlined} note="One program, 8 students and 3 teachers are made and used in every menu">What will be filled</Heading>
    <Box sx={{ ...grid, mb: 3 }}>{info.menus.map(m => <MenuCard key={m.group} group={m.group} foot={count(m.pages, 'page')} />)}</Box>
    <Box sx={box}>
      <Heading icon={AutoAwesomeOutlined} color={colors.amber}>Before you start</Heading>
      <Box component="ul" sx={{ m: 0, mb: 2, pl: 2.5, '& li': { mb: 0.75, fontSize: 14.5 } }}>
        <li>Your real students, users, fees and exams are not used or changed. No email, SMS or WhatsApp is sent.</li>
        <li>Until you delete it, the dummy data also shows in the normal lists and dropdowns, and its receipts are counted in fee collection reports.</li>
        <li>Dummy receipts and letters take the next numbers of your registers. Those numbers are not used again after deleting.</li>
        <li>These pages are not filled: Password, DB backup new and Student Photo upload bulk.</li>
      </Box>
      <FormControlLabel control={<Checkbox checked={sure} onChange={e => setSure(e.target.checked)} />} label="I understand that dummy data will be added to this institution" />
      {touched && !sure && <Typography role="alert" variant="body2" sx={{ color: colors.red, ml: 4 }}>Tick this box to go on</Typography>}
      <Stack direction="row" justifyContent="flex-end" sx={{ mt: 2 }}><Button variant="contained" size="large" startIcon={<AutoAwesomeOutlined />} disabled={busy} onClick={go} sx={solidSx}>{busy ? 'Starting…' : 'Generate dummy data'}</Button></Stack>
    </Box>
  </>;
}

function Pages({ group, program, onClose }) {
  const [color] = LOOK[group.group] || [colors.slate];
  return <Modal title={group.group} subtitle="Dummy records on each page" onClose={onClose} maxWidth="md" actions={<Button onClick={onClose} sx={{ fontWeight: 700 }}>Close</Button>}>
    <Alert severity="info" sx={{ mb: 2, borderRadius: '12px' }}>On the page, choose the program <b>{program.program}</b> ({program.programcode}).</Alert>
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 1.25 }}>{group.pages.map(p => <Stack key={p.path} direction="row" alignItems="center" gap={1.25} sx={{ p: 1.25, pl: 1.75, borderRadius: '12px', bgcolor: alpha(color, 0.05) }}><Box sx={{ flex: 1, minWidth: 0 }}><Typography sx={{ fontWeight: 700, fontSize: 14 }}>{p.page}</Typography>{p.personal && <Typography variant="caption" color="text.secondary" component="div">Shows own work only. Log in as a dummy teacher.</Typography>}</Box><Pill label={p.count.toLocaleString('en-IN')} color={color} /><Tooltip title="Open page"><IconButton size="small" component={RouterLink} to={p.path} aria-label={`Open ${p.page}`}><OpenInNew sx={{ fontSize: 17, color }} /></IconButton></Tooltip></Stack>)}</Box>
  </Modal>;
}

const cells = { width: '100%', minWidth: 640, borderCollapse: 'collapse', '& th, & td': { textAlign: 'left !important', border: '0 !important', borderBottom: '1px solid #e8ecf2 !important', p: 1.25, fontVariantNumeric: 'tabular-nums' }, '& th': { fontSize: 12, color: '#64748b !important', fontWeight: '700 !important' }, '& td': { fontSize: '14px !important', color: '#1e293b !important', fontWeight: '400 !important' } };
const Marksheets = ({ run }) => <Box sx={box}><Heading icon={WorkspacePremiumOutlined} color={colors.green} note={`${run.tag} Completed exam, on Ayurveda Marks > Marksheet`} action={<Button component={RouterLink} to="/ayurveda-marks/marksheet" endIcon={<OpenInNew />}>Open</Button>}>Marksheets</Heading>
  <Box sx={{ overflowX: 'auto' }}><Box component="table" sx={cells}><thead><tr>{['Seat no', 'Student', 'Marks', 'Percentage', 'Result', 'Marksheet'].map(h => <th key={h}>{h}</th>)}</tr></thead>
    <tbody>{run.result.marksheets.map(s => <tr key={s.regno}><td>{s.seatno}</td><td><b>{s.name}</b><Typography variant="caption" color="text.secondary" component="div">{s.regno}</Typography></td><td>{s.total} / {s.max}</td><td>{s.percentage}%</td><td><Pill label={s.result} color={s.result === 'Pass' ? colors.green : colors.red} /></td><td><Pill label={s.status} color={/hold/i.test(s.status) ? colors.amber : colors.green} /></td></tr>)}</tbody></Box></Box></Box>;

const KINDS = [['Teachers', l => /^faculty$/i.test(l.role), colors.violet], ['Students', l => !!l.regno, colors.green], ['Other', l => !l.regno && !/^faculty$/i.test(l.role), colors.amber]];
function Logins({ logins }) {
  const [copied, setCopied] = useState(''), [shown, setShown] = useState(''), copy = async (key, value) => { try { await navigator.clipboard.writeText(value); setCopied(key); } catch { setCopied(''); } };
  const missing = [...new Set(logins.flatMap(l => l.tasks.filter(t => !t.access).map(t => `${t.group} > ${t.page}`)))];
  const line = (l, what, value, hidden) => <Stack direction="row" alignItems="center" gap={0.5} sx={{ minWidth: 0 }}><Typography title={hidden ? undefined : value} noWrap sx={{ flex: 1, minWidth: 0, fontSize: 13, color: 'text.secondary' }}>{hidden ? '••••••••••' : value}</Typography>
    {what === 'password' && <Tooltip title={hidden ? 'Show' : 'Hide'}><IconButton size="small" aria-label={`${hidden ? 'Show' : 'Hide'} password of ${l.name}`} onClick={() => setShown(hidden ? l.id : '')}>{hidden ? <VisibilityOutlined sx={{ fontSize: 16 }} /> : <VisibilityOffOutlined sx={{ fontSize: 16 }} />}</IconButton></Tooltip>}
    <Tooltip title={copied === l.id + what ? 'Copied' : 'Copy'}><IconButton size="small" aria-label={`Copy ${what} of ${l.name}`} onClick={() => copy(l.id + what, value)}><ContentCopyOutlined sx={{ fontSize: 15 }} /></IconButton></Tooltip></Stack>;
  return <Box sx={box}><Heading icon={LoginOutlined} color={colors.violet} note="Only the dummy people are listed. Log in with the username and password shown.">Logins to try</Heading>
    {missing.length > 0 && <Alert severity="warning" sx={{ mb: 2, borderRadius: '12px' }}>The role Faculty cannot open these pages yet. Allow them in Menu System &gt; Role allocation: {missing.join(', ')}.</Alert>}
    {KINDS.map(([title, test, color]) => { const list = logins.filter(test); return list.length > 0 && <Box key={title} sx={{ mb: 2.5 }}><Typography sx={{ fontWeight: 800, mb: 1 }}>{title}</Typography><Box sx={grid}>{list.map(l => <Box key={l.id} sx={{ ...card(color, false), p: 1.75, pt: 2 }}><Typography sx={{ fontWeight: 700, fontSize: 14 }}>{l.name}</Typography><Typography variant="caption" color="text.secondary">{l.regno || l.role}</Typography>{line(l, 'username', l.email)}{line(l, 'password', l.password, shown !== l.id)}</Box>)}</Box></Box>; })}
  </Box>;
}

// Tick the first step to repeat. Later steps use what it makes, so they are ticked with it.
function RepeatDialog({ run, steps, onClose, onRepeat }) {
  const [from, setFrom] = useState(run.resume ?? null), [touched, setTouched] = useState(false), points = new Set(run.points || [0]), some = steps.some((_, i) => i <= run.step && !points.has(i));
  const go = () => { setTouched(true); if (from !== null) onRepeat(from); };
  return <Modal title="Repeat steps" subtitle="Choose the first step to do again" onClose={onClose} maxWidth="md" actions={<><Cancel onClick={onClose} /><Button variant="contained" startIcon={<ReplayOutlined />} onClick={go} sx={solidSx}>{from === null ? 'Repeat steps' : `Repeat from step ${from + 1}`}</Button></>}>
    <Alert severity="info" sx={{ mb: 2, borderRadius: '12px' }}>Each step uses the records of the steps before it. When you tick a step, the steps after it are done again too. Their dummy records are removed first, also those you added for practice. Your own records are not touched.</Alert>
    {some && <Alert severity="warning" sx={{ mb: 2, borderRadius: '12px' }}>The steps in grey were done before restore points were added, so they can only be repeated from step 1.</Alert>}
    {touched && from === null && <Typography role="alert" variant="body2" sx={{ color: colors.red, mb: 1 }}>Tick a step</Typography>}
    <Box role="group" aria-label="Steps to repeat" sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 1 }}>{steps.map((s, i) => { const on = from !== null && i >= from, can = points.has(i); return <ButtonBase key={s.title} role="checkbox" aria-checked={on} aria-label={`Step ${i + 1}: ${s.title}`} disabled={!can} onClick={() => setFrom(i === from ? null : i)} sx={{ p: 1.25, gap: 1.25, justifyContent: 'flex-start', textAlign: 'left', borderRadius: '12px', border: '1.5px solid', borderColor: on ? colors.blue : '#e2e8f0', bgcolor: on ? alpha(colors.blue, 0.06) : '#fff', opacity: can || on ? 1 : 0.5, '&:hover': { borderColor: colors.blue } }}>
      <Checkbox checked={on} disabled={!can} tabIndex={-1} size="small" sx={{ p: 0, pointerEvents: 'none' }} inputProps={{ 'aria-hidden': true, tabIndex: -1 }} /><Box sx={{ minWidth: 0 }}><Typography sx={{ fontWeight: 700, fontSize: 14 }}>{i + 1}. {s.title}</Typography><Typography variant="caption" component="div" color="text.secondary">{i === from ? 'Starts here' : i < run.done.length ? 'Done before' : 'Not finished yet'}</Typography></Box></ButtonBase>; })}</Box>
  </Modal>;
}

// What happened to a run that is not going on, and what can be done about it.
function Halt({ run, steps, working, aborting, onAbort, onResume, onRepeat }) {
  const name = steps[run.step]?.title, place = `step ${run.step + 1} of ${steps.length}${name ? `, ${name}` : ''}`, stuck = run.busy === 'stuck', busy = run.busy === 'busy', failed = run.status === 'Failed', color = failed ? colors.red : stuck ? colors.amber : colors.blue, again = run.resume !== run.step;
  if (run.status === 'Completed' || (working && !busy)) return null;
  const title = stuck ? 'A step was interrupted' : busy ? 'A step is running' : failed ? 'A step failed' : 'The run is paused';
  const text = stuck ? `The server stopped during ${place}. Resume removes the half-finished records of this step and does it again.` : busy ? `Now at ${place}. You can wait, or abort it and go on later.` : failed ? `It stopped at ${place}. ${run.error}` : `It stopped before ${place}.`;
  return <Box role="status" sx={{ ...card(color, false), p: 2.5, mb: 3 }}><Stack direction={{ xs: 'column', md: 'row' }} gap={2} alignItems={{ md: 'center' }}>
    <Avatar variant="rounded" sx={{ width: 46, height: 46, borderRadius: '13px', bgcolor: alpha(color, 0.12), color }}>{stuck || failed ? <BlockOutlined /> : <PlayArrowRounded />}</Avatar>
    <Box sx={{ flex: 1, minWidth: 0 }}><Typography sx={{ fontWeight: 800, fontSize: 17 }}>{title}</Typography><Typography variant="body2" color="text.secondary">{text}</Typography>
      {!busy && again && !stuck && <Typography variant="body2" sx={{ mt: 0.5, fontWeight: 600 }}>This run was started before restore points were added, so it has to start again from step 1.</Typography>}{!busy && run.unsure && <Typography variant="body2" sx={{ mt: 0.5, fontWeight: 600 }}>This run was started before restore points were added. If the step fails again, repeat from step 1.</Typography>}</Box>
    <Stack direction="row" gap={1} flexWrap="wrap">{(busy || stuck) && <Button variant="outlined" color={stuck ? 'inherit' : 'error'} startIcon={<BlockOutlined />} disabled={aborting} onClick={onAbort} sx={{ borderRadius: '10px', fontWeight: 700 }}>{aborting ? 'Aborting…' : 'Abort step'}</Button>}
      {!busy && <><Button variant="outlined" startIcon={<ReplayOutlined />} disabled={aborting} onClick={onRepeat} sx={{ borderRadius: '10px', fontWeight: 700 }}>Choose steps</Button><Button variant="contained" startIcon={<PlayArrowRounded />} disabled={aborting} onClick={onResume} sx={solidSx}>{stuck ? 'Abort and resume' : again ? 'Start from step 1' : 'Resume'}</Button></>}</Stack>
  </Stack></Box>;
}

function DeleteDialog({ run, onClose, onDone }) {
  const [typed, setTyped] = useState(''), [touched, setTouched] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState(''), bad = typed.trim() !== run.tag;
  const go = async () => { setTouched(true); if (bad) return; setBusy(true); setError(''); try { onDone((await api(`/${run._id}/delete`, { confirm: run.tag })).deleted); } catch (err) { setError(errorText(err)); setBusy(false); } };
  return <Modal title="Delete dummy data" subtitle={run.tag} onClose={busy ? undefined : onClose} actions={<><Cancel onClick={onClose} /><Button variant="contained" disabled={busy} onClick={go} sx={{ ...solidSx, bgcolor: colors.red, '&:hover': { bgcolor: '#b91c1c' } }}>{busy ? 'Deleting…' : 'Delete for good'}</Button></>}>
    {error && <Alert severity="error" sx={{ mb: 2, borderRadius: '12px' }}>{error}</Alert>}
    <Alert severity="warning" sx={{ mb: 2.5, borderRadius: '12px' }}>This deletes the program {run.program.programcode}, its students, teachers, fees, receipts, exams and everything entered for them, including what you added later for practice. It cannot be undone. Your own records stay.</Alert>
    <TextField fullWidth size="small" autoFocus label={`Type ${run.tag} to confirm *`} value={typed} onChange={e => setTyped(e.target.value)} error={touched && bad} helperText={touched && bad ? `Type ${run.tag} exactly` : ' '} sx={inputSx} />
  </Modal>;
}

export function MenuDummyData() {
  const [info, setInfo] = useState(null), [run, setRun] = useState(null), [working, setWorking] = useState(false), [removing, setRemoving] = useState(false), [repeating, setRepeating] = useState(false), [aborting, setAborting] = useState(false), [group, setGroup] = useState(null), [error, setError] = useState(''), [notice, setNotice] = useState(''), alive = useRef(true);
  const load = useCallback(async () => { setError(''); try { const d = await api('/'); if (alive.current) { setInfo(d); setRun(d.run); } } catch (err) { if (alive.current) setError(errorText(err)); } }, []);
  useEffect(() => { alive.current = true; load(); return () => { alive.current = false; }; }, [load]);
  const refresh = useCallback(async () => { try { const d = await api('/'); if (alive.current) setRun(d.run); } catch { /* the first message stays */ } }, []);
  // One request per step, so the progress bar shows what is really finished.
  const drive = useCallback(async current => { setWorking(true); setError(''); try { while (alive.current && current.status === 'Running') { current = (await api(`/${current._id}/next`, {})).run; if (alive.current) setRun(current); } } catch (err) { if (alive.current) { setError(errorText(err)); await refresh(); } } if (alive.current) setWorking(false); }, [refresh]);
  // A step that runs elsewhere, or that went on after the connection broke: look again until it ends or is found to be cut off.
  const watch = !working && run?.busy === 'busy';
  useEffect(() => { if (!watch) return undefined; const t = setInterval(refresh, 3000); return () => clearInterval(t); }, [watch, refresh]);
  const abort = useCallback(async () => { setAborting(true); setError(''); try { const { run: r } = await api(`/${run._id}/abort`, {}); if (alive.current) setRun(r); return r; } catch (err) { if (alive.current) setError(errorText(err)); return null; } finally { if (alive.current) setAborting(false); } }, [run]);
  const repeat = async (step, now = run) => { setNotice(''); setRepeating(false); setWorking(true); setError(''); let next; try { next = (await api(`/${now._id}/repeat`, { step })).run; } catch (err) { setError(errorText(err)); await refresh(); setWorking(false); return; } setRun(next); await drive(next); };
  const resume = async () => { const now = run.busy === 'stuck' ? await abort() : run; if (!now) return; if (now.status === 'Running') await drive(now); else await repeat(now.resume ?? 0, now); };
  const choose = async () => { if (run.busy !== 'stuck' || await abort()) setRepeating(true); };
  const generate = async () => { setNotice(''); setError(''); setWorking(true); let started; try { started = (await api('/start', {})).run; } catch (err) { setError(errorText(err)); setWorking(false); return; } setRun(started); window.scrollTo?.(0, 0); await drive(started); };
  const r = run?.status === 'Completed' && run.result;
  return <>
    <Hero eyebrow="Settings" title="Menu dummy data generator" subtitle="Sample data for Menu System, Master, Students, Teacher, Utility, every Ayurveda exam menu and Reports" icon={AutoAwesomeOutlined}
      action={run && working && !r ? <Button sx={heroButtonSx} startIcon={<BlockOutlined />} disabled={aborting} onClick={abort}>{aborting ? 'Stopping after the last record…' : 'Abort'}</Button> : run && <Stack direction="row" gap={1} flexWrap="wrap">{r && <Button sx={heroButtonSx} startIcon={<ReplayOutlined />} onClick={choose}>Repeat steps</Button>}<Button sx={heroButtonSx} startIcon={<DeleteOutline />} disabled={run.busy === 'busy'} onClick={() => setRemoving(true)}>Delete dummy data</Button></Stack>} />
    {error && <Alert severity="error" sx={{ mb: 2, borderRadius: '12px' }} action={(!info || (run && !working)) && <Button color="inherit" onClick={load}>{info ? 'Check again' : 'Try again'}</Button>}>{error}</Alert>}
    {notice && <Alert severity="success" sx={{ mb: 2, borderRadius: '12px' }} onClose={() => setNotice('')}>{notice}</Alert>}
    {!info && !error && <><Skeleton variant="rounded" height={90} sx={{ mb: 3, borderRadius: '16px' }} /><Skeleton variant="rounded" height={320} sx={{ borderRadius: '16px' }} /></>}
    {info && !run && <Setup info={info} busy={working} onStart={generate} />}
    {info && run && <>
      <Halt run={run} steps={info.steps} working={working} aborting={aborting} onAbort={abort} onResume={resume} onRepeat={choose} />
      {r && <>
        <Tiles tiles={[{ label: 'Menus filled', value: r.groups.length, color: colors.blue, icon: MenuBookOutlined }, { label: 'Pages with data', value: r.groups.reduce((t, g) => t + g.pages.filter(p => p.count).length, 0), color: colors.violet, icon: FactCheckOutlined }, { label: 'Marksheets', value: r.marksheets.length, color: colors.green, icon: WorkspacePremiumOutlined }, { label: 'Records created', value: (r.counts.reduce((t, c) => t + c.count, 0) + r.examrecords).toLocaleString('en-IN'), color: colors.amber, icon: StorageOutlined }]} />
        <Heading icon={MenuBookOutlined} note={`Click a menu to see its pages. Program: ${run.program.program} (${run.program.programcode})`}>Menus with dummy data</Heading>
        <Box sx={{ ...grid, mb: 3 }}>{r.groups.map(g => <MenuCard key={g.group} group={g.group} foot={count(g.pages.filter(p => p.count).length, 'page')} onOpen={() => setGroup(g)} />)}</Box>
        <Logins logins={run.logins || []} />
        <Marksheets run={run} />
      </>}
      <Progress steps={info.steps} run={run} working={working} note={working || r ? '' : `Stopped at step ${run.step + 1}`} />
      {r && <Box sx={box}><Heading icon={StorageOutlined} note={`Everything is marked ${run.tag}. Generated by ${run.createdBy}.`}>What was created</Heading><Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(3, 1fr)' }, columnGap: 4 }}>{[...r.counts, { label: 'Exam records', count: r.examrecords }].map(c => <Stack key={c.label} direction="row" justifyContent="space-between" sx={{ py: 0.9, borderBottom: '1px solid', borderColor: 'divider' }}><Typography variant="body2">{c.label}</Typography><Typography variant="body2" sx={{ fontWeight: 800 }}>{c.count}</Typography></Stack>)}</Box></Box>}
    </>}
    {group && <Pages group={group} program={run.program} onClose={() => setGroup(null)} />}
    {repeating && <RepeatDialog run={run} steps={info.steps} onClose={() => setRepeating(false)} onRepeat={step => repeat(step)} />}
    {removing && <DeleteDialog run={run} onClose={() => setRemoving(false)} onDone={n => { setRemoving(false); setRun(null); setInfo(null); setNotice(`Dummy data deleted (${n} records).`); load(); }} />}
  </>;
}
export default function MenuDummyDataPage() {
  return <MenuPageShell title="Settings"><Box sx={{ p: { xs: 1.5, md: 3 }, maxWidth: 1480, mx: 'auto' }}><MenuDummyData /></Box></MenuPageShell>;
}
