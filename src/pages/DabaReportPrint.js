const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const image = value => /^https?:\/\//i.test(String(value || '')) ? escape(value) : '';
export function dabaGroups(rows) {
  const groups = new Map();
  rows.forEach(row => {
    const key = JSON.stringify([row.examdate, row.examslot, row.campus, row.building, row.examroom, row.blockno, row.section]);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  });
  return [...groups.values()].flatMap(rows => {
    const sorted = [...rows].sort((a, b) => String(a.examseatno || a.seatno || a.regno || '').localeCompare(String(b.examseatno || b.seatno || b.regno || ''), undefined, { numeric: true }));
    return Array.from({ length: Math.ceil(sorted.length / 8) }, (_, i) => sorted.slice(i * 8, i * 8 + 8));
  });
}
export const dabaStyles = `
@page{size:A4 portrait;margin:5mm}*{box-sizing:border-box}html,body{margin:0;padding:0;background:#fff;color:#000;font-family:Arial,sans-serif}
.daba-page{width:200mm;min-height:286mm;position:relative;padding-bottom:10mm;break-after:page;page-break-after:always;font-size:9pt}
.daba-page:last-child{break-after:auto;page-break-after:auto}.daba-head{position:relative;min-height:23mm;text-align:center;padding:1mm 20mm}
.daba-head img{position:absolute;left:1mm;top:1mm;width:18mm;height:18mm;object-fit:contain}.daba-head h1{font-size:12pt;margin:0 0 2mm}.daba-head p{margin:1mm 0}.daba-meta{border:1px solid #000;padding:2mm;margin:2mm 0;display:grid;grid-template-columns:1fr 1fr;gap:2mm;overflow-wrap:anywhere}
.daba-table{width:100%;border-collapse:collapse;table-layout:fixed}.daba-table th,.daba-table td{border:1px solid #000;padding:1mm;text-align:center;vertical-align:middle;overflow-wrap:anywhere}.daba-table th{height:12mm;font-size:9pt}.daba-table tbody tr{height:25mm;break-inside:avoid}.daba-table td:first-child{text-align:left}.daba-photo{display:block;width:18mm;height:21mm;object-fit:contain;margin:auto}.daba-footer{position:absolute;bottom:1mm;left:0;right:0;text-align:right;font-size:8pt}
@media print{html,body{width:200mm;margin:0!important;padding:0!important}.daba-page{margin:0!important}}
`;
export function dabaMarkup(data, { detailedFooter = false, hideRoomBlock = false, title = 'DABA report new', headerStatus = '' } = {}) {
  const institution = data.institution || {}, groups = dabaGroups(data.rows || []);
  let serial = 0;
  return groups.map((rows, index) => {
    const first = rows[0], date = first.examdate ? new Date(first.examdate) : null;
    const dateLabel = date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' }) : '';
    return `<article class="daba-page"><header class="daba-head">${image(institution.logolink) ? `<img src="${image(institution.logolink)}" alt="Institution logo">` : ''}<h1>${escape(institution.institutionname)}</h1><p>${escape(institution.address)}</p><p><b>${escape(title)}</b></p></header>
    <div class="daba-meta"><span>Exam: ${escape(data.exam?.examname || data.exam?.exam || first.exam)}</span><span>Exam code: ${escape(data.exam?.examcode)}</span><span>Program: ${escape(data.course?.program)} (${escape(data.course?.programcode)})</span><span>Course: ${escape(data.course?.course)} (${escape(data.course?.coursecode)})</span><span>Date: ${escape(dateLabel)} | Time: ${escape(first.examslot)}</span>${headerStatus ? `<span class="daba-status">Status: ${escape(headerStatus)}</span>` : ''}${hideRoomBlock ? '' : `<span>Room: ${escape(first.examroom)} | Block: ${escape(first.blockno)}</span>`}</div>
    <table class="daba-table"><colgroup>${[5,17,18,12,11,13,13,11].map(width => `<col style="width:${width}%">`).join('')}</colgroup><thead><tr>${['Sl no','Enrollment no','Student name','Photo','A/B Serial no','Candidate signature','Invigilator signature','CHO signature'].map(label => `<th>${label}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr><td>${++serial}</td><td>${escape(row.regno)}</td><td>${escape(row.student)}</td><td>${image(row.photo) ? `<img class="daba-photo" src="${image(row.photo)}" alt="Student photo">` : ''}</td><td></td><td></td><td></td><td></td></tr>`).join('')}</tbody></table>${detailedFooter ? `<footer class="daba-footer daba-footer-detailed"><div class="daba-footer-left"><b>[Signature and Seal of Center Supdt.]</b><p><i>Note: CHO=Candidate Handing Over</i></p></div><div class="daba-page-number">Page ${index + 1} of ${groups.length}</div><div class="daba-footer-right"><b>Signature of Invigilator with Date</b><p>Name :</p></div></footer>` : `<footer class="daba-footer">Page ${index + 1} of ${groups.length}</footer>`}</article>`;
  }).join('');
}
