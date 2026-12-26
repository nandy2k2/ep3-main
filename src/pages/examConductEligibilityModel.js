// Attendance and admit card popup of the Exam conduct dashboard: the rule, the Excel sheet and what is sent. The server checks everything again.
const T = v => String(v ?? '').trim(), k = v => T(v).toLowerCase(), round = n => Math.round(n * 10) / 10;
export const SHEET = { examcode: 'Exam Code', programcode: 'Program Code', semester: 'Semester', coursecode: 'Course Code', regno: 'Reg No', student: 'Student', percent: 'Attendance %', eligible: 'Admit Card Eligible', reason: 'Reason' };
export const minimumError = v => { const n = Number(T(v)); return T(v) && Number.isFinite(n) && n >= 1 && n <= 100 ? '' : 'Enter 1 to 100'; };
export const percentError = v => { const t = T(v), n = Number(t); return !t || (Number.isFinite(n) && n >= 0 && n <= 100) ? '' : 'Enter 0 to 100'; };
// One entry with what the user changed but did not save yet.
export function merged(r, e) { if (!e) return r; const typed = e.percent === undefined ? r.typed : e.percent === '' ? null : round(Number(e.percent)); return { ...r, typed, percent: typed ?? r.computed, eligible: e.eligible ?? r.eligible, reason: e.eligible === undefined ? r.reason : e.reason || '', changed: !!change(r, e) }; }
// Deciding counts as a change the first time, so an entry that stays eligible is marked as checked.
function change(r, e) { const o = {}; if (e.percent !== undefined && (e.percent === '' ? null : round(Number(e.percent))) !== r.typed) o.percent = e.percent; if (e.eligible !== undefined && (e.eligible !== r.eligible || (e.reason || '') !== r.reason || !r.checked)) Object.assign(o, { eligible: e.eligible, reason: e.reason || '' }); return Object.keys(o).length ? { id: r.id, ...o } : null; }
export const payload = (rows, edit) => rows.map(r => edit[r.id] && change(r, edit[r.id])).filter(Boolean);
export function decide(r, { minimum, fee, none }) {
  const why = []; if (r.percent !== null && r.percent < minimum) why.push(`Attendance ${r.percent}% is below ${minimum}%`); if (r.percent === null && none === 'No') why.push('No attendance record'); if (fee && !['paid', 'nofee'].includes(r.fee)) why.push('Exam fee not paid');
  if (why.length) return { eligible: 'No', reason: why.join(', ') }; return r.percent === null && none === 'keep' ? null : { eligible: 'Yes', reason: '' };
}
export function fromSheet(list, rows) {
  const by = new Map(), set = {}, left = []; for (const r of rows) { const key = `${k(r.regno)}|${k(r.coursecode)}`; by.set(key, [...(by.get(key) || []), r]); }
  for (const x of list) {
    const hit = (by.get(`${k(x.regno)}|${k(x.coursecode)}`) || []).filter(r => (!x.examcode || k(r.examcode) === k(x.examcode)) && (!x.programcode || k(r.programcode) === k(x.programcode))), r = hit[0], t = T(x.percent).replace(/\s*%$/, ''), n = Number(t), e = k(x.eligible), yes = { yes: 'Yes', y: 'Yes', eligible: 'Yes', no: 'No', n: 'No', 'not eligible': 'No' }[e];
    const why = !r ? `${T(x.regno) || 'the student'} in ${T(x.coursecode) || 'the course'} is not in the list` : hit.length > 1 ? `${x.regno} is there more than once. Enter the exam code` : set[r.id] ? `${x.regno} in ${x.coursecode} is repeated` : percentError(t) ? 'attendance must be 0 to 100' : n > 0 && n < 1 ? 'write attendance as 75, not as 0.75' : e && !yes ? 'eligible must be Yes or No' : T(x.reason).length > 200 ? 'the reason is longer than 200 characters' : yes && yes !== r.eligible && r.locked ? `${x.regno} already sat the exam` : '';
    if (why) { left.push(`Row ${x.rowNumber}: ${why}`); continue; } const o = {}; if (t && round(n) !== r.percent) o.percent = t; if (yes && !r.locked) Object.assign(o, { eligible: yes, reason: yes === 'No' ? T(x.reason) : '' }); if (Object.keys(o).length) set[r.id] = o;
  } return { set, left };
}
