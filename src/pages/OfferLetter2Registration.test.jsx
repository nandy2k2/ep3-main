import {getActiveMenuPages} from './MenuAccessControlPage';
jest.mock('../api/ep1',()=>({get:jest.fn(),post:jest.fn()}));
test('new password and offer letter pages are available in their groups and menu access control',()=>{
 const groups=getActiveMenuPages();
 expect(groups.find(g=>g.group==='Settings').pages).toEqual(expect.arrayContaining([expect.objectContaining({path:'/settings-access-password',title:'Access password'})]));
 const pages=groups.flatMap(g=>g.pages);for(const path of ['/recruitment-offer-templates-2','/recruitment-offer-letter-2'])expect(pages).toEqual(expect.arrayContaining([expect.objectContaining({path})]));
});
