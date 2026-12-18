import React from 'react';
import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import HeygenSettingsPage from './HeygenSettingsPage';
import ep1 from '../api/ep1';
jest.mock('../api/ep1',()=>({get:jest.fn(),post:jest.fn()}));
const mockShell=jest.fn();jest.mock('./MenuPageShell',()=>function Shell({children}){mockShell();return <div>{children}</div>;});
test('editing a key is local and save consumes the latest values without client tenant overrides',async()=>{
 ep1.get.mockResolvedValue({data:{hasKey:true,active:'No',voiceid:'voice1',voicename:'Voice one',model:'heygen-avatar-6-turbo'}});ep1.post.mockResolvedValue({data:{hasKey:true,active:'No',voiceid:'voice1',model:'heygen-avatar-6-turbo'}});
 render(<HeygenSettingsPage/>);await waitFor(()=>expect(screen.getByLabelText('Replace API key')).not.toBeDisabled());const renders=mockShell.mock.calls.length,calls=ep1.get.mock.calls.length;
 fireEvent.change(screen.getByLabelText('Replace API key'),{target:{value:'new-secret'}});expect(mockShell).toHaveBeenCalledTimes(renders);expect(ep1.get).toHaveBeenCalledTimes(calls);fireEvent.click(screen.getByRole('button',{name:'Save configuration'}));await waitFor(()=>expect(ep1.post).toHaveBeenCalledWith('/api/v2/heygen-settings',expect.objectContaining({apikey:'new-secret',voiceid:'voice1'}),expect.any(Object)));expect(await screen.findByText('HeyGen configuration saved.')).toBeTruthy();expect(screen.getByLabelText('Replace API key')).toHaveValue('');
});
test('first-time setup keeps voice actions enabled and saves the key before loading voices',async()=>{
 ep1.get.mockImplementation(url=>Promise.resolve({data:url.endsWith('/voices')?{voices:[{id:'v1',name:'Voice',language:'en'}],next:''}:{hasKey:false,active:'No',voiceid:'',model:'heygen-avatar-6-turbo'}}));ep1.post.mockResolvedValue({data:{hasKey:true}});
 render(<HeygenSettingsPage/>);await waitFor(()=>expect(screen.getByRole('button',{name:'Load voices',exact:true})).not.toBeDisabled());expect(screen.getByRole('button',{name:'Upload custom voice',exact:true})).not.toBeDisabled();
 fireEvent.change(screen.getByLabelText('API key'),{target:{value:'first-key'}});fireEvent.click(screen.getByRole('button',{name:'Load voices',exact:true}));await waitFor(()=>expect(ep1.post).toHaveBeenCalledWith('/api/v2/heygen-settings/key',{apikey:'first-key'},expect.any(Object)));expect(await screen.findByText('1 active voices loaded.')).toBeTruthy();
});
test('missing key produces a prompt instead of permanently greyed buttons',async()=>{
 ep1.get.mockResolvedValue({data:{hasKey:false,active:'No',voiceid:'',model:'heygen-avatar-6-turbo'}});
 render(<HeygenSettingsPage/>);await waitFor(()=>expect(screen.getByRole('button',{name:'Upload custom voice',exact:true})).not.toBeDisabled());fireEvent.click(screen.getByRole('button',{name:'Upload custom voice',exact:true}));expect(await screen.findByText(/Enter your HeyGen API key first, then click/)).toBeTruthy();await waitFor(()=>expect(screen.getByRole('button',{name:'Load voices',exact:true})).not.toBeDisabled());
});
