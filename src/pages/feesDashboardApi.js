// Shared by Fees dashboard admin, Fees date setup and Fees from ledger. All calls are colid scoped.
import ep1 from '../api/ep1';
import global1 from './global1';

export const API = '/api/v2/fee-structure-dashboard';
const auth = () => ({ headers: { Authorization: `Bearer ${global1.token}` } });
export const get = (path, params = {}, signal) => ep1.get(`${API}${path}`, { ...auth(), params: { colid: global1.colid, ...params }, signal });
export const post = (path, body) => ep1.post(`${API}${path}`, { colid: global1.colid, ...body }, auth());
export const msg = (e, fallback) => e?.response?.data?.message || e?.response?.data?.msg || e?.message || fallback;
export const fmt = n => Number(n || 0).toLocaleString('en-IN');
export const inr = n => `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
export const sortSem = list => [...new Set(list.map(String).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
export const todayIndia = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
export const niceDate = d => (d ? new Date(`${String(d).slice(0, 10)}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
