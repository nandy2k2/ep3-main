import React, { useEffect, useState } from 'react';
import { Alert, Autocomplete, Box, Button, LinearProgress, MenuItem, Paper, Snackbar, Stack, Step, StepLabel, Stepper, TextField, Typography } from '@mui/material';
import { DataGrid, GridToolbar } from '@mui/x-data-grid';
import MenuPageShell from './MenuPageShell';
import global1 from './global1';
import ep1 from '../api/ep1';

const root = '/api/v2/recruitment-confirmation';
const auth = () => ({ headers: { Authorization: `Bearer ${global1.token}` } });
const get = (path, params) => ep1.get(root + path, { ...auth(), params }).then(response => response.data);
const post = (path, body) => ep1.post(root + path, body, auth()).then(response => response.data);
const messageOf = err => err.response?.data?.message || err.message;
const rowId = row => row._id;
const dateProps = { shrink: true };
const columns = [
  { field: 'applicationno', headerName: 'Application', width: 150 },
  { field: 'applicantname', headerName: 'Candidate', minWidth: 160, flex: 1 },
  { field: 'email', headerName: 'Email', minWidth: 190, flex: 1 },
  { field: 'status', headerName: 'Status', width: 150 }
];
const choicesLabel = item => typeof item === 'string' ? item : item.applicantname || item.title || item.struture || item.templatename || item.username || item.phoneid || item.joiningdate || '';
const sameOption = (a, b) => typeof a === 'string' ? a === b : a._id === b?._id;
function Choice({ label, options, value, onChange, disabled, getOptionLabel = choicesLabel }) {
  return <Autocomplete options={options || []} value={value || null} onChange={(_, next) => onChange(next)} disabled={disabled} getOptionLabel={getOptionLabel} isOptionEqualToValue={sameOption} renderInput={params => <TextField {...params} label={label} size="small" />} />;
}
const blankComponent = () => ({ component: '', amount: '', type: 'Credit' });
function SalaryEditor({ person, options, run, busy, onSaved }) {
  const [structure, setStructure] = useState(null), [manual, setManual] = useState(false);
  const [components, setComponents] = useState([blankComponent()]), [saved, setSaved] = useState([]);
  const path = '/salary/' + person._id;
  useEffect(() => {
    let current = true;
    get(path).then(rows => { if (current) setSaved(rows); }).catch(() => {});
    return () => { current = false; };
  }, [path]);
  const change = (index, field, value) => setComponents(rows => rows.map((row, i) => i === index ? { ...row, [field]: value } : row));
  const save = () => run(async () => {
    await post(path, manual ? { components } : { structureid: structure._id });
    onSaved(person._id);
    setSaved(await get(path));
    return 'Salary saved';
  });
  return <Stack spacing={2}>
    <TextField select size="small" label="Salary setup" value={manual ? 'manual' : 'structure'} onChange={event => setManual(event.target.value === 'manual')}><MenuItem value="structure">Assign salary structure</MenuItem><MenuItem value="manual">Manual components</MenuItem></TextField>
    {manual ? components.map((row, index) => <Stack key={index} direction={{ xs: 'column', sm: 'row' }} spacing={1}>
      <TextField label="Component" value={row.component} onChange={event => change(index, 'component', event.target.value)} />
      <TextField label="Amount" type="number" inputProps={{ min: 0 }} value={row.amount} onChange={event => change(index, 'amount', event.target.value)} />
      <TextField select label="Type" value={row.type} onChange={event => change(index, 'type', event.target.value)} sx={{ minWidth: 130 }}><MenuItem value="Credit">Credit</MenuItem><MenuItem value="Deduction">Deduction</MenuItem></TextField>
      <Button disabled={busy || components.length === 1} onClick={() => setComponents(rows => rows.filter((_, i) => i !== index))}>Remove</Button>
    </Stack>) : <Choice label="Salary structure" options={options.structures} value={structure} onChange={setStructure} />}
    <Stack direction="row" spacing={1}>{manual && <Button onClick={() => setComponents(rows => [...rows, blankComponent()])}>Add component</Button>}<Button variant="contained" disabled={busy || (!manual && !structure)} onClick={save}>Save salary</Button></Stack>
    {saved.length > 0 && <Box><Typography variant="subtitle2">Saved components</Typography>{saved.map(row => <Typography key={row._id} variant="body2">{row.component}: {row.amount} ({row.type})</Typography>)}</Box>}
  </Stack>;
}
function OfferEditor({ person, options, run, busy }) {
  const [letters, setLetters] = useState([]), [letter, setLetter] = useState(null), [template, setTemplate] = useState(null);
  const [joiningdate, setDate] = useState(''), [content, setContent] = useState('');
  const [mode, setMode] = useState('email'), [config, setConfig] = useState(null), [pingTemplate, setPingTemplate] = useState(null);
  const [subject, setSubject] = useState('Offer of employment'), [body, setBody] = useState('Please find your offer letter attached.'), [values, setValues] = useState([]), [language, setLanguage] = useState('en');
  const path = '/offers/' + person._id;
  useEffect(() => {
    let current = true;
    get(path).then(rows => { if (current) setLetters(rows); }).catch(() => {});
    return () => { current = false; };
  }, [path]);
  const choose = row => {
    setLetter(row); setDate(row?.joiningdate || ''); setContent(row?.content || '');
    setTemplate(options.templates.find(item => item._id === row?.template) || null);
  };
  const save = () => run(async () => {
    const row = await post(path, { template: template._id, joiningdate, ...(letter ? { letterid: letter._id, content } : {}) });
    setLetters(rows => [row, ...rows.filter(item => item._id !== row._id)]);
    choose(row);
    return 'Offer letter saved';
  });
  const remove = () => {
    if (!window.confirm('Delete this offer letter?')) return;
    run(async () => {
      await ep1.delete(root + '/letters/' + letter._id, auth());
      setLetters(rows => rows.filter(row => row._id !== letter._id)); choose(null);
      return 'Offer letter deleted';
    });
  };
  const send = () => {
    if (!window.confirm(`Send to ${person.applicantname}?`)) return;
    run(async () => (await post('/letters/' + letter._id + '/send', { mode, configid: config._id, subject, body, templateid: pingTemplate?._id, values, language })).message);
  };
  return <Stack spacing={2}>
    <Choice label="Saved offer letter" options={letters} value={letter} onChange={choose} disabled={busy} getOptionLabel={row => `Joining ${row.joiningdate} · ${new Date(row.createdAt).toLocaleString()}`} />
    <Choice label="Offer letter template" options={options.templates} value={template} onChange={setTemplate} disabled={busy} />
    <TextField label="Joining date" type="date" InputLabelProps={dateProps} value={joiningdate} onChange={event => setDate(event.target.value)} />
    {letter && <TextField label="Offer letter content" multiline minRows={8} value={content} onChange={event => setContent(event.target.value)} />}
    <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
      <Button variant="contained" disabled={busy || !template || !joiningdate} onClick={save}>{letter ? 'Save edits' : 'Generate offer letter'}</Button>
      {letter && <><Button disabled={busy} onClick={() => choose(null)}>New letter</Button><Button disabled={busy} color="error" onClick={remove}>Delete letter</Button></>}
    </Stack>
    {letter && <Paper variant="outlined" sx={{ p: 2 }}><Stack spacing={2}>
      <TextField select size="small" label="Send via" value={mode} onChange={event => { setMode(event.target.value); setConfig(null); }}><MenuItem value="email">Email with PDF attachment</MenuItem><MenuItem value="whatsapp">Ping WhatsApp</MenuItem></TextField>
      <Choice label={mode === 'email' ? 'Email configuration' : 'Ping configuration'} options={mode === 'email' ? options.emails : options.whatsapp.configs} value={config} onChange={setConfig} />
      {mode === 'email' ? <><TextField label="Email subject" value={subject} onChange={event => setSubject(event.target.value)} /><TextField label="Email body" multiline minRows={3} value={body} onChange={event => setBody(event.target.value)} /></> : <>
        <Choice label="Ping template" options={options.whatsapp.templates} value={pingTemplate} onChange={row => { setPingTemplate(row); setValues(Array.from({ length: row?.noofvariables || 0 }, () => '')); }} />
        <TextField label="Template language" value={language} onChange={event => setLanguage(event.target.value)} />
        {values.map((value, index) => <TextField key={index} label={pingTemplate?.variablenames?.split(',')[index]?.trim() || `Message variable ${index + 1}`} value={value} onChange={event => setValues(rows => rows.map((item, i) => i === index ? event.target.value : item))} />)}
      </>}
      <Button sx={{ alignSelf: 'flex-start' }} variant="contained" disabled={busy || !config || (mode === 'whatsapp' ? !pingTemplate || values.some(value => !value.trim()) : !subject.trim() || !body.trim())} onClick={send}>Send saved offer notification</Button>
    </Stack></Paper>}
  </Stack>;
}
function Wizard() {
  const [options, setOptions] = useState(null), [job, setJob] = useState(null), [rows, setRows] = useState([]), [ids, setIds] = useState([]);
  const [step, setStep] = useState(0), [drafts, setDrafts] = useState({}), [person, setPerson] = useState(null), [salarySaved, setSalarySaved] = useState({});
  const [busy, setBusy] = useState(false), [notice, setNotice] = useState(null);
  const run = async fn => {
    setBusy(true);
    try { const message = await fn(); if (message) setNotice({ message }); }
    catch (err) { setNotice({ message: messageOf(err), error: true }); }
    finally { setBusy(false); }
  };
  useEffect(() => { run(async () => setOptions(await get('/options'))); }, []);
  const selected = rows.filter(row => ids.includes(row._id));
  const selectJob = next => {
    setJob(next); setRows([]); setIds([]); setDrafts({}); setSalarySaved({});
    if (next) run(async () => setRows(await get('/candidates', { jobid: next.jobid })));
  };
  const change = (id, field, value) => setDrafts(previous => ({ ...previous, [id]: { ...previous[id], [field]: value, ...(field === 'institution' ? { department: null } : {}) } }));
  const accounts = () => run(async () => {
    await post('/accounts', { jobid: job.jobid, rows: selected.map(row => ({ id: row._id, ...drafts[row._id] })) });
    setRows(await get('/candidates', { jobid: job.jobid }));
    setDrafts({}); setPerson(selected[0]); setStep(2);
    return 'Candidate accounts confirmed';
  });
  return <Stack spacing={2} sx={{ p: { xs: 1, md: 2 } }}>
    <Stepper activeStep={step} alternativeLabel>{['Candidates','Accounts','Salary','Offer letters'].map(label => <Step key={label}><StepLabel>{label}</StepLabel></Step>)}</Stepper>
    {busy && <LinearProgress />}
    {options && (step === 0 ? <>
      <Choice label="Job role" options={options.jobs} value={job} onChange={selectJob} disabled={busy} />
      <Box sx={{ height: 490 }}><DataGrid rows={rows} columns={columns} getRowId={rowId} checkboxSelection disableRowSelectionOnClick rowSelectionModel={ids} onRowSelectionModelChange={setIds} slots={{ toolbar: GridToolbar }} loading={busy} /></Box>
      <Button variant="contained" sx={{ alignSelf: 'flex-start' }} disabled={busy || !selected.length} onClick={() => setStep(1)}>Next</Button>
    </> : step === 1 ? <>
      {selected.map(row => {
        const draft = drafts[row._id] || {};
        return <Paper key={row._id} variant="outlined" sx={{ p: 2 }}><Stack spacing={1.5}>
          <Typography variant="h6">{row.applicantname}</Typography>
          {row.confirmationuserid ? <Typography>Account already confirmed</Typography> : <>
            <TextField size="small" label="Account email" type="email" value={draft.email ?? row.email ?? ''} disabled={busy} onChange={event => change(row._id, 'email', event.target.value)} />
            <Choice label="Role" options={options.roles} value={draft.role} onChange={value => change(row._id, 'role', value)} />
            <Choice label="Designation" options={options.designations} value={draft.designation} onChange={value => change(row._id, 'designation', value)} />
            <Choice label="Institution" options={options.institutions} value={draft.institution} onChange={value => change(row._id, 'institution', value)} />
            <Choice label="Department" disabled={!draft.institution} options={[...new Set(options.departments.filter(item => item.institution === draft.institution).map(item => item.department))]} value={draft.department} onChange={value => change(row._id, 'department', value)} />
            <TextField size="small" label="Password" type="password" autoComplete="new-password" value={draft.password || ''} onChange={event => change(row._id, 'password', event.target.value)} />
          </>}
        </Stack></Paper>;
      })}
      <Stack direction="row" spacing={1}><Button disabled={busy} onClick={() => { setDrafts({}); setNotice(null); setStep(0); }}>Cancel account setup</Button><Button variant="contained" disabled={busy} onClick={accounts}>Create accounts and continue</Button></Stack>
    </> : <>
      <Choice label="Candidate" options={selected} value={person} onChange={setPerson} disabled={busy} />
      {person && (step === 2 ? <SalaryEditor key={person._id} person={person} options={options} run={run} busy={busy} onSaved={id => setSalarySaved(previous => ({ ...previous, [id]: true }))} /> : <OfferEditor key={person._id} person={person} options={options} run={run} busy={busy} />)}
      <Stack direction="row" spacing={1}><Button disabled={busy} onClick={() => setStep(step - 1)}>Back</Button>{step === 2 && <Button variant="contained" disabled={busy} onClick={() => setStep(3)}>Offer letters ({Object.keys(salarySaved).length}/{selected.length} salaries saved)</Button>}</Stack>
    </>)}
    <Snackbar open={!!notice} autoHideDuration={7000} onClose={() => setNotice(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}><Alert variant="filled" severity={notice?.error ? 'error' : 'success'} onClose={() => setNotice(null)}>{notice?.message}</Alert></Snackbar>
  </Stack>;
}
export default function RecruitmentConfirmationWizard() {
  return <MenuPageShell title="Recruitment confirmation wizard"><Wizard /></MenuPageShell>;
}
