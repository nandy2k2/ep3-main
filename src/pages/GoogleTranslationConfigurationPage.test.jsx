import React from 'react';
import {render,screen,fireEvent,waitFor} from '@testing-library/react';
import Page from './GoogleTranslationConfigurationPage';
import ep1 from '../api/ep1';
import MenuPageShell from './MenuPageShell';
jest.mock('../api/ep1',()=>({get:jest.fn(),put:jest.fn()}));
jest.mock('./global1',()=>({token:'staff-token'}));
jest.mock('./MenuPageShell',()=>jest.fn(({children})=><div>{children}</div>));
beforeEach(()=>{ep1.get.mockReset();ep1.put.mockReset();MenuPageShell.mockClear();MenuPageShell.mockImplementation(({children})=><div>{children}</div>);ep1.get.mockResolvedValue({data:{hasKey:true,active:'Yes'}});ep1.put.mockResolvedValue({data:{hasKey:true,active:'Yes'}});});
test('saved key stays masked; typing does not rerender the menu and Save consumes the latest key',async()=>{
 render(<Page/>);const input=await screen.findByLabelText('Google Cloud Translation API key');expect(input).toHaveValue('');expect(input).toHaveAttribute('type','password');
 const menus=MenuPageShell.mock.calls.length,requests=ep1.get.mock.calls.length;
 fireEvent.change(input,{target:{value:'new-institution-api-key'}});expect(MenuPageShell).toHaveBeenCalledTimes(menus);expect(ep1.get).toHaveBeenCalledTimes(requests);
 fireEvent.click(screen.getByRole('button',{name:'Save'}));await waitFor(()=>expect(ep1.put).toHaveBeenCalledWith('/api/v2/ui-language/configuration',{active:'Yes',apikey:'new-institution-api-key'},expect.objectContaining({headers:{Authorization:'Bearer staff-token'}})));await waitFor(()=>expect(input).toHaveValue(''));
});
test('blank key preserves the saved credential while deactivating',async()=>{
 render(<Page/>);await screen.findByLabelText('Google Cloud Translation API key');fireEvent.click(screen.getByRole('checkbox',{name:'Active'}));fireEvent.click(screen.getByRole('button',{name:'Save'}));await waitFor(()=>expect(ep1.put).toHaveBeenCalledWith('/api/v2/ui-language/configuration',{active:'No'},expect.anything()));
});
