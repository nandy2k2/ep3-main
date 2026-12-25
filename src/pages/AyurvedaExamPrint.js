// University-format print layouts for Exam Ayurveda: final marks statement, student marksheets and allotment letters.
// Each builder returns an HTML string; printHtml opens the browser print dialog (Save as PDF), downloadPdf saves a PDF file.
import { printColours } from '../utils/colourSkin';
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const longDate = d => (d ? new Date(`${String(d).slice(0, 10)}T00:00:00`).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' }) : '');
const shown = v => (v === null || v === undefined || v === '' ? '—' : v);

const css = `@page{size:A4;margin:14mm 12mm}*{box-sizing:border-box}body{margin:0;font-family:'Times New Roman',Georgia,serif;color:#111;font-size:12.5px}
.page{page-break-after:always;break-after:page;padding:2px}.page:last-child{page-break-after:auto;break-after:auto}
.uni{text-align:center;border-bottom:2.5px double #111;padding-bottom:8px;margin-bottom:10px}.uni h1{font-size:20px;margin:0;letter-spacing:.03em;text-transform:uppercase}
.uni .sub{font-size:13.5px;font-weight:700;margin-top:3px}.uni .doc{display:inline-block;margin-top:6px;padding:3px 14px;border:1.5px solid #111;font-weight:700;letter-spacing:.08em;text-transform:uppercase;font-size:12px}
table{border-collapse:collapse;width:100%}.meta td{padding:3px 4px;font-size:12.5px;vertical-align:top}.meta b{font-weight:700}
.grid th,.grid td{border:1px solid #333;padding:4px 6px;text-align:center}.grid th{background:#efefef;font-size:11.5px}.grid td.l{text-align:left}.grid tfoot td{font-weight:700;background:#fafafa}
.sum{margin-top:10px;font-size:12.5px}.sum span{margin-right:18px}.sign{margin-top:46px;display:flex;justify-content:space-between;gap:16px;font-size:12px;text-align:center}.sign div{flex:1;border-top:1px solid #111;padding-top:4px}
.note{margin-top:8px;font-size:11px;color:#333}.res{font-weight:700}.draft{color:#b91c1c;font-weight:700;letter-spacing:.1em}`;
export const wrap = (title, body) => `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>${css}</style></head><body>${body}</body></html>`;
const header = (university, line2, doc) => `<div class="uni"><h1>${esc(university || 'Examination Section')}</h1><div class="sub">${esc(line2)}</div><div class="doc">${esc(doc)}</div></div>`;

// Statement of final marks for one course, in the university mark-list format.
export function finalMarksHtml({ exam, paper, rows, ruleLabel, finalised }) {
  const pass = Math.round(paper.totalmarks * (paper.passpercent ?? 50)) / 100;
  const names = Object.fromEntries(paper.examiners.map(e => [e.slot, e.name]));
  const slots = [1, 2, 3].filter(s => names[s]);
  const count = r => rows.filter(x => x.result === r).length;
  const body = `<div class="page">${header(exam?.university, `${exam?.title || ''} (${exam?.group || ''}) – ${exam?.month || ''} ${exam?.year || ''}`, finalised ? 'Statement of Marks' : 'Statement of Marks – Draft')}
<table class="meta"><tr><td>Program: <b>${esc(paper.program)} (${esc(paper.programcode)})</b></td><td>Semester: <b>${esc(paper.semester)}</b></td><td>Academic year: <b>${esc(paper.academicyear)}</b></td></tr>
<tr><td>Subject: <b>${esc(paper.course)}</b></td><td>Subject code: <b>${esc(paper.coursecode)}</b></td><td>Max. marks: <b>${esc(paper.totalmarks)}</b> &nbsp; Min. marks: <b>${esc(pass)}</b></td></tr>
<tr><td colspan="3">Rule: ${esc(ruleLabel)}${finalised ? ` &nbsp; · &nbsp; Finalised on ${esc(longDate(paper.finalisedAt))}` : ' &nbsp; <span class="draft">DRAFT – NOT FINALISED</span>'}</td></tr></table>
<table class="grid" style="margin-top:8px"><thead><tr><th style="width:36px">Sr.</th><th>Seat / Reg. No.</th><th>Name of student</th>${slots.map(s => `<th>Examiner ${s}</th>`).join('')}<th>Final marks<br>(out of ${esc(paper.totalmarks)})</th><th>Result</th></tr></thead>
<tbody>${rows.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.regno)}</td><td class="l">${esc(r.name)}</td>${slots.map(s => `<td>${esc(shown(r[`m${s}`]))}</td>`).join('')}<td class="res">${esc(shown(r.final))}</td><td>${esc(r.result || 'Pending')}</td></tr>`).join('')}</tbody></table>
<div class="sum"><span>Students: <b>${rows.length}</b></span><span>Appeared: <b>${rows.length - count('Absent')}</b></span><span>Pass: <b>${count('Pass')}</b></span><span>Fail: <b>${count('Fail')}</b></span><span>Absent: <b>${count('Absent')}</b></span></div>
<div class="sign">${slots.map(s => `<div>Examiner ${s}<br>${esc(names[s])}</div>`).join('')}<div>Checked by</div><div>Controller of Examinations</div></div></div>`;
  return wrap(`${paper.coursecode} statement of marks`, body);
}

// One marksheet per student for an exam, program and semester.
export function marksheetHtml({ exam, program, programcode, semester, academicyear, sheets, issued }) {
  // External and internal columns appear only when internal, elective or practical marks were combined.
  const split = sheets.some(m => m.subjects.some(s => s.internal !== undefined && s.internal !== null));
  const body = sheets.map(m => `<div class="page">${header(exam?.university, `${exam?.title || ''} – ${exam?.month || ''} ${exam?.year || ''}`, 'Statement of Marks')}
