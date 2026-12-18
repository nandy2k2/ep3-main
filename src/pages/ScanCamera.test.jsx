import React from 'react';
import {render,screen,fireEvent,waitFor} from '@testing-library/react';
import Camera from './ScanCamera';
beforeEach(()=>{jest.spyOn(HTMLMediaElement.prototype,'play').mockResolvedValue();});
afterEach(()=>jest.restoreAllMocks());
test('stops every camera track when closed or unmounted',async()=>{
 const stop=jest.fn(),stream={getTracks:()=>[{stop}]};Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:jest.fn().mockResolvedValue(stream),enumerateDevices:jest.fn().mockResolvedValue([])}});
 const {unmount}=render(<Camera onError={jest.fn()}/>);fireEvent.click(screen.getByRole('button',{name:'Open camera'}));await screen.findByText('Camera active');fireEvent.click(screen.getByRole('button',{name:'Stop camera'}));expect(stop).toHaveBeenCalledTimes(1);
 fireEvent.click(screen.getByRole('button',{name:'Open camera'}));await screen.findByText('Camera active');unmount();expect(stop).toHaveBeenCalledTimes(2);
});
test('permission denial is reported without a capture button becoming active',async()=>{
 const onError=jest.fn();Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:jest.fn().mockRejectedValue(Object.assign(Error('denied'),{name:'NotAllowedError'}))}});
 render(<Camera onError={onError}/>);fireEvent.click(screen.getByRole('button',{name:'Open camera'}));await waitFor(()=>expect(onError).toHaveBeenCalledWith(expect.stringContaining('permission was denied')));expect(screen.getByRole('button',{name:'Capture page'})).toBeDisabled();
});
