import { supervisor3Groups, supervisor3Markup } from './SupervisorSheet3Print';
const row = { seatno: '2001', shortbarcode: '12345678', coursecode: 'AEC125', examdate: '2026-04-13', examslot: '11:30 AM - 12:30 PM', examroom: '1', blockno: '1', regno: 'REG1' };
const data = { institution: { institutionname: 'Institution', address: 'Campus' }, exam: { examname: 'ESE APRIL' }, rows: [row] };
test('3 prints the ten-column sample with stored barcode answer numbers', () => {
  const doc = new DOMParser().parseFromString(supervisor3Markup(data), 'text/html');
  expect(doc.querySelectorAll('tbody tr td')).toHaveLength(10);
  expect(doc.querySelector('tbody tr').textContent).toContain('12345678');
  expect(doc.querySelector('tbody tr').textContent).toContain('AEC125');
  expect(doc.body.textContent).toContain('Jr. Supervisor Report');
  expect(doc.body.textContent).toContain('Total Used Supplementary');
});
test('one running list for each room and block, with the totals once at the end', () => {
  const draw = n => new DOMParser().parseFromString(supervisor3Markup({ ...data, rows: Array.from({ length: n }, (_, i) => ({ ...row, seatno: String(2001 + i), section: i % 2 ? 'A' : 'B' })) }), 'text/html');
  for (const x of [{ blockno: '2' }, { section: 'B' }]) { expect(supervisor3Groups([row, { ...row, ...x }])).toHaveLength(1); expect(supervisor3Groups([row, { ...row, ...x }], 'split')).toHaveLength(2); }
  for (const [n, pages] of [[37, 1], [40, 1], [41, 2], [75, 2], [130, 3]]) {
    const doc = draw(n); expect(doc.querySelectorAll('.s3-page')).toHaveLength(pages); expect(doc.querySelectorAll('footer')).toHaveLength(1); expect(doc.querySelectorAll('thead')).toHaveLength(pages);
    expect([...doc.querySelectorAll('tbody tr')].map(r => r.cells[0].textContent)).toEqual(Array.from({ length: n }, (_, i) => String(2001 + i)));
  }
});
test('regno identifier uses Enrollment no and safely escapes input', () => {
  const html = supervisor3Markup({ ...data, rows: [{ ...row, regno: '<REG1>' }] }, 'regno');
  expect(html).toContain('Enrollment no'); expect(html).toContain('&lt;REG1&gt;');
});
