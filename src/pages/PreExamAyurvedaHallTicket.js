// Hall ticket in the university format: A4 landscape, one page per student.
// One drawing list (positions in mm) feeds both the print page and the PDF, so the two always look the same.
import { esc, wrap } from './AyurvedaExamPrint';

export const PT = 0.352778;
const BROWN = '#7f3f10', PER_PAGE = 16, W = 297, H = 210;
const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const ticketKey = (exam, s) => `${exam._id}:${s.studentid}`;
export const examMonth = exam => { const m = /^(\d{4})-(\d{2})/.exec(exam?.startdate || ''); return { year: m ? m[1] : '', month: m ? months[Number(m[2]) - 1] || '' : '' }; };
export const standardLine = exam => { const { month, year } = examMonth(exam); return exam.ticketstandard || `${exam.program}${exam.semester ? ` Semester ${exam.semester}` : ''} Examination ${month} ${year}`.trim(); };
export const specialityLine = exam => exam.ticketspeciality || exam.program || '';
const dmy = d => String(d || '').split('-').reverse().join('/');
const clock = t => { const m = /^(\d{2}):(\d{2})$/.exec(t || ''); return m ? { text: `${((Number(m[1]) + 11) % 12) + 1}:${m[2]}`, pm: Number(m[1]) >= 12 } : null; };
// 09:30 to 12:30 prints as "9:30 to 12:30", an afternoon paper as "2:00 to 5:00 PM", and no end time as "9:30 Onwards".
export function ticketTime(p) {
  const a = clock(p.examtime), b = clock(p.examendtime);
  if (!a) return '';
  return b ? `${a.text} to ${b.text}${a.pm ? ' PM' : ''}` : `${a.text}${a.pm ? ' PM' : ''} Onwards`;
}
export function ticketPapers(schedule, s) {
  const same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();
  return schedule.filter(p => s.category !== 'Remedial' || (s.courses || []).some(c => same(c.coursecode, p.coursecode))).map(p => {
    const practical = p.type === 'Practical', many = schedule.filter(x => x.type !== 'Practical' && same(x.coursecode, p.coursecode)).length > 1, no = many && !practical ? ` ${String(p.type).replace(/\D/g, '')}` : '';
    const code = /\b(th|pr)\.?$/i.test(p.coursecode) ? p.coursecode : `${p.coursecode} ${practical ? 'Pr.' : `Th.${no}`}`;
    const name = (practical ? /practical/i : /theory/i).test(p.course) ? `${p.course}${no && ` Paper${no}`}` : `${p.course}_ ${practical ? 'Practical' : `Theory${no && ` Paper${no}`}`}`;
    return { code, name, date: dmy(p.examdate), time: ticketTime(p) };
  });
}

