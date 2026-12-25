import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Alert, Autocomplete, Avatar, Box, Button, CardActionArea, Chip, InputAdornment, MenuItem, Skeleton, Stack, Tab, Tabs, TextField, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { CheckCircle, CompareArrowsOutlined, Download, PictureAsPdfOutlined, PrintOutlined, ErrorOutline, FactCheckOutlined, HourglassEmptyOutlined, LockOpenOutlined, LockOutlined, PendingActionsOutlined, Search, TaskAltOutlined, WarningAmberOutlined } from '@mui/icons-material';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip as ChartTooltip, XAxis, YAxis } from 'recharts';
import { api, card, Cancel, tableSx, CoursePicker, ProgramPicker, colors, Crumbs, Empty, errorText, fmtDate, ghostSx, Hero, inputSx, Modal, patternText, Pill, safeName, saveWorkbook, solidSx, theme, Tiles } from './AyurvedaExamUi';
import { useOverview } from './AyurvedaExamDashboard';
import { downloadPdf, finalMarksHtml, printHtml } from './AyurvedaExamPrint';

const PAGE = 'results';
const show = v => (v === null || v === undefined ? '—' : v);
const ready = p => p.status === 'Open' && p.examiners.length > 0 && p.examiners.filter(e => e.slot !== 3).every(e => e.submitted);
const resultColor = r => (r === 'Pass' ? colors.green : r === 'Fail' ? colors.red : r === 'Absent' ? colors.slate : colors.amber);
const bands = [['0–34', 0, 35], ['35–49', 35, 50], ['50–59', 50, 60], ['60–74', 60, 75], ['75–100', 75, 101]];

export function finalWorkbook({ exam, paper, rows, options, rules, finalised }) {
  const names = Object.fromEntries(paper.examiners.map(e => [e.slot, e.name]));
  const pass = Math.round(paper.totalmarks * (paper.passpercent ?? 50)) / 100;
  const head = ['Sr. No.', 'Reg. No.', 'Student name', `Examiner 1${names[1] ? ` (${names[1]})` : ''}`, `Examiner 2${names[2] ? ` (${names[2]})` : ''}`, `Examiner 3${names[3] ? ` (${names[3]})` : ''}`, 'Difference', `Final marks (out of ${paper.totalmarks})`, 'Result', 'Remarks'];
  const count = r => rows.filter(x => x.result === r).length;
  const top = [
    [exam?.title || 'Examination'],
    [`${exam?.group || ''} examination · ${exam?.month || ''} ${exam?.year || ''}`],
    [`Program: ${paper.program} (${paper.programcode})    Semester: ${paper.semester}    Academic year: ${paper.academicyear}`],
    [`Subject: ${paper.course}    Subject code: ${paper.coursecode}    Total marks: ${paper.totalmarks}    Pass marks: ${pass}`],
    [`Rule: ${rules[options.rule] || options.rule}${options.rule === 'thirdIfDiff' ? ` (limit ${options.limitPercent}%)` : ''}    ${finalised ? `Finalised on ${fmtDate(String(paper.finalisedAt || '').slice(0, 10))}` : 'DRAFT – not finalised'}`],
    []
  ];
  const body = rows.map((r, i) => [i + 1, r.regno, r.name, show(r.m1), show(r.m2), show(r.m3), r.diff ?? '', r.final ?? '', r.result || '', r.note || '']);
  const foot = [[], ['Appeared', rows.length - count('Absent'), '', 'Pass', count('Pass'), '', 'Fail', count('Fail'), 'Absent', count('Absent')], [], [], ['Examiner 1', '', '', 'Examiner 2', '', '', 'Examiner 3', '', 'Controller of Examinations']];
  return [{ name: 'Final marks', rows: [...top, head, ...body, ...foot], widths: [7, 16, 30, 18, 18, 18, 11, 16, 10, 34], merges: top.slice(0, 5).map((_, r) => ({ s: { r, c: 0 }, e: { r, c: 9 } })) }];
}
function examinerSheet(paper, questions, sheet, students) {
  const e = paper.examiners.find(x => x.slot === sheet.slot);
  const head = ['Reg. No.', 'Student name', ...(sheet.mode === 'question' ? questions.map(q => q.key) : []), 'Total', 'Absent'];
  const rows = students.map(s => { const en = sheet.entries?.[s._id]; return [s.regno, s.name, ...(sheet.mode === 'question' ? questions.map(q => en?.answers?.[q.key] ?? '') : []), en?.absent ? 'AB' : en?.total ?? '', en?.absent ? 'Yes' : '']; });
  return { name: `Examiner ${sheet.slot}`, rows: [[`Examiner ${sheet.slot}: ${e?.name || ''} (${sheet.examineremail || e?.email || ''})`], [`${paper.course} (${paper.coursecode}) · ${sheet.submitted ? 'Submitted' : 'Not submitted'}`], [], head, ...rows], widths: [16, 28, ...head.slice(2).map(() => 7)] };
}

