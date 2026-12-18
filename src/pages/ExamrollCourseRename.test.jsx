import React from 'react';
import {render,screen,fireEvent,waitFor} from '@testing-library/react';
import Editor from './ExamrollCourseRename';
import ep1 from '../api/ep1';
jest.mock('../api/ep1',()=>({get:jest.fn(),post:jest.fn()}));
jest.mock('./global1',()=>({token:'mock'}));
const row={_id:'1',academicyear:'2026',exam:'Final',examcode:'E1',program:'Science',programcode:'P1',course:'Maths',coursecode:'M1'};
beforeEach(()=>{ep1.get.mockResolvedValue({data:{rows:[row]}});ep1.post.mockResolvedValue({data:{message:'650 examroll entries updated'}});jest.spyOn(window,'confirm').mockReturnValue(true);});
async function select(label,name){fireEvent.mouseDown(screen.getByRole('combobox',{name:label}));fireEvent.click(await screen.findByRole('option',{name}));}
test('cascaded codes are automatic, typing is local and immediate Update sends exact old selection plus latest values',async()=>{
 const parent=jest.fn(),grid=jest.fn();function Parent(){parent();grid();return <Editor/>;}render(<Parent/>);
 await select('Academic year','2026');await select('Exam','Final (E1)');await select('Program','Science (P1)');await select('Course','Maths (M1)');
 expect(screen.getByLabelText('Current course code')).toHaveValue('M1');expect(screen.getByLabelText('Exam code')).toHaveValue('E1');expect(screen.getByLabelText('Program code')).toHaveValue('P1');
 const parents=parent.mock.calls.length,grids=grid.mock.calls.length,requests=ep1.get.mock.calls.length;
 fireEvent.change(screen.getByLabelText('New course name'),{target:{value:'New Mathematics'}});fireEvent.change(screen.getByLabelText('New course code'),{target:{value:'MNEW'}});expect(parent.mock.calls.length).toBe(parents);expect(grid.mock.calls.length).toBe(grids);expect(ep1.get.mock.calls.length).toBe(requests);
 fireEvent.click(screen.getByRole('button',{name:'Update course in examroll'}));await waitFor(()=>expect(ep1.post).toHaveBeenCalledWith('/api/v2/conductexam/examroll-edit/rename',{academicyear:'2026',exam:'Final',examcode:'E1',program:'Science',programcode:'P1',course:'Maths',coursecode:'M1',newcourse:'New Mathematics',newcoursecode:'MNEW'},expect.anything()));await screen.findByText('650 examroll entries updated');expect(screen.getByLabelText('New course name')).toHaveValue('');
});
test('upstream selection clears course and unsaved rename values; Add opens an embedded source popup',async()=>{
 render(<Editor/>);await select('Academic year','2026');await select('Exam','Final (E1)');await select('Program','Science (P1)');await select('Course','Maths (M1)');fireEvent.change(screen.getByLabelText('New course name'),{target:{value:'Draft'}});
 fireEvent.click(screen.getByRole('combobox',{name:'Exam'}).parentElement.querySelector('button[title="Clear"]'));expect(screen.getByLabelText('New course name')).toHaveValue('');expect(screen.getByRole('button',{name:'Update course in examroll'})).toBeDisabled();
 await select('Course','+ Add Course');expect(await screen.findByTitle('Examroll source')).toHaveAttribute('src','/examroll?embedded=1');
});
test('classification section submits selected courses, multiple fields and one type without renaming courses',async()=>{
 ep1.post.mockClear();const onUpdated=jest.fn();render(<Editor classification onUpdated={onUpdated}/>);
 await select('Academic year','2026');await select('Exam','Final (E1)');await select('Program','Science (P1)');
 await select('Courses','Maths (M1)');fireEvent.keyDown(screen.getByRole('combobox',{name:'Courses'}),{key:'Escape'});
 await select('Fields to update','papertype');fireEvent.keyDown(screen.getByRole('combobox',{name:'Fields to update'}),{key:'Escape'});
 await select('Fields to update','subjecttype');fireEvent.keyDown(screen.getByRole('combobox',{name:'Fields to update'}),{key:'Escape'});
 await select('Type to apply','Lab');fireEvent.click(screen.getByRole('button',{name:'Update types in examroll'}));
 await waitFor(()=>expect(ep1.post).toHaveBeenCalledWith('/api/v2/conductexam/examroll-edit/classification',{academicyear:'2026',exam:'Final',examcode:'E1',program:'Science',programcode:'P1',courses:[{course:'Maths',coursecode:'M1'}],fields:['papertype','subjecttype'],value:'Lab'},expect.anything()));
 await waitFor(()=>expect(onUpdated).toHaveBeenCalled());expect(screen.queryByLabelText('New course name')).not.toBeInTheDocument();
});
