import React from 'react';
import {render,screen,fireEvent} from '@testing-library/react';
import {S1Filter,S1PrintOptions,s1NextFilters} from './HallTicketS1Controls';
test('print detail typing is isolated from navigation and a populated results grid; Apply uses latest values',()=>{
 const parent=jest.fn(),grid=jest.fn(),apply=jest.fn();function Grid(){grid();return <div>{Array.from({length:50},(_,i)=><span key={i}>{i}</span>)}</div>;}function Page(){parent();return <><nav>Menu</nav><Grid/><S1PrintOptions onApply={apply}/></>;}
 render(<Page/>);const parents=parent.mock.calls.length,grids=grid.mock.calls.length;
 fireEvent.change(screen.getByLabelText('School / institution heading'),{target:{value:'School latest'}});fireEvent.change(screen.getByLabelText('Important note (optional)'),{target:{value:'Latest note'}});expect(parent).toHaveBeenCalledTimes(parents);expect(grid).toHaveBeenCalledTimes(grids);
 fireEvent.click(screen.getByRole('button',{name:'Apply print details'}));expect(apply).toHaveBeenCalledWith(expect.objectContaining({school:'School latest',note:'Latest note'}));
});
test('source Add remains first during search, opens an embedded popup and refreshes on close',async()=>{
 const refresh=jest.fn();render(<S1Filter label="Academic Year" options={['2026-27']} onChange={jest.fn()} onSourceClosed={refresh}/>);fireEvent.mouseDown(screen.getByRole('combobox'));fireEvent.change(screen.getByRole('combobox'),{target:{value:'2026'}});
 fireEvent.click(await screen.findByRole('option',{name:'+ Add examroll entry'}));expect(screen.getByTitle('Examroll source')).toHaveAttribute('src','/examroll?embedded=1');fireEvent.click(screen.getByTitle('Close source'));expect(refresh).toHaveBeenCalledTimes(1);
});
test('exam and program codes are selected automatically only for an unambiguous matching context',()=>{
 const rows=[{academicyear:'2026',exam:'Final',examcode:'E1',program:'MBA',programcode:'MBA1'}];const exam=s1NextFilters({academicyear:'2026'},'exam','Final',rows);expect(exam.examcode).toBe('E1');expect(s1NextFilters(exam,'program','MBA',rows).programcode).toBe('MBA1');expect(s1NextFilters({academicyear:'2025'},'exam','Final',rows).examcode).toBe('');
});
