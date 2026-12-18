import React from 'react';
import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import {Result3Entry,Result3Filters} from './ResultProcessing3Pages';
import ep1 from '../api/ep1';
jest.mock('../api/ep1',()=>({post:jest.fn()}));
test('marks editor saves latest values without rerendering populated report siblings',()=>{
 let count=0;function Report(){count++;return <div>{Array.from({length:100},(_,i)=><span key={i}>Existing mark {i}</span>)}</div>;}
 const save=jest.fn();render(<><Report/><Result3Entry rows={[{regno:'R1',student:'One',ote1:2,revision:0},{regno:'R2',student:'Two',ote1:3,revision:0}]} fields={['ote1','ote2']} onSave={save}/></>);const before=count;
 fireEvent.change(screen.getByLabelText('R1 ote1'),{target:{value:'7.25'}});expect(count).toBe(before);expect(screen.getByLabelText('R2 ote1').value).toBe('3');fireEvent.click(screen.getByRole('button',{name:'Save selected (2)'}));expect(save.mock.calls[0][0][0].ote1).toBe('7.25');
});
test('processing view has no exam selector while entry retains it',async()=>{
 ep1.post.mockResolvedValue({data:{courses:[],exams:[],regulations:[],years:[]}});
 const utils=render(<Result3Filters view="view" onLoad={jest.fn()}/>);
 await waitFor(()=>expect(ep1.post).toHaveBeenCalled());expect(screen.queryByRole('combobox',{name:'Exam',exact:true})).toBeNull();expect(screen.getByRole('combobox',{name:'Program',exact:true})).toBeTruthy();
 utils.unmount();render(<Result3Filters view="entry" onLoad={jest.fn()}/>);expect(screen.getByRole('combobox',{name:'Exam',exact:true})).toBeTruthy();
});
