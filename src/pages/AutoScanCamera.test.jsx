import React from 'react';
import {act,fireEvent,render,screen} from '@testing-library/react';
import Camera from './AutoScanCamera';
import {canvasBlob} from '../utils/scanPages';
jest.mock('../utils/scanPages',()=>({canvasBlob:jest.fn()}));
let pattern,stop;
beforeEach(()=>{
 jest.useFakeTimers();pattern=0;stop=jest.fn();
 Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:jest.fn().mockResolvedValue({getTracks:()=>[{stop}]}),enumerateDevices:jest.fn().mockResolvedValue([])}});
 jest.spyOn(HTMLMediaElement.prototype,'play').mockResolvedValue();
 jest.spyOn(HTMLCanvasElement.prototype,'getContext').mockImplementation(()=>({drawImage:jest.fn(),getImageData:()=>({data:Array.from({length:96*72*4},(_,i)=>i%4===3?255:((Math.floor(i/4)+pattern)%2?230:20))})}));
 canvasBlob.mockResolvedValue(new Blob(['page'],{type:'image/jpeg'}));
});
afterEach(()=>{jest.useRealTimers();jest.restoreAllMocks();});
async function open(){fireEvent.click(screen.getByRole('button',{name:'Open camera'}));await screen.findByText('Camera active');const v=screen.getByLabelText('Camera preview');Object.defineProperties(v,{videoWidth:{configurable:true,value:800},videoHeight:{configurable:true,value:1000}});fireEvent.canPlay(v);}
async function tick(ms){await act(async()=>{jest.advanceTimersByTime(ms);});}
test('timer captures repeatedly, stops immediately, and camera tracks are cleaned up',async()=>{
 const capture=jest.fn().mockResolvedValue(true);const {unmount}=render(<Camera onCapture={capture} onError={jest.fn()} onImport={jest.fn()}/>);await open();
 fireEvent.change(screen.getByLabelText(/Interval/),{target:{value:'1'}});fireEvent.click(screen.getByRole('button',{name:'Start automatic scan'}));await tick(1000);expect(capture).toHaveBeenCalledTimes(1);expect(capture).toHaveBeenLastCalledWith(expect.any(Blob),{automatic:true});await tick(1000);expect(capture).toHaveBeenCalledTimes(2);
 fireEvent.click(screen.getByRole('button',{name:'Stop automatic scan'}));await tick(5000);expect(capture).toHaveBeenCalledTimes(2);unmount();expect(stop).toHaveBeenCalled();
});
test('auto detect captures first stable page, skips unchanged frames, then captures a settled page turn',async()=>{
 const capture=jest.fn().mockResolvedValue(true);render(<Camera onCapture={capture} onError={jest.fn()} onImport={jest.fn()}/>);await open();fireEvent.click(screen.getByRole('button',{name:'Auto detect'}));fireEvent.click(screen.getByRole('button',{name:'Start automatic scan'}));
 for(let i=0;i<7;i++)await tick(200);expect(capture).toHaveBeenCalledTimes(1);await tick(2000);expect(capture).toHaveBeenCalledTimes(1);pattern=1;await tick(200);for(let i=0;i<6;i++)await tick(200);expect(capture).toHaveBeenCalledTimes(2);
 fireEvent.click(screen.getByRole('button',{name:'Stop camera'}));await tick(3000);expect(capture).toHaveBeenCalledTimes(2);
});
