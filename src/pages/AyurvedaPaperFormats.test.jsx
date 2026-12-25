import React, { Profiler } from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ep1 from '../api/ep1';
import { readWorkbook, saveWorkbook } from './AyurvedaExamUi';
import { parseUpload, sumAnswers } from './AyurvedaExamMarks';
import { answerKeyHtml, questionPaperHtml } from './PreExamAyurvedaPrint';
import { paperTemplate, parsePaper } from './PreExamAyurvedaPaperExcel';
import { PreExamSubmitPaperPage } from './PreExamAyurvedaPapers';
import { EnterMarksNursingPage } from './PostExamMarks';

jest.mock('../api/ep1', () => jest.fn());
jest.mock('./global1', () => ({ colid: 42, token: 'tok', user: 'a@test', name: 'Asha' }));
jest.mock('./AyurvedaExamUi', () => ({ ...jest.requireActual('./AyurvedaExamUi'), saveWorkbook: jest.fn(), readWorkbook: jest.fn() }));

const pattern = [{ no: 1, part: 'I', title: 'Multiple Choice Questions', count: 2, marks: 1 }, { no: 2, part: 'I', title: 'Long question', count: 1, marks: 10, choice: true }, { no: 3, part: 'II', title: 'Short note', count: 4, marks: 5, attempt: 3 }];
const q = (no, section, marks, mcq) => ({ no, section, marks, text: `Text ${no}`, options: mcq ? ['one', 'two', 'three', 'four'] : [], answer: '', images: [] });
const questions = () => [q('1.1', 1, 1, true), q('1.2', 1, 1, true), q('2', 2, 10), q('2 OR', 2, 10), ...[1, 2, 3, 4].map(i => q(`3.${i}`, 3, 5))];
const paper = x => ({ course: 'Adult Health', coursecode: 'AHN', type: 'Paper 1', format: 'nursing', pattern, instructions: 'Rule one', questions: questions(), status: 'Draft', revision: 2, ...x });
const exam = { _id: 'e1', examname: 'Fourth Semester Examination' };
const item = p => ({ _id: 'i1', course: 'Adult Health', coursecode: 'AHN', type: 'External', fromdate: '2026-01-01', todate: '2026-12-31', examname: 'Winter', files: [], papers: [{ type: 'Paper 1', status: 'Draft', closed: '', other: '', ...p }] });
let calls;
const mock = fn => { calls = []; ep1.mockImplementation(c => { calls.push(c); return Promise.resolve({ data: fn(c.url, c) }); }); };
const setter = (p, extra) => mock(url => (url.endsWith('/mine') ? { items: [item(p)] } : url.endsWith('/save') ? { revision: 3, status: 'Draft' } : { exam, institution: {}, closed: '', paper: paper(), ...extra }));
beforeAll(() => { const util = require('util'); Object.assign(global, { TextEncoder: util.TextEncoder, TextDecoder: util.TextDecoder }); });

