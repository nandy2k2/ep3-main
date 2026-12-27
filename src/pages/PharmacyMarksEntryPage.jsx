// Marks entry for the signed-in user: assignment cards, then a question-wise sheet for the chosen course component.
import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert, Box, Breadcrumbs, Button, Card, CardActionArea, Chip, LinearProgress, Link, Skeleton, Snackbar, Stack, Typography
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { EditNote, EventBusy, Groups, Lock, Save, UploadFile } from '@mui/icons-material';
import { useNavigate, useParams } from 'react-router-dom';
import MenuPageShell from './MenuPageShell';
import {
  ComponentChip, EmptyState, Hero, ModeChip, PM_PAGES, Ring, SearchField, WindowChip, cardGrid, componentColor, componentLabel, errorText, plural, pmGet, pmSend, useDeferredSearch
} from './PharmacyMarksShared';
import { MarksUploadDialog, cellError, subTotal } from './PharmacyMarksUpload';

const home = PM_PAGES.entry;
export { cellError };
const asText = v => (v == null ? '' : String(v));

const AssignmentCard = memo(function AssignmentCard({ a, onOpen }) {
  const color = componentColor(a.componentcode), open = a.window === 'Open';
  return (
    <Card elevation={0} sx={{ borderRadius: '18px', border: '1px solid', borderColor: open ? alpha(color, 0.4) : 'divider', overflow: 'hidden', transition: 'all .2s', '&:hover': { transform: 'translateY(-3px)', boxShadow: `0 16px 30px -18px ${alpha(color, 0.8)}` } }}>
      <Box sx={{ height: 5, bgcolor: open ? color : 'action.disabledBackground' }} />
      <CardActionArea onClick={() => onOpen(a._id)} sx={{ p: 2.25 }} aria-label={`Enter marks for ${a.course} ${a.componentcode}${a.mode === 'Remedial' ? ' remedial' : ''}`}>
        <Stack direction="row" gap={2} alignItems="flex-start">
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Stack direction="row" gap={1} alignItems="center" mb={0.5} flexWrap="wrap"><ComponentChip code={a.componentcode} name={a.component} />{a.mode === 'Remedial' && <ModeChip mode="Remedial" />}<WindowChip {...a} />{a.examinerno > 0 && <Chip size="small" variant="outlined" label={a.recheck ? `Examiner ${a.examinerno}, second look` : `Examiner ${a.examinerno}`} />}</Stack>
            <Typography fontWeight={800} sx={{ lineHeight: 1.25 }}>{a.course}</Typography>
            <Typography variant="body2" color="text.secondary">{a.coursecode} · Semester {a.semester} · {a.program}</Typography>
            <Typography variant="body2" color="text.secondary">{a.exam} ({a.examcode})</Typography>
          </Box>
          <Ring value={a.percent} size={68} />
        </Stack>
        <Stack direction="row" gap={0.75} mt={1.5} flexWrap="wrap">
          {a.subcomponents.map(s => <Chip key={s._id} size="small" variant="outlined" label={`${s.name} · ${s.questions}Q · ${s.fullmarks}`} />)}
        </Stack>
        <Typography variant="caption" color="text.secondary" component="div" mt={1}>{a.studentsdone} of {plural(a.students, 'student')} complete</Typography>
      </CardActionArea>
    </Card>
  );
});

// One student's row keeps its own state; the sheet only learns which rows changed.
const StudentRow = memo(function StudentRow({ index, student, subs, initial, readOnly, onEdit }) {
  const [values, setValues] = useState(initial);
  const change = (subid, q, value) => setValues(v => { const next = { ...v, [subid]: v[subid].map((x, i) => (i === q ? value : x)) }; onEdit(student.regno, next); return next; });
  let col = 0;
  return (
    <tr>
      <td className="pm-sticky pm-reg">{student.regno}</td>
      <td className="pm-sticky2">{student.student}</td>
      {subs.map(s => {
        const list = values[s._id], total = subTotal(list), over = total > s.fullmarks;
        return (
          <React.Fragment key={s._id}>
            {list.map((v, q) => {
              const err = cellError(v, s.fullmarks), c = col++;
              return (
                <td key={q} className="pm-cell">
                  <input aria-label={`${student.regno} ${s.name} Q${q + 1}`} data-r={index} data-c={c} inputMode="decimal" value={v} disabled={readOnly}
                    title={err || undefined} className={err ? 'pm-bad' : ''} onChange={e => change(s._id, q, e.target.value.trim())} />
                </td>
              );
            })}
            <td className={`pm-total${over ? ' pm-over' : ''}`} title={over ? `More than ${s.fullmarks}` : undefined}>{list.every(v => v === '') ? '–' : total}</td>
          </React.Fragment>
        );
      })}
    </tr>
  );
});

