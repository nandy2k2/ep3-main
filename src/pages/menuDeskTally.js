// Daily collection report: pivot, head wise summary and the Tally import files.
const round = n => Math.round((Number(n) + Number.EPSILON) * 100) / 100 || 0, natural = (a, b) => String(a).localeCompare(String(b), undefined, { numeric: true });
// rows down, payment modes across. Every total is the sum of the same lines, so the grand total always agrees.
export function pivot(lines, by) {
  const modes = [...new Set(lines.map(l => l.paymode))].sort(natural), m = new Map(), foot = { total: 0, receipts: new Set(lines.map(l => l.receiptno)).size };
  for (const l of lines) { const name = l[by] || 'Not specified', r = m.get(name) || { _id: name, name, total: 0, seen: new Set() }, k = `m${modes.indexOf(l.paymode)}`; r[k] = round((r[k] || 0) + l.amount); r.total = round(r.total + l.amount); r.seen.add(l.receiptno); foot[k] = round((foot[k] || 0) + l.amount); foot.total = round(foot.total + l.amount); m.set(name, r); }
  return { modes, rows: [...m.values()].map(({ seen, ...r }) => ({ ...r, receipts: seen.size })).sort((a, b) => (by === 'date' ? natural(a.name, b.name) : b.total - a.total)), foot };
}
// Characters that XML does not allow would make Tally refuse the whole file.
// eslint-disable-next-line no-control-regex
const xml = v => String(v ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
const file = (report, company, body) => `<?xml version="1.0" encoding="UTF-8"?>\n<ENVELOPE><HEADER><TALLYREQUEST>Import Data</TALLYREQUEST></HEADER><BODY><IMPORTDATA><REQUESTDESC><REPORTNAME>${report}</REPORTNAME><STATICVARIABLES><SVCURRENTCOMPANY>${xml(company)}</SVCURRENTCOMPANY></STATICVARIABLES></REQUESTDESC><REQUESTDATA>\n${body}\n</REQUESTDATA></IMPORTDATA></BODY></ENVELOPE>\n`;
export const receiptsOf = lines => { const m = new Map(); for (const l of lines) { const k = `${l.receipt || ''}|${l.receiptno}`; if (!m.has(k)) m.set(k, []); m.get(k).push(l); } return [...m.values()]; };
// One Receipt voucher for each fee receipt: cash or bank is debited, the fee heads are credited.
export function tallyVouchers(lines, company, ledgers) {
  const entry = (name, amount, party) => `<ALLLEDGERENTRIES.LIST><LEDGERNAME>${xml(name)}</LEDGERNAME><ISDEEMEDPOSITIVE>${amount < 0 ? 'Yes' : 'No'}</ISDEEMEDPOSITIVE>${party ? '<ISPARTYLEDGER>Yes</ISPARTYLEDGER>' : ''}<AMOUNT>${amount.toFixed(2)}</AMOUNT></ALLLEDGERENTRIES.LIST>`;
  const all = receiptsOf(lines).map(list => { const heads = new Map(); for (const l of list) heads.set(l.feeitem, round((heads.get(l.feeitem) || 0) + l.amount)); const total = round([...heads.values()].reduce((a, b) => a + b, 0)); return { l: list[0], heads, total }; }), good = all.filter(v => v.total > 0);
  const body = good.map(({ l, heads, total }) => { const cash = ledgers[l.paymode] || l.paymode, note = [`Fees from ${l.student || '-'}`, l.regno && `reg no ${l.regno}`, l.reference && `reference ${l.reference}`].filter(Boolean).join(', '); return `<TALLYMESSAGE xmlns:UDF="TallyUDF"><VOUCHER VCHTYPE="Receipt" ACTION="Create" OBJVIEW="Accounting Voucher View"><DATE>${l.date.replace(/-/g, '')}</DATE><EFFECTIVEDATE>${l.date.replace(/-/g, '')}</EFFECTIVEDATE><VOUCHERTYPENAME>Receipt</VOUCHERTYPENAME><VOUCHERNUMBER>${xml(l.receiptno)}</VOUCHERNUMBER><PARTYLEDGERNAME>${xml(cash)}</PARTYLEDGERNAME><NARRATION>${xml(note)}</NARRATION>${[...heads].filter(([, a]) => a).map(([h, a]) => entry(h, a)).join('')}${entry(cash, -total, true)}</VOUCHER></TALLYMESSAGE>`; });
  return { text: file('Vouchers', company, body.join('\n')), count: good.length, skipped: all.length - good.length, total: round(good.reduce((t, v) => t + v.total, 0)) };
}
export function tallyLedgers(lines, company, ledgers) {
  const heads = [...new Set(lines.map(l => l.feeitem))].map(n => [n, 'Indirect Incomes']), modes = [...new Set(lines.map(l => l.paymode))].map(m => [ledgers[m] || m, /^cash$/i.test(m) ? 'Cash-in-Hand' : 'Bank Accounts']), seen = new Set(), all = [...modes, ...heads].filter(([n]) => !seen.has(n.toLowerCase()) && seen.add(n.toLowerCase()));
  return { text: file('All Masters', company, all.map(([n, parent]) => `<TALLYMESSAGE xmlns:UDF="TallyUDF"><LEDGER NAME="${xml(n)}" ACTION="Create"><NAME.LIST><NAME>${xml(n)}</NAME></NAME.LIST><PARENT>${parent}</PARENT><ISBILLWISEON>No</ISBILLWISEON></LEDGER></TALLYMESSAGE>`).join('\n')), count: all.length };
}
