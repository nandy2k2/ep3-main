import {UiTemplate} from '../localization/Localized';
/* localized dynamic presentation */
/* localized report labels */
/* localized dynamic props */
import Localized, {UiText} from '../localization/Localized';
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Accordion, AccordionDetails, AccordionSummary, Alert, Autocomplete, Box, Button, Checkbox, Chip, CircularProgress, Dialog, DialogContent, DialogTitle, FormControlLabel, Grid, IconButton, InputAdornment, LinearProgress, Paper, Snackbar, Stack, Step, StepButton, Stepper, Tab, Tabs, TextField, Typography } from "@mui/material";
import { Add, Close, Delete, Download, Edit, Save, UploadFile, Visibility, VisibilityOff, Forum, Assignment, NoteAdd, ExpandMore, Email, Phone, Person, Groups, School, Info } from "@mui/icons-material";
import Crm2Interactions from "./Crm2Interactions";
import { creationModeField } from './crm2CreationMode';
import LeadPhotoAvatar from './LeadPhotoAvatar';
import Crm2CampaignHistory from './Crm2CampaignHistory';
import { LeadInputHistory } from './Crm2MailPages';
import Crm2Applications from './Crm2Applications';
import { useCrm2Dashboard } from './Crm2DashboardContext';
import AiImageFieldExtractor from "./AiImageFieldExtractor";
import Crm2Education from "./Crm2Education";
import Crm2ProgramsInterested from './Crm2ProgramsInterested';
import { Crm2LeadRecords } from './Crm2LeadRecords';
import { LeadBulkActionDialog } from "./Crm2ProgramPages";
import { DataGrid, GridToolbar } from "@mui/x-data-grid";
import * as XLSX from "xlsx";
import MenuPageShell from "./MenuPageShell";
import global1 from "./global1";
import ep1 from "../api/ep1";
import { PartnerReportContent } from './Crm2PartnerPaymentPages';

const root = "/api/v2/crm2";
export const crm2Masters = { utmsource:"UTM Source", source: "Source", pipeline: "Pipeline", type: "Type", category: "CRM category", leadrating: "Lead rating", leadgroup: "Lead group", case: "Case", distributiontype: "Distribution type", mediumofinstruction: "Medium of Instruction", quota: "Quota", document: "Document", admissionoffice: "Admission office", interactionmode: "Interaction mode", agent: "Agent", publisher: 'Publisher' };
export const crmMasterFields = { category: "crmcategory", mediumofinstruction: "Mediumofinstruction", agent: "agentname" };
const agentFields = ["name", "email", "phone", "pan", "gst", "address", "state", "country", "status", "order"];
const publisherFields = ['name','email','status','order'];
const admissionOfficeFields = ['name','description','address','country','state','city','pincode','latitude','longitude','status','order'];
export const crmDetailMasters = ["utmsource","source", "pipeline", "leadgroup", "type", "category", "leadrating", "case", "distributiontype"];
export const orderFamilyFields = items => [...items].sort((a, b) => {
  const rank = field => ({ country: 0, state: 1, city: 2 }[field] ?? 3);
  return rank(a.field) - rank(b.field);
});
const label = value => ({ academicyear: "Academic year", admissionyear: "Admission year", regno: "Registration No", counsellorname: "Counsellor name", counselloremail: "Counsellor email", customFields: "Custom fields (JSON)", dob: "Date of birth", birthdate: "Birth date", fathername: "Father's name", mothername: "Mother's name", leadrating: "Lead rating", leadgroup: "Lead group", distributiontype: "Distribution type" }[value] || value.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, v => v.toUpperCase()));
const scope = () => ({ colid: global1.colid, user: global1.user || global1.email });
export const leadStages = ['Identity', 'Family & Address', 'CRM Details', 'Education & Work', 'Additional Details', 'Subjectwise Education', 'Documents', 'Programs interested', 'Applications', 'Interactions', 'Lead tasks', 'Lead notes'];
const leadSections = leadStages.slice(7);
export const leadStageTime = value => value && !Number.isNaN(new Date(value).getTime()) ? new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(new Date(value)) : '';
const messageOf = err => err.response?.data?.message || err.message;
const dateInput = value => value ? String(value).slice(0, 10) : "";
const gridSlots = { toolbar: GridToolbar };
const rowId = row => row._id;
export const fieldLabel = field => ({ followupdate: "Follow-up date", samestate: "Same state", isdisabled: "Disabled", Mediumofinstruction: "Medium of Instruction", crmcategory: "CRM category", agentname: "Agent name", agentemail: "Agent email", admissionstatus: "Admission status", admissionoffice: "Admission office", admissionofficeid: "Admission office ID", campusvisitdate: "Campus visit date", campuscounsellor: "Campus counsellor", campuscounseloremail: "Campus counsellor email" }[field] || (/^(10th|12th)/.test(field) ? field.replace(/^(10th|12th)/, "$1 ").replace("passingyear", "passing year") : label(field)));
const bulkActions = { pipeline: "Change pipeline stage", type: "Change type", source: "Change source", counselloremail: "Assign counsellor", telecalleremail: "Assign telecaller", admissionstatus: "Change admission status", active: "Change Active" };
const Crm2ResultsGrid = React.memo(DataGrid);
Crm2ResultsGrid.displayName = "Crm2ResultsGrid";

function useStableEvent(handler) {
  const ref = useRef(handler);
  useEffect(() => { ref.current = handler; }, [handler]);
  return useCallback((...args) => ref.current(...args), []);
}

