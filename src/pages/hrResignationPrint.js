import { esc, preview } from './antiRaggingPrint';
export { preview };
const date = v => v ? new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata',
  day: '2-digit',
  month: 'long',
  year: 'numeric'
}).format(new Date(String(v).length === 10 ? v + 'T12:00:00Z' : v)) : '-';
export function letterHtml({
  row,
  employee,
  institution: i,
  type,
  issuedon
}) {
  if (!i?.institutionname) throw Error('Configure Institution details name, logo and address before printing');
  const future = row.lastworkingdate > issuedon;
  return '<style>@page{size:A4;margin:20mm}body{font:12pt Arial;line-height:1.75}header img{max-height:22mm;max-width:50mm;object-fit:contain}h2{font-size:18pt;text-align:center;margin:12mm 0}p{text-align:justify}.meta{text-align:right}</style><header>' + (/^https?:\/\//i.test(i.logolink || '') ? '<img src="' + esc(i.logolink) + '" alt="Institution logo">' : '') + '<h1>' + esc(i.institutionname) + '</h1><p style="text-align:center">' + esc(i.address) + '</p></header><p class="meta">Date: ' + esc(date(issuedon)) + '<br>Reference: ' + esc(row._id) + '</p><h2>' + esc(type === 'Relieving' ? 'RELIEVING LETTER' : 'EXPERIENCE LETTER') + '</h2><p>To,<br><strong>' + esc(employee.name) + '</strong><br>' + esc(employee.designation || 'Employee') + '<br>' + esc(employee.department) + '</p>' + (type === 'Relieving' ? '<p>This is to acknowledge the resignation dated ' + esc(date(row.resignationdate)) + '. Your resignation has completed the prescribed approval process. You ' + (future ? 'will be relieved' : 'are relieved') + ' from your responsibilities at ' + esc(i.institutionname) + ' effective close of business on <strong>' + esc(date(row.lastworkingdate)) + '</strong>.</p><p>Your service commenced on ' + esc(date(employee.joiningdate)) + '. We thank you for your contribution and wish you success in your future endeavours.</p>' : '<p>This is to certify that <strong>' + esc(employee.name) + '</strong> served at ' + esc(i.institutionname) + ' from <strong>' + esc(date(employee.joiningdate)) + '</strong> to <strong>' + esc(date(row.lastworkingdate)) + '</strong>, in the capacity of ' + esc(employee.designation || employee.role || 'Employee') + (employee.department ? ' in the ' + esc(employee.department) + ' department' : '') + '.</p><p>This letter confirms the service dates recorded in our employee and approved resignation records. We wish the employee success in future endeavours.</p>') + '<p style="margin-top:20mm">For ' + esc(i.institutionname) + '<br><br><br>Authorized signatory</p>';
}
