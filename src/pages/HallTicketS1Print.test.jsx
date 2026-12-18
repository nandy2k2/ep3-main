import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server.node';
import Print from './HallTicketS1Print';
export const ticket={institution:{institutionname:'University College',university:'Example University',address:'411 Campus Road',logolink:'https://fixture.test/logo.png'},institutionMaster:{institution:'School of Management'},student:{name:'Aaditya Example',regno:'2628001',admissionyear:'2026-28',photo:'https://fixture.test/photo.png'},studentSignature:{signaturelink:'https://fixture.test/sign.png'},exam:{exam:'END TRIMESTER EXAMINATION (Nov - Dec 2026)',program:'Master of Business Administration',programcode:'MBA'},examMaster:{type:'Regular'},rows:[{_id:'p',course:'Practical Course',papertype:'Practical',examdate:'2026-11-19',examslot:'10:30 a.m. to 01:30 p.m.',seatno:'2600937',semester:'1'},{_id:'t',course:'Management Concepts and Practices',papertype:'Theory',examdate:'2026-11-20',examslot:'10:30 a.m. to 01:30 p.m.',seatno:'2600937',semester:'1'}]};
const doc=props=>new DOMParser().parseFromString(renderToStaticMarkup(<Print {...props}/>),'text/html');
test('S3 changes the middle caption only and retains the S2 signature and duplicate course rows',()=>{
 const signed={...ticket,deputyCoeSignature:{signaturelink:'https://fixture.test/deputy.png'}};
 const d=doc({tickets:[{ticket:signed}],deputyCoe:true,signatureLabel:'Deputy Registrar'});
 expect(d.querySelectorAll('.s1-signatures span')[1].textContent).toBe('(Deputy Registrar)');
 expect(d.querySelector('.s1-signatures img').getAttribute('src')).toBe(signed.deputyCoeSignature.signaturelink);
 expect(d.querySelectorAll('.s1-courses tbody tr')).toHaveLength(ticket.rows.length);
});
test('S2 prints separate examroll records sharing the same coursecode and name',()=>{
 const rows=[{_id:'theory',coursecode:'CHEM101',course:'Chemistry',papertype:'Theory',examdate:'2026-12-01',examslot:'10 AM'},{_id:'practical',coursecode:'CHEM101',course:'Chemistry',papertype:'Practical',examdate:'2026-12-02',examslot:'2 PM'}];
 const d=doc({tickets:[{ticket:{...ticket,rows}}],deputyCoe:true}),printed=d.querySelectorAll('.s1-courses tbody tr');
 expect(printed).toHaveLength(2);expect(printed[0].textContent).toContain('01/12/2026');expect(printed[1].textContent).toContain('02/12/2026');
});
test('S2 includes every course type and courses without a timetable across pages',()=>{
 const rows=['Theory','Practical','Lab','Viva','Tutorial','Other'].map((papertype,index)=>({_id:String(index),course:papertype+' course',papertype,coursecode:'C'+index}));
 const d=doc({tickets:[{ticket:{...ticket,rows}}],deputyCoe:true});
 expect(d.querySelectorAll('.s1-courses tbody tr')).toHaveLength(6);
 for(const row of rows)expect(d.body.textContent).toContain(row.course);
});
test('S2 places the uploaded deputy COE signature in the middle panel without changing S1',()=>{
 const signed={...ticket,deputyCoeSignature:{signaturelink:'https://fixture.test/deputy.png'}};
 const s2=doc({tickets:[{ticket:signed}],deputyCoe:true});
 expect(s2.querySelectorAll('.s1-signatures span')[1].textContent).toBe('(Deputy COE)');
 expect(s2.querySelector('.s1-signatures img').getAttribute('src')).toBe(signed.deputyCoeSignature.signaturelink);
 expect(doc({tickets:[{ticket:signed}]}).querySelector('.s1-signatures img')).toBeNull();
 expect(doc({tickets:[{ticket}],deputyCoe:true}).querySelector('.s1-signatures img')).toBeNull();
});
test('S1 uses sample tables, dynamic branding, photograph, signature and dates with weekdays',()=>{
 const d=doc({tickets:[{ticket}]});expect(d.querySelector('.s1-brand h2').textContent).toBe('School of Management');expect(d.querySelector('.s1-address').textContent).toContain('Example University, 411 Campus Road');
 expect(d.querySelector('.s1-student').textContent).toContain('2628001');expect(d.querySelector('.s1-student').textContent).toContain('2600937');expect(d.querySelector('.s1-student').textContent).toContain('Master of Business Administration (MBA-2026-28)');
 expect(d.querySelector('.s1-photo').getAttribute('src')).toBe(ticket.student.photo);expect(d.querySelector('.s1-student-sign').getAttribute('src')).toBe(ticket.studentSignature.signaturelink);
 expect([...d.querySelectorAll('.s1-courses th')].map(n=>n.textContent)).toEqual(['Date','Day','Timing','Subject','Invigilator Sign']);
 const rows=d.querySelectorAll('.s1-courses tbody tr');expect(rows[0].cells[0].textContent).toBe('20/11/2026');expect(rows[0].cells[1].textContent).toBe('Friday');expect(rows[0].cells[3].textContent).toBe('Management Concepts and Practices');expect(rows[1].cells[3].textContent).toBe('Practical Course');
 expect(d.querySelectorAll('.s1-bottom li')).toHaveLength(5);expect(d.querySelector('.s1-signatures').textContent).toContain('(Deputy Registrar)');expect(d.body.textContent).not.toContain('SKIPS');
});
test('bulk cards and long schedules paginate without omitting courses or mixing students',()=>{
 const long={...ticket,rows:Array.from({length:17},(_,i)=>({...ticket.rows[1],_id:String(i),course:'Subject '+i}))};const d=doc({tickets:[{ticket:long},{ticket:{...ticket,student:{name:'Second Student',regno:'R2'}}}]});
 expect(d.querySelectorAll('.s1-sheet')).toHaveLength(4);expect(d.querySelectorAll('.s1-courses tbody tr')).toHaveLength(19);expect(d.querySelectorAll('.s1-page-number')[2].textContent).toBe('Page 3 of 3');expect(d.querySelectorAll('.s1-sheet')[3].textContent).toContain('Second Student');
});
test('optional print details remain escaped and missing assets show placeholders',()=>{
 const value={...ticket,student:{name:'<script>bad</script>',regno:'R1'},studentSignature:null};const d=doc({tickets:[{ticket:value}],options:{school:'Custom school',examtype:'END TRIMESTER',website:'example.edu',email:'info@example.edu',phone:'1234567',note:'Special note'}});
 expect(d.querySelector('.s1-brand h2').textContent).toBe('Custom school');expect(d.querySelector('.s1-student').textContent).toContain('END TRIMESTER');expect(d.body.textContent).toContain('Passport Photo');expect(d.body.textContent).toContain('info@example.edu');expect(d.querySelectorAll('script')).toHaveLength(0);expect(d.querySelector('.s1-note').textContent).toContain('Special note');
});
