import ep1 from '../api/ep1';
import global1 from '../pages/global1';
const cleanName=value=>{
  const name=typeof value==='object' && value ? value.name : value;
  if(typeof name!=='string')return '';
  const text=name.trim();
  return !text || /^[a-f\d]{24}$/i.test(text) || text==='[object Object]' ? '' : text;
};
export function prAssignmentPrintHeader(header,assignments=[]) {
  const matches=assignments.filter(row=>row.prnumber===header.prnumber).sort((a,b)=>{
    const stamp=row=>new Date(row.assigneddate || row.createdAt || 0).getTime() || 0;
    return stamp(b)-stamp(a);
  });
  const assignment=matches[0];
  return {...header,assignedexecutivename:cleanName(assignment?.assignedto) || cleanName(header.assignedto) || 'Unassigned',assigneddate:assignment?.assigneddate || assignment?.createdAt || header.assigneddate || null};
}
export async function loadPrAssignmentPrintHeader(header) {
  if(!header.prnumber)return prAssignmentPrintHeader(header);
  const response=await ep1.get('/api/v2/purchase2/storepoassignmentds2',{params:{colid:global1.colid,filters:JSON.stringify([{field:'prnumber',value:header.prnumber}])}});
  return prAssignmentPrintHeader(header,response.data.data || []);
}
