const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const image=value=>/^https?:\/\//i.test(String(value||''))?esc(value):'';
const text=value=>String(value??'').trim();
const joined=values=>[...new Set(values.map(text).filter(Boolean))].join(', ');
const compare=new Intl.Collator('en',{sensitivity:'base',numeric:true});
export function dabaNew2Groups(rows=[]){
 const sorted=[...rows].sort((a,b)=>compare.compare(text(a.regno),text(b.regno))||compare.compare(text(a.student),text(b.student))||compare.compare(text(a._id),text(b._id)));
 return Array.from({length:Math.ceil(sorted.length/4)},(_,index)=>sorted.slice(index*4,index*4+4));
}
export const dabaNew2Styles=`
@page{size:A4 landscape;margin:8mm}*{box-sizing:border-box}html,body{margin:0;padding:0;background:#fff;color:#000;font-family:Arial,sans-serif;width:281mm}
.daba2-page{width:281mm;height:194mm;position:relative;padding-bottom:18mm;break-after:page;page-break-after:always;font-size:10pt}.daba2-page:last-child{break-after:auto;page-break-after:auto}
.daba2-head{display:grid;grid-template-columns:26mm minmax(0,1fr);gap:3mm;min-height:52mm;margin-bottom:2mm;align-items:start}
.daba2-logo{text-align:center;padding-top:4mm;overflow-wrap:anywhere;font-size:8pt;line-height:1.15;font-weight:bold}.daba2-logo img{display:block;width:23mm;height:23mm;object-fit:contain;margin:0 auto 1mm}
.daba2-heading h1{font-family:Georgia,'Times New Roman',serif;font-size:15pt;margin:0 0 2mm;text-align:center}.daba2-heading h2{font-family:Georgia,'Times New Roman',serif;font-size:12pt;text-align:center;text-decoration:underline;margin:0 0 3mm}
.daba2-meta{display:grid;grid-template-columns:1.25fr 1fr 1fr;gap:2mm 3mm;line-height:1.2;overflow-wrap:anywhere}.daba2-meta .wide{grid-column:span 2}.daba2-meta .full{grid-column:span 3}
.daba2-table{width:100%;border-collapse:collapse;table-layout:fixed}.daba2-table th,.daba2-table td{border:1px solid #000;padding:1mm;text-align:center;vertical-align:middle;overflow-wrap:anywhere}.daba2-table th{height:11mm;font-size:10pt}.daba2-table tbody tr{height:26mm;break-inside:avoid}.daba2-table td:nth-child(3){text-align:left}.daba2-photo{display:block;width:21mm;height:23mm;object-fit:contain;margin:auto}
.daba2-footer{position:absolute;bottom:0;left:0;right:0;display:grid;grid-template-columns:1fr auto 1fr;gap:4mm;align-items:end;font-size:9pt;line-height:1.25;height:16mm}.daba2-footer p{margin:3mm 0 0}.daba2-footer-right{justify-self:end}.daba2-page-number{white-space:nowrap;font-weight:bold}
@media print{html,body{width:281mm!important;margin:0!important;padding:0!important}.daba2-page{margin:0!important;print-color-adjust:exact;-webkit-print-color-adjust:exact}}
`;
export function dabaNew2Markup(data,status='Main',{finalTableRow=''}={}){
 const institution=data.institution||{},groups=dabaNew2Groups(data.rows||[]),course=data.course||{},exam=data.exam||{},center=data.examinationCenter||{};
 const paperType=['Theory','Practical','Viva'].find(type=>type.toLowerCase()===text(course.coursetype||course.papertype).toLowerCase())||'Theory';
 return groups.map((rows,index)=>{
  const dates=joined(rows.map(row=>{const date=new Date(row.examdate);return row.examdate&&Number.isFinite(date.getTime())?date.toLocaleDateString('en-GB',{timeZone:'Asia/Kolkata'}):'';}));
  const times=joined(rows.map(row=>row.examslot));
  return `<article class="daba2-page"><header class="daba2-head"><div class="daba2-logo">${image(institution.logolink)?`<img src="${image(institution.logolink)}" alt="Institution logo">`:''}<div class="daba2-logo-name">${esc(institution.institutionname)}</div></div><div class="daba2-heading"><h1>${esc(text(institution.university)||institution.institutionname)}</h1><h2>Details of Answer Book and Attendance (DABA), ${paperType} Examination</h2><div class="daba2-meta"><div class="wide"><b>Exam Name :</b> ${esc(exam.examname||exam.exam||rows[0]?.exam)}${exam.examcode?` (${esc(exam.examcode)})`:''}</div><div><b>Name of Center :</b> <span class="daba2-center">${esc(center.centername)}</span></div><div class="full"><b>Name of Institute :</b> ${esc(institution.institutionname||course.institution)}</div><div><b>Course Name :</b> ${esc(course.program)}</div><div><b>Semester :</b> ${esc(joined(rows.map(row=>row.semester)))}</div><div><b>Status :</b> ${status==='ATKT'?'ATKT':'Main'}</div><div class="wide"><b>Subject Code and Name :</b> ${esc(course.coursecode)} &nbsp; ${esc(course.course)}</div><div><b>Date of Exam :</b> ${esc(dates)}${times?`<br><b>Time :</b> ${esc(times)}`:''}</div></div></div></header>
  <table class="daba2-table"><colgroup>${[4,12,21,11,12,13,13,14].map(width=>`<col style="width:${width}%">`).join('')}</colgroup><thead><tr>${['S.No','Enrollment No.','Name of Examinee','Photo','A/B Serial No.','Candidate Signature','Invigilator Signature','CHO Signature'].map(label=>`<th>${label}</th>`).join('')}</tr></thead><tbody>${rows.map((row,i)=>`<tr><td>${index*4+i+1}</td><td>${esc(row.regno)}</td><td class="daba2-student">${esc(row.student)}</td><td>${image(row.photo)?`<img class="daba2-photo" src="${image(row.photo)}" alt="Student photo">`:''}</td><td></td><td></td><td></td><td></td></tr>`).join('')}${index===groups.length-1?finalTableRow:''}</tbody></table>
  <footer class="daba2-footer"><div><b>[Signature and Seal of Center Supdt.]</b><p><i>Note: CHO=Candidate Handing Over</i></p></div><div class="daba2-page-number">Page ${index+1} of ${groups.length}</div><div class="daba2-footer-right"><b>Signature of Invigilator with Date</b><p>Name :</p></div></footer></article>`;
 }).join('');
}
