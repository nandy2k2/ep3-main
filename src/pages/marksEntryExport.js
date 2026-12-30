// Marks entry dashboard > Results > All marks: the Excel sheets, made from the marks of /results/marks and the results of /results.
import { METHODS, STATES } from './marksEntryModel';
import { semesterName } from './examConductModel';
import { hasPass } from './passRules';

export const SHEETS = [['question', 'Question-wise', 'Every question of every part, one line for each examiner'], ['part', 'Sub-component-wise', 'The mark used for each sub-component'], ['component', 'Component-wise', 'The total of each component'], ['total', 'Total marks', 'Total, final marks and status of each student'], ['examiner', 'Examiner-wise', 'Marks of every examiner side by side, the difference and the mark used']];
const round = n => (n == null || n === '' ? '' : Math.round(Number(n) * 100) / 100), partName = u => (u.name === u.component ? u.component : `${u.component}: ${u.name}`), who = (c, s) => ({ Program: c.program, 'Program code': c.programcode, Semester: semesterName(c.semester), Course: c.course, 'Course code': c.coursecode, 'Exam code': c.examcode, 'Reg no': s.regno, Student: s.student });
// Every row gets every column, so the headings stay in order even when courses differ.
const even = rows => { const keys = [...new Set(rows.flatMap(Object.keys))]; return rows.map(r => Object.fromEntries(keys.map(k => [k, r[k] ?? '']))); };
const each = (courses, fn) => courses.flatMap(c => c.students.flatMap(s => fn(c, s)));
const status = p => (p.accepted ? 'Difference accepted' : STATES[p.state]?.[0] || '');
function questions(courses) {
  const most = Math.max(1, ...each(courses, (c, s) => s.parts.flatMap(p => [p.final?.questions?.length || 0, ...p.own.map(o => o.questions.length)]))), cells = q => Object.fromEntries(Array.from({ length: most }, (_, i) => [`Q${i + 1}`, round(q?.[i])]));
  return each(courses, (c, s) => c.subs.flatMap((u, i) => { const p = s.parts[i], base = { ...who(c, s), Component: u.component, 'Sub-component': u.name }, name = no => (u.several ? u.list.find(e => e.no === no) : u.list[0])?.name || '', line = (no, x) => ({ ...base, 'Examiner no': no, Examiner: name(no), ...cells(x?.questions), Total: round(x?.total), 'Full marks': u.fullmarks }); return u.several ? p.own.map(o => line(o.no, o)) : [line(u.list[0]?.no ?? 1, p.final)]; }));
}
const parts = courses => each(courses, (c, s) => [{ ...who(c, s), ...c.subs.reduce((o, u, i) => { const k = `${partName(u)} (${u.fullmarks})`; return { ...o, [k in o ? `${k} ${i + 1}` : k]: round(s.parts[i].value) }; }, {}) }]);
const examiners = courses => { const most = Math.max(1, ...courses.flatMap(c => c.subs.flatMap(u => u.list.map(e => e.no || 1)))); return each(courses, (c, s) => c.subs.map((u, i) => { const p = s.parts[i], marks = u.several ? Object.fromEntries(p.own.map(o => [o.no, o.total])) : { 1: p.final?.total ?? p.value }, name = no => (u.several ? u.list.find(e => e.no === no) : u.list[0])?.name || ''; return { ...who(c, s), Component: u.component, 'Sub-component': u.name, 'Full marks': u.fullmarks, ...Object.fromEntries(Array.from({ length: most }, (_, k) => k + 1).flatMap(no => [[`Examiner ${no}`, no in marks || (!u.several && no === 1) ? name(no) : ''], [`Examiner ${no} marks`, round(marks[no])]])), Difference: round(p.diff), 'Combined by': u.several ? METHODS[p.own.length > u.list.filter(e => !e.extra).length ? c.rule.finalmethod : c.rule.method]?.[0] || '' : '', 'Mark used': round(p.value), Status: status(p) }; })); };
const components = rows => { const pass = hasPass(rows); return rows.map(r => ({ ...who(r, r), ...Object.fromEntries(r.components.flatMap(c => [[`${c.name || c.code} (${c.fullmarks})`, round(c.obtained)], ...(c.result ? [[`${c.name || c.code} pass marks`, round(c.passmarks)], [`${c.name || c.code} result`, c.result]] : [])])), ...(pass ? { 'Overall result': r.overallresult || '', 'Pass or fail': r.result || '', 'Failed in': (r.failedin || []).join(', ') } : {}), Status: r.status })); };
const totals = rows => { const pass = hasPass(rows); return rows.map(r => ({ ...who(r, r), Total: round(r.obtained), 'Full marks': r.fullmarks, 'Final marks': round(r.final), 'Final full marks': r.scaledfullmarks, Percent: r.scaledfullmarks ? round((r.final / r.scaledfullmarks) * 100) : '', ...(pass ? { 'Overall pass marks': round(r.passmarks), 'Overall result': r.overallresult || '', 'Pass or fail': r.result || '', 'Failed in': (r.failedin || []).join(', ') } : {}), Status: r.status, Missing: (r.missing || []).join(', ') })); };
// Pass and fail of a student, found by course and reg no, for the sheets made from the marks.
const at = (c, s) => [c.examcode, c.programcode, c.coursecode, s.regno].map(v => String(v ?? '').trim().toLowerCase()).join('|');
const partResult = (r, name) => r?.components.find(c => (c.name || c.code) === name || c.code === name)?.result || '';
function withPass(rows, results) {
  if (!hasPass(results)) return rows; const by = new Map(results.map(r => [at(r, r), r]));
  return rows.map(x => { const r = by.get(at({ examcode: x['Exam code'], programcode: x['Program code'], coursecode: x['Course code'] }, { regno: x['Reg no'] })); return { ...x, ...(x.Component ? { 'Component result': partResult(r, x.Component) } : Object.fromEntries((r?.components || []).filter(c => c.result).map(c => [`${c.name || c.code} result`, c.result]))), 'Pass or fail': r?.result || '' }; });
}
// [[sheet name, rows]] of the chosen sheets. A sheet without rows gets a short note instead of being empty.
export function allMarks(courses, results, picked) {
  const make = { question: () => withPass(questions(courses), results), part: () => withPass(parts(courses), results), component: () => components(results), total: () => totals(results), examiner: () => withPass(examiners(courses), results) };
  return SHEETS.filter(([k]) => picked.includes(k)).map(([k, name]) => { const rows = even(make[k]()); return [name, rows.length ? rows : [{ Note: 'No marks yet' }]]; });
}
