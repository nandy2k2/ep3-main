import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Autocomplete, Box, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, IconButton, LinearProgress, Snackbar, Stack, Tab, Tabs, TextField, Tooltip, Typography } from '@mui/material';
import { Add, Download, LockOpen, OpenInNew, Refresh, Visibility, VisibilityOff } from '@mui/icons-material';
import { DataGrid, GridToolbar } from '@mui/x-data-grid';
import * as XLSX from 'xlsx';
import ep1 from '../api/ep1';
import global1 from './global1';
import MenuPageShell from './MenuPageShell';
const BASE = '/api/v2/purchase-new-sample-data';
const auth = signal => ({
  headers: {
    Authorization: `Bearer ${global1.token || ''}`
  },
  signal
});
const LABELS = {
  requester: 'Requester',
  store1: 'Store approver 1',
  store2: 'Store approver 2',
  department1: 'Department approver 1',
  department2: 'Department approver 2',
  institution1: 'Institution approver 1',
  institution2: 'Institution approver 2',
  officer: 'Purchase officer',
  rfp1: 'RFP approver 1',
  rfp2: 'RFP approver 2',
  po1: 'PO approver 1',
  po2: 'PO approver 2',
  finance1: 'Finance approver 1',
  finance2: 'Finance approver 2',
  quality: 'Quality checker',
  payer: 'Payment recorder',
  vendor: 'Vendor portal'
};
const safe = v => typeof v === 'string' && /^[\s]*[=+@-]/.test(v) ? `'${v}` : v;
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
})[c]);
export function walkthroughHtml(batch, credentials = [], includePasswords = false, origin = window.location.origin) {
  const link = path => `${origin}${path}`;
  if (!credentials.length) credentials = [...Object.entries(batch.actors || {}).map(([step, u]) => ({ step, name: u.name, login: u.email, role: u.role })), ...(batch.records || []).filter(r => r.kind === 'Vendor').map(r => ({ step: 'vendor', name: r.details?.companyname || r.label, login: r.details?.username || '', role: 'Vendor portal' }))];
  return `<!doctype html><html><head><meta charset="utf-8"><title>${escape(batch.label)} - Purchase New walkthrough</title><style>body{font:14px Arial;line-height:1.6;color:#202c39;max-width:1100px;margin:30px auto;padding:20px}h1{font-size:26px}h2{font-size:20px;margin-top:30px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #aaa;padding:8px;text-align:left;overflow-wrap:anywhere}tr{break-inside:avoid}a{color:#1766a6}p{overflow-wrap:anywhere}@media print{@page{margin:15mm}body{margin:0}}</style></head><body><h1>Purchase New - sample-data walkthrough</h1><p>Batch: ${escape(batch.prefix)} · ${escape(batch.label)} · Academic year ${escape(batch.academicyear)} · Institution colid ${escape(batch.colid)}</p><p>Training records only. No User accounts were created or changed. Existing role access, login expiry and MFA still apply. These records appear in normal reports. Do not send real orders or payments. Seeded approved/paid states are simulated, not actual decisions. Approval routes are frozen on this batch and do not modify global workflows.</p><h2>Login details</h2><p>Staff login: <a href="${escape(link('/'))}">${escape(link('/'))}</a>. Vendors: <a href="${escape(link('/purchase-new-vendor-login'))}">${escape(link('/purchase-new-vendor-login'))}</a>; enter colid ${escape(batch.colid)}.</p><table><tr><th>Step</th><th>Name</th><th>Login</th><th>Role</th>${includePasswords ? '<th>Password (confidential)</th>' : ''}</tr>${(credentials.length ? credentials : Object.entries(batch.actors || {}).map(([step, u]) => ({
    step,
    name: u.name,
    login: u.email,
    role: u.role
  }))).map(c => `<tr><td>${escape(LABELS[c.step] || c.step)}</td><td>${escape(c.name)}</td><td>${escape(c.login)}</td><td>${escape(c.role)}</td>${includePasswords ? `<td>${escape(c.password || 'Unavailable; use existing password')}</td>` : ''}</tr>`).join('')}</table>${includePasswords ? '<p>CONFIDENTIAL: This download contains passwords. Store securely and do not share publicly.</p>' : '<p>Passwords are not included in this download.</p>'}<h2>Step-by-step process</h2>${batch.walkthrough.map(s => `<section><h3>${s.step}. ${escape(s.title)}</h3><p>Login: ${escape(s.login)} (${escape(s.name)}). Path: <a href="${escape(link(s.path))}">${escape(s.path)}</a></p><p>${escape(s.instructions)}</p></section>`).join('')}<h2>Approval routes</h2>${Object.entries(batch.workflow || {}).map(([kind, levels]) => `<h3>${escape(kind)}</h3><table><tr><th>Level</th><th>Name</th><th>Email</th><th>Role</th></tr>${levels.map(l => `<tr><td>${l.level}</td><td>${escape(l.approvername)}</td><td>${escape(l.approveremail)}</td><td>${escape(l.approverrole)}</td></tr>`).join('')}</table>`).join('')}<h2>In-flight and completed scenarios</h2><table><tr><th>Scenario</th><th>Reference / record ID</th><th>Status</th><th>Assigned login</th><th>Page</th></tr>${batch.scenarios.map(s => `<tr><td>${escape(s.scenario)}</td><td>${escape(s.reference)}<br>${escape(s.id)}</td><td>${escape(s.status)}</td><td>${escape(s.assigned)}</td><td><a href="${escape(link(s.route))}">${escape(s.route)}</a></td></tr>`).join('')}</table><h2>Created records</h2><table><tr><th>Model group</th><th>ID</th><th>Label</th><th>Scenario</th><th>Status</th></tr>${batch.records.map(r => `<tr><td>${escape(r.kind)}</td><td>${escape(r.id)}</td><td>${escape(r.label)}</td><td>${escape(r.scenario)}</td><td>${escape(r.status)}</td></tr>`).join('')}</table></body></html>`;
}
function downloadGuide(batch, credentials, includePasswords) {
  const url = URL.createObjectURL(new Blob([walkthroughHtml(batch, credentials, includePasswords)], {
    type: 'text/html;charset=utf-8'
  }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `${batch.prefix}-walkthrough.html`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const Generator = memo(function Generator({
  options,
  onCreate
}) {
  const [label, setLabel] = useState('Purchase New training'),
    [year, setYear] = useState(''),
    [actors, setActors] = useState({}),
    [dialog, setDialog] = useState(false),
    [password, setPassword] = useState(''),
    [confirmed, setConfirmed] = useState(false),
    [busy, setBusy] = useState(false);
  const userSelect = (label, value, change) => <Autocomplete options={options.users || []} value={(options.users || []).find(u => u._id === value) || null} isOptionEqualToValue={(a, b) => a._id === b._id} getOptionLabel={u => `${u.name} (${u.email}) · ${u.role}`} onChange={(_, u) => change(u?._id || '')} renderInput={p => <TextField {...p} label={label} />} />;
  const key = useRef(crypto.randomUUID());
  const complete = label.trim() && year.trim() && (options.roles || []).length > 0 && options.roles.every(r => actors[r]);
  return <Stack spacing={2}><Stack direction={{
      xs: 'column',
      md: 'row'
    }} spacing={2}><TextField label="Batch label" value={label} onChange={e => setLabel(e.target.value)} sx={{
        flex: 1
      }} /><TextField label="Academic year" value={year} onChange={e => setYear(e.target.value)} sx={{
        flex: 1
      }} /></Stack><Box sx={{
      maxWidth: 650
    }}>{userSelect('Use an existing user for all steps', '', id => setActors(Object.fromEntries((options.roles || []).map(r => [r, id]))))}</Box><Box sx={{
      display: 'grid',
      gridTemplateColumns: {
        xs: '1fr',
        lg: '1fr 1fr'
      },
      gap: 2
    }}>{(options.roles || []).map(role => <Box key={role} sx={{
        minWidth: 0
      }}>{userSelect(LABELS[role] || role, actors[role], id => setActors(a => ({
          ...a,
          [role]: id
        })))}</Box>)}</Box><Stack direction="row" spacing={1}><Button variant="contained" startIcon={<Add />} disabled={!complete || busy} onClick={() => setDialog(true)}>Create sample batch</Button><Button startIcon={<Refresh />} disabled={busy} onClick={() => {
        setLabel('Purchase New training');
        setYear('');
        setActors({});
        key.current = crypto.randomUUID();
      }}>Reset / new batch</Button></Stack><Dialog open={dialog} onClose={() => !busy && setDialog(false)} fullWidth><DialogTitle sx={{
        fontSize: '20px !important'
      }}>Confirm sample data creation</DialogTitle><DialogContent><Stack spacing={2}><Alert severity="warning">This creates real, clearly marked sample records in institution {global1.colid}, including approved and simulated paid records. Use a test institution. Existing users and global workflows will not be changed.</Alert><TextField label="Administrator confirmation password" type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="off" /><FormControlLabel label="I confirm this institution may contain these training records" control={<Checkbox checked={confirmed} onChange={(_, value) => setConfirmed(value)} />} />{busy && <LinearProgress />}</Stack></DialogContent><DialogActions><Button disabled={busy} onClick={() => {
          setDialog(false);
          setPassword('');
        }}>Cancel</Button><Button disabled={busy || !confirmed || !password} onClick={async () => {
          setBusy(true);
          try {
            await onCreate({
              label,
              academicyear: year,
              actors,
              requestkey: key.current,
              password,
              confirm: true
            });
            setDialog(false);
            setPassword('');
            setConfirmed(false);
            key.current = crypto.randomUUID();
          } catch {
            // The parent shows the error; retain the same key for a safe retry.
          } finally {
            setBusy(false);
          }
        }}>Create</Button></DialogActions></Dialog></Stack>;
});
const Credentials = memo(function Credentials({
  rows
}) {
  const [visible, setVisible] = useState({});
  return <Stack spacing={2}>{rows.map((row, i) => <Box key={`${row.step}-${i}`} sx={{
      display: 'grid',
      gridTemplateColumns: {
        xs: '1fr',
        md: '1fr 1fr 1fr'
      },
      gap: 1,
      py: 1,
      borderBottom: '1px solid #ddd'
    }}><Box><Typography fontWeight={700}>{LABELS[row.step]}</Typography><Typography>{row.name}</Typography><Typography variant="caption">{row.role}</Typography></Box><TextField label="Login" value={row.login} InputProps={{
        readOnly: true
      }} /><Stack direction="row" alignItems="center"><TextField label="Password" value={row.password || 'Unavailable'} type={visible[i] ? 'text' : 'password'} InputProps={{
          readOnly: true
        }} fullWidth /><Tooltip title={visible[i] ? 'Hide password' : 'Show password'}><IconButton onClick={() => setVisible(v => ({
            ...v,
            [i]: !v[i]
          }))}>{visible[i] ? <VisibilityOff /> : <Visibility />}</IconButton></Tooltip></Stack><Typography variant="caption" sx={{
        gridColumn: '1 / -1'
      }}>{row.note}</Typography></Box>)}</Stack>;
});
const Summary = memo(function Summary({
  batch,
  reload,
  notify
}) {
  const [tab, setTab] = useState(0),
    [page, setPage] = useState(''),
    [detail, setDetail] = useState(null),
    [unlock, setUnlock] = useState(false),
    [password, setPassword] = useState(''),
    [credentials, setCredentials] = useState([]),
    [includePasswords, setIncludePasswords] = useState(false),
    [busy, setBusy] = useState(false);
  const counts = useMemo(() => batch.records.reduce((m, r) => ({
    ...m,
    [r.kind]: (m[r.kind] || 0) + 1
  }), {}), [batch.records]);
  const columns = fields => [{
    field: 'actions',
    headerName: 'Actions',
    width: 100,
    renderCell: p => <><Tooltip title="Open page"><IconButton onClick={() => setPage(p.row.route)} disabled={!p.row.route}><OpenInNew /></IconButton></Tooltip><Tooltip title="Record details"><IconButton disabled={!p.row.details} onClick={() => setDetail(p.row.details)}><Visibility /></IconButton></Tooltip></>
  }, ...fields.map(field => ({
    field,
    headerName: field,
    flex: 1,
    minWidth: 140
  }))];
  const scenarioColumns = useMemo(() => columns(['scenario', 'reference', 'status', 'stage', 'level', 'assigned']), []);
  const recordColumns = useMemo(() => columns(['kind', 'label', 'id', 'scenario', 'status']), []);
  const grid = (rows, cols, key) => <Box sx={{
    height: 560,
    minWidth: 0
  }}><DataGrid rows={rows} columns={cols} getRowId={r => key === 'records' ? `${r.kind}:${r.id}` : r._id} slots={{
      toolbar: GridToolbar
    }} slotProps={{
      toolbar: {
        showQuickFilter: true
      }
    }} getRowHeight={() => 'auto'} sx={{
      '& .MuiDataGrid-cell': {
        whiteSpace: 'normal',
        overflowWrap: 'anywhere',
        py: 1
      }
    }} /></Box>;
  const exportRows = () => {
    const book = XLSX.utils.book_new();
    for (const [name, rows] of [['Scenarios', batch.scenarios], ['Records', batch.records]]) XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(rows.map(row => Object.fromEntries(Object.entries(row).filter(([k]) => k !== 'details').map(([k, v]) => [k, safe(v)])))), name);
    XLSX.writeFile(book, `${batch.prefix}-summary.xlsx`);
  };
  return <Stack spacing={3}><Stack direction={{
      xs: 'column',
      md: 'row'
    }} justifyContent="space-between" spacing={2}><Box><Typography variant="h6">{batch.label}</Typography><Typography>{batch.prefix} · {batch.academicyear}</Typography></Box><Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap><Button startIcon={<Refresh />} onClick={reload}>Refresh status</Button><Button startIcon={<Download />} onClick={exportRows}>Export summary</Button><Button startIcon={<Download />} onClick={() => downloadGuide(batch, credentials, includePasswords)}>Download walkthrough</Button></Stack></Stack><Box sx={{
      display: 'grid',
      gridTemplateColumns: {
        xs: '1fr 1fr',
        md: 'repeat(4, 1fr)'
      },
      gap: 2
    }}>{[['Records created', batch.records.length], ['Scenarios', batch.scenarios.length], ['New vendors', counts.Vendor || 0], ['New users', 0]].map(([label, n], i) => <Box key={label} sx={{
        p: 2,
        border: '1px solid #ddd',
        borderTop: `3px solid ${['#21745d', '#3975ba', '#b07320', '#a3517b'][i]}`,
        borderRadius: 1
      }}><Typography variant="body2">{label}</Typography><Typography variant="h5">{n}</Typography></Box>)}</Box><Typography variant="body2">{Object.entries(counts).map(([kind, n]) => `${kind}: ${n}`).join(' · ')}</Typography>{batch.warnings?.length > 0 && <Alert severity="warning">{batch.warnings.map(w => <Typography key={w} variant="body2">{w}</Typography>)}</Alert>}<Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" scrollButtons="auto">{['Scenarios', 'Created records', 'Approval routes', 'Logins', 'Walkthrough'].map(label => <Tab key={label} label={label} />)}</Tabs>
    {tab === 0 && grid(batch.scenarios, scenarioColumns, 'scenarios')}{tab === 1 && grid(batch.records, recordColumns, 'records')}
    {tab === 2 && <Stack spacing={3}><Alert severity="info">These approval routes belong only to this sample batch. Global workflow settings were not changed.</Alert>{Object.entries(batch.workflow).map(([kind, levels]) => <Box key={kind}><Typography variant="h6">{kind}</Typography>{levels.map(l => <Typography key={l.level}>Level {l.level}: {l.approvername} · {l.approveremail} · {l.approverrole}</Typography>)}</Box>)}</Stack>}
    {tab === 3 && <Stack spacing={2}><Alert severity="warning">Existing users are reused without changing passwords, roles, MFA or login expiry. Logins are confidential.</Alert>{!credentials.length ? <Button startIcon={<LockOpen />} onClick={() => setUnlock(true)}>Unlock login details</Button> : <><Credentials rows={credentials} /><FormControlLabel label="Include confidential passwords in walkthrough download" control={<Checkbox checked={includePasswords} onChange={(_, value) => setIncludePasswords(value)} />} /><Button onClick={() => {
          setCredentials([]);
          setIncludePasswords(false);
        }}>Hide and clear login details</Button></>}</Stack>}
    {tab === 4 && <Stack spacing={3}>{batch.walkthrough.map(step => <Box key={step.step} sx={{
        pb: 2,
        borderBottom: '1px solid #ddd'
      }}><Typography variant="h6">{step.step}. {step.title}</Typography><Typography fontWeight={700}>{step.name} · {step.login}</Typography><Button startIcon={<OpenInNew />} onClick={() => setPage(step.path)} sx={{
          textTransform: 'none',
          overflowWrap: 'anywhere'
        }}>{step.path}</Button><Typography>{step.instructions}</Typography></Box>)}</Stack>}
    <Dialog open={unlock} onClose={() => !busy && setUnlock(false)} fullWidth><DialogTitle sx={{
        fontSize: '20px !important'
      }}>Unlock confidential login details</DialogTitle><DialogContent><TextField fullWidth label="Administrator confirmation password" type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="off" sx={{
          mt: 1
        }} /></DialogContent><DialogActions><Button disabled={busy} onClick={() => {
          setPassword('');
          setUnlock(false);
        }}>Cancel</Button><Button disabled={busy || !password} onClick={async () => {
          setBusy(true);
          try {
            const response = await ep1.post(`${BASE}/${batch._id}/credentials`, {
              password
            }, auth());
            setCredentials(response.data.credentials);
            setPassword('');
            setUnlock(false);
          } catch (e) {
            notify(e);
          } finally {
            setBusy(false);
          }
        }}>Unlock</Button></DialogActions></Dialog>
    <Dialog open={!!page} onClose={() => setPage('')} fullWidth maxWidth="xl"><DialogTitle sx={{
        fontSize: '20px !important',
        overflowWrap: 'anywhere'
      }}>{page}</DialogTitle><DialogContent><Alert severity="info" sx={{
          mb: 1
        }}>This page uses your current login. To perform another actor's step, sign in with that actor's existing credentials.</Alert>{page && <iframe title="Purchase workflow page" src={`${page}?embedded=1`} style={{
          width: '100%',
          height: '70vh',
          border: 0
        }} />}</DialogContent><DialogActions><Button onClick={() => setPage('')}>Close</Button></DialogActions></Dialog>
    <Dialog open={!!detail} onClose={() => setDetail(null)} fullWidth maxWidth="md"><DialogTitle sx={{
        fontSize: '20px !important'
      }}>Created record details</DialogTitle><DialogContent><Box component="pre" sx={{
          whiteSpace: 'pre-wrap',
          overflowWrap: 'anywhere',
          fontSize: 12
        }}>{JSON.stringify(detail, null, 2)}</Box></DialogContent><DialogActions><Button onClick={() => setDetail(null)}>Close</Button></DialogActions></Dialog>
  </Stack>;
});
export default function DummyPurchaseNewDataPage() {
  const batchRequest = useRef(null);
  const [options, setOptions] = useState({}),
    [batch, setBatch] = useState(null),
    [toast, setToast] = useState(null),
    [busy, setBusy] = useState(false);
  const notify = useCallback(value => setToast(typeof value === 'string' ? {
    message: value,
    severity: 'success'
  } : {
    message: value?.response?.data?.message || value?.message || 'Request failed',
    severity: 'error'
  }), []);
  const loadOptions = useCallback(async signal => {
    const response = await ep1.get(`${BASE}/options`, auth(signal));
    setOptions(response.data);
  }, []);
  useEffect(() => {
    const c = new AbortController();
    loadOptions(c.signal).catch(e => {
      if (e.code !== 'ERR_CANCELED') notify(e);
    });
    return () => { c.abort(); batchRequest.current?.abort(); };
  }, [loadOptions, notify]);
  const loadBatch = useCallback(async id => {
    batchRequest.current?.abort();
    const controller = new AbortController();
    batchRequest.current = controller;
    setBusy(true);
    try {
      const response = await ep1.get(`${BASE}/${id}`, auth(controller.signal));
      if (!controller.signal.aborted) setBatch(response.data);
    } catch (e) {
      if (!controller.signal.aborted) notify(e);
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }, [notify]);
  const create = useCallback(async payload => {
    try {
      const response = await ep1.post(`${BASE}/create`, payload, auth());
      await loadBatch(response.data.id);
      await loadOptions();
      notify(response.data.message);
    } catch (e) {
      notify(e);
      throw e;
    }
  }, [loadBatch, loadOptions, notify]);
  return <MenuPageShell title="Dummy purchase new data"><Stack spacing={3} sx={{
      p: {
        xs: 2,
        md: 3
      },
      minWidth: 0
    }}><Typography variant="h5">Dummy purchase new data</Typography><Alert severity="warning">All / Sysadmin only. Generated records are real Purchase New records, clearly marked DUMMY. Use a test institution; no emails, external payments or blockchain writes are executed by the generator.</Alert><Generator options={options} onCreate={create} /><Autocomplete options={options.batches || []} value={(options.batches || []).find(b => b._id === batch?._id) || null} isOptionEqualToValue={(a, b) => a._id === b._id} getOptionLabel={b => `${b.label} · ${b.prefix || b._id}`} onChange={(_, b) => {
    batchRequest.current?.abort();
    setBusy(false);
    setBatch(null);
        if (b) loadBatch(b._id);
      }} renderInput={p => <TextField {...p} label="Previously created batches" />} />{busy && <LinearProgress />}{batch && <Summary key={batch._id} batch={batch} notify={notify} reload={() => loadBatch(batch._id)} />}<Snackbar open={!!toast} autoHideDuration={7000} anchorOrigin={{
        vertical: 'top',
        horizontal: 'center'
      }} onClose={() => setToast(null)}><Alert variant="filled" severity={toast?.severity || 'info'} onClose={() => setToast(null)}>{toast?.message}</Alert></Snackbar></Stack></MenuPageShell>;
}
