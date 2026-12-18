export function admitCard2bRows(rows=[]){
 const rank=row=>{
  const types=[row.papertype,row.coursetype,row.type,row.subjecttype].map(value=>String(value||'').trim().toLowerCase());
  if(types.some(type=>/\bpractical\b|\blab(?:oratory)?\b/.test(type)))return 1;
  if(types.some(type=>/\bviva\b/.test(type)))return 2;
  if(/\bpractical\b|\blab(?:oratory)?\b/i.test(String(row.course||'')))return 1;
  if(types.includes('theory'))return 0;
  return /p\s*$/i.test(String(row.coursecode||''))?1:0;
 };
 return rows.map((row,index)=>({row,index})).sort((a,b)=>rank(a.row)-rank(b.row)||a.index-b.index).map(item=>item.row);
}