const CompareTable = memo(function CompareTable({ rows, view, search }) {
  const q = search.trim().toLowerCase();
  const list = rows.filter(r => (view === 'All' || (view === 'Big difference' && r.flag) || (view === 'Missing' && r.final === null) || r.result === view) && (!q || `${r.regno} ${r.name}`.toLowerCase().includes(q)));
  return <Box sx={{ ...card(theme.main, false), '&:before': { display: 'none' }, overflow: 'auto', maxHeight: '60vh', '& table': { width: '100%', borderCollapse: 'separate', borderSpacing: 0, fontSize: 14 }, '& th, & td': { px: 1.5, py: 1, borderBottom: '1px solid #eef2f7', whiteSpace: 'nowrap', bgcolor: 'background.paper', textAlign: 'center' }, '& th': { position: 'sticky', top: 0, zIndex: 1, bgcolor: '#f8fafc', fontSize: 12, fontWeight: 800, color: '#475569' }, '& tr.flag td': { bgcolor: alpha(colors.amber, 0.07) }, ...tableSx }}>
    <table>
      <thead><tr><th>#</th><th className="l">Reg no</th><th className="l">Student</th><th>Examiner 1</th><th>Examiner 2</th><th>Examiner 3</th><th>Difference</th><th>Final</th><th>Result</th><th className="l">Note</th></tr></thead>
      <tbody>{list.map((r, i) => <tr key={r.studentid} className={r.flag ? 'flag' : undefined}>
        <td>{i + 1}</td><td className="l b">{r.regno}</td><td className="l">{r.name}</td><td>{show(r.m1)}</td><td>{show(r.m2)}</td><td>{show(r.m3)}</td>
        <td>{r.diff === null ? '—' : r.flag ? <Pill icon={<WarningAmberOutlined />} label={r.diff} color={colors.amber} /> : r.diff}</td>
        <td className="t">{show(r.final)}</td><td>{r.result ? <Pill label={r.result} color={resultColor(r.result)} /> : <Pill label="Pending" color={colors.amber} />}</td><td className="l m">{r.note}</td>
      </tr>)}</tbody>
    </table>
    {!list.length && <Typography color="text.secondary" sx={{ p: 3, textAlign: 'center' }}>No students in this view.</Typography>}
  </Box>;
});

