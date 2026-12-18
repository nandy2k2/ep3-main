import {dabaNew2Groups,dabaNew2Markup,dabaNew2Styles} from './DabaReportNew2Print';
test('2a shared print layout retains every duplicate or missing registration across pages',()=>{
 const rows=Array.from({length:9},(_,i)=>({_id:String(i),regno:i===8?'':'SAME',student:`Student ${i}`}));
 const doc=new DOMParser().parseFromString(dabaNew2Markup({rows}),'text/html');
 expect(doc.querySelectorAll('.daba2-student')).toHaveLength(9);
 expect(doc.querySelectorAll('.daba2-page')).toHaveLength(3);
 expect(new Set([...doc.querySelectorAll('.daba2-student')].map(n=>n.textContent)).size).toBe(9);
});
import {dabaNew1Markup} from './DabaReportNew1Print';
const rows=['Zara','bob','Alice','Diana','chris','Erin','Frank','Grace','Hank'].map((student,i)=>({_id:String(i),student,regno:`R${9-i}`,semester:'7',examdate:'2026-12-20',examslot:'10 AM',photo:'https://example.com/photo.png',examroom:'Hidden room',blockno:'Hidden block'}));
const data={rows,institution:{institutionname:'College',address:'Address',logolink:'https://example.com/logo.png'},examinationCenter:{centername:'North Center'},exam:{examname:'Final Exam',examcode:'E1'},course:{course:'Chemistry',coursecode:'C1',program:'B.Pharm'}};
test('sorts enrollment numbers globally ascending before pagination without mutating source records',()=>{
 expect(dabaNew2Groups(rows).flat().map(row=>row.regno)).toEqual(['R1','R2','R3','R4','R5','R6','R7','R8','R9']);expect(rows[0].regno).toBe('R9');
 const doc=new DOMParser().parseFromString(dabaNew2Markup(data),'text/html');expect([...doc.querySelectorAll('.daba2-student')].map(node=>node.textContent)).toEqual(['Hank','Grace','Frank','Erin','chris','Diana','Alice','bob','Zara']);expect(doc.querySelectorAll('.daba2-page')).toHaveLength(3);expect([...doc.querySelectorAll('.daba2-page-number')].map(node=>node.textContent)).toEqual(['Page 1 of 3','Page 2 of 3','Page 3 of 3']);
});
test('numeric portions of enrollment numbers sort naturally rather than by student name',()=>{
 expect(dabaNew2Groups([{regno:'EN10',student:'A'},{regno:'EN2',student:'Z'},{regno:'EN1',student:'M'}]).flat().map(row=>row.regno)).toEqual(['EN1','EN2','EN10']);
});
test('sample-style header repeats logo/name, selected center, exam/course/semester/status and footer on every page',()=>{
 const doc=new DOMParser().parseFromString(dabaNew2Markup(data,'ATKT'),'text/html');
 for(const page of doc.querySelectorAll('.daba2-page')){expect(page.querySelector('.daba2-logo img').nextElementSibling.textContent).toBe('College');expect(page.querySelector('.daba2-center').textContent).toBe('North Center');expect(page.querySelector('header').textContent).toContain('Status : ATKT');expect(page.querySelector('header').textContent).toContain('Subject Code and Name : C1');expect(page.querySelector('header').textContent).toContain('Semester : 7');expect(page.querySelector('footer').textContent).toContain('Signature and Seal of Center Supdt.');}
 expect(dabaNew2Markup(data)).not.toContain('Hidden room');expect(dabaNew2Markup(data)).not.toContain('Hidden block');expect(dabaNew2Styles).toContain('A4 landscape');
});
test('new 1 layout is unchanged and new 2 handles empty, duplicate names and untrusted HTML safely',()=>{
 expect(dabaNew1Markup(data)).toContain('class="daba-page"');expect(dabaNew1Markup(data)).not.toContain('daba2-head');expect(dabaNew2Markup({rows:[]})).toBe('');
 expect(dabaNew2Groups([{student:'Alex',regno:'R2'},{student:'alex',regno:'R1'}]).flat().map(row=>row.regno)).toEqual(['R1','R2']);
 const html=dabaNew2Markup({...data,examinationCenter:{centername:'<script>bad</script>'},rows:[{...rows[0],student:'<script>bad</script>',photo:'javascript:alert(1)'}]});expect(html).not.toContain('<script>');expect(html).not.toContain('javascript:');
});
test('university heads each page while institution name stays below the logo and in the institute field',()=>{
 const value={...data,institution:{...data.institution,university:'University & Research'},course:{...data.course,institution:'PU'}};
 const doc=new DOMParser().parseFromString(dabaNew2Markup(value),'text/html');
 for(const page of doc.querySelectorAll('.daba2-page')){
  expect(page.querySelector('h1').textContent).toBe('University & Research');expect(page.querySelector('.daba2-logo-name').textContent).toBe('College');expect(page.querySelector('.daba2-meta .full').textContent).toBe('Name of Institute : College');
 }
 const fallback=new DOMParser().parseFromString(dabaNew2Markup(data),'text/html');expect(fallback.querySelector('h1').textContent).toBe('College');
 expect(dabaNew2Markup({...value,institution:{...value.institution,university:'<script>bad</script>'}})).not.toContain('<script>');
});
