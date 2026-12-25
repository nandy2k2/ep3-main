// Answer book barcode labels in the university format: A4 portrait, 16 labels (2 x 8) per page.
// The left half goes on the answer book (barcode, no seat number); the right half carries the seat number.
// One drawing list (positions in mm) feeds the screen, the print preview and the PDF, so all three look the same.
import JsBarcode from 'jsbarcode';
import { wrap } from './AyurvedaExamPrint';
import { measurer, PT, scriptText, svgOp } from './PreExamAyurvedaHallTicket';

export const PER_SHEET = 16, LABEL = { w: 288 * PT, h: 99 * PT };
const W = 210, H = 297, TOP = 24 * PT, UNIT = 0.268; // UNIT: narrowest bar in mm, as in the university sheet
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Code 39, the barcode type of the university sheet: bars as 1 and gaps as 0.
export function barcodeBars(code) { const out = {}; JsBarcode(out, String(code), { format: 'CODE39' }); return (out.encodings || [out]).map(e => e.data).join('').replace(/0+$/, ''); }

// Breaks a text into at most two lines, making it smaller first and cutting it only when it still does not fit.
export function twoLines(value, size, width, measure) {
  const words = String(value || '').trim().split(/\s+/);
  for (let s = size; ; s -= 0.3) {
    const lines = [''];
    words.forEach(w => { const last = lines[lines.length - 1], next = last ? `${last} ${w}` : w; if (last && measure(next, s) > width) lines.push(w); else lines[lines.length - 1] = next; });
    if (lines.length <= 2 && lines.every(l => measure(l, s) <= width)) return { size: s, lines };
    if (s <= 5) return { size: s, lines: [lines[0], lines.slice(1).join(' ')].filter(Boolean).map(l => { let t = l; while (t && measure(t, s) > width) t = t.slice(0, -1); return t; }) };
  }
}
// Returns the drawing of each label, measured from the top left corner of the label.
export function labelOps({ exam, course, paper, labels, measure }) {
  const pt = (x, y, v, size, align = 'left') => ({ t: 'text', x: x * PT, y: (y - 24) * PT, v, size, align, color: '#000000' });
  const same = String(exam.program || '').toLowerCase().includes(String(exam.programcode || '').toLowerCase());
  const program = twoLines([exam.program, !same && exam.programcode].filter(Boolean).join(' - '), 7.15, 101 * PT, measure), name = twoLines([course.course, paper?.type].filter(Boolean).join(' - '), 8.1, 128 * PT, measure);
  const date = String(paper?.examdate || '').split('-').reverse().join('/'), month = months[Number(String(paper?.examdate || exam.startdate || '').slice(5, 7)) - 1] || '';
  const common = [
    ...program.lines.map((l, i) => pt(15.3, 42.8 + i * 9.25, l, program.size)), ...(date ? [pt(120.4, 44.55, date, 8.95)] : []),
    ...name.lines.map((l, i) => pt(15.3, 91.65 + i * 10.2, l, name.size)), ...name.lines.map((l, i) => pt(291 - 1, 91.65 + i * 10.2, l, name.size, 'right')),
    ...(month ? [pt(290, 73.65, `Exam : ${month}`, 8.1, 'right')] : [])
  ];
  return labels.map(l => {
    const bars = barcodeBars(l.code), width = bars.length * UNIT, start = Math.max(15.3 * PT, 79.8 * PT - width / 2);
    // Neighbouring bars become one rectangle, so no hairline gap appears between them.
    const list = [...bars.matchAll(/1+/g)].map(m => ({ x: start + m.index * UNIT, w: m[0].length * UNIT }));
    const seat = twoLines(`Seat No. : ${l.seatno}`, 8.1, 120 * PT, measure);
    return [...common, ...seat.lines.map((v, i) => pt(290, 43.65 + i * 9, v, seat.size, 'right')), { t: 'bars', y: 35.6 * PT, h: 18 * PT, list }];
  });
}
const r = n => Math.round(n * 1000) / 1000;
export const labelSvg = ops => ops.map(o => (o.t === 'bars' ? `<path fill="#000" shape-rendering="crispEdges" d="${o.list.map(b => `M${r(b.x)} ${r(o.y)}h${r(b.w)}v${r(o.h)}h-${r(b.w)}z`).join('')}"/>` : svgOp(o))).join('');
const place = n => ({ x: (n % 2) * LABEL.w, y: TOP + Math.floor(n / 2) * LABEL.h });
const newPdf = async () => { const { jsPDF } = await import('jspdf'); return new jsPDF({ unit: 'mm', format: 'a4', compress: true }); };
export const drawLabels = async data => labelOps({ ...data, measure: measurer(await newPdf()) });

const css = `@page{size:A4 portrait;margin:0}body{background:#fff}.page.bc{position:relative;width:${W}mm;height:${H - 0.5}mm;padding:0;overflow:hidden}.bc svg{position:absolute;left:0;top:0;width:${W}mm;height:${H}mm;font-family:Arial,Helvetica,sans-serif}@media screen{body{background:#e2e8f0;margin:0;padding:16px}.page.bc{background:#fff;margin:0 auto 16px;box-shadow:0 2px 12px rgba(15,23,42,.18)}}`;
export function barcodesHtml(drawn, title = 'Answer book barcodes') {
  const pages = Array.from({ length: Math.ceil(drawn.length / PER_SHEET) }, (_, i) => drawn.slice(i * PER_SHEET, (i + 1) * PER_SHEET));
  return wrap(title, `<style>${css}</style>${pages.map(page => `<div class="page bc"><svg viewBox="0 0 ${W} ${H}">${page.map((ops, n) => { const p = place(n); return `<g transform="translate(${r(p.x)} ${r(p.y)})">${labelSvg(ops)}</g>`; }).join('')}</svg></div>`).join('')}`);
}
export async function barcodesPdf(drawn) {
  const pdf = await newPdf();
  drawn.forEach((ops, i) => {
    if (i && i % PER_SHEET === 0) pdf.addPage('a4', 'portrait');
    const p = place(i % PER_SHEET);
    ops.forEach(o => {
      if (o.t === 'bars') { pdf.setFillColor(0, 0, 0); o.list.forEach(b => pdf.rect(p.x + b.x, p.y + o.y, b.w, o.h, 'F')); return; }
      const at = { ...o, x: p.x + o.x, y: p.y + o.y };
      if (/[^\x20-\xff]/.test(o.v)) scriptText(pdf, at); else pdf.setFont('helvetica', 'normal').setFontSize(o.size).setTextColor(o.color).text(o.v, at.x, at.y, { align: o.align });
    });
  });
  return pdf;
}
