import axios from 'axios';
import ep1 from './ep1';
import global1 from '../pages/global1';
import { injectAuditAuthorization, installDeletionPassword, askDeletionPassword } from './deletePassword';
import { act, fireEvent, screen } from '@testing-library/react';
jest.mock('axios', () => jest.requireActual('axios/dist/browser/axios.cjs'));

function fixture(ask) {
  const client = axios.create();
  installDeletionPassword(client, ask);
  const reject = client.interceptors.response.handlers.at(-1).rejected;
  jest.spyOn(client, 'request').mockImplementation(async config => ({ data: 'ok', config }));
  return { client, reject };
}
const challenge = { response: { data: { code: 'ALL_ROLE_PASSWORD_REQUIRED', message: 'Enter password' } }, config: { url: '/login', baseURL: 'http://localhost:3000', method: 'post', data: { role: 'All' }, headers: { Authorization: 'Bearer existing' } } };
beforeEach(() => { global1.token = 'session-token'; });
afterEach(() => { delete global1.token; jest.restoreAllMocks(); });

test('unrelated errors never prompt or retry', async () => {
  const ask = jest.fn(), { client, reject } = fixture(ask);
  for (const error of [new Error('Network'), { ...challenge, response: { data: { code: 'OTHER_ERROR' } } }]) {
    await expect(reject(error)).rejects.toBe(error);
  }
  expect(ask).not.toHaveBeenCalled(); expect(client.request).not.toHaveBeenCalled();
});
test('backend deletion challenges prompt and retry once with a separate per-request deletion header',async()=>{
 const ask=jest.fn(async()=> 'delete-secret'),{client,reject}=fixture(ask);
 const error={...challenge,response:{data:{code:'DELETE_PASSWORD_REQUIRED',message:'Enter deletion password'}},config:{...challenge.config,url:'/api/v2/examroll/delete',data:{ids:['one','two']}}};
 await reject(error);expect(ask).toHaveBeenCalledWith('Enter deletion password',false);
 expect(client.request).toHaveBeenCalledWith(expect.objectContaining({data:error.config.data,_deletePasswordRetried:true,headers:{Authorization:'Bearer existing','X-Delete-Password':'delete-secret'}}));
 expect(error.config.headers['X-Delete-Password']).toBeUndefined();
 const retried=client.request.mock.calls[0][0];await expect(reject({...error,config:retried})).rejects.toMatchObject({config:retried});expect(ask).toHaveBeenCalledTimes(1);
});
test('deletion cancellation never retries or deletes',async()=>{
 const {client,reject}=fixture(async()=>null);await expect(reject({...challenge,response:{data:{code:'DELETE_PASSWORD_REQUIRED',message:'Delete'}}})).rejects.toThrow('Deletion cancelled');expect(client.request).not.toHaveBeenCalled();
});
test('bulk delete challenges share a pending prompt, without caching the password for later deletions',async()=>{
 let release;const ask=jest.fn(()=>new Promise(resolve=>{release=resolve;})),{reject}=fixture(ask);
 const error={...challenge,response:{data:{code:'DELETE_PASSWORD_REQUIRED',message:'Delete'}}};
 const a=reject(error),b=reject(error);await Promise.resolve();expect(ask).toHaveBeenCalledTimes(1);release('secret');await Promise.all([a,b]);
 const c=reject(error);await Promise.resolve();expect(ask).toHaveBeenCalledTimes(2);release(null);await expect(c).rejects.toThrow('Deletion cancelled');
});
test('external deletion challenges never collect the deletion password',async()=>{
 const ask=jest.fn(),{client,reject}=fixture(ask);const error={...challenge,response:{data:{code:'DELETE_PASSWORD_REQUIRED',message:'Delete'}},config:{url:'https://external.test/delete'}};
 await expect(reject(error)).rejects.toBe(error);expect(ask).not.toHaveBeenCalled();expect(client.request).not.toHaveBeenCalled();
});
test('deletion confirmation shows a masked field and resolves only the entered password',async()=>{
 let pending;await act(async()=>{pending=askDeletionPassword('Confirm privileged deletion',false);await Promise.resolve();});
 const field=screen.getByLabelText(/Deletion password/);expect(field).toHaveAttribute('type','password');
 expect(screen.getByText('Confirm deletion')).toBeInTheDocument();expect(screen.queryByLabelText('All-role access password')).not.toBeInTheDocument();
 fireEvent.change(field,{target:{value:'entered-value'}});await act(async()=>{fireEvent.click(screen.getByRole('button',{name:'Confirm delete'}));});
 await expect(pending).resolves.toBe('entered-value');expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});