export const EntrySheet = memo(function EntrySheet({ sheet, onSaved }) {
  const { assignment: a, subcomponents: subs, students, marks } = sheet, readOnly = a.window !== 'Open';
  const initial = useMemo(() => Object.fromEntries(students.map(st => [st.regno, Object.fromEntries(subs.map(s => [s._id, Array.from({ length: s.questions }, (_, i) => asText(marks[st.regno]?.[s._id]?.questions?.[i]))]))])), [students, subs, marks]);
  const latest = useRef({}), dirty = useRef(new Set());
  const [dirtyCount, setDirtyCount] = useState(0), [busy, setBusy] = useState(false), [error, setError] = useState(''), [savedAt, setSavedAt] = useState('');
  const [uploading, setUploading] = useState(false), [version, setVersion] = useState(0);
  const [search, setSearch] = useState(''), deferred = useDeferredSearch(search);
  const onEdit = useCallback((regno, values) => { latest.current[regno] = values; if (!dirty.current.has(regno)) { dirty.current.add(regno); setDirtyCount(dirty.current.size); } }, []);
  const current = useCallback(regno => latest.current[regno] || initial[regno], [initial]);
  const closeUpload = useCallback(() => setUploading(false), []);
  // Uploaded marks are already saved: show them, and keep unsaved typing for the other students.
  const onUploaded = useCallback(rows => {
    for (const r of rows) { latest.current[r.regno] = r.marks; dirty.current.delete(r.regno); }
    setDirtyCount(dirty.current.size); setVersion(v => v + 1); setSavedAt(new Date().toLocaleTimeString()); setError(''); setUploading(false); onSaved?.();
  }, [onSaved]);
  useEffect(() => {
    const warn = e => { if (dirty.current.size) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', warn); return () => window.removeEventListener('beforeunload', warn);
  }, []);
  const shown = useMemo(() => { const t = deferred.trim().toLowerCase(); return t ? students.filter(s => s.regno.toLowerCase().includes(t) || (s.student || '').toLowerCase().includes(t)) : students; }, [students, deferred]);
  const save = async () => {
    const rows = [...dirty.current].map(regno => ({ regno, marks: latest.current[regno] }));
    const bad = [];
    for (const r of rows) for (const s of subs) {
      const list = r.marks[s._id];
      if (list.some(v => cellError(v, s.fullmarks)) || subTotal(list) > s.fullmarks) bad.push(`${r.regno} (${s.name})`);
    }
    if (bad.length) { setError(`Fix the highlighted marks first: ${bad.slice(0, 6).join(', ')}${bad.length > 6 ? ` and ${bad.length - 6} more` : ''}`); return; }
    setBusy(true); setError('');
    try {
      await pmSend('post', `/entry/sheet/${a._id}`, { rows });
      for (const r of rows) if (latest.current[r.regno] === r.marks) dirty.current.delete(r.regno);
      setDirtyCount(dirty.current.size); setSavedAt(new Date().toLocaleTimeString()); onSaved?.();
    } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };
  const move = e => {
    const t = e.target; if (t.tagName !== 'INPUT' || t.dataset.r == null) return;
    const r = Number(t.dataset.r), c = Number(t.dataset.c);
    const go = (dr, dc) => { const next = e.currentTarget.querySelector(`input[data-r="${r + dr}"][data-c="${c + dc}"]`); if (next) { e.preventDefault(); next.focus(); next.select(); } };
    if (e.key === 'Enter' || e.key === 'ArrowDown') go(1, 0); else if (e.key === 'ArrowUp') go(-1, 0);
    else if (e.key === 'ArrowRight' && t.selectionStart === t.value.length) go(0, 1); else if (e.key === 'ArrowLeft' && t.selectionStart === 0) go(0, -1);
  };
  const color = componentColor(a.componentcode);
  return (
    <Stack gap={2}>
      {readOnly && <Alert icon={a.window === 'Upcoming' ? <EventBusy /> : <Lock />} severity="info">{a.window === 'Upcoming' ? `Marks entry opens on ${a.startdate}.` : `Marks entry closed on ${a.enddate}.`} You can view the marks but not change them.</Alert>}
      {error && <Alert severity="error" onClose={() => setError('')}>{error}</Alert>}
      <Stack direction={{ xs: 'column', md: 'row' }} gap={2} alignItems={{ md: 'center' }}>
        <SearchField value={search} onChange={setSearch} placeholder="Find a student" />
        <Typography variant="body2" color="text.secondary" sx={{ flex: 1 }}>Enter or ↓ moves down · ↑ moves up · ← → move across. Leave a question blank if not answered.</Typography>
        {savedAt && !dirtyCount && <Chip color="success" size="small" label={`Saved ${savedAt}`} />}
        {!readOnly && !!students.length && <Button variant="outlined" startIcon={<UploadFile />} disabled={busy} onClick={() => setUploading(true)} sx={{ borderRadius: '10px', color, borderColor: alpha(color, 0.5) }}>Bulk upload</Button>}
        {!readOnly && <Button variant="contained" startIcon={<Save />} disabled={busy || !dirtyCount} onClick={save} sx={{ borderRadius: '10px', bgcolor: color }}>{dirtyCount ? `Save ${plural(dirtyCount, 'student')}` : 'Saved'}</Button>}
      </Stack>
      {busy && <LinearProgress />}
      {uploading && <MarksUploadDialog assignment={a} subs={subs} students={students} current={current} color={color} onClose={closeUpload} onUploaded={onUploaded} />}
      {!students.length ? <EmptyState icon={Groups} title="No students on the examroll" text="Students appear here when examroll has entries for this exam, program and course." /> : (
        <Box sx={{ overflow: 'auto', maxHeight: '68vh', border: '1px solid', borderColor: 'divider', borderRadius: '14px',
          '& table': { borderCollapse: 'separate', borderSpacing: 0, width: 'max-content', minWidth: '100%', fontSize: 14 },
          '& th, & td': { borderBottom: '1px solid', borderColor: 'divider', px: 1, py: 0.5, whiteSpace: 'nowrap', bgcolor: 'background.paper' },
          '& thead th': { position: 'sticky', top: 0, zIndex: 2, bgcolor: 'grey.50', fontWeight: 700 },
          '& thead tr:nth-of-type(2) th': { top: 33 },
          '& .pm-sticky': { position: 'sticky', left: 0, zIndex: 1, minWidth: 120, fontWeight: 600 },
          '& .pm-sticky2': { position: 'sticky', left: 136, zIndex: 1, minWidth: 180, borderRight: '2px solid', borderRightColor: 'divider' },
          '& thead .pm-sticky, & thead .pm-sticky2': { zIndex: 3 },
          '& .pm-cell input': { width: 58, height: 32, border: '1px solid', borderColor: 'divider', borderRadius: '8px', textAlign: 'center', font: 'inherit', outline: 'none', bgcolor: 'transparent', color: 'text.primary' },
          '& .pm-cell input:focus': { borderColor: color, boxShadow: `0 0 0 3px ${alpha(color, 0.18)}` },
          '& .pm-cell input.pm-bad': { borderColor: 'error.main', bgcolor: alpha('#ef4444', 0.08) },
          '& .pm-cell input:disabled': { bgcolor: 'action.hover' },
          '& .pm-total': { fontWeight: 800, textAlign: 'center', minWidth: 64, bgcolor: alpha(color, 0.06), color },
          '& .pm-over': { color: 'error.main', bgcolor: alpha('#ef4444', 0.1) },
          '& tbody tr:hover td': { bgcolor: 'action.hover' } }}>
          <table>
            <thead>
              <tr>
                <th className="pm-sticky" rowSpan={2}>Enrollment no</th>
                <th className="pm-sticky2" rowSpan={2}>Student</th>
                {subs.map(s => <th key={s._id} colSpan={s.questions + 1} style={{ textAlign: 'center' }}>{s.name} <Typography component="span" variant="caption" color="text.secondary">· full marks {s.fullmarks}</Typography></th>)}
              </tr>
              <tr>
                {subs.map(s => (
                  <React.Fragment key={s._id}>
                    {Array.from({ length: s.questions }, (_, q) => <th key={q} style={{ textAlign: 'center' }}>Q{q + 1}</th>)}
                    <th style={{ textAlign: 'center' }}>Total</th>
                  </React.Fragment>
                ))}
              </tr>
            </thead>
            <tbody onKeyDown={move}>
              {shown.map((st, i) => <StudentRow key={`${st.regno}|${version}`} index={i} student={st} subs={subs} initial={current(st.regno)} readOnly={readOnly} onEdit={onEdit} />)}
            </tbody>
          </table>
        </Box>
      )}
    </Stack>
  );
});

export default function PharmacyMarksEntryPage() {
  const { assignmentid } = useParams(), navigate = useNavigate();
  const [mine, setMine] = useState(null), [sheet, setSheet] = useState(null), [error, setError] = useState(''), [tick, setTick] = useState(0), [notice, setNotice] = useState('');
  useEffect(() => {
    if (assignmentid) return undefined;
    const c = new AbortController(); setError('');
    pmGet('/entry/mine', undefined, c.signal).then(r => { if (!c.signal.aborted) setMine(r); }).catch(e => { if (!c.signal.aborted) setError(errorText(e)); });
    return () => c.abort();
  }, [assignmentid, tick]);
  useEffect(() => {
    setSheet(null);
    if (!assignmentid) return undefined;
    const c = new AbortController(); setError('');
    pmGet(`/entry/sheet/${assignmentid}`, undefined, c.signal).then(r => { if (!c.signal.aborted) setSheet(r); }).catch(e => { if (!c.signal.aborted) setError(errorText(e)); });
    return () => c.abort();
  }, [assignmentid]);
  const open = useCallback(id => navigate(`${home}/${id}`), [navigate]);
  const onSaved = useCallback(() => { setNotice('Marks saved'); setTick(t => t + 1); }, []);
  const rows = useMemo(() => mine?.rows || [], [mine]);
  const counts = useMemo(() => ({ open: rows.filter(r => r.window === 'Open').length, done: rows.filter(r => r.percent >= 100).length }), [rows]);
  const a = sheet?.assignment;
  return (
    <MenuPageShell title="Pharmacy marks entry">
      <Stack gap={3} sx={{ p: { xs: 2, md: 3 }, minWidth: 0 }}>
        {!assignmentid ? (
          <Hero icon={EditNote} color="#d97706" title="Marks entry" subtitle="Courses and components assigned to you. Marks can be entered only inside each window."
            stats={[{ label: 'Assigned', value: rows.length }, { label: 'Open now', value: counts.open }, { label: 'Complete', value: counts.done }]} />
        ) : a && (
          <Hero icon={EditNote} color={a.mode === 'Remedial' ? '#e11d48' : componentColor(a.componentcode)} title={`${a.course} · ${componentLabel({ code: a.componentcode, name: a.component })}${a.mode === 'Remedial' ? ' · Remedial' : ''}`}
            subtitle={`${a.coursecode} · Semester ${a.semester} · ${a.program} · ${a.exam} (${a.examcode})`}
            stats={[{ label: 'Students', value: sheet.students.length }, { label: 'Set', value: a.mode || 'Regular' }, { label: 'Window', value: a.window }]} />
        )}
        <Breadcrumbs>
          <Link component="button" underline="hover" onClick={() => navigate(home)}>My marks entry</Link>
          {a && <Typography color="text.primary">{a.course} · {componentLabel({ code: a.componentcode, name: a.component })}{a.mode === 'Remedial' ? ' · Remedial' : ''}</Typography>}
        </Breadcrumbs>
        {error && <Alert severity="error">{error}</Alert>}
        {!assignmentid && !mine && !error && <Box sx={cardGrid(320)}>{[0, 1, 2].map(i => <Skeleton key={i} variant="rounded" height={190} sx={{ borderRadius: '18px' }} />)}</Box>}
        {!assignmentid && mine && (rows.length ? <Box sx={cardGrid(330)}>{rows.map(r => <AssignmentCard key={r._id} a={r} onOpen={open} />)}</Box>
          : <EmptyState icon={EditNote} title="Nothing assigned to you" text="Your exam team assigns courses and components for marks entry." />)}
        {assignmentid && !sheet && !error && <LinearProgress />}
        {sheet && <EntrySheet sheet={sheet} onSaved={onSaved} />}
      </Stack>
      <Snackbar open={!!notice} autoHideDuration={2500} onClose={() => setNotice('')}><Alert severity="success" variant="filled">{notice}</Alert></Snackbar>
    </MenuPageShell>
  );
}
