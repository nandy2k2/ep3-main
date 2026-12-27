// Scholarship and concession grant letters, one A4 page for each student.
import { amountInWords } from './feesReceiptUtils';
import { css, day, esc } from './feeReceiptPrint';

const money = v => Number(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const letterValues = r => ({ ...r, award: r.rulename, amount: money(r.amount), amountinwords: amountInWords(r.amount), date: day(r.awarddate) });
export const fillLetter = (body, r) => { const v = letterValues(r); return String(body || '').replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k) => v[k] ?? ''); };
export function awardLettersHtml({ rows, institution: i = {}, letters }) {
  const row = (l, v) => (v ? `<div><span>${l}:</span> <b>${esc(v)}</b></div>` : '');
  const page = r => { const t = letters[r.kind]; return `<div class="page"><div class="head">${/^(https?:|data:image\/)/i.test(i.logolink || '') ? `<img src="${esc(i.logolink)}" alt="">` : ''}<div><h1>${esc(i.institutionname || t.title)}</h1>${i.address ? `<p>${esc(i.address)}</p>` : ''}</div></div>
<div class="title"><h2>${esc(t.title.toUpperCase())}</h2><div>Letter no: <b>${esc(r.awardno)}</b><br>Date: <b>${esc(day(r.awarddate))}</b></div></div>
<div class="who">${row('Student', r.student)}${row('Reg no', r.regno)}${row('Father’s name', r.fathername)}${row('Program', [r.program, r.programcode && r.programcode !== r.program && `(${r.programcode})`].filter(Boolean).join(' '))}${row('Academic year', r.academicyear)}${row('Semester', r.semester)}${row('Category', r.category)}</div>
<div class="letter">${esc(fillLetter(t.body, r))}</div><div class="grant"><div><span>${esc(r.kind)}</span><b>${esc(r.rulename)}</b></div>${r.feeitem ? `<div><span>Fee item</span><b>${esc(r.feeitem)}</b></div>` : ''}<div><span>Amount granted</span><b>₹ ${money(r.amount)}</b></div></div>
<div class="foot"><div>Computer generated letter</div><div class="sign">${esc(t.signatory)}</div></div></div>`; };
  return `<!doctype html><html><head><meta charset="utf-8"><title>Grant letters</title><style>${css}.page{page-break-after:always;break-after:page}.page:last-child{page-break-after:auto;break-after:auto}.letter{white-space:pre-wrap;font-size:14px;line-height:1.75;margin:24px 2px}.grant{display:flex;border:1px solid #99f6e4;background:#f0fdfa;border-radius:12px;overflow:hidden}.grant div{flex:1;padding:14px 16px;border-right:1px solid #99f6e4}.grant div:last-child{border:0}.grant span{display:block;color:#475569;font-size:11.5px;margin-bottom:4px}.grant b{font-size:15px;color:#0f766e;overflow-wrap:anywhere}</style></head><body>${rows.map(page).join('')}</body></html>`;
}
