// Vehicle requisitions and room bookings: the checks shown while typing. The server repeats all of them
// (services/bookingRules.js). Times are India time as text, YYYY-MM-DDTHH:mm; the end is not included.
import { ApartmentOutlined, DirectionsCarOutlined, MeetingRoomOutlined } from '@mui/icons-material';
const t = v => String(v ?? '').trim();
export const KIND = {
  vehicle: { root: '/api/v2/vehicle-requisition', group: 'Transport new', icon: DirectionsCarOutlined, color: '#0f766e', hero: 'linear-gradient(120deg, #134e4a, #0f766e 50%, #2563eb)', title: 'Vehicle requisition booking', subtitle: 'Choose the time, see which vehicles are free and send your request for approval.', one: 'vehicle', many: 'vehicles', upload: 'bk-vehicle', what: 'vehicle requisition', approvals: 'Vehicle requisition approvals', workflow: 'Vehicle requisition workflow' },
  room: { root: '/api/v2/room-booking', group: 'Estate management', icon: MeetingRoomOutlined, color: '#4f46e5', hero: 'linear-gradient(120deg, #312e81, #4f46e5 50%, #0891b2)', title: 'Classroom and meeting room booking', subtitle: 'Choose the time, see which rooms are free and send your request for approval.', one: 'room', many: 'rooms', upload: 'bk-room', what: 'room booking', approvals: 'Room booking approvals', workflow: 'Room booking workflow' }
};
export const TYPE_ICON = { Vehicle: DirectionsCarOutlined, Classroom: ApartmentOutlined, 'Meeting room': MeetingRoomOutlined };
export const TONE = { Pending: '#b45309', Approved: '#059669', Rejected: '#dc2626', Cancelled: '#64748b' };
export const SOURCE = { Approved: '#4f46e5', Pending: '#b45309', Timetable: '#0891b2', 'Meeting room booking': '#7c3aed' };
export const toneOf = e => (e.source === 'Booking' ? SOURCE[e.status] : SOURCE[e.source]) || '#64748b';
export const nowIndia = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 16);
export const addDays = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
export const emptyPeriod = () => ({ fromdate: nowIndia().slice(0, 10), todate: nowIndia().slice(0, 10), fromtime: '', totime: '', wholeday: false });
export function periodErrors(p, now = nowIndia()) {
  const e = {}, today = now.slice(0, 10); if (!p.fromdate) e.fromdate = 'Choose the from date'; if (!p.todate) e.todate = 'Choose the to date'; if (!p.wholeday) { if (!p.fromtime) e.fromtime = 'Choose the from time'; if (!p.totime) e.totime = 'Choose the to time'; }
  if (p.fromdate && p.fromdate < today) e.fromdate = 'This date has already passed'; else if (p.fromdate && p.todate) { if (p.todate < p.fromdate) e.todate = 'The to date is before the from date'; else if (addDays(p.fromdate, 31) <= p.todate) e.todate = 'Book at most 31 days at a time'; else if (addDays(today, 366) < p.fromdate) e.fromdate = 'Book at most one year ahead'; else if (!p.wholeday && p.fromtime && p.totime) { if (p.fromdate === p.todate && p.totime <= p.fromtime) e.totime = 'The to time must be after the from time'; else if (`${p.fromdate}T${p.fromtime}` < now) e.fromtime = 'This time has already passed'; } } return e;
}
export function bookingErrors(kind, v, resource, now) {
  const e = periodErrors(v, now), n = Number(t(v.participants)); if (!resource) e.resourceid = 'Choose one'; if (t(v.reason).length < 3) e.reason = 'Enter the reason'; else if (t(v.reason).length > 300) e.reason = 'Use at most 300 letters';
  if (!t(v.participants) || !Number.isInteger(n) || n < 1) e.participants = 'Enter the number of people'; else if (resource?.capacity > 0 && n > resource.capacity) e.participants = `${resource.name} has only ${resource.capacity} seats`;
  if (t(v.phone) && !/^\+?[\d\s()-]{6,20}$/.test(t(v.phone))) e.phone = 'Enter a valid phone number'; for (const f of ['specialrequests', 'remarks']) if (t(v[f]).length > 500) e[f] = 'Use at most 500 letters';
  if (kind === 'vehicle') { if (!t(v.pickup)) e.pickup = 'Enter where the trip starts'; if (!t(v.destination)) e.destination = 'Enter the destination'; } return e;
}
export const rangeOf = p => (Object.keys(periodErrors(p)).length ? null : p.wholeday ? { startat: `${p.fromdate}T00:00`, endat: `${addDays(p.todate, 1)}T00:00` } : { startat: `${p.fromdate}T${p.fromtime}`, endat: `${p.todate}T${p.totime}` });
export const overlaps = (a, b) => a.startat < b.endat && b.startat < a.endat;
// The days one booking touches, with its times on each day.
export function daysOf(e) { const out = []; for (let d = e.startat.slice(0, 10); `${d}T00:00` < e.endat && out.length < 70; d = addDays(d, 1)) out.push({ day: d, from: e.startat > `${d}T00:00` ? e.startat.slice(11) : '00:00', to: e.endat < `${addDays(d, 1)}T00:00` ? e.endat.slice(11) : '24:00' }); return out; }
export const byDay = rows => { const m = new Map(); for (const e of rows) for (const x of daysOf(e)) m.set(x.day, [...(m.get(x.day) || []), { ...e, ...x }]); for (const l of m.values()) l.sort((a, b) => a.from.localeCompare(b.from)); return m; };
