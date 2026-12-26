// Exam conduct dashboard > Seating allotment: room layouts and seats on the screen. The server checks everything again.
export const SIDE = 40, MOST = 1000, SEAT = 'S', CLOSED = 'X', GAP = 'G';
const T = v => String(v ?? '').trim(), k = v => T(v).toLowerCase();
export const natural = (a, b) => T(a).localeCompare(T(b), undefined, { numeric: true, sensitivity: 'base' });
export const letter = n => (n < 26 ? String.fromCharCode(65 + n) : letter(Math.floor(n / 26) - 1) + letter(n % 26));
// Every place of the room with its seat name. A seat not in use keeps its name, so the others do not change.
export const placesOf = layout => layout.cells.map((line, r) => { let n = 0; return [...line].map((t, c) => ({ t, r, c, seat: t === GAP ? '' : `${letter(r)}${++n}` })); });
export const seatsOf = layout => placesOf(layout).flat().filter(p => p.t === SEAT);
export const count = layout => layout.cells.reduce((n, l) => n + [...l].filter(t => t === SEAT).length, 0);
const made = (cells, door) => ({ rows: cells.length, columns: cells[0]?.length || 0, cells, door });
// Rows of equal length with a walkway after every few seats.
export function draw({ rows, seats, group, door = 'right' }) { let line = ''; for (let i = 0; i < seats; i++) line += (i && group && i % group === 0 ? GAP : '') + SEAT; return made(Array(rows).fill(line), door); }
export function sizeErrors({ rows, seats, group }) {
  const e = {}, whole = v => /^\d+$/.test(T(v)), r = Number(rows), s = Number(seats), g = Number(group || 0); if (!whole(rows) || r < 1 || r > SIDE) e.rows = `1 to ${SIDE}`; if (!whole(seats) || s < 1 || s > SIDE) e.seats = `1 to ${SIDE}`; if (T(group) && !whole(group)) e.group = 'Enter a number';
  if (!Object.keys(e).length) { if (s + (g ? Math.ceil(s / g) - 1 : 0) > SIDE) e.seats = `Seats and walkways together: at most ${SIDE} in a row`; else if (r * s > MOST) e.rows = `At most ${MOST} seats in a room`; } return e;
}
export const paint = (layout, places, tool) => { const cells = [...layout.cells]; let hit = false; for (const [r, c] of places) if (cells[r]?.[c] && cells[r][c] !== tool) { cells[r] = cells[r].slice(0, c) + tool + cells[r].slice(c + 1); hit = true; } return hit ? { ...layout, cells } : layout; };
export const addRow = l => (l.cells.length < SIDE ? made([...l.cells, l.cells[l.cells.length - 1]], l.door) : l);
export const dropRow = (l, r) => (l.cells.length > 1 ? made(l.cells.filter((_, i) => i !== r), l.door) : l);
export const addColumn = (l, c, tool) => (l.columns < SIDE ? made(l.cells.map(x => x.slice(0, c) + tool + x.slice(c)), l.door) : l);
export const dropColumn = (l, c) => (l.columns > 1 ? made(l.cells.map(x => x.slice(0, c) + x.slice(c + 1)), l.door) : l);
export const sameLayout = (a, b) => a.door === b.door && a.cells.join('/') === b.cells.join('/');
export function roomErrors(v) { const e = {}; for (const [f, l] of [['campus', 'Choose the building'], ['floor', 'Choose the floor'], ['room', 'Enter the room number']]) if (!T(v[f])) e[f === 'campus' ? 'building' : f] = l; if (T(v.blockno).length > 60) e.blockno = 'Use at most 60 characters'; const n = count(v.layout); if (!n) e.layout = 'The room needs at least one seat'; else if (n > MOST) e.layout = `A room can have at most ${MOST} seats`; return e; }

/* ---------- seating ---------- */
export const PALETTE = ['#2563eb', '#ea580c', '#059669', '#9333ea', '#db2777', '#0891b2', '#a16207', '#4f46e5', '#dc2626', '#4d7c0f'];
export const coursesOf = students => { const m = new Map(); for (const s of students) { const id = k(s.coursecode); if (!m.has(id)) m.set(id, { id, coursecode: s.coursecode, course: s.course, n: 0 }); m.get(id).n++; } return [...m.values()].sort((a, b) => natural(a.coursecode, b.coursecode)).map((c, i) => ({ ...c, color: PALETTE[i % PALETTE.length] })); };
const minutes = t => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
export const overlaps = (a, b) => a.key === b.key || (a.date === b.date && (a.start && b.start ? minutes(a.start) < minutes(b.end) && minutes(b.start) < minutes(a.end) : k(a.slot) === k(b.slot)));
// Who sits where at one time: seats of the students on this screen and of other exams.
export function occupied(students, taken, sittings, now) { const near = new Set(sittings.filter(s => overlaps(s, now)).map(s => s.key)), m = new Map(), put = (room, seat, x) => { if (!room) return; if (!m.has(room)) m.set(room, new Map()); m.get(room).set(seat, x); }; for (const t of taken) if (t.sitting === now.key) put(t.room, t.seat, { other: true, ...t }); for (const s of students) if (near.has(s.sitting)) put(s.room, s.seat, s.sitting === now.key ? s : { other: true, regno: s.regno, coursecode: s.coursecode }); return m; }
export const freeIn = (room, used, every = 1) => { const by = used.get(room.id); return placesOf(room.layout).flat().filter(p => p.t === SEAT && !by?.has(p.seat) && (every === 1 || (p.r + Number(p.seat.replace(/^\D+/, ''))) % 2 === 1)); };
// Rooms to start with: those in use, then more until everyone fits.
export function suggest(rooms, used, need, every) { const out = [], ready = rooms.filter(r => r.ready); let left = need; for (const r of [...ready.filter(x => used.has(x.id)), ...ready.filter(x => !used.has(x.id))]) { if (left <= 0) break; const n = freeIn(r, used, every).length; if (n) { out.push(r.id); left -= n; } } return out; }
export const neighbours = (room, used, seat) => { const p = seatsOf(room.layout).find(x => x.seat === seat), at = new Map(seatsOf(room.layout).map(x => [`${x.r},${x.c}`, x.seat])), by = used.get(room.id); return !p ? [] : [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([r, c]) => by?.get(at.get(`${p.r + r},${p.c + c}`))).filter(Boolean); };

const LEVELS = [/^(lower )?basement|^sub/i, /^(lower )?ground|^g$|^g\+?0|^0$/i, /^(first|1st|1|i)( floor)?$/i, /^(second|2nd|2|ii)( floor)?$/i, /^(third|3rd|3|iii)( floor)?$/i, /^(fourth|4th|4|iv)( floor)?$/i, /^(fifth|5th|5|v)( floor)?$/i];
export const floorRank = f => { const i = LEVELS.findIndex(x => x.test(T(f))); return i < 0 ? LEVELS.length : i; };
// The boxes above a room's drawing show its real size.
export const sizeOf = l => { if (!l?.cells?.length) return { rows: '6', seats: '6', group: '2' }; const row = l.cells[0], groups = row.split(/G+/).filter(Boolean); return { rows: String(l.cells.length), seats: String(row.replace(/G/g, '').length), group: String(groups.length > 1 ? groups[0].length : 0) }; };
