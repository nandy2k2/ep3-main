import { barcodesHtml, barcodesPdf, drawLabels, PER_SHEET, twoLines } from './PreExamAyurvedaBarcode';

beforeAll(() => { const util = require('util'); Object.assign(global, { TextEncoder: util.TextEncoder, TextDecoder: util.TextDecoder }); });
const measure = (v, size) => v.length * size * 0.18;
const data = n => ({ exam: { program: 'Bachelor of Computer Application', programcode: 'B.C.A', startdate: '2026-11-20' }, course: { course: 'BASICS OF COMPUTER APPLICATION', coursecode: 'BCA1' }, paper: { type: 'Section I', examdate: '2026-11-27' }, labels: Array.from({ length: n }, (_, i) => ({ studentid: `s${i}`, seatno: String(12601 + i), code: String(32308 + i * 15) })) });

test('labels follow the university sheet: same line breaks, positions and 16 to a page', async () => {
  const drawn = await drawLabels(data(20)), texts = drawn[0].filter(o => o.t === 'text');
  expect(texts.map(o => o.v)).toEqual(['Bachelor of Computer', 'Application - B.C.A', '27/11/2026', 'BASICS OF COMPUTER', 'APPLICATION - Section I', 'BASICS OF COMPUTER', 'APPLICATION - Section I', 'Exam : Nov', 'Seat No. : 12601']);
  const doc = new DOMParser().parseFromString(barcodesHtml(drawn), 'text/html');
  expect([...doc.querySelectorAll('.page')].map(p => p.querySelectorAll('g').length)).toEqual([PER_SHEET, 4]);
  expect((await barcodesPdf(drawn)).getNumberOfPages()).toBe(2);
});
test('everything stays inside its label and the barcode keeps clear of the seat half', async () => {
  const d = data(1); d.labels[0].code = '9876543210'; d.labels[0].seatno = 'AYURVEDA-BAMS-WINTER-2026-0001-LONG'; d.course.course = 'Agad Tantra evam Vidhi Vaidyaka with Forensic Medicine and Toxicology including Practical Applications of Clinical Knowledge';
  const [ops] = await drawLabels(d), bars = ops.find(o => o.t === 'bars'), last = bars.list[bars.list.length - 1];
  expect(bars.list[0].x).toBeGreaterThan(5); expect(last.x + last.w).toBeLessThan(65); ops.filter(o => o.t === 'text').forEach(o => { expect(o.y).toBeGreaterThan(0); expect(o.y).toBeLessThan(34.9); });
});
test('long names shrink to two lines, then are cut', () => {
  expect(twoLines('Kriya Sharira', 8, 40, measure)).toEqual({ size: 8, lines: ['Kriya Sharira'] });
  const out = twoLines('word '.repeat(60), 8, 30, measure); expect(out.lines).toHaveLength(2); out.lines.forEach(l => expect(measure(l, out.size)).toBeLessThanOrEqual(30));
});
test('no exam date leaves the date out', async () => {
  const d = data(1); d.paper = null; const v = (await drawLabels(d))[0].filter(o => o.t === 'text').map(o => o.v);
  expect(v).toContain('Exam : Nov'); expect(v.join()).not.toMatch(/\//);
});
if (process.env.BARCODE_OUT) test('write a sample', async () => { require('fs').writeFileSync(process.env.BARCODE_OUT, Buffer.from((await barcodesPdf(await drawLabels(data(20)))).output('arraybuffer'))); });
