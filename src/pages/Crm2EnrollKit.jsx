// Shared pieces of CRM 2 Admin Dashboard 2 > Enrollment.
import ep1 from '../api/ep1';
import { auth } from './Crm2CampusVisitScreens';

export const API = '/api/v2/crm2-enrollment', COLOR = '#6d28d9';
export const send = async (path, body = {}) => (await ep1.post(`${API}${path}`, body, auth())).data;
export const t = v => String(v ?? '').trim(), low = v => t(v).toLowerCase();
export const rupees = v => `₹${Number(v || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
export const day = v => (v ? new Date(v).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '');
export const STEPS = { payments: 'Fee payments get the reg no', credit: 'Provisional fee to credit ledger', ledger: 'Student ledger', awards: 'Scholarships and concessions' };
export const waiting = r => Object.keys(STEPS).filter(k => ['Problem', 'Waiting'].includes(r.steps?.[k]?.state));