function ExaminerView({ paper, questions, sheet, students, slot, onUnlock }) {
  const e = paper.examiners.find(x => x.slot === slot);
  if (!e) return <Empty title={`No examiner ${slot}`} text="This examiner was not assigned for the course." />;
  if (!sheet) return <Empty icon={HourglassEmptyOutlined} title={`${e.name} has not started`} text="No marks have been saved by this examiner yet." />;
  const entered = students.filter(s => { const en = sheet.entries?.[s._id]; return en && (en.absent || en.total !== null); }).length;
  return <Box>
    <Stack direction={{ xs: 'column', sm: 'row' }} gap={1.5} alignItems={{ sm: 'center' }} sx={{ mb: 1.5 }}>
      <Avatar sx={{ bgcolor: alpha(theme.main, 0.14), color: theme.main, fontWeight: 800 }}>{slot}</Avatar>
      <Box sx={{ flex: 1 }}><Typography sx={{ fontWeight: 800 }}>{e.name}</Typography><Typography variant="caption" color="text.secondary">{sheet.examineremail} · {sheet.mode === 'question' ? 'Question-wise' : 'Total marks'} · {entered}/{students.length} entered · last saved {new Date(sheet.updatedAt).toLocaleString('en-IN')}</Typography></Box>
      <Pill icon={sheet.submitted ? <CheckCircle /> : <PendingActionsOutlined />} label={sheet.submitted ? 'Submitted' : 'Draft'} color={sheet.submitted ? colors.green : colors.amber} />
      <Button sx={ghostSx} startIcon={<Download />} onClick={() => saveWorkbook([examinerSheet(paper, questions, sheet, students)], `${safeName(paper.coursecode)}_examiner${slot}.xlsx`)}>Download</Button>
      {e.parts ? paper.status === 'Open' && e.parts.filter(p => p.submitted).map(p => <Button key={p.id} sx={ghostSx} startIcon={<LockOpenOutlined />} onClick={() => onUnlock(slot, p)}>Unlock {e.parts.length > 1 ? p.name : 'for correction'}</Button>) : sheet.submitted && paper.status === 'Open' && <Button sx={ghostSx} startIcon={<LockOpenOutlined />} onClick={() => onUnlock(slot)}>Unlock for correction</Button>}
    </Stack>
    <Box sx={{ ...card(theme.main, false), '&:before': { display: 'none' }, overflow: 'auto', maxHeight: '60vh', '& table': { borderCollapse: 'separate', borderSpacing: 0, fontSize: 13.5 }, '& th, & td': { px: 1, py: 0.75, borderBottom: '1px solid #eef2f7', whiteSpace: 'nowrap', textAlign: 'center', bgcolor: 'background.paper' }, '& th': { position: 'sticky', top: 0, bgcolor: '#f8fafc', fontSize: 12, fontWeight: 800, color: '#475569' }, '& .reg': { position: 'sticky', left: 0 }, ...tableSx }}>
      <table><thead><tr><th className="l reg">Reg no</th><th className="l">Student</th>{sheet.mode === 'question' && questions.map(q => <th key={q.key}>{q.key}</th>)}<th>Total</th></tr></thead>
        <tbody>{students.map(s => { const en = sheet.entries?.[s._id]; return <tr key={s._id}><td className="l b reg">{s.regno}</td><td className="l">{s.name}</td>{sheet.mode === 'question' && questions.map(q => <td key={q.key}>{en?.absent ? '' : en?.answers?.[q.key] ?? ''}</td>)}<td className="t">{en?.absent ? <Pill label="AB" color={colors.red} /> : show(en?.total)}</td></tr>; })}</tbody></table>
    </Box>
  </Box>;
}

