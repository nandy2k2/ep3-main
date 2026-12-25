import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import ep1 from '../api/ep1';
import templates from './onboardingTemplates.json';
import QuestionPaper from './QuestionPaper';
import { paperAt, paperErrors } from './questionPaperModel';

jest.mock('./MenuPageShell', () => ({ __esModule: true, default: ({ children }) => <div>{children}</div> }));
jest.mock('../api/ep1', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
jest.setTimeout(60000);
const q = (id, text, x) => ({ _id: id, type: 'MCQ', text, marks: 1, options: [{ text: 'Newton', iscorrect: true }, { text: 'Watt', iscorrect: false }], modules: [], topics: [], cos: ['CO1'], bloom: [], image: '', file: '', link: '', math: '', table: [], drawing: '', ...x });
const PAPER = { kind: 'exam', _id: 'e1', title: 'Mid term', state: 'Draft', on: false, started: 0, course: { course: 'Optics', coursecode: 'P1' }, rules: { types: ['MCQ', 'Descriptive'], several: false, instructions: true, tags: true, cos: 'many', rich: true }, sections: [{ _id: 's1', name: 'Section A', type: 'MCQ', instructions: 'Answer all', questions: [q('q1', 'Unit of force?'), q('q2', 'Unit of power?')] }, { _id: 's2', name: 'Section B', type: 'Descriptive', instructions: '', questions: [] }], questions: 2, marks: 2, syllabus: [{ module: 'Waves', topic: 'Interference' }], cos: [{ conumber: 'CO1', co: 'Explain' }], bloom: ['Remember', 'Apply'], ollama: [] };
let data, toast;
beforeEach(() => { data = PAPER; toast = jest.fn(); ep1.post.mockReset(); ep1.get.mockReset(); ep1.get.mockImplementation(async () => ({ data })); ep1.post.mockResolvedValue({ data: { message: 'Saved' } }); });
const show = p => render(<QuestionPaper kind="exam" id="e1" back="My online examination" onBack={() => {}} onToast={toast} onChanged={() => {}} {...p} />), last = () => ep1.post.mock.calls[ep1.post.mock.calls.length - 1];

test('address and checks', () => {
  expect(paperAt('quiz:65f0c0ffee65f0c0ffee65f0')).toEqual({ kind: 'quiz', id: '65f0c0ffee65f0c0ffee65f0' }); expect(paperAt('x:1')).toBeNull(); const two = q('a', 'T', { options: [{ text: 'a', iscorrect: true }, { text: 'b', iscorrect: true }] }); expect(paperErrors(two, {}).options).toBeTruthy(); expect(paperErrors(two, { several: true })).toEqual({});
});
test('the paper shows its sections with the three ways to add questions', async () => {
  show(); const add = await screen.findByRole('group', { name: 'Add questions' }); expect(within(add).getAllByRole('button').map(b => b.getAttribute('aria-label'))).toEqual(['Add question', 'Upload from Excel', 'Create with AI', 'Add section']); expect(within(screen.getByRole('region', { name: 'Section A' })).getByText('Unit of force?')).toBeInTheDocument(); expect(screen.getByText('Answer all')).toBeInTheDocument();
});
test('one by one: checked, saved into the chosen section, and ready for the next', async () => {
  show(); fireEvent.click(await screen.findByRole('button', { name: 'Add question to Section A' })); const box = await screen.findByRole('dialog'), type = (l, v) => fireEvent.change(within(box).getByLabelText(l), { target: { value: v } });
  fireEvent.click(within(box).getByRole('button', { name: 'Save question' })); expect(await within(box).findByText('Enter the question')).toBeInTheDocument(); expect(ep1.post).not.toHaveBeenCalled();
  type('Question *', 'Speed of light?'); type('Option A', '3e8'); type('Option B', '3e6'); fireEvent.click(within(box).getByRole('button', { name: 'Save and add another' })); expect(await within(box).findByText(/Add the next one/)).toBeInTheDocument(); expect(last()[0]).toMatch(/questions\/save$/); expect(last()[1]).toMatchObject({ kind: 'exam', id: 'e1', sectionid: 's1', question: { text: 'Speed of light?', type: 'MCQ' } }); expect(within(box).getByLabelText('Question *')).toHaveValue('');
});
test('a new section keeps its type and instructions; a repeated name is stopped', async () => {
  show(); fireEvent.click(await screen.findByRole('button', { name: 'Add section' })); const box = await screen.findByRole('dialog'); fireEvent.change(within(box).getByLabelText('Section name *'), { target: { value: 'section a' } }); fireEvent.click(within(box).getByRole('button', { name: 'Save section' })); expect(await within(box).findByText(/already has a section/)).toBeInTheDocument();
  fireEvent.change(within(box).getByLabelText('Section name *'), { target: { value: 'Section C' } }); fireEvent.click(within(box).getByRole('button', { name: /Written answers/ })); fireEvent.click(within(box).getByRole('button', { name: 'Save section' })); await waitFor(() => expect(last()[1]).toMatchObject({ name: 'Section C', type: 'Descriptive' }));
});
test('AI: questions are checked before they are added; repeats are left out', async () => {
  show(); fireEvent.click(await screen.findByRole('button', { name: 'Create with AI in Section A' })); const box = await screen.findByRole('dialog'); ep1.post.mockResolvedValueOnce({ data: { questions: [q('', 'New one?'), q('', 'Unit of force?', { problem: 'This question is already in Section A' })] } }); fireEvent.click(within(box).getByRole('button', { name: 'Create questions' }));
  fireEvent.click(await within(box).findByRole('button', { name: 'Add 1 question' })); await waitFor(() => expect(last()[0]).toMatch(/questions\/add$/)); expect(last()[1].questions.map(x => x.text)).toEqual(['New one?']); expect(last()[1].sectionid).toBe('s1');
});
test('several questions move or go together', async () => {
  show(); fireEvent.click(await screen.findByLabelText('Select question 1')); fireEvent.click(screen.getByLabelText('Select question 2')); fireEvent.click(screen.getByRole('button', { name: 'Move to section' })); fireEvent.click(await screen.findByRole('menuitem', { name: 'Section B' })); await waitFor(() => expect(last()[1]).toMatchObject({ sectionid: 's2', ids: ['q1', 'q2'] }));
});
test('once students have started, everything is view only', async () => {
  data = { ...PAPER, on: true, state: 'Live', started: 3 }; show(); expect(await screen.findByText(/can only be viewed/)).toBeInTheDocument(); for (const n of ['Add question', 'Add section', 'Edit question 1', 'Delete question 1', 'Back to draft']) expect(screen.queryByRole('button', { name: n })).toBeNull();
});
test('the coordinator can publish a teacher\'s exam; the template matches its columns', async () => {
  show({ back: 'Online examination' }); expect(await screen.findByRole('button', { name: 'Publish' })).toBeInTheDocument(); const T = templates['paper-questions']; for (const s of T.samples) expect(Object.keys(s).sort()).toEqual(Object.keys(T.headers).sort());
});
