import { getActiveMenuPages } from './MenuAccessControlPage';
jest.mock('../api/ep1', () => ({ get: jest.fn(), post: jest.fn() }));
test('Audit log group registers Delete audit log in access control catalog', () => {
  const group = getActiveMenuPages().find(item => item.group === 'Audit log');
  expect(group.pages).toContainEqual({ title: 'Delete audit log', path: '/delete-audit-log', group: 'Audit log' });
});
