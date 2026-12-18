import React,{useState} from 'react';
import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import ep1 from '../api/ep1';
import Select from './MessageTemplateSelect';
import {MailComposer} from './BulkEmailPages';
jest.mock('../api/ep1',()=>({get:jest.fn(),post:jest.fn()}));
jest.mock('./MenuPageShell',()=>({children})=><div>{children}</div>);
const rows=[{_id:'e1',name:'Welcome email',mode:'email',subject:'Welcome',message:'Email body'},{_id:'w1',name:'Welcome WhatsApp',mode:'whatsapp',subject:'Hello',message:'WhatsApp body'}];
beforeEach(()=>{jest.clearAllMocks();ep1.get.mockResolvedValue({data:{data:rows}});});
test('requests email templates only and excludes WhatsApp templates',async()=>{
 const select=jest.fn();render(<Select onSelect={select}/>);
 fireEvent.mouseDown(screen.getByRole('combobox',{name:'Email message template'}));
 await screen.findByRole('option',{name:'Welcome email'});
 expect(screen.queryByRole('option',{name:'Welcome WhatsApp'})).toBeNull();
 fireEvent.click(screen.getByRole('option',{name:'Welcome email'}));expect(select).toHaveBeenCalledWith(rows[0]);
 expect(ep1.get).toHaveBeenCalledWith('/api/v2/message-templates',expect.objectContaining({params:{mode:'email'}}));
});
test('add source opens without menu in a popup and reloads on close',async()=>{
 render(<Select onSelect={jest.fn()}/>);
 fireEvent.mouseDown(screen.getByRole('combobox',{name:'Email message template'}));fireEvent.click(await screen.findByRole('option',{name:'Add new template'}));
 expect(screen.getByTitle('Add message template').getAttribute('src')).toBe('/message-templates?embedded=1');
 fireEvent.click(screen.getByTitle('Close templates'));await waitFor(()=>expect(ep1.get).toHaveBeenCalledTimes(2));
});
function Composer({send}){
 const [subject,setSubject]=useState(''),[body,setBody]=useState('');
 return <MailComposer configs={[]} emailconfigid="" setEmailconfigid={()=>{}} subject={subject} setSubject={setSubject} body={body} setBody={setBody} filelinks={[]} setFilelinks={()=>{}} attachmentlinks={[]} setAttachmentlinks={()=>{}} onSend={()=>send({subject,body})} sending={false} disabled={false}/>;
}
test('email template fills subject and body and sends subsequent manual edits',async()=>{
 const send=jest.fn();render(<Composer send={send}/>);
 fireEvent.mouseDown(screen.getByRole('combobox',{name:'Email message template'}));fireEvent.click(await screen.findByRole('option',{name:'Welcome email'}));
 expect(screen.getByLabelText('Subject').value).toBe('Welcome');expect(screen.getByLabelText('Body text').value).toBe('Email body');
 fireEvent.change(screen.getByLabelText('Subject'),{target:{value:'Edited subject'}});fireEvent.change(screen.getByLabelText('Body text'),{target:{value:'Edited message'}});fireEvent.click(screen.getByRole('button',{name:'Send selected'}));
 expect(send).toHaveBeenCalledWith({subject:'Edited subject',body:'Edited message'});
});
