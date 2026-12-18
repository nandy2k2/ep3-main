import React from 'react';
import {fireEvent,render,screen} from '@testing-library/react';
import * as XLSX from 'xlsx';
import {RecordEditor,templateWorkbook,parseWorkbook} from './IndirectTaxControls';
import {groupRows} from './IndirectTaxReportParts';
import {printHtml} from './IndirectTaxPrint';
const {datasets}=require('../../../backend-main/services/indirectTaxContract');
jest.mock('../api/ep1',()=>jest.fn());
test('every import template uses exactly its server contract and the parser preserves field values',()=>{
 for(const [kind,definition] of Object.entries(datasets)){
  const wb=templateWorkbook(definition.fields),headers=XLSX.utils.sheet_to_json(wb.Sheets.Data,{header:1})[0];expect(headers).toEqual(definition.fields.map(f=>f.key));
  const values=definition.fields.map(f=>f.type==='number'?12.5:f.type==='select'?f.options[0]:f.type==='date'?'2026-12-01':f.type==='month'?'2026-12':'Sample');
  XLSX.utils.sheet_add_aoa(wb.Sheets.Data,[values],{origin:'A2'});const result=parseWorkbook(XLSX.write(wb,{type:'array',bookType:'xlsx'}),definition.fields);expect(result).toHaveLength(1);expect(Object.keys(result[0])).toEqual(headers);expect(result[0][definition.fields[0].key]).toBe(values[0]);
  const guide=XLSX.utils.sheet_to_json(wb.Sheets['Field guide']);expect(guide).toHaveLength(headers.length);expect(kind).toBeTruthy();
 }
});
test('populated result siblings do not rerender during editor typing; save and reset use latest controlled data',()=>{
 let count=0;const save=jest.fn();function Results(){count++;return <div>{Array.from({length:100},(_,i)=><span key={i}>Result {i}</span>)}</div>;}
 const fields=[{key:'name',label:'Name',type:'text',required:true},{key:'rate',label:'Rate',type:'number'}];
 render(<><Results/><RecordEditor fields={fields} row={{_id:'1',name:'Original',rate:18}} onSave={save}/></>);const before=count;
 fireEvent.change(screen.getByLabelText(/^Name/),{target:{value:'Latest name'}});fireEvent.change(screen.getByLabelText('Rate'),{target:{value:'5'}});expect(count).toBe(before);fireEvent.click(screen.getByRole('button',{name:'Save'}));expect(save).toHaveBeenCalledWith({name:'Latest name',rate:'5'},expect.objectContaining({_id:'1'}));
 fireEvent.click(screen.getByRole('button',{name:'Reset'}));expect(screen.getByLabelText(/^Name/).value).toBe('Original');expect(screen.getByLabelText('Rate').value).toBe('18');
});
test('grouping and print preserve records, selected columns and escaped institution data',()=>{
 const rows=[{_id:'1',institution:'College A',tax:18,docno:'<script>bad</script>'},{_id:'2',institution:'College B',tax:9,docno:'INV2'}];
 expect(groupRows(rows,'institution','tax')[0]).toEqual(expect.objectContaining({name:'College A',value:18,count:1}));
 const html=printHtml({institution:{institutionname:'Example & University',address:'Address'}},rows,'GST Sales',['docno','tax'],'institution');
 expect(html).toContain('Example &amp; University');expect(html).toContain('&lt;script&gt;');expect(html).toContain('Records: 2');expect(html).toContain('A4 landscape');expect(html).not.toContain('<script>bad');
});
test('Excel serial dates retain calendar date without timezone shifts',()=>{
 const fields=[{key:'docdate',label:'Document date',type:'date',required:true}],wb=templateWorkbook(fields);XLSX.utils.sheet_add_aoa(wb.Sheets.Data,[[25569]],{origin:'A2'});
 expect(parseWorkbook(XLSX.write(wb,{type:'array',bookType:'xlsx'}),fields)[0].docdate).toBe('1970-01-01');
});
