// Online examination section of Academic coordinator dashboard 2: its cards, filters and small rules.
import { AMBER, CYAN, GREEN, INDIGO, MUTED, PINK, RED, VIOLET } from './facultyExamModel';
export { AMBER, CYAN, GREEN, INDIGO, MUTED, PINK, RED, VIOLET };
// key, title, what it is for, colour, which upload it has
export const GROUPS = [
  { title: 'Exams', note: 'Create the exams and choose who takes them', color: INDIGO, items: [['exams', 'Online examination', 'Create, edit, publish and copy exams of any teacher', INDIGO, 'exams'], ['groups', 'Course group exam', 'Give an exam to chosen class groups only', CYAN, 'groups']] },
  { title: 'Answers and results', note: 'Mark the answers and see how students did', color: GREEN, items: [['responses', 'Online exam responses', 'Read and mark answers, yourself or with AI', AMBER, 'marks'], ['report', 'Online exam report', 'Scores, averages and how each question went', GREEN, 'marks'], ['activity', 'Online examination report', 'Exams, attendance and marking by program, course or teacher', VIOLET, 'marks'], ['details', 'Online examination details', 'Every exam with its students and their answers', INDIGO, 'marks']] },
  { title: 'Course outcomes and Bloom levels', note: 'What the students have achieved', color: PINK, items: [['cobloom', 'Online details CO Bloom', 'Each answer with its CO and Bloom level', CYAN, 'mapping'], ['summary', 'Bloom CO summary', 'Bloom levels against course outcomes', VIOLET, 'mapping'], ['co', 'CO attainment', 'How many students reached each outcome', GREEN, 'mapping'], ['bloom', 'Bloom attainment', 'How many students reached each Bloom level', PINK, 'mapping']] },
  { title: 'Release and transfer', note: 'Send the marks to students and to the examination', color: AMBER, items: [['release', 'Exam publish admin', 'Choose when students can see their marks', GREEN, 'release'], ['transfer', 'Transfer marks 2', 'Send marks to theory, practical or viva marks', PINK, 'transfer']] }
];
export const SCREENS = GROUPS.flatMap(g => g.items), screenOf = key => SCREENS.find(s => s[0] === key);
const k = v => String(v ?? '').trim().toLowerCase();
export const matches = (r, f) => ['programcode', 'semester', 'coursecode'].every(x => !f[x] || k(r[x]) === k(f[x])) && (!f.owner || k(r.owneremail) === k(f.owner));
const uniq = (list, key) => [...new Map(list.map(x => [k(x[key]), x])).values()].filter(x => k(x[key]));
// Choices of the filters: each one follows the choices before it.
export function choices(courses, exams, f) {
  const all = [...courses, ...exams], inProgram = all.filter(x => !f.programcode || k(x.programcode) === k(f.programcode)), inSemester = inProgram.filter(x => !f.semester || k(x.semester) === k(f.semester)), by = (a, b) => String(a).localeCompare(String(b), undefined, { numeric: true });
  return { programs: uniq(all, 'programcode').map(x => ({ id: x.programcode, name: x.program || x.programcode, note: x.programcode })).sort((a, b) => by(a.name, b.name)), semesters: uniq(inProgram, 'semester').map(x => ({ id: String(x.semester), name: `Semester ${x.semester}`, note: '' })).sort((a, b) => by(a.id, b.id)), courses: uniq(inSemester, 'coursecode').map(x => ({ id: x.coursecode, name: x.course, note: x.coursecode })).sort((a, b) => by(a.name, b.name)), owners: uniq(exams, 'owneremail').map(x => ({ id: x.owneremail, name: x.owner, note: x.owneremail })).sort((a, b) => by(a.name, b.name)) };
}
export const VIEWS = [['exam', 'Exam'], ['program', 'Program'], ['semester', 'Semester'], ['course', 'Course'], ['owner', 'Teacher']];
// Online examination report: the same figures added up by program, semester, course or teacher.
export function addUp(rows, view) {
  const id = { exam: r => r._id, program: r => r.programcode, semester: r => `${r.programcode}|${r.semester}`, course: r => `${r.programcode}|${r.coursecode}`, owner: r => r.owneremail }[view], label = { exam: r => [r.examname, `${r.course} (${r.coursecode})`], program: r => [r.program || r.programcode, r.programcode], semester: r => [`Semester ${r.semester}`, r.program || r.programcode], course: r => [r.course, r.coursecode], owner: r => [r.owner, r.owneremail] }[view], m = new Map();
  for (const r of rows) { const x = k(id(r)), o = m.get(x) || { key: x, title: label(r)[0], note: label(r)[1], exams: 0, attended: 0, submitted: 0, marked: 0, tomark: 0, score: 0 }; o.exams++; for (const f of ['attended', 'submitted', 'marked', 'tomark']) o[f] += r[f]; o.score += (r.average || 0) * r.marked; m.set(x, o); }
  return [...m.values()].map(({ score, ...o }) => ({ ...o, average: o.marked ? Math.round((score / o.marked) * 100) / 100 : null }));
}
export const LEVELS = [{ name: 'Level 1', min: 0, max: 39.99 }, { name: 'Level 2', min: 40, max: 69.99 }, { name: 'Level 3', min: 70, max: 100 }];
export function levelError(threshold, levels) {
  const num = v => (String(v).trim() === '' ? NaN : Number(v)); if (!(num(threshold) >= 0 && num(threshold) <= 100)) return 'The pass mark must be 0 to 100';
  if (!levels.length) return 'Add at least one level'; if (levels.some(l => !String(l.name).trim())) return 'Every level needs a name'; if (levels.some(l => !(num(l.min) >= 0 && num(l.max) <= 100 && num(l.min) <= num(l.max)))) return 'From and to must be 0 to 100, and from cannot be above to';
  if (new Set(levels.map(l => k(l.name))).size < levels.length) return 'Two levels have the same name'; const s = [...levels].sort((a, b) => a.min - b.min), i = s.findIndex((l, x) => x && num(l.min) <= num(s[x - 1].max)); return i > 0 ? `${s[i - 1].name} and ${s[i].name} overlap` : '';
}
export const releaseError = v => (v.startdate && v.enddate && new Date(v.enddate) <= new Date(v.startdate) ? 'The end must be after the start' : '');
export const RELEASE = { Visible: GREEN, Scheduled: CYAN, Closed: MUTED, Hidden: AMBER, 'Not released': RED };
export const tone = p => (p >= 70 ? GREEN : p >= 40 ? AMBER : RED);
