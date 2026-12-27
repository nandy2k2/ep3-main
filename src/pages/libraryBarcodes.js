// Barcode labels of the library in four formats. One drawing (positions in mm) feeds the preview and the PDF: the text goes on a
// picture of the page, so every script prints, and the bars and QR squares are drawn as shapes, so a reader can scan them.
import JsBarcode from 'jsbarcode';
import QRCode from 'qrcode';

export const FORMATS = [
  { id: 'small', name: 'Small labels', note: 'A4 sheet, 40 labels (4 x 10). Barcode and number', page: [210, 297], cols: 4, rows: 10, w: 48.5, h: 25.4, left: 8, top: 21.5 },
  { id: 'title', name: 'Title labels', note: 'A4 sheet, 24 labels (3 x 8). Title, author and barcode', page: [210, 297], cols: 3, rows: 8, w: 64, h: 33.9, left: 9, top: 12.9 },
  { id: 'spine', name: 'Spine and QR', note: 'A4 sheet, 14 labels (2 x 7). Spine label to cut off, barcode and QR code', page: [210, 297], cols: 2, rows: 7, w: 96, h: 38, left: 9, top: 15.5 },
  { id: 'roll', name: 'Label printer roll', note: '50 x 25 mm, one label on each piece', page: [50, 25], cols: 1, rows: 1, w: 50, h: 25, left: 0, top: 0 }
];
export const MAX = 1000, perPage = f => f.cols * f.rows, pagesOf = (f, n, skip = 0) => Math.ceil((n + skip) / perPage(f));
export const bars = code => { const out = {}; JsBarcode(out, String(code), { format: 'CODE128', displayValue: false }); return (out.encodings || [out]).map(e => e.data).join(''); };
// Bars thinner than about 0.17 mm are hard to read, so long numbers are reported.
export const barWidth = (f, code) => Math.min(0.38, (f.id === 'spine' ? 44 : f.w - 8) / bars(code).length);
const call = b => [b.classificationnumber, b.rackno && `Rack ${b.rackno}`, b.shelfno && `Shelf ${b.shelfno}`].filter(Boolean);
function label(f, b, out, x, y) {
  const lib = b.libraryname || '', text = (v, cx, cy, size, w, o = {}) => out.text(String(v || ''), x + cx, y + cy, size, w, o), code = (cx, cy, h, w = f.w - 8) => { const d = bars(b.code), m = Math.min(0.38, w / d.length), start = x + cx - (d.length * m) / 2; for (let i = 0; i < d.length;) { if (d[i] === '0') { i++; continue; } let n = 1; while (d[i + n] === '1') n++; out.rect(start + i * m, y + cy, n * m, h); i += n; } };
  if (f.id === 'small' || f.id === 'roll') { text(lib, f.w / 2, 4.4, 2.4, f.w - 5, { bold: true }); code(f.w / 2, 6, 11.5); text(b.code, f.w / 2, 21, 3, f.w - 5, { bold: true }); return; }
  if (f.id === 'title') { text(lib, f.w / 2, 4.6, 2.5, f.w - 6, { color: '#475569' }); text(b.title, f.w / 2, 8.8, 3, f.w - 6, { bold: true }); text(b.author, f.w / 2, 12.4, 2.5, f.w - 6); code(f.w / 2, 14.3, 11); text([b.code, ...call(b)].join('   '), f.w / 2, 29, 2.8, f.w - 6, { bold: true }); return; }
  const lines = call(b), spine = 25; (lines.length ? lines : [b.category || '']).slice(0, 3).forEach((l, i) => text(l, spine / 2, 9 + i * 5.2, 3.4, spine - 4, { bold: true })); text(b.accessionno, spine / 2, 32, 2.7, spine - 4); for (let i = 3; i < f.h - 3; i += 2.4) out.rect(x + spine, y + i, 0.2, 1.2);
  text(lib, 49.5, 5, 2.4, 46, { color: '#475569' }); text(b.title, 49.5, 9.2, 3, 46, { bold: true }); text(b.author, 49.5, 12.8, 2.5, 46); code(49.5, 15, 12.5, 44); text(b.code, 49.5, 31.6, 2.9, 46, { bold: true });
  const qr = QRCode.create(String(b.code), { errorCorrectionLevel: 'M' }).modules, m = 18 / qr.size; for (let r = 0; r < qr.size; r++) for (let c = 0; c < qr.size;) { if (!qr.data[r * qr.size + c]) { c++; continue; } let n = 1; while (c + n < qr.size && qr.data[r * qr.size + c + n]) n++; out.rect(x + 75.5 + c * m, y + 9 + r * m, n * m, m); c += n; }
}
function sheet(f, rows, page, skip, scale, rect) {
  const c = document.createElement('canvas'); c.width = Math.round(f.page[0] * scale); c.height = Math.round(f.page[1] * scale); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.textAlign = 'center';
  const out = { rect: rect || ((x, y, w, h) => { g.fillStyle = '#000'; g.fillRect(x * scale, y * scale, w * scale, h * scale); }), text: (v, x, y, size, w, { bold, color = '#000' } = {}) => { g.fillStyle = color; g.font = `${bold ? '700' : '400'} ${size * scale}px Arial, "Noto Sans", sans-serif`; let t = v; if (g.measureText(t).width > w * scale) { while (t && g.measureText(`${t}…`).width > w * scale) t = t.slice(0, -1); t = `${t.trim()}…`; } g.fillText(t, x * scale, y * scale); } };
  const n = perPage(f); for (let i = 0; i < n; i++) { const b = rows[page * n + i - skip]; if (b) label(f, b, out, f.left + (i % f.cols) * f.w, f.top + Math.floor(i / f.cols) * f.h); } return c;
}
export const preview = (f, rows, page = 0, skip = 0) => sheet(f, rows, page, skip, f.id === 'roll' ? 14 : 5).toDataURL('image/png');
export async function makePdf(f, rows, skip = 0, onProgress = () => {}) {
  const { jsPDF } = await import('jspdf'), pages = pagesOf(f, rows.length, skip), way = f.page[0] > f.page[1] ? 'landscape' : 'portrait', pdf = new jsPDF({ unit: 'mm', format: f.page, orientation: way, compress: true });
  for (let p = 0; p < pages; p++) { if (p) pdf.addPage(f.page, way); const list = [], c = sheet(f, rows, p, skip, 9, (...r) => list.push(r)); pdf.addImage(c.toDataURL('image/jpeg', 0.9), 'JPEG', 0, 0, f.page[0], f.page[1]); pdf.setFillColor(0, 0, 0); for (const r of list) pdf.rect(...r, 'F'); onProgress(Math.round(((p + 1) / pages) * 100)); if (p % 4 === 3) await new Promise(r => setTimeout(r)); }
  return pdf;
}
