// API calls shared by the Menu System pages.
import ep1 from '../api/ep1';
import global1 from './global1';
export const ROOT = '/api/v2/menu-system', GROUP = 'Menu System';
const auth = () => ({ headers: { Authorization: `Bearer ${global1.token}` } });
export const send = async (path, body) => (await ep1.post(`${ROOT}${path}`, body, auth())).data;
export const read = async (path, params) => (await ep1.get(`${ROOT}${path}`, { ...auth(), params })).data;