test('All-role login still prompts without a session token and preserves request auth/data', async () => {
  delete global1.token;
  const ask = jest.fn(async () => 'login-secret'), { client, reject } = fixture(ask);
  await reject(challenge);
  expect(ask).toHaveBeenCalledWith('Enter password', true);
  expect(client.request).toHaveBeenCalledWith(expect.objectContaining({ data: challenge.config.data, headers: { Authorization: 'Bearer existing', 'X-All-Role-Password': 'login-secret' } }));
  expect(challenge.config.headers['X-All-Role-Password']).toBeUndefined();
  const retried = client.request.mock.calls[0][0];
  await expect(reject({ ...challenge, config: retried })).rejects.toMatchObject({ config: retried });
  expect(ask).toHaveBeenCalledTimes(1);
});
test('All-role cancellation never retries', async () => {
  const { client, reject } = fixture(async () => null);
  await expect(reject(challenge)).rejects.toThrow('Login cancelled');
  expect(client.request).not.toHaveBeenCalled();
});
test('simultaneous login challenges share a pending prompt but do not cache passwords', async () => {
  let release;
  const ask = jest.fn(() => new Promise(resolve => { release = resolve; })), { reject } = fixture(ask);
  const a = reject(challenge), b = reject(challenge); await Promise.resolve(); expect(ask).toHaveBeenCalledTimes(1);
  release('secret'); await Promise.all([a, b]);
  const c = reject(challenge); await Promise.resolve(); expect(ask).toHaveBeenCalledTimes(2);
  release(null); await expect(c).rejects.toThrow('Login cancelled');
});
test.each([
  { url: '/deleteuser', baseURL: 'http://localhost:3000' },
  { url: 'http://localhost:3000/api/v2/users/delete' },
  { url: '//localhost:3000/deleteuser' },
  { url: '/api/v2/users/delete' },
  { url: 'api/v2/users/delete' },
])('injects session bearer for app requests: %j', config => {
  const result = injectAuditAuthorization(config);
  expect(result.headers).toEqual({ Authorization: 'Bearer session-token' });
  expect(config.headers).toBeUndefined();
  global1.token = 'next-token';
  expect(injectAuditAuthorization(config).headers.Authorization).toBe('Bearer next-token');
});
test.each([
  { url: 'https://bucket.s3.amazonaws.com/api/v2/delete' },
  { url: '//external.test/api/delete' },
  { url: '/api/delete', baseURL: 'https://external.test' },
  { url: 'http://localhost:3000.evil.test/delete' },
  { url: 'http://localhost:3001/delete' },
  { url: 'https://localhost:3000/delete' },
  { url: 'http://localhost:3000@external.test/delete' },
  { url: 'http://someone@localhost:3000/delete' },
  { url: 'data:text/plain,hello' },
  { url: '/api/../../external' },
  { url: '/assets/file' },
  { url: '/deleteuser' },
])('does not send session credentials outside the backend: %j', config => {
  expect(injectAuditAuthorization(config)).toBe(config);
});
test('does not override explicit headers, AxiosHeaders, disabled auth or basic auth', () => {
  for (const headers of [{ authorization: 'Bearer other' }, { AUTHORIZATION: '' }, { Authorization: false }, axios.AxiosHeaders.from({ authorization: 'Bearer other' })]) {
    const config = { url: '/api/delete', headers };
    expect(injectAuditAuthorization(config)).toBe(config);
  }
  const basic = { url: '/api/delete', auth: { username: 'basic', password: 'secret' } };
  expect(injectAuditAuthorization(basic)).toBe(basic);
  delete global1.token;
  const config = { url: '/api/delete' }; expect(injectAuditAuthorization(config)).toBe(config);
});
test('uses ep1 base path boundaries and socket backend independently', () => {
  const previous = ep1.defaults.baseURL;
  try {
    ep1.defaults.baseURL = 'https://backend.test/service';
    expect(injectAuditAuthorization({ url: 'https://backend.test/service/delete' }).headers.Authorization).toBe('Bearer session-token');
    for (const url of ['https://backend.test/service-other/delete', 'https://backend.test/outside', 'https://backend.test/service/../outside']) {
      const config = { url }; expect(injectAuditAuthorization(config)).toBe(config);
    }
    expect(injectAuditAuthorization({ url: 'http://localhost:3000/delete' }).headers.Authorization).toBe('Bearer session-token');
  } finally { ep1.defaults.baseURL = previous; }
});
test('external All-role challenges cannot collect or retry login passwords', async () => {
  const ask = jest.fn(), { client, reject } = fixture(ask);
  const error = { ...challenge, config: { url: 'https://external.test/login' } };
  await expect(reject(error)).rejects.toBe(error);
  expect(ask).not.toHaveBeenCalled(); expect(client.request).not.toHaveBeenCalled();
});
test('global axios, ep1 and newly created clients inject auth into actual legacy requests', async () => {
  for (const client of [axios, ep1, axios.create({ baseURL: 'http://localhost:3000' })]) {
    let received;
    await client.request({ url: '/api/v2/deleteuser', adapter: async config => { received = config; return { data: {}, status: 200, headers: {}, config }; } });
    expect(received.headers.get('Authorization')).toBe('Bearer session-token');
    expect(received.headers.get('X-Actor')).toBeUndefined();
  }
});
test('actual Axios requests preserve default auth and do not inject into AWS uploads', async () => {
  const client = axios.create({ baseURL: 'http://localhost:3000', headers: { authorization: 'Bearer explicit' } });
  let received;
  const adapter = async config => { received = config; return { data: {}, status: 200, headers: {}, config }; };
  await client.get('/api/delete', { adapter });
  expect(received.headers.get('Authorization')).toBe('Bearer explicit');
  await axios.put('https://bucket.s3.amazonaws.com/file?signature=test', 'upload', { adapter });
  expect(received.headers.has('Authorization')).toBe(false);
});
test('an external document base cannot receive credentials through relative API paths', () => {
  const base = document.createElement('base'); base.href = 'https://external.test/'; document.head.appendChild(base);
  try {
    for (const url of ['/api/delete', 'api/delete']) {
      const config = { url }; expect(injectAuditAuthorization(config)).toBe(config);
    }
  } finally { base.remove(); }
});
