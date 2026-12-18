import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField } from '@mui/material';
import axios from 'axios';
import ep1 from './ep1';
import { API_BASE_URL } from './socketurl';
import global1 from '../pages/global1';
function PasswordDialog({ message, done, login }) {
  const [password, setPassword] = useState('');
  return <Dialog open onClose={() => done(null)} fullWidth maxWidth="xs"><DialogTitle component="div" sx={{ fontSize: 20 }}>{login ? 'All-role login' : 'Confirm deletion'}</DialogTitle><DialogContent><Alert severity="warning" sx={{ mb: 2 }}>{message}</Alert><form id="protected-password-form" onSubmit={event => { event.preventDefault(); if (password) done(password); }}><TextField autoFocus fullWidth required label={login ? 'All-role access password' : 'Deletion password'} type="password" autoComplete="off" value={password} onChange={event => setPassword(event.target.value)}/></form></DialogContent><DialogActions><Button onClick={() => done(null)}>Cancel</Button><Button type="submit" form="protected-password-form" color={login ? 'primary' : 'error'} disabled={!password}>{login ? 'Continue login' : 'Confirm delete'}</Button></DialogActions></Dialog>;
}
let queue = Promise.resolve();
export function askDeletionPassword(message, login = false) {
  const ask = () => new Promise(resolve => {
    const container = document.createElement('div'); document.body.appendChild(container);
    const root = createRoot(container);
    const done = value => { root.unmount(); container.remove(); resolve(value); };
    root.render(<PasswordDialog message={message} done={done} login={login}/>);
  });
  const result = queue.then(ask); queue = result.then(() => undefined, () => undefined);
  return result;
}
// Resolve the actual Axios destination before forwarding the session credential.
function isAppBackendRequest(config) {
  try {
    const origin = window.location.origin;
    const documentBase = document.baseURI || window.location.href;
    const url = String(config.url || '');
    const absolute = /^([a-z][a-z\d+.-]*:)?\/\//i.test(url);
    if (/^[a-z][a-z\d+.-]*:/i.test(url) && !absolute) return false;
    const base = config.baseURL;
    const destination = new URL(base && (!absolute || config.allowAbsoluteUrls === false)
      ? `${base.replace(/\/+$/, '')}/${url.replace(/^\/+/, '')}` : url, documentBase);
    const trusted = [ep1.defaults.baseURL, API_BASE_URL].filter(Boolean).some(value => {
      const backend = new URL(value, documentBase);
      const path = backend.pathname.replace(/\/+$/, '');
      return /^https?:$/.test(destination.protocol) && !destination.username && !destination.password && destination.origin === backend.origin && (destination.pathname === path || destination.pathname.startsWith(`${path}/`));
    });
    const relativeApi = !base && !absolute && /^\/?api\//.test(url) && destination.origin === origin && /^\/api\//.test(destination.pathname);
    return trusted || relativeApi;
  } catch {
    return false;
  }
}
export function injectAuditAuthorization(config) {
  if (!global1.token || config.auth || Object.keys(config.headers || {}).some(key => key.toLowerCase() === 'authorization') || !isAppBackendRequest(config)) return config;
  return { ...config, headers: { ...config.headers, Authorization: `Bearer ${global1.token}` } };
}
export function installDeletionPassword(client, ask = askDeletionPassword) {
  client.interceptors.request.use(injectAuditAuthorization);
  const prompts = {};
  client.interceptors.response.use(response => response, async error => {
    const code = error.response?.data?.code, login = code === 'ALL_ROLE_PASSWORD_REQUIRED';
    const retryFlag = login ? '_allRolePasswordRetried' : '_deletePasswordRetried';
    if ((!login && code !== 'DELETE_PASSWORD_REQUIRED') || !error.config || error.config[retryFlag] || !isAppBackendRequest(error.config)) return Promise.reject(error);
    const password = await (prompts[code] ||= Promise.resolve().then(() => ask(error.response.data.message, login)).finally(() => { delete prompts[code]; }));
    if (!password) throw new axios.CanceledError(login ? 'Login cancelled.' : 'Deletion cancelled. Nothing was deleted.');
    return client.request({ ...error.config, [retryFlag]: true, headers: { ...error.config.headers, [login ? 'X-All-Role-Password' : 'X-Delete-Password']: password } });
  });
}
// Cover the global client, ep1 (already imported), and subsequently created clients.
const originalCreate = axios.create.bind(axios);
axios.create = (...args) => { const client = originalCreate(...args); installDeletionPassword(client); return client; };
installDeletionPassword(axios);
installDeletionPassword(ep1);
