import * as XLSX from 'xlsx';
import {marksTemplate,parseMarksWorkbook} from './result3Bulk';
test('full and split upload templates match their imports and retain current revisions',()=>{
 const students=[{regno:'R1',student:'One',revision:3,ote1:2,internal1:7}];
 for(const fields of [['ote1','ote2','ote3','ote4','internal1','internal2','internal3','internal4'],['ote1','ote2','ote3','ote4'],['internal1','internal2','internal3','internal4']]){
  const book=marksTemplate(fields,students);expect(XLSX.utils.sheet_to_json(book.Sheets.Marks,{header:1})[0]).toEqual(['regno','student',...fields]);
  const parsed=parseMarksWorkbook(XLSX.write(book,{type:'array',bookType:'xlsx'}),fields,students);expect(parsed.errors).toEqual([]);expect(parsed.rows[0].revision).toBe(3);expect(Object.keys(parsed.rows[0])).toEqual(['regno','revision',...fields]);
 }
});
test('bulk parsing reports invalid marks and unmatched students rather than silently dropping rows',()=>{
 const book=XLSX.utils.book_new();XLSX.utils.book_append_sheet(book,XLSX.utils.json_to_sheet([{regno:'R1',ote1:-1},{regno:'R2',ote1:4}]),'Marks');
 const result=parseMarksWorkbook(XLSX.write(book,{type:'array',bookType:'xlsx'}),['ote1'],[{regno:'R1',revision:null}]);expect(result.rows).toHaveLength(0);expect(result.errors).toHaveLength(2);
});
