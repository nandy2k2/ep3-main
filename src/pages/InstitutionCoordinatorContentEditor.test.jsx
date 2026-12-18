import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import Editor from './InstitutionCoordinatorContentEditor';
import api from '../api/ep1';
jest.mock('../api/ep1', () => ({ post: jest.fn() }));
const program = { _id: 'A', academicyear: '2026', regulation: 'R', program: 'BSc', programcode: 'P' };
const course = { _id: 'C', semester: '1', course: 'Physics', coursecode: 'PHY', coursetype: 'Theory', credit: 4 };
beforeEach(() => { api.post.mockReset(); api.post.mockResolvedValue({ data: { success: true } }); });
test('assessment edit preloads values, locks context and saves latest percentage without rerendering siblings', async () => {
  let updates = 0;
  function Results() { updates++; return <div>Populated cards</div>; }
  const saved = jest.fn();
  const view = render(<><Results /><Editor kind="assessment" program={program} course={course} initial={{ _id: 'M', assessmentcomponent: 'Mid', weightage: .2, marks: 50 }} onSaved={saved} onClose={jest.fn()} /></>);
  expect(screen.getByLabelText('Academic year')).toHaveAttribute('readonly');
  expect(screen.getByLabelText('Course code').value).toBe('PHY');
  expect(screen.getByLabelText(/Weightage/).value).toBe('20');
  fireEvent.change(screen.getByLabelText(/Assessment component/), { target: { value: 'Mid revised' } });
  fireEvent.change(screen.getByLabelText(/Weightage/), { target: { value: '35' } });
  expect(updates).toBe(1);
  fireEvent.click(screen.getByRole('button', { name: 'Save', exact: true }));
  await waitFor(() => expect(saved).toHaveBeenCalledTimes(1));
  expect(api.post).toHaveBeenCalledWith(expect.stringContaining('/assessment'), expect.objectContaining({ id: 'M', assignmentid: 'A', courseid: 'C', assessmentcomponent: 'Mid revised', weightage: .35 }), expect.anything());
  view.unmount();
  render(<Editor kind="assessment" program={program} course={course} onSaved={saved} onClose={jest.fn()} />);
  expect(screen.getByLabelText(/Assessment component/).value).toBe('');
});
test('syllabus add saves selected course and latest content', async () => {
  const saved = jest.fn();
  render(<Editor kind="syllabus" program={program} course={course} onSaved={saved} onClose={jest.fn()} />);
  fireEvent.change(screen.getByLabelText(/Module/), { target: { value: 'Optics' } });
  fireEvent.change(screen.getByLabelText(/Syllabus content/), { target: { value: 'Light and diffraction' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save', exact: true }));
  await waitFor(() => expect(saved).toHaveBeenCalledTimes(1));
  expect(api.post).toHaveBeenCalledWith(expect.stringContaining('/syllabus'), expect.objectContaining({ courseid: 'C', module: 'Optics', syllabus: 'Light and diffraction' }), expect.anything());
});
