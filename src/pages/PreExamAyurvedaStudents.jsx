import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Box, Button, Checkbox, Chip, Skeleton, Stack, TextField, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { AssignmentIndOutlined, BadgeOutlined, CheckCircleOutline, DoneAll, GroupAddOutlined, GroupsOutlined, HighlightOff, HowToRegOutlined, PersonRemoveOutlined, PictureAsPdfOutlined, PrintOutlined, ReplayOutlined, SchoolOutlined, WarningAmberOutlined } from '@mui/icons-material';
import { Cancel, card, colors, Empty, errorText, fmtDate, ghostSx, Hero, inputSx, Modal, Pill, safeName, solidSx, theme, Tiles } from './AyurvedaExamUi';
import { downloadPdf, esc, printHtml, wrap } from './AyurvedaExamPrint';
import { ExamChooser, papi, StudentAvatar, time12, useExamChoice } from './PreExamAyurvedaUi';

const match = (s, q) => !q || `${s.regno} ${s.name}`.toLowerCase().includes(q);
const attColor = s => (s === 'Eligible' ? colors.green : s === 'Short attendance' ? colors.red : colors.amber);

// A selectable list with select-all, search and a sticky header. Rows are memoised so ticking one row does not redraw the rest.
const PickRow = memo(function PickRow({ s, checked, onToggle, color, extra }) {
  const disabled = !!s.inRoll;
  return <Stack direction="row" alignItems="center" gap={1.5} onClick={() => !disabled && onToggle(s.studentid)} sx={{ px: 1.5, py: 1, borderTop: '1px solid', borderColor: 'divider', cursor: disabled ? 'default' : 'pointer', bgcolor: checked ? alpha(color, 0.06) : undefined, opacity: disabled ? 0.62 : 1, '&:hover': { bgcolor: disabled ? undefined : alpha(color, 0.05) } }}>
    <Checkbox size="small" checked={checked || disabled} disabled={disabled} inputProps={{ 'aria-label': `Select ${s.regno}` }} sx={{ p: 0.5, '&.Mui-checked': { color } }} onClick={e => e.stopPropagation()} onChange={() => onToggle(s.studentid)} />
    <StudentAvatar student={s} size={36} />
    <Box sx={{ flex: 1, minWidth: 0 }}><Typography sx={{ fontWeight: 700, fontSize: 14 }} noWrap>{s.name}</Typography><Typography variant="caption" color="text.secondary">{s.regno}{s.section ? ` · Section ${s.section}` : ''}</Typography>{extra}</Box>
    {disabled && <Pill label={`In roll · ${s.inRoll}`} color={colors.slate} />}
  </Stack>;
});
function PickList({ title, subtitle, icon: Icon, color, list, selected, setSelected, extra, emptyText }) {
  const [q, setQ] = useState('');
  const shown = useMemo(() => list.filter(s => match(s, q.trim().toLowerCase())), [list, q]);
  const free = shown.filter(s => !s.inRoll), all = free.length > 0 && free.every(s => selected.has(s.studentid));
  const toggle = useCallback(id => setSelected(old => { const n = new Set(old); n.has(id) ? n.delete(id) : n.add(id); return n; }), [setSelected]);
  return <Box sx={{ ...card(color, false), p: 0, display: 'flex', flexDirection: 'column', minHeight: 380 }}>
    <Stack direction="row" alignItems="center" gap={1.5} sx={{ p: 2.25, pb: 1.5 }}>
      <Box sx={{ width: 42, height: 42, borderRadius: '12px', display: 'grid', placeItems: 'center', bgcolor: alpha(color, 0.12), color }}><Icon /></Box>
      <Box sx={{ flex: 1 }}><Typography sx={{ fontWeight: 800, fontSize: 17 }}>{title}</Typography><Typography variant="caption" color="text.secondary">{subtitle}</Typography></Box>
      <Pill label={`${selected.size} selected`} color={color} />
    </Stack>
    <Stack direction="row" gap={1} alignItems="center" sx={{ px: 2.25, pb: 1.5 }}>
      <TextField size="small" fullWidth placeholder="Search reg. no. or name" value={q} onChange={e => setQ(e.target.value)} sx={inputSx} />
      <Button size="small" sx={ghostSx} disabled={!free.length} onClick={() => setSelected(old => { const n = new Set(old); free.forEach(s => (all ? n.delete(s.studentid) : n.add(s.studentid))); return n; })}>{all ? 'Clear' : 'Select all'}</Button>
    </Stack>
    <Box sx={{ flex: 1, overflow: 'auto', maxHeight: 520 }}>
      {!list.length ? <Box sx={{ p: 4, textAlign: 'center' }}><Typography color="text.secondary">{emptyText}</Typography></Box>
        : !shown.length ? <Box sx={{ p: 4, textAlign: 'center' }}><Typography color="text.secondary">No student matches the search.</Typography></Box>
          : shown.map(s => <PickRow key={s.studentid} s={s} color={color} checked={selected.has(s.studentid)} onToggle={toggle} extra={extra?.(s)} />)}
    </Box>
  </Box>;
}

