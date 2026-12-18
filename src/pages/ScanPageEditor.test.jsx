import React from 'react';
import {render,screen,fireEvent,waitFor} from '@testing-library/react';
import Editor from './ScanPageEditor';
import {rotatedScanCanvas,canvasBlob,renderScanPage} from '../utils/scanPages';
jest.mock('../utils/scanPages',()=>({...jest.requireActual('../utils/scanPages'),rotatedScanCanvas:jest.fn(),canvasBlob:jest.fn(),renderScanPage:jest.fn()}));
const page={source:new Blob(['image']),edit:{crop:{x:0,y:0,width:1,height:1},rotation:0,mode:'colour'}};
beforeEach(()=>{rotatedScanCanvas.mockResolvedValue({width:800,height:1000});canvasBlob.mockResolvedValue(new Blob(['image']));renderScanPage.mockResolvedValue({blob:new Blob(['cropped']),width:700,height:900});URL.createObjectURL=jest.fn(()=> 'blob:preview');URL.revokeObjectURL=jest.fn();});
test('keyboard crop and grayscale are saved immediately with latest draft',async()=>{
 const onSave=jest.fn();render(<Editor page={page} onSave={onSave}/>);await screen.findByAltText('Page crop preview');await waitFor(()=>expect(screen.getByRole('button',{name:'Save page'})).toBeEnabled());
 fireEvent.keyDown(screen.getByRole('button',{name:'Crop nw corner'}),{key:'ArrowRight'});fireEvent.click(screen.getByRole('button',{name:'Grayscale'}));fireEvent.click(screen.getByRole('button',{name:'Save page'}));
 await waitFor(()=>expect(onSave).toHaveBeenCalled());expect(renderScanPage).toHaveBeenCalledWith(page.source,{rotation:0,mode:'grayscale',crop:{x:.01,y:0,width:.99,height:1}});
});