export function RemoteChoice({ title, endpoint, field, value, onChange, onAdd, freeSolo = false, refresh = 0, params = {}, disabled = false }) {
  const dashboard = useCrm2Dashboard();
  const paramsKey = JSON.stringify(params);
  const [open, setOpen] = useState(false), [search, setSearch] = useState("");
  const [options, setOptions] = useState([]), [busy, setBusy] = useState(false), [error, setError] = useState("");
  useEffect(() => {
    setOptions([]);
    if (!open || disabled) return;
    const controller = new AbortController(); setBusy(true); setError("");
    const timer = setTimeout(async () => {
      try {
        const res = await ep1.get(`${root}${endpoint}`, { params: { ...scope(), ...JSON.parse(paramsKey), ...(dashboard ? { dashboardyear: dashboard.academicyear, leadmode: 'my', token: global1.token } : {}), field, search, limit: 30, ...(endpoint.startsWith("/masters/") ? { status: "Active" } : {}) }, signal: controller.signal });
        if (!controller.signal.aborted) setOptions(res.data.data || []);
      } catch (err) { if (!controller.signal.aborted) setError(messageOf(err)); }
      finally { if (!controller.signal.aborted) setBusy(false); }
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [open, endpoint, field, search, refresh, paramsKey, disabled, dashboard]);
  const optionLabel = item => typeof item === "string" ? item : item.__add ? item.name : item.email ? `${item.name || ""} — ${item.email}` : item.name || "";
  return <Autocomplete disabled={disabled} freeSolo={freeSolo} open={open && !disabled} onOpen={() => setOpen(true)} onClose={() => setOpen(false)}
    value={value || null} options={onAdd ? [{ __add: true, name: `+ Add ${title}` }, ...options] : options} loading={busy}
    filterOptions={items => items} getOptionLabel={optionLabel}
    isOptionEqualToValue={(a, b) => typeof a === "string" || typeof b === "string" ? optionLabel(a) === optionLabel(b) : (a._id && a._id === b._id) || (a.email && a.email === b.email) || a.name === b.name}
    onInputChange={(_, text, reason) => { if (reason === "input") { setSearch(text); if (freeSolo) onChange(text); } if (reason === "clear") setSearch(""); }}
    onChange={(_, selected) => { if (selected?.__add) { setOpen(false); onAdd(); } else onChange(selected); }}
    renderInput={params => <Localized  fields={["label"]} element={<TextField {...params} size="small" label={title} error={Boolean(error)} helperText={error} InputProps={{ ...params.InputProps, endAdornment: <>{busy && <CircularProgress size={16} />}{params.InputProps.endAdornment}</> }} />}/>} />;
}

export function FileUpload({ title, kind = "document", onUploaded, onActivity, disabled = false }) {
  const [progress, setProgress] = useState(null), [error, setError] = useState("");
  const upload = async event => {
    const file = event.target.files?.[0]; event.target.value = ""; if (!file) return;
    if (file.size > 25 * 1024 * 1024) { setError("Maximum file size is 25 MB"); return; }
    setProgress(0); setError(""); onActivity(1);
    try {
      const body = new FormData(); body.append("file", file); body.append("colid", global1.colid); body.append("kind", kind);
      const result = await ep1.post(`${root}/upload`, body, { onUploadProgress: event => { if (event.total) setProgress(Math.min(99, Math.round(event.loaded * 100 / event.total))); } });
      setProgress(100); onUploaded(result.data);
    } catch (err) { setError(messageOf(err)); }
    finally { onActivity(-1); setProgress(null); }
  };
  return <Stack spacing={1}>
    <Button component="label" disabled={disabled || progress !== null} startIcon={progress !== null ? <CircularProgress size={16} /> : <UploadFile />}>{title}<input hidden type="file" accept={kind === "photo" ? "image/jpeg,image/png,image/webp,image/gif" : undefined} onChange={upload} /></Button>
    {progress !== null && <><LinearProgress variant="determinate" value={progress} /><Typography variant="caption">{progress}<UiText text="% uploaded "/><UiText text={progress === 99 ? " - saving to AWS" : ""}/></Typography></>}
    {error && <Alert severity="error"><UiText text={error}/></Alert>}
  </Stack>;
}

function PasswordInput({ value, onChange }) {
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState("");
  const generate = () => {
    if (!window.crypto?.getRandomValues) { setError("Secure password generation is unavailable in this browser. Enter a password manually."); return; }
    setError("");
    const values = new Uint8Array(16); window.crypto.getRandomValues(values);
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%";
    onChange("Aa7!" + Array.from(values, value => alphabet[value % alphabet.length]).join(""));
    setVisible(true);
  };
  return <Stack spacing={1}><TextField size="small" fullWidth type={visible ? "text" : "password"} autoComplete="new-password" label={<UiText text="Password (write-only, optional)"/>}  value={value || ""} onChange={e => onChange(e.target.value)} InputProps={{ endAdornment: <InputAdornment position="end"><Localized  fields={["title"]} element={<IconButton title={visible ? "Hide password" : "Show password"} onClick={() => setVisible(v => !v)}>{visible ? <VisibilityOff /> : <Visibility />}</IconButton>}/></InputAdornment> }} /><Button onClick={generate}><UiText text="Generate password"/></Button>{error && <Alert severity="error"><UiText text={error}/></Alert>}</Stack>;
}

export const LeadOverviewPanel = React.memo(function LeadOverviewPanel({ lead, onSection }) {
  const [historyOpen, setHistoryOpen] = useState(false);
  const [campaignOpen, setCampaignOpen] = useState(false);
  if (!lead?._id) return null;
  const programs = (lead.programsinterested || []).map(row => row.programcode ? `${row.program || row.programcode} (${row.programcode})` : row.program).filter(Boolean);
  const created = lead.dateadded || lead.createdAt;
  const leadNumber = String(lead._id).slice(-6).toUpperCase();
  const sectionSx = { minWidth: 210, px: 2.25, py: 0.5, borderLeft: { xs: 0, md: '1px solid' }, borderColor: 'divider' };
  const actionButtonSx = { minWidth: 0, px: 1.25, borderColor: 'primary.light' };
  return <Paper variant="outlined" sx={{ p: 2.5, borderStyle: 'dashed', borderRadius: 2, overflowX: 'auto' }}>
    <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2, minWidth: 1080 }}>
      <Typography variant="h6" sx={{ fontWeight: 800 }}><UiText text="Lead #"/>{leadNumber}</Typography>
      <Button onClick={() => setHistoryOpen(true)}><UiText text="Lead history"/></Button>
      <Button onClick={() => setCampaignOpen(true)}><UiText text="Campaign history and response"/></Button>
      <Dialog open={campaignOpen} onClose={() => setCampaignOpen(false)} fullWidth maxWidth="lg"><DialogTitle><UiText text="Campaign history and response"/><Button onClick={() => setCampaignOpen(false)} sx={{ float: 'right' }}><UiText text="Close"/></Button></DialogTitle><DialogContent>{campaignOpen && <Crm2CampaignHistory leadId={lead._id} />}</DialogContent></Dialog>
      <Dialog open={historyOpen} onClose={() => setHistoryOpen(false)} fullWidth maxWidth="lg"><DialogTitle><UiText text="Lead history"/><Button onClick={() => setHistoryOpen(false)} sx={{ float: 'right' }}><UiText text="Close"/></Button></DialogTitle><DialogContent><LeadInputHistory lead={lead} /></DialogContent></Dialog>
      <Typography variant="body2" color="text.secondary"><UiText text="Quick actions and lead summary"/></Typography>
    </Stack>
    <Box sx={{ display: 'grid', gridTemplateColumns: '1.15fr 1.2fr 1.2fr 1.3fr 1.25fr 1.15fr', minWidth: 1080 }}>
      <Box sx={{ minWidth: 220, pr: 2.25 }}>
        <Stack direction="row" alignItems="center" spacing={1.25}>
          <LeadPhotoAvatar photo={lead.photo} name={lead.name} />
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="h6" sx={{ fontWeight: 800, fontSize: 18, overflowWrap: 'anywhere' }}>{lead.name || 'Unnamed lead'}</Typography>
            <Button size="small" startIcon={<Edit />} onClick={() => onSection('Identity')}><UiText text="Edit photo"/></Button>
          </Box>
        </Stack>
        <Stack direction="row" spacing={0.75} sx={{ my: 1.5 }}>
          <Localized  fields={["title","aria-label"]} element={<Button title="Interactions" aria-label="Interactions" variant="outlined" sx={actionButtonSx} onClick={() => onSection('Interactions')}><Forum fontSize="small" /></Button>}/>
          <Localized  fields={["title","aria-label"]} element={<Button title="Lead tasks" aria-label="Lead tasks" variant="outlined" sx={actionButtonSx} onClick={() => onSection('Lead tasks')}><Assignment fontSize="small" /></Button>}/>
          <Localized  fields={["title","aria-label"]} element={<Button title="Email lead" aria-label="Email lead" component="a" href={lead.email ? `mailto:${lead.email}` : undefined} disabled={!lead.email} variant="outlined" sx={actionButtonSx}><Email fontSize="small" /></Button>}/>
          <Localized  fields={["title","aria-label"]} element={<Button title="Call lead" aria-label="Call lead" component="a" href={lead.phone ? `tel:${lead.phone}` : undefined} disabled={!lead.phone} variant="outlined" sx={actionButtonSx}><Phone fontSize="small" /></Button>}/>
        </Stack>
        <Stack direction="row" spacing={0.75} useFlexGap flexWrap="wrap"><Localized  fields={["label"]} element={<Chip size="small" label={lead.leadrating || 'No rating'} />}/><Localized  fields={["label"]} element={<Chip size="small" variant="outlined" label={lead.type || 'No inquiry type'} />}/></Stack>
      </Box>
      <Box sx={sectionSx}><Typography sx={{ fontWeight: 750, mb: 1 }}><UiText text="Contact details"/></Typography><Typography>{lead.phone || 'Not provided'}</Typography><Typography sx={{ mt: 1, overflowWrap: 'anywhere' }}>{lead.email || 'Not provided'}</Typography><Button size="small" startIcon={<Edit />} sx={{ mt: 1 }} onClick={() => onSection('Identity')}><UiText text="Modify"/></Button></Box>
      <Box sx={sectionSx}><Stack direction="row" alignItems="center" justifyContent="space-between"><Typography sx={{ fontWeight: 750 }}><UiText text="Program choices"/></Typography><Localized  fields={["aria-label"]} element={<Button size="small" aria-label="Edit program choices" onClick={() => onSection('Programs interested')}><UiText text="Modify"/></Button>}/></Stack>{programs.length ? programs.slice(0, 3).map(value => <Typography key={value} sx={{ mt: 1 }}>{value}</Typography>) : <Typography color="text.secondary" sx={{ mt: 1 }}><UiText text="No program selected"/></Typography>}{programs.length > 3 && <Typography variant="caption">+{programs.length - 3}<UiText text=" more"/></Typography>}</Box>
      <Box sx={sectionSx}><Typography sx={{ fontWeight: 750, mb: 1 }}><UiText text="Primary counselor"/></Typography><Typography sx={{ fontWeight: 650 }}>{lead.counsellorname || 'Not assigned'}</Typography><Typography sx={{ mt: 0.5, overflowWrap: 'anywhere' }}>{lead.counselloremail || ''}</Typography><Button size="small" startIcon={<Edit />} sx={{ mt: 1 }} onClick={() => onSection('CRM Details')}><UiText text="Modify"/></Button></Box>
      <Box sx={sectionSx}><Button fullWidth startIcon={<Person />} sx={{ justifyContent: 'flex-start', mb: 1 }} onClick={() => onSection('Identity')}><UiText text="Personal information"/></Button><Button fullWidth startIcon={<Groups />} sx={{ justifyContent: 'flex-start', mb: 1 }} onClick={() => onSection('Additional Details')}><UiText text="Additional information"/></Button><Button fullWidth startIcon={<School />} sx={{ justifyContent: 'flex-start', mb: 1 }} onClick={() => onSection('Applications')}><UiText text="Applications"/></Button><Button fullWidth startIcon={<Info />} sx={{ justifyContent: 'flex-start' }} onClick={() => onSection('Lead notes')}><UiText text="Lead notes"/></Button></Box>
      <Box sx={sectionSx}><Stack spacing={1.1}><Box><Typography variant="caption" color="text.secondary"><UiText text="Source"/></Typography><Typography sx={{ fontWeight: 650 }}>{lead.source || '-'}</Typography></Box><Box><Typography variant="caption" color="text.secondary"><UiText text="Campaign"/></Typography><Typography sx={{ fontWeight: 650 }}>{lead.campaign || '-'}</Typography></Box><Box><Typography variant="caption" color="text.secondary"><UiText text="Created at"/></Typography><Typography sx={{ fontWeight: 650 }}><UiText text={created ? new Date(created).toLocaleString('en-GB') : '-'}/></Typography></Box><Box><Typography variant="caption" color="text.secondary"><UiText text="Creation mode"/></Typography><Typography sx={{ fontWeight: 650 }}>{lead.addedby || '-'}</Typography></Box></Stack></Box>
    </Box>
  </Paper>;
});

export function LeadDocuments({ documents, append, remove, onActivity, onAdd, refresh, busy }) {
  const [document, setDocument] = useState(null), [title, setTitle] = useState(""), [url, setUrl] = useState("");
  const add = data => { append({ documentname: document.name, title: title || data.title || document.name, url: data.url, uploadedat: new Date().toISOString() }); setTitle(""); setUrl(""); };
  return <Stack spacing={2} sx={{ width: "100%", p: 2 }}>
    <RemoteChoice title="Document type" endpoint="/masters/document" value={document} refresh={refresh} onAdd={onAdd} onChange={setDocument} />
    <TextField size="small" label={<UiText text="Document title (optional)"/>}  value={title} onChange={e => setTitle(e.target.value)} />
    <TextField size="small" label={<UiText text="Document link"/>}  value={url} onChange={e => setUrl(e.target.value)} />
    <Button disabled={busy || !document || !/^https?:\/\//i.test(url)} onClick={() => add({ url })}><UiText text="Add link"/></Button>
    <FileUpload title="Upload document to AWS" disabled={busy || !document} onActivity={onActivity} onUploaded={add} />
    {documents.map((item, index) => <Stack key={item._id || index} direction="row" spacing={1} alignItems="center"><Typography sx={{ flex: 1 }}>{item.documentname} - <a href={item.url} target="_blank" rel="noreferrer">{item.title || "Download"}</a></Typography><Localized  fields={["title"]} element={<IconButton title="Remove document" disabled={busy} onClick={() => remove(index)}><Delete /></IconButton>}/></Stack>)}
  </Stack>;
}

export function Crm2Content({ entity, mode = '', campusWalkin=false, autoLoad = false, initialLead = null, initialTab = 'CRM Details', detailOnly = false, overviewModal = false, onLeadUpdated, editorPage = false }) {
  const dashboard = useCrm2Dashboard();
  const requestScope = () => ({ ...scope(), ...(campusWalkin?{campuswalkin:'Yes'}:{}), ...(mode ? { leadmode: mode } : {}), ...(dashboard ? { dashboardyear: dashboard.academicyear, dashboardview: dashboard.view || '', token: global1.token } : {}) });
  const leads = entity === "leads";
  const masterFields = entity === "agent" ? agentFields : entity === 'publisher' ? publisherFields : entity === 'admissionoffice' ? admissionOfficeFields : ["name", "description", "status", "order"];
  const [metadata, setMetadata] = useState([]), [form, setForm] = useState(initialLead || {}), [tab, setTab] = useState(!overviewModal && initialLead?.wizardcompleted?.length && initialTab === 'CRM Details' && leadStages.includes(initialLead.stage) ? initialLead.stage : initialTab);
  const [rows, setRows] = useState([]), [total, setTotal] = useState(0), [selected, setSelected] = useState([]);
  const [requestBusy, setBusy] = useState(false), [loaded, setLoaded] = useState(false), [progress, setProgress] = useState(null);
  const [notice, setNotice] = useState(null), [search, setSearch] = useState(""), [status, setStatus] = useState("");
  const [filters, setFilters] = useState([]), [page, setPage] = useState({ page: 0, pageSize: 25 });
  const [dateField, setDateField] = useState('dateadded'), [dateFrom, setDateFrom] = useState(''), [dateTo, setDateTo] = useState('');
  const [embedded, setEmbedded] = useState(""), [refresh, setRefresh] = useState(0);
  const [overviewSection, setOverviewSection] = useState('');
  const [uploadCount, setUploadCount] = useState(0);
  const [bulkField, setBulkField] = useState(""), [bulkValue, setBulkValue] = useState(null);
  const [transferOpen, setTransferOpen] = useState(false);
  const [leadExists, setLeadExists] = useState('');
  const [transferLeadId,setTransferLeadId]=useState('');
  const [saveError, setSaveError] = useState('');
  const [autoAssign, setAutoAssign] = useState(false);
  const [autoMatched,setAutoMatched]=useState(false);
  const [addressDone,setAddressDone]=useState(false);
  const [checkedIdentity, setCheckedIdentity] = useState(null);
  const [identityDone, setIdentityDone] = useState(false);
  const identityReady = !!form._id || !!(checkedIdentity && checkedIdentity.email === form.email && checkedIdentity.phone === form.phone);
  const completedStages = form._id ? (form.wizardcompleted?.length ? form.wizardcompleted : leadStages) : identityDone ? (addressDone ? ['Identity','Family & Address'] : ['Identity']) : [];
  const stageAllowed = stage => leadSections.includes(stage) ? !!form._id : identityReady && leadStages.slice(0, leadStages.indexOf(stage)).every(step => completedStages.includes(step));
  const showAllLeads = !!dashboard || !mode;
  const [activeTab, setActiveTab] = useState(showAllLeads ? 'All' : 'Yes');
  const busy = requestBusy || uploadCount > 0;
  const uploadActivity = useCallback(delta => setUploadCount(value => Math.max(0, value + delta)), []);
  const toast = (text, severity = "success") => setNotice({ text, severity });
  const assignmentKey = JSON.stringify({country:form.country,state:form.state,city:form.city,programsinterested:form.programsinterested});
  useEffect(()=>{
    setAutoMatched(false);
    if(!autoAssign)return undefined;
    const controller=new AbortController();
    const timer=setTimeout(async()=>{try{
      const result=await ep1.post(`${root}/auto-counselor-preview`,{...requestScope(),lead:JSON.parse(assignmentKey)},{signal:controller.signal});
      if(controller.signal.aborted)return;
      if(result.data.data){setForm(previous=>({...previous,...result.data.data}));setAutoMatched(true);}
      else toast(result.data.message,'warning');
    }catch(err){if(!controller.signal.aborted)toast(messageOf(err),'error');}},250);
    return()=>{clearTimeout(timer);controller.abort();};
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[autoAssign,assignmentKey]);
  useEffect(() => {
    let cancelled = false;
    ep1.get(`${root}/metadata`, { params: scope() }).then(res => { if (!cancelled) setMetadata(res.data.fields || []); }).catch(err => toast(messageOf(err), "error"));
    return () => { cancelled = true; };
  }, []);
  useEffect(() => { setForm(initialLead || {}); setCheckedIdentity(null); setRows([]); setTotal(0); setSelected([]); setLoaded(false); setFilters([]); setSearch(""); setStatus(""); setPage({ page: 0, pageSize: 25 }); }, [entity, initialLead]);
  const listEndpoint = leads ? "/leads" : `/masters/${entity}`;
  const load = async (pagination = page, active = activeTab) => {
    setBusy(true);
    try {
      const res = await ep1.get(`${root}${listEndpoint}`, { params: { ...requestScope(), search, active: leads ? active : undefined, status: status || undefined, filters: JSON.stringify([...(dashboard?.filters || []), ...filters]), dateField: dashboard?.dateField || dateField, dateFrom: dashboard?.dateFrom || dateFrom, dateTo: dashboard?.dateTo || dateTo, limit: pagination.pageSize, skip: pagination.page * pagination.pageSize } });
      setRows(res.data.data || []); setTotal(res.data.total || 0); setLoaded(true); setSelected([]);
    } catch (err) { toast(messageOf(err), "error"); }
    finally { setBusy(false); }
  };
  useEffect(() => {
    if (autoLoad) load();
    // Dashboard content is remounted for each loaded year and detail view.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoLoad]);
  const save = async (stage = tab, advance = true) => {
    setBusy(true); setSaveError('');
    try {
      if (leads && !identityReady) {
        const result = await ep1.post(`${root}/leads/check`, { ...requestScope(), email: form.email, phone: form.phone }, { timeout: 45000 });
        if (result.data?.success !== true || (!result.data.available && !result.data.reassigned)) throw new Error(result.data?.message || 'Unable to check duplicate leads. Please try again.');
        if (result.data.reassigned) {
          setForm(result.data.data); toast(result.data.message); if (loaded) await load();
        } else {
          setCheckedIdentity({ email: form.email, phone: form.phone }); setIdentityDone(false); setTab('Identity');
        }
        return;
      }
      if (leads && !form._id && stage === 'Identity') {
        if (!String(form.name || '').trim()) throw new Error('Enter the lead name before continuing');
        setIdentityDone(true); setTab('Family & Address'); return;
      }
      if (leads && !form._id && stage === 'Family & Address') { setAddressDone(true); setTab('CRM Details'); return; }
      if (leads && !stageAllowed(stage)) throw new Error('Save the previous stage before continuing');
      const payload = { ...form, ...(!form._id && dashboard ? { academicyear: dashboard.academicyear } : {}), ...requestScope(), id: form._id, ...(leads ? { wizardstep: stage } : {}), ...(mode !== 'agent' && leads ? { autoassign: autoAssign } : {}) };
      if (mode && (!payload.user || !payload.colid)) throw new Error('Your user session is unavailable. Please sign in again.');
      if (typeof payload.customFields === "string") payload.customFields = payload.customFields.trim() ? JSON.parse(payload.customFields) : {};
      const res = await ep1.post(`${root}${listEndpoint}/save`, payload, { timeout: 45000 });
      if (res.data?.success === false || (leads && !res.data?.data?._id)) throw new Error(res.data?.message || 'The server did not return the saved lead. Please try again or contact support.');
      setForm(leads ? res.data.data : {}); setRefresh(v => v + 1);
      if (leads) onLeadUpdated?.(res.data.data);
      if (leads && advance && !overviewModal) setTab(leadStages[Math.min(leadStages.indexOf(stage) + 1, leadStages.length - 1)]);
      toast(res.data.assignmentwarning || res.data.message || (leads && !form._id ? "Lead created. Add the remaining information in the tabs below." : "Saved"), res.data.assignmentwarning ? 'warning' : 'success');
      if (loaded || !leads) await load();
    } catch (err) {
      const message = err.code === 'ECONNABORTED' ? 'The server is taking too long. Check the lead list before retrying, as the save may still complete.' : messageOf(err);
      setSaveError(message);
      if (/Duplicate found|Lead exists/i.test(message)) {setLeadExists(message);setTransferLeadId(err.response?.data?.transferleadid||'');}
      else toast(message, 'error');
    }
    finally { setBusy(false); }
  };
  const remove = async (ids = selected) => {
    if (!ids.length || !window.confirm(`Delete ${ids.length} selected record(s)?`)) return;
    setBusy(true);
    try { await ep1.post(`${root}${listEndpoint}/delete`, { ...requestScope(), ids }); if (ids.includes(form._id)) setForm({}); await load(); toast("Deleted"); }
    catch (err) { toast(messageOf(err), "error"); } finally { setBusy(false); }
  };
  const template = () => {
    const keys = leads ? [...new Set(["name", "email", "phone", ...Object.keys(crm2Masters).filter(kind => !["document", "interactionmode"].includes(kind)).map(kind => crmMasterFields[kind] || kind), "counselloremail", "documents", 'programsinterested', ...metadata.map(item => item.field)])] : masterFields;
    const sheet = XLSX.utils.aoa_to_sheet([keys]); const book = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(book, sheet, "Upload"); XLSX.writeFile(book, `crm2_${entity}_template.xlsx`);
  };
  const upload = async event => {
    const file = event.target.files?.[0]; event.target.value = ""; if (!file) return;
    setBusy(true); setProgress(0);
    try {
      const workbook = XLSX.read(await file.arrayBuffer(), { cellDates: true });
      const data = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]], { defval: "" });
      if (!data.length) throw new Error("The selected sheet contains no data rows");
      let saved = 0;
      const errors = [];
      // Advance only after the server has finished saving each batch.
      for (let offset = 0; offset < data.length; offset += 20) {
        const batch = data.slice(offset, offset + 20);
        try {
          const response = await ep1.post(`${root}/bulk/${entity}`, { ...requestScope(), rows: batch }, { timeout: 90000 });
          saved += Number(response.data.saved || 0);
          errors.push(...(response.data.errors || []).map(error => ({ ...error, row: Number(error.row) + offset })));
          setProgress(Math.round((offset + batch.length) * 100 / data.length));
        } catch (error) {
          toast(`${saved} rows saved before the upload stopped. The current batch may have partially saved; reload leads before retrying. ${messageOf(error)}`, "error");
          if (loaded) await load();
          return;
        }
      }
      setProgress(100);
      if (errors.length) { const book = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(errors), "Errors"); XLSX.writeFile(book, "crm2_upload_errors.xlsx"); }
      toast(`${saved} saved; ${errors.length} failed${errors.length ? `. Row ${errors[0].row}: ${errors[0].message}. Full error file downloaded.` : "."}`, errors.length ? "warning" : "success");
      if (loaded) await load();
    } catch (err) { toast(messageOf(err), "error"); } finally { setBusy(false); }
  };
  const change = (field, value) => setForm(previous => ({ ...previous, [field]: value }));
  const openAdd = kind => setEmbedded(kind === "counsellor" ? "/mbuser" : `/crm2-${kind}-master`);
  const masterChoice = kind => {
    const field = crmMasterFields[kind] || kind;
    return <Localized  fields={["title"]} element={<RemoteChoice title={crm2Masters[kind]} endpoint={`/masters/${kind}`} value={form[field] ? { name: form[field] } : null} refresh={refresh} onAdd={() => openAdd(kind)} onChange={value => change(field, value?.name || "")} />}/>;
  };
  const filterFields = [...metadata.filter(item => item.field !== "password" && !["Map", "Mixed"].includes(item.type)), ...crmDetailMasters.map(kind => crmMasterFields[kind] || kind).filter(field => !metadata.some(item => item.field === field)).map(field => ({ field, type: "String" })), { field: "counsellorname", type: "String" }, { field: "counselloremail", type: "String" }, ...(leads ? [creationModeField] : [])];
  const renderFilter = (filter, index) => {
    const update = value => setFilters(previous => previous.map((item, i) => i === index ? { ...item, value } : item));
    const kind = Object.keys(crm2Masters).find(kind => (crmMasterFields[kind] || kind) === filter.field);
    if (kind) return <RemoteChoice title="Filter value" endpoint={`/masters/${kind}`} freeSolo value={filter.value} onAdd={() => openAdd(kind)} onChange={value => update(typeof value === "string" ? value : value?.name || "")} />;
    const field = filter.field === 'addedby' ? creationModeField : metadata.find(item => item.field === filter.field);
    if (field?.options?.length) return <Autocomplete options={field.options} value={filter.value || null} onChange={(_, value) => update(value || "")} renderInput={params => <TextField {...params} size="small" label={<UiText text="Filter value"/>}  />} />;
    if (field?.type === "String") return <RemoteChoice title="Filter value" endpoint="/field-options" field={filter.field} freeSolo value={filter.value} onChange={value => update(value || "")} />;
    return <TextField fullWidth size="small" label={<UiText text="Filter value"/>}  type={field?.type === "Number" ? "number" : field?.type === "Date" ? "date" : "text"} InputLabelProps={field?.type === "Date" ? { shrink: true } : undefined} value={filter.value} onChange={e => update(e.target.value)} />;
  };
  const groups = leadStages.slice(0, 7);
  const renderField = item => {
    const field = item.field, value = form[field];
    if (field === 'academicyear' && dashboard) return <Localized  fields={["label"]} element={<TextField fullWidth size="small" label={<UiText text="Academic year"/>}  value={value || dashboard.academicyear} InputProps={{ readOnly: true }} />}/>;
    if (['country', 'state', 'city'].includes(field)) return <Localized  fields={["title"]} element={<RemoteChoice title={label(field)} endpoint="/config/address-options" field={field} params={{ country: form.country || '', state: form.state || '' }} disabled={field === 'state' ? !form.country : field === 'city' ? !form.country || !form.state : false} value={value || null} refresh={refresh} onAdd={() => setEmbedded('/crm2-address-master')} onChange={selected => setForm(previous => ({ ...previous, [field]: typeof selected === 'string' ? selected : selected?.name || '', ...(field === 'country' ? { state: '', city: '' } : field === 'state' ? { city: '' } : {}) }))} />}/>;
    if (field === 'telecallername') return <RemoteChoice title="Telecaller name" endpoint="/counsellors" value={form.telecalleremail ? { name: form.telecallername, email: form.telecalleremail } : null} onAdd={() => openAdd('counsellor')} onChange={person => setForm(previous => ({ ...previous, telecallername: person?.name || '', telecalleremail: person?.email || '' }))} />;
    if (field === 'telecalleremail') return <TextField fullWidth size="small" label={<UiText text="Telecaller email"/>}  value={value || ''} InputProps={{ readOnly: true }} />;
    if (mode === 'agent' && ['agentname', 'agentemail'].includes(field)) return <Localized  fields={["label"]} element={<TextField fullWidth size="small" label={fieldLabel(field)} value={field === 'agentname' ? global1.name || '' : global1.user || global1.email || ''} InputProps={{ readOnly: true }} />}/>;
    if (field === "agentname") return <RemoteChoice title="Agent name" endpoint="/masters/agent" refresh={refresh} value={form.agentemail ? { name: form.agentname, email: form.agentemail } : null} onAdd={() => openAdd("agent")} onChange={agent => setForm(previous => ({ ...previous, agentname: agent?.name || "", agentemail: agent?.email || "" }))} />;
    if (field === "agentemail") return <TextField fullWidth size="small" label={<UiText text="Agent email"/>}  value={value || ""} InputProps={{ readOnly: true }} />;
    if (field === 'publisher') return <Localized  fields={["title"]} element={<RemoteChoice title="Publisher" endpoint="/masters/publisher" refresh={refresh} value={form.publisheremail?{name:form.publisher,email:form.publisheremail}:null} onAdd={()=>openAdd('publisher')} onChange={person=>setForm(previous=>({...previous,publisher:person?.name || '',publisheremail:person?.email || ''}))}/>}/>;
    if (field === 'publisheremail') return <TextField fullWidth size="small" label={<UiText text="Publisher email"/>}  value={value || ''} InputProps={{readOnly:true}}/>;
    if (field === "admissionoffice") return <RemoteChoice title="Admission office" endpoint="/masters/admissionoffice" refresh={refresh} value={value ? { _id: form.admissionofficeid, name: value } : null} onAdd={() => openAdd("admissionoffice")} onChange={office => setForm(previous => ({ ...previous, admissionoffice: office?.name || "", admissionofficeid: office?._id || "" }))} />;
    if (field === "admissionofficeid" || field === "campuscounseloremail") return <Localized  fields={["label"]} element={<TextField size="small" fullWidth label={fieldLabel(field)} value={value || ""} InputProps={{ readOnly: true }} />}/>;
    if (field === "campuscounsellor") return <RemoteChoice title="Campus counsellor" endpoint="/counsellors" value={form.campuscounseloremail ? { name: value, email: form.campuscounseloremail } : null} onAdd={() => openAdd("counsellor")} onChange={person => setForm(previous => ({ ...previous, campuscounsellor: person?.name || "", campuscounseloremail: person?.email || "" }))} />;
    if (field === "password") return <PasswordInput value={value} onChange={value => change(field, value)} />;
    if(field==="guardianmobile")return <Localized  fields={["label"]} element={<TextField fullWidth size="small" label={fieldLabel(field)} value={value??""} onChange={e=>change(field,e.target.value)} onBlur={async()=>{
      if(!form._id||!String(value||"").trim())return;
      try{
        const {data}=await ep1.post('/api/v2/crm2-merge-approval/detect',{id:form._id,guardianmobile:String(value)},{headers:{Authorization:`Bearer ${global1.token}`}});
        if(data.created)toast("Guardian mobile matches another lead. Merge request submitted for approval.");
      }catch(e){toast(messageOf(e),'error');}
    }}/>}/>;
    if (field === "quota") return masterChoice("quota");
    if (field === "Mediumofinstruction") return masterChoice("mediumofinstruction");
    if (field === "photo") return <Stack spacing={1}><TextField size="small" fullWidth label={<UiText text="Photo link"/>}  value={value || ""} onChange={e => change(field, e.target.value)} /><FileUpload title="Upload photo to AWS" kind="photo" disabled={busy} onActivity={uploadActivity} onUploaded={data => change(field, data.url)} />{/^https?:\/\//i.test(value || "") && <Box component="img" src={value} alt="Lead" sx={{ width: 90, height: 110, objectFit: "contain" }} />}</Stack>;
    if (["Map", "Mixed"].includes(item.type)) return <Localized  fields={["label"]} element={<TextField size="small" fullWidth multiline minRows={4} label={fieldLabel(field)} value={typeof value === "string" ? value : JSON.stringify(value || {}, null, 2)} onChange={e => change(field, e.target.value)} />}/>;
    if (item.options?.length) return <Autocomplete options={item.options} value={value || null} onChange={(_, selected) => change(field, selected || "")} renderInput={params => <Localized  fields={["label"]} element={<TextField {...params} size="small" label={fieldLabel(field)} />}/>} />;
    if (item.type === "Date") return <Localized  fields={["label"]} element={<TextField fullWidth size="small" type="date" label={fieldLabel(field)} InputLabelProps={{ shrink: true }} value={dateInput(value)} onChange={e => change(field, e.target.value)} />}/>;
    if (item.type === "Number" || /name|email|phone|mobile|address|comments|photo|token|regno|abcid|pan|pincode|dob|status|skills/i.test(field)) return <Localized  fields={["label"]} element={<TextField fullWidth size="small" type={item.type === "Number" ? "number" : "text"} label={fieldLabel(field)} value={value ?? ""} onChange={e => change(field, e.target.value)} multiline={/comments|address|skills/i.test(field)} minRows={/comments|address|skills/i.test(field) ? 3 : undefined} />}/>;
    return <Localized  fields={["title"]} element={<RemoteChoice title={fieldLabel(field)} endpoint="/field-options" field={field} freeSolo value={value || ""} onChange={selected => change(field, selected || "")} />}/>;
  };
  const removeEvent = useStableEvent(remove);
  const navigateEditor = lead => {
    const params = new URLSearchParams();
    if(lead?._id)params.set('id',lead._id);
    if(mode==='my')params.set('mode','my');
    if(dashboard?.academicyear)params.set('dashboardyear',dashboard.academicyear);
    window.location.assign(`/crm2-lead-edit-2?${params}`);
  };
  const openLead = useStableEvent((lead, interaction = false) => { if (!busy) { if(leads && mode !== 'agent' && !interaction && !overviewModal && !editorPage){navigateEditor(lead);return;} setForm(lead); setTab(typeof interaction === 'string' ? interaction : interaction ? "Interactions" : lead.wizardcompleted?.length && leadStages.includes(lead.stage) ? lead.stage : "CRM Details"); window.scrollTo({ top: 0, behavior: "smooth" }); } });
  const rowClick = useStableEvent((params, event) => { if (leads && !event.target.closest('button,a,input,[role="checkbox"]')) openLead(params.row); });
  const interactionSaved = lead => {
    setForm(previous => previous._id === lead._id ? { ...previous, pipeline: lead.pipeline, followupdate: lead.followupdate } : previous);
    setRows(previous => previous.map(row => row._id === lead._id ? { ...row, pipeline: lead.pipeline, followupdate: lead.followupdate } : row));
    onLeadUpdated?.({ ...form, pipeline: lead.pipeline, followupdate: lead.followupdate });
  };
  const applyBulk = async () => {
    setBusy(true);
    try {
      const assigning = ['counselloremail','telecalleremail'].includes(bulkField);
      const value = assigning ? bulkValue.email : bulkValue.name || bulkValue;
      const response = await ep1.post(`${root}/leads/bulk-update`, { ...requestScope(), ids: selected, field: bulkField, value });
      if (selected.includes(form._id)) setForm(previous => ({ ...previous, ...(assigning ? { [bulkField === 'telecalleremail' ? 'telecallername' : 'counsellorname']: bulkValue.name, [bulkField]: bulkValue.email } : { [bulkField]: value }) }));
      setBulkField(""); setBulkValue(null); await load(); toast(`${response.data.modified} leads updated`);
    } catch (err) { toast(messageOf(err), "error"); } finally { setBusy(false); }
  };
  const pageEvent = useStableEvent(value => { setPage(value); if (loaded) load(value); });
  const columns = useMemo(() => {
    const result = leads ? ["name", "email", "phone", "source", "pipeline", "leadgroup", "type", "crmcategory", "category", "active", "followupdate", "leadrating", "case", "distributiontype", "counsellorname", "counselloremail", "academicyear", "agentname", "agentemail", "admissionstatus", "admissionoffice", "admissionofficeid", "campusvisitdate", "campuscounsellor", "campuscounseloremail"].map(field => ({ field, headerName: fieldLabel(field), minWidth: 160, flex: field === "name" ? 1 : undefined })) : (entity === "agent" ? agentFields : entity === 'admissionoffice' ? admissionOfficeFields : ["name", "description", "status", "order"]).map(field => ({ field, headerName: fieldLabel(field), minWidth: 150, flex: field === "description" ? 1 : undefined }));
    result.push({ field: "actions", headerName: "Actions", width: leads ? 230 : 110, sortable: false, renderCell: params => <><Localized  fields={["title"]} element={<IconButton title="Edit" disabled={busy} onClick={() => openLead(params.row)}><Edit /></IconButton>}/>{leads && <><Localized  fields={["title"]} element={<IconButton title="Interactions" disabled={busy} onClick={() => openLead(params.row, true)}><Forum /></IconButton>}/><Localized  fields={["title"]} element={<IconButton title="Lead tasks" disabled={busy} onClick={() => openLead(params.row, 'Lead tasks')}><Assignment /></IconButton>}/><Localized  fields={["title"]} element={<IconButton title="Lead notes" disabled={busy} onClick={() => openLead(params.row, 'Lead notes')}><NoteAdd /></IconButton>}/></>}<Localized  fields={["title"]} element={<IconButton title="Delete" disabled={busy} onClick={() => removeEvent([params.row._id])}><Delete /></IconButton>}/></> });
    if (leads) result.splice(3, 0, { field: 'admitted', headerName: 'Admitted', minWidth: 130 });
    if (leads) result.splice(4,0,{field:'publisher',headerName:'Publisher',minWidth:170},{field:'publisheremail',headerName:'Publisher email',minWidth:210});
    if (entity === 'publisher') result.splice(1,0,{field:'email',headerName:'Publisher email',minWidth:220});
    if (leads) result.splice(4, 0, { field: 'stage', headerName: 'Stage', minWidth: 180 }, { field: 'stagetime', headerName: 'Stage time', minWidth: 190, valueGetter: params => leadStageTime(params.row?.stagetime) }, { field: 'dateadded', headerName: 'Date added', minWidth: 180, valueGetter: params => { const value = params.row?.dateadded || params.row?.createdAt; return value ? new Date(value).toLocaleString() : ''; } }, { field: 'addedby', headerName: 'Added by', minWidth: 140 }, { field: 'telecallername', headerName: 'Telecaller name', minWidth: 180 }, { field: 'telecalleremail', headerName: 'Telecaller email', minWidth: 210 });
    return leads ? [result[result.length - 1], { field: 'photo', headerName: 'Photo', width: 78, sortable: false, filterable: false, renderCell: ({ row }) => <LeadPhotoAvatar photo={row.photo} name={row.name} size={34} /> }, ...result.slice(0, -1)] : result;
  }, [leads, entity, busy, removeEvent, openLead]);
  return <>
    <Stack spacing={2}>
      {mode==='agent' && <Paper sx={{p:2}}><Typography variant="h6" sx={{mb:2}}><UiText text="My conversions and payments"/></Typography><PartnerReportContent kind="agent" mine hideLeads/></Paper>}
      {busy && <LinearProgress />}
      {leads && !overviewModal && mode !== 'agent' && form._id && <LeadOverviewPanel lead={form} onSection={(section) => {
        setTab(section);
        setOverviewSection(section);
      }} />}
      <Paper sx={{ p: 2, display: overviewModal && leadSections.includes(initialTab) ? 'none' : undefined }}>
        <Stack direction="row" justifyContent="space-between" sx={{ mb: 2 }}><Typography variant="h6"><UiText text={`${form._id ? 'Edit' : 'Add'} ${leads ? 'lead' : crm2Masters[entity].toLowerCase()}`}/></Typography>{!detailOnly && <Button startIcon={<Add />} disabled={busy || uploadCount > 0} onClick={() => { if(leads && mode !== 'agent'){navigateEditor(null);return;} setForm({}); setCheckedIdentity(null); setIdentityDone(false); setSaveError(''); setAutoAssign(false); setTab("Identity"); }}><UiText text="New"/></Button>}</Stack>
        {leads && form.stage && <Stack direction="row" spacing={2} sx={{ mb: 2 }}><Localized  fields={["label"]} element={<Chip label={<UiTemplate template="Stage: __ARG_0__" values={[form.stage]}/>}  color="primary" variant="outlined" />}/><Typography>{leadStageTime(form.stagetime)}</Typography></Stack>}
        {saveError && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setSaveError('')}><UiText text={saveError}/></Alert>}
        {entity === 'agent' && <Grid container spacing={2} sx={{ mb: 2 }}>
          <Grid item xs={12} md={4}><PasswordInput value={form.password || ''} onChange={value => change('password', value)} /></Grid>
          <Grid item xs={12} md={4}><RemoteChoice title="Source (optional)" endpoint="/masters/source" value={form.source ? { name: form.source } : null} onAdd={() => openAdd('source')} onChange={value => change('source', value?.name || '')} /></Grid>
          <Grid item xs={12} md={4}><RemoteChoice title="Counselor (optional)" endpoint="/counsellors" value={form.counselloremail ? { name: form.counsellorname, email: form.counselloremail } : null} onAdd={() => openAdd('counsellor')} onChange={value => setForm(previous => ({ ...previous, counsellorname: value?.name || '', counselloremail: value?.email || '' }))} /></Grid>
          <Grid item xs={12} md={4}><TextField fullWidth size="small" label={<UiText text="Counselor email"/>}  value={form.counselloremail || ''} InputProps={{ readOnly: true }} /></Grid>
        </Grid>}
        {leads && identityReady && <AiImageFieldExtractor key={form._id || "new"} title="Extract lead details from document photos" fields={metadata.filter(item => ["Identity", "Family & Address", "Education & Work"].includes(item.group) && !["password", "photo", "customFields", ...(!form._id ? ['email', 'phone'] : [])].includes(item.field)).map(item => ({ name: item.field, label: fieldLabel(item.field) }))} context="Extract lead profile details from identity documents such as Aadhaar or education documents. Do not invent an email or phone if not visible. Do not extract document identification numbers into unrelated fields." onApply={values => setForm(previous => ({ ...previous, ...Object.fromEntries(metadata.filter(item => values[item.field] !== undefined && values[item.field] !== "" && !["password", "photo", "customFields", ...(!previous._id ? ['email', 'phone'] : [])].includes(item.field)).map(item => [item.field, values[item.field]])) }))} />}
        {entity==='publisher' && <Grid container spacing={2} sx={{mb:2}}><Grid item xs={12} md={6}><RemoteChoice title="Publisher user" endpoint="/publisher-users" value={form.email?{name:form.name,email:form.email}:null} onAdd={()=>setEmbedded('/mbuser')} onChange={person=>setForm(previous=>({...previous,name:person?.name || '',email:person?.email || ''}))}/></Grid><Grid item xs={12} md={6}><Localized  fields={["label"]} element={<TextField fullWidth size="small" label={<UiText text="Password"/>}  value="Linked User account" InputProps={{readOnly:true}} helperText={<UiText text="Uses the existing Publisher User login password; credentials are not duplicated."/>} />}/></Grid></Grid>}
        {(!leads || !identityReady) ? <Grid container spacing={2}>
          {(leads ? ["email", "phone"] : masterFields).map(field => <Grid item xs={12} md={leads ? 4 : 3} key={field}>{entity === 'admissionoffice' && ['country','state','city'].includes(field) ? <Localized  fields={["title"]} element={<RemoteChoice title={label(field)} endpoint="/config/address-options" field={field} params={{country:form.country || '',state:form.state || ''}} disabled={field === 'state' ? !form.country : field === 'city' ? !form.country || !form.state : false} value={form[field] || null} onAdd={()=>setEmbedded('/crm2-address-master')} onChange={selected=>setForm(previous=>({...previous,[field]:typeof selected==='string'?selected:selected?.name || '',...(field==='country'?{state:'',city:''}:field==='state'?{city:''}:{})}))}/>}/> : field === "status" ? <Autocomplete options={["Active", "Inactive"]} value={form.status || "Active"} onChange={(_, value) => change(field, value || "Active")} renderInput={params => <Localized  fields={["label"]} element={<TextField {...params} size="small" label={<UiText text="Status"/>}  />}/>} /> : <Localized  fields={["label"]} element={<TextField size="small" fullWidth label={field === "pan" || field === "gst" ? field.toUpperCase() : label(field)} type={["order","latitude","longitude"].includes(field) ? "number" : field === "email" ? "email" : "text"} inputProps={field==='latitude'?{min:-90,max:90,step:'any'}:field==='longitude'?{min:-180,max:180,step:'any'}:undefined} InputProps={{readOnly:entity==='publisher'&&['name','email'].includes(field)}} value={form[field] ?? ""} onChange={e => change(field, e.target.value)} />}/>}</Grid>)}
        </Grid> : <>
          <Typography sx={{ mb: 1 }}>{form.name} · {form.email} · {form.phone}</Typography>
          <Box sx={{ overflowX: 'auto', py: 2 }}><Stepper nonLinear activeStep={groups.indexOf(tab)} sx={{ minWidth: 800 }}>{groups.map(group => <Step key={group} completed={completedStages.includes(group)}><StepButton disabled={busy || !stageAllowed(group)} onClick={() => setTab(group)}>{group}</StepButton></Step>)}</Stepper></Box>
          {!leadSections.includes(tab) && <Grid container spacing={2} sx={{ mt: 1 }}>
            {tab === "Subjectwise Education" && <Crm2Education value={form.education || []} onChange={value => change("education", value)} />}
            {tab === "Documents" ? <LeadDocuments documents={form.documents || []} onActivity={uploadActivity} onAdd={() => openAdd("document")} refresh={refresh} busy={busy || uploadCount > 0} append={document => setForm(previous => ({ ...previous, documents: [...(previous.documents || []), document] }))} remove={index => setForm(previous => ({ ...previous, documents: previous.documents.filter((_, i) => i !== index) }))} /> : tab === "CRM Details" ? <>{mode !== 'agent' && <Grid item xs={12}><FormControlLabel control={<Checkbox checked={autoAssign} disabled={busy} onChange={e=>setAutoAssign(e.target.checked)}/>} label={<UiText text="Auto assign counselor by program priority and address"/>} />{autoAssign && <Crm2ProgramsInterested value={form.programsinterested || []} onChange={value=>change('programsinterested',value)}/>}</Grid>}{crmDetailMasters.map(kind => <Grid item xs={12} md={4} key={kind}>{masterChoice(kind)}</Grid>)}
              <Grid item xs={12} md={4}>{mode === 'my' && !autoAssign && !form.counselloremail ? <TextField size="small" fullWidth label={<UiText text="Counsellor name"/>}  value={global1.name || ''} InputProps={{ readOnly: true }} /> : <RemoteChoice title="Counsellor name" endpoint="/counsellors" disabled={autoAssign && autoMatched} value={form.counselloremail ? { name: form.counsellorname, email: form.counselloremail } : null} onAdd={() => openAdd("counsellor")} onChange={value => setForm(previous => ({ ...previous, counsellorname: value?.name || "", counselloremail: value?.email || "" }))} />}</Grid>
              <Grid item xs={12} md={4}><TextField size="small" fullWidth label={<UiText text="Counsellor email"/>}  value={mode === 'my' && !autoAssign && !form.counselloremail ? global1.user || global1.email || '' : form.counselloremail || ""} InputProps={{ readOnly: true }} /></Grid>
              <Grid item xs={12} md={4}><TextField size="small" fullWidth label={<UiText text="Date added"/>}  value={form.dateadded || form.createdAt ? new Date(form.dateadded || form.createdAt).toLocaleString() : ''} InputProps={{ readOnly: true }} /></Grid>
              <Grid item xs={12} md={4}><TextField size="small" fullWidth label={<UiText text="Added by"/>}  value={form.addedby || (mode === 'agent' ? 'Agent' : 'Counselor')} InputProps={{ readOnly: true }} /></Grid>
              {metadata.filter(item => item.group === "CRM Details" && item.field !== 'leadgroup').map(item => <Grid item xs={12} md={4} key={item.field}>{renderField(item)}</Grid>)}
            </> : (tab === 'Family & Address' ? orderFamilyFields(metadata.filter(item => item.group === tab)) : metadata.filter(item => item.group === tab)).map(item => <Grid item xs={12} md={item.type === "Map" ? 12 : 4} key={item.field}>{renderField(item)}</Grid>)}
          </Grid>}
        </>}

        {(!leads || !leadSections.includes(tab)) && <Button sx={{ mt: 2 }} variant="contained" startIcon={busy || uploadCount ? <CircularProgress size={16} color="inherit" /> : <Save />} disabled={busy || uploadCount > 0 || ((!leads || identityReady) && !form.name) || (leads && (!form.email || !form.phone))} onClick={() => save(leads ? tab : undefined)}><UiText text={uploadCount ? "Uploading..." : requestBusy ? leads && !identityReady ? 'Checking duplicates...' : 'Saving...' : leads && !identityReady ? "Check duplicates & continue" : leads ? !form._id && tab === 'Identity' ? 'Continue to CRM details' : 'Save & continue' : 'Save'}/></Button>}
      </Paper>
      {leads && (!overviewModal || ['Lead tasks', 'Lead notes'].includes(initialTab)) && mode !== 'agent' && form._id && <Grid container spacing={2}>
        <Grid item xs={12} lg={6}><Box id="crm2-lead-tasks" sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, height: '100%', scrollMarginTop: 96 }}><Crm2LeadRecords key={`${form._id}-tasks`} kind="tasks" lead={form} mode={mode} compact /></Box></Grid>
        <Grid item xs={12} lg={6}><Box id="crm2-lead-notes" sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, height: '100%', scrollMarginTop: 96 }}><Crm2LeadRecords key={`${form._id}-notes`} kind="notes" lead={form} mode={mode} compact /></Box></Grid>
      </Grid>}
      {leads && mode === 'agent' && form._id && <Paper><Crm2Interactions key={form._id} lead={form} leadmode={mode} Choice={RemoteChoice} onAdd={openAdd} notify={toast} onSaved={interactionSaved} refresh={refresh} /></Paper>}
      {leads && form._id && !overviewModal && <Accordion><AccordionSummary expandIcon={<ExpandMore />}><Typography variant="h6"><UiText text="Lead history"/></Typography></AccordionSummary><AccordionDetails><LeadInputHistory lead={form} /></AccordionDetails></Accordion>}
      {leads && identityReady && leadSections.filter(section => !['Lead tasks','Lead notes'].includes(section) && !(mode === 'agent' && section === 'Interactions') && (!overviewModal || section === initialTab)).map((section, index) => <Accordion key={section} expanded={tab === section} disabled={busy || !form._id || !stageAllowed(section)} onChange={(_, expanded) => setTab(expanded ? section : groups[0])} sx={{ border: '1px solid', borderColor: 'divider', boxShadow: 'none', '&:before': { display: 'none' } }}>
        <AccordionSummary expandIcon={<ExpandMore />}><Stack direction="row" alignItems="center" spacing={2}>{index === 0 ? <Assignment color="primary" /> : index === 1 ? <UploadFile color="primary" /> : index === 2 ? <Forum color="primary" /> : <NoteAdd color="primary" />}<Typography variant="h6"><UiText text={section === 'Programs interested' ? 'Programs Interested' : section === 'Lead tasks' ? 'Lead Tasks' : section === 'Lead notes' ? 'Lead Notes' : section}/></Typography><Localized  fields={["label"]} element={<Chip size="small" label={completedStages.includes(section) ? 'Saved' : stageAllowed(section) && form._id ? 'Ready' : 'Locked'} />}/></Stack></AccordionSummary>
        <AccordionDetails>{tab === section && form._id && stageAllowed(section) && <Stack spacing={2}>
          {section === 'Programs interested' && <Crm2ProgramsInterested value={form.programsinterested || []} onChange={value => change('programsinterested', value)} />}
          {section === 'Applications' && <Crm2Applications key={form._id} lead={form} mode={mode} />}
          {section === 'Interactions' && <Crm2Interactions key={form._id} lead={form} leadmode={mode} Choice={RemoteChoice} onAdd={openAdd} notify={toast} onSaved={interactionSaved} refresh={refresh} />}
          {['Lead tasks','Lead notes'].includes(section) && <Crm2LeadRecords key={`${form._id}-${section}`} kind={section === 'Lead tasks' ? 'tasks' : 'notes'} lead={form} mode={mode} />}
          <Button startIcon={<Save />} variant="contained" disabled={busy} sx={{ alignSelf: 'flex-start' }} onClick={() => save(section)}><UiText text={section === leadStages.at(-1) ? 'Save & finish' : 'Save & continue'}/></Button>
        </Stack>}</AccordionDetails>
      </Accordion>)}
      {!detailOnly && !editorPage && <><Paper sx={{ p: 2 }}>
        {leads && <Tabs value={activeTab} onChange={(_, value) => { setActiveTab(value); setSelected([]); setRows([]); const first = { ...page, page: 0 }; setPage(first); load(first, value); }} sx={{ mb: 2 }}>{showAllLeads && <Tab value="All" label={<UiText text={dashboard ? 'All assigned leads' : 'All leads'}/>} disabled={busy} />}<Tab value="Yes" label={<UiText text="Leads with Active Yes"/>}  disabled={busy} /><Tab value="No" label={<UiText text="Leads with Active No"/>}  disabled={busy} /></Tabs>}
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          <Localized  fields={["label"]} element={<TextField size="small" label={leads ? "Search name, email or phone" : "Search name or description"} value={search} onChange={e => setSearch(e.target.value)} sx={{ minWidth: 280 }} />}/>
          {!leads && <Autocomplete sx={{ width: 180 }} options={["Active", "Inactive"]} value={status || null} onChange={(_, value) => setStatus(value || "")} renderInput={params => <Localized  fields={["label"]} element={<TextField {...params} size="small" label={<UiText text="Status"/>}  />}/>} />}
          <Button variant="contained" disabled={busy} onClick={() => { const first = { ...page, page: 0 }; setPage(first); load(first); }}><UiText text="Load"/></Button>
          <Button startIcon={<Delete />} color="error" disabled={busy || !selected.length} onClick={() => remove()}><UiText text="Delete selected ("/>{selected.length})</Button>
          <Button startIcon={<Download />} onClick={template} disabled={busy}><UiText text="Upload template"/></Button>
          <Button component="label" startIcon={<UploadFile />} disabled={busy}><UiText text="Bulk upload"/><input hidden type="file" accept=".xlsx,.xls,.csv" onChange={upload} /></Button>
        </Stack>
        {leads && !dashboard && <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ mt: 2 }}><Autocomplete sx={{ width: 210 }} options={['dateadded','createdAt','updatedAt','followupdate','campusvisitdate']} getOptionLabel={field => ({ dateadded: 'Date added', createdAt: 'Created date', updatedAt: 'Updated date', followupdate: 'Follow-up date', campusvisitdate: 'Campus visit date' }[field])} value={dateField} onChange={(_, value) => setDateField(value || 'dateadded')} renderInput={params => <TextField {...params} size="small" label={<UiText text="Date range field"/>}  />} /><Localized  fields={["label"]} element={<TextField size="small" label={<UiText text="From date"/>}  type="date" InputLabelProps={{ shrink: true }} value={dateFrom} onChange={event => setDateFrom(event.target.value)} />}/><Localized  fields={["label"]} element={<TextField size="small" label={<UiText text="To date"/>}  type="date" InputLabelProps={{ shrink: true }} value={dateTo} onChange={event => setDateTo(event.target.value)} />}/></Stack>}
        {leads && <Stack spacing={1} sx={{ mt: 2 }}>{filters.map((filter, index) => <Grid container spacing={1} key={index}>
          <Grid item xs={12} md={4}><Autocomplete options={filterFields} value={filterFields.find(item => item.field === filter.field) || null} getOptionLabel={item => item.label || fieldLabel(item.field)} onChange={(_, value) => setFilters(previous => previous.map((item, i) => i === index ? { field: value?.field || "", value: "" } : item))} renderInput={params => <TextField {...params} size="small" label={<UiText text="Filter field"/>}  />} /></Grid>
          <Grid item xs={10} md={7}>{renderFilter(filter, index)}</Grid>
          <Grid item xs={2} md={1}><Localized  fields={["title"]} element={<IconButton title="Remove filter" onClick={() => setFilters(previous => previous.filter((_, i) => i !== index))}><Close /></IconButton>}/></Grid>
        </Grid>)}<Button startIcon={<Add />} sx={{ alignSelf: "flex-start" }} onClick={() => setFilters(previous => [...previous, { field: "academicyear", value: "" }])}><UiText text="Add filter"/></Button></Stack>}
        {progress !== null && <Box sx={{ mt: 2 }}><LinearProgress variant="determinate" value={progress} /><Typography variant="caption"><UiText text="Processed "/>{progress}%<UiText text={busy && progress < 100 ? " · Saving next batch…" : ""}/></Typography></Box>}
      </Paper>
      {leads && <Paper sx={{ p: 2 }}><Typography sx={{ mb: 1 }}><UiText text="Bulk update - "/>{selected.length}<UiText text=" leads selected"/></Typography><Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>{!mode && <Button variant="outlined" disabled={busy || !selected.length} onClick={() => setTransferOpen(true)}><UiText text="Transfer leads"/></Button>}{Object.entries(bulkActions).filter(([field]) => mode !== 'my' || field !== 'counselloremail').map(([field, title]) => <Button key={field} variant="outlined" disabled={busy || !selected.length} onClick={() => { setBulkField(field); setBulkValue(null); }}><UiText text={title}/></Button>)}</Stack></Paper>}
      <Box sx={{ height: 560 }}><Localized  fields={["columns"]} element={<Crm2ResultsGrid rows={rows} columns={columns} getRowId={rowId} loading={busy} checkboxSelection disableRowSelectionOnClick rowSelectionModel={selected} onRowSelectionModelChange={setSelected}
        paginationMode="server" rowCount={total} paginationModel={page} pageSizeOptions={gridPageSizes} onPaginationModelChange={pageEvent} onRowClick={rowClick} slots={gridSlots} />}/></Box></>}
    </Stack>
    <Dialog open={Boolean(overviewSection)} fullWidth maxWidth="xl" onClose={() => setOverviewSection('')}>
      <DialogTitle>{overviewSection}<Localized  fields={["title"]} element={<IconButton title="Close" sx={{ float: 'right' }} onClick={() => setOverviewSection('')}><Close /></IconButton>}/></DialogTitle>
      <DialogContent dividers sx={{ minHeight: '60vh' }}>
        {overviewSection && form._id && <Crm2Content key={`${form._id}-${overviewSection}`} entity="leads" mode={mode} initialLead={form} initialTab={overviewSection} detailOnly overviewModal onLeadUpdated={updated => {
          setForm(previous => ({ ...previous, ...updated }));
          setRows(previous => previous.map(row => row._id === updated._id ? { ...row, ...updated } : row));
          onLeadUpdated?.(updated);
        }} />}
      </DialogContent>
    </Dialog>
    <Dialog open={Boolean(leadExists)} onClose={() => setLeadExists('')}><DialogTitle><UiText text="Lead exists"/></DialogTitle><DialogContent><Typography>{leadExists}</Typography>{transferLeadId&&<Button disabled={busy} onClick={async()=>{
      setBusy(true);
      try{const {data}=await ep1.post('/api/v2/lead-transfer-notifications/request',{leadid:transferLeadId},{headers:{Authorization:`Bearer ${global1.token}`}});setLeadExists('');toast(data.message);}
      catch(e){toast(messageOf(e),'error');}finally{setBusy(false);}
    }}><UiText text="Yes, request transfer to me"/></Button>}<Button onClick={() => {setLeadExists('');setTransferLeadId('');}}><UiText text={transferLeadId?"No":"Close"}/></Button></DialogContent></Dialog>
    {transferOpen && <LeadBulkActionDialog action="transfer" mode="master" ids={selected} notify={toast} onClose={() => setTransferOpen(false)} onSaved={() => load()} />}
    <Snackbar open={Boolean(notice)} sx={{ zIndex: theme => theme.zIndex.modal + 200 }} autoHideDuration={7000} onClose={() => setNotice(null)} anchorOrigin={{ vertical: "bottom", horizontal: "center" }}><Alert onClose={() => setNotice(null)} severity={notice?.severity || "success"} variant="filled"><UiText text={notice?.text}/></Alert></Snackbar>
    <Dialog open={Boolean(bulkField)} fullWidth maxWidth="sm" onClose={() => { if (!busy) setBulkField(""); }}><DialogTitle>{bulkActions[bulkField]} - {selected.length}<UiText text=" leads"/></DialogTitle><DialogContent sx={{ pt: 2 }}>
      {["pipeline", "type", "source"].includes(bulkField) ? <Localized  fields={["title"]} element={<RemoteChoice title={crm2Masters[bulkField]} endpoint={`/masters/${bulkField}`} refresh={refresh} value={bulkValue} onAdd={() => openAdd(bulkField)} onChange={setBulkValue} />}/> : ['counselloremail','telecalleremail'].includes(bulkField) ? <Stack spacing={2}><Localized  fields={["title"]} element={<RemoteChoice title={bulkField === 'telecalleremail' ? 'Telecaller' : 'Counsellor'} endpoint="/counsellors" params={bulkField === 'telecalleremail' ? { assignmentrole: 'telecaller' } : {}} value={bulkValue} onAdd={() => openAdd("counsellor")} onChange={setBulkValue} />}/><TextField label={<UiText text="Selected email"/>}  value={bulkValue?.email || ''} InputProps={{ readOnly: true }} /></Stack> : <Autocomplete options={bulkField === "admissionstatus" ? ["Admitted", "Not admitted"] : ["Yes", "No"]} value={bulkValue} onChange={(_, value) => setBulkValue(value)} renderInput={params => <TextField {...params} label={<UiText text="New value"/>}  />} />}
      <Stack direction="row" spacing={1} sx={{ mt: 2 }}><Button variant="contained" disabled={busy || !bulkValue} onClick={applyBulk}><UiText text={busy ? "Updating..." : "Apply to selected leads"}/></Button><Button disabled={busy} onClick={() => setBulkField("")}><UiText text="Cancel"/></Button></Stack>
    </DialogContent></Dialog>
    <Dialog open={Boolean(embedded)} fullWidth maxWidth="xl" onClose={() => { setEmbedded(""); setRefresh(v => v + 1); }}><DialogTitle><UiText text="Add details"/><Localized  fields={["title"]} element={<IconButton title="Close" sx={{ float: "right" }} onClick={() => { setEmbedded(""); setRefresh(v => v + 1); }}><Close /></IconButton>}/></DialogTitle><DialogContent sx={{ p: 0, height: "80vh" }}>{embedded && <iframe title="Add master data" src={`${embedded}?embedded=1${dashboard ? `&dashboardyear=${encodeURIComponent(dashboard.academicyear)}` : ''}`} style={{ border: 0, width: "100%", height: "100%" }} />}</DialogContent></Dialog>
  </>;
}

