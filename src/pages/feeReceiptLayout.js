// Fees receipt settings (menu Fees > Fees receipt settings) applied to a receipt: columns, headings and terms.
import COLUMNS from './feeReceiptColumns.json';

export { COLUMNS };
export const receiptNo = r => r?.receiptno || r?.transactionid || '';
const TYPE = Object.fromEntries(Object.entries(COLUMNS).map(([k, list]) => [k, new Map(list.map(c => [c[0], c[2]]))]));
export const isNumber = c => c.type === 'money' || c.type === 'number';
// Columns to print. `original` = the [key, heading] pairs this receipt has when nothing is configured; `hide` = switched off on the screen.
export function columnsOf(settings, kind, original, hide = []) {
  const saved = settings?.[kind], list = saved?.length ? saved.filter(c => c.show && TYPE[kind].has(c.key)) : original.map(([key, label]) => ({ key, label }));
  return list.filter(c => !hide.includes(c.key)).map(c => ({ key: c.key, label: c.label, type: TYPE[kind].get(c.key) }));
}
const money = n => Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const dated = v => { const d = new Date(v); return v && Number.isFinite(+d) ? new Date(+d + 330 * 60000).toISOString().slice(0, 10).split('-').reverse().join('/') : ''; };
export const cell = (c, item, i) => (c.type === 'index' ? String(i + 1) : c.type === 'money' ? money(item[c.key]) : c.type === 'number' ? String(item[c.key] ?? '') : c.type === 'date' ? dated(item[c.key]) : String(item[c.key] ?? ''));
// Where the total goes: under the paid column, or across the whole row when that column is hidden or comes first.
export function totalAt(cols, paid) { const i = cols.findIndex(c => c.key === paid); return i > 0 ? { before: i, after: cols.length - i - 1 } : null; }
const WEIGHT = { index: 5, text: 17, money: 14, number: 9, date: 12 };
export function widths(cols) { const w = cols.map(c => (c.key === 'feeitem' ? 24 : WEIGHT[c.type] || 14)), t = w.reduce((a, b) => a + b, 0); return w.map(x => `${(x / t * 100).toFixed(2)}%`); }

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const termsHtml = s => (s?.terms?.text ? `<div class="terms" style="margin-top:18px;border-top:1px solid #cbd5e1;padding-top:8px;font-size:11px;line-height:1.5;page-break-inside:auto">${s.terms.title ? `<b>${esc(s.terms.title)}</b>` : ''}<div style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(s.terms.text)}</div></div>` : '');
export function itemsHtml(cols, items, paid, total) {
  const n = c => (isNumber(c) ? ' class="n"' : ''), at = totalAt(cols, paid);
  return `<table><thead><tr>${cols.map(c => `<th${n(c)}>${esc(c.label)}</th>`).join('')}</tr></thead><tbody>${(items || []).map((x, i) => `<tr>${cols.map(c => `<td${n(c)}>${esc(cell(c, x, i))}</td>`).join('')}</tr>`).join('')}</tbody>
<tfoot><tr>${at ? `<td colspan="${at.before}" class="n">Total paid</td><td class="n">${money(total)}</td>${at.after ? `<td colspan="${at.after}"></td>` : ''}` : `<td colspan="${cols.length}" class="n">Total paid: ${money(total)}</td>`}</tr></tfoot></table>`;
}
