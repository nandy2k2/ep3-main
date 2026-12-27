// Fees reports (Fees dashboard admin): the report list, field labels, columns, formats, Excel and print output.
import * as XLSX from 'xlsx';
import { inr, fmt } from './feesDashboardApi';

export const NONE = 'Not specified';
// Chart colours checked for colour-blind separation and contrast on white.
export const SERIES = { paid: ['Paid', '#0d9488'], concession: ['Concession', '#7c3aed'], balance: ['Balance', '#e11d48'], amount: ['Amount', '#2563eb'], inledger: ['In ledger', '#2563eb'], notinledger: ['Not in ledger', '#ea580c'], netamount: ['Net collection', '#0d9488'], total: ['Net collection', '#0d9488'] };
export const LABEL = { rulename: 'Name', toprogramcode: 'New program', toacademicyear: 'New academic year', createdbyname: 'Done by',
  misctype: 'Collected from', bankname: 'Bank', state: 'Status',
  inledger: 'In ledger', notinledger: 'Not in ledger', pending: 'Pending', source: 'Found in', students: 'Students',
  academicyear: 'Academic year', admissionyear: 'Admission year', institution: 'Institution', department: 'Department', program: 'Program', programcode: 'Program code', programname: 'Program name', level: 'Level', regulation: 'Regulation', major: 'Major', minor: 'Minor',
  semester: 'Semester', section: 'Section', student: 'Student', regno: 'Reg no', rollno: 'Roll no', user: 'Entered by (email)', name: 'Entered by', feegroup: 'Fee group', feecategory: 'Fee category', feeitem: 'Fee item', feeeitem: 'Fee item', feetype: 'Fee type',
  feebook: 'Fee book', cashbook: 'Cash book', refundable: 'Refundable', status: 'Status', paymode: 'Payment mode', type: 'Type', installment: 'Installment', amount: 'Amount', paid: 'Paid', concession: 'Concession', balance: 'Balance', count: 'Entries',
  classdate: 'Entry date', duedate: 'Due date', paiddate: 'Paid date', refunddate: 'Refund date', comments: 'Comments', doclink: 'Document link', feeid: 'Fee ID', paydetails: 'Payment details', feecounter: 'Fee counter',
  Latefinedue: 'Late fine due', Latefinepaid: 'Late fine paid', refundamount: 'Refund amount', refundedamount: 'Refunded amount', refundmode: 'Refund mode', refundrefno: 'Refund ref no', refundcomments: 'Refund comments', cash: 'Cash', upi: 'UPI', cheque: 'Cheque', card: 'Card', pg: 'Payment gateway', neft: 'NEFT',
  paymentreference: 'Payment reference', onlinepaymentrefno: 'Online ref no', gatewayrefno: 'Gateway ref no', gateway: 'Gateway', gatewaytype: 'Gateway type', paymentstatus: 'Payment status', transactiondescription: 'Description', days: 'Days overdue', receipts: 'Receipts',
  category: 'Category', quota: 'Quota', gender: 'Gender', feestructure: 'Fee structure', netamount: 'Net amount', totalpaid: 'Receipt amount', collectedbyname: 'Collected by', receiptstatus: 'Receipt status'
};
export const MONEY = ['inledger', 'notinledger', 'pending', 'amount', 'paid', 'concession', 'balance', 'Latefinedue', 'Latefinepaid', 'refundamount', 'refundedamount', 'cash', 'upi', 'cheque', 'card', 'pg', 'neft', 'netamount', 'totalpaid', 'total'];
export const DATES = ['classdate', 'duedate', 'paiddate', 'refunddate', 'chequedate'];
const LEDGER_MORE = ['admissionyear', 'institution', 'feecategory', 'feetype', 'feebook', 'cashbook', 'regulation', 'major', 'minor', 'refundable', 'status', 'paymode', 'type', 'installment', 'student', 'regno', 'name', 'user'];
const LEDGER = ['academicyear', 'programcode', 'semester', 'feegroup', 'feeitem'];
const PAYMENT = ['paymentreference', 'onlinepaymentrefno', 'gatewayrefno', 'gateway', 'gatewaytype', 'paymentstatus', 'transactiondescription'];
const DAILY_MORE = ['programcode', 'academicyear', 'semestername', 'student', 'regno', 'admissiontype', 'feecategory', 'feegroup', 'feeitem', 'regulation', 'admissionyear', 'gender', 'category', 'quota', 'transactionid', 'bankname', 'bookmastername', 'source', 'originalmode'];

