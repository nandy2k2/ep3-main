import React from 'react';
import {render,screen,fireEvent,waitFor} from '@testing-library/react';
import Controls from './NepLmsRemedialGenerationControls';
import ep1 from '../api/ep1';
jest.mock('../api/ep1',()=>({get:jest.fn()}));
jest.mock('./global1',()=>({colid:42,token:'mock'}));
beforeEach(()=>ep1.get.mockResolvedValue({data:{models:['gemini-test','gemini-other']}}));
test('latest prompt/model reach the graphics button without rerendering parent/results or additional requests',async()=>{
 const parent=jest.fn(),grid=jest.fn(),generate=jest.fn();function Grid(){grid();return <div>Populated remedial grid</div>;}function Parent(){parent();return <><Controls busy={false} hasSelection onGenerate={generate}/><Grid/></>;}
 render(<Parent/>);await waitFor(()=>expect(ep1.get).toHaveBeenCalledTimes(1));
 const parents=parent.mock.calls.length,grids=grid.mock.calls.length;
 fireEvent.change(screen.getByRole('textbox',{name:'Additional prompt (optional)'}),{target:{value:'Explain using three diagrams'}});
 fireEvent.change(screen.getByRole('combobox',{name:'Gemini model'}),{target:{value:'gemini-test'}});
 expect(parent.mock.calls.length).toBe(parents);expect(grid.mock.calls.length).toBe(grids);expect(ep1.get).toHaveBeenCalledTimes(1);
 fireEvent.click(screen.getByRole('button',{name:'Course Material with More Graphics'}));expect(generate).toHaveBeenLastCalledWith('material',{provider:'Gemini',model:'gemini-test',additionalprompt:'Explain using three diagrams',graphics:true});
 fireEvent.click(screen.getByRole('button',{name:'Course Material',exact:true}));expect(generate.mock.calls.at(-1)[1].graphics).toBe(false);
});
test('no selection disables all generation actions and non-Gemini choices do not send the old Gemini model',async()=>{
 const generate=jest.fn(),view=render(<Controls hasSelection={false} onGenerate={generate}/>);expect(screen.getByRole('button',{name:'Course Material with More Graphics'})).toBeDisabled();
 view.rerender(<Controls hasSelection onGenerate={generate}/>);await waitFor(()=>expect(ep1.get).toHaveBeenCalled());
 fireEvent.mouseDown(screen.getByRole('combobox',{name:'AI provider'}));fireEvent.click(screen.getByRole('option',{name:'ChatGPT'}));expect(screen.queryByRole('combobox',{name:'Gemini model'})).toBeNull();fireEvent.click(screen.getByRole('button',{name:'Course Material',exact:true}));expect(generate.mock.calls.at(-1)[1]).toMatchObject({provider:'ChatGPT',model:'',additionalprompt:''});
});