const gridPageSizes = [25, 50, 100];

export default function Crm2Page({ entity = "leads", mode = '', campusWalkin=false }) {
  const title = mode === 'my' ? 'My leads' : mode === 'agent' ? 'Agent lead add' : entity === "leads" ? "Lead master" : `${crm2Masters[entity]} master`;
  return <Localized  fields={["title"]} element={<MenuPageShell title={`CRM 2 · ${campusWalkin?'Campus walkin leads':title}`}><Crm2Content key={`${entity}-${mode}`} entity={entity} mode={mode} campusWalkin={campusWalkin} /></MenuPageShell>}/>;
}

function Crm2InteractionPicker() {
  const [lead, setLead] = useState(null), [notice, setNotice] = useState(null), [embedded, setEmbedded] = useState(""), [refresh, setRefresh] = useState(0);
  const notify = (text, severity = "success") => setNotice({ text, severity });
  const close = () => { setEmbedded(""); setRefresh(value => value + 1); };
  return <Stack spacing={2}>
    <RemoteChoice title="Select lead" endpoint="/lead-options" value={lead} onAdd={() => setEmbedded("/crm2-leads")} onChange={setLead} />
    {lead && <Paper><Crm2Interactions key={lead._id} lead={lead} Choice={RemoteChoice} onAdd={kind => setEmbedded(`/crm2-${kind}-master`)} notify={notify} refresh={refresh} onSaved={value => setLead(previous => previous?._id === value._id ? { ...previous, ...value } : previous)} /></Paper>}
    <Snackbar open={Boolean(notice)} autoHideDuration={7000} anchorOrigin={{ vertical: "bottom", horizontal: "center" }} onClose={() => setNotice(null)}><Alert variant="filled" severity={notice?.severity || "success"} onClose={() => setNotice(null)}><UiText text={notice?.text}/></Alert></Snackbar>
    <Dialog open={Boolean(embedded)} fullWidth maxWidth="xl" onClose={close}><DialogTitle><UiText text="Add details"/><Localized  fields={["title"]} element={<IconButton title="Close" sx={{ float: "right" }} onClick={close}><Close /></IconButton>}/></DialogTitle><DialogContent sx={{ p: 0, height: "80vh" }}>{embedded && <iframe title="Add CRM 2 data" src={`${embedded}?embedded=1`} style={{ border: 0, width: "100%", height: "100%" }} />}</DialogContent></Dialog>
  </Stack>;
}

export function Crm2InteractionsPage() {
  return <MenuPageShell title="CRM 2 - Interactions"><Crm2InteractionPicker /></MenuPageShell>;
}
