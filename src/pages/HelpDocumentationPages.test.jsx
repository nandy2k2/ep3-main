import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ExaminationHelpPage, FeesHelpPage, UserManagementHelpPage } from './HelpDocumentationPages';

jest.mock('./MenuPageShell', () => ({ children }) => <div>{children}</div>);
const show = (page, at = '/help') => render(<MemoryRouter initialEntries={[at]}>{page}</MemoryRouter>);

test('a guide opens with its flowchart and topic cards, and a card opens flowchart, steps and sample data', () => {
  show(<FeesHelpPage />);
  expect(screen.getByRole('img', { name: /Flowchart: the whole work/ })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Open Last dates and late fine' }));
  expect(screen.getByRole('heading', { name: 'Last dates and late fine', level: 1 })).toBeTruthy();
  expect(screen.getByRole('img', { name: /Is the fine right\? No: Correct/ })).toBeTruthy();
  expect(screen.getByText(/500 \+ 5 days x 50 = 750/)).toBeTruthy();
  expect(screen.getByRole('button', { name: /Download Example: last date/ })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Step 1 done' }));
  expect(screen.getByText(/1 of 3 steps done/)).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: /Next/ }));
  expect(screen.getByRole('heading', { name: 'Collect a fee at the counter and give the receipt', level: 1 })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'All topics' }));
  expect(screen.getByLabelText('Search this guide')).toBeTruthy();
});
test('examination help keeps its screen details and answers', () => {
  show(<ExaminationHelpPage />, '/help?topic=generate-mca-marksheet-2-pdf-zip-blockchain-qr');
  expect(screen.getByRole('heading', { name: 'What is on the screen' })).toBeTruthy();
  const answers = screen.getByRole('region', { name: 'Problems and answers' });
  fireEvent.click(within(answers).getByText('No data loaded'));
  expect(screen.getByText(/choose the Marksheet semester that has marks/i)).toBeTruthy();
});
test('search finds a topic by any word in it and says when nothing matches', async () => {
  show(<UserManagementHelpPage />);
  fireEvent.change(screen.getByLabelText('Search this guide'), { target: { value: 'student card missing' } });
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Open User And Student Master Data' })).toBeNull());
  expect(screen.getByRole('button', { name: 'Open Problems, screen details and checks' })).toBeTruthy();
  fireEvent.change(screen.getByLabelText('Search this guide'), { target: { value: 'zzzz' } });
  expect(await screen.findByText('No matching topics')).toBeTruthy();
});
