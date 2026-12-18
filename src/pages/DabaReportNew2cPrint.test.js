import {dabaNew2cMarkup,dabaNew2cStyles} from './DabaReportNew2cPrint';
import {dabaNew2Markup} from './DabaReportNew2Print';
const fixture=n=>({institution:{institutionname:'College',university:'University'},exam:{examname:'Final',examcode:'E1'},course:{program:'B.Pharm',course:'Chemistry',coursecode:'C1'},rows:Array.from({length:n},(_,i)=>({_id:String(i),regno:i%2?'DUPLICATE':'R'+i,student:'Student '+i,semester:'7',examdate:'2026-12-20',examslot:'10:00 AM',attended:i%2?'Yes':'No'}))});
test.each([1,4,5,8,9,40])('summary counts all %i listed students once and appears only at the end',n=>{
 const doc=new DOMParser().parseFromString(dabaNew2cMarkup(fixture(n)),'text/html'),pages=[...doc.querySelectorAll('.daba2-page')],summary=doc.querySelector('.daba2c-summary');
 expect(pages).toHaveLength(Math.ceil(n/4));expect(doc.querySelectorAll('.daba2-student')).toHaveLength(n);
 expect(doc.querySelectorAll('.daba2c-summary')).toHaveLength(1);expect(pages.at(-1).querySelector('tbody').lastElementChild).toBe(summary);
 expect(summary.querySelector('.daba2c-summary-value').textContent).toBe(String(n));
 expect([...summary.querySelectorAll('.daba2c-summary-blank')].map(n=>n.textContent)).toEqual(['','']);
 expect([...summary.cells].reduce((sum,c)=>sum+c.colSpan,0)).toBe(8);
 expect(pages.at(-1).querySelector('footer').textContent).toContain(`Page ${Math.ceil(n/4)} of ${Math.ceil(n/4)}`);
});
test('original New 2 and its empty-output behaviour are unchanged',()=>{
 expect(dabaNew2Markup(fixture(4))).not.toContain('daba2c-summary');expect(dabaNew2cMarkup(fixture(0))).toBe('');
 expect(dabaNew2cStyles).toContain('A4 landscape');expect(dabaNew2cStyles).toContain('height:8mm');
});
