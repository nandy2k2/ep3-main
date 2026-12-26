// Print and PDF of ready-made A4 sheets (admit cards, roll lists, supervisor sheets). They keep their fixed official colours.
const wait = (doc, ms) => Promise.race([Promise.all([...doc.images].map(img => (img.complete ? null : new Promise(done => { img.onload = done; img.onerror = done; })))), new Promise(done => { setTimeout(done, ms); })]);
const hidden = size => { const frame = document.createElement('iframe'); Object.assign(frame.style, { position: 'fixed', left: '-10000px', top: '0', border: '0', ...size }); document.body.appendChild(frame); return frame; };
export const sheetDoc = (title, css, body) => `<!doctype html><html><head><meta charset="utf-8"><title>${title.replace(/[<>&]/g, ' ')}</title><style>${css}</style></head><body>${body}</body></html>`;
export async function printSheets(html) {
  const frame = hidden({ width: '0', height: '0' }), doc = frame.contentWindow.document; doc.open(); doc.write(html); doc.close(); await wait(doc, 30000);
  setTimeout(() => { frame.contentWindow.focus(); frame.contentWindow.print(); setTimeout(() => frame.remove(), 60000); }, 250);
}
// One PDF page for each sheet, at its real size. Returns how many pictures could not be loaded.
export async function pdfSheets(html, selector, file, { landscape = false, onPage } = {}) {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas'), import('jspdf')]), W = landscape ? 297 : 210, H = landscape ? 210 : 297, frame = hidden({ width: landscape ? '1123px' : '794px', height: '1123px' });
  try {
    const doc = frame.contentWindow.document; doc.open(); doc.write(html.replace(/<img /g, '<img crossorigin="anonymous" ')); doc.close(); await wait(doc, 20000);
    let missing = 0; for (const img of doc.images) if (!img.naturalWidth) { missing++; img.style.visibility = 'hidden'; }
    const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: landscape ? 'landscape' : 'portrait' }), sheets = [...doc.querySelectorAll(selector)]; if (!sheets.length) throw new Error('There is nothing to print');
    for (let i = 0; i < sheets.length; i++) {
      const el = sheets[i], canvas = await html2canvas(el, { scale: 2, useCORS: true, backgroundColor: '#ffffff', logging: false }); let w = Math.min(W, (el.offsetWidth * 25.4) / 96), h = (canvas.height * w) / canvas.width; if (h > H) { w *= H / h; h = H; }
      if (i) pdf.addPage(); pdf.addImage(canvas.toDataURL('image/jpeg', 0.9), 'JPEG', (W - w) / 2, h > H - 4 ? 0 : Math.min(5, H - h), w, h); onPage?.(i + 1, sheets.length);
    }
    pdf.save(file); return { missing };
  } finally { frame.remove(); }
}
export function saveBase64(data, file) { const bytes = Uint8Array.from(atob(data), c => c.charCodeAt(0)), url = URL.createObjectURL(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })), a = document.createElement('a'); a.href = url; a.download = file; a.click(); setTimeout(() => URL.revokeObjectURL(url), 30000); }
export const fileName = s => s.replace(/[^\w -]+/g, ' ').replace(/\s+/g, ' ').trim();
