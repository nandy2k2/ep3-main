// Figures of Academic coordinator dashboard 2: what counts as done for a course, and the totals of a semester or program.
import ep1 from '../api/ep1';
import global1 from './global1';

export const ROOT = '/api/v2/academic-coordinator-2', FACULTY = '/api/v2/faculty-dashboard-3';
// The shared editors save through the dashboard that is open: the coordinator's, or the teacher's own courses.
let root = ROOT;
export const useRoot = path => { root = path; };
export const rootNow = () => root;
const auth = () => ({ headers: { Authorization: `Bearer ${global1.token}` } });
export const send = async (path, body) => (await ep1.post(`${root}${path}`, body, auth())).data;
export const load = async (path, params) => (await ep1.get(`${root}${path}`, { ...auth(), params })).data;

// key, label, colour, whether a course has it, short figure on the course card
export const AREAS = [
  { key: 'workload', label: 'Workload', color: '#db2777', done: c => c.teachers.length > 0, figure: c => c.teachers.length },
  { key: 'syllabus', label: 'Syllabus', color: '#7c3aed', done: c => c.syllabus > 0, figure: c => c.syllabus },
  { key: 'co', label: 'Course outcomes', short: 'CO', color: '#059669', done: c => c.co > 0, figure: c => c.co },
  { key: 'copo', label: 'CO-PO mapping', short: 'CO-PO', color: '#0891b2', done: c => c.copo > 0, figure: c => (c.copo ? 1 : 0) },
  { key: 'component', label: 'Assessment components', short: 'Assessment', color: '#d97706', done: c => c.component > 0 || !!c.structure, figure: c => c.component + (c.structure ? 1 : 0) },
  { key: 'assignment', label: 'Assignments', color: '#ea580c', done: c => c.assignment > 0, figure: c => c.assignment },
  { key: 'online', label: 'Online assessments', short: 'Online tests', color: '#e11d48', done: c => c.online > 0, figure: c => c.online },
  { key: 'material', label: 'Course material', short: 'Material', color: '#2563eb', done: c => c.material > 0, figure: c => c.material },
  { key: 'lesson', label: 'Lesson plan', short: 'Lessons', color: '#4f46e5', done: c => c.lesson > 0, figure: c => c.lesson },
  { key: 'sequence', label: 'Sequential learning', short: 'Sequence', color: '#0d9488', done: c => c.sequence > 0, figure: c => c.sequence }
];
// Shown on Faculty dashboard 3 only, so they do not count towards how complete a course is.
const TEACHING = [{ key: 'live', label: 'Live quiz', color: '#c026d3' }, { key: 'prereading', label: 'Pre reading material', short: 'Pre reading', color: '#0284c7' }];
export const areaOf = key => AREAS.find(a => a.key === key) || TEACHING.find(a => a.key === key);
const round = n => Math.round(n * 100) / 100;
export function rollup(courses) {
  const done = Object.fromEntries(AREAS.map(a => [a.key, courses.filter(a.done).length])), credit = list => round(list.reduce((n, c) => n + Number(c.credit || 0), 0)), elective = courses.filter(c => c.deliverytype === 'Elective');
  return { n: courses.length, done, credits: credit(courses), elective: credit(elective), compulsory: credit(courses.filter(c => c.deliverytype !== 'Elective')), hours: round(courses.reduce((n, c) => n + Number(c.hours || 0), 0)), percent: courses.length ? Math.round((AREAS.reduce((n, a) => n + done[a.key], 0) / (courses.length * AREAS.length)) * 100) : 0 };
}
// Program credits against the credits of its courses. Electives may go above the total, because students choose among them.
export function creditState(total, r) {
  if (!r.n) return { ok: false, color: '#64748b', text: 'No courses added' };
  if (!total) return { ok: false, color: '#d97706', text: 'Total credits not set' };
  const gap = round(total - r.credits);
  if (gap === 0) return { ok: true, color: '#059669', text: 'Credits match' };
  if (gap > 0) return { ok: false, color: '#dc2626', text: `${gap} credits short` };
  if (r.elective && r.compulsory <= total) return { ok: true, color: '#0891b2', text: 'Includes elective choices' };
  return { ok: false, color: '#dc2626', text: `${-gap} credits over` };
}
const k = v => String(v ?? '').trim().toLowerCase();
export const coursesOf = (courses, p) => courses.filter(c => k(c.programcode) === k(p.programcode) && k(c.regulation) === k(p.regulation));
export function semestersOf(courses) {
  const m = new Map(); for (const c of courses) m.set(c.semester, [...(m.get(c.semester) || []), c]);
  return [...m].map(([semester, list]) => ({ semester, courses: list, ...rollup(list) })).sort((a, b) => a.semester.localeCompare(b.semester, undefined, { numeric: true }));
}
export const semesterName = s => (/^\d+$/.test(String(s)) ? `Semester ${s}` : String(s));
// Dates typed in Excel arrive as serial numbers.
export function excelDate(value, time) {
  const n = Number(value); if (!/^\d{5}(\.\d+)?$/.test(String(value)) || n < 20000) { const m = String(value || '').trim().match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})(.*)$/); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}${m[4]}` : value; }
  const d = new Date(Math.round((n - 25569) * 1440) * 60000).toISOString(); return time ? `${d.slice(0, 10)} ${d.slice(11, 16)}` : d.slice(0, 10);
}
export const pad = n => String(n).padStart(2, '0');
export const localInput = v => { if (!v) return ''; const d = new Date(v); return Number.isNaN(d.getTime()) ? '' : `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
export const showDate = v => { const d = v && new Date(/^\d{4}-\d{2}-\d{2}$/.test(v) ? `${v}T00:00:00` : v); return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : ''; };
export const showTime = v => { const d = v && new Date(v); return d && !Number.isNaN(d.getTime()) ? d.toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : ''; };
