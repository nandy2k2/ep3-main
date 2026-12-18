import {dabaMarkup,dabaStyles} from './DabaReportPrint';
export const dabaNew1Styles=`${dabaStyles}
.daba-page{height:286mm;min-height:286mm;padding-bottom:25mm}
.daba-table tbody tr{height:23mm}
.daba-photo{height:20mm}
.daba-footer-detailed{height:22mm;display:grid;grid-template-columns:1fr auto 1fr;align-items:end;gap:3mm;padding:7mm 1mm 0;text-align:left;font-size:8pt;line-height:1.3}
.daba-footer-detailed p{margin:3mm 0 0}
.daba-footer-right{justify-self:end;text-align:left}
.daba-page-number{white-space:nowrap;text-align:center;font-weight:bold}
`;
export const dabaNew1Markup=(data,status='Main')=>dabaMarkup(data,{detailedFooter:true,hideRoomBlock:true,title:'DABA report new 1',headerStatus:status==='ATKT'?'ATKT':'Main'});
