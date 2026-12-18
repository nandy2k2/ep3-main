import React from 'react';
import {UiText} from './Localized';
// Run only after permission matching, grouping and ordering use original strings.
export function localizeMenu(tree,rules=[]){
 const custom=new Set(rules.flatMap(row=>[row.displaytitle,row.groupdisplaytitle,row.groupname!==row.menugroup?row.groupname:null]).filter(Boolean));
 const walk=node=>{
  if(typeof node==='string')return custom.has(node)?node:<UiText text={node}/>;
  if(!React.isValidElement(node)||node.type==='style')return node;
  const props={};if(typeof node.props.primary==='string'&&!custom.has(node.props.primary))props.primary=<UiText text={node.props.primary}/>;
  if(node.props.children!==undefined)props.children=React.Children.map(node.props.children,walk);
  return React.cloneElement(node,props);
 };
 return walk(tree);
}
