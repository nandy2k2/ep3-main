import React from 'react';
import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import Page,{scheduledStudentAdmitCard4b} from './StudentAdmitCard4bPage';
import {admitCard4bDocument} from './AdmitCard4bPrint';
import ep1 from '../api/ep1';
jest.mock('../api/ep1',()=>({get:jest.fn()}));
jest.mock('./global1',()=>({colid:42,regno:'S1'}));
jest.mock('./MenuPageShell',()=>({children})=><div>{children}</div>);
const rows=[
 {course:'Scheduled theory',coursemastercode:'KEEP-T',examdate:'2026-12-20',examslot:'Morning',papertype:'Theory'},
 {course:'Scheduled practical',coursemastercode:'KEEP-P',examdate:'2026-12-21',examslot:'Afternoon',papertype:'Practical'},
 {course:'Date missing',coursemastercode:'HIDE-D',examslot:'Morning',papertype:'Theory'},
 {course:'Time missing',coursemastercode:'HIDE-T',examdate:'2026-12-20',papertype:'Practical'},
 {course:'Whitespace date',coursemastercode:'HIDE-WD',examdate:'  ',examslot:'Morning'},
 {course:'Whitespace time',coursemastercode:'HIDE-WT',examdate:'2026-12-20',examslot:' \t '},
 {course:'Both missing',coursemastercode:'HIDE-B',examdate:null,examslot:null}
];
const ticket={student:{name:'Student',regno:'S1'},institution:{institutionname:'College'},exam:{examname:'Final',examcode:'E1'},rows};
test('only scheduled theory/practical entries appear, without mutating the original card or other variants',()=>{
 const filtered=scheduledStudentAdmitCard4b(ticket);expect(filtered.rows).toEqual(rows.slice(0,2));expect(ticket.rows).toHaveLength(7);
 const html=admitCard4bDocument([filtered]);expect(html).toContain('KEEP-T');expect(html).toContain('KEEP-P');expect(html).not.toContain('HIDE-');
 expect(admitCard4bDocument([ticket])).toContain('HIDE-D');
 expect(scheduledStudentAdmitCard4b(null)).toBeNull();expect(scheduledStudentAdmitCard4b({...ticket,rows:undefined}).rows).toEqual([]);
});
test('the student page applies scheduling filtering before creating its preview and print document',async()=>{
 ep1.get.mockImplementation(url=>Promise.resolve({data:url.endsWith('/hallticket-4')?{data:ticket}:{options:{academicyear:['2026-27'],examExamcodes:[{exam:'Final',examcode:'E1'}]}}}));
 render(<Page/>);
 await waitFor(()=>expect(screen.getByRole('combobox',{name:'Academic year'})).toBeEnabled());fireEvent.mouseDown(screen.getByRole('combobox',{name:'Academic year'}));fireEvent.click(await screen.findByRole('option',{name:'2026-27'}));
 await waitFor(()=>expect(screen.getByRole('combobox',{name:'Exam',exact:true})).toBeEnabled());fireEvent.mouseDown(screen.getByRole('combobox',{name:'Exam',exact:true}));fireEvent.click(await screen.findByRole('option',{name:'Final (E1)'}));fireEvent.click(screen.getByRole('button',{name:'Load admit card'}));
 const frame=await screen.findByTitle('Admit card 4b print preview');expect(frame.getAttribute('srcdoc')).toContain('KEEP-T');expect(frame.getAttribute('srcdoc')).not.toContain('HIDE-');
});
