// Login and logout attendance. The server answers on: false when the attendance policy does not use it, and then nothing more is sent.
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import ep1 from '../api/ep1';
import global1 from '../pages/global1';

const PATH = '/api/v2/my-leave-attendance/track', EVERY = 10 * 60000, state = { who: '', on: true, at: 0 };
const staff = () => global1.token && global1.user && !/^(student|parent|lead|applicant|guest|alumni)/i.test(String(global1.role || ''));
export async function trackLogin() {
  if (!staff()) return; const who = `${global1.colid}|${global1.user}`; if (state.who !== who) Object.assign(state, { who, on: true, at: 0 }); if (!state.on || Date.now() - state.at < EVERY) return;
  state.at = Date.now(); try { const r = await ep1.post(PATH, { event: 'Login' }, { headers: { Authorization: `Bearer ${global1.token}` } }); if (state.who === who) state.on = !!r.data?.on; } catch (e) { if (state.who === who && [401, 403, 404].includes(e.response?.status)) state.on = false; }
}
// Call before the login details are cleared. keepalive lets the request finish while the page closes.
export function trackLogout() {
  if (!staff() || !state.on || !state.at || state.who !== `${global1.colid}|${global1.user}`) return; state.on = false;
  try { fetch(`${ep1.defaults.baseURL || ''}${PATH}`, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${global1.token}` }, body: JSON.stringify({ event: 'Logout' }) }).catch(() => {}); } catch { /* logging out must always work */ }
}
export default function LoginTracker() { const { pathname } = useLocation(); useEffect(() => { trackLogin(); }, [pathname]); useEffect(() => { const t = setInterval(() => { if (document.visibilityState === 'visible') trackLogin(); }, EVERY); return () => clearInterval(t); }, []); return null; }
