import React,{useState} from 'react';
import {render,screen,fireEvent,act} from '@testing-library/react';
import {TextField,Button} from '@mui/material';
import Localized,{UiText} from './Localized';
import {i18n,setLanguage,translateUi,languages} from './index';
import {messages} from './messages';
import {expandedMessages} from './expandedMessages';
import {reportPrint} from '../pages/FeesTemplateReportPrint';
import AdditionalTranslation from './AdditionalTranslation';
import {setAdditionalTranslation} from './cloud';
import {renderToStaticMarkup} from 'react-dom/server.node';
import {localizeMenu} from './menu';
import LanguageSelect from './LanguageSelect';
import ep1 from '../api/ep1';
import global1 from '../pages/global1';
jest.mock('../api/ep1',()=>({put:jest.fn(),get:jest.fn(),post:jest.fn()}));
beforeEach(()=>window.history.replaceState({},'', '/crm2-leads'));
afterEach(async()=>{act(()=>setAdditionalTranslation(false));await act(()=>setLanguage('en'));});
test('all five languages have complete matching keys and unknown data remains unchanged',async()=>{
 for(const [language] of languages){expect(Object.keys(messages[language])).toEqual(Object.keys(messages.en));await act(()=>setLanguage(language));expect(translateUi('Save')).toBe(messages[language].save);expect(translateUi('BCA-101')).toBe('BCA-101');}
});
test('language changes preserve typed drafts, raw selected values, handlers and parent render count',async()=>{
 const save=jest.fn(),parent=jest.fn();
 function Form(){parent();const [name,setName]=useState('');return <><Localized fields={['label']} element={<TextField label="Name" value={name} onChange={e=>setName(e.target.value)}/>}/><Button onClick={()=>save(name)}><UiText text="Save"/></Button><span>Practical</span></>;}
 render(<Form/>);fireEvent.change(screen.getByLabelText('Name'),{target:{value:'Draft name'}});const count=parent.mock.calls.length;
 await act(()=>setLanguage('hi'));expect(screen.getByLabelText('नाम')).toHaveValue('Draft name');expect(parent.mock.calls.length).toBe(count);fireEvent.click(screen.getByRole('button',{name:'सहेजें'}));expect(save).toHaveBeenCalledWith('Draft name');expect(screen.getByText('Practical')).toBeInTheDocument();
});
test('menu localization preserves routes and role-specific display titles',async()=>{
 const tree=<div><a href="/fees">Fees</a><a href="/custom">Save</a></div>;
 render(localizeMenu(tree,[{displaytitle:'Save'}]));await act(()=>setLanguage('kn'));
 expect(screen.getByRole('link',{name:'ಶುಲ್ಕ'})).toHaveAttribute('href','/fees');expect(screen.getByRole('link',{name:'Save'})).toHaveAttribute('href','/custom');
});
test('preference persists and unsupported languages cannot change it',async()=>{
 await act(()=>setLanguage('gu'));expect(localStorage.getItem('campus.language')).toBe('gu');expect(document.documentElement.lang).toBe('gu');await act(()=>setLanguage('xx'));expect(i18n.language).toBe('gu');
});
test('login dropdown selects a language without sending account updates',async()=>{
 ep1.put.mockClear();render(<LanguageSelect login/>);fireEvent.mouseDown(screen.getByRole('combobox'));fireEvent.click(screen.getByRole('option',{name:'বাংলা'}));await screen.findByRole('combobox',{name:'ভাষা'});expect(i18n.language).toBe('bn');expect(ep1.put).not.toHaveBeenCalled();
});
test('top bar dropdown saves the authenticated account preference',async()=>{
 global1.token='test-token';ep1.put.mockResolvedValue({data:{language:'kn'}});render(<LanguageSelect/>);fireEvent.mouseDown(screen.getByRole('combobox'));fireEvent.click(screen.getByRole('option',{name:'ಕನ್ನಡ'}));await screen.findByRole('combobox',{name:'ಭಾಷೆ'});expect(ep1.put).toHaveBeenCalledWith('/api/v2/ui-language',{language:'kn'},expect.objectContaining({headers:{Authorization:'Bearer test-token'}}));global1.token='';
});
test('expanded glossary, composed labels and report print headings translate without changing record values',async()=>{
 for(const [language]of languages)expect(Object.keys(expandedMessages[language])).toEqual(Object.keys(expandedMessages.en));
 await act(()=>setLanguage('hi'));expect(translateUi('Add Student')).toBe('विद्यार्थी जोड़ें');expect(translateUi('Amount:')).toBe('राशि:');
 const html=reportPrint({kind:'test',title:'Summary',columns:{name:'Name',amount:'Amount'},rows:[{name:'Name',amount:100}],institution:{institutionname:'Example University'},summary:[['Total',100]]});
 expect(html).toContain('प्रिंट करें');expect(html).toContain('राशि');expect(html).toContain('Example University');expect(html).toContain('<td class="">Name</td>');
});
test('additional switch asks for consent and refuses to enable when Google is unconfigured',async()=>{
 global1.token='test-token';await act(()=>setLanguage('hi'));ep1.get.mockResolvedValue({data:{configured:false}});ep1.post.mockClear();render(<AdditionalTranslation/>);
 const toggle=screen.getByRole('checkbox',{name:'अतिरिक्त अनुवाद'});expect(toggle).not.toBeChecked();fireEvent.click(toggle);expect(toggle).not.toBeChecked();fireEvent.click(screen.getByRole('button',{name:'सक्षम करें'}));await screen.findByText(/Google Cloud Translation is not configured/);expect(toggle).not.toBeChecked();expect(ep1.post).not.toHaveBeenCalled();global1.token='';
});
test('React print previews render localized text without a server snapshot error',async()=>{
 await act(()=>setLanguage('hi'));expect(renderToStaticMarkup(<UiText text="Summary"/>)).toContain('सारांश');
});
