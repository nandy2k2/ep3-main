import React from 'react';
import {menuitemsall} from './menuall';
const children=node=>React.isValidElement(node)?React.Children.toArray(node.props.children):[];
const text=node=>typeof node==='string'?node:React.isValidElement(node)?(typeof node.props.primary==='string'?node.props.primary:children(node).map(text).join(' ')):'';
const links=node=>React.isValidElement(node)?[...(node.props.to?[node.props.to]:[]),...children(node).flatMap(links)]:[];
test('NEP LMS pages are part of the Integrated LMS catalog',()=>{
 const group=children(menuitemsall()).find(node=>text(children(node)[0]).trim()==='Integrated LMS');expect(group).toBeTruthy();
 expect(links(group)).toEqual(expect.arrayContaining(['/neplmsassignedcourses','/neplmscourseworkspace','/internal-marks-entry']));
});
