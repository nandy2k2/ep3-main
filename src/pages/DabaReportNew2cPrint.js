import {dabaNew2Markup,dabaNew2Styles} from './DabaReportNew2Print';
export const dabaNew2cStyles=dabaNew2Styles+`
.daba2-page{padding-bottom:16mm}
.daba2-table tbody tr.daba2c-summary{height:8mm;break-inside:avoid;page-break-inside:avoid}
.daba2-table .daba2c-summary td{padding:1mm 2mm;text-align:left;background:#f2f4f6;font-size:8.5pt;font-weight:bold;line-height:1.2}
.daba2c-summary-value{display:inline-block;min-width:10mm;margin-left:2mm;text-align:center}
.daba2c-summary-blank{display:inline-block;min-width:12mm;height:4mm;margin-left:2mm;border-bottom:1px solid #000;vertical-align:middle}
`;
export function dabaNew2cMarkup(data,status='Main'){
 const total=data.rows?.length||0;
 const finalTableRow=`<tr class="daba2c-summary"><td colspan="3">Total students appeared:<strong class="daba2c-summary-value">${total}</strong></td><td colspan="3">Total students present:<span class="daba2c-summary-blank" aria-label="Total students present (blank)"></span></td><td colspan="2">Total students absent:<span class="daba2c-summary-blank" aria-label="Total students absent (blank)"></span></td></tr>`;
 return dabaNew2Markup(data,status,{finalTableRow});
}
