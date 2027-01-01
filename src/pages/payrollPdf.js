// PDFs made on the server: payslips and Form 16. Opens in a new tab or is saved as a file.
import ep1 from '../api/ep1';
import global1 from './global1';

export async function loadPdf(url, { params, body } = {}) {
  const config = { headers: { Authorization: `Bearer ${global1.token}` }, params, responseType: 'blob' };
  try { const r = body ? await ep1.post(url, body, config) : await ep1.get(url, config); return { blob: r.data, name: /filename="([^"]+)"/.exec(r.headers?.['content-disposition'] || '')?.[1] || '' }; }
  catch (e) {
    // The error of a file request also comes as a file, so its text is read here.
    if (e?.response?.data?.text) try { const data = JSON.parse(await e.response.data.text()); throw Object.assign(Error(data.message), { response: { status: e.response.status, data } }); } catch (x) { if (x.response) throw x; }
    throw e;
  }
}
const later = url => setTimeout(() => window.URL.revokeObjectURL(url), 60000);
export function keep(blob, name) { const url = window.URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); later(url); }
export const savePdf = async (url, options, name) => { const f = await loadPdf(url, options); keep(f.blob, name || f.name || 'document.pdf'); };
export async function viewPdf(url, options) {
  // The tab opens on the click itself, otherwise the browser blocks it.
  const tab = window.open('', '_blank'); try { const f = await loadPdf(url, options); if (!tab) { keep(f.blob, f.name || 'document.pdf'); return; } const link = window.URL.createObjectURL(f.blob); tab.location = link; later(link); } catch (e) { tab?.close(); throw e; }
}
