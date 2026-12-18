import React from 'react';
import {render,screen} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import Guard from './UserAccessGuard';
import global1 from './global1';
import {loadEffectiveMenu} from '../utils/effectiveMenuAccess';
jest.mock('./global1',()=>({token:'test'}));
jest.mock('../utils/effectiveMenuAccess',()=>({loadEffectiveMenu:jest.fn()}));
beforeEach(()=>{global1.role='Faculty';});
test('direct navigation to an excluded page does not mount page content',async()=>{
 loadEffectiveMenu.mockResolvedValue([{path:'/blocked',userDenied:true,access:'Deny'}]);
 render(<MemoryRouter initialEntries={['/blocked']}><Guard><div>Protected content</div></Guard></MemoryRouter>);
 expect(await screen.findByRole('alert')).toHaveTextContent('disabled for your account');expect(screen.queryByText('Protected content')).not.toBeInTheDocument();
});
test('other pages remain available',async()=>{
 loadEffectiveMenu.mockResolvedValue([{path:'/blocked',userDenied:true,access:'Deny'}]);
 render(<MemoryRouter initialEntries={['/allowed']}><Guard><div>Allowed content</div></Guard></MemoryRouter>);
 expect(await screen.findByText('Allowed content')).toBeInTheDocument();
});
test('Sysadmin can open pages without menu access checks or exclusions',()=>{
 global1.role='Sysadmin';loadEffectiveMenu.mockClear();loadEffectiveMenu.mockRejectedValue(Error('Rules unavailable'));
 render(<MemoryRouter initialEntries={['/blocked']}><Guard><div>Full access page</div></Guard></MemoryRouter>);
 expect(screen.getByText('Full access page')).toBeInTheDocument();expect(loadEffectiveMenu).not.toHaveBeenCalled();
});