<table class="meta"><tr><td>Name of student: <b>${esc(m.name)}</b></td><td>${m.seatno ? `Seat No.: <b>${esc(m.seatno)}</b> &nbsp; ` : ''}Reg. No.: <b>${esc(m.regno)}</b></td></tr>
<tr><td>Program: <b>${esc(program)} (${esc(programcode)})</b></td><td>Semester: <b>${esc(semester)}</b> &nbsp; Academic year: <b>${esc(academicyear || '')}</b></td></tr>
<tr><td>Exam type: <b>${esc(exam?.group || '')}</b></td><td>Month and year: <b>${esc(exam?.month || '')} ${esc(exam?.year || '')}</b></td></tr></table>
<table class="grid" style="margin-top:10px"><thead><tr><th style="width:36px">Sr.</th><th>Subject code</th><th>Subject</th><th>Max. marks</th><th>Min. marks</th>${split ? '<th>External</th><th>Internal / Practical</th>' : ''}<th>${split ? 'Total' : 'Marks obtained'}</th><th>Result</th></tr></thead>
<tbody>${m.subjects.map((s, i) => `<tr><td>${i + 1}</td><td>${esc(s.coursecode)}</td><td class="l">${esc(s.course)}</td><td>${esc(s.max)}</td><td>${esc(s.pass)}</td>${split ? `<td>${esc(shown(s.external))}</td><td>${esc(shown(s.internal))}</td>` : ''}<td class="res">${esc(shown(s.obtained))}${s.grace ? '*' : ''}</td><td>${esc(s.result)}</td></tr>`).join('')}</tbody>
<tfoot><tr><td colspan="3" class="l">Grand total</td><td>${esc(m.max)}</td><td></td>${split ? '<td></td><td></td>' : ''}<td>${esc(m.total)}</td><td></td></tr></tfoot></table>
<div class="sum"><span>Percentage: <b>${esc(m.percentage)}%</b></span><span>Result: <b>${esc(m.result)}</b></span>${m.failed.length && m.result === 'Fail' ? `<span>Subjects to clear: <b>${esc(m.failed.join(', '))}</b></span>` : ''}</div>
<div class="note">AB = Absent.${m.subjects.some(s => s.grace) ? ` * Includes grace marks: ${esc(m.subjects.filter(s => s.grace).map(s => `${s.coursecode} +${s.grace}`).join(', '))}.` : ''} This statement is computer generated from finalised marks. Date of issue: ${esc(longDate(issued))}.</div>
<div class="sign"><div>Prepared by</div><div>Checked by</div><div>Controller of Examinations</div></div></div>`).join('');
  return wrap(`Marksheets ${programcode} semester ${semester}`, body);
}

export function printHtml(source) {
  const html = printColours(source);
  const frame = document.createElement('iframe');
  Object.assign(frame.style, { position: 'fixed', right: '0', bottom: '0', width: '0', height: '0', border: '0' });
  document.body.appendChild(frame);
  const doc = frame.contentWindow.document;
  doc.open(); doc.write(html); doc.close();
  // Photos of hundreds of students can take a while; print once they are all in (or after 30 seconds).
  const pictures = Promise.all([...doc.images].map(img => (img.complete ? null : new Promise(done => { img.onload = done; img.onerror = done; }))));
  Promise.race([pictures, new Promise(done => { setTimeout(done, 30000); })]).then(() => setTimeout(() => { frame.contentWindow.focus(); frame.contentWindow.print(); setTimeout(() => frame.remove(), 60000); }, 250));
}
// Draws one printed page at a time, so a PDF for hundreds of students does not hit the browser's canvas size limit.
// Works in a hidden frame, so the print styles never touch the app. Returns how many images could not be loaded.
export async function downloadPdf(source, filename) {
  const html = printColours(source);
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas'), import('jspdf')]);
  const frame = document.createElement('iframe');
  Object.assign(frame.style, { position: 'fixed', left: '-10000px', top: '0', width: '703px', height: '1032px', border: '0' });
  document.body.appendChild(frame);
  try {
    const doc = frame.contentWindow.document;
    doc.open(); doc.write(html.replace(/<img /g, '<img crossorigin="anonymous" ')); doc.close();
    let missing = 0;
    await Promise.all([...doc.images].map(img => new Promise(done => {
      const bad = () => { missing++; img.style.visibility = 'hidden'; done(); };
      if (img.complete) { if (img.naturalWidth) done(); else bad(); return; }
      img.onload = done; img.onerror = bad; setTimeout(done, 15000);
    })));
    const pdf = new jsPDF({ unit: 'mm', format: 'a4' }), pages = [...doc.querySelectorAll('.page')];
    let first = true;
    for (const el of pages.length ? pages : [doc.body]) {
      const canvas = await html2canvas(el, { scale: 2, useCORS: true, backgroundColor: '#ffffff', logging: false });
      const ratio = canvas.width / el.offsetWidth, limit = Math.floor((canvas.width * 273) / 186), top = el.getBoundingClientRect().top;
      const rows = [...el.querySelectorAll('tr, .keep')].map(r => Math.ceil((r.getBoundingClientRect().bottom - top) * ratio));
      for (let y = 0; y < canvas.height - 4;) {
        // Break after a whole table row when a page is longer than one sheet.
        const end = canvas.height - y <= limit ? canvas.height : Math.max(...rows.filter(b => b > y + limit / 3 && b <= y + limit), 0) || y + limit;
        const part = document.createElement('canvas'); part.width = canvas.width; part.height = end - y;
        part.getContext('2d').drawImage(canvas, 0, -y);
        if (!first) pdf.addPage();
        pdf.addImage(part.toDataURL('image/jpeg', 0.92), 'JPEG', 12, 12, 186, (part.height * 186) / canvas.width);
        first = false; y = end;
      }
    }
    pdf.save(filename);
    return { missing };
  } finally { frame.remove(); }
}
