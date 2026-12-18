import React from 'react';
import {Box,Button,Checkbox,FormControlLabel,Stack} from '@mui/material';
export const groupedRules=rules=>{
 const groups=new Map();for(const row of rules){const group=row.menugroup||row.groupname||'Other';if(!groups.has(group))groups.set(group,[]);if(!groups.get(group).some(page=>page.path===row.path))groups.get(group).push({group,path:row.path,title:row.title||row.path});}
 return [...groups].map(([group,pages])=>({group,pages}));
};
export default function RoleAccessTree({catalog,selected,onChange,disabled=false}){
 const all=[...new Set(catalog.flatMap(group=>group.pages.map(page=>page.path)))],chosen=new Set(selected);
 const toggle=(paths,checked)=>onChange(checked?[...new Set([...selected,...paths])]:selected.filter(path=>!paths.includes(path)));
 return <Stack spacing={1}><Stack direction="row"><Button disabled={disabled} onClick={()=>onChange(all)}>Select all</Button><Button disabled={disabled} onClick={()=>onChange([])}>Deselect all</Button></Stack><Box component="ul" role="tree" aria-label="Menu access" sx={{listStyle:'none',pl:0}}>{catalog.map(group=>{
 const paths=group.pages.map(page=>page.path),count=paths.filter(path=>chosen.has(path)).length;
 return <li role="treeitem" key={group.group}><details open><summary><FormControlLabel label={group.group} control={<Checkbox disabled={disabled} checked={count===paths.length&&count>0} indeterminate={count>0&&count<paths.length} onClick={e=>e.stopPropagation()} onChange={e=>toggle(paths,e.target.checked)}/>}/></summary><Box component="ul" role="group" sx={{listStyle:'none',pl:4}}>{group.pages.map(page=><li role="treeitem" key={page.path}><FormControlLabel label={page.title} control={<Checkbox disabled={disabled} checked={chosen.has(page.path)} onChange={e=>toggle([page.path],e.target.checked)}/>}/></li>)}</Box></details></li>;
 })}</Box></Stack>;
}
