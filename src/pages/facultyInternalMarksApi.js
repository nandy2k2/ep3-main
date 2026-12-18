import api from '../api/ep1';
import global1 from './global1';

export const facultyInternalMarksApi = {
  get(url, options = {}) {
    return api.get(url.replace('/api/v2/internal-marks-entry', '/api/v2/faculty-internal-marks'), {
      ...options, headers: { ...options.headers, Authorization: `Bearer ${global1.token}` }
    });
  },
  post(url, body, options = {}) {
    return api.post(url.replace('/api/v2/internal-marks-entry', '/api/v2/faculty-internal-marks').replace('/api/v2/internal-marks-approval/submit', '/api/v2/faculty-internal-marks/submit'), body, {
      ...options, headers: { ...options.headers, Authorization: `Bearer ${global1.token}` }
    });
  }
};
