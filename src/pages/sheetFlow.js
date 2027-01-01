// Spreads the rows of one printed sheet over A4 pages: a page is filled before the next one starts, and the closing part
// (signatures, totals) follows the last row. Sizes are in mm. Long values that need more lines take more space.
const WIDE = /[A-Z@%&_mwMW]/, chars = s => [...String(s ?? '')].reduce((t, c) => t + (WIDE.test(c) ? 0.72 : 0.56), 0);
// Lines a value needs in a cell of `width` px at a font size of `font` px.
export const linesOf = (value, width, font) => Math.max(1, Math.ceil(chars(value) * font / width));
// size: { row, tight, height(row, base) }, room: { only, first, middle, last } = free height for rows on a page that is
// the only one, the first, one in between, or the last. Returns [{ rows, offset, tight, first, last }].
export function flowPages(rows, { row, tight, height }, room) {
  const sum = (list, base) => list.reduce((t, r) => t + height(r, base), 0), one = base => sum(rows, base) <= room.only + 0.001;
  // A few names more than usual stay on one page with slightly lower rows.
  if (one(row) || one(tight)) return [{ rows, offset: 0, tight: !one(row), first: true, last: true }];
  const pages = []; let i = 0;
  while (i < rows.length) {
    const first = !pages.length, rest = rows.slice(i);
    if (!first && sum(rest, row) <= room.last + 0.001) { pages.push({ rows: rest, offset: i, first, last: true }); break; }
    let n = 0, used = 0; while (n < rest.length - 1 && used + height(rest[n], row) <= (first ? room.first : room.middle) + 0.001) used += height(rest[n++], row);
    n = Math.max(1, n); pages.push({ rows: rest.slice(0, n), offset: i, first, last: false }); i += n;
  }
  return pages;
}

const plain = v => String(v ?? '').trim().replace(/\s+/g, ' '), key = v => plain(v).toLowerCase().replace(/\s*-\s*/g, '-');
// The same exam day can be stored as midnight here or as midnight UTC: both are one day.
export const examDay = v => { const d = v ? new Date(v) : null; return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' }) : plain(v); };
const bySeat = (a, b) => String(a.examseatno || a.seatno || a.regno || '').localeCompare(String(b.examseatno || b.seatno || b.regno || ''), undefined, { numeric: true });
// How the students of a room are put on supervisor sheets. The user chooses this when printing.
export const LISTS = [['one', 'One running list for the room', 'All students of the room together, even if section, block or campus is different'], ['split', 'Separate sheet when anything is different', 'A new sheet for each different section, block number or campus, also when it is blank']];
const roomKey = r => [examDay(r.examdate), r.examslot, r.building, r.examroom].map(key).join('|');
// 'one': one list for each room at one date and time; only rooms of the same name in two campuses stay apart.
// 'split': also a new list for every different section, block number or campus.
export function roomGroups(rows, lists = 'one') {
  const rooms = new Map();
  for (const r of rows) { const k = roomKey(r); if (!rooms.has(k)) rooms.set(k, []); rooms.get(k).push(r); }
  return [...rooms.values()].flatMap(list => {
    const campuses = [...new Set(list.map(r => key(r.campus)).filter(Boolean))], parts = new Map();
    for (const r of list) { const k = lists === 'split' ? [r.campus, r.blockno, r.section].map(key).join('|') : campuses.length > 1 ? key(r.campus) : ''; if (!parts.has(k)) parts.set(k, []); parts.get(k).push(r); }
    return [...parts.values()].map(l => l.sort(bySeat));
  });
}
const values = (list, f) => [...new Map(list.map(r => [key(r[f]), plain(r[f])]).filter(([k]) => k)).values()];
// What the heading shows when the students of one list do not all have the same value.
export const shownOf = (list, f, max = 4) => { const all = values(list, f); return all.length > max ? `${all.slice(0, max).join(', ')} +${all.length - max}` : all.join(', '); };
// Plain reasons for lists the user may not expect: no room, or more than one list for a room.
export function groupNotes(rows, how = 'one') {
  const notes = [], without = rows.filter(r => !key(r.examroom)).length, rooms = new Map();
  if (without) notes.push(`${without} ${without === 1 ? 'student has' : 'students have'} no exam room, so they print on a separate sheet. Allot a seat, or remove the entry if it is a duplicate.`);
  for (const l of roomGroups(rows, how)) { const k = roomKey(l[0]); if (!rooms.has(k)) rooms.set(k, []); rooms.get(k).push(l); }
  for (const lists of rooms.values()) if (lists.length > 1 && key(lists[0][0].examroom)) {
    const shown = f => [...new Set(lists.map(l => shownOf(l, f) || 'blank'))], why = [['section', 'section'], ['blockno', 'block number'], ['campus', 'campus']].map(([f, l]) => [l, shown(f)]).filter(([l, v]) => v.length > 1 && (how === 'split' || l === 'campus')).map(([l, v]) => `${l} (${v.join(', ')})`).join(' and ');
    notes.push(`${plain(lists[0][0].examroom)} prints as ${lists.length} sheets because of different ${why}.${how === 'split' ? ' Choose One running list to print them together.' : ''}`);
  }
  return notes;
}

// Block numbers: the one on the student's exam roll entry, and if that is blank the one of the room in Exam rooms.
export function withBlocks(rows, rooms = []) {
  const at = r => [r.building, r.examroom ?? r.room].map(key).join('|'), master = new Map();
  for (const r of rooms) if (key(r.blockno)) { if (!master.has(at(r))) master.set(at(r), []); master.get(at(r)).push(r); }
  return rows.map(r => {
    if (key(r.blockno) || !key(r.examroom)) return r;
    const all = master.get(at(r)) || [], same = key(r.campus) ? all.filter(x => !key(x.campus) || key(x.campus) === key(r.campus)) : all, found = [...new Set(same.map(x => plain(x.blockno)))];
    return found.length === 1 ? { ...r, blockno: found[0] } : r;
  });
}
// Rooms whose students still have no block number: [{ id, room, building, rows }].
export function roomsWithoutBlock(rows) {
  const m = new Map();
  for (const r of rows) if (!key(r.blockno) && key(r.examroom)) { const id = [r.campus, r.building, r.examroom].map(key).join('|'); if (!m.has(id)) m.set(id, { id, room: plain(r.examroom), building: plain(r.building), rows: [] }); m.get(id).rows.push(r); }
  return [...m.values()].sort((a, b) => a.room.localeCompare(b.room, undefined, { numeric: true }));
}
