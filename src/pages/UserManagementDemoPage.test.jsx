import React from 'react';
import {fireEvent,render,screen} from '@testing-library/react';
import {DemoQuestion,DemoSlide} from './UserManagementDemoPage';
import slides from './userManagementDemoSlides.json';
jest.mock('../api/ep1',()=>({post:jest.fn()}));
jest.mock('./MenuPageShell',()=>({children})=><div>{children}</div>);
test('question typing is isolated from navigation and populated slide, submit reads latest',()=>{
 const menu=jest.fn(()=>null),grid=jest.fn(()=>null),Menu=React.memo(menu),Grid=React.memo(grid),send=jest.fn();
 render(<><Menu/><DemoSlide slide={slides[1]} index={1}/><Grid rows={Array.from({length:100},(_,id)=>({id}))}/><DemoQuestion onSend={send}/></>);
 const before=[menu.mock.calls.length,grid.mock.calls.length];fireEvent.change(screen.getByLabelText('Ask about user management'),{target:{value:'How do I add a Faculty role?'}});expect(send).not.toHaveBeenCalled();fireEvent.click(screen.getByTitle('Send question'));expect(send).toHaveBeenCalledWith('How do I add a Faculty role?');expect(screen.getByLabelText('Ask about user management')).toHaveValue('');expect([menu.mock.calls.length,grid.mock.calls.length]).toEqual(before);
});
test('visual topics cover all requested operations with documented page references',()=>{
 expect(slides.map(s=>s.page)).toEqual(['/helpusermanagement','/non-student-user-2','/student-data-upload-3','/usercustomfields','/menu-access-control-2','/manage-access']);
 slides.forEach(s=>{expect(s.speech.length).toBeGreaterThan(100);expect(s.fields.length).toBeGreaterThan(2);});
});
test('actual screen loads automatically with visible menu path and full address and changes with topic',()=>{
 const {rerender}=render(<DemoSlide slide={slides[1]} index={1}/>);
 expect(screen.getByText('User management > Non Student User 2')).toBeVisible();
 expect(screen.getByText(window.location.origin+'/non-student-user-2')).toBeVisible();
 expect(screen.getByTitle('Actual screen: Add a non-student user')).toHaveAttribute('src','/non-student-user-2?embedded=1');
 expect(screen.getByTitle('Actual screen: Add a non-student user')).toHaveAttribute('inert','');
 rerender(<DemoSlide slide={slides[3]} index={3}/>);
 expect(screen.getByTitle('Actual screen: Add additional user fields')).toHaveAttribute('src','/usercustomfields?embedded=1');
 expect(screen.queryByText('Example configuration')).not.toBeInTheDocument();
 slides.forEach(s=>expect(s.speech).toContain('The menu path is '+s.menuPath.replaceAll(' > ', ', then ')));
});
