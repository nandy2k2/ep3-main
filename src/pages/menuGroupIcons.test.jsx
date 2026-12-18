import React from 'react';
import DomainAddIcon from '@mui/icons-material/DomainAdd';
import PriceChangeIcon from '@mui/icons-material/PriceChange';
import PolicyIcon from '@mui/icons-material/Policy';
import {menuitemsall} from './menuall';

test('new setup, fee and audit groups have distinct, non-reused heading icons',()=>{
  const groups=React.Children.toArray(menuitemsall().props.children)
    .filter(node=>React.isValidElement(node)&&Array.isArray(node.props.children))
    .map(node=>React.Children.toArray(React.Children.toArray(node.props.children)[0]?.props?.children));
  for(const [title,Icon] of [['University setup',DomainAddIcon],['Fee configuration new',PriceChangeIcon],['Audit log',PolicyIcon]]){
    const group=groups.find(children=>children.some(child=>child.props?.children===title));
    expect(group).toBeDefined();
    expect(group.some(child=>child.type===Icon)).toBe(true);
    expect(groups.filter(children=>children.some(child=>child.type===Icon))).toHaveLength(1);
  }
});
