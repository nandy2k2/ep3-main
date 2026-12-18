import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server.node';
import {HallTicketPrint2,HallTicketBulkPrint2} from './ConductExamHallTicketPage';
jest.mock('../api/ep1',()=>({get:jest.fn(),post:jest.fn()}));
jest.mock('./MenuPageShell',()=>({children})=><div>{children}</div>);
const ticket={institution:{institutionname:'College',address:'Address'},student:{name:'Student',regno:'R1'},exam:{exam:'Final',examcode:'E1'},rows:[{_id:'a',course:'Mathematics',coursecode:'M1',examdate:'2026-12-05',examtime:'10:00 AM',examslot:'Fallback slot'},{_id:'b',course:'Physics',coursecode:'P1',examslot:'02:00 PM'},{_id:'c',course:'Chemistry',coursecode:'C1'}]};
function markup(Component,props){const div=document.createElement('div');div.innerHTML=renderToStaticMarkup(<Component {...props}/>);return div;}
test('copy moves Time header and every time value to last column, retaining fallbacks',()=>{
 const dom=markup(HallTicketPrint2,{ticket,timeLast:true});expect([...dom.querySelectorAll('thead th')].map(cell=>cell.textContent)).toEqual(['DOTE','Subject Code','Subject Name','TIME']);
 const rows=[...dom.querySelectorAll('tbody tr')];expect(rows.map(row=>row.lastElementChild.textContent)).toEqual(['10:00 AM','02:00 PM','-']);expect([...rows[0].children].slice(1,3).map(cell=>cell.textContent)).toEqual(['M1','Mathematics']);
});
test('original remains Date, Time, Subject Code, Subject Name',()=>{
 const dom=markup(HallTicketPrint2,{ticket});expect([...dom.querySelectorAll('thead th')].map(cell=>cell.textContent)).toEqual(['DOTE','TIME','Subject Code','Subject Name']);expect(dom.querySelector('tbody tr').children[1].textContent).toBe('10:00 AM');
});
test('bulk copy propagates last-column Time to each separate admit card',()=>{
 const dom=markup(HallTicketBulkPrint2,{tickets:[{ticket},{ticket:{...ticket,student:{name:'Second',regno:'R2'}}}],timeLast:true});expect(dom.querySelectorAll('.hall-ticket-print-2-page')).toHaveLength(2);expect([...dom.querySelectorAll('thead tr')].every(row=>row.lastElementChild.textContent==='TIME')).toBe(true);expect(dom.textContent).toContain('College');
});