export const GROUPS = [
  ['ledger', 'Student ledger', 'Every fee entry of every student: view, correct and adjust.', '#4f46e5'],
  ['collection', 'Fee collection', 'What was paid, when, by whom and how.', '#0d9488'],
  ['dues', 'Dues', 'What is still to come in.', '#e11d48'],
  ['setup', 'Fee configuration', 'What each program is meant to charge.', '#c2410c']
];
/* metrics: series drawn in charts; dates: '' none, 'optional', 'needed'; useyear: starts with the year in the header. */
export const REPORTS = [
  { key: 'master', group: 'ledger', title: 'Student ledger master', text: 'All ledger entries in one list. Add, edit, upload from Excel and delete many at once.', screen: 'master' },
  { key: 'crud', group: 'ledger', title: 'Student ledger CRUD', text: 'Pick a student, then add, edit or delete that student’s fee entries.', screen: 'crud' },
  { key: 'adjust', group: 'ledger', title: 'Student ledger adjustment', text: 'Give or change a concession with a reason, and print the student’s ledger.', screen: 'adjust' },
  { key: 'analytics', group: 'ledger', title: 'Student ledger analytics', text: 'Charged, paid, concession and balance by fee group, item, program, year and semester.', source: 'ledger', primary: LEDGER, more: LEDGER_MORE, useyear: true, metrics: ['paid', 'concession', 'balance'],
    columns: ['academicyear', 'program', 'regulation', 'semester', 'student', 'regno', 'feegroup', 'feeitem', 'feecategory', 'feebook', 'cashbook', 'status', 'amount', 'paid', 'concession', 'balance', 'duedate', 'paiddate'] },
  { key: 'pivot', group: 'collection', title: 'Fees pivot 2', text: 'Group paid entries by any fields you choose, in your order.', source: 'ledger', primary: LEDGER, more: LEDGER_MORE, dates: 'optional', month: true, pivot: true },
  { key: 'paidanalytics', group: 'collection', title: 'Paid date ledger analytics', text: 'Ledger totals for a paid date period, with a daily trend.', source: 'ledger', primary: LEDGER, more: LEDGER_MORE, dates: 'optional', month: true, metrics: ['paid', 'concession', 'balance'],
    columns: ['paiddate', 'student', 'regno', 'program', 'semester', 'academicyear', 'regulation', 'feegroup', 'feeitem', 'feecategory', 'feebook', 'cashbook', 'paymode', 'status', 'amount', 'paid', 'concession', 'balance'] },
  { key: 'paid', group: 'collection', title: 'Fees paid report 2', text: 'Every paid entry with its payment mode, reference and gateway details.', source: 'ledger', primary: LEDGER, more: LEDGER_MORE, dates: 'optional', month: true, metrics: ['paid'],
    columns: ['paiddate', 'student', 'regno', 'program', 'programcode', 'semester', 'academicyear', 'feegroup', 'feecategory', 'feeitem', 'paymode', 'amount', 'paid', 'concession', 'balance', ...PAYMENT, 'feebook', 'cashbook', 'admissionyear', 'regulation', 'major', 'minor', 'refundable', 'status', 'type', 'installment', 'name', 'user'] },
  { key: 'daily-student', group: 'collection', title: 'Daily fee collection student wise report', text: 'One row per receipt: student, receipt number, mode, bank and collector.', daily: true, dates: 'needed', month: true, primary: ['program', 'paymode', 'collectedbyname', 'institution'], more: DAILY_MORE, metrics: ['netamount'] },
  { key: 'daily-user', group: 'collection', title: 'Daily fee collection user wise summary', text: 'What each collector took in, split by payment mode.', daily: true, dates: 'needed', month: true, primary: ['collectedbyname', 'paymode', 'program', 'institution'], more: DAILY_MORE, metrics: ['netamount'] },
  { key: 'programwise', group: 'collection', title: 'Programwise fees report', text: 'Fees by department and program, for the programs given to you in Programwise access.', source: 'ledger', access: true, primary: LEDGER, more: LEDGER_MORE, dates: 'optional', useyear: true, metrics: ['paid', 'concession', 'balance'],
    columns: ['department', 'program', 'programcode', 'student', 'regno', 'academicyear', 'semester', 'feegroup', 'feecategory', 'feeitem', 'amount', 'paid', 'concession', 'balance', 'paiddate', 'duedate', 'paymode', 'status'] },
  { key: 'partial', group: 'dues', title: 'Partial fee paid report', text: 'Students who paid part of a fee and still owe the rest.', source: 'ledger', primary: LEDGER, more: LEDGER_MORE, dates: 'optional', useyear: true, people: true, metrics: ['paid', 'concession', 'balance'],
    columns: ['student', 'regno', 'program', 'semester', 'academicyear', 'feegroup', 'feecategory', 'feeitem', 'amount', 'paid', 'concession', 'balance', 'duedate', 'paiddate', 'paymode', 'institution', 'feeid', ...PAYMENT, 'feebook', 'cashbook', 'status', 'installment'] },
  { key: 'pending', group: 'dues', title: 'Pending fees 3', text: 'Fees past their due date, by student. Choose year, program, semester and fee item.', source: 'ledger', primary: ['academicyear', 'programcode', 'semester', 'feeitem'], required: ['academicyear', 'programcode', 'semester', 'feeitem'], more: ['feegroup', ...LEDGER_MORE], useyear: true, people: true, metrics: ['balance'],
    columns: ['student', 'regno', 'rollno', 'program', 'semester', 'academicyear', 'feegroup', 'feecategory', 'feeitem', 'duedate', 'days', 'amount', 'paid', 'concession', 'balance', 'status', 'paymode'] },
  { key: 'feesmodel', group: 'setup', title: 'Fees model report', text: 'The fee configuration of every program, by fee group, book and category.', source: 'fees', primary: ['academicyear', 'programcode', 'feecategory', 'feegroup', 'feeeitem'], more: ['program', 'semester', 'feebook', 'cashbook', 'regulation', 'major', 'minor', 'refundable'], useyear: true, metrics: ['amount'],
    columns: ['academicyear', 'programcode', 'program', 'regulation', 'major', 'minor', 'feegroup', 'feeeitem', 'feebook', 'cashbook', 'semester', 'feecategory', 'quota', 'amount', 'status', 'feestructure'] },
  { key: 'feeitem', group: 'setup', title: 'Fees item report', text: 'What each semester costs, fee item by fee item.', source: 'fees', primary: ['academicyear', 'programcode', 'feecategory', 'feegroup', 'feeeitem'], more: ['program', 'semester', 'refundable'], useyear: true, metrics: ['amount'],
    columns: ['semester', 'feegroup', 'feeeitem', 'feecategory', 'programcode', 'program', 'amount'] }
];
export const reportOf = key => REPORTS.find(r => r.key === key);
export const PIVOT_FIELDS = ['academicyear', 'admissionyear', 'student', 'regno', 'programcode', 'regulation', 'major', 'minor', 'semester', 'feebook', 'cashbook', 'feegroup', 'feeitem', 'feecategory', 'feetype', 'refundable', 'status', 'paymode', 'type', 'installment'];

