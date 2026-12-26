// Invigilator dashboard new, My invigilation and UFM approvals: figures and checks shared by the screens. The server checks everything again.
import { send as api } from './invigilatorApi';
import { overlaps } from './examConductRoomsModel';
export const ROOT = '/api/v2/invigilator-dashboard-new', PURPLE = '#7c3aed';
export { api };
const k = v => String(v ?? '').trim().toLowerCase();
export const initials = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
export const share = (a, b) => (b ? (a >= b ? 100 : Math.floor((a / b) * 100)) : 0);

/* ---------- duties ---------- */
export const teamOf = (draft, place) => draft[place.id] || place.people.map(p => p.email);
export const sameTeam = (a, b) => a.length === b.length && a.every(x => b.includes(x));
// Every duty of each person as the screen shows it now: saved ones elsewhere and the rooms on the board with their unsaved changes.
export function dutyMap(board, draft) {
  const m = new Map(), put = (email, sitting, room) => { if (!m.has(email)) m.set(email, []); m.get(email).push({ sitting, room }); }, at = new Map(board.sittings.map(s => [s.key, s]));
  for (const b of board.busy) put(b.email, b.sitting, b.room); for (const p of board.places) for (const e of teamOf(draft, p)) put(e, at.get(p.sitting), p.room); return m;
}
// Why a person cannot take this room, or an empty text.
export function reason(person, place, sitting, duties) {
  const l = duties.get(person.email) || []; if (person.active === 'No') return 'Not available'; if (l.some(d => d.room === place.room && d.sitting.key === sitting.key)) return 'Already in this room'; if (person.off.includes(sitting.date)) return 'Not available on this day';
  if (l.some(d => d.room !== place.room && overlaps(d.sitting, sitting))) return 'Has another room at this time'; if (person.maxduties && l.length >= person.maxduties) return `Has the most duties (${person.maxduties})`; return '';
}
export function filterPlaces(board, { programs, semesters, courses, query }) {
  const P = new Set(programs.map(p => k(p.programcode))), M = new Set(semesters.map(s => s.key)), C = new Set(courses.map(c => k(c.coursecode))), room = new Map(board.rooms.map(r => [r.id, r])), fits = board.courses.map(c => (!P.size || P.has(k(c.programcode))) && (!M.size || M.has(c.semkey)) && (!C.size || C.has(k(c.coursecode)))), q = k(query);
  return board.places.filter(p => p.seats.some(([, c]) => fits[c]) && (!q || (r => [r.room, r.building, r.floor, r.campus].some(x => k(x).includes(q)))(room.get(p.room)) || p.people.some(x => k(x.name).includes(q))));
}

/* ---------- attendance ---------- */
export const tallyMarks = (students, draft) => { const t = { Present: 0, Absent: 0, none: 0 }; for (const s of students) t[(draft[s.id] ?? s.mark) || 'none']++; return t; };
export const changedMarks = (students, draft) => students.filter(s => draft[s.id] !== undefined && draft[s.id] !== s.mark).map(s => ({ id: s.id, mark: draft[s.id] }));
export const cannotLeave = s => (s.locked ? 'This student has an answer book, so they stay present' : s.ufm ? 'This student has a UFM case, so they stay present' : '');
// Rows of an Excel file matched to the students of the room.
export function readMarks(rows, students) {
  const by = new Map(students.filter(s => s.mine).map(s => [k(s.regno), s])), seen = new Set(), WORD = { p: 'Present', present: 'Present', yes: 'Present', a: 'Absent', absent: 'Absent', no: 'Absent' };
  return rows.map(r => { const s = by.get(k(r.regno)), mark = WORD[k(r.attendance)] || ''; let error = ''; if (!k(r.regno)) error = 'Enter the reg no'; else if (!s) error = 'This student is not in this room'; else if (seen.has(s.id)) error = 'This student is in the file twice'; else if (!mark) error = 'Enter Present or Absent'; else if (mark === 'Absent') error = cannotLeave(s); if (s) seen.add(s.id); return { rowNumber: r.rowNumber, id: s?.id || '', regno: r.regno, student: s?.student || '', attendance: mark || r.attendance, mark, error }; });
}
export const caseErrors = v => { const e = {}, d = String(v.details || '').trim(); if (!v.incidenttype) e.incidenttype = 'Choose what happened'; if (d.length < 10) e.details = 'Describe what happened in at least 10 characters'; else if (d.length > 2000) e.details = 'Use at most 2,000 characters'; return e; };

/* ---------- UFM ---------- */
export const CASE = { Pending: ['Waiting for approval', '#b45309'], Returned: ['Sent back', '#0369a1'], Approved: ['Approved', '#dc2626'], Rejected: ['Not proved', '#059669'], Withdrawn: ['Withdrawn', '#64748b'], '': ['Approval not started', '#64748b'] };
export const decideErrors = v => { const e = {}, r = String(v.remarks || '').trim(); if (v.decision === 'Approve' && !v.action) e.action = 'Choose the action'; if ((v.decision !== 'Approve' || v.action === 'Other') && r.length < 3) e.remarks = v.decision === 'Approve' ? 'Describe the action' : 'Enter the reason'; return e; };
export const waitsFor = c => (c.approval !== 'Pending' ? '' : !c.steps.length ? 'No approver is set' : `Level ${c.steps[c.step].level}: ${c.steps[c.step].approvers.map(a => a.name || a.email).join(' or ')}`);
