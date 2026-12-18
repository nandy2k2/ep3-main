import React from 'react';
import {admitCard2bRows} from './admitCard2b';
const text=value=>String(value??'').trim();
const first=(...values)=>values.map(text).find(Boolean)||'';
const image=value=>/^https?:\/\//i.test(text(value))?value:'';
const roman=value=>({'1':'I','2':'II','3':'III','4':'IV','5':'V','6':'VI','7':'VII','8':'VIII'}[text(value)]||text(value));
const instructions=[
 'Students must preserve this hall ticket carefully and produce it at every examination. Entry to the examination hall will not be permitted without a valid hall ticket.',
 'Students are required to carry their Institute Identity Card along with this hall ticket for verification purposes.',
 'Students must occupy their allotted seats at least 15 minutes before the commencement of the examination.',
 'Students must strictly adhere to all examination rules, regulations, and guidelines prescribed by the University.',
 'Any form of misconduct, malpractice, or violation of examination rules will lead to disciplinary action as per University norms.'
];
export const s1Styles=`
.s1-preview{overflow-x:auto;background:#e5e7eb}.s1-root{color:#000;background:#fff;width:210mm;margin:auto}.s1-root *{box-sizing:border-box;letter-spacing:0}.s1-sheet{width:210mm;min-height:297mm;padding:10mm;display:flex;flex-direction:column;font-family:'Times New Roman',serif;font-size:11pt;background:white;color:black;break-after:page;page-break-after:always}.s1-sheet:last-child{break-after:auto;page-break-after:auto}
.s1-brand{text-align:center;margin-bottom:4mm}.s1-logo{display:block;max-width:55mm;height:23mm;object-fit:contain;margin:0 auto 3mm}.s1-brand h2{font-size:15pt;margin:2mm 0 4mm}.s1-address{font-weight:bold;font-size:11pt;line-height:1.25;white-space:pre-line}.s1-title{border:1px solid #000;font-size:16pt;font-weight:bold;text-align:center;margin:1mm 15mm 4mm;padding:1mm}
.s1-root table{width:100%;border-collapse:collapse;table-layout:fixed;color:#000}.s1-student{margin-bottom:5mm}.s1-student th{width:28mm;text-align:left;padding:1.5mm 2mm;font-size:11pt;vertical-align:middle}.s1-student td{border-bottom:1px solid #000;padding:1.5mm 2mm;overflow-wrap:anywhere;line-height:1.15;height:8mm}.s1-student{border:1px solid #000}.s1-student .s1-photo-cell{width:31mm;border:1px solid #000;text-align:center;padding:1mm;color:#777}.s1-photo{width:28mm;height:38mm;object-fit:contain;display:block;margin:auto}.s1-student .s1-sign-cell{border:1px solid #000;text-align:center;font-size:9pt;color:#777}.s1-student-sign{display:block;max-width:27mm;max-height:8mm;object-fit:contain;margin:0 auto 1mm}
.s1-courses th,.s1-courses td{border:1px solid #000;padding:1mm 1.2mm;text-align:center;overflow-wrap:anywhere;line-height:1.15}.s1-courses th{background:#eee;font-size:11pt}.s1-courses td{font-size:10pt;min-height:6mm}.s1-courses tr{break-inside:avoid}.s1-signatures{display:flex;justify-content:space-between;gap:8mm;margin:19mm 3mm 5mm;font-size:10pt;font-weight:bold}.s1-signatures span{border-top:1px solid #777;padding:2mm 1mm 0;min-width:24mm;text-align:center}.s1-note{margin:3mm 0;font-size:9pt;white-space:pre-wrap;overflow-wrap:anywhere}.s1-bottom{margin-top:auto;padding-top:6mm;font-size:9pt;line-height:1.22}.s1-bottom ol{margin:0;padding-left:4mm}.s1-contacts{margin-top:5mm;display:flex;justify-content:space-between;gap:4mm;flex-wrap:wrap;font-size:10pt;overflow-wrap:anywhere}.s1-page-number{text-align:right;font-size:8pt;margin-top:2mm}
@page{size:A4 portrait;margin:0}
@media print{html,body,#root{width:210mm!important;min-width:0!important;margin:0!important;padding:0!important}#root{display:block!important}body *{visibility:hidden}#hall-ticket-s1-print,#hall-ticket-s1-print *{visibility:visible}.MuiDrawer-root,.MuiAppBar-root,.no-print{display:none!important}main,.s1-preview{height:auto!important;overflow:visible!important}#hall-ticket-s1-print{position:absolute;left:0;top:0;width:210mm;margin:0}.s1-sheet{height:297mm;margin:0;print-color-adjust:exact;-webkit-print-color-adjust:exact}}
`;
function dateParts(value){
 if(!value)return ['',''];
 const date=/^\d{4}-\d{2}-\d{2}$/.test(text(value))?new Date(`${value}T00:00:00+05:30`):new Date(value);
 if(!Number.isFinite(date.getTime()))return [text(value),''];
 return [date.toLocaleDateString('en-GB',{timeZone:'Asia/Kolkata'}),date.toLocaleDateString('en-GB',{weekday:'long',timeZone:'Asia/Kolkata'})];
}
function Card({ticket,rows,options,page,total,deputyCoe=false,signatureLabel}){
 const institution=ticket.institution||{},student=ticket.student||{},exam=ticket.exam||{},row=ticket.rows?.[0]||{},master=ticket.institutionMaster||{};
 const school=first(options.school,master.institution,institution.institutionname);
 const university=first(institution.university,master.university,institution.institutionname);
 const program=first(exam.program,student.program,row.program),code=first(exam.programcode,student.programcode,row.programcode),batch=first(student.admissionyear,student.academicyear,row.academicyear);
 const programme=program+(code?` (${code}${batch?`-${batch}`:''})`:'');
 const photo=image(first(student.photo,student.photolink,student.profilephoto)),signature=image(first(ticket.studentSignature?.signaturelink,student.signaturelink)),logo=image(first(institution.logolink,institution.logo));
 const seat=[...new Set((ticket.rows||[]).map(r=>first(r.seatno,r.examseatno)).filter(Boolean))].join(', ');
 const details=[['Programme:',programme],['Examination:',first(exam.exam,exam.examname,row.exam)],['Semester:',roman(first(row.semester,student.semester,exam.semester))],['Student Name:',first(student.name,row.student)],['Enrollment No.:',first(student.regno,row.regno)],['Seat No.:',seat],['Exam Type:',first(options.examtype,ticket.examMaster?.type,row.examtype,exam.examtype)]];
 return <article className="s1-sheet">
  <header className="s1-brand">{logo&&<img className="s1-logo" src={logo} alt="Institution logo"/>}<h2>{school}</h2><div className="s1-address">{[university,institution.address].filter(Boolean).join(', ')}</div></header>
  <div className="s1-title">EXAMINATION HALL TICKET</div>
  <table className="s1-student"><colgroup><col style={{width:'28mm'}}/><col/><col style={{width:'31mm'}}/></colgroup><tbody>{details.map(([label,value],index)=><tr key={label}><th>{label}</th><td>{value||'\u00a0'}</td>{index===0&&<td rowSpan={6} className="s1-photo-cell">{photo?<img className="s1-photo" src={photo} alt="Student passport"/>:'Passport Photo'}</td>}{index===6&&<td className="s1-sign-cell">{signature&&<img className="s1-student-sign" src={signature} alt="Student signature"/>}Student Signature</td>}</tr>)}</tbody></table>
  <table className="s1-courses"><colgroup>{[14,13,20,37,16].map(width=><col key={width} style={{width:`${width}%`}}/>)}</colgroup><thead><tr>{['Date','Day','Timing','Subject','Invigilator Sign'].map(label=><th key={label}>{label}</th>)}</tr></thead><tbody>{rows.map((course,index)=>{const [date,day]=dateParts(course.examdate);return <tr key={course._id||index}><td>{date}</td><td>{day}</td><td>{first(course.examtime,course.examslot)}</td><td>{course.course}</td><td/></tr>;})}</tbody></table>
  {options.note&&<div className="s1-note"><b>Important Note: </b>{options.note}</div>}
  <div className="s1-signatures"><span>Stamp</span><span style={deputyCoe?{position:'relative'}:undefined}>{deputyCoe&&image(ticket.deputyCoeSignature?.signaturelink)&&<img src={image(ticket.deputyCoeSignature.signaturelink)} alt={signatureLabel?signatureLabel+' signature':'Deputy COE signature'} style={{position:'absolute',bottom:'100%',left:'50%',transform:'translateX(-50%)',width:'35mm',height:'15mm',objectFit:'contain',marginBottom:'1mm'}}/>}{signatureLabel?'('+signatureLabel+')':deputyCoe?'(Deputy COE)':'(Deputy Registrar)'}</span><span>(Director)</span></div>
  <footer className="s1-bottom"><b>Instructions:</b><ol>{instructions.map(item=><li key={item}>{item}</li>)}</ol><div className="s1-contacts">{options.website&&<span>website: {options.website}</span>}{options.email&&<span>Email: {options.email}</span>}{options.phone&&<span>Phone: {options.phone}</span>}</div>{!options.website&&!options.email&&!options.phone&&institution.contactusdetails&&<div className="s1-contacts">{institution.contactusdetails}</div>}{total>1&&<div className="s1-page-number">Page {page} of {total}</div>}</footer>
 </article>;
}
export default function HallTicketS1Print({tickets=[],options={},deputyCoe=false,signatureLabel}){
 const pages=tickets.filter(item=>item.ticket).flatMap(({ticket})=>{const rows=deputyCoe?[...(ticket.rows||[])]:admitCard2bRows(ticket.rows||[]),count=Math.max(1,Math.ceil(rows.length/8));return Array.from({length:count},(_,index)=>({ticket,rows:rows.slice(index*8,(index+1)*8),page:index+1,total:count}));});
 if(!pages.length)return null;
 return <div className="s1-preview"><style>{s1Styles}</style><div id="hall-ticket-s1-print" className="s1-root">{pages.map((item,index)=><Card key={`${item.ticket.student?.regno}-${index}`} {...item} options={options} deputyCoe={deputyCoe} signatureLabel={signatureLabel}/>)}</div></div>;
}
