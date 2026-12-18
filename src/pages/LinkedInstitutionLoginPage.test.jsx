import React from 'react';
import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import Page from './LinkedInstitutionLoginPage';
import ep1 from '../api/ep1';
import {continueAfterPrimaryLogin} from '../utils/twoFactorLogin';
jest.mock('../api/ep1',()=>({get:jest.fn(),post:jest.fn()}));
jest.mock('../utils/twoFactorLogin',()=>({continueAfterPrimaryLogin:jest.fn()}));
beforeEach(()=>{jest.clearAllMocks();ep1.get.mockResolvedValue({data:{rows:[{_id:'link1',institutionname:'North College'},{_id:'link2',institutionname:'South College'}]}});ep1.post.mockResolvedValue({data:{status:'Success',colid:99,authenticationcolid:42,token:'target',role:'Faculty'}});});
test('searchable dropdown sends selected mapping, successful target session uses existing authenticator flow',async()=>{
 render(<MemoryRouter initialEntries={['/linked-institution-login?colid=42']}><Page/></MemoryRouter>);
 await waitFor(()=>expect(screen.getByRole('combobox')).not.toBeDisabled());fireEvent.mouseDown(screen.getByRole('combobox'));fireEvent.change(screen.getByRole('combobox'),{target:{value:'South'}});fireEvent.click(await screen.findByRole('option',{name:'South College'}));
 fireEvent.change(screen.getByRole('textbox',{name:/Username/}),{target:{value:'faculty@test'}});fireEvent.change(screen.getByLabelText(/Password/),{target:{value:'pass'}});fireEvent.click(screen.getByRole('button',{name:'Log in'}));
 await waitFor(()=>expect(ep1.post).toHaveBeenCalledWith('/api/v2/linked-institutions/login',{colid:'42',institutionid:'link2',email:'faculty@test',password:'pass'}));await waitFor(()=>expect(continueAfterPrimaryLogin).toHaveBeenCalledWith(expect.objectContaining({colid:99,authenticationcolid:42,token:'target'}),expect.any(Function),expect.any(Object)));
});
test('invalid source colid blocks login and never requests choices',()=>{render(<MemoryRouter initialEntries={['/linked-institution-login?colid=bad']}><Page/></MemoryRouter>);expect(screen.getByText('A valid colid is required in the login link.')).toBeInTheDocument();expect(screen.getByRole('button',{name:'Log in'})).toBeDisabled();expect(ep1.get).not.toHaveBeenCalled();});
