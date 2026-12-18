import React,{createRef} from 'react';
import {act,fireEvent,render,screen,waitFor} from '@testing-library/react';
import HeygenTalkingPhoto from './HeygenTalkingPhoto';
import ep1 from '../api/ep1';
jest.mock('../api/ep1',()=>({get:jest.fn(),post:jest.fn()}));
beforeEach(()=>{jest.clearAllMocks();jest.spyOn(HTMLMediaElement.prototype,'play').mockImplementation(()=>Promise.resolve());jest.spyOn(HTMLMediaElement.prototype,'pause').mockImplementation(()=>{});});
afterEach(()=>jest.restoreAllMocks());
test('no paid generation occurs until photo consent is confirmed',async()=>{
 ep1.get.mockResolvedValue({data:{video:null}});ep1.post.mockResolvedValue({data:{video:{status:'Processing'}}});const ref=createRef();render(<HeygenTalkingPhoto ref={ref} photo="https://example.invalid/photo.png" available onNotice={jest.fn()}/>);
 await act(async()=>ref.current.show({_id:'answer1'}));expect(ep1.post).not.toHaveBeenCalled();expect(screen.getByRole('button',{name:'Generate talking photo'})).toBeDisabled();fireEvent.click(screen.getByRole('checkbox'));fireEvent.click(screen.getByRole('button',{name:'Check status'}));await waitFor(()=>expect(screen.getByRole('button',{name:'Generate talking photo'})).not.toBeDisabled());expect(ep1.post).not.toHaveBeenCalled();fireEvent.click(screen.getByRole('button',{name:'Generate talking photo'}));await waitFor(()=>expect(ep1.post).toHaveBeenCalledWith(expect.stringContaining('/messages/answer1/video'),{consent:true},expect.any(Object)));expect(await screen.findByText('Rendering talking photo')).toBeTruthy();
});
test('completed talking photo uses a real video and replay does not generate again',async()=>{
 ep1.get.mockResolvedValue({data:{video:{status:'Completed',url:'https://cdn.example.invalid/answer.mp4'}}});const ref=createRef();render(<HeygenTalkingPhoto ref={ref} available onNotice={jest.fn()}/>);await act(async()=>ref.current.show({_id:'answer1'}));expect(screen.getByLabelText('HeyGen talking photo')).toHaveAttribute('src','https://cdn.example.invalid/answer.mp4');fireEvent.click(screen.getByRole('button',{name:'Replay'}));expect(ep1.post).not.toHaveBeenCalled();expect(HTMLMediaElement.prototype.play).toHaveBeenCalled();
});
