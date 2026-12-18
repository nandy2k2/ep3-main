import * as XLSX from 'xlsx';
import {typeAwareExamples} from './examrollTypeTemplate';
test('Examroll 2 template retains same student/course with different paper types and no duplicate shortbarcode',()=>{
 const rows=typeAwareExamples({regno:'R1',coursecode:'C1',type:'Major',shortbarcode:'12345'}),sheet=XLSX.utils.json_to_sheet(rows),parsed=XLSX.utils.sheet_to_json(sheet,{defval:''});
 expect(parsed).toHaveLength(2);expect(parsed[0].regno).toBe(parsed[1].regno);expect(parsed[0].coursecode).toBe(parsed[1].coursecode);expect(parsed.map(r=>r.papertype)).toEqual(['Theory','Practical']);expect(parsed.every(r=>r.shortbarcode==='')).toBe(true);expect(parsed[1].coursetype).toBe('Practical');
});
