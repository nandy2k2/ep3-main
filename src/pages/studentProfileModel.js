// Figures, Excel sheets and the printed profile of the student search on Academic coordinator dashboard 2.
import { showDate } from './academicCoordinatorModel';
import { esc, htmlTable, printPage } from './payrollKit';

export const SETS = [['exam', 'Exam marks entry 2'], ['viva', 'Exam marks entry viva'], ['pharmacy', 'Pharmacy marks']];
export const PARTS = [['overview', 'Overview'], ['details', 'Personal details'], ['leads', 'Leads'], ['applications', 'Applications'], ['documents', 'Documents'], ['marks', 'Marks'], ['publications', 'Publications'], ['activities', 'Activities'], ['mentoring', 'Mentoring'], ['records', 'Student records']];
const k = v => String(v ?? '').trim().toLowerCase(), round = n => Math.round(n * 100) / 100, natural = (a, b) => String(a).localeCompare(String(b), undefined, { numeric: true });
export const show = v => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}(T[\d:.]+Z?)?$/.test(v) ? showDate(v) || v : String(v ?? ''));
export const pct = v => (v === null || v === undefined ? '–' : `${v}%`);
export const outOf = r => (r.obtained === null || r.obtained === undefined ? '–' : `${r.obtained}${r.total ? ` / ${r.total}` : ''}`);
export const outcome = r => (/fail|remedial|absent|backlog|atkt/i.test(r.status) || (r.remedial && !/pass|complete/i.test(r.status)) ? 'clear' : /^(pass|passed|promoted|cleared)\b/i.test(r.status) ? 'pass' : 'other');

// A course can have several exams or attempts. The rows come oldest first, so the last one of each course counts.
export function latest(rows) { const m = new Map(); for (const r of rows) { const id = k(r.coursecode) || k(r.course), old = m.get(id); if (!old || (r.attempt || 0) >= (old.attempt || 0) || natural(r.academicyear, old.academicyear) > 0) m.set(id, r); } return [...m.values()]; }
const mean = list => (list.length ? round(list.reduce((n, r) => n + r.percent, 0) / list.length) : null);
export function figures(rows) {
  const list = latest(rows), marked = list.filter(r => r.percent !== null), sem = new Map(); for (const r of marked) sem.set(r.semester, [...(sem.get(r.semester) || []), r]);
  const n = o => list.filter(r => outcome(r) === o).length;
  return { list, courses: list.length, average: mean(marked), passed: n('pass'), clear: n('clear'), other: n('other'), semesters: [...sem].map(([semester, l]) => ({ semester, percent: mean(l), courses: l.length })).sort((a, b) => natural(a.semester, b.semester)), ranked: [...marked].sort((a, b) => b.percent - a.percent) };
}
export const firstSet = marks => SETS.map(([s]) => s).find(s => marks[s].length) || 'exam';
export const marksCount = m => new Set(SETS.flatMap(([s]) => m[s].map(r => k(r.coursecode) || k(r.course)))).size;
export const counts = d => ({ leads: d.leads.length, applications: d.applications.length, documents: d.documents.length + (d.files || []).length, marks: marksCount(d.marks), publications: d.publications.length, activities: d.activities.length, mentoring: d.mentoring.mentors.length + d.mentoring.timeline.length });
// Everything with a date, newest first.
export function journey(d) {
  return [
    ...d.leads.filter(l => !l.other).map(l => ({ part: 'leads', title: `Lead added in ${l.kind}`, text: [l.source, l.stage].filter(Boolean).join(' · '), at: l.at })), ...d.applications.filter(a => !a.other).map(a => ({ part: 'applications', title: `Application ${a.number}`.trim(), text: [a.program, a.status].filter(Boolean).join(' · '), at: a.at })),
    ...d.publications.map(p => ({ part: 'publications', title: p.title || p.kind, text: p.kind, at: p.at })), ...d.activities.map(a => ({ part: 'activities', title: a.title || a.kind, text: [a.kind, a.result].filter(Boolean).join(' · '), at: a.at })), ...d.mentoring.timeline.map(m => ({ part: 'mentoring', title: m.title, text: [m.type, m.by].filter(Boolean).join(' · '), at: m.at }))
  ].filter(x => x.at).sort((a, b) => (a.at < b.at ? 1 : -1));
}
export const tally = (rows, f) => [...rows.reduce((m, r) => m.set(r[f] || 'Other', (m.get(r[f] || 'Other') || 0) + 1), new Map())].map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n);

