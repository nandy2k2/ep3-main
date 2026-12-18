import React from 'react';
import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import HeygenCustomVoices,{CustomVoiceForm,CustomVoiceHistory,HeygenVoiceGuide} from './HeygenCustomVoices';
import ep1 from '../api/ep1';
jest.mock('../api/ep1',()=>({get:jest.fn(),post:jest.fn()}));
beforeEach(()=>{jest.clearAllMocks();URL.createObjectURL=jest.fn(()=> 'blob:recording');URL.revokeObjectURL=jest.fn();});
test('typing is local with populated history; upload uses latest fields and reset clears them',()=>{
 const upload=jest.fn(),results=jest.fn();function Results(){results();return <CustomVoiceHistory rows={Array.from({length:30},(_,i)=>({_id:String(i),name:'Voice '+i,status:'PENDING',createdAt:'2026-12-15'}))} onCheck={jest.fn()} onSelect={jest.fn()}/>;}
 render(<><Results/><CustomVoiceForm onUpload={upload} busy={false}/></>);const before=results.mock.calls.length;
 fireEvent.change(screen.getByLabelText(/Custom voice name/),{target:{value:'Latest teaching voice'}});fireEvent.change(screen.getByLabelText('Voice recording file'),{target:{files:[new File(['ID3sample'],'recording.mp3',{type:'audio/mpeg'})]}});
 expect(screen.getByRole('button',{name:'Upload and create voice'})).toBeDisabled();fireEvent.click(screen.getByLabelText(/This is my voice/));fireEvent.click(screen.getByRole('button',{name:'Upload and create voice'}));expect(upload).toHaveBeenCalledWith(expect.objectContaining({name:'Latest teaching voice',consent:true,removeNoise:true}),expect.any(File));expect(results).toHaveBeenCalledTimes(before);expect(ep1.get).not.toHaveBeenCalled();
 fireEvent.click(screen.getByRole('button',{name:'Reset recording'}));expect(screen.getByLabelText(/Custom voice name/)).toHaveValue('');expect(screen.queryByLabelText('Recording preview')).toBeNull();
});
test('only ACTIVE custom voices can be selected and provider preview is displayed',async()=>{
 ep1.get.mockResolvedValue({data:{voices:[{_id:'v1',name:'Teaching voice',status:'PENDING',createdAt:'2026-12-15'}]}});const select=jest.fn();render(<HeygenCustomVoices open onClose={jest.fn()} onSelect={select}/>);
 await screen.findByText('Teaching voice');expect(screen.getByRole('button',{name:'Select voice'})).toBeDisabled();
 ep1.get.mockResolvedValue({data:{voice:{_id:'v1',name:'Teaching voice',voiceid:'heygen1',status:'ACTIVE',preview:'https://cdn.example.invalid/preview.wav',createdAt:'2026-12-15'}}});fireEvent.click(screen.getByRole('button',{name:'Check status'}));await waitFor(()=>expect(screen.getByRole('button',{name:'Select voice'})).not.toBeDisabled());fireEvent.click(screen.getByRole('button',{name:'Select voice'}));expect(select).toHaveBeenCalledWith({id:'heygen1',name:'Teaching voice'});expect(screen.getByLabelText('Preview Teaching voice')).toHaveAttribute('src','https://cdn.example.invalid/preview.wav');
});
test('the on-page guide provides upload, permission, selection and save instructions',()=>{render(<HeygenVoiceGuide open onClose={jest.fn()}/>);expect(screen.getByRole('heading',{name:'Custom voice guide'})).toBeTruthy();expect(screen.getByText(/first three minutes/)).toBeTruthy();expect(screen.getByText(/Save configuration on the main page/)).toBeTruthy();expect(screen.getByRole('link',{name:'HeyGen instant voice documentation'})).toBeTruthy();});