// measure(text, size in pt, bold) returns mm.
function drawTicket({ settings, exam, student, papers, from, more, measure }) {
  const ops = [];
  const text = (x, y, value, o = {}) => {
    let v = String(value ?? ''), size = o.size || 11;
    if (o.width) { const w = measure(v, size, o.bold); if (w > o.width) size = Math.max(6.5, (size * o.width) / w); while (v && measure(v, size, o.bold) > o.width + 0.2) v = v.slice(0, -1); }
    if (v) ops.push({ t: 'text', x, y, v, size, bold: !!o.bold, align: o.align || 'left', color: o.color || '#000000' });
  };
  const line = (x1, y1, x2, y2) => ops.push({ t: 'line', x1, y1, x2, y2 });
  const { month, year } = examMonth(exam);
  if (settings.logo) ops.push({ t: 'image', src: settings.logo, x: 7.7, y: 5, w: 22.8, h: 26.4, fit: 'contain' });
  text(148.7, 14.8, settings.name, { size: 17, bold: true, align: 'center', color: BROWN, width: 205 });
  text(148.7, 19.6, settings.address, { size: 11, align: 'center', width: 205 });
  text(148.7, 24.1, [settings.email && `Email : ${settings.email}`, settings.website && `Web : ${settings.website}`].filter(Boolean).join(', '), { size: 11, align: 'center', width: 205 });
  if (student.photo) ops.push({ t: 'image', src: student.photo, x: 264.7, y: 9.6, w: 23.2, h: 28.6, fit: 'cover' });
  else { ops.push({ t: 'rect', x: 264.7, y: 9.6, w: 23.2, h: 28.6 }); text(276.3, 23, 'Affix', { size: 9, align: 'center' }); text(276.3, 27, 'photograph', { size: 9, align: 'center' }); }
  ops.push({ t: 'rect', x: 121.7, y: 32.6, w: 54, h: 7.2, r: 1.4 });
  text(148.7, 37.8, 'Examination Hall Ticket', { size: 12.5, bold: true, align: 'center' });
  text(10, 43.4, 'Candidate\'s Name'); text(48.3, 43.4, `: ${student.name}`, { width: 136 }); text(188.4, 43.4, `University Enrolment No. : ${student.regno}`, { width: 98 });
  text(10, 50.4, 'Faculty of'); text(48.3, 50.4, `: ${settings.faculty}`, { width: 74 }); text(124.8, 50.4, `Roll No/Seat No. : ${student.seatno}`, { width: 61 }); text(188.4, 50.4, `Speciality: ${specialityLine(exam)}`, { width: 98 });
  text(10, 57.4, 'Year/Semester of Std.'); text(48.3, 57.4, `: ${standardLine(exam)}`, { width: 136 }); text(188.4, 57.4, `Year of Exam: ${year}`); text(229, 57.4, `Month: ${month}`);

  const cols = [10, 24.8, 57.6, 150.3, 173.8, 202.4, 229.6, 255.6, 280.1], top = 60.9, head = 70.4, bottom = 141.4, mid = i => (cols[i] + cols[i + 1]) / 2;
  ops.push({ t: 'rect', x: cols[0], y: top, w: cols[8] - cols[0], h: bottom - top }); line(cols[0], head, cols[8], head); cols.slice(1, 8).forEach(x => line(x, top, x, bottom));
  [['Sr. No.'], ['Subject Code'], ['Subject Name'], ['Date'], ['Time'], ['Main Answer', 'Book No.'], ['Sign. of', 'Candidate'], ['Sign. of Jr.', 'Supervisor']].forEach((l, i) => l.forEach((v, n) => text(mid(i), 64.9 + n * 4.3, v, { size: 11, bold: true, align: 'center', width: cols[i + 1] - cols[i] - 1.5 })));
  const step = Math.min(9.6, 66 / Math.max(papers.length, 1)), size = Math.min(11, step * 2.1), first = head + Math.min(8.4, step * 0.85);
  papers.forEach((p, i) => { const y = first + i * step, cell = (c, v) => text(cols[c] + 1.8, y, v, { size, width: cols[c + 1] - cols[c] - 3 }); text(mid(0), y, from + i + 1, { size, align: 'center' }); cell(1, p.code); cell(2, p.name); text(mid(3), y, p.date, { size, align: 'center', width: 21.5 }); cell(4, p.time); });
  if (!papers.length) text(cols[2] + 1.8, first, 'No papers scheduled');
  if (more) text(cols[8], 144.8, 'Continued on the next page', { size: 9, align: 'right' });

  // Instructions shrink together when they are long, so the signature lines always stay on the page.
  let fs = 10, rows;
  const breakLines = v => { const out = ['']; v.split(' ').forEach(w => { const next = out[out.length - 1] ? `${out[out.length - 1]} ${w}` : w; if (measure(next, fs) > 268 && out[out.length - 1]) out.push(w); else out[out.length - 1] = next; }); return out; };
  for (;;) { rows = settings.instructions.flatMap((v, i) => breakLines(v).map((l, n) => [n ? '' : `${i + 1}.`, l])); if (rows.length * fs * 0.44 <= 38.5 || fs <= 5) break; fs -= 0.5; }
  rows.forEach(([n, l], i) => { const y = 146.4 + i * fs * 0.44; text(10.9, y, n, { size: fs }); text(17.3, y, l, { size: fs }); });
  text(10.9, 196, 'Sign. of Candidate', { bold: true }); text(276.5, 196, 'Sign. of Dean/Principal', { bold: true, align: 'right' });
  return ops;
}
// sets: [{ exam, schedule, students }]. A student with more than 16 papers continues on a second page.
export function ticketPages({ settings, sets, measure }) {
  return sets.flatMap(({ exam, schedule, students }) => students.flatMap(student => {
    const papers = ticketPapers(schedule, student), n = Math.max(1, Math.ceil(papers.length / PER_PAGE));
    return Array.from({ length: n }, (_, i) => drawTicket({ settings, exam, student, papers: papers.slice(i * PER_PAGE, (i + 1) * PER_PAGE), from: i * PER_PAGE, more: i < n - 1, measure }));
  }));
}
const newPdf = async () => { const { jsPDF } = await import('jspdf'); return new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape', compress: true }); };
export const measurer = pdf => (v, size, bold) => { pdf.setFont('helvetica', bold ? 'bold' : 'normal').setFontSize(size); return pdf.getTextWidth(String(v)); };

const f = n => Math.round(n * 100) / 100;
export const svgOp = o => {
  if (o.t === 'line') return `<line x1="${f(o.x1)}" y1="${f(o.y1)}" x2="${f(o.x2)}" y2="${f(o.y2)}"/>`;
  if (o.t === 'rect') return `<rect x="${f(o.x)}" y="${f(o.y)}" width="${f(o.w)}" height="${f(o.h)}" rx="${o.r || 0}"/>`;
  return `<text x="${f(o.x)}" y="${f(o.y)}" font-size="${f(o.size * PT)}"${o.bold ? ' font-weight="700"' : ''}${o.align === 'left' ? '' : ` text-anchor="${o.align === 'center' ? 'middle' : 'end'}"`} fill="${o.color}">${esc(o.v)}</text>`;
};
const css = `@page{size:A4 landscape;margin:0}body{background:#fff}.page.tk{position:relative;width:${W}mm;height:${H - 0.5}mm;padding:0;overflow:hidden}.tk svg{position:absolute;left:0;top:0;width:${W}mm;height:${H}mm;font-family:Arial,Helvetica,sans-serif}.tk rect,.tk line{fill:none;stroke:#000;stroke-width:.28}.tk text{stroke:none}.tk img{position:absolute}`;
export async function hallTicketsHtml({ settings, sets, title = 'Hall tickets' }) {
  const pages = ticketPages({ settings, sets, measure: measurer(await newPdf()) });
  const img = o => `<img alt="" src="${esc(o.src)}" style="left:${o.x}mm;top:${o.y}mm;width:${o.w}mm;height:${o.h}mm;object-fit:${o.fit}" onerror="this.style.visibility='hidden'">`;
  return wrap(title, `<style>${css}</style>${pages.map(ops => `<div class="page tk"><svg viewBox="0 0 ${W} ${H}">${ops.filter(o => o.t !== 'image').map(svgOp).join('')}</svg>${ops.filter(o => o.t === 'image').map(img).join('')}</div>`).join('')}`);
}

// Photos are cropped to the frame and made small, so a PDF with hundreds of students stays light.
const loadPicture = o => new Promise(done => {
  const img = new Image(), timer = setTimeout(() => done(null), 15000), end = v => { clearTimeout(timer); done(v); };
  img.crossOrigin = 'anonymous'; img.onerror = () => end(null);
  img.onload = () => {
    try {
      const c = document.createElement('canvas'), k = 14; c.width = Math.round(o.w * k); c.height = Math.round(o.h * k);
      const ctx = c.getContext('2d'), scale = Math[o.fit === 'cover' ? 'max' : 'min'](c.width / img.naturalWidth, c.height / img.naturalHeight), w = img.naturalWidth * scale, h = img.naturalHeight * scale;
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(img, (c.width - w) / 2, (c.height - h) / 2, w, h); end(c.toDataURL('image/jpeg', 0.85));
    } catch { end(null); } // storage without CORS: the picture may be shown but not copied into a file
  };
  img.src = o.src;
});
// The PDF fonts only hold Latin letters. Other scripts (for example Gujarati or Hindi) are drawn by the browser and placed as a picture.
export function scriptText(pdf, o) {
  const c = document.createElement('canvas'), px = 48, font = `${o.bold ? '700 ' : ''}${px}px Arial, sans-serif`; let ctx = c.getContext('2d'); ctx.font = font;
  c.width = Math.ceil(ctx.measureText(o.v).width) + 4; c.height = Math.round(px * 1.6); ctx = c.getContext('2d'); ctx.font = font; ctx.fillStyle = o.color; ctx.fillText(o.v, 2, px * 1.15);
  const k = (o.size * PT) / px, w = c.width * k; pdf.addImage(c.toDataURL('image/png'), 'PNG', o.x - (o.align === 'center' ? w / 2 : o.align === 'right' ? w : 0), o.y - px * 1.15 * k, w, c.height * k, undefined, 'FAST');
}
export async function hallTicketsPdf({ settings, sets, onProgress = () => {} }) {
  const pdf = await newPdf(), pages = ticketPages({ settings, sets, measure: measurer(pdf) }), logos = new Map(), missing = new Set();
  pdf.setLineWidth(0.28);
  for (let i = 0; i < pages.length; i += 8) {
    const batch = pages.slice(i, i + 8);
    const pictures = await Promise.all(batch.map(ops => Promise.all(ops.filter(o => o.t === 'image').map(async o => {
      const key = o.fit === 'contain' ? o.src : ''; if (key && !logos.has(key)) logos.set(key, loadPicture(o));
      const data = await (key ? logos.get(key) : loadPicture(o)); if (!data) missing.add(o.src); return { o, data, key };
    }))));
    batch.forEach((ops, n) => {
      if (i + n) pdf.addPage('a4', 'landscape');
      pictures[n].forEach(({ o, data, key }) => { if (data) pdf.addImage(data, 'JPEG', o.x, o.y, o.w, o.h, key ? 'logo' : undefined, 'FAST'); else if (!key) pdf.rect(o.x, o.y, o.w, o.h); });
      ops.forEach(o => {
        if (o.t === 'line') pdf.line(o.x1, o.y1, o.x2, o.y2);
        else if (o.t === 'rect') { if (o.r) pdf.roundedRect(o.x, o.y, o.w, o.h, o.r, o.r); else pdf.rect(o.x, o.y, o.w, o.h); }
        else if (o.t === 'text') { if (/[^\x20-\xff]/.test(o.v)) scriptText(pdf, o); else pdf.setFont('helvetica', o.bold ? 'bold' : 'normal').setFontSize(o.size).setTextColor(o.color).text(o.v, o.x, o.y, { align: o.align }); }
      });
    });
    onProgress(Math.min(pages.length, i + 8), pages.length);
    await new Promise(r => setTimeout(r));
  }
  return { pdf, pages: pages.length, missing: missing.size };
}