/* ---------- formats ---------- */
export const labelOf = f => LABEL[f] || f;
export const dayOf = v => { if (!v) return ''; const d = new Date(v); return Number.isFinite(+d) ? new Date(+d + 330 * 60000).toISOString().slice(0, 10) : ''; };
export const showDay = v => { const d = dayOf(v); return d ? `${d.slice(8)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : ''; };
export const compact = n => { const v = Math.abs(Number(n) || 0), s = n < 0 ? '-' : ''; return v >= 1e7 ? `${s}₹${(v / 1e7).toFixed(2)} Cr` : v >= 1e5 ? `${s}₹${(v / 1e5).toFixed(2)} L` : inr(Math.round(n || 0)); };
export const show = (f, v, money = MONEY) => (money.includes(f) ? inr(v) : DATES.includes(f) && v ? showDay(v) || String(v) : v ?? '');
export function period(name, today) {
  const y = +today.slice(0, 4), m = +today.slice(5, 7), iso = (a, b, c) => new Date(Date.UTC(a, b, c)).toISOString().slice(0, 10);
  if (name === 'Today') return [today, today];
  if (name === 'This month') return [`${today.slice(0, 7)}-01`, today];
  if (name === 'Last month') return [iso(y, m - 2, 1), iso(y, m - 1, 0)];
  if (name === 'This financial year') return [`${m >= 4 ? y : y - 1}-04-01`, today];
  return ['', ''];
}
export const PERIODS = ['Today', 'This month', 'Last month', 'This financial year'];

/* ---------- Excel and print ---------- */
// sections: [{ title, columns: [[field, label]], rows, money? }]
const plain = (f, v, money) => ((money || MONEY).includes(f) ? Number(v || 0) : DATES.includes(f) ? dayOf(v) || v || '' : v ?? '');
export const sheetRows = s => s.rows.map(r => Object.fromEntries(s.columns.map(([f, l]) => [l, plain(f, r[f], s.money)])));
export function saveExcel(name, sections) {
  const book = XLSX.utils.book_new(), used = new Set();
  sections.forEach((s, i) => {
    const sheet = XLSX.utils.json_to_sheet(sheetRows(s), { header: s.columns.map(c => c[1]) }); sheet['!cols'] = s.columns.map(([, l]) => ({ wch: Math.max(12, l.length + 3) }));
    let title = s.title.replace(/[\\/?*[\]:]/g, ' ').slice(0, 28); if (used.has(title.toLowerCase())) title = `${title.slice(0, 25)} ${i + 1}`; used.add(title.toLowerCase());
    XLSX.utils.book_append_sheet(book, sheet, title);
  });
  XLSX.writeFile(book, `${name.replace(/[^\w-]+/g, '-')}.xlsx`);
}
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const PRINT_ROWS = 2000;
const PRINT_COLS = 15;
// A page fits about 15 columns: empty ones are left out first, then the last ones (Excel has them all).
const printCols = s => { if (!s.detail) return s.columns; const rows = s.rows.slice(0, PRINT_ROWS), used = s.columns.filter(([f]) => rows.some(r => r[f] !== undefined && r[f] !== null && r[f] !== '')); return used.length <= PRINT_COLS ? used : used.slice(0, PRINT_COLS); };
export function printHtml({ institution = {}, title, subtitle = '', totals = [], sections, by = '' }) {
  const logo = /^https?:\/\//i.test(institution.logolink || '') ? `<img src="${esc(institution.logolink)}" alt="">` : '';
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>
@page{size:A4 landscape;margin:10mm}*{box-sizing:border-box}body{font:11px/1.4 Inter,"Segoe UI",Arial,sans-serif;color:#0f172a;margin:0;padding:14px}
header{display:flex;gap:14px;align-items:center;border-bottom:2px solid #0f766e;padding-bottom:10px}header img{height:52px;max-width:120px;object-fit:contain}h1{font-size:18px;margin:0}header p{margin:2px 0 0;color:#475569}
h2{font-size:15px;margin:14px 0 2px}.sub{color:#475569}.totals{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}.totals div{border:1px solid #cbd5e1;border-radius:8px;padding:6px 12px}.totals b{display:block;font-size:14px}
h3{font-size:12px;margin:14px 0 4px}table{width:100%;border-collapse:collapse}th{background:#f1f5f9;text-align:left}th,td{border:1px solid #cbd5e1;padding:4px 6px;vertical-align:top;overflow-wrap:anywhere}th{overflow-wrap:normal!important}.n{text-align:right;white-space:nowrap}.w{white-space:nowrap}.sum td{font-weight:700;background:#f8fafc}thead{display:table-header-group}tr{break-inside:avoid}
.sign{display:flex;justify-content:space-between;margin-top:46px;break-inside:avoid}.sign span{border-top:1px solid #0f172a;padding-top:4px;min-width:150px;text-align:center}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}</style></head><body>
<header>${logo}<div><h1>${esc(institution.institutionname || '')}</h1><p>${esc(institution.address || '')}</p></div></header>
<h2>${esc(title)}</h2><div class="sub">${esc(subtitle)}</div><div class="totals">${totals.map(([l, v]) => `<div>${esc(l)}<b>${esc(v)}</b></div>`).join('')}</div>
${sections.map(all => { const s = { ...all, columns: printCols(all) }, money = s.money || MONEY, num = f => money.includes(f) || ['count', 'days', 'receipts', 'students'].includes(f), cls = f => (num(f) ? 'n' : DATES.includes(f) || ['status', 'regno', 'academicyear'].includes(f) ? 'w' : ''); return `<h3>${esc(s.title)}</h3><table><thead><tr>${s.columns.map(([f, l]) => `<th class="${num(f) ? 'n' : ''}">${esc(l)}</th>`).join('')}</tr></thead><tbody>${s.rows.slice(0, PRINT_ROWS).map(r => `<tr${r.isTotal ? ' class="sum"' : ''}>${s.columns.map(([f]) => `<td class="${cls(f)}">${esc(show(f, r[f], money))}</td>`).join('')}</tr>`).join('')}</tbody></table>${all.detail && all.columns.length > s.columns.length ? '<p>Empty and extra columns are left out here. Excel has every column.</p>' : ''}${s.rows.length > PRINT_ROWS ? `<p>Only the first ${fmt(PRINT_ROWS)} of ${fmt(s.rows.length)} rows are printed. Use Excel for all of them.</p>` : ''}`; }).join('')}
<div class="sign"><span>Prepared by${by ? `<br>${esc(by)}` : ''}</span><span>Checked by</span><span>Approved by</span></div></body></html>`;
}