// ---------- Exam form entry ----------
export function PreExamFormEntryPage() {
  const choice = useExamChoice('exam-form');
  const { exam } = choice;
  const [data, setData] = useState(null), [error, setError] = useState(''), [notice, setNotice] = useState(''), [busy, setBusy] = useState(false), [remove, setRemove] = useState(null);
  const [regular, setRegular] = useState(() => new Set()), [remedial, setRemedial] = useState(() => new Set()), [rollSel, setRollSel] = useState(() => new Set()), [rollQ, setRollQ] = useState('');
  const load = useCallback(() => { if (!exam) { setData(null); return; } setError(''); papi('exam-form', `/exam/${exam._id}/candidates`).then(d => { setData(d); setRegular(new Set()); setRemedial(new Set()); setRollSel(new Set()); }).catch(err => setError(errorText(err))); }, [exam]);
  useEffect(() => { load(); }, [load]);
  const both = useMemo(() => [...regular].filter(id => remedial.has(id)), [regular, remedial]);
  const add = async () => {
    setBusy(true); setError('');
    try { const r = await papi('exam-form', `/exam/${exam._id}/roll/add`, { regular: [...regular], remedial: [...remedial] }); setNotice(`${r.added} student(s) added to the exam roll`); load(); }
    catch (err) { setError(errorText(err)); } finally { setBusy(false); }
  };
  const roll = data?.roll || [], rq = rollQ.trim().toLowerCase();
  const remedialExtra = useCallback(s => <Stack direction="row" gap={0.5} flexWrap="wrap" sx={{ mt: 0.5 }}>{s.courses.map(c => <Tooltip key={c.coursecode} title={`${c.course}: ${c.marks ?? '—'}/${c.outof ?? '—'}`}><Chip size="small" label={`${c.coursecode} · Fail`} sx={{ height: 20, fontSize: 11, fontWeight: 700, bgcolor: alpha(colors.red, 0.1), color: colors.red }} /></Tooltip>)}</Stack>, []);
  return <Box>
    <Hero eyebrow="Pre Exam Ayurveda" icon={AssignmentIndOutlined} title="Exam form entry" subtitle="Add regular students, and remedial students who failed a course in Exam Ayurveda, to this exam's roll." />
    {(choice.error || error) && <Alert severity="error" sx={{ mb: 2, borderRadius: '12px' }}>{choice.error || error}</Alert>}
    <ExamChooser choice={choice} />
    {!exam ? <Empty icon={AssignmentIndOutlined} title="Choose an exam" text="Pick the academic year, then search for the exam." />
      : !data ? <Skeleton variant="rounded" height={380} sx={{ borderRadius: '16px' }} /> : <>
        {notice && <Alert severity="success" onClose={() => setNotice('')} sx={{ mb: 2, borderRadius: '12px' }}>{notice}</Alert>}
        {!data.scheduled && <Alert severity="info" sx={{ mb: 2, borderRadius: '12px' }}>This exam has no schedule yet. Regular students will be added with no courses; add the schedule first so their exam forms list the papers.</Alert>}
        <Tiles tiles={[{ label: 'Regular students', value: data.regular.length, icon: SchoolOutlined, color: colors.blue }, { label: 'Remedial (failed)', value: data.remedial.length, icon: ReplayOutlined, color: colors.red }, { label: 'In exam roll', value: roll.length, icon: GroupsOutlined, color: theme.main }, { label: 'Approved', value: roll.filter(r => r.status === 'Approved').length, icon: HowToRegOutlined, color: colors.green }]} />
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2.5, mb: 2 }}>
          <PickList title="Regular" subtitle={`Students of ${exam.programcode} semester ${exam.semester}`} icon={SchoolOutlined} color={colors.blue} list={data.regular} selected={regular} setSelected={setRegular} emptyText={`No student users found with program code ${exam.programcode} and semester ${exam.semester}.`} />
          <PickList title="Remedial" subtitle="Failed a finalised course in Exam Ayurveda" icon={ReplayOutlined} color={colors.red} list={data.remedial} selected={remedial} setSelected={setRemedial} extra={remedialExtra} emptyText="No failed students in finalised Exam Ayurveda courses for this program and semester." />
        </Box>
        <Box sx={{ position: 'sticky', bottom: 12, zIndex: 3, mb: 3, p: 1.75, borderRadius: '14px', bgcolor: 'background.paper', border: '1px solid', borderColor: alpha(theme.main, 0.3), boxShadow: '0 12px 28px rgba(15,23,42,.12)', display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
          <Typography sx={{ fontWeight: 700 }}>{regular.size} regular and {remedial.size} remedial selected</Typography>
          {both.length > 0 && <Pill icon={<WarningAmberOutlined />} label={`${both.length} ticked in both lists; untick one`} color={colors.red} />}
          <Box sx={{ flex: 1 }} />
          <Button sx={ghostSx} disabled={!regular.size && !remedial.size} onClick={() => { setRegular(new Set()); setRemedial(new Set()); }}>Clear</Button>
          <Button variant="contained" sx={solidSx} startIcon={<GroupAddOutlined />} disabled={busy || (!regular.size && !remedial.size) || both.length > 0} onClick={add}>{busy ? 'Adding…' : 'Add to exam roll'}</Button>
        </Box>
        <Box sx={{ ...card(theme.main, false), p: 0 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ sm: 'center' }} gap={1.5} sx={{ p: 2.25 }}>
            <Box sx={{ flex: 1 }}><Typography sx={{ fontWeight: 800, fontSize: 17 }}>Exam roll</Typography><Typography variant="caption" color="text.secondary">{roll.length} student(s). Approved students can only be removed after undoing the approval.</Typography></Box>
            <TextField size="small" placeholder="Search roll" value={rollQ} onChange={e => setRollQ(e.target.value)} sx={{ ...inputSx, width: { sm: 220 } }} />
            <Button sx={{ ...ghostSx, color: colors.red, borderColor: alpha(colors.red, 0.35) }} startIcon={<PersonRemoveOutlined />} disabled={!rollSel.size} onClick={() => setRemove([...rollSel])}>Remove {rollSel.size || ''}</Button>
          </Stack>
          {!roll.length ? <Box sx={{ p: 4, textAlign: 'center' }}><Typography color="text.secondary">Nobody is in the exam roll yet. Tick students above and add them.</Typography></Box>
            : <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr', xl: '1fr 1fr 1fr' }, gap: 1.25, p: 2, pt: 0 }}>{roll.filter(r => match(r, rq)).map(r => { const locked = r.status === 'Approved', on = rollSel.has(r.studentid);
              return <Stack key={r.studentid} direction="row" alignItems="center" gap={1.25} sx={{ p: 1.25, borderRadius: '12px', border: '1px solid', borderColor: on ? colors.red : 'divider', bgcolor: on ? alpha(colors.red, 0.04) : undefined }}>
                <Checkbox size="small" disabled={locked} checked={on} inputProps={{ 'aria-label': `Remove ${r.regno}` }} onChange={() => setRollSel(o => { const n = new Set(o); n.has(r.studentid) ? n.delete(r.studentid) : n.add(r.studentid); return n; })} sx={{ p: 0.5 }} />
                <Box sx={{ flex: 1, minWidth: 0 }}><Typography sx={{ fontWeight: 700, fontSize: 14 }} noWrap>{r.name}</Typography><Typography variant="caption" color="text.secondary">{r.regno} · {r.courses.length} course(s)</Typography></Box>
                <Pill label={r.category} color={r.category === 'Remedial' ? colors.red : colors.blue} /><Pill label={r.status} color={locked ? colors.green : colors.amber} />
              </Stack>; })}</Box>}
        </Box>
      </>}
    {remove && <Modal title="Remove from exam roll" subtitle={exam.examname} onClose={() => setRemove(null)} actions={<><Cancel onClick={() => setRemove(null)} /><Button variant="contained" sx={{ ...solidSx, bgcolor: colors.red, '&:hover': { bgcolor: '#b91c1c' } }} onClick={async () => { try { const r = await papi('exam-form', `/exam/${exam._id}/roll/remove`, { ids: remove }); setRemove(null); setNotice(`${r.removed} student(s) removed`); load(); } catch (err) { setRemove(null); setError(errorText(err)); } }}>Remove</Button></>}>
      <Typography>Remove {remove.length} student(s) from the exam roll? You can add them again later.</Typography>
    </Modal>}
  </Box>;
}

