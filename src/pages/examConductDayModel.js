// Exam conduct dashboard > Exam attendance and UFM: figures, Excel sheets and what is sent. The server checks everything again.
const T = v => String(v ?? '').trim(), k = v => T(v).toLowerCase(), plain = v => k(v).replace(/[^a-z0-9]/g, '');
const WHO = { examcode: 'Exam Code', programcode: 'Program Code', semester: 'Semester', coursecode: 'Course Code', regno: 'Reg No', student: 'Student' };
export const SHEET = { ...WHO, mark: 'Attendance' }, UFMSHEET = { ...WHO, incidenttype: 'Reason', details: 'Details' };
export const dayOf = rows => { const made = rows.filter(r => r.exam.state === 'done'), use = made.filter(r => r.roll.count > 0); return { state: !made.length ? 'exam' : !use.length ? 'roll' : 'ok', ...use.reduce((o, r) => { const d = r.day || {}; return { n: o.n + r.roll.count, present: o.present + (d.present || 0), absent: o.absent + (d.absent || 0), left: o.left + (d.left || 0), ufm: o.ufm + (d.ufm || 0) }; }, { n: 0, present: 0, absent: 0, left: 0, ufm: 0 }) }; };
// Why this mark cannot be given, in the words of the server.
export function refusal(r, mark, today, show) { if (mark && r.date > today) return `The exam is on ${show(r.date)}`; if (mark === 'Yes' && !r.eligible) return 'Not eligible for this course'; return mark !== 'Yes' && r.hold ? `${r.hold}, so attendance stays Yes` : ''; }
export const changesOf = (rows, edit) => rows.filter(r => edit[r.id] !== undefined && edit[r.id] !== r.mark).map(r => ({ id: r.id, mark: edit[r.id] }));
export const reasonErrors = v => { const e = {}, n = T(v.details).length; if (!v.incidenttype) e.incidenttype = 'Choose the reason'; if (n < 10) e.details = 'Describe what happened in at least 10 characters'; else if (n > 2000) e.details = 'Use at most 2,000 characters'; return e; };
function find(list, rows, take) {
  const by = new Map(), left = [], seen = new Set(); for (const r of rows) { const key = `${k(r.regno)}|${k(r.coursecode)}`; by.set(key, [...(by.get(key) || []), r]); }
  for (const x of list) { const hit = (by.get(`${k(x.regno)}|${k(x.coursecode)}`) || []).filter(r => (!x.examcode || k(r.examcode) === k(x.examcode)) && (!x.programcode || k(r.programcode) === k(x.programcode))), r = hit[0], why = !r ? `${T(x.regno) || 'the student'} in ${T(x.coursecode) || 'the course'} is not in the list` : hit.length > 1 ? `${x.regno} is there more than once. Enter the exam code` : seen.has(r.id) ? `${x.regno} in ${x.coursecode} is repeated` : take(r, x); if (r) seen.add(r.id); if (why) left.push(`Row ${x.rowNumber}: ${why}`); } return left;
}
const WORDS = { yes: 'Yes', y: 'Yes', present: 'Yes', p: 'Yes', no: 'No', n: 'No', absent: 'No', a: 'No', ab: 'No' };
// Rows with an empty Attendance are left as they are.
export function marksFrom(list, rows, today, show) { const set = {}, left = find(list, rows, (r, x) => { if (!T(x.mark)) return ''; const m = WORDS[k(x.mark)]; if (!m) return 'write Yes or No in Attendance'; if (m === r.mark) return ''; const no = refusal(r, m, today, show); if (no) return `${x.regno}: ${no}`; set[r.id] = m; return ''; }); return { set, left }; }
export const canFlag = (r, today) => !r.ufm && r.mark !== 'No' && r.eligible && !(r.date > today);
export function flagsFrom(list, rows, incidents, today) {
  const out = [], left = find(list, rows, (r, x) => { if (!T(x.incidenttype) && !T(x.details)) return ''; if (r.ufm) return `${x.regno} is already flagged`; if (!canFlag(r, today)) return `${x.regno} cannot be flagged: ${r.mark === 'No' ? 'attendance is No' : !r.eligible ? 'not eligible' : 'the exam day is not here yet'}`; const v = { incidenttype: incidents.find(i => plain(i) === plain(x.incidenttype)) || '', details: T(x.details) }, e = reasonErrors(v); if (e.incidenttype) return `choose the reason from the list: ${incidents.join('; ')}`; if (e.details) return e.details.toLowerCase(); out.push({ id: r.id, r, ...v }); return ''; }); return { list: out, left };
}
