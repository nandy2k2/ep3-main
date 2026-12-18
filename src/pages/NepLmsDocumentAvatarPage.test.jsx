import React from 'react';
import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import NepLmsDocumentAvatarPage,{AvatarQuestion,AvatarTranscript} from './NepLmsDocumentAvatarPage';
import ep1 from '../api/ep1';
jest.mock('../api/ep1',()=>({get:jest.fn(),post:jest.fn()}));
const mockShell=jest.fn();
jest.mock('./MenuPageShell',()=>function Shell({children}){mockShell();return <div>{children}</div>;});
test('typing stays local with a populated transcript and sends latest value',()=>{
 const ask=jest.fn(),results=jest.fn(),replay=jest.fn();function Results(){results();return <AvatarTranscript onReplay={replay} messages={Array.from({length:50},(_,i)=>({_id:String(i),question:'Question '+i,answer:'Evidence '+i,createdAt:'2026-12-15',sources:[]}))}/>;}
 render(<><Results/><AvatarQuestion enabled busy={false} onAsk={ask}/></>);const before=results.mock.calls.length;
 fireEvent.change(screen.getByLabelText('Ask about this document'),{target:{value:'Latest question'}});fireEvent.click(screen.getByTitle('Send question'));expect(ask).toHaveBeenCalledWith('Latest question');expect(results).toHaveBeenCalledTimes(before);expect(ep1.get).not.toHaveBeenCalled();expect(screen.getByLabelText('Ask about this document')).toHaveValue('');
});
test('loads saved photo and documents and retrieves only selected conversation',async()=>{
 ep1.get.mockImplementation(url=>Promise.resolve({data:url.endsWith('/options')?{configs:[{_id:'aws',name:'Campus AWS'}],ollama:[],photo:'https://example.invalid/photo.png',documents:[{_id:'doc',name:'Course.pdf'}],providerModels:{Gemini:['gemini-2.5-flash']}}:{messages:[]}}));
 render(<NepLmsDocumentAvatarPage/>);expect(await screen.findByAltText('Your avatar portrait')).toHaveAttribute('src','https://example.invalid/photo.png');
 fireEvent.mouseDown(screen.getByRole('combobox',{name:'Your documents'}));fireEvent.click(await screen.findByRole('option',{name:'Course.pdf'}));await waitFor(()=>expect(ep1.get).toHaveBeenCalledWith(expect.stringContaining('/documents/doc/messages'),expect.any(Object)));
 await waitFor(()=>expect(screen.getByLabelText('Ask about this document')).not.toBeDisabled());
 const before=mockShell.mock.calls.length,calls=ep1.get.mock.calls.length;fireEvent.change(screen.getByLabelText('Ask about this document'),{target:{value:'Question'}});expect(mockShell).toHaveBeenCalledTimes(before);expect(ep1.get).toHaveBeenCalledTimes(calls);
});
