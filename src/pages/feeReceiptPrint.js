// Counter fee receipt as one A4 page: the same HTML is shown in the popup, printed and saved as PDF.
import { amountInWords } from './feesReceiptUtils';
import { columnsOf, itemsHtml, receiptNo, termsHtml } from './feeReceiptLayout';

export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const day = v => { const d = new Date(v); return v && Number.isFinite(+d) ? new Date(+d + 330 * 60000).toISOString().slice(0, 10).split('-').reverse().join('/') : ''; };
const MODE = { PG: 'Payment gateway (QR)' };
const ORIGINAL = [['sl', '#'], ['feegroup', 'Fee group'], ['feeitem', 'Fee item'], ['amount', 'Amount (₹)'], ['previousbalance', 'Balance before (₹)'], ['paidamount', 'Paid (₹)'], ['newbalance', 'Balance now (₹)']];
export const css = `@page{size:A4;margin:12mm}*{box-sizing:border-box}body{margin:0;padding:0;font-family:Arial,Helvetica,sans-serif;color:#0f172a;font-size:12.5px;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{position:relative;padding:4px;overflow:hidden}.head{display:flex;gap:16px;align-items:center;border-bottom:3px solid #0f766e;padding-bottom:12px}.head img{height:64px;max-width:120px;object-fit:contain}.head h1{font-size:20px;margin:0;color:#0f172a}.head p{margin:4px 0 0;color:#475569}
.title{display:flex;justify-content:space-between;align-items:flex-end;margin:14px 0 10px}.title h2{margin:0;font-size:17px;color:#0f766e;letter-spacing:.04em}.title div{text-align:right;color:#475569}.title b{color:#0f172a}
.who{display:grid;grid-template-columns:1fr 1fr;gap:5px 24px;background:#f1f5f9;border-radius:10px;padding:12px 14px}.who span{color:#64748b}.who div{overflow-wrap:anywhere}.who .wide{grid-column:1/-1}
table{width:100%;border-collapse:collapse;margin-top:14px}th{background:#0f766e;color:#fff;text-align:left;padding:8px;font-size:11.5px}td{padding:8px;border-bottom:1px solid #e2e8f0;overflow-wrap:anywhere}.n{text-align:right;white-space:nowrap}tfoot td{font-weight:700;font-size:14px;background:#f0fdfa;border-bottom:0}
.words{margin-top:12px;font-weight:700}.pay{margin-top:12px;border:1px solid #cbd5e1;border-radius:10px;padding:10px 14px;display:grid;grid-template-columns:1fr 1fr;gap:5px 24px}.pay span{color:#64748b}.pay div{overflow-wrap:anywhere}
.note{margin-top:12px;color:#475569;white-space:pre-wrap}.foot{display:flex;justify-content:space-between;align-items:flex-end;margin-top:52px;color:#64748b;font-size:11px}.sign{border-top:1px solid #0f172a;padding-top:5px;color:#0f172a;min-width:180px;text-align:center}
.hold{border:2px solid #b45309;color:#92400e;background:#fffbeb;border-radius:10px;padding:8px 12px;margin-top:12px;margin-bottom:12px;font-weight:700}
.void{border:2px solid #b91c1c;color:#b91c1c;border-radius:10px;padding:8px 12px;margin-top:12px;font-weight:700}`;
export function receiptHtml({ receipt: r, institution = {}, note = '', settings, duplicate }, { group = true, address = true, semester = true } = {}) {
  const line = (l, v, wide) => (v ? `<div${wide ? ' class="wide"' : ''}><span>${l}:</span> <b>${esc(v)}</b></div>` : '');
  const logo = /^(https?:|data:image\/)/i.test(institution?.logolink || '') ? `<img src="${esc(institution.logolink)}" alt="">` : '';
  const body = `<div class="page"><div class="head">${logo}<div><h1>${esc(institution?.institutionname || 'Fee receipt')}</h1>${institution?.address ? `<p>${esc(institution.address)}</p>` : ''}</div></div>
<div class="title"><h2>${esc((r.heading || 'Fee receipt').toUpperCase())}</h2><div>Receipt no: <b>${esc(receiptNo(r))}</b><br>Date: <b>${esc(day(r.paiddate))}</b></div></div>
${r.pendingcheque ? '<div class="hold">CHEQUE RECEIVED. Subject to realisation: this receipt is valid only after the cheque is cleared by the bank.</div>' : ''}
${duplicate ? `<div class="void">DUPLICATE RECEIPT, copy ${esc(duplicate.copy)}. Issued on ${esc(day(duplicate.date))}${duplicate.by ? ` by ${esc(duplicate.by)}` : ''}</div>` : ''}
${r.cancelled ? `<div class="void">CANCELLED${r.cancelreason ? `: ${esc(r.cancelreason)}` : ''}</div>` : ''}
<div class="who">${line('Student', r.student)}${line('Application no', r.applicationno)}${line('Reg no', r.regno)}${line('Program', [r.program, r.programcode && r.programcode !== r.program && `(${r.programcode})`].filter(Boolean).join(' '))}${line('Academic year', r.academicyear)}${settings?.admissionyear ? line(settings.admissionyear, r.admissionyear) : ''}${semester ? line('Semester', r.semester) : ''}${line('Section', r.section)}${line('Phone', r.phone)}${line('Email', r.email)}${address ? line('Address', r.address, true) : ''}</div>
${itemsHtml(columnsOf(settings, 'counter', ORIGINAL, group ? [] : ['feegroup']), r.items, 'paidamount', r.totalpaid)}
<div class="words">${esc(amountInWords(r.totalpaid))}</div>
<div class="pay">${line('Payment mode', MODE[r.paymode] || r.paymode)}${line('Reference no', r.referenceNumber || r.chequenumber)}${r.pendingcheque ? `${line('Cheque no', r.chequenumber)}${line('Bank', r.bankname)}${line('Cheque date', day(r.chequedate))}` : ''}${line('Collected by', r.collectedbyname)}${line('Details', r.paydetails)}${line('Remarks', r.transactionremarks || r.remarks)}</div>
${note ? `<div class="note">${esc(note)}</div>` : ''}
<div class="foot"><div>Computer generated receipt</div><div class="sign">Authorised signatory</div></div>${termsHtml(settings)}</div>`;
  return `<!doctype html><html><head><meta charset="utf-8"><title>Receipt ${esc(receiptNo(r))}</title><style>${css}</style></head><body>${body}</body></html>`;
}
export const receiptFile = r => `Receipt-${[r.regno, receiptNo(r)].filter(Boolean).join('-').replace(/[^\w-]+/g, '-')}.pdf`;
