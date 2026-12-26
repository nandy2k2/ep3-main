// Exam barcode stickers 5a, 5b and 5c, 100 mm x 26 mm, one on each page, with the measurements of the Exam barcode 5a, 5b and 5c pages.
// One drawing list (positions in mm) feeds the screen, the print and the PDF, so all three look the same.
import JsBarcode from 'jsbarcode';
import { esc } from './AyurvedaExamPrint';
import { PT, scriptText } from './PreExamAyurvedaHallTicket';

export const FORMATS = [['5a', 'Format 5a', 'Block no, reg no and course code in large letters. Exam code and section under the barcode.'], ['5b', 'Format 5b', 'Same as 5a, with a larger exam code and section.'], ['5c', 'Format 5c', 'Two barcodes: one with block, seat, enrolment and answer no, one with date, program and course.']];
export const SECTIONS = ['Section 1', 'Section 2'], W = 100, H = 26, MOST = 6000;
const WIDE = 33, UNITS = 2.6, QUIET = 10, HIGH = 82; // barcode 33 mm wide, drawn as on the older pages
const cache = new Map();
export function bars(code) { if (!cache.has(code)) { if (cache.size > 20000) cache.clear(); const out = {}; JsBarcode(out, String(code), { format: 'CODE128' }); cache.set(code, (out.encodings || [out]).map(e => e.data).join('')); } return cache.get(code); }
function codeOp(code, x, middle) { const data = bars(code), k = WIDE / (data.length * UNITS + 2 * QUIET), h = HIGH * k; return { t: 'bars', y: middle - h / 2, h, list: [...data.matchAll(/1+/g)].map(m => ({ x: x + (QUIET + m.index * UNITS) * k, w: m[0].length * UNITS * k })) }; }
const day = d => (/^\d{4}-\d\d-\d\d/.test(d || '') ? d.slice(0, 10).split('-').reverse().join('/') : '');
export function cut(v, size, width, measure) { let t = String(v ?? ''); if (measure(t, size) <= width) return t; while (t && measure(`${t}…`, size) > width) t = t.slice(0, -1); return `${t.trim()}…`; }
function wrapText(v, size, width, measure, most) { const out = ['']; for (const w of String(v || '').trim().split(/\s+/)) { const last = out[out.length - 1], next = last ? `${last} ${w}` : w; if (last && measure(next, size) > width) out.push(w); else out[out.length - 1] = next; } return out.length <= most ? out.map(l => cut(l, size, width, measure)) : [...out.slice(0, most - 1), cut(out.slice(most - 1).join(' '), size, width, measure)]; }
const line = (v, size, x, middle, align = 'left') => ({ t: 'text', v, size: size / PT, x, y: middle + size * 0.36, align, bold: true, color: '#000000' });
export function stickerOps(r, format, measure) {
  if (format === '5c') {
    const left = 1.8 + 63 / 2, rows = [`${r.blockno || '-'} :Block No`, `${r.seatno || '-'} :Seat No`, `${r.regno || '-'} :Enroll No`, `${r.code} :ANS NO.`], small = 1.5, step = small * 1.1, block = (l, middle) => l.map((v, i) => ({ ...line(v, small, 66.6, middle + (i - (l.length - 1) / 2) * step), bold: false }));
    return [...rows.map((v, i) => line(cut(v, 2.3, 63, measure), 2.3, left, 1.7 + i * 2.4, 'center')), codeOp(r.code, left - WIDE / 2, 17.8), { t: 'dash', x: 66, y1: 0.5, y2: 25.5 }, ...block([...wrapText(`${day(r.examdate)} ${r.program}`, small, 32, measure, 2), r.semester ? `SEM ${r.semester}` : ''].filter(Boolean), 3), codeOp(r.code, 66, 13), ...block([...wrapText(r.course, small, 32, measure, 2), r.coursecode], 23)];
  }
  const big = 3.2, meta = format === '5b' ? 2.35 : 1.9, third = 23.8 / 3;
  return [...[`Block No : ${r.blockno || '-'}`, `Reg No : ${r.regno || '-'}`, `Course Code : ${r.coursecode || '-'}`].map((v, i) => line(cut(v, big, 61, measure), big, 1.8, 1.1 + third * (i + 0.5))), codeOp(r.code, 66, 10.2), line(cut(r.examcode, meta, WIDE, measure), meta, 82.5, 20.65, 'center'), line(r.section || '', meta, 82.5, 23.35, 'center')];
}
// Every student gets one sticker for each section (5a, 5b) or as many as asked (5c).
export const stickersOf = (rows, format, sections, copies) => rows.flatMap(r => (format === '5c' ? Array.from({ length: copies }, () => r) : sections.map(section => ({ ...r, section }))));
const n = v => Math.round(v * 1000) / 1000;
export const stickerSvg = ops => ops.map(o => (o.t === 'bars' ? `<path fill="#000" shape-rendering="crispEdges" d="${o.list.map(b => `M${n(b.x)} ${n(o.y)}h${n(b.w)}v${n(o.h)}h-${n(b.w)}z`).join('')}"/>` : o.t === 'dash' ? `<line x1="${o.x}" x2="${o.x}" y1="${o.y1}" y2="${o.y2}" stroke="#000" stroke-width=".15" stroke-dasharray=".6 .5"/>` : `<text x="${n(o.x)}" y="${n(o.y)}" font-size="${n(o.size * PT)}"${o.bold ? ' font-weight="700"' : ''}${o.align === 'center' ? ' text-anchor="middle"' : ''} fill="#000">${esc(o.v)}</text>`)).join('');
const newPdf = async () => { const { jsPDF } = await import('jspdf'); return new jsPDF({ unit: 'mm', format: [W, H], orientation: 'landscape', compress: true }); };
export async function measurer() { const pdf = await newPdf(); return (v, size) => { pdf.setFont('helvetica', 'bold').setFontSize(size / PT); return pdf.getTextWidth(String(v)); }; }
export const stickersHtml = (list, format, measure) => `<!doctype html><html><head><meta charset="utf-8"><title>Exam barcode ${format}</title><style>@page{size:${W}mm ${H}mm;margin:0}html,body{margin:0;padding:0;background:#fff}svg{display:block;width:${W}mm;height:${H}mm;font-family:Arial,Helvetica,sans-serif;break-after:page;page-break-after:always}svg:last-child{break-after:auto;page-break-after:auto}</style></head><body>${list.map(r => `<svg viewBox="0 0 ${W} ${H}">${stickerSvg(stickerOps(r, format, measure))}</svg>`).join('')}</body></html>`;
export async function stickersPdf(list, format, measure, onProgress = () => {}) {
  const pdf = await newPdf();
  for (const [i, r] of list.entries()) {
    if (i) pdf.addPage([W, H], 'landscape'); if (i % 200 === 199) { onProgress(Math.round((i / list.length) * 100)); await new Promise(done => { setTimeout(done, 0); }); }
    for (const o of stickerOps(r, format, measure)) {
      if (o.t === 'bars') { pdf.setFillColor(0, 0, 0); o.list.forEach(b => pdf.rect(b.x, o.y, b.w, o.h, 'F')); } else if (o.t === 'dash') { pdf.setLineWidth(0.15).setLineDashPattern([0.6, 0.5], 0).line(o.x, o.y1, o.x, o.y2); } else if (!o.v) { /* nothing to write */ } else if (/[^\x20-\xff…]/.test(o.v)) scriptText(pdf, o); else pdf.setFont('helvetica', o.bold ? 'bold' : 'normal').setFontSize(o.size).setTextColor('#000000').text(o.v.replace('…', '...'), o.x, o.y, { align: o.align });
    }
  }
  return pdf;
}
