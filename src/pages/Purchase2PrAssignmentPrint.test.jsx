import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server.node';
import {Purchase2PrPrint,Purchase2BulkPrPrint,purchase2PrintCss} from './Purchase2PrintTemplates';
import fs from 'fs';
import path from 'path';
jest.mock('react-dom/server',()=>jest.requireActual('react-dom/server.node'));
const base={prnumber:'PR_UNIT_2026_12_02_001',requestdate:'2026-12-02T08:00:00Z',departmentname:'Procurement',requestedby:'Requester',requestedbyemail:'requester@example.com',status:'Approved'};
const samples=[{...base,assignedexecutivename:'Purchase Executive',assigneddate:'2026-12-02T09:44:00Z'},{...base,assignedto:null,assigneddate:null},{...base,assignedexecutivename:'A very long executive name with several departments and a long designation that must wrap inside its cell',assigneddate:'2026-12-02T09:44:00Z'}];
test('PR metadata has exactly eight ordered cells with IST assignment time and safe missing values',()=>{
 for(const header of samples){
  const node=document.createElement('div');node.innerHTML=renderToStaticMarkup(<Purchase2PrPrint header={header}/>);
  const cells=[...node.querySelectorAll('.pr-info-grid .info-item')];
  expect(cells).toHaveLength(8);expect(cells.map(c=>c.querySelector('span').textContent)).toEqual(['PR No','PR Date','Department','Requested By','User Email','Status','Assigned Executive','Assigned Date & Time']);
  expect(cells[7].querySelector('strong').textContent).toBe(header.assigneddate?'02-Dec-2026, 03:14 PM':'-');
  expect(cells[6].querySelector('strong').textContent).toBe(header.assignedexecutivename || 'Unassigned');
 }
 const html=renderToStaticMarkup(<Purchase2PrPrint header={{...base,assigneddate:'invalid'}}/>);expect(html).not.toContain('invalid');
});
test('bulk print uses the same metadata and can export fixtures for browser layout checks',()=>{
 const html=renderToStaticMarkup(<Purchase2BulkPrPrint requisitions={samples.map(header=>({header,items:[{itemcode:'I1',itemname:'Reference item',quantity:2,estimatedprice:150}]}))} institution={{institutionname:'Test College',address:'Campus address'}}/>);
 expect((html.match(/Assigned Executive/g)||[]).length).toBe(3);
 if(process.env.PURCHASE2_PRINT_FIXTURE_DIR){fs.mkdirSync(process.env.PURCHASE2_PRINT_FIXTURE_DIR,{recursive:true});fs.writeFileSync(path.join(process.env.PURCHASE2_PRINT_FIXTURE_DIR,'pr-assignment.html'),`<!doctype html><html><head><style>${purchase2PrintCss}</style></head><body>${html}</body></html>`);}
});
