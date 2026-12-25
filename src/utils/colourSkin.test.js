import SECTIONS from './colourSections.json';
import { applySkin, areaOf, kindOf, observe, printColours, sectionDefaults, sectionErrors, watchPrintWindows, watchStyles } from './colourSkin';
const on = extra => ({ ...sectionDefaults, ...extra }), root = document.documentElement, html = '<!doctype html><html><head><title>Student list</title></head><body><table></table></body></html>';
afterEach(() => applySkin(sectionDefaults, '/'));
test('nothing changes until a section is switched on', () => {
  applySkin(on({ bannerStart: '#112233' }), '/faculty-dashboard-3');
  for (const a of ['banner', 'table', 'receipt', 'print']) expect(root.hasAttribute(`data-campus-${a}`)).toBe(false);
  expect(root.style.getPropertyValue('--campus-banner-start')).toBe(''); expect(printColours(html)).toBe(html);
});
test('forms and the lead login get their own colours, staff pages the banner colours', () => {
  applySkin(on({ bannerOn: true, bannerStart: '#111111', formOn: true, formBannerStart: '#222222', formFieldBorder: '#333333' }), '/admission-apply-smart');
  expect(document.body.getAttribute('data-campus-skin')).toBe('form'); expect(root.style.getPropertyValue('--campus-banner-start')).toBe('#222222'); expect(root.style.getPropertyValue('--campus-skin-field-border')).toBe('#333333');
  applySkin(null, '/lead-login'); expect(document.body.hasAttribute('data-campus-skin')).toBe(false); expect(root.hasAttribute('data-campus-banner')).toBe(false);
  applySkin(null, '/crm2-leads'); expect(root.style.getPropertyValue('--campus-banner-start')).toBe('#111111'); expect(root.style.getPropertyValue('--campus-skin-main')).toBe('');
  expect(['/crm2-lead-form', '/admission-ai-ph', '/crm2-lead-forms-x', '/admission-form-documents'].map(areaOf)).toEqual(['form', 'form', 'app', 'app']);
});
test('banners and page backgrounds are recognised, buttons, icons and pale cards are not', () => {
  expect(kindOf('color:#fff;padding:20px;background:linear-gradient(120deg, #1d4ed8, #7c3aed);')).toBe('banner');
  expect(kindOf('color:white;padding:20px;background:radial-gradient(#eee,#fff),linear-gradient(120deg,#0f172a,#2563eb);&:hover{color:red;}')).toBe('banner');
  expect(kindOf('color:#fff;background:linear-gradient(120deg,#1d4ed8,#7c3aed);@media (min-width:0px){padding:20px;}')).toBe('banner');
  expect(kindOf('cursor:pointer;color:#fff;padding:8px;background:linear-gradient(120deg,#1d4ed8,#7c3aed);')).toBe('');
  expect(kindOf('width:60px;color:#fff;padding:8px;background:linear-gradient(120deg,#1d4ed8,#7c3aed);')).toBe('');
  expect(kindOf('color:#fff;padding:20px;background:linear-gradient(120deg,#f8fafc,#ffffff);')).toBe('');
  expect(kindOf('min-height:100vh;background-color:#f5f7fb;')).toBe('page'); expect(kindOf('color:#fff;padding:9px;')).toBe('');
});
test('the style cache still inserts every style, once', () => {
  const insert = jest.fn(() => 'x'), cache = { insert }; watchStyles(cache); watchStyles(cache);
  expect(cache.insert('.css-a', { styles: 'color:#fff;padding:2px;background:linear-gradient(1deg,#111111,#222222);' }, 's', true)).toBe('x');
  expect(insert).toHaveBeenCalledTimes(1); expect(document.getElementById('campus-colour-found').textContent).toContain('html[data-campus-banner] .css-a{');
  expect(observe('', 'min-height:100vh;background:red;')).toBe('');
});
test('printed pages get the colours once; receipts use the receipt colours; fixed formats are left alone', () => {
  applySkin(on({ printOn: true, printHeadBg: '#abcdef', receiptOn: true, receiptHeadBg: '#123456' }), '/crm2-lead-report');
  const out = printColours(html); expect(out).toContain('#abcdef'); expect(printColours(out)).toBe(out);
  expect(printColours(html.replace('Student list', 'Receipt 12'))).toContain('#123456'); expect(printColours(html, 'receipt')).toContain('#123456');
  expect(printColours(html.replace('Student list', 'Question paper'))).not.toContain('#abcdef');
  applySkin(null, '/pre-exam-ayurveda/barcodes'); expect(printColours(html)).toBe(html); expect(root.hasAttribute('data-campus-print')).toBe(false);
  applySkin(null, '/estate-room-booking'); expect(printColours(html)).not.toBe(html);
});
test('pages written into a new window get the colours, in one or many pieces', () => {
  applySkin(on({ printOn: true, printMain: '#a1b2c3' }), '/x');
  const make = () => { const seen = []; const w = { document: { write: h => seen.push(h), close: () => seen.push('closed') } }; return { seen, w }; };
  const a = make(), b = make(), c = make(), list = [a.w, b.w, c.w, null], win = { open: () => list.shift() }; watchPrintWindows(win);
  let w = win.open('', '_blank'); w.document.write(html); w.document.close(); expect(a.seen[0]).toContain('#a1b2c3'); expect(a.seen).toHaveLength(2);
  w = win.open(); w.document.write('<h1>List</h1>'); w.document.write('<p>x</p>'); w.document.close(); expect(b.seen[2]).toContain('#a1b2c3'); expect(b.seen[3]).toBe('closed');
  w = win.open('https://example.com'); w.document.write(html); expect(c.seen[0]).toBe(html); expect(win.open('')).toBe(null);
});
test('wrong codes and unreadable text are refused', () => {
  const s = SECTIONS.find(x => x.key === 'receipt'), v = on({ receiptOn: true, receiptMain: '#ffff99', receiptBorder: 'red' });
  expect(sectionErrors(s, v)).toEqual({ receiptMain: 'Hard to read on white paper', receiptBorder: 'Write the colour like #1d4ed8' });
  for (const x of SECTIONS) expect(sectionErrors(x, on({ [x.on]: true }))).toEqual({});
});
