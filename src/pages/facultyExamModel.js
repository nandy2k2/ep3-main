// Checks and lists of the online examination and teaching tools screens of Faculty dashboard 3.
import { localInput } from './academicCoordinatorModel';
export const t = v => String(v ?? '').trim();
export const INDIGO = '#4f46e5', CYAN = '#0891b2', GREEN = '#059669', AMBER = '#d97706', RED = '#dc2626', PINK = '#db2777', VIOLET = '#7c3aed', MUTED = '#64748b';
export const BLOOM = ['Remember', 'Understand', 'Apply', 'Analyze', 'Evaluate', 'Create'], STATE = { Draft: MUTED, Scheduled: CYAN, Live: GREEN, Ended: INDIGO };
export const EXAM_AREAS = [['exams', 'My online examination', 'Create exams and questions', INDIGO], ['responses', 'My online exam responses', 'Read and mark answers', CYAN], ['report', 'My online exam report', 'Results and scores', GREEN], ['transfer', 'My online exam marks transfer', 'To the examination', AMBER], ['viva', 'My transfer marks 2', 'To viva marks', PINK]];
export const TOOL_AREAS = [['coding', 'AI coding platform', 'Check code with AI', INDIGO], ['mindmaps', 'Mind maps', 'Draw and publish', VIOLET], ['groups', 'Class groups', 'Divide your students', CYAN], ['grouptable', 'Class groupwise timetable', 'Week plan of groups', '#0d9488'], ['sectiontable', 'Sectionwise timetable', 'Week plan of sections', GREEN]];
const link = v => { try { return /^https?:$/.test(new URL(v).protocol); } catch { return false; } };
export const newQuestion = (type = 'MCQ', section = 'Section A') => ({ section, questiontype: type, questiontext: '', marks: type === 'MCQ' ? 1 : 5, cos: [], bloomlevels: [], imageurl: '', fileurl: '', linkurl: '', options: type === 'MCQ' ? [0, 1, 2, 3].map(i => ({ optiontext: '', iscorrect: i === 0 })) : [] });
export function questionErrors(q) {
  const e = {}, m = Number(q.marks); if (!t(q.questiontext) && !q.rich) e.questiontext = 'Enter the question'; if (!(m >= 0.25 && m <= 100)) e.marks = '0.25 to 100'; for (const f of ['imageurl', 'fileurl', 'linkurl']) if (t(q[f]) && !link(t(q[f]))) e[f] = 'Enter a full link that starts with https://';
  if (q.questiontype === 'MCQ') { const o = (q.options || []).filter(x => t(x.optiontext)), n = o.filter(x => x.iscorrect).length; if (o.length < 2) e.options = 'Enter at least two options'; else if (new Set(o.map(x => t(x.optiontext).toLowerCase())).size < o.length) e.options = 'Two options are the same'; else if (n !== 1) e.options = 'Mark the correct option'; } return e;
}
export function examErrors(v, { editing, locked, count }) {
  const e = {}, n = Number(v.durationminutes); if (!editing && !v.courseid) e.courseid = 'Choose the course'; if (!t(v.examname)) e.examname = 'Enter the exam name'; if (t(v.examcode) && !/^[\w./-]{2,40}$/.test(t(v.examcode))) e.examcode = 'Use 2 to 40 letters, numbers, - or /'; if (!v.starttime) e.starttime = 'Choose the start'; if (!v.endtime) e.endtime = 'Choose the end'; else if (v.starttime && v.endtime <= v.starttime) e.endtime = 'The end must be after the start';
  if (!Number.isInteger(n) || n < 1 || n > 600) e.durationminutes = 'Enter 1 to 600 minutes'; else if (!e.starttime && !e.endtime && n * 60000 > new Date(v.endtime) - new Date(v.starttime)) e.durationminutes = 'Longer than the time the exam is open'; if (!locked && v.status === 'Published' && !count) e.questions = 'Add at least one question before you publish'; return e;
}
export const startExam = x => ({ courseid: '', examname: '', examcode: '', durationminutes: 60, instructions: '', status: 'Draft', ...x, starttime: localInput(x?.starttime), endtime: localInput(x?.endtime) });
export const markError = (v, max) => { const n = Number(v); return t(v) === '' || !Number.isFinite(n) || n < 0 ? 'Enter the marks' : n > Number(max || 0) ? `At most ${max}` : ''; };

/* ---------- mind maps ---------- */
export const KIND = { Concept: ['#0f766e', '#ffffff'], Topic: ['#2563eb', '#ffffff'], Example: ['#f59e0b', '#111827'], Note: ['#f8fafc', '#111827'] };
export const nodeStyle = k => { const [background, color] = KIND[k] || KIND.Topic; return { background, color, borderRadius: 8, border: '1px solid #cbd5e1', padding: 10, fontWeight: 800, minWidth: 130 }; };
export const newNode = (label, kind, position, id = `node-${Date.now()}-${Math.round(Math.random() * 1e6)}`) => ({ id, type: 'default', position, data: { label, kind }, style: nodeStyle(kind) });
export const newEdge = (source, target) => ({ id: `e-${source}-${target}`, source, target, animated: true, style: { stroke: '#2563eb', strokeWidth: 2 } });
// A tidy tree from top to bottom; loose ideas go beside it.
export function arrange(nodes, edges) {
  const kids = new Map(), has = new Set(); edges.forEach(e => { if (e.source !== e.target && !has.has(e.target)) { has.add(e.target); kids.set(e.source, [...(kids.get(e.source) || []), e.target]); } }); const at = {}; let line = 0;
  const place = (id, depth) => { if (at[id]) return at[id].x; at[id] = { x: 0, y: depth * 130 }; const xs = (kids.get(id) || []).filter(k => !at[k]).map(k => place(k, depth + 1)); at[id].x = xs.length ? (xs[0] + xs[xs.length - 1]) / 2 : line++ * 185; return at[id].x; };
  nodes.filter(n => !has.has(n.id)).forEach(n => place(n.id, 0)); nodes.forEach(n => place(n.id, 0)); return nodes.map(n => ({ ...n, position: at[n.id] }));
}

/* ---------- week timetable ---------- */
const pad = n => String(n).padStart(2, '0'), keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const weekOf = (date, move = 0) => { const d = new Date(`${date}T00:00:00`); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + move * 7); return Array.from({ length: 7 }, (_, i) => keyOf(new Date(d.getFullYear(), d.getMonth(), d.getDate() + i))); };
export const minutesOf = v => { const [h, m] = t(v).split(':').map(Number); return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : null; };
// Classes at the same time stand side by side.
export function lanes(list) {
  const out = [], sorted = [...list].map(c => { const from = minutesOf(c.start) ?? 0; return { c, from, to: Math.max(from + 25, minutesOf(c.end) ?? from + 60) }; }).sort((a, b) => a.from - b.from || a.to - b.to); let group = [], end = -1;
  const flush = () => { const ends = []; group.forEach(x => { let i = ends.findIndex(e => e <= x.from); if (i < 0) i = ends.length; ends[i] = x.to; x.lane = i; }); group.forEach(x => out.push({ ...x, of: ends.length })); group = []; };
  sorted.forEach(x => { if (x.from >= end) { flush(); end = x.to; } else end = Math.max(end, x.to); group.push(x); }); flush(); return out;
}