function Detail({ paperId, rules, roundings, onBack, client, pageKey }) {
  const [data, setData] = useState(null), [error, setError] = useState(''), [tab, setTab] = useState(0), [options, setOptions] = useState({ rule: 'average12', limitPercent: '15', rounding: 'none' }), [preview, setPreview] = useState(null), [previewError, setPreviewError] = useState(''), [view, setView] = useState('All'), [search, setSearch] = useState(''), [dialog, setDialog] = useState(null), [notice, setNotice] = useState(null);
  const load = useCallback(() => { setError(''); return client(pageKey, `/paper/${paperId}`).then(d => { setData(d); if (d.paper.finalrule) setOptions({ ...d.paper.finalrule, limitPercent: String(d.paper.finalrule.limitPercent ?? 15) }); }).catch(err => setError(errorText(err))); }, [paperId, client, pageKey]);
  useEffect(() => { load(); }, [load]);
  const finalised = data?.paper.status === 'Finalised';
  const limitError = !(Number(options.limitPercent) >= 0 && Number(options.limitPercent) <= 100) || String(options.limitPercent).trim() === '' ? 'Enter 0 to 100' : '';
  useEffect(() => {
    if (!data || finalised || limitError) return undefined;
    const timer = setTimeout(() => client(pageKey, `/paper/${paperId}/preview`, { ...options, limitPercent: Number(options.limitPercent) }).then(r => { setPreview(r.rows); setPreviewError(''); }).catch(err => setPreviewError(errorText(err))), 250);
    return () => clearTimeout(timer);
  }, [data, finalised, options, paperId, limitError, client, pageKey]);
  const rows = useMemo(() => (finalised ? (data?.results || []).map(r => ({ ...r, diff: [r.m1, r.m2, r.m3].filter(x => typeof x === 'number').length >= 2 ? Math.round((Math.max(...[r.m1, r.m2, r.m3].filter(x => typeof x === 'number')) - Math.min(...[r.m1, r.m2, r.m3].filter(x => typeof x === 'number'))) * 100) / 100 : null, flag: false })) : preview || []), [finalised, data, preview]);
  const stats = useMemo(() => {
    const finals = rows.filter(r => typeof r.final === 'number').map(r => r.final);
    return { pass: rows.filter(r => r.result === 'Pass').length, fail: rows.filter(r => r.result === 'Fail').length, absent: rows.filter(r => r.result === 'Absent').length, flag: rows.filter(r => r.flag).length, missing: rows.filter(r => r.final === null).length, avg: finals.length ? Math.round((finals.reduce((t, x) => t + x, 0) / finals.length) * 100) / 100 : '—', finals };
  }, [rows]);
  if (error) return <Alert severity="error" sx={{ borderRadius: '12px' }} action={<Button onClick={load}>Retry</Button>}>{error}</Alert>;
  if (!data) return <Stack gap={2}><Skeleton variant="rounded" height={110} sx={{ borderRadius: '18px' }} /><Skeleton variant="rounded" height={400} sx={{ borderRadius: '16px' }} /></Stack>;
  const { paper, exam, students, questions, sheets } = data;
  const chart = bands.map(([label, lo, hi]) => ({ label, count: stats.finals.filter(x => (x / paper.totalmarks) * 100 >= lo && (x / paper.totalmarks) * 100 < hi).length }));
  const download = () => saveWorkbook([...finalWorkbook({ exam, paper, rows, options, rules, finalised }), ...sheets.map(s => examinerSheet(paper, questions, s, students))], `${safeName(paper.coursecode)}_${safeName(exam?.month)}${exam?.year || ''}_final_marks${finalised ? '' : '_DRAFT'}.xlsx`);
  const statement = () => finalMarksHtml({ exam, paper, rows, finalised, ruleLabel: `${rules[options.rule] || options.rule}${options.rule === 'thirdIfDiff' ? ` (limit ${options.limitPercent}%)` : ''}` });
  const act = async (path, body, text) => { await client(pageKey, `/paper/${paperId}${path}`, body); setDialog(null); setNotice(text); setPreview(null); await load(); };
  return <Box>
    <Crumbs items={[{ label: 'Courses', onClick: onBack }, { label: `${paper.course} (${paper.coursecode})` }]} />
    <Box sx={{ ...card(finalised ? colors.violet : theme.main, false), p: 2.5, mb: 2 }}>
      <Stack direction={{ xs: 'column', md: 'row' }} gap={2} alignItems={{ md: 'center' }}>
        <Box sx={{ flex: 1 }}>
          <Stack direction="row" gap={1} sx={{ mb: 0.75 }} flexWrap="wrap"><Pill label={paper.coursecode} color={theme.main} /><Pill label={`${paper.programcode} · Sem ${paper.semester}`} color={colors.blue} /><Pill label={`${paper.totalmarks} marks · pass ${paper.passpercent}%`} color={colors.slate} />{finalised ? <Pill icon={<LockOutlined />} label={`Finalised ${fmtDate(String(paper.finalisedAt || '').slice(0, 10))}`} color={colors.violet} /> : <Pill label="Open" color={colors.amber} />}</Stack>
          <Typography sx={{ fontWeight: 800, fontSize: 20 }}>{paper.course}</Typography>
          <Typography color="text.secondary" sx={{ fontSize: 13.5 }}>{exam?.title} · {exam?.month} {exam?.year} · {students.length} students · {patternText(paper.pattern)}</Typography>
        </Box>
        <Button sx={ghostSx} startIcon={<PrintOutlined />} disabled={!rows.length} onClick={() => printHtml(statement())}>Print</Button>
        <Button sx={ghostSx} startIcon={<PictureAsPdfOutlined />} disabled={!rows.length} onClick={() => downloadPdf(statement(), `${safeName(paper.coursecode)}_statement_of_marks${finalised ? '' : '_DRAFT'}.pdf`)}>PDF</Button>
        <Button sx={ghostSx} startIcon={<Download />} disabled={!rows.length} onClick={download}>Excel</Button>
        {finalised ? <Button sx={ghostSx} startIcon={<LockOpenOutlined />} onClick={() => setDialog({ kind: 'reopen' })}>Reopen</Button>
          : <Button variant="contained" sx={solidSx} startIcon={<TaskAltOutlined />} disabled={!preview} onClick={() => setDialog({ kind: 'finalise' })}>Finalise</Button>}
      </Stack>
    </Box>
    {notice && <Alert severity="success" onClose={() => setNotice(null)} sx={{ mb: 2, borderRadius: '12px' }}>{notice}</Alert>}
    {data.unmarked > 0 && !finalised && <Alert severity="warning" sx={{ mb: 2, borderRadius: '12px' }}>{data.unmarked} student(s) have no attendance for this course. Mark them on Attendance before finalising.</Alert>}
    <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ '& .MuiTab-root.Mui-disabled': { bgcolor: 'transparent !important', color: '#94a3b8 !important' }, mb: 2, '& .MuiTab-root': { textTransform: 'none', fontWeight: 700 }, '& .Mui-selected': { color: `${theme.main} !important` }, '& .MuiTabs-indicator': { bgcolor: theme.main, height: 3, borderRadius: 3 } }}>
      <Tab icon={<CompareArrowsOutlined />} iconPosition="start" label="Compare and final marks" />
      {[1, 2, 3].map(slot => { const e = paper.examiners.find(x => x.slot === slot), s = sheets.find(x => x.slot === slot); return <Tab key={slot} disabled={!e} label={<Stack direction="row" gap={0.75} alignItems="center">Examiner {slot}{e ? `: ${e.name}` : ''}{s?.submitted && <CheckCircle sx={{ fontSize: 16, color: colors.green }} />}</Stack>} />; })}
    </Tabs>
    {tab > 0 ? <ExaminerView paper={paper} questions={questions} sheet={sheets.find(s => s.slot === tab)} students={students} slot={tab} onUnlock={(slot, part) => setDialog({ kind: 'unlock', slot, part })} /> : <>
      <Box sx={{ ...card(theme.main, false), p: 2.5, mb: 2 }}>
        <Typography sx={{ fontWeight: 800, mb: 1.5 }}>{finalised ? 'Rule used' : 'Choose how final marks are worked out'}</Typography>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '2fr 1fr 1fr' }, gap: 2 }}>
          <TextField select size="small" label="Rule" value={options.rule} disabled={finalised} sx={inputSx} onChange={e => setOptions(o => ({ ...o, rule: e.target.value }))}>{Object.entries(rules).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}</TextField>
          <TextField size="small" label="Difference limit" title="Students whose examiners differ by more than this are flagged" value={options.limitPercent} disabled={finalised} sx={inputSx} onChange={e => setOptions(o => ({ ...o, limitPercent: e.target.value }))} error={!!limitError} helperText={limitError || ' '} InputProps={{ endAdornment: <InputAdornment position="end">% of total</InputAdornment> }} />
          <TextField select size="small" label="Rounding" value={options.rounding} disabled={finalised} sx={inputSx} onChange={e => setOptions(o => ({ ...o, rounding: e.target.value }))}>{Object.entries(roundings).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}</TextField>
        </Box>
        {previewError && <Alert severity="error" sx={{ mt: 2, borderRadius: '12px' }}>{previewError}</Alert>}
      </Box>
      <Tiles tiles={[{ label: 'Pass', value: stats.pass, icon: CheckCircle, color: colors.green }, { label: 'Fail', value: stats.fail, icon: ErrorOutline, color: colors.red }, { label: 'Absent', value: stats.absent, icon: HourglassEmptyOutlined, color: colors.slate }, { label: 'Big difference', value: stats.flag, icon: WarningAmberOutlined, color: colors.amber }, { label: 'Average final', value: stats.avg, icon: FactCheckOutlined, color: colors.violet }]} />
      {stats.finals.length > 0 && <Box sx={{ ...card(colors.violet, false), p: 2.5, mb: 2 }}>
        <Typography sx={{ fontWeight: 800 }}>Final marks spread (% of total)</Typography>
        <Box sx={{ height: 200, mt: 1 }}><ResponsiveContainer><BarChart data={chart} margin={{ top: 8, right: 8, left: -12 }}><CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#e2e8f0" /><XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#64748b' }} /><YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#64748b' }} /><ChartTooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0' }} /><Bar dataKey="count" name="Students" radius={[6, 6, 0, 0]} maxBarSize={48} isAnimationActive={false}>{chart.map((c, i) => <Cell key={c.label} fill={i === 0 ? colors.red : [colors.amber, colors.cyan, colors.blue, colors.green][i - 1]} />)}</Bar></BarChart></ResponsiveContainer></Box>
      </Box>}
      <Stack direction={{ xs: 'column', md: 'row' }} gap={1.5} alignItems={{ md: 'center' }} sx={{ mb: 1.5 }}>
        <Stack direction="row" gap={1} flexWrap="wrap">{['All', 'Big difference', 'Missing', 'Pass', 'Fail', 'Absent'].map(v => <Chip key={v} label={v === 'Missing' ? `Missing (${stats.missing})` : v} onClick={() => setView(v)} sx={{ fontWeight: 700, borderRadius: '10px', ...(view === v ? { bgcolor: theme.main, color: '#fff', '&:hover': { bgcolor: theme.dark } } : { bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider' }) }} />)}</Stack>
        <Box sx={{ flex: 1 }} />
        <TextField size="small" placeholder="Find reg no or name" value={search} onChange={e => setSearch(e.target.value)} sx={{ ...inputSx, width: { md: 240 } }} InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment> }} />
      </Stack>
      {!rows.length && !previewError ? <Skeleton variant="rounded" height={300} sx={{ borderRadius: '16px' }} /> : <CompareTable rows={rows} view={view} search={search} />}
    </>}
    {dialog?.kind === 'finalise' && <ActionDialog title="Finalise final marks" text={`Final marks for ${students.length} students will be saved using “${rules[options.rule]}” and the course will be locked. Examiners can no longer change marks.`} warn={stats.missing ? `${stats.missing} student(s) still have no final marks; finalising will be refused until they are complete.` : stats.flag ? `${stats.flag} student(s) have a big difference between examiners. Check them first.` : ''} label="Finalise" onClose={() => setDialog(null)} onConfirm={() => act('/finalise', { ...options, limitPercent: Number(options.limitPercent) }, 'Final marks saved and the course is locked.')} />}
    {dialog?.kind === 'reopen' && <ActionDialog reason title="Reopen course" text="Reopening removes the saved final marks so examiners' sheets can be unlocked and the rule changed." label="Reopen" onClose={() => setDialog(null)} onConfirm={reason => act('/reopen', { reason }, 'Course reopened.')} />}
    {dialog?.kind === 'unlock' && <ActionDialog title={`Unlock ${dialog.part?.name || `examiner ${dialog.slot}`}`} text="The examiner can correct and submit the marks again." label="Unlock" onClose={() => setDialog(null)} onConfirm={() => act('/unlock', { slot: dialog.slot, ...(dialog.part ? { allotid: dialog.part.id } : {}) }, `Examiner ${dialog.slot} sheet unlocked.`)} />}
  </Box>;
}
function ActionDialog({ title, text, warn, label, reason, onClose, onConfirm }) {
  const [value, setValue] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState(''), [touched, setTouched] = useState(false);
  const bad = reason && value.trim().length < 5;
  return <Modal title={title} subtitle="Please confirm" onClose={onClose} actions={<><Cancel onClick={onClose} /><Button variant="contained" sx={solidSx} disabled={busy} onClick={async () => { setTouched(true); if (bad) return; setBusy(true); setError(''); try { await onConfirm(value.trim()); } catch (err) { setError(errorText(err)); setBusy(false); } }}>{busy ? 'Working…' : label}</Button></>}>
    {error && <Alert severity="error" sx={{ mb: 2, borderRadius: '12px' }}>{error}</Alert>}
    {warn && <Alert severity="warning" sx={{ mb: 2, borderRadius: '12px' }}>{warn}</Alert>}
    <Typography sx={{ mb: reason ? 2 : 0 }}>{text}</Typography>
    {reason && <TextField fullWidth multiline minRows={2} label="Reason *" value={value} onChange={e => setValue(e.target.value)} onBlur={() => setTouched(true)} sx={inputSx} error={touched && bad} helperText={touched && bad ? 'Give a reason of at least 5 characters' : `${value.trim().length}/200`} inputProps={{ maxLength: 200 }} />}
  </Modal>;
}

export default function ExamAyurvedaResults({ client = api, pageKey = PAGE, eyebrow, title = 'Compare and final marks', emptyText = 'Assign courses and examiners on Exams and examiners first.' }) {
  const [params, setParams] = useSearchParams();
  const paperId = params.get('paper');
  const { data, error, load } = useOverview(pageKey, client);
  const [meta, setMeta] = useState(null), [exam, setExam] = useState(null), [view, setView] = useState('All'), [prog, setProg] = useState({ program: '', programcode: '' }), [crs, setCrs] = useState({ course: '', coursecode: '' });
  useEffect(() => { client(pageKey, '/options').then(setMeta).catch(() => setMeta({ rules: {}, roundings: {} })); }, [client, pageKey]);
  useEffect(() => { if (!paperId) load(); }, [paperId, load]);
  const exams = useMemo(() => new Map((data?.exams || []).map(e => [e._id, e])), [data]);
  const papers = useMemo(() => (data?.papers || []).filter(p => (!exam || p.examid === exam._id) && (view === 'All' || (view === 'Ready' && ready(p)) || (view === 'Waiting' && p.status === 'Open' && !ready(p)) || (view === 'Finalised' && p.status === 'Finalised')) && (!prog.programcode || p.programcode.toLowerCase() === prog.programcode.toLowerCase()) && (!crs.coursecode || p.coursecode.toLowerCase() === crs.coursecode.toLowerCase())), [data, exam, view, prog, crs]);
  if (paperId) return meta ? <Detail client={client} pageKey={pageKey} paperId={paperId} rules={meta.rules} roundings={meta.roundings} onBack={() => setParams({})} /> : <Skeleton variant="rounded" height={300} sx={{ borderRadius: '16px' }} />;
  const all = data?.papers || [];
  return <Box>
    <Hero icon={CompareArrowsOutlined} eyebrow={eyebrow} title={title} subtitle="See each examiner's marks side by side, apply a rule and download the final marks." />
    {error && <Alert severity="error" sx={{ mb: 2, borderRadius: '12px' }} action={<Button onClick={load}>Retry</Button>}>{error}</Alert>}
    <Tiles tiles={[{ label: 'Courses', value: data ? all.length : '—', icon: FactCheckOutlined, color: colors.blue }, { label: 'Ready to finalise', value: all.filter(ready).length, icon: TaskAltOutlined, color: colors.green }, { label: 'Waiting for examiners', value: all.filter(p => p.status === 'Open' && !ready(p)).length, icon: HourglassEmptyOutlined, color: colors.amber }, { label: 'Finalised', value: all.filter(p => p.status === 'Finalised').length, icon: LockOutlined, color: colors.violet }]} />
    <Stack direction={{ xs: 'column', md: 'row' }} gap={1.5} alignItems={{ md: 'center' }} sx={{ mb: 2.5 }}>
      <Stack direction="row" gap={1}>{['All', 'Ready', 'Waiting', 'Finalised'].map(v => <Chip key={v} label={v} onClick={() => setView(v)} sx={{ fontWeight: 700, borderRadius: '10px', ...(view === v ? { bgcolor: theme.main, color: '#fff', '&:hover': { bgcolor: theme.dark } } : { bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider' }) }} />)}</Stack>
      <Box sx={{ flex: 1 }} />
      <Autocomplete size="small" options={data?.exams || []} value={exam} onChange={(_, v) => setExam(v)} getOptionLabel={e => `${e.title} · ${e.month} ${e.year}`} isOptionEqualToValue={(a, b) => a._id === b._id} sx={{ width: { md: 340 } }} renderInput={p => <TextField {...p} size="small" label="Exam" sx={inputSx} />} />
    </Stack>
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2, mb: 1 }}>
      <ProgramPicker codeField={false} label="Program" programs={meta?.programs || []} program={prog.program} programcode={prog.programcode} onChange={v => { setProg(v); setCrs({ course: '', coursecode: '' }); }} />
      <CoursePicker codeField={false} label="Course" courses={meta?.courses || []} programcode={prog.programcode} course={crs.course} coursecode={crs.coursecode} onChange={setCrs} />
    </Box>
    {!data ? <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr', lg: '1fr 1fr 1fr' }, gap: 2.5 }}>{[0, 1, 2].map(i => <Skeleton key={i} variant="rounded" height={200} sx={{ borderRadius: '16px' }} />)}</Box>
      : !papers.length ? <Empty icon={FactCheckOutlined} title={all.length ? 'No courses match' : 'No courses yet'} text={all.length ? 'Try another filter.' : emptyText} />
        : <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr', lg: '1fr 1fr 1fr' }, gap: 2.5 }}>{papers.map(p => { const e = exams.get(p.examid), fin = p.status === 'Finalised', ok = ready(p), color = fin ? colors.violet : ok ? colors.green : colors.amber;
          return <Box key={p._id} sx={card(color)}><CardActionArea aria-label={`Open ${p.course}`} onClick={() => setParams({ paper: p._id })} sx={{ p: 2.5 }}>
            <Stack direction="row" gap={1} sx={{ mb: 1.25 }}><Pill icon={fin ? <LockOutlined /> : ok ? <TaskAltOutlined /> : <HourglassEmptyOutlined />} label={fin ? 'Finalised' : ok ? 'Ready to finalise' : 'Waiting for examiners'} color={color} /><Pill label={p.coursecode} color={theme.main} /></Stack>
            <Typography sx={{ fontWeight: 800, fontSize: 18 }}>{p.course}</Typography>
            <Typography color="text.secondary" sx={{ fontSize: 13.5, mb: 1.75 }}>{p.programcode} Sem {p.semester} · {e ? `${e.title} · ${e.month} ${e.year}` : ''} · {p.students} students</Typography>
            <Stack direction="row" gap={1} flexWrap="wrap">{p.examiners.map(x => <Tooltip key={x.slot} title={`${x.name}: ${x.entered}/${p.students} entered`}><Chip size="small" avatar={<Avatar sx={{ bgcolor: x.submitted ? `${colors.green} !important` : undefined, color: '#fff !important', fontWeight: 800 }}>{x.slot}</Avatar>} label={x.submitted ? 'Submitted' : `${x.entered}/${p.students}`} sx={{ fontWeight: 700, borderRadius: '8px', bgcolor: alpha(x.submitted ? colors.green : colors.slate, 0.1) }} /></Tooltip>)}</Stack>
          </CardActionArea></Box>; })}</Box>}
  </Box>;
}
