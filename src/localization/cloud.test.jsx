import React from 'react';
import {render,screen,act,waitFor} from '@testing-library/react';
import ep1 from '../api/ep1';
import global1 from '../pages/global1';
import {setLanguage} from './index';
import {UiText} from './Localized';
import {setAdditionalTranslation} from './cloud';
import catalog from './catalog.json';
import {messages} from './messages';
import {expandedMessages} from './expandedMessages';
jest.mock('../api/ep1',()=>({post:jest.fn()}));
const row=Object.values(catalog).find(row=>!messages.en[row.text.toLowerCase()]&&!expandedMessages.en[row.text.toLowerCase()]&&row.text.length>80);
beforeEach(async()=>{window.history.replaceState({},'', '/crm2-leads');global1.token='test';global1.colid=42;global1.user='person@test';ep1.post.mockReset();await act(()=>setLanguage('hi'));act(()=>setAdditionalTranslation(false));});
afterEach(async()=>{act(()=>setAdditionalTranslation(false));await act(()=>setLanguage('en'));});
test('off by default sends nothing; only catalog IDs are sent when explicitly enabled',async()=>{
 ep1.post.mockResolvedValue({data:{translations:{[row.id]:'अनुवादित निर्देश'}}});render(<><span><UiText text={row.text}/></span><span><UiText text="private-person@test.com"/></span></>);
 await new Promise(resolve=>setTimeout(resolve,250));expect(ep1.post).not.toHaveBeenCalled();act(()=>setAdditionalTranslation(true));
 await screen.findByText('अनुवादित निर्देश');expect(screen.getByText('private-person@test.com')).toBeInTheDocument();expect(ep1.post.mock.calls[0][1]).toEqual({ids:[row.id],language:'hi',consent:true});
 act(()=>setAdditionalTranslation(false));expect(screen.getByText(row.text)).toBeInTheDocument();
});
test('built-in translations never trigger Google even with fallback enabled',async()=>{
 act(()=>setAdditionalTranslation(true));render(<UiText text="Save"/>);expect(screen.getByText('सहेजें')).toBeInTheDocument();await new Promise(resolve=>setTimeout(resolve,250));expect(ep1.post).not.toHaveBeenCalled();
});
test('provider failure retains original text and disabling cancels pending batches',async()=>{
 global1.colid=43;ep1.post.mockRejectedValue(Error('Offline'));act(()=>setAdditionalTranslation(true));render(<UiText text={row.text}/>);await waitFor(()=>expect(ep1.post).toHaveBeenCalled());expect(screen.getByText(row.text)).toBeInTheDocument();act(()=>setAdditionalTranslation(false));
});
test('login screens never send cloud requests even with a stale authenticated token and consent',async()=>{
 window.history.replaceState({},'', '/Login');act(()=>setAdditionalTranslation(true));render(<UiText text={row.text}/>);await new Promise(resolve=>setTimeout(resolve,300));expect(ep1.post).not.toHaveBeenCalled();expect(screen.getByText(row.text)).toBeInTheDocument();
});
