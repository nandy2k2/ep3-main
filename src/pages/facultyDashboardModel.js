// Figures and lists of Faculty dashboard 3: the state of a class, the five ways to take attendance, and the pages it opens.
import { semesterName } from './academicCoordinatorModel';

export const T = v => String(v ?? '').trim();
export const TONE = { taken: '#059669', today: '#4f46e5', overdue: '#dc2626', upcoming: '#2563eb' };
export const dayKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const moveMonth = (month, n) => { const [y, m] = month.split('-').map(Number); return dayKey(new Date(y, m - 1 + n, 1)).slice(0, 7); };
// Full weeks, Monday to Sunday, that cover the month (2026-12).
export function monthDays(month) {
  const [y, m] = month.split('-').map(Number), lead = (new Date(y, m - 1, 1).getDay() + 6) % 7, total = Math.ceil((lead + new Date(y, m, 0).getDate()) / 7) * 7;
  return Array.from({ length: total }, (_, i) => dayKey(new Date(y, m - 1, 1 - lead + i)));
}
// taken, today (from its start time today), overdue, or upcoming
export function classState(c, now = new Date()) {
  if (c.marked > 0) return 'taken';
  const today = dayKey(now);
  return c.date === today ? 'today' : c.date < today ? 'overdue' : 'upcoming';
}
export const isLive = (c, now = new Date()) => !!c.startsat && new Date(c.startsat) <= now && new Date(c.endsat) >= now;
// Attendance to take: today first, then the latest missed ones, then what is coming. Taken: latest first.
export function sortClasses(list, tab) {
  const at = c => `${c.date} ${c.start}`, up = (a, b) => at(a).localeCompare(at(b)), rank = { today: 0, overdue: 1, upcoming: 2 };
  return tab === 'taken' ? [...list].sort((a, b) => up(b, a)) : [...list].sort((a, b) => rank[a.state] - rank[b.state] || (a.state === 'overdue' ? up(b, a) : up(a, b)));
}
export const METHODS = [
  { key: 'section-otp', label: 'Sectionwise OTP attendance', text: 'Students of the section enter the codes you show', kind: 'otp', mode: 'section', color: '#4f46e5', first: true },
  { key: 'otp', label: 'OTP attendance', text: 'The whole class enters the codes you show', kind: 'otp', mode: 'class', color: '#0891b2' },
  { key: 'section', label: 'Sectionwise attendance', text: 'Mark each student of the section', kind: 'roll', mode: 'section', color: '#059669' },
  { key: 'group', label: 'Class group attendance 2', text: 'Mark the students of one class group', kind: 'roll', mode: 'group', color: '#d97706' },
  { key: 'photo', label: 'Photo attendance', text: 'AI finds the students in class photos', kind: 'photo', mode: 'section', color: '#db2777' }
];
// What a teacher keeps for a course, in the order of the course screen.
export const PARTS = ['assignment', 'online', 'live', 'material', 'prereading', 'lesson', 'sequence'];
export function semesterCards(courses) {
  const m = new Map(); for (const c of courses) m.set(c.semester, [...(m.get(c.semester) || []), c]);
  return [...m].map(([semester, list]) => ({ semester, name: semesterName(semester), courses: list, ...Object.fromEntries(PARTS.map(p => [p, list.reduce((n, c) => n + (c[p] || 0), 0)])) })).sort((a, b) => a.semester.localeCompare(b.semester, undefined, { numeric: true }));
}
export const dayLabel = (date, now = new Date()) => {
  const d = new Date(`${date}T00:00:00`), t = new Date(now.getFullYear(), now.getMonth(), now.getDate()), n = Math.round((d - t) / 86400000);
  if (Number.isNaN(n)) return 'No date'; const full = d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); return n === 0 ? `Today, ${full}` : n === 1 ? `Tomorrow, ${full}` : n === -1 ? `Yesterday, ${full}` : full;
};
export const time12 = v => { const [h, m] = T(v).split(':').map(Number); return Number.isFinite(h) && Number.isFinite(m) ? `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}` : ''; };
const link = v => { try { return /^https?:$/.test(new URL(v).protocol); } catch { return false; } };
export function classErrors(v) {
  const e = {}; if (!v._id && !T(v.courseid)) e.courseid = 'Choose the course'; if (!T(v.classdate)) e.classdate = 'Choose the date'; if (!T(v.classtime)) e.classtime = 'Choose the start time';
  const n = Number(v.durationminutes); if (!Number.isInteger(n) || n < 10 || n > 480) e.durationminutes = 'Enter 10 to 480 minutes'; if (!T(v.topic)) e.topic = 'Enter the topic'; if (T(v.onlineclasslink) && !link(v.onlineclasslink)) e.onlineclasslink = 'Enter a full link that starts with https://'; return e;
}
export const AI_KINDS = {
  assignment: { label: 'Assignment', providers: ['Gemini', 'Ollama'] }, quiz: { label: 'Quiz', providers: ['Gemini', 'Claude', 'ChatGPT'] }, live: { label: 'Live quiz', providers: ['Gemini', 'Ollama'] }, material: { label: 'Course material', providers: ['Gemini', 'Ollama'] },
  ppt: { label: 'Presentation (PPT)', providers: ['Gemini', 'Ollama'] }, lesson: { label: 'Lesson plan', providers: ['Gemini', 'Ollama'] }, step: { label: 'Learning step', providers: ['Gemini', 'Ollama'] }
};
export function aiErrors(kind, v) {
  const e = {}, n = (f, min, max) => { const x = Number(v[f]); if (T(v[f]) === '' || !Number.isFinite(x) || x < min || x > max) e[f] = `Enter ${min} to ${max}`; };
  if (!T(v.courseid)) e.courseid = 'Choose the course'; if (!v.addto && !T(v.title)) e.title = 'Enter the title'; if (v.provider === 'Ollama' && !v.ollamaConfigId) e.ollamaConfigId = 'Choose the Ollama configuration';
  if (kind === 'assignment') { if (!v.duedate) e.duedate = 'Choose the due date'; n('fullmarks', 0.5, 1000); }
  if (['quiz', 'live'].includes(kind)) n('questioncount', 1, 50); if (['quiz', 'live'].includes(kind) && !v.addto) { if (!v.startdatetime) e.startdatetime = 'Choose the start'; if (!v.enddatetime) e.enddatetime = 'Choose the end'; else if (v.startdatetime && v.enddatetime <= v.startdatetime) e.enddatetime = 'The end must be after the start'; }
  if (kind === 'lesson') n('noofclasses', 1, 60); if (kind === 'step') { if (!v.lessonresourceid) e.lessonresourceid = 'Choose the lesson plan'; if (v.contenttype === 'Flash Card') n('flashcardcount', 1, 50); }
  return e;
}
