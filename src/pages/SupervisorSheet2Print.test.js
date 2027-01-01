import { groupNotes, roomsWithoutBlock, withBlocks } from './sheetFlow';
import { supervisorGroups, supervisorMarkup } from './SupervisorSheet2Print';
const row = { _id: 'abcdef012345678901234567', seatno: '1001', shortbarcode: '12345678', blockno: '7', examroom: '101', examdate: '2026-10-23', examslot: '10:00 - 12:00', section: 'A' };
const data = { institution: { institutionname: 'Master Institution', address: 'Master address' }, exam: { examname: 'Theory exam', examcode: 'E1' }, course: { program: 'Pharmacy', programcode: 'P1', course: 'Chemistry', coursecode: 'C1' }, rows: [row] };
const draw = (n, field) => new DOMParser().parseFromString(supervisorMarkup({ ...data, rows: Array.from({ length: n }, (_, i) => ({ ...row, seatno: String(i + 1) })) }, field), 'text/html');
const perPage = doc => [...doc.querySelectorAll('.ss-attendance')].map(t => t.querySelectorAll('tbody tr').length);
test('a few more than thirty students stay on one page, with one back page', () => {
  for (const [n, pages] of [[1, [30]], [30, [30]], [32, [32]], [35, [35]]]) { const doc = draw(n); expect(perPage(doc)).toEqual(pages); expect(doc.querySelectorAll('.ss-page')).toHaveLength(2); }
});
test('a long list runs on to the next page: numbers continue, signatures and the back page come once', () => {
  for (const n of [36, 60, 75, 130]) {
    const doc = draw(n), ids = [...doc.querySelectorAll('.ss-id')].map(c => c.textContent); expect(ids).toEqual(Array.from({ length: n }, (_, i) => String(i + 1)));
    expect([...doc.querySelectorAll('.ss-attendance tbody tr')].map(r => r.cells[0].textContent)).toEqual(ids);
    expect(perPage(doc).slice(0, -1).every((c, i) => c === (i ? 39 : 34))).toBe(true);
    expect(doc.querySelectorAll('.ss-signatures')).toHaveLength(1); expect(doc.querySelectorAll('.ss-stickers')).toHaveLength(1); expect(doc.querySelectorAll('.ss-attendance thead')).toHaveLength(perPage(doc).length); expect(doc.querySelectorAll('.ss-head')).toHaveLength(1);
  }
});
test('long identifiers take two lines, so fewer fit on a page', () => {
  const rows = Array.from({ length: 35 }, (_, i) => ({ ...row, regno: `ENROLL/2026/PHARM/${1000 + i}` })), doc = new DOMParser().parseFromString(supervisorMarkup({ ...data, rows }, 'regno'), 'text/html');
  expect(perPage(doc)).toHaveLength(2); expect(doc.querySelectorAll('.ss-id')).toHaveLength(35);
});
test('groups different rooms and slots separately', () => {
  expect(supervisorGroups([row, { ...row, examroom: '102' }, { ...row, examslot: 'PM' }])).toHaveLength(3);
});
test('autonomous heading is below institution name and supplementary columns are wider', () => {
  const doc = new DOMParser().parseFromString(supervisorMarkup(data), 'text/html');
  expect(doc.querySelector('.ss-brand h2').nextElementSibling.textContent).toBe('(An Autonomous Institution)');
  const cols = doc.querySelectorAll('.ss-attendance col');
  expect(Array.from(cols).slice(3, 8).every(col => col.style.width === '11.6%')).toBe(true);
  expect(cols[1].style.width).toBe('12%');
  expect(cols[8].style.width).toBe('12%');
  expect(Array.from(cols).reduce((sum, col) => sum + parseFloat(col.style.width), 0)).toBeCloseTo(100);
});
test('regno selection prints enrollment number with the requested column heading', () => {
  const doc = new DOMParser().parseFromString(supervisorMarkup({ ...data, rows: [{ ...row, regno: 'ENROLL-2026-001' }] }, 'regno'), 'text/html');
  expect(doc.querySelector('.ss-id').textContent).toBe('ENROLL-2026-001');
  expect(doc.querySelector('.ss-attendance thead').textContent).toContain('Enrollment no');
  expect(doc.querySelector('.ss-attendance thead').textContent).not.toContain('Seat No.');
});
test('uses the chosen identifier and dynamic institution, exam and block data', () => {
  for (const [field, value] of [['seatno', '1001'], ['_id', row._id], ['shortbarcode', '12345678']]) {
    const doc = new DOMParser().parseFromString(supervisorMarkup(data, field), 'text/html');
    expect(doc.querySelector('.ss-id').textContent).toBe(value);
    expect(doc.body.textContent).toContain('Master Institution');
    expect(doc.body.textContent).toContain('Theory exam');
    expect(doc.body.textContent).toContain('Block No.: 7');
  }
});
test('escapes data and does not fabricate missing seat numbers', () => {
  const markup = supervisorMarkup({ ...data, institution: { institutionname: '<script>bad</script>' }, rows: [{ ...row, seatno: '' }] });
  expect(markup).not.toContain('<script>');
  const doc = new DOMParser().parseFromString(markup, 'text/html');
  expect(doc.querySelector('.ss-id').textContent).toBe('');
});
test('a room with mixed sections, batches and blank blocks is one sheet of 30', () => {
  const rows = Array.from({ length: 30 }, (_, i) => ({ ...row, seatno: `Seat ${i + 1}`, examroom: i % 7 ? 'Central Hall - 4' : ' central hall -  4', section: i < 15 ? 'A' : i < 20 ? 'B' : '', blockno: i < 15 ? '4' : '', campus: i % 2 ? 'Main' : '', examdate: i % 2 ? '2027-01-04T00:00:00.000Z' : '2027-01-03T18:30:00.000Z' }));
  const doc = new DOMParser().parseFromString(supervisorMarkup({ ...data, rows }), 'text/html');
  expect(doc.querySelectorAll('.ss-page')).toHaveLength(2); expect([...doc.querySelectorAll('.ss-id')].map(c => c.textContent)).toEqual(rows.map(r => r.seatno));
  expect(doc.body.textContent).toContain('Section: A, B'); expect(doc.body.textContent).toContain('Block No.: 4'); expect(doc.body.textContent).toContain('04/01/2027'); expect(groupNotes(rows)).toEqual([]);
});
test('the user chooses one running list or a separate sheet when anything is different', () => {
  const rows = [row, { ...row, blockno: '8' }, { ...row, section: '' }, { ...row, examroom: '', blockno: '' }], pages = lists => new DOMParser().parseFromString(supervisorMarkup({ ...data, rows }, 'seatno', lists), 'text/html').querySelectorAll('.ss-head').length;
  expect([pages(), pages('one'), pages('split')]).toEqual([2, 2, 4]); expect(groupNotes(rows)).toEqual([expect.stringContaining('1 student has no exam room')]);
  expect(groupNotes(rows, 'split')[1]).toBe('101 prints as 3 sheets because of different section (A, blank) and block number (7, 8). Choose One running list to print them together.');
  expect(supervisorGroups([{ ...row, campus: 'North' }, { ...row, campus: 'South' }])).toHaveLength(2);
});
test('a blank block number comes from the room, never over the one on the exam roll', () => {
  const r = x => ({ building: 'Main', examroom: 'Hall - 4', campus: '', blockno: '', ...x }), rooms = [{ campus: 'North', building: 'main ', room: 'hall -4', blockno: 'B4' }, { campus: 'North', building: 'Main', room: 'Hall 9', blockno: '' }];
  expect(withBlocks([r(), r({ blockno: '7' }), r({ examroom: 'Hall 9' }), r({ campus: 'South' }), r({ examroom: '' })], rooms).map(x => x.blockno)).toEqual(['B4', '7', '', '', '']);
  expect(withBlocks([r()], [...rooms, { campus: 'South', building: 'Main', room: 'Hall - 4', blockno: 'S4' }])[0].blockno).toBe('');
  expect(roomsWithoutBlock([r(), r(), r({ examroom: 'Hall 9' }), r({ blockno: '1' }), r({ examroom: '' })]).map(x => [x.room, x.rows.length])).toEqual([['Hall - 4', 2], ['Hall 9', 1]]);
});
