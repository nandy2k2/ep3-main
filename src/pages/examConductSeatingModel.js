// Timetable and seat number popups of the Exam conduct dashboard: dates and times as typed or read from Excel, and the first checks.
// The server checks everything again (services/examConductSeating.js).
const T = v => String(v ?? '').trim(), pad = n => String(n).padStart(2, '0');
const real = (y, m, d) => { const t = new Date(Date.UTC(y, m - 1, d)); return y >= 2000 && y <= 2100 && t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? t.toISOString().slice(0, 10) : ''; };
export function toDate(v) { const t = T(v); let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(t); if (m) return real(+m[1], +m[2], +m[3]); m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(t); if (m) return real(+m[3], +m[2], +m[1]); return /^\d{5}$/.test(t) ? new Date(Date.UTC(1899, 11, 30) + Number(t) * 864e5).toISOString().slice(0, 10) : ''; }
export function toTime(v) {
  const t = T(v); if (/^0?\.\d+$/.test(t)) { const m = Math.round(Number(t) * 1440); return m < 1440 ? `${pad(Math.floor(m / 60))}:${pad(m % 60)}` : ''; }
  const m = /^(\d{1,2})(?:[:.](\d{2}))?(?::\d{2})?\s*([ap])?\.?\s*(?:m\.?)?$/i.exec(t); if (!m || (!m[2] && !m[3])) return ''; let h = Number(m[1]); const min = Number(m[2] || 0); if (min > 59 || h > 23 || (m[3] && (h < 1 || h > 12))) return '';
  if (m[3]) h = (h % 12) + (/p/i.test(m[3]) ? 12 : 0); return `${pad(h)}:${pad(min)}`;
}
export const clock = t => { if (!t) return ''; const h = Number(t.slice(0, 2)); return `${h % 12 || 12}:${t.slice(3)} ${h < 12 ? 'AM' : 'PM'}`; };
export const weekday = d => (d ? new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' }) : '');
export const entryOf = r => ({ date: r.date || '', start: r.start || '', end: r.end || '' });
export const changed = (r, v) => v.date !== (r.date || '') || v.start !== (r.start || '') || v.end !== (r.end || '');
export function entryErrors(v, r) {
  const e = {}; if (!v.date && !v.start && !v.end) return e; if (!v.date) e.date = 'Enter the exam date'; else if (r?.from && (v.date < r.from || v.date > r.to)) e.date = `Exam runs ${r.from.split('-').reverse().join('/')} to ${r.to.split('-').reverse().join('/')}`;
  if (!v.start) e.start = 'Enter the start time'; if (!v.end) e.end = 'Enter the end time'; else if (v.start && v.end <= v.start) e.end = 'Must be after the start'; return e;
}
export function planErrors(v) {
  const e = {}; if (!v.from) e.from = 'Enter the first date'; if (!v.to) e.to = 'Enter the last date'; else if (v.from && v.to < v.from) e.to = 'Must be on or after the first date'; if (!v.days.length) e.days = 'Choose at least one day';
  for (const [f, lo, hi] of [['gap', 0, 15], ['perday', 1, 4]]) { const n = Number(v[f]); if (T(v[f]) === '' || !Number.isInteger(n) || n < lo || n > hi) e[f] = `Enter ${lo} to ${hi}`; }
  v.slots.forEach((s, i) => { if (!s.start) e[`slots.${i}.start`] = 'Enter the start time'; if (!s.end) e[`slots.${i}.end`] = 'Enter the end time'; else if (s.start && s.end <= s.start) e[`slots.${i}.end`] = 'Must be after the start'; if (v.slots.some((o, j) => j < i && o.start && o.start === s.start && o.end === s.end)) e[`slots.${i}.start`] = 'This time is repeated'; }); return e;
}
export const seatValue = v => T(v).replace(/\s+/g, ' ').toUpperCase();
// Same number twice, or characters that cannot be used. rows: everyone in the popup; values: what is typed now.
export function seatErrors(rows, values) {
  const e = {}, owner = new Map(); for (const r of rows) { const s = seatValue(values[r.key] ?? r.seatno); if (!s) continue; if (values[r.key] !== undefined && !/^[A-Z0-9][A-Z0-9 ./_-]{0,29}$/.test(s)) { e[r.key] = 'Use letters, numbers, - _ . / only'; continue; } const k = `${r.examcode}|${r.programcode && r.coursecode ? `${r.programcode}|${r.semester}` : ''}|${r.coursecode}|${s}`, o = owner.get(k); if (o) { if (values[r.key] !== undefined) e[r.key] = `Also given to ${o.student}`; if (values[o.key] !== undefined) e[o.key] ||= `Also given to ${r.student}`; } else owner.set(k, r); } return e;
}
export const cleanSeat = v => ({ ...(/^\d{1,9}$/.test(T(v.start)) && Number(v.start) > 0 ? {} : { start: 'Enter a number from 1' }), ...(/^([1-9]|10)$/.test(T(v.digits)) ? {} : { digits: 'Enter 1 to 10' }), ...(!T(v.prefix) || /^[A-Za-z0-9][A-Za-z0-9 ./_-]{0,11}$/.test(T(v.prefix)) ? {} : { prefix: 'At most 12 letters, numbers, - _ . /' }) });
// Reads the first sheet. columns: {field: heading}. Cells keep the value Excel stores; CSV cells stay as typed.
export async function readSheet(file, columns, required) {
  if (!/\.(xlsx|xls|csv)$/i.test(file.name)) throw Error('Choose an Excel file (.xlsx, .xls or .csv)'); if (file.size > 10 * 1024 * 1024) throw Error('The file is larger than 10 MB');
  const XLSX = await import('xlsx'), book = XLSX.read(new Uint8Array(await file.arrayBuffer()), { type: 'array', raw: /\.csv$/i.test(file.name) }), plain = v => T(v).toLowerCase().replace(/[^a-z0-9]/g, ''), map = Object.fromEntries(Object.entries(columns).map(([f, h]) => [plain(h), f])), seen = new Set();
  const rows = XLSX.utils.sheet_to_json(book.Sheets[book.SheetNames[0]], { defval: '', blankrows: true }).map((r, i) => { const o = { rowNumber: i + 2 }; for (const [h, v] of Object.entries(r)) { const f = map[plain(h)]; if (f) { seen.add(f); o[f] = T(v); } } return o; }).filter(o => Object.entries(o).some(([k, v]) => k !== 'rowNumber' && v));
  if (!rows.length) throw Error('The first sheet has no rows'); const missing = required.filter(f => !seen.has(f)); if (missing.length) throw Error(`These columns are missing: ${missing.map(f => columns[f]).join(', ')}. Download the list first and fill it in.`); return rows;
}
