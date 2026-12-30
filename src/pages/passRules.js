// Pass marks of a marks structure. A component is checked only when Yes is chosen for it. Same rules as the server (services/pharmacyMarks.js).
const n = v => Number(v) || 0, blank = v => v == null || String(v).trim() === '', two = v => Math.round((Number(v) + Number.EPSILON) * 100) / 100 === Number(v);
export const tracked = c => !!c.trackpass && n(c.fullmarks) > 0;
const wrong = (v, full) => (blank(v) || !(Number(v) > 0) ? 'Enter the pass marks' : Number(v) > n(full) ? `At most ${n(full)}` : !two(v) ? 'At most 2 decimals' : '');
// Messages by field: `${component key}.passmarks`, passmarks and failany.
export function passErrors(d, keyOf = c => c.key) {
  const e = {};
  for (const c of d.components) if (tracked(c)) { const m = wrong(c.passmarks, c.fullmarks), cap = c.remedial?.maxmarks; if (m) e[`${keyOf(c)}.passmarks`] = m; else if (!blank(cap) && n(cap) < n(c.passmarks)) e[`${keyOf(c)}.passmarks`] = `Remedial max marks is only ${n(cap)}`; }
  if (d.trackpass) { const m = wrong(d.passmarks, d.scaledfullmarks); if (m) e.passmarks = m; }
  if (d.failany && !d.components.some(tracked)) e.failany = 'Choose Yes for pass marks in at least one component';
  return e;
}
const marks = v => (blank(v) ? null : Number(v));
export const passBody = x => ({ trackpass: !!x.trackpass, passmarks: x.trackpass ? marks(x.passmarks) : null });
export const partBody = c => passBody({ ...c, trackpass: tracked(c) });
// One sentence for cards and details. Empty when pass marks are not used.
export function passText(s) {
  const parts = (s.components || []).filter(tracked).map(c => `${c.name || c.code} ${c.passmarks}`);
  return [s.trackpass ? `Overall ${s.passmarks} of ${s.scaledfullmarks}` : '', ...parts].filter(Boolean).join(', ') + (s.failany && parts.length ? '. Fail if failed overall or in any component' : '');
}
export const RESULT_COLOR = { Pass: '#059669', Fail: '#dc2626', Pending: '#d97706' };
export const hasPass = rows => rows.some(r => r.result || (r.components || []).some(c => c.result));
// Pass and fail numbers of each component, for the results screen.
export function passCounts(rows) {
  const out = new Map(); for (const r of rows) for (const c of r.components || []) if (c.result) { const k = c.name || c.code, x = out.get(k) || { name: k, Pass: 0, Fail: 0, Pending: 0 }; x[c.result]++; out.set(k, x); }
  return [...out.values()];
}
