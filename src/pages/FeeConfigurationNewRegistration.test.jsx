import { getActiveMenuPages } from './MenuAccessControlPage';
jest.mock('../api/ep1',()=>({get:jest.fn(),post:jest.fn()}));
test('Fee configuration new exposes all new pages in menu access control',()=>{
 const group=getActiveMenuPages().find(item=>item.group==='Fee configuration new');
 expect(group.pages.map(page=>page.path).sort()).toEqual(['categories','items','quotas','semesters','wizard'].map(kind=>`/fee-configuration-new-${kind}`).sort());
});
