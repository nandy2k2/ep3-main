// Roll list and supervisor sheets of the exam rooms, drawn with the layouts of the original pages.
import { supervisorMarkup, supervisorStyles } from './SupervisorSheet2Print';
import { supervisor3Markup, supervisor3Styles } from './SupervisorSheet3Print';
import { esc } from './payrollKit';
import { sheetDoc } from './examPaperOutput';

export const SHEETS = [['rolllist', 'Roll list', 'Enrollment no, name, father\'s name and a column for each course, with totals'], ['s2', 'Supervisor sheet 2', 'Attendance with answer book numbers, and the absent and emergency sticker form on the back'], ['s2a', 'Supervisor exam sheet 2a', 'The same form as sheet 2, filled from the exam roll'], ['s2b', 'Supervisor sheet 2b', 'The same form, for all, paid or unpaid students'], ['s3', 'Supervisor report 3', 'Jr. supervisor report with short code and subject code, 36 students on a page']];
export const IDENTIFIERS = [['seatno', 'Seat number'], ['regno', 'Reg no'], ['shortbarcode', 'Shortcode'], ['_id', 'MongoDB code']];
export const sheetKey = r => `${r.sitting}|${r.roomid}`;
const group = (rows, f) => { const m = new Map(); for (const r of rows) { const k = f(r); if (!m.has(k)) m.set(k, []); m.get(k).push(r); } return [...m.values()]; };
export const rowsFor = (data, { format, on, payment }) => data.rows.filter(r => on.has(sheetKey(r)) && (format !== 's2b' || payment === 'All' || r.payment === payment));
export const withoutId = (rows, identifier) => rows.filter(r => !(identifier === 'seatno' ? r.examseatno : r[identifier])).length;

const ROLL = `@page{size:A4 landscape;margin:7mm}*{box-sizing:border-box}body{margin:0;font-family:Arial,sans-serif;color:#000;background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}.rl-page{width:283mm;padding:1mm;break-after:page;page-break-after:always;font-size:10px}.rl-page:last-child{break-after:auto;page-break-after:auto}.rl-head{display:flex;gap:4mm;align-items:center;text-align:center;font-weight:bold}.rl-head img{width:20mm;height:20mm;object-fit:contain}.rl-head div{flex:1}.rl-head h1{font-size:17px;margin:0 0 1mm}.rl-head p{margin:.8mm 0;font-size:11.5px}.rl-meta{display:flex;justify-content:space-between;gap:6mm;font-weight:bold;font-size:11px;margin:2mm 0}.rl-page table{width:100%;border-collapse:collapse}.rl-page td,.rl-page th{border:1px solid #555;padding:1mm;text-align:center;overflow-wrap:anywhere;height:6.6mm}.rl-page td.l{text-align:left}.rl-page tr.b td{text-align:center;font-weight:bold}.rl-foot{text-align:right;font-size:9px;margin-top:1mm}`;
const PER = 15, SCREEN = '@media screen{.rl-page,.ss-page,.s3-page{margin:0 auto 6mm!important}}';
export function rollHtml(lists, institution) {
  return lists.map(l => {
    const n = 4 + l.subjects.length, lines = group(l.rows, r => r.batch).sort((a, b) => a[0].batch.localeCompare(b[0].batch)).flatMap(b => [{ batch: b[0].batch }, ...b.map((r, i) => ({ r, i: i + 1 }))]), pages = []; for (let i = 0; i < lines.length; i += PER) pages.push(lines.slice(i, i + PER));
    const head = `<thead><tr><th rowspan="3" style="width:9mm">S. No</th><th rowspan="3" style="width:34mm">Enrollment No</th><th rowspan="3" style="width:52mm">Name of Examinee</th><th rowspan="3" style="width:46mm">S/D/W/O</th>${l.subjects.map(s => `<th>${esc(s.coursecode)}</th>`).join('')}</tr><tr>${l.subjects.map(s => `<th>${esc(s.course)}</th>`).join('')}</tr><tr>${l.subjects.map(s => `<th>${s.type}</th>`).join('')}</tr></thead>`;
    const totals = [['Th', 'Theory (Th)'], ['Pr', 'Practical (Pr)'], ['IAP', 'IAP']].map(([t, name]) => `<tr class="b"><td colspan="4">Total - ${name}</td>${l.subjects.map((s, i) => `<td>${s.type === t ? l.rows.filter(r => r.marks[i]).length : '-'}</td>`).join('')}</tr>`).join('');
    return pages.map((p, i) => `<article class="rl-page"><div class="rl-head">${/^https?:\/\//i.test(institution.logolink || '') ? `<img src="${esc(institution.logolink)}" alt="">` : ''}<div><h1>${esc(institution.institutionname)}</h1><p>Roll List</p><p>Exam Name : ${esc(l.exam.examname || l.exam.examcode)}</p></div></div><div class="rl-meta"><span>Institute : ${esc(l.institute)}</span><span>Exam Centre : ${esc(l.centre)}</span></div><div class="rl-meta"><span>Course : ${esc(l.rows[0].course)}</span><span>Semester/Year : ${esc(l.rows[0].semesteryear)}</span><span>Branch : ${esc(l.rows[0].branch)}</span><span>Status : ${esc(l.rows[0].status)}</span></div><table>${head}<tbody>${p.map(x => (x.r ? `<tr><td>${x.i}</td><td class="l">${esc(x.r.regno)}</td><td class="l">${esc(x.r.student)}</td><td class="l">${esc(x.r.fathername)}</td>${x.r.marks.map(m => `<td>${m}</td>`).join('')}</tr>` : `<tr class="b"><td colspan="${n}">Batch-${esc(x.batch)}</td></tr>`)).join('')}${i === pages.length - 1 ? totals : ''}</tbody></table><div class="rl-foot">Page ${i + 1} of ${pages.length}</div></article>`).join('');
  }).join('');
}
// { html, selector, landscape, sheets } of the chosen format.
export function roomSheets(data, choice) {
  const { format, identifier = 'seatno', on } = choice;
  if (format === 'rolllist') { const lists = data.rolls.filter(l => on.has(l.sheet)), body = rollHtml(lists, data.institution); return { html: body && sheetDoc('Roll list', ROLL + SCREEN, body), selector: '.rl-page', landscape: true, sheets: (body.match(/<article class="rl-page"/g) || []).length }; }
  const three = format === 's3', draw = three ? supervisor3Markup : supervisorMarkup, courses = group(rowsFor(data, choice), r => [sheetKey(r), r.examcode, r.programcode, r.coursecode].join('|').toLowerCase()), body = courses.map(rows => draw({ rows, institution: data.institution, exam: { examname: rows[0].exam, examcode: rows[0].examcode }, course: rows[0] }, identifier)).join('');
  return { html: body && sheetDoc(three ? 'Supervisor report' : 'Supervisor sheet', (three ? supervisor3Styles : supervisorStyles) + SCREEN, body), selector: three ? '.s3-page' : '.ss-page', landscape: false, sheets: (body.match(/<article class="s[s3]-page"/g) || []).length };
}
