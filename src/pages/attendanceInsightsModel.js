// Lists and texts of the attendance cards (Faculty dashboard 3 and Academic coordinator dashboard 2).
export const INDIGO = '#4f46e5', GREEN = '#059669', AMBER = '#d97706', RED = '#dc2626', PINK = '#db2777', MUTED = '#64748b';
export const VIEWS = { overall: 'Overall attendance', short: 'Shortage of attendance', absent: 'Absent in a row', risk: 'Students at risk' };
export const t = v => String(v ?? '').trim();
export const tone = (p, minimum) => (p >= minimum ? GREEN : p >= minimum - 10 ? AMBER : RED);
export const inView = (r, view) => (view === 'risk' ? r.reasons.length > 0 : view === 'short' || view === 'absent' ? r.reasons.includes(view) : true);
export const lowOf = r => r.courses.filter(c => r.short.includes(c.key));
const RULES = 'attendanceRules';
export const readRules = () => { try { const v = JSON.parse(localStorage.getItem(RULES)) || {}; return { minimum: v.minimum >= 1 && v.minimum <= 100 ? v.minimum : 75, streak: Number.isInteger(v.streak) && v.streak >= 1 && v.streak <= 30 ? v.streak : 3, from: '', to: '' }; } catch { return { minimum: 75, streak: 3, from: '', to: '' }; } };
export const keepRules = ({ minimum, streak }) => { try { localStorage.setItem(RULES, JSON.stringify({ minimum, streak })); } catch { /* the browser keeps nothing: the rules last until the page closes */ } };
export function ruleErrors(v) {
  const e = {}, m = Number(v.minimum), s = Number(v.streak); if (!t(v.minimum) || !(m >= 1 && m <= 100)) e.minimum = 'Enter 1 to 100'; if (!Number.isInteger(s) || s < 1 || s > 30) e.streak = 'Enter 1 to 30';
  if (v.from && v.to && v.to < v.from) e.to = 'Must be on or after the start date'; return e;
}
export const DETAILS = { name: 'Student name', regno: 'Registration number', program: 'Program', courses: 'Courses below the minimum', percentage: 'Attendance percentage', present: 'Classes attended', held: 'Classes held', absent: 'Classes missed in a row', minimum: 'Minimum percentage', institution: 'Institution name', sender: 'Your name' };
const TOKEN = /\{\{\s*([^{}]*?)\s*\}\}/g;
export const badDetail = s => [...t(s).matchAll(TOKEN)].map(m => m[1]).find(x => !(x.toLowerCase() in DETAILS));
export const fill = (s, v) => String(s || '').replace(TOKEN, (_, x) => v[x.toLowerCase()] ?? '');
export const detailsOf = (r, { minimum, institution, sender }) => { const low = lowOf(r).map(c => `${c.course} (${c.percentage}%)`); return { name: r.name, regno: r.regno, program: r.program || r.programcode, courses: (low.length ? low : r.courses.map(c => c.course)).join(', '), percentage: `${r.percentage}%`, present: String(r.present), held: String(r.held), absent: String(r.streak), minimum: `${minimum}%`, institution, sender }; };
export const TEXTS = [
  { key: 'short', label: 'Low attendance', subject: 'Low attendance: {{name}}', body: 'Dear {{name}},\n\nYour attendance is {{percentage}} ({{present}} of {{held}} classes). At least {{minimum}} is required.\n\nCourses to improve: {{courses}}\n\nPlease attend your classes regularly, and meet me if you need any help.\n\nRegards,\n{{sender}}\n{{institution}}' },
  { key: 'absent', label: 'Absent from classes', subject: 'Absent from classes: {{name}}', body: 'Dear {{name}},\n\nYou have missed the last {{absent}} classes in a row. Your attendance is now {{percentage}}.\n\nPlease let me know if something is wrong, and join the next class.\n\nRegards,\n{{sender}}\n{{institution}}' },
  { key: 'parent', label: 'For parents', subject: 'Attendance of {{name}} ({{regno}})', body: 'Dear Parent,\n\nThe attendance of {{name}} ({{regno}}) is {{percentage}}: {{present}} of {{held}} classes. At least {{minimum}} is required. Classes missed in a row: {{absent}}.\n\nCourses: {{courses}}\n\nPlease speak with your ward and contact us if you need any help.\n\nRegards,\n{{sender}}\n{{institution}}' }
];
// A template variable such as student_name is filled with the matching detail.
export const guess = label => { const l = t(label).toLowerCase(), hit = [['regno', /reg|roll/], ['courses', /course|subject/], ['percentage', /percent|attendance|%/], ['absent', /absent|missed|days/], ['minimum', /minimum|required/], ['institution', /college|instit|universit|school/], ['sender', /teacher|faculty|sender|from/], ['program', /program|class|branch/], ['held', /held|total/], ['name', /name|student/]].find(([, re]) => re.test(l)); return hit ? `{{${hit[0]}}}` : ''; };
export const labelsOf = x => Array.from({ length: Number(x?.noofvariables || 0) }, (_, i) => t(String(x.variablenames || '').split(',')[i]) || `Value ${i + 1}`);
export function messageErrors(channel, v) {
  const e = {}, detail = s => badDetail(s) && `{{${badDetail(s)}}} is not a valid detail`;
  if (channel === 'email') { const s = t(v.subject), b = t(v.body); if (!s) e.subject = 'Enter the subject'; else if (detail(s)) e.subject = detail(s); if (b.length < 10) e.body = 'Enter the message'; else if (detail(b)) e.body = detail(b); }
  else { if (!v.configid) e.configid = 'Choose the Ping configuration'; if (!v.templateid) e.templateid = 'Choose the template'; if (!/^[a-z]{2,3}(_[A-Za-z]{2,4})?$/.test(t(v.language))) e.language = 'Use a code such as en or en_US'; v.values.forEach((x, i) => { if (!t(x)) e[`value${i}`] = 'Fill this value'; else if (detail(x)) e[`value${i}`] = detail(x); }); }
  return e;
}
