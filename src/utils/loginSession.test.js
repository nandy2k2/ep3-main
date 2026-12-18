import { applyLoginSession } from './loginSession';
import ep1 from '../api/ep1';
jest.mock('../api/ep1', () => ({ get: jest.fn(), post: jest.fn() }));
jest.mock('../pages/global1', () => ({ __esModule: true, default: {}, persistGlobalSession: jest.fn() }));
jest.mock('./countryTerminology', () => ({ configureCountryTerminology: jest.fn() }));
beforeEach(() => { ep1.get.mockResolvedValue({ data: { data: { active: 'Yes', classes: [] } } }); ep1.post.mockResolvedValue({ data: { success: true } }); });
test.each(['counselor','Counselor','counsellor'])('%s lands directly on counselor dashboard before chatbot routing', async role => {
  expect(await applyLoginSession({ status: 'Success', colid: 42, user: 'me@example.com', name: 'Me', role, token: 'signed' })).toBe('/counsellor-dashboard');
  expect(ep1.get.mock.calls.some(([path]) => path.includes('ai-chatbot-definition-role'))).toBe(false);
});
test('telecaller lands on the restricted telecaller dashboard', async () => {
  expect(await applyLoginSession({ status: 'Success', colid: 42, user: 'me@example.com', name: 'Me', role: 'telecaller', token: 'signed' })).toBe('/telecaller-dashboard');
});
test('Sysadmin lands on the full menu catalog',async()=>{
 expect(await applyLoginSession({status:'Success',colid:42,user:'sysadmin@example.com',role:'Sysadmin',token:'signed'})).toBe('/all-role-menu-groups');
});
test('configured role dashboard takes priority over the default landing', async () => {
  ep1.get.mockImplementation(async path => ({ data: path === '/api/v2/rolewise-dashboard/landing' ? { pagelink: '/crm2-admin-dashboard' } : { data: { active: 'Yes', classes: [] } } }));
  expect(await applyLoginSession({status:'Success',colid:42,user:'me@example.com',role:'counselor',token:'signed'})).toBe('/crm2-admin-dashboard');
});
test('external dashboard links cannot override login routing', async () => {
  ep1.get.mockImplementation(async path => ({ data: path === '/api/v2/rolewise-dashboard/landing' ? { pagelink: '//external.example' } : { data: { active: 'Yes', classes: [] } } }));
  expect(await applyLoginSession({status:'Success',colid:42,user:'me@example.com',role:'telecaller',token:'signed'})).toBe('/telecaller-dashboard');
});
test('institution login alone overrides role landing with the selected institution',async()=>{
 expect(await applyLoginSession({status:'Success',colid:42,user:'me@example.com',role:'Faculty',token:'signed',institutiondashboardid:'institution1'})).toBe('/institution-dashboard?institutionid=institution1');
 expect(ep1.get.mock.calls.some(([path])=>path==='/api/v2/rolewise-dashboard/landing')).toBe(false);
});
