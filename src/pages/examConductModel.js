// Exam conduct dashboard: steps, grouping and figures shared by its screens. The server decides every status.
export const ROOT = '/api/v2/exam-conduct-dashboard';
export const INDIGO = '#4f46e5', GREEN = '#059669', AMBER = '#b45309', RED = '#dc2626', SLATE = '#64748b', BLUE = '#2563eb', VIOLET = '#7c3aed', TEAL = '#0f766e';
export const STEPS = [['exam', 'Exam', BLUE], ['form', 'Exam form', VIOLET], ['fees', 'Exam fees', TEAL], ['dates', 'Dates and fine', '#be185d'], ['roll', 'Exam roll', INDIGO], ['timetable', 'Timetable', '#c2410c'], ['seats', 'Seat no', '#0369a1'], ['codes', 'Barcode', '#334155']];
export const TYPES = ['Internal', 'External', 'Practical'], SESSIONS = ['Odd', 'Even'], EXAMTYPES = ['Regular', 'Supplementary'];
export const percent = t => (t && t.total ? Math.round((t.done / t.total) * 100) : 0);
export const show = d => (/^\d{4}-\d\d-\d\d/.test(d || '') ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : '');
export const semesterName = s => (/^\d+$/.test(s) ? `Semester ${s}` : s);
export const stepName = (k, name) => ({ exam: 'Exams (by program)', form: 'Exam forms (by program)' }[k] || name);
const group = (rows, f) => { const m = new Map(); for (const r of rows) { const k = f(r); if (!m.has(k)) m.set(k, []); m.get(k).push(r); } return [...m.entries()]; };
// One exam for each program and one form for each exam, so a program counts once for both.
export const examState = rows => { const n = rows.filter(r => r.exam.state === 'done').length; return !n ? 'todo' : n === rows.length ? 'done' : 'part'; };
// Students of the classes in these rows. Each class (program and semester) is counted once.
export function people(rows) { const p = { total: 0, eligible: 0, onroll: 0, sent: 0 }; for (const s of new Map(rows.map(r => [r.students.key, r.students])).values()) for (const k of Object.keys(p)) p[k] += s[k]; return p; }
// Eligible students of the classes where this step is ready for every course.
export const covered = (rows, step) => group(rows, r => r.students.key).filter(([, l]) => l.every(r => ['done', 'na'].includes(r[step].state))).reduce((n, [, l]) => n + l[0].students.eligible, 0);
// Fee payment of the classes and exams in these rows. data: the server's counts, one for each exam and class.
export function payments(rows, pay) {
  const made = rows.filter(r => r.exam.state === 'done'); if (!made.length) return null; const need = made.filter(r => r.fees.state !== 'na'); if (!need.length) return { state: 'na' }; if (!pay.map) return { state: pay.error ? 'error' : 'loading' };
  const o = { state: 'ok', paid: 0, unpaid: 0, nofee: 0, cancelled: 0, exams: new Set(need.map(r => r.exam.examcode)).size }; for (const k of new Set(need.map(r => `${r.exam.examcode}|${r.students.key}`.toLowerCase()))) { const x = pay.map.get(k); if (x) for (const f of ['paid', 'unpaid', 'nofee', 'cancelled']) o[f] += x[f]; } return o;
}
// The exams of a program, each with its form.
// Class attendance and admit card figures of these courses, counted for each student and course on the exam roll.
const onRoll = rows => { const made = rows.filter(r => r.exam.state === 'done'), use = made.filter(r => r.roll.count > 0); return { use, state: !made.length ? 'exam' : !use.length ? 'roll' : 'ok' }; };
export function attendanceOf(rows, att) { const { use, state } = onRoll(rows); if (state !== 'ok') return { state }; if (!att.map) return { state: att.error ? 'error' : 'loading' }; const o = { state, n: 0, known: 0, sum: 0, below: 0 }; for (const r of use) { const x = att.map.get(r.id); if (x) for (const f of ['n', 'known', 'sum', 'below']) o[f] += x[f]; } return { ...o, average: o.known ? Math.round((o.sum / o.known) * 10) / 10 : 0 }; }
export function admitOf(rows) { const { use, state } = onRoll(rows); return state !== 'ok' ? { state } : { state, ...use.reduce((o, r) => ({ yes: o.yes + r.admit.count, no: o.no + r.admit.no, checked: o.checked + r.admit.checked }), { yes: 0, no: 0, checked: 0 }) }; }
export const examsOf = rows => group(rows.filter(r => r.exam.state === 'done'), r => `${r.programcode}|${r.exam.examcode}`.toLowerCase()).map(([id, l]) => ({ id, ...l[0].exam, programcode: l[0].programcode, form: l[0].form, rows: l, semesters: [...new Map(l.map(r => [r.students.key, r.semester])).values()], people: people(l.map(r => ({ students: { ...r.students, onroll: r.exam.onroll || 0, sent: r.exam.sent || 0 } }))) }));
export function formState(rows) { const made = rows.filter(r => r.exam.state === 'done'), need = (made.length ? made : rows).filter(r => r.form.state !== 'na'); return !need.length ? 'na' : need.every(r => r.form.state === 'done') ? 'done' : need.some(r => r.form.state !== 'todo') ? 'part' : 'todo'; }
export function tally(rows, withForm = true) {
  const t = Object.fromEntries(STEPS.map(([k]) => [k, { done: 0, part: 0, total: 0 }])); let students = 0;
  const add = (k, s) => { if (s === 'na') return; t[k].total += 1; if (s === 'done') t[k].done += 1; else if (s === 'part') t[k].part += 1; };
  for (const r of rows) { students += r.roll.count; for (const [k] of STEPS) if (k !== 'form' && !(k === 'exam' && withForm)) add(k, r[k].state); }
  if (withForm) for (const [, l] of group(rows, r => r.programcode.toLowerCase())) { add('exam', examState(l)); add('form', formState(l)); }
  const used = Object.values(t).filter(x => x.total), all = used.length && used.every(x => x.done === x.total); return { steps: t, percent: all ? 100 : used.length ? Math.min(99, Math.round((used.reduce((n, x) => n + x.done / x.total, 0) / used.length) * 100)) : 0, students, count: rows.length, people: people(rows), covered: { fees: covered(rows, 'fees'), dates: covered(rows, 'dates') } };
}
export const tree = rows => group(rows, r => r.programcode.toLowerCase()).map(([id, list]) => ({ id: `p:${id}`, program: list[0].program, programcode: list[0].programcode, rows: list, ...tally(list), exam: examState(list), form: formState(list), exams: examsOf(list), semesters: group(list, r => r.students.key.split('|').pop()).map(([s, l]) => ({ id: `s:${id}|${s}`, semester: l[0].semester, rows: l, ...tally(l, false) })) }));
export function filterRows(rows, f) {
  const q = (f.query || '').trim().toLowerCase(), programs = new Set((f.programs || []).map(p => p.programcode.toLowerCase())), semesters = new Set((f.semesters || []).map(s => s.key)), courses = new Set((f.courses || []).map(c => c.coursecode.toLowerCase())), [step, state] = (f.pending || '').split(':');
  return rows.filter(r => (!programs.size || programs.has(r.programcode.toLowerCase())) && (!semesters.size || semesters.has(r.students.key.split('|').pop())) && (!courses.size || courses.has(r.coursecode.toLowerCase())) && (!step || (state === 'done' ? r[step].state === 'done' : ['todo', 'part'].includes(r[step].state))) && (!q || [r.course, r.coursecode, r.program, r.programcode, r.exam.name, r.exam.examcode].some(v => String(v || '').toLowerCase().includes(q))));
}
// The rows a step can be generated for.
export const programsFor = (rows, step) => new Set(rows.filter(canDo[step]).map(r => r.programcode.toLowerCase())).size;
export const formExams = rows => new Set(rows.filter(canDo.form).map(r => `${r.programcode}|${r.exam.examcode}`.toLowerCase())).size;
export const canDo = {
  exam: r => r.exam.state !== 'done', form: r => r.exam.state === 'done' && ['todo', 'part'].includes(r.form.state),
  fees: r => r.exam.state === 'done' && r.fees.state !== 'na', dates: r => r.exam.state === 'done', roll: r => r.exam.state === 'done',
  timetable: r => r.exam.state === 'done' && r.timetable.state !== 'na', seats: r => r.roll.count > 0 && r.seats.state !== 'na', codes: r => r.roll.count > 0 && r.codes.state !== 'na'
};
const real = d => /^\d{4}-\d\d-\d\d$/.test(d || '');
export function dateErrors(v) {
  const e = {}, fine = v.finefrom || v.fineto || String(v.amount || '').trim(), n = Number(String(v.amount || '').replace(/,/g, ''));
  if (v.startdate && !v.enddate) e.enddate = 'Enter the exam end date too'; if (v.enddate && !v.startdate) e.startdate = 'Enter the exam start date too';
  if (real(v.startdate) && real(v.enddate) && v.enddate < v.startdate) e.enddate = 'Must be on or after the exam start date';
  if (real(v.lastdate) && real(v.startdate) && v.lastdate > v.startdate) e.lastdate = `Must be on or before the exam start date, ${show(v.startdate)}`;
  if (fine) { if (!v.finefrom) e.finefrom = 'Enter the fine start date'; if (!v.fineto) e.fineto = 'Enter the fine end date'; if (!String(v.amount || '').trim()) e.amount = 'Enter the fine amount'; else if (!(n > 0 && n <= 1e6)) e.amount = 'Enter an amount above 0'; if (v.finefrom && v.fineto && v.fineto < v.finefrom) e.fineto = 'Must be on or after the fine start date'; else if (v.fineto && v.lastdate && v.fineto > v.lastdate) e.fineto = `The form closes after the last date, ${show(v.lastdate)}, so the fine must end by then`; }
  if (!Object.keys(e).length && !v.startdate && !v.lastdate && !fine) e.startdate = 'Enter at least one date';
  return e;
}
export const feeError = v => { const t = String(v ?? '').replace(/,/g, '').trim(), n = Number(t); return t === '' ? '' : !Number.isFinite(n) || n < 0 || n > 1e6 ? 'Enter an amount from 0 to 10,00,000' : ''; };