/* ---------- export: the same tables for Excel and print ---------- */
const table = (title, list, columns) => ({ title, columns: columns.map(c => c[0]), rows: list.map(r => columns.map(([, f]) => show(typeof f === 'function' ? f(r) : r[f]))) });
const fromFacts = (title, groups) => ({ title, columns: ['Section', 'Detail', 'Value'], rows: groups.flatMap(g => g.facts.map(([l, v]) => [g.title, l, show(v)])) });
const parts = r => r.parts.map(p => `${p.name}: ${outOf(p)}${p.grade ? ` (${p.grade})` : ''}${p.status ? `, ${p.status}` : ''}`).join('; ');
const MARKS = [['Academic year', 'academicyear'], ['Semester', 'semester'], ['Exam', r => [r.exam, r.examcode && r.examcode !== r.exam && `(${r.examcode})`].filter(Boolean).join(' ')], ['Course', 'course'], ['Course code', 'coursecode'], ['Parts', parts], ['Marks', outOf], ['Percent', r => pct(r.percent)], ['Grade', 'grade'], ['Status', r => [r.status, r.remedial && 'Remedial'].filter(Boolean).join(', ')]];
const sub = (rows, of) => rows.flatMap(l => of(l).map(x => ({ ...x, owner: l })));
export function tables(d, wanted) {
  const all = {
    details: () => [fromFacts('Personal details', d.profile)],
    leads: () => [table('Leads', d.leads, [['From', 'kind'], ['Matched by', l => `${l.matched.join(' and ')}${l.other ? ' (another name)' : ''}`], ['Name', 'name'], ['Email', 'email'], ['Phone', 'phone'], ['Source', 'source'], ['Stage', 'stage'], ['Counsellor', 'counsellor'], ['Added on', 'at']]), ...d.leads.map((l, i) => fromFacts(`Lead ${i + 1} details`, l.groups)),
      table('Lead follow up', sub(d.leads, l => l.timeline), [['Lead', r => r.owner.name], ['Date', 'at'], ['Type', 'type'], ['Details', r => [r.title !== r.type && r.title, r.text, r.note].filter(Boolean).join('. ')], ['By', 'by']]), table('Lead education', sub(d.leads, l => l.education), [['Level', 'level'], ['Institution', 'institution'], ['Board', 'board'], ['Year', 'passingyear'], ['Marks', 'marks'], ['Grade', 'grade'], ['Subjects', 'subjects']]),
      table('Programs interested', sub(d.leads, l => l.programs), [['Lead', r => r.owner.name], ['Academic year', 'academicyear'], ['Program', 'program'], ['Program code', 'programcode'], ['Priority', 'priority']]), table('Lead payments', sub(d.leads, l => l.payments), [['Date', 'at'], ['Purpose', 'purpose'], ['Program', 'program'], ['Amount', 'amount'], ['Mode', 'mode'], ['Status', 'status'], ['Receipt no', 'receiptno'], ['Reference', 'reference']])],
    applications: () => [table('Applications', d.applications, [['Application no', 'number'], ['Name', a => `${a.name}${a.other ? ' (another name)' : ''}`], ['Form', 'form'], ['Academic year', 'academicyear'], ['Program', 'program'], ['Program code', 'programcode'], ['Status', 'status'], ['Payment', 'payment'], ['Paid', 'paid'], ['Date', 'at']]), ...d.applications.map((a, i) => fromFacts(`Application ${i + 1} details`, a.groups)), table('Application subject marks', d.applications.flatMap(a => [...a.tenth.map(s => ({ ...s, level: 'Class 10', number: a.number })), ...a.twelfth.map(s => ({ ...s, level: 'Class 12', number: a.number }))]), [['Application no', 'number'], ['Level', 'level'], ['Subject', 'subject'], ['Marks', 'marks']])],
    documents: () => [table('Documents', d.documents, [['Document', 'name'], ['Found in', r => r.from.join(', ')], ['File', 'filename'], ['Uploaded on', 'at'], ['Link', 'url']]), table('Documents in this profile', d.files || [], [['Document', 'title'], ['Section', f => PARTS.find(([p]) => p === f.section)?.[1] || (f.section === 'ids' ? 'Biometric ID and ABC ID' : d.kinds?.find(x => x.kind === f.section)?.title) || f.section], ['Record', 'recordname'], ['File', 'filename'], ['Uploaded on', 'at'], ['By', 'username']])],
    records: () => [...(d.kinds || []).filter(x => !x.old).map(x => table(x.title, d.records?.[x.kind] || [], x.fields.map(f => [f.label, f.key]))), fromFacts('Biometric ID and ABC ID', [{ title: 'IDs', facts: [['Biometric student ID', d.ids?.biometricid], ['ABC ID', d.ids?.abcid]].filter(([, v]) => v) }])],
    marks: () => [...SETS.map(([s, title]) => table(title, d.marks[s], MARKS)), table('Pharmacy question marks', d.marks.entries, [['Academic year', 'academicyear'], ['Semester', 'semester'], ['Exam', 'exam'], ['Course', 'course'], ['Component', 'component'], ['Test', 'subcomponent'], ['Mode', 'mode'], ['Question marks', r => r.questions.map((q, i) => `Q${i + 1}: ${q ?? '–'}`).join(', ')], ['Marks', outOf]])],
    publications: () => [table('Publications', d.publications, [['Type', 'kind'], ['Title', 'title'], ['Journal', 'journal'], ['Level', 'level'], ['Category', r => [r.publicationtype, r.category].filter(Boolean).join(', ')], ['ISSN', 'issn'], ['DOI', 'doi'], ['Organizer', 'organizer'], ['Date', 'at'], ['Status', 'status'], ['Link', r => r.link || r.file]])],
    activities: () => [table('Activities', d.activities, [['Type', 'kind'], ['Title', 'title'], ['Details', r => [r.type, r.detail, r.place].filter(Boolean).join('. ')], ['Result', 'result'], ['Date', 'at'], ['Status', 'status'], ['Link', 'link']])],
    mentoring: () => [table('Mentors', d.mentoring.mentors, [['Mentor', 'name'], ['Email', 'email'], ['Role', 'role'], ['Note', 'note'], ['Academic year', 'academicyear'], ['Status', 'status']]), table('Mentoring record', d.mentoring.timeline, [['Date', 'at'], ['Type', 'type'], ['Title', 'title'], ['Details', 'text'], ['Action taken', 'action'], ['Follow up', 'followup'], ['Remarks', 'remarks'], ['By', 'by']])]
  };
  return wanted.flatMap(p => (all[p] ? all[p]() : [])).filter(t => t.rows.length);
}
// Excel sheet names must differ and have at most 31 letters.
export const sheets = list => list.map(t => [t.title, [t.columns, ...t.rows]]);
export const fileName = s => `student_${String(s.regno || s.name || 'profile').replace(/[^\p{L}\p{N}_-]+/gu, '_')}`;
export function profileHtml(d, wanted) {
  const s = d.student, line = [s.regno && `Reg no ${s.regno}`, s.program && `${s.program}${s.programcode && s.programcode !== s.program ? ` (${s.programcode})` : ''}`, s.semester && `Semester ${s.semester}`, s.section && `Section ${s.section}`, s.academicyear].filter(Boolean).join(' · '), f = figures(d.marks[firstSet(d.marks)]);
  const body = tables(d, wanted).map(t => (t.columns[0] === 'Section' ? `<h2>${esc(t.title)}</h2>${factTable(t.rows)}` : `<h2>${esc(t.title)}</h2>${htmlTable(t.columns.map((label, i) => ({ key: i, label, text: r => r[i] })), t.rows)}`)).join('');
  return printPage(`Student profile ${s.name}`, `<header>${s.photo ? `<img src="${esc(s.photo)}" alt="" style="height:84px;border-radius:8px">` : ''}<div><h1>${esc(s.name)}</h1><p>${esc(line)}</p><p>${esc([s.email, s.phone, s.state].filter(Boolean).join(' · '))}</p>${wanted.includes('marks') && f.average !== null ? `<p><b>Average ${f.average}%</b> in ${f.courses} ${f.courses === 1 ? 'course' : 'courses'}</p>` : ''}</div></header>${body || '<p>No records in the chosen sections.</p>'}`, true);
}
function factTable(rows) { const by = new Map(); for (const [g, l, v] of rows) by.set(g, [...(by.get(g) || []), [l, v]]); return [...by].map(([g, list]) => `<table><thead><tr><th colspan="4">${esc(g)}</th></tr></thead><tbody>${Array.from({ length: Math.ceil(list.length / 2) }, (_, i) => `<tr>${[list[i * 2], list[i * 2 + 1] || ['', '']].map(([l, v]) => `<td style="width:16%;color:#475569">${esc(l)}</td><td style="width:34%"><b>${esc(v)}</b></td>`).join('')}</tr>`).join('')}</tbody></table>`).join(''); }
