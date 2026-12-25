import {UiTemplate} from '../localization/Localized';
/* localized dynamic presentation */
/* localized dynamic print labels */
/* localized print templates */
import {printUi} from '../localization/printUi';
/* localized report labels */
import {useUiLocale} from '../localization/Localized';
import {translateUi} from '../localization';
/* localized dynamic props */
import Localized, {UiText} from '../localization/Localized';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Autocomplete, Box, Button, Checkbox, Chip, Dialog, DialogContent, DialogTitle, Grid, IconButton, LinearProgress, Paper, Snackbar, Stack, TextField, Typography } from '@mui/material';
import { Add, BarChart as BarChartIcon, Close, Download, Groups, HowToReg, PersonOutline, PieChartOutline, Print, Refresh, School, Visibility } from '@mui/icons-material';
import { DataGrid, GridToolbar } from '@mui/x-data-grid';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import * as XLSX from 'xlsx';
import MenuPageShell from './MenuPageShell';
import ep1 from '../api/ep1';
import global1 from './global1';
import { printColours } from '../utils/colourSkin';
const root = '/api/v2/crm2';
const scope = () => ({ colid: global1.colid });
const colors = ['#2775b6','#199974','#cf8032','#9569b8','#d45570','#4b8b94'];
const reportPanelSx = { borderRadius: 2, borderColor: 'divider', bgcolor: 'background.paper', boxShadow: '0 2px 10px rgba(30,55,80,0.055)' };
const summaryIcons = [Groups, HowToReg, PersonOutline, School];
const labels = { name: 'Lead name', academicyear: 'Academic year', program: 'Programs interested', programcode: 'Program codes', crmcategory: 'CRM category', admitted: 'Admitted', dateadded: 'Date added', counsellorname: 'Counselor', counselloremail: 'Counselor email', stage: 'Stage', stagetime: 'Stage time', programs: 'Program interests' };
const title = field => labels[field] || field.replace(/\./g, ' / ').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, value => value.toUpperCase());
const primary = ['name','email','phone','academicyear','program','programcode','pipeline','source','admitted','active','counsellorname','stage','dateadded'];
const masterPaths = { source: '/crm2-source-master', pipeline: '/crm2-pipeline-master', type: '/crm2-type-master', crmcategory: '/crm2-category-master', leadrating: '/crm2-leadrating-master', case: '/crm2-case-master', distributiontype: '/crm2-distributiontype-master', Mediumofinstruction: '/crm2-mediumofinstruction-master', quota: '/crm2-quota-master', admissionoffice: '/crm2-admissionoffice-master', agentname: '/crm2-agent-master', country: '/crm2-address-master', state: '/crm2-address-master', city: '/crm2-address-master', 'documents.documentname': '/crm2-document-master', 'interactions.mode': '/crm2-interactionmode-master', program: '/programmanagement', programcode: '/programmanagement', 'programsinterested.program': '/programmanagement', 'programsinterested.programcode': '/programmanagement' };
const summaryFields = ['programs','pipeline','source','crmcategory','category','case','type','admitted'];
export function leadReportValue(row, field) {
  if (field === 'program' || field === 'programcode') return [...new Set((row.programsinterested || []).map(item => item[field]).filter(Boolean))].join('; ');
  if (field === 'academicyear' && !String(row.academicyear || '').trim()) return [...new Set((row.programsinterested || []).map(item => item.academicyear).filter(Boolean))].join('; ');
  const read = (value, parts) => Array.isArray(value) ? value.flatMap(item => read(item, parts)) : !parts.length ? [value] : value == null ? [] : read(value[parts[0]], parts.slice(1));
  return read(row, field.split('.')).filter(value => value != null).map(value => ['dateadded','stagetime','createdAt','updatedAt','followupdate','campusvisitdate','joiningdate'].includes(field) && Number.isFinite(Date.parse(value)) ? new Date(value).toLocaleString('en-GB') : typeof value === 'object' ? JSON.stringify(value) : String(value)).join('; ');
}
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
export function leadReportHtml(result, columns, filters = '', charts = []) {
  const institution = result.institution || {}, logo = institution.logolink || institution.logo || '';
  return `<!doctype html><html><head><title>${printUi("CRM 2 Lead Report")}</title><style>@page{size:A4 landscape;margin:10mm}body{font:11px Arial;color:#000;margin:16px}header{text-align:center;margin-bottom:16px}header img{max-width:120px;max-height:65px}h1{font-size:21px;margin:5px}h2{font-size:16px}table{width:100%;border-collapse:collapse;table-layout:fixed}th,td{border:1px solid #666;padding:5px;text-align:left;overflow-wrap:anywhere}th{background:#edf3fa}thead{display:table-header-group}tr{break-inside:avoid}.charts{display:grid;grid-template-columns:1fr 1fr;gap:15px}.chart{break-inside:avoid}.chart svg{width:100%;height:235px}.summary{display:flex;gap:25px;flex-wrap:wrap}.details{break-before:page}.filter{white-space:pre-wrap;margin:12px 0}@media print{body{margin:0}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}}</style></head><body><header>${/^https?:\/\//i.test(logo) ? `<img src="${escape(logo)}" alt="Institution logo">` : ''}<h1>${escape(institution.institutionname || institution.name || '')}</h1><div>${escape(institution.address || '')}</div><h2>${printUi("CRM 2 Lead Report")}</h2><div>${escape(new Date().toLocaleString('en-GB'))}</div></header><div class="summary"><strong>Leads: ${result.total || 0}</strong><strong>Admitted: ${(result.summary?.admitted || []).find(row => row.name.toLowerCase() === 'yes')?.count || 0}</strong><strong>Active: ${(result.summary?.active || []).find(row => row.name.toLowerCase() === 'yes')?.count || 0}</strong></div><div class="filter">${escape(filters || 'All leads')}</div><div class="charts">${charts.map(chart => `<section class="chart"><h3>${escape(chart.title)}</h3>${chart.svg}</section>`).join('')}</div><h2>${printUi("Summary")}</h2><table><thead><tr><th>${printUi("Summary")}</th><th>${printUi("Value")}</th><th>${printUi("Leads")}</th></tr></thead><tbody>${Object.entries(result.summary || {}).flatMap(([field,values]) => values.map(row => `<tr><td>${escape(translateUi(title(field)))}</td><td>${escape(row.name)}</td><td>${row.count}</td></tr>`)).join('')}</tbody></table><h2 class="details">Lead details (${result.data.length})</h2><table><thead><tr>${columns.map(field => `<th>${escape(translateUi(title(field)))}</th>`).join('')}</tr></thead><tbody>${result.data.map(row => `<tr>${columns.map(field => `<td>${escape(leadReportValue(row,field))}</td>`).join('')}</tr>`).join('')}</tbody></table></body></html>`;
}
function FilterValues({ definition, values, onChange, onAdd, revision }) {
  const [options, setOptions] = useState([]), [search, setSearch] = useState(''), [open, setOpen] = useState(false), [busy, setBusy] = useState(false);
  useEffect(() => { setOptions([]); setSearch(''); }, [definition?.field]);
  useEffect(() => {
    if (!open || definition?.options?.length || definition?.type !== 'String') return;
    const controller = new AbortController();
    const timer = setTimeout(() => { setBusy(true); ep1.get(`${root}/lead-report-options`, { params: { ...scope(), field: definition.field, search }, signal: controller.signal }).then(res => setOptions(res.data.data || [])).catch(() => {}).finally(() => { if (!controller.signal.aborted) setBusy(false); }); }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [open, search, definition, revision]);
  const choices = definition?.type === 'Boolean' ? ['Yes','No'] : definition?.options?.length ? definition.options : options;
  if (definition?.type === 'Date' || definition?.type === 'Number') return <TextField fullWidth size="small" type={definition.type === 'Date' ? 'date' : 'number'} label={<UiText text="Filter value"/>}  InputLabelProps={{ shrink: true }} value={values?.[0] ?? ''} onChange={event => onChange([event.target.value])} />;
  const path = masterPaths[definition?.field];
  return <Autocomplete multiple freeSolo size="small" disableCloseOnSelect options={path ? [{ add: true }, ...choices] : choices} value={values || []} getOptionLabel={option => option?.add ? `+ Add ${title(definition.field)}` : String(option)} loading={busy} onOpen={() => setOpen(true)} onClose={() => setOpen(false)} onInputChange={(_,value,reason) => { if (reason === 'input') setSearch(value); }} onChange={(_,value) => value.some(option => option?.add) ? onAdd(path) : onChange(value)} renderOption={(props, option, state) => <li {...props}>{!option?.add && <Checkbox size="small" checked={state.selected} />}{option?.add ? `+ Add ${title(definition.field)}` : option}</li>} renderInput={params => <TextField {...params} label={<UiText text="Filter values"/>}  />} />;
}
export default function Crm2LeadReportPage() {useUiLocale();
  const [fields, setFields] = useState([]), [programOptions, setProgramOptions] = useState([]), [programs, setPrograms] = useState([]), [programSearch, setProgramSearch] = useState('');
  const [filters, setFilters] = useState([]), [dateField, setDateField] = useState('dateadded'), [dateFrom, setDateFrom] = useState(''), [dateTo, setDateTo] = useState('');
  const [result, setResult] = useState(null), [query, setQuery] = useState(null), [page, setPage] = useState({ page: 0, pageSize: 25 }), [columns, setColumns] = useState(primary);
  const [busy, setBusy] = useState(false), [notice, setNotice] = useState(''), [preview, setPreview] = useState(''), [previewBusy, setPreviewBusy] = useState(false), [detail, setDetail] = useState(null);
  const [master, setMaster] = useState(''), [masterLoading, setMasterLoading] = useState(false), [masterRevision, setMasterRevision] = useState(0);
  const openMaster = path => { setMasterLoading(true); setMaster(path); };
  const closeMaster = () => { setMaster(''); setMasterRevision(value => value + 1); };
  const chartsRef = useRef(null), frameRef = useRef(null);
  useEffect(() => {
    const controller = new AbortController();
    if (!Number.isFinite(Number(global1.colid)) || Number(global1.colid) <= 0) { setNotice('Your institution session is unavailable. Please sign in again.'); return; }
    const initialQuery = { filters: '[]', programcodes: '[]', dateField: 'dateadded', dateFrom: '', dateTo: '' };
    setBusy(true);
    ep1.get(`${root}/lead-report`, { params: { ...scope(), ...initialQuery, skip: 0, limit: 25 }, signal: controller.signal }).then(res => { setResult(res.data); setQuery(initialQuery); }).catch(err => { if (!controller.signal.aborted) setNotice(err.response?.data?.message || err.message); }).finally(() => { if (!controller.signal.aborted) setBusy(false); });
    return () => controller.abort();
  }, []);
  useEffect(() => { if (!global1.colid) return; ep1.get(`${root}/lead-report-options`, { params: scope() }).then(res => setFields(res.data.fields || [])).catch(err => setNotice(err.response?.data?.message || err.message)); }, []);
  useEffect(() => {
    if (!global1.colid) return;
    const controller = new AbortController(), timer = setTimeout(() => ep1.get(`${root}/lead-report-programs`, { params: { ...scope(), search: programSearch }, signal: controller.signal }).then(res => setProgramOptions(res.data.data || [])).catch(() => {}), 200);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [programSearch, masterRevision]);
  const currentQuery = () => ({ filters: JSON.stringify(filters.filter(filter => filter.field)), programcodes: JSON.stringify(programs.map(row => row.programcode)), dateField, dateFrom, dateTo });
  const run = async callback => { setBusy(true); try { await callback(); } catch (err) { setNotice(err.response?.data?.message || err.message); } finally { setBusy(false); } };
  const load = (selection = currentQuery(), pagination = { page: 0, pageSize: 25 }) => run(async () => {
    if (!Number.isFinite(Number(global1.colid)) || Number(global1.colid) <= 0) throw new Error('Your institution session is unavailable. Please sign in again.');
    const res = await ep1.get(`${root}/lead-report`, { params: { ...scope(), ...selection, skip: pagination.page * pagination.pageSize, limit: pagination.pageSize } });
    setResult(res.data); setQuery(selection); setPage(pagination);
  });
  const allFields = useMemo(() => [...new Set([...primary, ...fields.map(field => field.field), 'programsinterested','education','documents','interactions'])], [fields]);
  const detailsColumns = useMemo(() => [{ field: 'details', headerName: '', width: 70, sortable: false, renderCell: params => <Localized  fields={["title"]} element={<IconButton title="View lead details" onClick={() => setDetail(params.row)}><Visibility /></IconButton>}/> }, ...allFields.map(field => ({ field, headerName: title(field), minWidth: /email|program/.test(field) ? 220 : 160, valueGetter: params => leadReportValue(params.row,field) }))], [allFields]);
  const filterText = selection => { const codes = JSON.parse(selection.programcodes || '[]'), activeFilters = JSON.parse(selection.filters || '[]'); return [codes.length ? `Program codes: ${codes.join(', ')}` : '', ...activeFilters.filter(row => row.values?.length).map(row => `${title(row.field)} ${row.operator || 'in'} ${row.values.join(', ')}`), selection.dateFrom || selection.dateTo ? `${title(selection.dateField)}: ${selection.dateFrom || 'Any'} to ${selection.dateTo || 'Any'}` : ''].filter(Boolean).join('\n'); };
  const exportResult = async () => (await ep1.get(`${root}/lead-report`, { params: { ...scope(), ...query, export: 'true' } })).data;
  const download = () => run(async () => {
    const data = await exportResult(), book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(data.data.map(row => Object.fromEntries(columns.map(field => [title(field), leadReportValue(row,field)])))), 'Leads');
    XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(Object.entries(data.summary).flatMap(([field,values]) => values.map(row => ({ Summary: title(field), Value: row.name, Leads: row.count })))), 'Summary'); XLSX.writeFile(book, 'crm2_lead_report.xlsx');
  });
  const printPreview = () => run(async () => {
    const data = await exportResult();
    const charts = Array.from(chartsRef.current?.querySelectorAll('[data-chart]') || []).flatMap(node => {
      const original = node.querySelector('svg.recharts-surface'); if (!original) return [];
      const svg = original.cloneNode(true); svg.setAttribute('viewBox', `0 0 ${original.getAttribute('width')} ${original.getAttribute('height')}`); svg.setAttribute('width', '100%');
      return [{ title: title(node.getAttribute('data-chart')), svg: new XMLSerializer().serializeToString(svg) }];
    });
    setPreviewBusy(true); setPreview(leadReportHtml(data, columns, filterText(query), charts));
  });
  const patchFilter = (index, changes) => setFilters(previous => previous.map((row,i) => i === index ? { ...row, ...changes } : row));
  return <MenuPageShell title="CRM 2 Lead report"><Stack spacing={2} sx={{ p: { xs: 2, md: 3 } }}><Typography variant="h5"><UiText text="Lead report"/></Typography>{busy && <LinearProgress />}
    <Grid container spacing={2}><Grid item xs={12} md={8}><Autocomplete multiple size="small" disableCloseOnSelect options={[{ add: true }, ...programOptions]} value={programs} isOptionEqualToValue={(a,b) => a.programcode === b.programcode} getOptionLabel={row => row.add ? '+ Add Program' : `${row.program} (${row.programcode})`} onInputChange={(_,value,reason) => { if (reason === 'input') setProgramSearch(value); }} onChange={(_,value) => value.some(row => row.add) ? openMaster('/programmanagement') : setPrograms(value)} renderOption={(props,row,state) => <li {...props}>{!row.add && <Checkbox size="small" checked={state.selected} />}{row.add ? '+ Add Program' : `${row.program} (${row.programcode})`}</li>} renderInput={params => <Localized  fields={["label"]} element={<TextField {...params} label={<UiText text="Programs interested"/>}  />}/>} /></Grid><Grid item xs={12} md={4}><TextField fullWidth size="small" label={<UiText text="Program codes"/>}  value={programs.map(row => row.programcode).join(', ')} InputProps={{ readOnly: true }} /></Grid></Grid>
    {filters.map((filter,index) => { const definition = fields.find(field => field.field === filter.field); return <Grid container spacing={1} key={index}><Grid item xs={12} md={4}><Autocomplete size="small" options={fields} value={definition || null} getOptionLabel={field => field.label || title(field.field)} onChange={(_,field) => patchFilter(index, { field: field?.field || '', operator: 'in', values: [] })} renderInput={params => <TextField {...params} label={<UiText text="Filter field"/>}  />} /></Grid><Grid item xs={12} md={2}><Autocomplete size="small" options={definition?.type === 'Number' || definition?.type === 'Date' ? ['in','gte','lte'] : definition?.type === 'Boolean' ? ['in'] : ['in','contains']} value={filter.operator || 'in'} getOptionLabel={value => ({ in: 'Matches any', contains: 'Contains', gte: 'At least / from', lte: 'At most / through' }[value])} onChange={(_,value) => patchFilter(index, { operator: value || 'in' })} renderInput={params => <TextField {...params} label={<UiText text="Condition"/>}  />} /></Grid><Grid item xs={10} md={5}><FilterValues definition={definition} values={filter.values} onChange={values => patchFilter(index, { values })} onAdd={openMaster} revision={masterRevision} /></Grid><Grid item xs={2} md={1}><Localized  fields={["title"]} element={<IconButton title="Remove filter" onClick={() => setFilters(previous => previous.filter((_,i) => i !== index))}><Close /></IconButton>}/></Grid></Grid>; })}
    <Stack direction="row" useFlexGap flexWrap="wrap" spacing={1}><Button startIcon={<Add />} onClick={() => setFilters(previous => [...previous, { field: 'admitted', operator: 'in', values: [] }])}><UiText text="Add filter"/></Button><Autocomplete size="small" sx={{ minWidth: 180 }} options={fields.filter(field => field.type === 'Date')} value={fields.find(field => field.field === dateField) || null} getOptionLabel={field => field.label || title(field.field)} onChange={(_,value) => setDateField(value?.field || 'dateadded')} renderInput={params => <TextField {...params} label={<UiText text="Date range field"/>}  />} /><Localized  fields={["label"]} element={<TextField size="small" type="date" label={<UiText text="From date"/>}  InputLabelProps={{ shrink: true }} value={dateFrom} onChange={event => setDateFrom(event.target.value)} />}/><Localized  fields={["label"]} element={<TextField size="small" type="date" label={<UiText text="To date"/>}  InputLabelProps={{ shrink: true }} value={dateTo} onChange={event => setDateTo(event.target.value)} />}/><Button disabled={busy} startIcon={<Refresh />} variant="contained" onClick={() => load()}><UiText text="Load report"/></Button><Button onClick={() => { setPrograms([]); setFilters([]); setDateFrom(''); setDateTo(''); setResult(null); setQuery(null); }}><UiText text="Reset"/></Button></Stack>
    {result && <>
      {!result.total && <Alert severity="info"><UiText text="No leads match the selected filters."/></Alert>}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2,minmax(0,1fr))', md: 'repeat(4,minmax(0,1fr))' }, gap: 2 }}>{[['Total leads', result.total], ['Admitted', (result.summary.admitted || []).find(row => row.name.toLowerCase() === 'yes')?.count || 0], ['Active leads', (result.summary.active || []).find(row => row.name.toLowerCase() === 'yes')?.count || 0], ['Programs', result.summary.programs?.length || 0]].map(([name,value],index) => {
        const Icon = summaryIcons[index];
        return <Paper key={name} data-testid="lead-summary-card" variant="outlined" sx={{ ...reportPanelSx, p: { xs: 2, md: 2.5 }, borderLeft: `4px solid ${colors[index]}`, minHeight: 132, height: '100%' }}><Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}><Typography variant="body2" fontWeight={600} color="text.secondary">{name}</Typography><Box sx={{ width: 36, height: 36, flexShrink: 0, borderRadius: 2, display: 'grid', placeItems: 'center', color: colors[index], bgcolor: `${colors[index]}12` }}><Icon fontSize="small" /></Box></Stack><Typography variant="h4" fontWeight={700} sx={{ mt: 1 }}>{Number(value).toLocaleString('en-IN')}</Typography></Paper>;
      })}</Box>
      <Box ref={chartsRef} sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0,1fr)', md: 'repeat(2,minmax(0,1fr))' }, gap: 2.5 }}>
        {summaryFields.map((field,index) => <Paper data-testid="lead-chart-card" data-chart={field} variant="outlined" key={field} sx={{ ...reportPanelSx, minWidth: 0, p: { xs: 2, md: 2.5 }, display: 'flex', flexDirection: 'column' }}>
          <Stack direction="row" alignItems="center" spacing={1.25} sx={{ pb: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
            <Box sx={{ width: 32, height: 32, flexShrink: 0, borderRadius: 2, display: 'grid', placeItems: 'center', color: colors[index % colors.length], bgcolor: `${colors[index % colors.length]}12` }}>{index % 2 ? <PieChartOutline fontSize="small" /> : <BarChartIcon fontSize="small" />}</Box>
            <Typography variant="h6" sx={{ fontSize: 18, fontWeight: 600 }}>{title(field)}</Typography>
          </Stack>
          <Box sx={{ height: 300, mt: 1.5 }}><ResponsiveContainer width="100%" height="100%">
            {index % 2 ? <PieChart><Localized  fields={["label"]} element={<Pie data={result.summary[field] || []} dataKey="count" nameKey="name" outerRadius={100} innerRadius={48} paddingAngle={2} label={({ percent }) => `${Math.round(percent * 100)}%`}>{(result.summary[field] || []).map((row,i) => <Cell key={row.name} fill={colors[i % colors.length]} />)}</Pie>}/><Tooltip /></PieChart>
              : <BarChart data={result.summary[field] || []} margin={{ bottom: 30, right: 20, left: 20 }}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" interval={0} angle={-25} textAnchor="end" height={90} tick={{ fontSize: 11 }} tickFormatter={value => String(value).length > 20 ? `${String(value).slice(0,17)}...` : value} axisLine={false} tickLine={false} /><YAxis allowDecimals={false} axisLine={false} tickLine={false} /><Tooltip /><Bar dataKey="count" name={translateUi("Leads")} fill={colors[index % colors.length]} radius={[4,4,0,0]} maxBarSize={56} /></BarChart>}
          </ResponsiveContainer></Box>
          <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ pt: 1.5, mt: 'auto', borderTop: '1px solid', borderColor: 'divider', maxHeight: 112, overflowY: 'auto', minHeight: 45 }}>
            {(result.summary[field] || []).map((row,i) => <Localized key={row.name} fields={["title","label"]} element={<Chip size="small" variant="outlined" title={`${row.name}: ${row.count}`} sx={{ maxWidth: '100%', '& .MuiChip-label': { overflow: 'hidden', textOverflow: 'ellipsis' }, borderColor: `${colors[index % 2 ? i % colors.length : index % colors.length]}45` }} key={row.name} label={<UiTemplate template="__ARG_0__: __ARG_1__" values={[row.name,row.count]}/>}  />}/>)}
          </Stack>
        </Paper>)}
      </Box>
      <Paper variant="outlined" sx={{ ...reportPanelSx, overflow: 'hidden' }}>
        <Stack spacing={2} sx={{ p: 2.5, borderBottom: '1px solid', borderColor: 'divider' }}><Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={1.5}><Stack direction="row" spacing={1} alignItems="center"><Typography variant="h6" fontWeight={600}><UiText text="Lead details"/></Typography><Localized  fields={["label"]} element={<Chip size="small" label={<UiTemplate template="__ARG_0__ leads" values={[result.total]}/>}  />}/></Stack><Stack direction="row" spacing={1}><Button variant="outlined" startIcon={<Download />} disabled={busy} onClick={download}><UiText text="Export Excel"/></Button><Button variant="outlined" startIcon={<Print />} disabled={busy} onClick={printPreview}><UiText text="Print preview"/></Button></Stack></Stack><Autocomplete multiple limitTags={6} size="small" disableCloseOnSelect options={allFields} value={columns} getOptionLabel={title} onChange={(_,value) => setColumns(value.length ? value : primary)} renderInput={params => <TextField {...params} label={<UiText text="Report columns"/>}  />} /></Stack>
        <Box sx={{ height: 560 }}><Localized  fields={["columns"]} element={<DataGrid sx={{ border: 0, '& .MuiDataGrid-columnHeaders': { bgcolor: 'action.hover' }, '& .MuiDataGrid-cell': { borderColor: 'divider' } }} rows={result.data} getRowId={row => row._id} columns={detailsColumns} columnVisibilityModel={Object.fromEntries(allFields.map(field => [field, columns.includes(field)]))} onColumnVisibilityModelChange={model => setColumns(allFields.filter(field => model[field] !== false))} disableRowSelectionOnClick paginationMode="server" rowCount={result.total} paginationModel={page} onPaginationModelChange={value => load(query, value)} pageSizeOptions={[25,50,100]} loading={busy} slots={{ toolbar: GridToolbar }} />}/></Box>
      </Paper>
    </>}
    <Dialog open={!!preview} fullScreen onClose={() => setPreview('')}><DialogTitle><UiText text="Lead report print preview"/><Localized  fields={["title"]} element={<IconButton title="Close preview" sx={{ float: 'right' }} onClick={() => setPreview('')}><Close /></IconButton>}/></DialogTitle><DialogContent>{previewBusy && <LinearProgress />}<Button startIcon={<Print />} disabled={previewBusy} onClick={() => { frameRef.current.contentWindow.focus(); frameRef.current.contentWindow.print(); }}><UiText text="Print"/></Button>{preview && <iframe ref={frameRef} title="Lead report print preview" srcDoc={printColours(preview)} onLoad={() => setPreviewBusy(false)} style={{ width: '100%', height: '85vh', border: 0 }} />}</DialogContent></Dialog>
    <Dialog open={!!detail} maxWidth="lg" fullWidth onClose={() => setDetail(null)}><DialogTitle>{detail?.name}<Localized  fields={["title"]} element={<IconButton title="Close details" sx={{ float: 'right' }} onClick={() => setDetail(null)}><Close /></IconButton>}/></DialogTitle><DialogContent dividers>{detail && allFields.map(field => <Box key={field} sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '220px 1fr' }, gap: 1, py: 1, borderBottom: '1px solid', borderColor: 'divider', overflowWrap: 'anywhere' }}><Typography fontWeight={700}>{title(field)}</Typography><Typography>{leadReportValue(detail,field) || '-'}</Typography></Box>)}</DialogContent></Dialog>
    <Dialog open={!!master} fullWidth maxWidth="xl" onClose={closeMaster}><DialogTitle><UiText text="Add master data"/><Localized  fields={["title"]} element={<IconButton title="Close master" sx={{ float: 'right' }} onClick={closeMaster}><Close /></IconButton>}/></DialogTitle><DialogContent>{masterLoading && <LinearProgress />}{master && <iframe title="Add master data" src={`${master}?embedded=1`} onLoad={() => setMasterLoading(false)} style={{ width: '100%', height: '78vh', border: 0 }} />}</DialogContent></Dialog>
    <Snackbar open={!!notice} autoHideDuration={8000} onClose={() => setNotice('')} anchorOrigin={{ vertical: 'top', horizontal: 'center' }}><Alert severity="error" variant="filled" onClose={() => setNotice('')}><UiText text={notice}/></Alert></Snackbar>
  </Stack></MenuPageShell>;
}
