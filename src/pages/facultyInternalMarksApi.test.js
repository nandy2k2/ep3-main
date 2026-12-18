import api from '../api/ep1';
import global1 from './global1';
import { facultyInternalMarksApi } from './facultyInternalMarksApi';
jest.mock('../api/ep1', () => ({ get: jest.fn(), post: jest.fn() }));
test('faculty copy routes marks, dates and approvals through authenticated endpoints', () => {
  global1.token = 'session';
  facultyInternalMarksApi.get('/api/v2/internal-marks-entry/dates-check', { params: { examcode: 'E' } });
  expect(api.get).toHaveBeenCalledWith('/api/v2/faculty-internal-marks/dates-check', expect.objectContaining({ headers: { Authorization: 'Bearer session' }, params: { examcode: 'E' } }));
  facultyInternalMarksApi.post('/api/v2/internal-marks-approval/submit', { assessmentid: 'A' });
  expect(api.post).toHaveBeenCalledWith('/api/v2/faculty-internal-marks/submit', { assessmentid: 'A' }, expect.anything());
});