/* ---------- ledger entry form and Excel template ---------- */
export const ENTRY_SECTIONS = [
  ['Student', ['academicyear', 'semester', 'programcode', 'program', 'regulation', 'admissionyear', 'institution', 'major', 'minor']],
  ['Fee', ['feegroup', 'feeitem', 'feecategory', 'feetype', 'installment', 'feebook', 'cashbook', 'type', 'refundable', 'feeid']],
  ['Amounts', ['amount', 'paid', 'concession', 'Latefinedue', 'Latefinepaid']],
  ['Dates and payment', ['classdate', 'duedate', 'paiddate', 'paymode', 'paydetails', 'feecounter', 'status', 'comments']],
  ['Payment split and refund', ['cash', 'upi', 'cheque', 'card', 'pg', 'neft', 'refundamount', 'refundedamount', 'refundmode', 'refundrefno', 'refunddate', 'refundcomments', 'doclink', 'name', 'user']]
];
export const ENTRY_FIELDS = ['student', 'regno', ...ENTRY_SECTIONS.flatMap(s => s[1])];
export const ENTRY_REQUIRED = ['academicyear', 'student', 'regno', 'feegroup', 'feeitem', 'amount'];
const TEMPLATE = ['regno', 'student', 'academicyear', 'semester', 'programcode', 'feegroup', 'feeitem', 'feecategory', 'installment', 'amount', 'paid', 'concession', 'duedate', 'paiddate', 'paymode', 'paydetails', 'feebook', 'cashbook', 'refundable', 'status', 'comments'];
const SAMPLE = [['SAMPLE001', 'Asha Rao', '2026-27', '1', 'BBA', 'Tuition', 'Tuition fee', 'General', '1', 50000, 20000, 0, '2026-08-31', '2026-07-15', 'UPI', 'UPI ref 1234', 'Main', 'Main', 'No', 'Active', 'First installment'],
  ['SAMPLE002', 'Ravi Kumar', '2026-27', '1', 'BBA', 'Exam', 'Exam fee', 'SC', '', 2500, 0, 500, '2026-10-31', '', '', '', 'Main', 'Main', 'No', 'Active', '']];
