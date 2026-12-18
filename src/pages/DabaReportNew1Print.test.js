import fs from 'fs';
import path from 'path';
import {dabaNew1Markup,dabaNew1Styles} from './DabaReportNew1Print';
import {dabaMarkup} from './DabaReportPrint';
const rows=Array.from({length:200},(_,i)=>({regno:`REG-${String(i+1).padStart(4,'0')}`,student:`Student ${i+1}`,examdate:'2026-12-05',examslot:'10:00 AM - 01:00 PM',examroom:'ROOM-SECRET',blockno:'BLOCK-SECRET',photo:'https://test.invalid/photo.png'}));
const data={rows,institution:{institutionname:'Test College',address:'Campus address'},exam:{examname:'Term End Examination',examcode:'EX1'},course:{program:'B.Pharm',programcode:'BP',course:'Instrumental Methods of Analysis',coursecode:'BP-701T'}};
test('copy repeats the reference footer and exact page totals on all 25 pages',()=>{
 const html=dabaNew1Markup(data),doc=new DOMParser().parseFromString(html,'text/html'),pages=[...doc.querySelectorAll('.daba-page')];
 expect(pages).toHaveLength(25);
 pages.forEach((page,i)=>{expect(page.querySelector('.daba-page-number').textContent).toBe(`Page ${i+1} of 25`);expect(page.querySelector('footer').textContent).toContain('Signature and Seal of Center Supdt.');expect(page.querySelector('footer').textContent).toContain('Note: CHO=Candidate Handing Over');expect(page.querySelector('footer').textContent).toContain('Signature of Invigilator with Date');expect(page.querySelector('footer').textContent).toContain('Name :');});
 expect(doc.querySelectorAll('tbody tr')).toHaveLength(200);expect(html).not.toContain('ROOM-SECRET');expect(html).not.toContain('BLOCK-SECRET');
 if(process.env.DABA_NEW1_FIXTURE_DIR){fs.mkdirSync(process.env.DABA_NEW1_FIXTURE_DIR,{recursive:true});fs.writeFileSync(path.join(process.env.DABA_NEW1_FIXTURE_DIR,'daba-new1.html'),`<!doctype html><html><head><style>${dabaNew1Styles}</style></head><body>${html}</body></html>`);}
});
test('original remains unchanged and partial final pages retain a footer',()=>{
 expect(dabaMarkup({...data,rows:rows.slice(0,1)})).toContain('Room: ROOM-SECRET | Block: BLOCK-SECRET');
 const doc=new DOMParser().parseFromString(dabaNew1Markup({...data,rows:rows.slice(0,9)}),'text/html');
 expect([...doc.querySelectorAll('.daba-page-number')].map(node=>node.textContent)).toEqual(['Page 1 of 2','Page 2 of 2']);
 expect(dabaNew1Markup({rows:[]})).toBe('');
});
test('Main or ATKT repeats after Date/Time on every header without changing the original',()=>{
  for(const status of ['Main','ATKT']){
    const doc=new DOMParser().parseFromString(dabaNew1Markup(data,status),'text/html');
    expect(doc.querySelectorAll('.daba-status')).toHaveLength(25);
    [...doc.querySelectorAll('.daba-status')].forEach(node=>{expect(node.textContent).toBe(`Status: ${status}`);expect(node.previousElementSibling.textContent).toContain('Time:');});
  }
  expect(dabaNew1Markup(data)).toContain('Status: Main');
  expect(dabaMarkup(data)).not.toContain('daba-status');
});
