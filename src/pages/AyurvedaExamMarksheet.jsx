import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Autocomplete, Box, Button, Checkbox, Chip, InputAdornment, Skeleton, Stack, TextField, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { BadgeOutlined, CheckCircle, ErrorOutline, GroupsOutlined, HourglassEmptyOutlined, PictureAsPdfOutlined, PrintOutlined, Search, WarningAmberOutlined } from '@mui/icons-material';
import { api, card, colors, Empty, errorText, ghostSx, Hero, inputSx, Pill, ProgramPicker, safeName, solidSx, tableSx, theme, Tiles, today } from './AyurvedaExamUi';
import { downloadPdf, marksheetHtml, printHtml } from './AyurvedaExamPrint';

const PAGE = 'marksheet';
const resultColor = r => (r === 'Pass' ? colors.green : r === 'Fail' ? colors.red : r === 'Absent' ? colors.slate : colors.amber);

export default function ExamAyurvedaMarksheet() {
  const [exams, setExams] = useState(null), [options, setOptions] = useState(null), [error, setError] = useState('');
  const [exam, setExam] = useState(null), [prog, setProg] = useState({ program: '', programcode: '' }), [semester, setSemester] = useState('');
  const [data, setData] = useState(null), [loading, setLoading] = useState(false), [selected, setSelected] = useState(new Set()), [search, setSearch] = useState(''), [touched, setTouched] = useState(false), [internalId, setInternalId] = useState();
  useEffect(() => {
    api(PAGE, '/overview').then(d => setExams(d)).catch(err => setError(errorText(err)));
    api(PAGE, '/options').then(setOptions).catch(err => setError(errorText(err)));
  }, []);
  // Only programs and semesters that have courses in the chosen exam.
  const examPapers = useMemo(() => (exams?.papers || []).filter(p => exam && p.examid === exam._id), [exams, exam]);
  const programs = useMemo(() => { const m = new Map(); examPapers.forEach(p => m.set(p.programcode.toLowerCase(), { programcode: p.programcode, program: p.program || p.programcode })); return exam ? [...m.values()] : options?.programs || []; }, [examPapers, exam, options]);
  const semesters = useMemo(() => [...new Set(examPapers.filter(p => !prog.programcode || p.programcode.toLowerCase() === prog.programcode.toLowerCase()).map(p => String(p.semester)))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })), [examPapers, prog]);
  const errors = { exam: !exam ? 'Choose an exam' : '', program: !prog.programcode ? 'Choose a program from the list' : '', semester: !semester ? 'Choose a semester' : '' };
  const ready = !errors.exam && !errors.program && !errors.semester;
  useEffect(() => { setInternalId(undefined); }, [exam, prog.programcode, semester]);
  useEffect(() => {
    if (!ready) { setData(null); return undefined; }
    let live = true; setLoading(true); setError('');
    api(PAGE, '/marksheet', { examid: exam._id, programcode: prog.programcode, semester, ...(internalId === undefined ? {} : { internalexamid: internalId }) }).then(d => { if (live) { setData(d); setSelected(new Set()); } }).catch(err => live && setError(errorText(err))).finally(() => live && setLoading(false));
    return () => { live = false; };
  }, [ready, exam, prog.programcode, semester, internalId]);
  const sheets = useMemo(() => data?.marksheets || [], [data]);
  const shown = useMemo(() => { const q = search.trim().toLowerCase(); return sheets.filter(m => !q || `${m.regno} ${m.name}`.toLowerCase().includes(q)); }, [sheets, search]);
  const open = (data?.papers || []).filter(p => p.status !== 'Finalised');
  // Every subject on the marksheets: external courses first, then practical courses that only have internal marks.
  const columns = useMemo(() => [...(data?.papers || []).map(p => ({ id: p._id, coursecode: p.coursecode, course: p.course })), ...(data?.internalCourses || []).filter(c => !c.external && c.kind === 'Practical').map(c => ({ id: c._id, coursecode: c.coursecode, course: c.course }))], [data]);
  const internalExam = data?.internalExams?.find(e => e._id === data.internalExamId) || null, drafts = (data?.internalCourses || []).filter(c => !c.submitted);
  const savePdf = () => { setError(''); downloadPdf(pick(chosen()), fileName).catch(err => setError(errorText(err))); };
  const count = r => sheets.filter(m => m.result === r).length;
  const pick = list => marksheetHtml({ exam: data.exam, program: prog.program || data.papers[0]?.program, programcode: prog.programcode, semester, academicyear: data.papers[0]?.academicyear, sheets: list, issued: today() });
  const chosen = () => (selected.size ? sheets.filter(m => selected.has(m.studentid)) : sheets);
  const toggle = id => setSelected(s => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const allShown = shown.length > 0 && shown.every(m => selected.has(m.studentid));
  const fileName = `Marksheets_${safeName(prog.programcode)}_Sem${safeName(semester)}_${safeName(data?.exam?.month)}${data?.exam?.year || ''}.pdf`;
  const show = k => touched && errors[k];
  return <Box>
    <Hero icon={BadgeOutlined} title="Student marksheets" subtitle="Choose the exam, program and semester, then print or download a statement of marks for each student." />
    {error && <Alert severity="error" sx={{ mb: 2, borderRadius: '12px' }}>{error}</Alert>}
    <Box sx={{ ...card(theme.main, false), p: 2.5, mb: 3 }} onBlur={() => setTouched(true)}>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1.4fr 1.4fr 0.6fr' }, gap: 2 }}>
        <Autocomplete options={exams?.exams || []} value={exam} loading={!exams} onChange={(_, v) => { setExam(v); setProg({ program: '', programcode: '' }); setSemester(''); }}
          getOptionLabel={e => `${e.title} · ${e.month} ${e.year}`} isOptionEqualToValue={(a, b) => a._id === b._id}
          renderOption={(p, e) => <li {...p} key={e._id}><Box><Typography sx={{ fontSize: 14, fontWeight: 600 }}>{e.title}</Typography><Typography variant="caption" color="text.secondary">{e.group} · {e.month} {e.year}</Typography></Box></li>}
          renderInput={p => <TextField {...p} size="small" label="Exam *" placeholder="Search exam" sx={inputSx} error={!!show('exam')} helperText={show('exam') || ' '} />} />
        <ProgramPicker codeField={false} programs={programs} program={prog.program} programcode={prog.programcode} disabled={!exam} onChange={v => { setProg(v); setSemester(''); }} errors={{ program: show('program') || '' }} />
        <Autocomplete options={semesters} value={semester || null} disabled={!prog.programcode} onChange={(_, v) => setSemester(v || '')} getOptionLabel={v => `Semester ${v}`}
          renderInput={p => <TextField {...p} size="small" label="Semester *" sx={inputSx} error={!!show('semester')} helperText={show('semester') || ' '} />} />
      </Box>
      {exam && !examPapers.length && <Alert severity="info" sx={{ borderRadius: '12px' }}>This exam has no courses yet. Assign courses on Exams and examiners first.</Alert>}
    </Box>
    {!ready ? <Empty icon={BadgeOutlined} title="Choose exam, program and semester" text="Marksheets are built from the final marks of every course of that program and semester in the exam." />
      : loading && !data ? <Skeleton variant="rounded" height={320} sx={{ borderRadius: '16px' }} />
        : !data?.papers.length ? <Empty icon={HourglassEmptyOutlined} title="No courses found" text="This exam has no courses for the chosen program and semester." />
          : <>
            {open.length > 0 && <Alert icon={<WarningAmberOutlined />} severity="warning" sx={{ mb: 2, borderRadius: '12px' }}>{open.length} course{open.length > 1 ? 's are' : ' is'} not finalised yet ({open.map(p => p.coursecode).join(', ')}). Those subjects show Pending and the result is Incomplete until they are finalised on Compare and final marks.</Alert>}
            {data.internalExams?.length > 0 && <Box sx={{ ...card(colors.violet, false), p: 2.25, mb: 2, display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1.2fr' }, gap: 2, alignItems: 'center' }}>
              <Box><Typography sx={{ fontWeight: 800 }}>Internal, elective and practical marks</Typography><Typography variant="body2" color="text.secondary">{internalExam ? (data.internalCourses.length ? `${data.internalCourses.length} course(s) entered, ${data.internalCourses.length - drafts.length} submitted. Marks are added to the external marks and the pass percentage applies to the total.` : 'No internal marks are entered for this exam yet, so only external marks are shown.') : 'Not included. Marksheets show external marks only.'}</Typography></Box>
              <Autocomplete size="small" options={data.internalExams} value={internalExam} onChange={(_, v) => setInternalId(v ? v._id : '')} getOptionLabel={e => `${e.examname} (${e.examcode}) · ${e.academicyear}`} isOptionEqualToValue={(a, b) => a._id === b._id} renderInput={p => <TextField {...p} size="small" label="Take internal marks from" placeholder="None: external marks only" sx={inputSx} />} />
            </Box>}
            {drafts.length > 0 && <Alert severity="warning" sx={{ mb: 2, borderRadius: '12px' }}>Internal marks are still draft for {drafts.map(c => c.coursecode).join(', ')}. Those subjects show Pending until the marks are submitted.</Alert>}
            {data.unmatched?.length > 0 && <Alert severity="info" sx={{ mb: 2, borderRadius: '12px' }}>Internal marks exist for {data.unmatched.join(', ')}, but these courses are not in this exam, so they are not on the marksheet.</Alert>}
            <Tiles tiles={[{ label: 'Students', value: sheets.length, icon: GroupsOutlined, color: colors.blue }, { label: 'Pass', value: count('Pass'), icon: CheckCircle, color: colors.green }, { label: 'Fail', value: count('Fail'), icon: ErrorOutline, color: colors.red }, { label: 'Incomplete', value: count('Incomplete'), icon: HourglassEmptyOutlined, color: colors.amber }]} />
            <Stack direction={{ xs: 'column', md: 'row' }} gap={1.5} alignItems={{ md: 'center' }} sx={{ mb: 1.5 }}>
              <Pill label={selected.size ? `${selected.size} selected` : 'All students'} color={theme.main} />
              <Box sx={{ flex: 1 }} />
              <TextField size="small" placeholder="Find student" value={search} onChange={e => setSearch(e.target.value)} sx={{ ...inputSx, width: { md: 220 } }} InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment> }} />
              <Button sx={ghostSx} startIcon={<PrintOutlined />} disabled={!sheets.length} onClick={() => printHtml(pick(chosen()))}>Print{selected.size ? ' selected' : ' all'}</Button>
              <Button variant="contained" sx={solidSx} startIcon={<PictureAsPdfOutlined />} disabled={!sheets.length} onClick={savePdf}>Download PDF</Button>
            </Stack>
            {!sheets.length ? <Empty icon={GroupsOutlined} title="No students" text="No users with role Student match this program code and semester." /> :
              <Box sx={{ ...card(theme.main, false), '&:before': { display: 'none' }, overflow: 'auto', maxHeight: '62vh', '& table': { width: '100%', borderCollapse: 'separate', borderSpacing: 0 }, '& th, & td': { px: 1.25, py: 0.9, borderBottom: '1px solid #eef2f7', whiteSpace: 'nowrap', bgcolor: 'background.paper' }, '& th': { position: 'sticky', top: 0, zIndex: 1, bgcolor: '#f8fafc' }, '& .bad': { color: `${colors.red} !important`, fontWeight: '700 !important' }, ...tableSx }}>
                <table>
                  <thead><tr><th><Checkbox size="small" checked={allShown} indeterminate={!allShown && shown.some(m => selected.has(m.studentid))} inputProps={{ 'aria-label': 'Select all students' }} onChange={e => setSelected(s => { const n = new Set(s); shown.forEach(m => (e.target.checked ? n.add(m.studentid) : n.delete(m.studentid))); return n; })} /></th>
                    <th className="l">Reg no</th><th className="l">Student</th>{columns.map(p => <th key={p.id}><Tooltip title={p.course}><span>{p.coursecode}</span></Tooltip></th>)}<th>Total</th><th>%</th><th>Result</th><th /></tr></thead>
                  <tbody>{shown.map(m => <tr key={m.studentid}>
                    <td><Checkbox size="small" checked={selected.has(m.studentid)} inputProps={{ 'aria-label': `Select ${m.regno}` }} onChange={() => toggle(m.studentid)} /></td>
                    <td className="l b">{m.regno}</td><td className="l">{m.name}</td>
                    {columns.map(c => { const s = m.subjects.find(x => x.paperid === c.id); if (!s) return <td key={c.id}>—</td>; return <td key={c.id} className={s.result === 'Fail' ? 'bad' : undefined}>{s.obtained === null ? <Chip size="small" label={s.result} sx={{ fontWeight: 700, bgcolor: alpha(colors.amber, 0.12), color: colors.amber }} /> : <Tooltip title={s.internal === null || s.internal === undefined ? `Out of ${s.max}` : `External ${s.external ?? '—'} + internal ${s.internal}, out of ${s.max}`}><span>{s.obtained}</span></Tooltip>}</td>; })}
                    <td className="t">{m.total}/{m.max}</td><td>{m.percentage}</td><td><Pill label={m.result} color={resultColor(m.result)} /></td>
                    <td><Tooltip title="Print this marksheet"><Button size="small" sx={{ minWidth: 0, color: theme.main }} aria-label={`Print marksheet of ${m.regno}`} onClick={() => printHtml(pick([m]))}><PrintOutlined fontSize="small" /></Button></Tooltip></td>
                  </tr>)}</tbody>
                </table>
              </Box>}
          </>}
  </Box>;
}
