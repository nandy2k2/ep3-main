import React, { memo } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { PlagiarismCheckbox, PlagiarismReport } from './AssignmentPlagiarismReview';
import { AssignmentEvaluationPanel } from './AssignmentAiContentReview';
import ep1 from '../api/ep1';
jest.mock('../api/ep1', () => ({ post: jest.fn() }));
jest.mock('./global1', () => ({ colid: 42, user: 'faculty@test', token: 'test-token' }));
test('checkbox is optional, independent of AI-content detection and sends authenticated request', async () => {
  const save = jest.fn(); ep1.post.mockResolvedValue({ data: { data: { _id: 's', plagiarismpercentage: 25 } } });
  render(<AssignmentEvaluationPanel submission={{ _id: 's' }} fullmarks={10} onEvaluated={save} />);
  expect(screen.getByRole('checkbox', { name: 'Check for plagiarism' })).not.toBeChecked();
  fireEvent.click(screen.getByRole('checkbox', { name: 'Check for plagiarism' })); expect(screen.getByRole('checkbox', { name: 'Check for AI content' })).not.toBeChecked();
  fireEvent.click(screen.getByRole('button', { name: 'AI evaluate submission' }));
  await waitFor(() => expect(ep1.post).toHaveBeenCalledWith('/api/v2/neplms/assignment-submissions/ai-evaluate', expect.objectContaining({ checkPlagiarism: true, checkAiContent: false }), { headers: { Authorization: 'Bearer test-token' } }));
  await waitFor(() => expect(save).toHaveBeenCalledWith({ _id: 's', plagiarismpercentage: 25 }));
});
test('no evidence is not zero; completed zero similarity is shown and persisted report can be opened', () => {
  const { rerender } = render(<PlagiarismReport report={{ checked: true, status: 'No comparable submissions', percentage: null }} />);
  expect(screen.queryByText(/0.00%/)).not.toBeInTheDocument(); expect(screen.getByText('No comparable submissions')).toBeInTheDocument();
  rerender(<PlagiarismReport report={{ checked: true, status: 'Completed', percentage: 0, limitations: 'Not proof of plagiarism', sources: [] }} percentage={0} />);
  fireEvent.click(screen.getByText('0.00% similarity')); expect(screen.getByText('Not proof of plagiarism')).toBeInTheDocument();
});
test('help states corpus limits and checking does not rerender unrelated populated results', () => {
  let results = 0; const Results = memo(() => { results++; return <div>{Array.from({ length: 100 }, (_, i) => <div key={i}>Submission {i}</div>)}</div>; });
  render(<><PlagiarismCheckbox checked={false} onChange={jest.fn()} /><Results /></>); const before = results;
  fireEvent.click(screen.getByRole('button', { name: 'How plagiarism similarity checking works' }));
  expect(screen.getByText(/does not search the internet/)).toBeInTheDocument(); expect(results).toBe(before);
});