export function ledgerTemplate() {
  const book = XLSX.utils.book_new(), extra = ENTRY_FIELDS.filter(f => !TEMPLATE.includes(f));
  const sheet = XLSX.utils.aoa_to_sheet([[...TEMPLATE, ...extra].map(f => `${labelOf(f)}${ENTRY_REQUIRED.includes(f) ? ' *' : ''}`), ...SAMPLE]); sheet['!cols'] = [...TEMPLATE, ...extra].map(() => ({ wch: 17 }));
  XLSX.utils.book_append_sheet(book, sheet, 'Ledger entries');
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([['Replace the two sample rows with your own. Rows whose reg no starts with SAMPLE are refused.'], ['Columns marked * must be filled.'], ['Dates: YYYY-MM-DD or DD/MM/YYYY.'], ['Balance is worked out as amount - paid - concession.'], ['A paid amount needs a paid date.'], ['Up to 2,000 rows in one file.']]), 'How to fill');
  return book;
}
const byLabel = Object.fromEntries(ENTRY_FIELDS.flatMap(f => [[f.toLowerCase(), f], [labelOf(f).toLowerCase(), f]]));
export function readLedgerSheet(book) {
  const sheet = book.Sheets[book.SheetNames[0]], rows = XLSX.utils.sheet_to_json(sheet, { defval: '', raw: true });
  return rows.map(r => Object.fromEntries(Object.entries(r).map(([k, v]) => [byLabel[String(k).replace(/\*/g, '').trim().toLowerCase()], v instanceof Date ? dayOf(v) : v]).filter(([k, v]) => k && v !== '')));
}
// Quick checks before saving; the server repeats them.
export function entryErrors(v, isNew) {
  const e = {}, n = f => Number(v[f] || 0);
  for (const f of ENTRY_REQUIRED) if (!String(v[f] ?? '').trim()) e[f] = `Enter ${labelOf(f).toLowerCase()}`;
  if (isNew && v.academicyear && !/^\d{4}(-\d{2,4})?$/.test(v.academicyear.trim())) e.academicyear = 'Use a year like 2026-27';
  for (const f of MONEY) if (v[f] !== undefined && v[f] !== '' && !(Number(v[f]) >= 0)) e[f] = 'Enter 0 or more';
  if (isNew && !e.amount && !(n('amount') > 0)) e.amount = 'Enter an amount above 0';
  if (!e.amount && !e.paid && !e.concession && Math.round((n('paid') + n('concession')) * 100) > Math.round(n('amount') * 100)) e.paid = 'Paid and concession are more than the amount';
  if (n('paid') > 0 && !v.paiddate) e.paiddate = 'Enter the paid date';
  if (v.doclink && !/^https?:\/\//i.test(v.doclink)) e.doclink = 'Must start with http:// or https://';
  return e;
}