test('right answer: marked by clicking the letter, saved on the page of the format, and the latest text goes with it', async () => {
  setter(); let commits = 0; render(<MemoryRouter><Profiler id="p" onRender={() => { commits++; }}><PreExamSubmitPaperPage page="submit-paper-nursing" /></Profiler></MemoryRouter>);
  fireEvent.click(await screen.findByRole('button', { name: 'Open AHN Paper 1' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Question 1.1: B is the right answer' }));
  expect(screen.getByRole('button', { name: 'Question 1.1: B is the right answer' })).toHaveAttribute('aria-pressed', 'true'); expect(screen.getByText('Right answer: B')).toBeInTheDocument(); expect(screen.getByText(/1 of 2 right answers marked/)).toBeInTheDocument();
  const box = screen.getByLabelText('Question 1.2'); fireEvent.change(box, { target: { value: 'New' } }); const before = commits; fireEvent.change(box, { target: { value: 'New text' } }); expect(commits - before).toBeLessThanOrEqual(2);
  fireEvent.click(screen.getByRole('button', { name: 'Submit paper' })); expect(await screen.findByText(/No right answer is marked for 1 multiple choice/)).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
  await waitFor(() => expect(calls.some(c => c.url.endsWith('/submit-paper-nursing/mine/i1/Paper%201/save'))).toBe(true));
  const sent = calls.find(c => c.url.endsWith('/save')).data; expect(sent.questions[0]).toMatchObject({ no: '1.1', answer: 'B' }); expect(sent.questions[1].text).toBe('New text'); expect(sent.questions.map(x => x.no)).toContain('2 OR'); expect(sent.replace).toBeUndefined();
});
test('a draft in another format is replaced only after asking', async () => {
  setter({ other: 'Submit paper' }, { replaces: 'Submit paper', paper: paper({ status: 'Not started' }) }); render(<MemoryRouter><PreExamSubmitPaperPage page="submit-paper-nursing" /></MemoryRouter>);
  fireEvent.click(await screen.findByRole('button', { name: 'Open AHN Paper 1' })); expect(calls).toHaveLength(1); fireEvent.click(await screen.findByRole('button', { name: 'Start in this format' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Save draft' })); await waitFor(() => expect(calls.find(c => c.url.endsWith('/save'))?.data.replace).toBe(true));
});
test('print: sections, OR and any three as on the paper; the right answer is only on the answer key', () => {
  const p = paper(); p.questions[0].answer = 'C'; p.questions[4].text = '<b>x</b>';
  const html = questionPaperHtml({ paper: p, exam, institution: { heading: 'My University', faculty: 'Faculty of Nursing' }, examtime: '10:00', examendtime: '12:00' });
  ['Section – I [12 Marks]', 'Section – II [15 Marks]', '[Any three]', '>OR<', 'Faculty of Nursing', 'Subject Code: AHN', '&lt;b&gt;x&lt;/b&gt;'].forEach(x => expect(html).toContain(x)); expect(html).not.toMatch(/answer:|right answer/i);
  const plain = paper(); plain.questions[4].text = '<b>x</b>'; expect(html).toBe(questionPaperHtml({ paper: plain, exam, institution: { heading: 'My University', faculty: 'Faculty of Nursing' }, examtime: '10:00', examendtime: '12:00' }));
  const key = answerKeyHtml({ paper: p, exam }); expect(key).toContain('three'); expect(key).toContain('Not marked'); expect(key).toContain('Confidential');
});
test('question Excel: the template fits the importer and bad rows are named', () => {
  const p = paper(); p.questions[0].answer = 'A'; const [sheet, sample] = paperTemplate(p);
  expect(parsePaper(sheet.rows, p.questions)).toEqual({ list: p.questions, errors: [] }); expect(parsePaper(sample.rows, p.questions).errors).toEqual([]);
  const h = sheet.rows[0], r = parsePaper([h, ['1.1', 'T', 'a', 'b', 'c', 'd', 'E'], ['1.2', 'T', 'a', 'A', 'c', 'd', 'A'], ['9.9', 'T'], ['2', 'T', '', '', '', '', 'A'], ['q2 or', 'Fine'], ['2 OR', 'Again']], p.questions);
  expect(r.list.map(x => x.no)).toEqual(['2 OR']); expect(r.errors).toHaveLength(5); expect(parsePaper([['x']], p.questions).errors[0]).toMatch(/Missing column/);
});

const cells = [{ key: '1.1', section: 1, max: 1 }, { key: '1.2', section: 1, max: 1 }, { key: '2.1', section: 2, max: 10, label: '2' }, ...[1, 2, 3, 4].map(i => ({ key: `3.${i}`, section: 3, max: 5, attempt: 3 }))];
test('enter marks: format headings, best three count, MCQ answers and template', async () => {
  expect(sumAnswers({ 3.1: '2', 3.2: '5', 3.3: '4', 3.4: '3', 2.1: '8' }, cells)).toBe(20); expect(sumAnswers({ 1.1: '1', 1.2: '' }, cells)).toBe(1); expect(sumAnswers({}, cells)).toBe('');
  mock(url => (url.endsWith('/save') ? { sheet: { mode: 'question', entries: {}, revision: 1 } } : { today: '2026-05-05', exam: { title: 'Winter', month: 'May', year: 2026 }, paper: { _id: 'a1', course: 'Adult Health', coursecode: 'AHN', programcode: 'BSC', semester: '4', pattern, totalmarks: 27, startdate: '2026-05-01', enddate: '2026-05-10', status: 'Open' }, slot: 1, questions: cells, answerKeys: [{ type: 'Paper 1', answers: [{ no: '1.1', section: 1, answer: 'C' }] }], students: [{ _id: 's1', regno: 'R1', name: 'Asha', seatno: 'S1' }], sheet: { mode: 'question', entries: {}, revision: 0 }, omr: {}, books: {}, solutions: [], open: true }));
  render(<MemoryRouter initialEntries={['/x?paper=a1']}><EnterMarksNursingPage /></MemoryRouter>);
  expect(await screen.findByText('[12 marks]')).toBeInTheDocument(); expect(screen.getByText('[15 marks]')).toBeInTheDocument(); expect(screen.getByText('(any 3)')).toBeInTheDocument();
  const put = (n, v) => fireEvent.change(screen.getByLabelText(`R1 question ${n}`), { target: { value: v } }); [['2', '8'], ['3.1', '2'], ['3.2', '5'], ['3.3', '4'], ['3.4', '3']].forEach(x => put(...x));
  expect(screen.getByLabelText('R1 question 3.1')).toHaveClass('extra'); expect(screen.getByRole('cell', { name: '20' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'MCQ answers' })); expect(within(await screen.findByRole('dialog')).getByText('C')).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'Close' }));
  fireEvent.click(screen.getByRole('button', { name: 'Excel template' })); const rows = saveWorkbook.mock.calls.at(-1)[0][0].rows; const back = parseUpload(rows, { students: [{ _id: 's1', regno: 'R1' }], questions: cells, mode: 'question', totalmarks: 27 }); expect(back.errors).toEqual([]); expect(back.applied.s1.answers).toEqual({ 2.1: '8', 3.1: '2', 3.2: '5', 3.3: '4', 3.4: '3' });
  fireEvent.click(screen.getByRole('button', { name: 'Save draft' })); await waitFor(() => expect(calls.find(c => c.url.includes('/enter-marks-nursing/sheet/a1/save'))?.data.rows[0].answers['3.1']).toBe('2'));
  expect(readWorkbook).not.toHaveBeenCalled();
});
