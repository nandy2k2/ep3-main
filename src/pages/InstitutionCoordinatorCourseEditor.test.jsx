import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import Editor from './InstitutionCoordinatorCourseEditor';
import api from '../api/ep1';
jest.mock('../api/ep1', () => ({ post: jest.fn() }));
test('isolated draft preserves latest save values and remount resets the form', async () => {
  let updates = 0;
  function Results() { updates++; return <div>Existing course grid</div>; }
  const saved = jest.fn();
  api.post.mockResolvedValue({ data: { success: true } });
  const program = { _id: 'A', program: 'BSc', academicyear: '2026', regulation: 'R' };
  const view = render(<><Results /><Editor program={program} semester="1" onSaved={saved} onClose={jest.fn()} /></>);
  fireEvent.change(screen.getByLabelText(/Course name/), { target: { value: 'New Physics' } });
  fireEvent.change(screen.getByLabelText(/^Course code/), { target: { value: 'PHY2' } });
  fireEvent.change(screen.getByLabelText(/^Subject/), { target: { value: 'Physics' } });
  fireEvent.change(screen.getByLabelText(/^Credits/), { target: { value: '4.5' } });
  expect(updates).toBe(1);
  fireEvent.click(screen.getByRole('button', { name: 'Save course' }));
  await waitFor(() => expect(saved).toHaveBeenCalledTimes(1));
  expect(api.post).toHaveBeenCalledWith(expect.stringContaining('/courses'), expect.objectContaining({ assignmentid: 'A', semester: '1', course: 'New Physics', coursecode: 'PHY2', credit: '4.5' }), expect.anything());
  view.unmount();
  render(<Editor program={program} semester="1" onSaved={saved} onClose={jest.fn()} />);
  expect(screen.getByLabelText(/Course name/).value).toBe('');
});
