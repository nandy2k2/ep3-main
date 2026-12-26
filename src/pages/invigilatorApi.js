import ep1 from '../api/ep1';
import global1 from './global1';
const ROOT = '/api/v2/invigilator-dashboard-new';
export const send = async (path, body) => { const o = { headers: { Authorization: `Bearer ${global1.token}` } }; return (await (body ? ep1.post(`${ROOT}${path}`, body, o) : ep1.get(`${ROOT}${path}`, o))).data; };
