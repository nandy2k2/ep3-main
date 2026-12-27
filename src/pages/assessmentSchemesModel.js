// Assessment schemes of courses: a scheme is a general or pharmacy marks structure given to a course.
import { coursesOf, semestersOf } from './academicCoordinatorModel';

export const isPractical = c => /practical|\blab|viva/i.test(c?.coursetype || '');
// done: a scheme whose marks add up. issue: a scheme whose marks do not add up yet. none: no scheme.
export const stateOf = c => (!c.structure ? 'none' : c.structure.ready === false ? 'issue' : 'done');
export const courseShare = c => ({ done: 100, issue: 50, none: 0 })[stateOf(c)];
export function progressOf(courses) {
  const by = s => courses.filter(c => stateOf(c) === s).length, part = list => ({ n: list.length, done: list.filter(c => stateOf(c) === 'done').length }), n = courses.length;
  return { n, done: by('done'), issue: by('issue'), none: by('none'), percent: n ? Math.floor(courses.reduce((x, c) => x + courseShare(c), 0) / n) : 0, theory: part(courses.filter(c => !isPractical(c))), practical: part(courses.filter(isPractical)) };
}
// Programs with their semesters, each with its own share.
export const treeOf = (programs, courses) => programs.map(p => { const list = coursesOf(courses, p); return { key: p.key, program: p.program, programcode: p.programcode, regulation: p.regulation, department: p.department, courses: list, ...progressOf(list), semesters: semestersOf(list).map(s => ({ semester: s.semester, courses: s.courses, ...progressOf(s.courses) })) }; });
// Theory opens first; a semester with only practical courses opens on Practical.
export const firstTab = courses => (courses.length && courses.every(isPractical) ? 'practical' : 'theory');
export const inTab = (courses, tab) => courses.filter(c => isPractical(c) === (tab === 'practical'));
