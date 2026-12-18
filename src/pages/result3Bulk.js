import * as XLSX from 'xlsx';
export function marksTemplate(fields,students){const book=XLSX.utils.book_new();XLSX.utils.book_append_sheet(book,XLSX.utils.json_to_sheet(students.map(row=>({regno:row.regno,student:row.student,...Object.fromEntries(fields.map(k=>[k,row[k]??'']))})),{header:['regno','student',...fields]}),'Marks');return book;}
export function parseMarksWorkbook(buffer,fields,students){
 const book=XLSX.read(buffer,{type:'array'}),sheet=book.Sheets[book.SheetNames[0]],headers=XLSX.utils.sheet_to_json(sheet,{header:1})[0]||[];
 for(const k of ['regno',...fields])if(!headers.includes(k))throw Error('Missing template column: '+k);
 const source=XLSX.utils.sheet_to_json(sheet,{defval:''}),known=new Map(students.map(r=>[r.regno,r])),seen=new Set(),rows=[],errors=[];
 source.forEach((input,index)=>{const regno=String(input.regno||'').trim();try{if(!known.has(regno))throw Error('Student not found in selected assessment');if(seen.has(regno))throw Error('Repeated student in upload');seen.add(regno);const row={regno,revision:known.get(regno).revision};for(const k of fields){const value=input[k];if(value!==''&&(!Number.isFinite(Number(value))||Number(value)<0||Math.abs(Number(value)*100-Math.round(Number(value)*100))>0.0001))throw Error('Invalid mark: '+k);row[k]=value===''?null:Number(value);}rows.push(row);}catch(e){errors.push({row:index+2,regno,message:e.message});}});
 return {rows,errors};
}
