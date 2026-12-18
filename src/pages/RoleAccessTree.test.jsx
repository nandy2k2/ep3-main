import React,{useState} from 'react';
import {render,screen,fireEvent} from '@testing-library/react';
import RoleAccessTree from './RoleAccessTree';
const catalog=[{group:'Group',pages:[{title:'One',path:'/one'},{title:'Two',path:'/two'}]}];
function Example(){const [selected,setSelected]=useState(['/one']);return <RoleAccessTree catalog={catalog} selected={selected} onChange={setSelected}/>;}
test('assigned pages start checked and group/all checkboxes update the tree',()=>{
 render(<Example/>);expect(screen.getByRole('tree')).toBeInTheDocument();expect(screen.getByLabelText('One')).toBeChecked();expect(screen.getByLabelText('Two')).not.toBeChecked();
 fireEvent.click(screen.getByLabelText('Group'));expect(screen.getByLabelText('Two')).toBeChecked();
 fireEvent.click(screen.getByRole('button',{name:'Deselect all'}));expect(screen.getByLabelText('One')).not.toBeChecked();
 fireEvent.click(screen.getByRole('button',{name:'Select all'}));expect(screen.getByLabelText('One')).toBeChecked();expect(screen.getByLabelText('Two')).toBeChecked();
});