// ---------- Exam form print ----------
export const photoWarning = n => `${n} photo(s) or logo could not be put in the PDF because their storage does not allow it. Use Print and choose Save as PDF to include them.`;
export const formCss = `.ins{display:flex;align-items:center;gap:14px;border-bottom:2px solid #111;padding-bottom:8px;margin-bottom:10px}.ins img.logo{width:64px;height:64px;object-fit:contain}.ins .t{flex:1;text-align:center}.ins h1{margin:0;font-size:19px;letter-spacing:.3px;text-transform:uppercase}.ins .u{font-size:12px}.ins .a{font-size:11.5px;color:#333}
.ttl{text-align:center;margin:6px 0 12px}.ttl span{display:inline-block;border:1.5px solid #111;padding:3px 14px;font-weight:700;letter-spacing:1px;font-size:13px}
.who{display:flex;gap:16px;margin-bottom:12px}.who table{flex:1}.who td{border:1px solid #999;padding:5px 8px;font-size:12.5px}.who td.k{width:34%;background:#f3f4f6;font-weight:600}
.ph{width:118px;height:142px;border:1px solid #555;display:flex;align-items:center;justify-content:center;font-size:11px;color:#666;text-align:center;overflow:hidden}.ph img{width:100%;height:100%;object-fit:cover}
table.c{width:100%;border-collapse:collapse;margin-top:4px}table.c th,table.c td{border:1px solid #555;padding:5px 7px;font-size:12px}table.c th{background:#f3f4f6}
.dec{font-size:11.5px;margin-top:12px;line-height:1.5}.sg{display:flex;justify-content:space-between;margin-top:46px;font-size:12px}.sg div{width:30%;border-top:1px solid #111;text-align:center;padding-top:4px}
.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}.st{border:1px solid #999;padding:8px;text-align:center;font-size:11.5px;break-inside:avoid}.st .ph{width:86px;height:104px;margin:0 auto 6px}`;
export const insHead = ins => `<div class="ins">${ins.logo ? `<img class="logo" src="${esc(ins.logo)}" alt="">` : ''}<div class="t"><h1>${esc(ins.name || 'Institution')}</h1>${ins.university ? `<div class="u">${esc(ins.university)}</div>` : ''}${ins.address ? `<div class="a">${esc(ins.address)}</div>` : ''}</div>${ins.logo ? '<div style="width:64px"></div>' : ''}</div>`;
export const photo = s => `<div class="ph">${s.photo ? `<img src="${esc(s.photo)}" alt="">` : 'Affix<br>photograph'}</div>`;
export function examFormsHtml({ exam, institution, schedule, students }) {
  const pages = students.map(s => {
    const codes = new Set(s.courses.map(c => String(c.coursecode).toLowerCase()));
    const papers = schedule.filter(p => codes.has(String(p.coursecode).toLowerCase()));
    return `<div class="page">${insHead(institution)}<div class="ttl"><span>EXAMINATION FORM</span></div>
<div class="who"><table><tr><td class="k">Exam</td><td>${esc(exam.examname)}</td></tr><tr><td class="k">Name of student</td><td><b>${esc(s.name)}</b></td></tr><tr><td class="k">Reg. No.</td><td><b>${esc(s.regno)}</b></td></tr><tr><td class="k">Program</td><td>${esc(exam.program)} (${esc(exam.programcode)})</td></tr><tr><td class="k">Semester / Academic year</td><td>${esc(exam.semester)} / ${esc(exam.academicyear)}</td></tr><tr><td class="k">Category</td><td>${esc(s.category)}</td></tr></table>${photo(s)}</div>
<table class="c"><thead><tr><th>Sr.</th><th>Course code</th><th>Course</th><th>Paper</th><th>Date</th><th>Time</th></tr></thead><tbody>${papers.length ? papers.map((p, i) => `<tr><td style="text-align:center">${i + 1}</td><td>${esc(p.coursecode)}</td><td>${esc(p.course)}</td><td>${esc(p.type)}</td><td>${esc(fmtDate(p.examdate))}</td><td>${esc(time12(p.examtime))}</td></tr>`).join('') : s.courses.map((c, i) => `<tr><td style="text-align:center">${i + 1}</td><td>${esc(c.coursecode)}</td><td>${esc(c.course)}</td><td colspan="3">Not scheduled yet</td></tr>`).join('') || '<tr><td colspan="6" style="text-align:center">No courses</td></tr>'}</tbody></table>
<div class="dec">I declare that the particulars given above are correct and that I will abide by the rules of the examination.</div>
<div class="sg"><div>Signature of student</div><div>Head of department</div><div>Principal / Dean</div></div></div>`;
  }).join('');
  return wrap(`Exam forms – ${exam.examname}`, `<style>${formCss}</style>${pages}`);
}
export function photoListHtml({ exam, institution, students }) {
  return wrap(`Student list – ${exam.examname}`, `<style>${formCss}</style><div class="page">${insHead(institution)}<div class="ttl"><span>LIST OF CANDIDATES</span></div><p style="font-size:12.5px;margin:0 0 10px">${esc(exam.examname)} · ${esc(exam.program)} (${esc(exam.programcode)}) · Semester ${esc(exam.semester)} · ${esc(exam.academicyear)} · ${students.length} candidate(s)</p><div class="grid">${students.map(s => `<div class="st">${photo(s)}<b>${esc(s.regno)}</b><br>${esc(s.name)}<br><i>${esc(s.category)}</i></div>`).join('')}</div></div>`);
}
const Student = memo(function Student({ s, checked, onToggle, children }) {
  return <Box onClick={() => onToggle(s.studentid)} sx={{ ...card(checked ? theme.main : colors.slate), p: 1.75, cursor: 'pointer', borderColor: checked ? theme.main : 'divider', boxShadow: checked ? `0 0 0 2px ${alpha(theme.main, 0.35)}` : undefined }}>
    <Checkbox size="small" checked={checked} onClick={e => e.stopPropagation()} onChange={() => onToggle(s.studentid)} inputProps={{ 'aria-label': `Select ${s.regno}` }} sx={{ position: 'absolute', top: 6, right: 6, '&.Mui-checked': { color: theme.main } }} />
    <Stack alignItems="center" sx={{ textAlign: 'center' }}><StudentAvatar student={s} size={84} /><Typography sx={{ mt: 1.25, fontWeight: 800, fontSize: 14.5 }} noWrap title={s.name} style={{ maxWidth: '100%' }}>{s.name}</Typography><Typography variant="caption" color="text.secondary">{s.regno}</Typography>
      <Stack direction="row" gap={0.75} sx={{ mt: 1 }} flexWrap="wrap" justifyContent="center">{children}</Stack></Stack>
  </Box>;
});
function useSelection() {
  const [sel, setSel] = useState(() => new Set());
  const toggle = useCallback(id => setSel(o => { const n = new Set(o); n.has(id) ? n.delete(id) : n.add(id); return n; }), []);
  return [sel, setSel, toggle];
}
export function PreExamFormPrintPage() {
  const choice = useExamChoice('form-print');
  const { exam } = choice;
  const [data, setData] = useState(null), [error, setError] = useState(''), [q, setQ] = useState(''), [cat, setCat] = useState('All');
  const [sel, setSel, toggle] = useSelection();
  useEffect(() => { setData(null); setSel(new Set()); if (!exam) return; papi('form-print', `/exam/${exam._id}/print`).then(setData).catch(err => setError(errorText(err))); }, [exam, setSel]);
  const roll = data?.roll || [], ql = q.trim().toLowerCase();
  const shown = roll.filter(s => (cat === 'All' || s.category === cat) && match(s, ql));
  const chosen = () => (sel.size ? roll.filter(s => sel.has(s.studentid)) : shown);
  const forms = () => examFormsHtml({ exam, institution: data.institution, schedule: data.schedule, students: chosen() });
  const ins = data?.institution;
  return <Box>
    <Hero eyebrow="Pre Exam Ayurveda" icon={PrintOutlined} title="Exam form print" subtitle="Print each student's exam form with photo, the institution name, logo and address, and the papers they will sit." />
    {(choice.error || error) && <Alert severity="error" sx={{ mb: 2, borderRadius: '12px' }}>{choice.error || error}</Alert>}
    <ExamChooser choice={choice} />
    {!exam ? <Empty icon={PrintOutlined} title="Choose an exam" text="Pick the academic year, then search for the exam." />
      : !data ? <Skeleton variant="rounded" height={320} sx={{ borderRadius: '16px' }} />
        : !roll.length ? <Empty icon={GroupsOutlined} title="The exam roll is empty" text="Add students on Exam form entry first." /> : <>
          <Box sx={{ ...card(theme.main, false), p: 2.25, mb: 2.5, display: 'flex', alignItems: 'center', gap: 2 }}>
            {ins.logo ? <Box component="img" src={ins.logo} alt="" sx={{ width: 56, height: 56, objectFit: 'contain' }} /> : <Box sx={{ width: 56, height: 56, borderRadius: '14px', display: 'grid', placeItems: 'center', bgcolor: alpha(theme.main, 0.1), color: theme.main }}><SchoolOutlined /></Box>}
            <Box sx={{ flex: 1, minWidth: 0 }}><Typography sx={{ fontWeight: 800, fontSize: 17 }}>{ins.name || 'Institution name not set'}</Typography><Typography variant="body2" color="text.secondary" noWrap>{[ins.university, ins.address].filter(Boolean).join(' · ') || 'Add the name, logo and address in Institution details.'}</Typography></Box>
            {(!ins.name || !ins.logo || !ins.address) && <Pill icon={<WarningAmberOutlined />} label="Institution details incomplete" color={colors.amber} />}
          </Box>
          <Tiles tiles={[{ label: 'Candidates', value: roll.length, icon: GroupsOutlined, color: colors.blue }, { label: 'Regular', value: roll.filter(s => s.category === 'Regular').length, icon: SchoolOutlined, color: theme.main }, { label: 'Remedial', value: roll.filter(s => s.category === 'Remedial').length, icon: ReplayOutlined, color: colors.red }, { label: 'Without photo', value: roll.filter(s => !s.photo).length, icon: BadgeOutlined, color: colors.amber }]} />
          <Stack direction={{ xs: 'column', md: 'row' }} gap={1.25} alignItems={{ md: 'center' }} sx={{ mb: 1.5 }}>
            <Stack direction="row" gap={1} sx={{ flex: 1 }}>{['All', 'Regular', 'Remedial'].map(c => <Chip key={c} label={c} onClick={() => setCat(c)} sx={{ fontWeight: 700, borderRadius: '10px', ...(cat === c ? { bgcolor: theme.main, color: '#fff', '&:hover': { bgcolor: theme.dark } } : { bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider' }) }} />)}</Stack>
            <TextField size="small" placeholder="Search reg. no. or name" value={q} onChange={e => setQ(e.target.value)} sx={{ ...inputSx, width: { md: 280 } }} />
          </Stack>
          <Stack direction="row" gap={1.25} alignItems="center" flexWrap="wrap" sx={{ mb: 2, p: 1.25, pl: 2, borderRadius: '14px', bgcolor: alpha(theme.main, 0.05), border: '1px solid', borderColor: alpha(theme.main, 0.15) }}>
            <Typography sx={{ fontWeight: 700, fontSize: 14 }}>{sel.size ? `${sel.size} selected` : `Printing all ${shown.length} shown`}</Typography>
            <Box sx={{ flex: 1 }} />
            <Button sx={ghostSx} onClick={() => setSel(sel.size ? new Set() : new Set(shown.map(s => s.studentid)))}>{sel.size ? 'Clear selection' : 'Select shown'}</Button>
            <Button sx={ghostSx} startIcon={<GroupsOutlined />} onClick={() => printHtml(photoListHtml({ exam, institution: ins, students: chosen() }))}>Print photo list</Button>
            <Button sx={ghostSx} startIcon={<PictureAsPdfOutlined />} onClick={() => downloadPdf(forms(), `Exam_forms_${safeName(exam.examname)}.pdf`).then(r => r?.missing && setError(photoWarning(r.missing))).catch(err => setError(errorText(err)))}>Download PDF</Button>
            <Button variant="contained" sx={solidSx} startIcon={<PrintOutlined />} onClick={() => printHtml(forms())}>{sel.size ? `Print ${sel.size} form(s)` : `Print ${shown.length} form(s)`}</Button>
          </Stack>
          {!shown.length ? <Empty icon={GroupsOutlined} title="No students match" text="Try another search or category." />
            : <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(3, 1fr)', md: 'repeat(4, 1fr)', xl: 'repeat(6, 1fr)' }, gap: 1.75 }}>{shown.map(s => <Student key={s.studentid} s={s} checked={sel.has(s.studentid)} onToggle={toggle}><Pill label={s.category} color={s.category === 'Remedial' ? colors.red : colors.blue} /><Pill label={`${s.courses.length} course(s)`} color={colors.slate} /></Student>)}</Box>}
        </>}
  </Box>;
}

// ---------- Confirm students ----------
export function PreExamConfirmPage() {
  const choice = useExamChoice('confirm');
  const { exam } = choice;
  const [data, setData] = useState(null), [error, setError] = useState(''), [notice, setNotice] = useState(''), [q, setQ] = useState(''), [filter, setFilter] = useState('Pending'), [dialog, setDialog] = useState(null);
  const [sel, setSel, toggle] = useSelection();
  const load = useCallback(() => { setSel(new Set()); if (!exam) { setData(null); return; } papi('confirm', `/exam/${exam._id}/confirm`).then(setData).catch(err => setError(errorText(err))); }, [exam, setSel]);
  useEffect(() => { setData(null); load(); }, [load]);
  const roll = data?.roll || [], ql = q.trim().toLowerCase();
  const filters = { All: () => true, Pending: s => s.status === 'Pending', Approved: s => s.status === 'Approved', 'Short attendance': s => s.attendance.status !== 'Eligible' };
  const shown = roll.filter(s => filters[filter](s) && match(s, ql));
  const picked = roll.filter(s => sel.has(s.studentid));
  const pendingPicked = picked.filter(s => s.status === 'Pending'), approvedPicked = picked.filter(s => s.status === 'Approved');
  return <Box>
    <Hero eyebrow="Pre Exam Ayurveda" icon={HowToRegOutlined} title="Confirm students for exam" subtitle="Check each candidate's photo and attendance, then approve them for the exam." />
    {(choice.error || error) && <Alert severity="error" onClose={() => setError('')} sx={{ mb: 2, borderRadius: '12px' }}>{choice.error || error}</Alert>}
    <ExamChooser choice={choice} />
    {!exam ? <Empty icon={HowToRegOutlined} title="Choose an exam" text="Pick the academic year, then search for the exam." />
      : !data ? <Skeleton variant="rounded" height={320} sx={{ borderRadius: '16px' }} />
        : !roll.length ? <Empty icon={GroupsOutlined} title="The exam roll is empty" text="Add students on Exam form entry first." /> : <>
          {notice && <Alert severity="success" onClose={() => setNotice('')} sx={{ mb: 2, borderRadius: '12px' }}>{notice}</Alert>}
          <Tiles tiles={[{ label: 'Candidates', value: roll.length, icon: GroupsOutlined, color: colors.blue }, { label: 'Approved', value: roll.filter(s => s.status === 'Approved').length, icon: CheckCircleOutline, color: colors.green }, { label: 'Pending', value: roll.filter(s => s.status === 'Pending').length, icon: HowToRegOutlined, color: colors.amber }, { label: `Below ${exam.minattendance}% or no attendance`, value: roll.filter(s => s.attendance.status !== 'Eligible').length, icon: WarningAmberOutlined, color: colors.red }]} />
          <Stack direction={{ xs: 'column', md: 'row' }} gap={1.25} alignItems={{ md: 'center' }} sx={{ mb: 1.5 }}>
            <Stack direction="row" gap={1} flexWrap="wrap" sx={{ flex: 1 }}>{Object.keys(filters).map(c => <Chip key={c} label={`${c} · ${roll.filter(filters[c]).length}`} onClick={() => { setFilter(c); setSel(new Set()); }} sx={{ fontWeight: 700, borderRadius: '10px', ...(filter === c ? { bgcolor: theme.main, color: '#fff', '&:hover': { bgcolor: theme.dark } } : { bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider' }) }} />)}</Stack>
            <TextField size="small" placeholder="Search reg. no. or name" value={q} onChange={e => setQ(e.target.value)} sx={{ ...inputSx, width: { md: 280 } }} />
          </Stack>
          <Stack direction="row" gap={1.25} alignItems="center" flexWrap="wrap" sx={{ mb: 2, p: 1.25, pl: 2, borderRadius: '14px', bgcolor: alpha(theme.main, 0.05), border: '1px solid', borderColor: alpha(theme.main, 0.15) }}>
            <Typography sx={{ fontWeight: 700, fontSize: 14 }}>{sel.size ? `${sel.size} selected` : 'Tick students to approve or undo'}</Typography>
            <Box sx={{ flex: 1 }} />
            <Button sx={ghostSx} disabled={!shown.length} onClick={() => setSel(sel.size ? new Set() : new Set(shown.map(s => s.studentid)))}>{sel.size ? 'Clear selection' : 'Select shown'}</Button>
            <Button sx={{ ...ghostSx, color: colors.red, borderColor: alpha(colors.red, 0.35) }} startIcon={<HighlightOff />} disabled={!approvedPicked.length} onClick={() => setDialog({ kind: 'undo', list: approvedPicked })}>Undo approval {approvedPicked.length || ''}</Button>
            <Button variant="contained" sx={solidSx} startIcon={<DoneAll />} disabled={!pendingPicked.length} onClick={() => setDialog({ kind: 'approve', list: pendingPicked })}>Approve {pendingPicked.length || ''}</Button>
          </Stack>
          {!shown.length ? <Empty icon={GroupsOutlined} title="No students here" text={filter === 'Pending' ? 'Everyone in the roll is approved.' : 'Try another filter or search.'} />
            : <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(3, 1fr)', md: 'repeat(4, 1fr)', xl: 'repeat(6, 1fr)' }, gap: 1.75 }}>{shown.map(s => { const a = s.attendance;
              return <Student key={s.studentid} s={s} checked={sel.has(s.studentid)} onToggle={toggle}>
                <Tooltip title={a.total ? `${a.present} of ${a.total} classes attended` : 'No attendance recorded for this program and semester'}><span><Pill label={a.percent === null ? 'No attendance' : `${a.percent}% attendance`} color={attColor(a.status)} /></span></Tooltip>
                <Pill label={s.status} color={s.status === 'Approved' ? colors.green : colors.amber} />
                {s.category === 'Remedial' && <Pill label="Remedial" color={colors.red} />}
              </Student>; })}</Box>}
        </>}
    {dialog?.kind === 'approve' && <ApproveDialog exam={exam} list={dialog.list} onClose={() => setDialog(null)} onDone={n => { setDialog(null); setNotice(`${n} student(s) approved for ${exam.examname}`); load(); }} />}
    {dialog?.kind === 'undo' && <Modal title="Undo approval" subtitle={exam.examname} onClose={() => setDialog(null)} actions={<><Cancel onClick={() => setDialog(null)} /><Button variant="contained" sx={{ ...solidSx, bgcolor: colors.red, '&:hover': { bgcolor: '#b91c1c' } }} onClick={async () => { try { const r = await papi('confirm', `/exam/${exam._id}/unapprove`, { ids: dialog.list.map(s => s.studentid) }); setDialog(null); setNotice(`${r.updated} approval(s) undone`); load(); } catch (err) { setDialog(null); setError(errorText(err)); } }}>Undo approval</Button></>}>
      <Typography>Move {dialog.list.length} approved student(s) back to Pending?</Typography>
    </Modal>}
  </Box>;
}
function ApproveDialog({ exam, list, onClose, onDone }) {
  const short = list.filter(s => s.attendance.status !== 'Eligible');
  const [reason, setReason] = useState(''), [touched, setTouched] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const reasonError = short.length && reason.trim().length < 5 ? 'Give a reason of at least 5 characters' : '';
  const go = async () => {
    setTouched(true); if (reasonError) return;
    setBusy(true); setError('');
    try { const r = await papi('confirm', `/exam/${exam._id}/approve`, { ids: list.map(s => s.studentid), reason: reason.trim() }); onDone(r.approved); }
    catch (err) { setError(errorText(err)); setBusy(false); }
  };
  return <Modal title="Approve for exam" subtitle={exam.examname} onClose={onClose} actions={<><Cancel onClick={onClose} /><Button variant="contained" sx={solidSx} disabled={busy} startIcon={<DoneAll />} onClick={go}>{busy ? 'Approving…' : `Approve ${list.length}`}</Button></>}>
    {error && <Alert severity="error" sx={{ mb: 2, borderRadius: '12px' }}>{error}</Alert>}
    <Typography sx={{ mb: 1.5 }}>Approve {list.length} student(s) to sit {exam.examname}?</Typography>
    {short.length > 0 && <>
      <Alert severity="warning" sx={{ mb: 1.5, borderRadius: '12px' }}>{short.length} of them are below the {exam.minattendance}% minimum or have no attendance: {short.slice(0, 6).map(s => `${s.regno} (${s.attendance.percent === null ? 'none' : `${s.attendance.percent}%`})`).join(', ')}{short.length > 6 ? ' …' : ''}</Alert>
      <TextField fullWidth multiline minRows={2} label="Reason for approving anyway *" value={reason} onChange={e => setReason(e.target.value)} onBlur={() => setTouched(true)} error={touched && !!reasonError} helperText={(touched && reasonError) || 'Saved with each of these students'} sx={inputSx} />
    </>}
  </Modal>;
}
