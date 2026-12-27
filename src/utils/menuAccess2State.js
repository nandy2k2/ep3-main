import { movedRule } from './movedPages';
export function roleMenuPages(catalog, rules, role) {
  const normalizedRole=String(role||'').trim().toLowerCase();
  const saved = new Map(rules.map(movedRule).filter(row=>String(row.role||'').trim().toLowerCase()===normalizedRole).map(row => [row.path, row]));
  const pages = new Map();
  for (const group of catalog) for (const page of group.pages) {
    const rule = saved.get(page.path);
    if (pages.has(page.path) && (!rule || rule.menugroup !== group.group || pages.get(page.path).menugroup === group.group)) continue;
    const access = rule?.access || 'Deny';
    pages.set(page.path, { path: page.path, title: page.title, menugroup: group.group, groupname: access === 'Allow' ? rule?.groupname || group.group : group.group, displaytitle: access === 'Allow' ? rule?.displaytitle || '' : '', groupdisplaytitle: access === 'Allow' ? rule?.groupdisplaytitle || '' : '', grouporder:access==='Allow'?rule?.grouporder??'':'',access });
  }
  for (const row of saved.values()) if (!pages.has(row.path)) pages.set(row.path, { ...row, groupname: row.access === 'Allow' ? row.groupname || row.menugroup : row.menugroup, displaytitle: row.access === 'Allow' ? row.displaytitle || '' : '', groupdisplaytitle: row.access === 'Allow' ? row.groupdisplaytitle || '' : '',grouporder:row.access==='Allow'?row.grouporder??'':'' });
  return [...pages.values()];
}
export function catalogGroupPages(catalog, name) {
  return [...new Map((catalog.find(group=>group.group===name)?.pages||[]).map(page=>[page.path,{...page,menugroup:name}])).values()];
}
export function menu2Groups(pages) {
  const groups = new Map();
  for (const page of pages) {
    const name = page.groupname || page.menugroup;
    if (!groups.has(name)) groups.set(name, { name, display: '', pages: [] });
    if (page.access === 'Allow' && page.groupdisplaytitle) groups.get(name).display = page.groupdisplaytitle;
    if(page.access==='Allow'&&page.grouporder!==''&&page.grouporder!=null)groups.get(name).order=page.grouporder;
    groups.get(name).pages.push(page);
  }
  return [...groups.values()].sort((a,b)=>(a.order==null?Infinity:Number(a.order))-(b.order==null?Infinity:Number(b.order)));
}
const savedFields = ['path','title','menugroup','groupname','displaytitle','groupdisplaytitle','access','grouporder'];
export function changedMenuPages(previous, next) {
  const byPath = new Map(previous.map(page => [page.path,page]));
  return next.filter(page => { const old=byPath.get(page.path); return !old || savedFields.some(field => String(old[field]??'') !== String(page[field]??'')); });
}
export function groupAccessPages(pages, catalog, name, selectedPaths, display, heading=name,grouporder='') {
  const available = new Set(catalog.find(group => group.group === name)?.pages.map(page => page.path) || []);
  const selected = new Set(selectedPaths);
  return pages.map(page => !available.has(page.path) ? page.access==='Allow'&&(page.groupname||page.menugroup)===heading?{...page,grouporder}:page : selected.has(page.path) ? { ...page,menugroup:name,groupname:heading,groupdisplaytitle:display,grouporder,access:'Allow' } : page.access==='Allow'&&(page.groupname||page.menugroup)===heading ? { ...page,access:'Deny',displaytitle:'',groupdisplaytitle:'',groupname:page.menugroup,grouporder:'' } : page);
}
export function assignedHeadingPages(pages,catalog,source,heading) {
  const assigned=new Set(pages.filter(page=>page.access==='Allow'&&(page.groupname||page.menugroup)===heading).map(page=>page.path));
  return catalogGroupPages(catalog,source).filter(page=>assigned.has(page.path));
}
