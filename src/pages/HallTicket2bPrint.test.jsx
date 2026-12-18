import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server.node';
import {HallTicketPrint2,HallTicketBulkPrint2} from './ConductExamHallTicketPage';
import {admitCard2bRows} from './admitCard2b';
jest.mock('../api/ep1',()=>({get:jest.fn(),post:jest.fn()}));
jest.mock('./MenuPageShell',()=>({children})=><div>{children}</div>);
const ticket={institution:{institutionname:'Institution Master Name',logolink:'https://example.com/logo.png'},student:{name:'Student',regno:'R1'},exam:{exam:'Final',examcode:'E1'},rows:[{_id:'p',course:'Practical',coursecode:'PRACT',papertype:'Practical',examslot:'2 PM'},{_id:'t',course:'Theory',coursecode:'THEO',papertype:'Theory',examslot:'10 AM'}]};
const dom=element=>{const node=document.createElement('div');node.innerHTML=renderToStaticMarkup(element);return node;};
test('2b places theory before practical, omits institution below logo and uses the sample summary signature cell',()=>{
 const node=dom(<HallTicketPrint2 ticket={ticket} timeLast admit2b/>),tables=node.querySelectorAll('table');
 expect([...tables[0].querySelectorAll('th')].map(cell=>cell.textContent)).toEqual(['Enrollment No:','Course','Semester','Main/Suppl.','Academic Batch','']);expect(tables[0].querySelector('tbody tr').lastElementChild.textContent).toBe('Signature of Examinee');expect(node.textContent).not.toContain('Specialization');expect(node.textContent).toContain('Institution Master Name');
 expect([...tables[1].querySelectorAll('tbody tr')].map(row=>row.children[1].textContent)).toEqual(['THEO','PRACT']);expect(tables[1].querySelector('thead tr').lastElementChild.textContent).toBe('TIME');expect(node.querySelector('img').compareDocumentPosition([...node.querySelectorAll('p')].find(p=>p.textContent==='Institution Master Name'))&Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
 expect(node.querySelector('.admit-2b-institution')).toBeNull();expect(node.querySelector('img[alt="Logo"]').parentElement.textContent).toBe('');
});
test('bulk copies retain 2b layout while the original 2a order and specialization remain unchanged',()=>{
 const bulk=dom(<HallTicketBulkPrint2 tickets={[{ticket},{ticket}]} timeLast admit2b/>);expect(bulk.querySelectorAll('.hall-ticket-print-2-page')).toHaveLength(2);expect(bulk.textContent).not.toContain('Specialization');
 const original=dom(<HallTicketPrint2 ticket={ticket} timeLast/>);expect(original.textContent).toContain('Specialization');expect(original.querySelector('tbody tr').children[1].textContent).toBe('PRACT');
});
test('sorting is stable, does not mutate source rows and handles older practical codes',()=>{
 const rows=[{coursecode:'ABC-P'},{coursecode:'T1',papertype:'Theory'},{coursecode:'T2',papertype:'Theory'}];expect(admitCard2bRows(rows).map(row=>row.coursecode)).toEqual(['T1','T2','ABC-P']);expect(rows[0].coursecode).toBe('ABC-P');
});
test('practical aliases and conflicting legacy types remain after every theory course',()=>{
 const rows=[{coursecode:'P1',type:'Practical'},{coursecode:'P2',coursetype:'Theory',papertype:'Practical'},{coursecode:'P3',course:'Chemistry Practical'},{coursecode:'P4',coursetype:'Laboratory'},{coursecode:'T1',papertype:'Theory'},{coursecode:'T2',coursetype:'Theory'}];
 expect(admitCard2bRows(rows).map(row=>row.coursecode)).toEqual(['T1','T2','P1','P2','P3','P4']);
});
test('selected examination center overrides the old location on single and all bulk 2b cards only',()=>{
 const center={centername:'Selected Examination Center',centercode:'EC1'};
 const single=dom(<HallTicketPrint2 ticket={ticket} timeLast admit2b examinationCenter={center}/>);expect(single.textContent).toContain('Selected Examination Center');
 const bulk=dom(<HallTicketBulkPrint2 tickets={[{ticket},{ticket}]} timeLast admit2b examinationCenter={center}/>);expect([...bulk.querySelectorAll('.hall-ticket-print-2-page')].every(card=>card.textContent.includes('Selected Examination Center'))).toBe(true);
 const original=dom(<HallTicketPrint2 ticket={ticket} timeLast examinationCenter={center}/>);expect(original.textContent).not.toContain('Selected Examination Center');
});
test('2b institute line uses resolved full master name or institution details, never the student alias',()=>{
 const value={...ticket,student:{...ticket.student,institution:'PU'},institutionMaster:{institution:'Full Institution Master Name'}};
 const single=dom(<HallTicketPrint2 ticket={value} timeLast admit2b/>);expect(single.textContent).toContain('Full Institution Master Name');expect(single.textContent).not.toContain('PU');
 const fallback=dom(<HallTicketPrint2 ticket={{...value,institutionMaster:null}} timeLast admit2b/>);expect(fallback.textContent).not.toContain('PU');expect(fallback.textContent).toContain('Institution Master Name');
 const original=dom(<HallTicketPrint2 ticket={value} timeLast/>);expect(original.textContent).toContain('PU');
});
