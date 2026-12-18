import { dabaGroups, dabaMarkup } from './DabaReportPrint';
test('DABA has only the six requested columns, with name and safe student photo', () => {
  const html = dabaMarkup({ institution: { institutionname: 'College' }, rows: [{ student: '<Student>', photo: 'https://example.com/photo.jpg', regno: 'R1', coursecode: 'C1', shortbarcode: '12345678' }] });
  const document = new DOMParser().parseFromString(html, 'text/html');
  expect([...document.querySelectorAll('th')].map(cell => cell.textContent)).toEqual(['Sl no', 'Enrollment no', 'Student name', 'Photo', 'A/B Serial no', 'Candidate signature', 'Invigilator signature', 'CHO signature']);
  expect(document.querySelector('tbody td').textContent).toBe('1');
  expect(document.querySelectorAll('tbody td')[1].textContent).toBe('R1');
  expect(document.querySelectorAll('tbody td')[2].textContent).toBe('<Student>');
  expect(document.querySelector('.daba-photo').getAttribute('src')).toBe('https://example.com/photo.jpg');
  expect([...document.querySelectorAll('tbody td')].slice(4).every(cell => !cell.textContent)).toBe(true);
  expect(html).not.toContain('12345678');
  expect(dabaMarkup({ rows: [{ photo: 'javascript:alert(1)' }] })).not.toContain('javascript:');
});
test('continuation pages repeat the same six-column design and keep sessions separate', () => {
  const rows = Array.from({ length: 17 }, (_, i) => ({ regno: String(i), examdate: '2026-12-01', examroom: 'Room1' }));
  expect(dabaGroups(rows).map(group => group.length)).toEqual([8, 8, 1]);
  const document = new DOMParser().parseFromString(dabaMarkup({ rows }), 'text/html');
  expect(document.querySelectorAll('.daba-page')).toHaveLength(3);
  expect(document.querySelectorAll('thead')).toHaveLength(3);
  expect(document.querySelectorAll('th')).toHaveLength(24);
  expect([...document.querySelectorAll('tbody tr')].map(row => row.cells[0].textContent)).toEqual(Array.from({ length: 17 }, (_, i) => String(i + 1)));
  expect(dabaGroups([...rows.slice(0, 1), { regno: 'Other', examroom: 'Room2' }])).toHaveLength(2);
});
