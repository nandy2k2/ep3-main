// PDF, QR and verification-link helpers shared by Generate MCA marksheet 2 and the public verification page.
import React from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import { MarksheetDocument, PAGE_H, PAGE_W } from './McaMarksheet2Layout';

// Public verification link on whatever domain the app is served from, so a deployed server uses its own domain.
export function verifyUrlFor({ colid, regno, hash }, origin = window.location.origin) {
  if (!hash) return '';
  const params = new URLSearchParams({ colid: String(colid ?? ''), regno: String(regno ?? ''), hash: String(hash) });
  return `${origin}/verify-mca-marksheet?${params.toString()}`;
}

export const makeQr = url => (url ? QRCode.toDataURL(url, { errorCorrectionLevel: 'M', margin: 0, width: 220, color: { dark: '#1f2a44', light: '#ffffff' } }) : Promise.resolve(''));

const waitForImages = async root => {
  const images = [...root.querySelectorAll('img')];
  await Promise.all(images.map(img => (img.complete ? null : new Promise(done => { const t = setTimeout(done, 8000); img.onload = img.onerror = () => { clearTimeout(t); done(); }; }))));
  if (document.fonts?.ready) await document.fonts.ready;
};

// Renders the marksheet off-screen, captures each A4 page and makes the QR clickable in the PDF.
export async function renderMarksheetPdf(data, settings, scheme, { qr = '', verifyUrl = '' } = {}) {
  const host = document.createElement('div');
  host.style.cssText = `position:fixed;left:-${PAGE_W * 2}px;top:0;width:${PAGE_W}px;pointer-events:none;`;
  document.body.appendChild(host);
  const root = createRoot(host);
  try {
    flushSync(() => root.render(<MarksheetDocument data={data} settings={settings} scheme={scheme} qr={qr} forPdf />));
    await waitForImages(host);
    const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });
    const pages = [...host.querySelectorAll('[data-ms2-page]')], mm = 210 / PAGE_W;
    for (let i = 0; i < pages.length; i++) {
      const canvas = await html2canvas(pages[i], { scale: 2, useCORS: true, backgroundColor: '#ffffff', width: PAGE_W, height: PAGE_H, windowWidth: PAGE_W, logging: false });
      if (i) pdf.addPage();
      pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
      const tile = verifyUrl && pages[i].querySelector('[data-ms2-qr]');
      if (tile) {
        const p = pages[i].getBoundingClientRect(), r = tile.getBoundingClientRect();
        pdf.link((r.left - p.left) * mm, (r.top - p.top) * mm, r.width * mm, r.height * mm, { url: verifyUrl });
      }
    }
    return new Uint8Array(pdf.output('arraybuffer'));
  } finally {
    root.unmount();
    host.remove();
  }
}

export const saveBlob = (bytes, name, type) => {
  const url = URL.createObjectURL(new Blob([bytes], { type })), a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
};
