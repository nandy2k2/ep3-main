import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Box, Button, Card, CardContent, Checkbox, Chip, Dialog, DialogContent, DialogTitle, FormControlLabel, IconButton, Stack, Step, StepLabel, Stepper, Tab, Tabs, TextField, Typography } from '@mui/material';
import { Add, ArrowDownward, ArrowUpward, Close, Delete, Edit, Print, Visibility } from '@mui/icons-material';
import MenuPageShell from './MenuPageShell';
import { api, Approver, Choice, DynamicFilters, Files, labels, Multi, Table, date, money, today, useWork } from './HrResignationControls';
import { preview, letterHtml } from './hrResignationPrint';
const titles = {
  self: 'My resignation',
  workflow: 'Resignation approval workflow',
  manager: 'Manager resignation approval',
  review: 'Resignation workflow approval',
  settlement: 'Final settlement'
};
const CloseTitle = ({
  children,
  busy,
  onClose
}) => <DialogTitle component="div" sx={{
  fontSize: 20,
  fontWeight: 600
}}>{children}<IconButton title="Close resignation dialog" disabled={busy} sx={{
    float: 'right'
  }} onClick={onClose}><Close /></IconButton></DialogTitle>;
export const ResignationEditor = memo(function ResignationEditor({
  record = {},
  onSave,
  busy
}) {
  const [form, setForm] = useState(() => ({
      resignationdate: record.resignationdate || today(),
      lastworkingdate: record.lastworkingdate || '',
      comments: record.comments || '',
      documents: record.documents || [],
      requestkey: record.requestkey || crypto.randomUUID()
    })),
    [uploading, setUploading] = useState(false),
    [error, setError] = useState('');
  return <Stack spacing={2}>{error && <Alert severity="error">{error}</Alert>}<Stack direction={{
      xs: 'column',
      sm: 'row'
    }} gap={2}>{['resignationdate', 'lastworkingdate'].map(f => <TextField key={f} fullWidth type="date" label={f === 'lastworkingdate' ? 'Proposed last working date' : 'Date of resignation'} InputLabelProps={{
        shrink: true
      }} value={form[f]} onChange={e => setForm(p => ({
        ...p,
        [f]: e.target.value
      }))} />)}</Stack><TextField label="Resignation comments" multiline minRows={4} value={form.comments} inputProps={{
      maxLength: 10000
    }} onChange={e => setForm(p => ({
      ...p,
      comments: e.target.value
    }))} /><Files view="self" value={form.documents} onChange={documents => setForm(p => ({
      ...p,
      documents
    }))} onBusy={setUploading} /><Button variant="contained" disabled={busy || uploading} onClick={() => {
      if (!form.lastworkingdate || form.resignationdate > form.lastworkingdate || !form.comments.trim()) {
        setError('Enter valid resignation/last working dates and comments');
        return;
      }
      onSave({
        ...form,
        ...(record._id ? {
          id: record._id,
          revision: record.revision
        } : {})
      });
    }}>Submit resignation</Button></Stack>;
});
export const WorkflowEditor = memo(function WorkflowEditor({
  record = {},
  onSave,
  busy
}) {
  const [form, setForm] = useState(() => ({
      name: record.name || '',
      roles: record.roles || [],
      institution: record.institution || '',
      department: record.department || '',
      active: record.active || 'Yes'
    })),
    [levels, setLevels] = useState((record.levels || []).map(l => ({
      ...l,
      person: {
        _id: l.userid,
        name: l.name,
        email: l.email
      }
    }))),
    [options, setOptions] = useState({
      role: [],
      institution: [],
      department: []
    }),
    [error, setError] = useState('');
  useEffect(() => {
    const c = new AbortController();
    api('/workflow-options', undefined, c.signal).then(setOptions).catch(e => {
      if (!c.signal.aborted) setError(e.response?.data?.message || e.message);
    });
    return () => c.abort();
  }, []);
  const move = (i, j) => setLevels(p => {
    const r = [...p];
    [r[i], r[j]] = [r[j], r[i]];
    return r;
  });
  return <Stack component="form" spacing={2} onSubmit={e => {
    e.preventDefault();
    if (!levels.length || levels.some(l => !l.person)) {
      setError('Choose an approver for every workflow level');
      return;
    }
    onSave({
      ...form,
      ...(record._id ? {
        id: record._id,
        revision: record.revision
      } : {}),
      levels: levels.map(l => ({
        userid: l.person._id,
        title: l.title || 'Approval'
      }))
    });
  }}>{error && <Alert severity="error">{error}</Alert>}<Alert severity="info">The manager from Organization hierarchy is automatically the first approver. Configure the subsequent approval levels here. A manager repeated in the configured workflow is not asked twice.</Alert><TextField label="Workflow name" value={form.name} required onChange={e => setForm(p => ({
      ...p,
      name: e.target.value
    }))} /><Multi label="Roles (optional; blank means all)" options={options.role} value={form.roles} onChange={roles => setForm(p => ({
      ...p,
      roles
    }))} />{['institution', 'department'].map(f => <Choice key={f} label={labels[f] + ' (optional)'} options={options[f]} value={form[f] || null} onChange={v => setForm(p => ({
      ...p,
      [f]: v || ''
    }))} />)}<Choice label="Active" options={['Yes', 'No']} value={form.active} onChange={v => setForm(p => ({
      ...p,
      active: v || 'No'
    }))} />{levels.map((l, i) => <Box key={i} sx={{
      display: 'grid',
      gridTemplateColumns: {
        xs: '1fr',
        md: 'minmax(0,1fr) minmax(0,1fr) 120px'
      },
      gap: 1,
      borderBottom: '1px solid #ddd',
      py: 1
    }}><Approver value={l.person} onChange={person => setLevels(p => p.map((r, j) => j === i ? {
        ...r,
        person
      } : r))} /><TextField label={'Level ' + (i + 1) + ' title'} value={l.title || ''} onChange={e => setLevels(p => p.map((r, j) => j === i ? {
        ...r,
        title: e.target.value
      } : r))} /><Stack direction="row"><IconButton title="Move approver up" disabled={!i} onClick={() => move(i, i - 1)}><ArrowUpward /></IconButton><IconButton title="Move approver down" disabled={i === levels.length - 1} onClick={() => move(i, i + 1)}><ArrowDownward /></IconButton><IconButton title="Remove approver" onClick={() => setLevels(p => p.filter((_, j) => j !== i))}><Delete /></IconButton></Stack></Box>)}<Stack direction="row" gap={1}><Button startIcon={<Add />} disabled={levels.length >= 15} onClick={() => setLevels(p => [...p, {
        person: null,
        title: ''
      }])}>Add approval level</Button><Button variant="contained" type="submit" disabled={busy}>Save workflow</Button></Stack></Stack>;
});
function Workflows() {
  const [rows, setRows] = useState([]),
    [record, setRecord] = useState(undefined),
    [selected, setSelected] = useState([]),
    {
      run,
      busy,
      notify,
      feedback
    } = useWork();
  const load = useCallback(async () => {
    setRows(await api('/workflows'));
    setSelected([]);
  }, []);
  useEffect(() => {
    run(load);
  }, [run, load]);
  const cols = useMemo(() => [{
    field: 'edit',
    headerName: 'Edit',
    width: 60,
    renderCell: p => <IconButton title="Edit resignation workflow" onClick={() => setRecord(p.row)}><Edit /></IconButton>
  }, ...['name', 'roles', 'institution', 'department', 'active'].map(field => ({
    field,
    headerName: field,
    minWidth: 150,
    flex: 1
  })), {
    field: 'levels',
    headerName: 'Approval levels after manager',
    minWidth: 320,
    flex: 2,
    renderCell: p => <Typography>{p.row.levels.map((l, i) => i + 1 + '. ' + l.title + ' - ' + l.name).join('; ')}</Typography>
  }], []);
  return <Stack spacing={2}>{feedback}<Stack direction="row" gap={1}><Button variant="contained" startIcon={<Add />} onClick={() => setRecord(null)}>New workflow</Button><Button color="error" startIcon={<Delete />} disabled={busy || !selected.length} onClick={() => {
        if (window.confirm('Delete unused workflows?')) run(async () => {
          const r = await api('/workflows/delete', {
            ids: selected
          });
          await load();
          notify(r.message);
        });
      }}>Delete selected</Button></Stack><Table rows={rows} columns={cols} selected={selected} onSelect={setSelected} /><Dialog open={record !== undefined} fullWidth maxWidth="md" onClose={() => !busy && setRecord(undefined)}><CloseTitle busy={busy} onClose={() => setRecord(undefined)}>Resignation approval workflow</CloseTitle><DialogContent sx={{
        pt: '12px !important'
      }}>{record !== undefined && <WorkflowEditor key={record?._id || 'new'} record={record || {}} busy={busy} onSave={b => run(async () => {
          const r = await api('/workflow', b);
          setRecord(undefined);
          await load();
          notify(r.message);
        })} />}</DialogContent></Dialog></Stack>;
}
const requestColumns = (open, edit, select) => [{
  field: 'action',
  headerName: select ? 'Select' : 'Details',
  width: 80,
  renderCell: p => <IconButton title={select ? 'Select resignation' : 'Open resignation'} onClick={() => open(select ? p.row : p.row._id)}><Visibility /></IconButton>
}, ...(edit ? [{
  field: 'edit',
  headerName: 'Edit',
  width: 60,
  renderCell: p => p.row.status === 'Rejected' ? <IconButton title="Edit rejected resignation" onClick={() => edit(p.row)}><Edit /></IconButton> : null
}] : []), ...['employee', 'employeeemail', 'department', 'designation', 'role', 'institution', 'resignationdate', 'lastworkingdate', 'status', 'stage', 'workflowname'].map(field => ({
  field,
  headerName: labels[field],
  minWidth: 160,
  flex: 1
}))];
export const ApprovalEditor = memo(function ApprovalEditor({
  record,
  onSave,
  busy,
  view
}) {
  const [form, setForm] = useState({
      resignationdate: record.resignationdate,
      lastworkingdate: record.lastworkingdate,
      text: '',
      documents: []
    }),
    [uploading, setUploading] = useState(false),
    [error, setError] = useState('');
  const save = decision => {
    if (!form.resignationdate || !form.lastworkingdate || form.resignationdate > form.lastworkingdate) {
      setError('Last working date must not precede resignation date');
      return;
    }
    onSave({
      ...form,
      decision
    });
  };
  return <Stack spacing={2}>{error && <Alert severity="error">{error}</Alert>}<Typography variant="h6">Review and adjust dates</Typography><Stack direction={{
      xs: 'column',
      sm: 'row'
    }} gap={2}>{['resignationdate', 'lastworkingdate'].map(f => <TextField key={f} fullWidth label={labels[f]} type="date" InputLabelProps={{
        shrink: true
      }} value={form[f]} onChange={e => setForm(p => ({
        ...p,
        [f]: e.target.value
      }))} />)}</Stack><TextField label="Approval comments" multiline minRows={3} value={form.text} onChange={e => setForm(p => ({
      ...p,
      text: e.target.value
    }))} /><Files view={view} value={form.documents} onChange={documents => setForm(p => ({
      ...p,
      documents
    }))} onBusy={setUploading} /><Stack direction="row" gap={1}><Button variant="contained" disabled={busy || uploading} onClick={() => save('Approved')}>Approve</Button><Button color="error" variant="outlined" disabled={busy || uploading || (!form.text.trim() && !form.documents.length)} onClick={() => save('Rejected')}>Reject</Button></Stack></Stack>;
});
function Detail({
  id,
  view,
  onClose,
  onChanged
}) {
  const [data, setData] = useState(null),
    {
      run,
      busy,
      notify,
      feedback
    } = useWork();
  const load = useCallback(async () => setData(await api('/requests/' + id + '?view=' + view)), [id, view]);
  useEffect(() => {
    run(load);
  }, [run, load]);
  return <Dialog open fullWidth maxWidth="md" onClose={() => !busy && onClose()}><CloseTitle busy={busy} onClose={onClose}>Resignation details</CloseTitle><DialogContent><Stack spacing={2}>{feedback}{data && <><Typography variant="h6">{data.row.employee} - {data.row.employeeemail}</Typography><Chip label={data.row.status + ' / ' + data.row.stage} sx={{
            alignSelf: 'flex-start'
          }} /><Typography>Resignation: {data.row.resignationdate}<br />Last working date: {data.row.lastworkingdate}<br />Originally proposed: {data.row.proposedlastworkingdate}</Typography><Typography sx={{
            whiteSpace: 'pre-wrap',
            overflowWrap: 'anywhere'
          }}>{data.row.comments}</Typography><Files readOnly value={data.row.documents} />{data.row.levels.map((l, i) => <Typography key={i}>Level {i + 1}: {l.title} - {l.name} {data.row.status === 'Pending' && data.row.step === i ? '(Current)' : ''}</Typography>)}{data.row.history.map((h, i) => <Box key={i} sx={{
            borderBottom: '1px solid #ddd',
            pb: 1
          }}><Typography fontWeight={600}>{h.event} {h.decision || ''} - {h.actor} | {date(h.date)}</Typography><Typography sx={{
              whiteSpace: 'pre-wrap'
            }}>{h.text}</Typography>{h.snapshot?.before && <Typography variant="body2">Date changes: {h.snapshot.before.resignationdate} / {h.snapshot.before.lastworkingdate} to {h.snapshot.after.resignationdate} / {h.snapshot.after.lastworkingdate}</Typography>}<Files readOnly value={h.documents} /></Box>)}{data.canreview && <ApprovalEditor key={data.row.revision} record={data.row} view={view} busy={busy} onSave={b => run(async () => {
            const r = await api('/requests/' + id + '/review', {
              ...b,
              view,
              revision: data.row.revision
            });
            await load();
            await onChanged();
            notify(r.message);
          })} />}</>}</Stack></DialogContent></Dialog>;
}
function Applications({
  view
}) {
  const own = view === 'self',
    [data, setData] = useState({
      rows: [],
      employee: {},
      total: 0
    }),
    [tab, setTab] = useState('Pending'),
    [options, setOptions] = useState({}),
    [query, setQuery] = useState(null),
    [page, setPage] = useState(0),
    [record, setRecord] = useState(undefined),
    [detail, setDetail] = useState(null),
    {
      run,
      busy,
      notify,
      feedback
    } = useWork();
  const load = useCallback(async (q = {}, p = 0, t = 'Pending') => {
    if (own) setData(await api('/mine'));else {
      setData(await api('/search', {
        ...q,
        view,
        page: p,
        tab: t
      }));
      setQuery(q);
      setPage(p);
    }
  }, [own, view]);
  useEffect(() => {
    if (own) run(() => load());else run(async () => setOptions(await api('/options?view=' + view)));
  }, [own, view, run, load]);
  const cols = useMemo(() => requestColumns(setDetail, own ? setRecord : null), [own]),
    rows = own ? data.rows.filter(r => r.status === tab) : data.rows;
  return <Stack spacing={2}>{feedback}{own ? <><Typography>{data.employee.name} | {data.employee.email} | {data.employee.department}</Typography><Button variant="contained" startIcon={<Add />} disabled={busy || data.rows.some(r => ['Pending', 'Approved'].includes(r.status))} onClick={() => setRecord(null)}>Submit resignation</Button></> : <DynamicFilters options={options} busy={busy} onLoad={q => run(() => load(q, 0, tab))} />}<Tabs value={tab} onChange={(_, t) => {
      setTab(t);
      if (!own && query) run(() => load(query, 0, t));
    }}>{['Pending', 'Approved', 'Rejected'].map(t => <Tab key={t} value={t} label={t} />)}</Tabs><Table rows={rows} columns={cols} {...!own ? {
      rowCount: data.total,
      paginationMode: 'server',
      paginationModel: {
        page,
        pageSize: 25
      },
      pageSizeOptions: [25],
      onPaginationModelChange: p => run(() => load(query, p.page, tab))
    } : {}} /><Dialog open={record !== undefined} fullWidth maxWidth="md" onClose={() => !busy && setRecord(undefined)}><CloseTitle busy={busy} onClose={() => setRecord(undefined)}>Employee resignation</CloseTitle><DialogContent sx={{
        pt: '12px !important'
      }}>{record !== undefined && <ResignationEditor key={record?._id || 'new'} record={record || {}} busy={busy} onSave={b => run(async () => {
          const r = await api('/submit', b);
          setRecord(undefined);
          setTab('Pending');
          await load();
          notify(r.message);
        })} />}</DialogContent></Dialog>{detail && <Detail id={detail} view={view} onClose={() => setDetail(null)} onChanged={() => load(query || {}, page, tab)} />}</Stack>;
}
const ledgerColumns = [...['paymentdate', 'employee', 'empid', 'paymenttype', 'item', 'description', 'amount', 'entrykind', 'status1', 'paymentmode', 'referencenumber', 'bank'].map(field => ({
  field,
  headerName: labels[field] || 'Date',
  minWidth: field === 'description' ? 280 : 155,
  flex: 1,
  ...(field === 'amount' ? {
    valueFormatter: p => money(p.value)
  } : {})
})), {
  field: 'settlementimpact',
  headerName: 'Open settlement impact',
  width: 190,
  valueFormatter: p => money(p.value)
}];
const Balance = memo(function Balance({
  summary
}) {
  return <Box sx={{
    display: 'grid',
    gridTemplateColumns: {
      xs: 'repeat(2,minmax(0,1fr))',
      md: 'repeat(4,minmax(0,1fr))'
    },
    gap: 2
  }}>{[['Accruals / due', summary.accruals], ['Deductions / payments', summary.deductionsAndPayments], ['Closed legacy payments', summary.legacyPaid], ['Open balance', summary.balance]].map(([label, value], i) => <Card key={label} sx={{
      borderRadius: '8px',
      borderTop: '4px solid ' + ['#168174', '#b37b05', '#536cb0', '#ad4767'][i],
      boxShadow: '0 3px 12px #0001'
    }}><CardContent><Typography color="text.secondary">{label}</Typography><Typography variant="h6">{money(value)}</Typography></CardContent></Card>)}</Box>;
});
export const SalaryEditor = memo(function SalaryEditor({
  data,
  onChanged
}) {
  const [from, setFrom] = useState(data.salaryfrom),
    [structure, setStructure] = useState(data.structureOptions[0] || null),
    [selected, setSelected] = useState([]),
    [plan, setPlan] = useState(null),
    [valid, setValid] = useState(false),
    [reviewed, setReviewed] = useState(false),
    {
      run,
      busy,
      notify,
      feedback
    } = useWork();
  const cols = useMemo(() => ['paymentdate', 'month', 'year', 'item', 'amount', 'referencenumber'].map(field => ({
    field,
    headerName: labels[field] || field,
    minWidth: 150,
    flex: 1
  })), []);
  return <Stack spacing={2}>{feedback}<Typography variant="h6">Populate salary till approved last working date</Typography><Alert severity="info">Calendar-day proration. Review the start date and select any salary payments already made for this period as offsets. Closed historical payments are not fresh dues. Posting the same or overlapping salary period again is blocked.</Alert><Stack direction={{
      xs: 'column',
      sm: 'row'
    }} gap={2}><TextField label="Salary from" type="date" value={from} InputLabelProps={{
        shrink: true
      }} onChange={e => {
        setFrom(e.target.value);
        setPlan(null);
        setSelected([]);
        setValid(false);
      }} /><TextField label="Salary to (approved)" value={data.row.lastworkingdate} InputProps={{
        readOnly: true
      }} /><Choice label="Salary structure" options={data.structureOptions} value={structure} onChange={v => {
        setStructure(v);
        setPlan(null);
        setSelected([]);
        setValid(false);
      }} /></Stack><Button disabled={busy || !from || !structure} variant="outlined" onClick={() => run(async () => {
      setPlan(await api('/requests/' + data.row._id + '/salary-preview', {
        from,
        structurekey: structure._id,
        offsetids: selected
      }));
      setValid(true);
      setReviewed(false);
    })}>Calculate salary preview</Button>{plan && <><Typography>Calculated salary: {money(plan.gross)} | Selected already-paid offsets: {money(plan.paid)} | Net ledger accrual: {money(plan.amount)}</Typography><Table rows={plan.components.map(r => ({
        ...r,
        _id: r.key
      }))} columns={['period', 'component', 'type', 'monthlyamount', 'days', 'daysinmonth', 'amount'].map(field => ({
        field,
        headerName: field,
        minWidth: 140,
        flex: 1
      }))} /><Typography fontWeight={600}>Select already-paid salary entries to offset</Typography><Table rows={plan.offsets} columns={cols} selected={selected} onSelect={v => {
        setSelected(v);
        setValid(false);
        setReviewed(false);
      }} />{!valid && <Alert severity="warning">Recalculate the preview after changing payment offsets.</Alert>}<FormControlLabel control={<Checkbox checked={reviewed} onChange={e => setReviewed(e.target.checked)} />} label="I reviewed the salary period, component amounts and previous payment offsets" /><Button variant="contained" disabled={busy || !valid || !reviewed} onClick={() => {
        if (window.confirm('Populate the reviewed net salary amount in the employee ledger?')) run(async () => {
          const r = await api('/requests/' + data.row._id + '/populate-salary', {
            from,
            structurekey: structure._id,
            offsetids: selected,
            hash: plan.hash,
            reviewedpayments: reviewed
          });
          await onChanged();
          setPlan(null);
          notify(r.message);
        });
      }}>Populate salary ledger</Button></>}</Stack>;
});
export function ExpenseStep({
  id,
  onChanged
}) {
  const sequence = useRef(0);
  const [data, setData] = useState({
      rows: [],
      hash: ''
    }),
    [selected, setSelected] = useState([]),
    {
      run,
      busy,
      notify,
      feedback
    } = useWork();
  const load = useCallback(async () => {
    const ticket = ++sequence.current;
    const result = await api('/requests/' + id + '/expenses');
    if (ticket === sequence.current) { setData(result); setSelected([]); }
  }, [id]);
  useEffect(() => {
    run(load);
    return () => { sequence.current++; };
  }, [run, load]);
  const columns = useMemo(() => [{
    field: 'submissiondate',
    headerName: 'Submitted',
    width: 180,
    valueFormatter: p => date(p.value)
  }, ...['status', 'totalamount', 'approvedsettlementamount', 'eligibility'].map(field => ({
    field,
    headerName: {
      status: 'Approval status',
      totalamount: 'Claim amount',
      approvedsettlementamount: 'Approved unpaid amount',
      eligibility: 'Settlement eligibility'
    }[field],
    minWidth: 180,
    flex: 1
  })), {
    field: 'comments',
    headerName: 'Comments',
    minWidth: 220,
    flex: 1
  }], []);
  return <Stack spacing={2}>{feedback}<Alert severity="info">Only finally approved and unpaid expenses can be selected. Pending/rejected claims are shown for review only. Payroll-linked expenses are blocked if paid or already included in a salary payment sheet; eligible unpaid payroll copies are zeroed and audited when transferred to prevent duplicate reimbursement.</Alert><Table rows={data.rows} columns={columns} selected={selected} onSelect={setSelected} loading={busy} isRowSelectable={p => !busy && p.row.eligible} /><Stack direction="row" gap={1}><Button disabled={busy} onClick={() => run(load)}>Reload expenses</Button><Button variant="contained" disabled={busy || !selected.length} onClick={() => {
        if (window.confirm('Transfer selected approved unpaid expenses to the employee ledger?')) run(async () => {
          const r = await api('/requests/' + id + '/populate-expenses', {
            ids: selected,
            hash: data.hash
          });
          await load();
          await onChanged();
          notify(r.message);
        });
      }}>Populate approved expenses</Button></Stack></Stack>;
}
export const PaymentEditor = memo(function PaymentEditor({
  data,
  onChanged
}) {
  const [form, setForm] = useState({
      amount: Math.max(0, data.summary.balance).toFixed(2),
      mode: 'NEFT',
      reference: '',
      paymentdate: today(),
      bank: '',
      comments: '',
      denominations: []
    }),
    [key] = useState(() => crypto.randomUUID()),
    [confirm, setConfirm] = useState(false),
    [error, setError] = useState(''),
    {
      run,
      busy,
      feedback
    } = useWork();
  const cashTotal = Math.round(form.denominations.reduce((s, r) => s + (Number(r.denomination) || 0) * (Number(r.notes) || 0), 0) * 100) / 100,
    amount = form.mode === 'Cash' ? cashTotal : Number(form.amount),
    change = (field, value) => setForm(p => ({
      ...p,
      [field]: value
    }));
  return <Stack spacing={2}>{feedback}{error && <Alert severity="error">{error}</Alert>}<Balance summary={data.summary} /><Box sx={{
      display: 'grid',
      gridTemplateColumns: {
        xs: '1fr',
        md: 'repeat(3,minmax(0,1fr))'
      },
      gap: 2
    }}><Choice label="Payment mode" options={['NEFT', 'RTGS', 'IMPS', 'UPI', 'Cheque', 'Cash']} value={form.mode} onChange={v => change('mode', v || 'NEFT')} /><TextField label="Final payment amount" type="number" inputProps={{
        min: 0,
        step: '0.01'
      }} value={form.mode === 'Cash' ? cashTotal : form.amount} InputProps={{
        readOnly: form.mode === 'Cash'
      }} onChange={e => change('amount', e.target.value)} /><TextField label="Payment date" type="date" InputLabelProps={{
        shrink: true
      }} value={form.paymentdate} onChange={e => change('paymentdate', e.target.value)} /><TextField label="Bank" value={form.bank} disabled={form.mode === 'Cash'} onChange={e => change('bank', e.target.value)} /><TextField label="Payment / cheque reference" value={form.reference} onChange={e => change('reference', e.target.value)} /></Box>{form.mode === 'Cash' && <Stack spacing={1}>{form.denominations.map((r, i) => <Stack key={i} direction="row" gap={1} alignItems="center"><TextField label={'Denomination ' + (i + 1)} type="number" value={r.denomination} onChange={e => change('denominations', form.denominations.map((v, j) => i === j ? {
          ...v,
          denomination: e.target.value
        } : v))} /><TextField label={'Number of notes ' + (i + 1)} type="number" value={r.notes} onChange={e => change('denominations', form.denominations.map((v, j) => i === j ? {
          ...v,
          notes: e.target.value
        } : v))} /><Typography>{money((Number(r.denomination) || 0) * (Number(r.notes) || 0))}</Typography><IconButton title="Remove denomination" onClick={() => change('denominations', form.denominations.filter((_, j) => i !== j))}><Delete /></IconButton></Stack>)}<Button startIcon={<Add />} onClick={() => change('denominations', [...form.denominations, {
        denomination: '',
        notes: ''
      }])}>Add denomination</Button><Typography>Cash total: {money(cashTotal)}</Typography></Stack>}<TextField label="Settlement comments" multiline minRows={2} value={form.comments} onChange={e => change('comments', e.target.value)} /><Button variant="contained" disabled={busy || data.summary.balance <= 0} onClick={() => {
      if (!(amount > 0) || amount > data.summary.balance || !form.paymentdate || (form.mode !== 'Cash' && (!form.bank.trim() || !form.reference.trim()))) {
        setError('Enter a positive amount within the outstanding balance, payment date and bank/reference for non-cash payments');
        return;
      }
      setConfirm(true);
    }}>Review settlement payment</Button>{data.summary.balance <= 0 && <Alert severity="info">There is no positive amount due for payment. Review the ledger if salary or expense accruals are still missing.</Alert>}<Dialog open={confirm} fullWidth maxWidth="sm" onClose={() => !busy && setConfirm(false)}><CloseTitle busy={busy} onClose={() => setConfirm(false)}>Confirm settlement payment</CloseTitle><DialogContent><Stack spacing={2}><Typography>{data.employee.name} - {data.employee.email}</Typography><Typography>Pay {money(amount)} by {form.mode} on {form.paymentdate}. Ledger entry: {money(-amount)} with narration “Settlement amount paid”.</Typography><Typography>Remaining balance: {money(data.summary.balance - amount)}</Typography><Button variant="contained" disabled={busy} onClick={() => run(async () => {
            const r = await api('/requests/' + data.row._id + '/payment', {
              ...form,
              amount,
              requestkey: key,
              ledgerhash: data.ledgerhash
            });
            setConfirm(false);
            await onChanged(r.message);
          })}>Confirm and record payment</Button></Stack></DialogContent></Dialog></Stack>;
});
function SettlementWizard() {
  const [options, setOptions] = useState({}),
    [results, setResults] = useState({
      rows: [],
      total: 0
    }),
    [query, setQuery] = useState(null),
    [page, setPage] = useState(0),
    [step, setStep] = useState(0),
    [id, setId] = useState(null),
    [data, setData] = useState(null),
    {
      run,
      busy,
      notify,
      feedback
    } = useWork();
  useEffect(() => {
    run(async () => setOptions(await api('/options?view=settlement')));
  }, [run]);
  const load = useCallback(async (q, p = 0) => {
    setResults(await api('/search', {
      ...q,
      view: 'settlement',
      page: p
    }));
    setQuery(q);
    setPage(p);
  }, []);
  const select = useCallback(r => {
    run(async () => {
      const value = await api('/requests/' + r._id + '/settlement');
      setData(value);
      setId(r._id);
      setStep(1);
    });
  }, [run]);
  const cols = useMemo(() => requestColumns(select, null, true), [select]),
    reload = useCallback(async message => {
      if (id) setData(await api('/requests/' + id + '/settlement'));
      if (typeof message === 'string') notify(message);
    }, [id, notify]);
  const letter = type => {
    const w = window.open('', '_blank');
    run(async () => {
      try {
        const d = await api('/requests/' + id + '/letter?view=settlement&type=' + type);
        preview(letterHtml(d), type + ' letter', w);
      } catch (e) {
        w?.close();
        throw e;
      }
    });
  };
  return <Stack spacing={3}>{feedback}<Stepper activeStep={step} alternativeLabel sx={{
      '& .MuiStepLabel-label': {
        fontSize: 12
      }
    }}>{['Select resignation', 'Employee ledger / salary', 'Approved unpaid expenses', 'Payment / letters'].map(s => <Step key={s}><StepLabel>{s}</StepLabel></Step>)}</Stepper>{step === 0 ? <><DynamicFilters options={options} onLoad={q => run(() => load(q))} busy={busy} />{query && <Table rows={results.rows} columns={cols} rowCount={results.total} paginationMode="server" paginationModel={{
        page,
        pageSize: 25
      }} pageSizeOptions={[25]} onPaginationModelChange={p => run(() => load(query, p.page))} />}</> : data && <><Typography variant="h6">{data.employee.name} | {data.employee.email} | Approved last working date: {data.row.lastworkingdate}</Typography>{step === 1 && <><Balance summary={data.summary} />{data.warnings.map((w, i) => <Alert key={i} severity="warning">{w}</Alert>)}<Table rows={data.ledger} columns={ledgerColumns} /><SalaryEditor key={id} data={data} onChanged={reload} /></>}{step === 2 && <ExpenseStep key={id} id={id} onChanged={reload} />} {step === 3 && <><PaymentEditor key={data.settlement?.revision || 0} data={data} onChanged={reload} /><Typography variant="h6">Payments recorded</Typography><Table rows={data.payments} columns={['paymentdate', 'amount', 'mode', 'reference', 'bank', 'balanceafter', 'actor'].map(field => ({
          field,
          headerName: field,
          minWidth: 150,
          flex: 1
        }))} /><Typography variant="h6">Settlement audit history</Typography>{(data.settlement?.history || []).map((h, i) => <Typography key={i}>{h.event} - {h.actor} | {date(h.date)}</Typography>)}<Stack direction="row" gap={1} flexWrap="wrap"><Button startIcon={<Print />} disabled={busy} onClick={() => letter('Relieving')}>Relieving letter preview</Button><Button startIcon={<Print />} disabled={busy} onClick={() => letter('Experience')}>Experience letter preview</Button></Stack></>}<Stack direction="row" gap={1}><Button disabled={busy} onClick={() => setStep(s => Math.max(0, s - 1))}>Back</Button>{step < 3 && <Button variant="contained" disabled={busy} onClick={() => setStep(s => s + 1)}>Next</Button>}<Button disabled={busy} onClick={() => run(reload)}>Refresh ledger / balance</Button></Stack></>}</Stack>;
}
export default function HrResignationPage({
  page
}) {
  return <MenuPageShell title={titles[page]}><Box sx={{
      p: {
        xs: 2,
        md: 3
      },
      minWidth: 0,
      overflowX: 'clip'
    }}>{page === 'workflow' ? <Workflows /> : page === 'settlement' ? <SettlementWizard /> : <Applications key={page} view={page} />}</Box></MenuPageShell>;
}
