import React from 'react';
import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import Undertaking1Page from './Undertaking1Page';
import ep1 from '../api/ep1';
import MenuPageShell from './MenuPageShell';
import {getActiveMenuPages} from './MenuAccessControlPage';
jest.mock('../api/ep1',()=>({get:jest.fn(),post:jest.fn()}));
jest.mock('./global1',()=>({colid:42,user:'admin@test',token:'session'}));
jest.mock('./MenuPageShell',()=>jest.fn());
beforeEach(()=>{jest.clearAllMocks();MenuPageShell.mockImplementation(({children})=><div>{children}</div>);ep1.get.mockResolvedValue({data:{rows:[{_id:'one',name:'Database Person',email:'person@example.com',designation:'Registrar'}]}});ep1.post.mockResolvedValue({data:{html:'<p>Database Person</p>',styles:'body{}'}});});
test('Undertaking 1 is available under User management',()=>{expect(getActiveMenuPages().find(g=>g.group==='User management').pages).toEqual(expect.arrayContaining([expect.objectContaining({path:'/undertaking-1',title:'Undertaking 1'})]));});
test('search typing is local and lazy, latest date/user submitted and preview uses returned database content',async()=>{
 render(<Undertaking1Page/>);expect(ep1.get).not.toHaveBeenCalled();
 const menus=MenuPageShell.mock.calls.length;fireEvent.change(screen.getByRole('combobox',{name:/User/}),{target:{value:'Database'}});expect(MenuPageShell).toHaveBeenCalledTimes(menus);
 fireEvent.click(await screen.findByRole('option',{name:'Database Person (person@example.com)'}));
 fireEvent.change(screen.getByLabelText(/Undertaking date/),{target:{value:'2026-12-12'}});fireEvent.click(screen.getByRole('button',{name:'Generate undertaking'}));
 await waitFor(()=>expect(ep1.post).toHaveBeenCalledWith('/api/v2/undertaking-1/generate',{userid:'one',date:'2026-12-12'},expect.anything()));
 expect(await screen.findByTitle('Undertaking 1 print preview')).toHaveAttribute('srcdoc',expect.stringContaining('Database Person'));expect(MenuPageShell).toHaveBeenCalledTimes(menus);
});
