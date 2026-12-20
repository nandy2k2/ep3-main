import { crc32, makeZip, utf8, zipName } from './zipStore';
const text = bytes => String.fromCharCode(...bytes);

test('crc32 matches the standard check value', () => {
  expect(crc32(utf8('123456789'))).toBe(0xcbf43926);
});
test('makeZip writes stored entries with headers, data and a central directory', () => {
  const zip = makeZip([{ name: 'a.txt', data: 'hello' }, { name: 'b.pdf', data: new Uint8Array([1, 2, 3]) }], new Date(2026, 0, 2, 3, 4, 6));
  const v = new DataView(zip.buffer);
  expect(v.getUint32(0, true)).toBe(0x04034b50);
  expect(v.getUint32(14, true)).toBe(crc32(utf8('hello')));
  expect(text(zip.slice(30, 35))).toBe('a.txt');
  expect(text(zip.slice(35, 40))).toBe('hello');
  const end = zip.length - 22;
  expect(v.getUint32(end, true)).toBe(0x06054b50);
  expect(v.getUint16(end + 10, true)).toBe(2);
  const cd = v.getUint32(end + 16, true);
  expect(v.getUint32(cd, true)).toBe(0x02014b50);
  expect(v.getUint32(cd + 42, true)).toBe(0);
  const second = cd + 46 + 5;
  expect(v.getUint32(second + 42, true)).toBe(30 + 5 + 5);
});
test('zipName removes folders and reserved characters and keeps names unique', () => {
  const used = new Set();
  expect(zipName('../S1/Asha:Rao?.pdf', used)).toBe('.._S1_Asha_Rao_.pdf');
  expect(zipName('x.pdf', used)).toBe('x.pdf');
  expect(zipName('X.pdf', used)).toBe('X (2).pdf');
});
test('utf8 encodes non-ASCII names', () => { expect(Array.from(utf8('é'))).toEqual([0xc3, 0xa9]); });
