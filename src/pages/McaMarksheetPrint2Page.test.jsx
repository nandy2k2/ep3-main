import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import ep1 from '../api/ep1';
import Page, { DEFAULT_SETTINGS, marksheetParams, notPassed, pdfName } from './McaMarksheetPrint2Page';
import { EvaluationPage, MarksheetPage, nameSize } from './McaMarksheet2Layout';
import { makeZip } from '../utils/zipStore';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';

let mockShell = 0, mockGrid = 0;
jest.mock('../api/ep1', () => { const fn = jest.fn(); fn.get = jest.fn(); fn.post = jest.fn(); return fn; });
jest.mock('./MenuPageShell', () => ({ children }) => { mockShell++; return <div>{children}</div>; });
jest.mock('@mui/x-data-grid', () => ({
  GridToolbar: () => null,
  DataGrid: ({ rows, onRowSelectionModelChange, rowSelectionModel }) => {
    mockGrid++;
    return <div><button onClick={() => onRowSelectionModelChange(rows.map(r => r._id))}>Tick all</button><span>{rowSelectionModel.length} ticked</span>{rows.map(r => <div key={r._id}>{r.name}</div>)}</div>;
  }
}));
jest.mock('html2canvas', () => jest.fn());
jest.mock('jspdf', () => ({ jsPDF: jest.fn() }));
jest.mock('qrcode', () => ({ toDataURL: jest.fn() }));
let mockPdfLinks = [];
jest.mock('../utils/zipStore', () => { const actual = jest.requireActual('../utils/zipStore'); return { ...actual, makeZip: jest.fn(actual.makeZip) }; });
jest.mock('./global1', () => ({ colid: 30, user: 'admin@test', name: 'Admin' }));

const students = [
  { _id: 'U1', name: 'Asha Rao', regno: 'S1', academicyear: '2025-26', regulation: 'R1', program: 'MCA', programcode: 'MCA', semester: '3' },
  { _id: 'U2', name: 'Ravi Kumar', regno: 'S2', academicyear: '2025-26', regulation: 'R1', program: 'MCA', programcode: 'MCA', semester: '3' },
  { _id: 'U3', name: 'No Data', regno: 'S3', academicyear: '2025-26', regulation: 'R1', program: 'MCA', programcode: 'MCA', semester: '3' }
];
const sheet = regno => ({ rows: [{ _id: 'r' + regno, regno, coursecode: 'MCA201', course: 'Advanced Java', credit: 4, ccegrade: 'C', seetheorygrade: '', seepracticalgrade: 'A+', overallgrade: 'B++', program: 'MCA', programcode: 'MCA', academicyear: '2024-25', semester: '2', exam: 'Summer - 2025' }], student: { name: regno }, institution: { institutionname: 'Sample Institute', address: 'City' }, summary: { creditsOffered: 4, creditsEarned: 4, gradePointsEarned: 26, spi: 6.5, result: 'Pass', classassigned: 'First' }, mooc: [] });
let clicked, clickSpy;
// jsdom never loads images; treat them as loaded so the PDF step does not wait for its 8 s image timeout.
beforeAll(() => Object.defineProperty(HTMLImageElement.prototype, 'complete', { configurable: true, get: () => true }));
const semesterData = { semesters: [
  { semester: '1', students: 1, academicyears: ['2023-24'], exams: [{ examcode: 'EX0', exam: 'Winter 2024' }] },
  { semester: '2', students: 2, academicyears: ['2024-25'], exams: [{ examcode: 'EX1', exam: 'Summer 2025' }] }
] };
const semesterReady = () => screen.findByText(/Semester 2 · 2 of 3 students have marks/);
beforeEach(() => {
  jest.clearAllMocks(); mockShell = 0; mockGrid = 0; clicked = [];
  window.localStorage.clear();
  html2canvas.mockImplementation(async () => ({ toDataURL: () => 'data:image/jpeg;base64,AAAA' }));
  mockPdfLinks = [];
  QRCode.toDataURL.mockImplementation(async url => `data:image/png;base64,QR:${url}`);
  jsPDF.mockImplementation(() => ({ addPage: jest.fn(), addImage: jest.fn(), link: (...a) => mockPdfLinks.push(a), output: () => new Uint8Array([37, 80, 68, 70]).buffer }));
  ep1.get.mockImplementation(async (url, { params } = {}) => {
    if (url.endsWith('/student-dynamic-filter/options')) return { data: { fields: [{ field: 'program', label: 'Program' }], options: {} } };
    if (url.endsWith('/mca-marksheet/options')) return { data: { options: { examcode: ['EX1'], academicyear: ['2025-26'] }, gradingTemplates: [], classConfigurations: [] } };
    if (url.endsWith('/mca-marksheet/print')) return { data: params.regno === 'S3' || params.semester !== '2' ? { rows: [] } : sheet(params.regno) };
    return { data: {} };
  });
  ep1.post.mockImplementation(async url => (url.endsWith('/student-dynamic-filter/search') ? { data: { data: students } } : url.endsWith('/student-semesters') ? { data: semesterData } : { data: {} }));
  global.URL.createObjectURL = jest.fn(() => 'blob:x'); global.URL.revokeObjectURL = jest.fn();
  clickSpy = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function click() { clicked.push(this.download); });
});
afterEach(() => clickSpy.mockRestore());

test('marksheet rows are fetched by enrollment no and the chosen marksheet semester, not the student profile', () => {
  expect(marksheetParams(students[0], { semester: '2' })).toEqual({ colid: 30, regno: 'S1', student: 'Asha Rao', exact: '1', semester: '2' });
  expect(marksheetParams(students[0], { semester: '2', academicyear: '2024-25', examcode: 'EX1', classconfigurationprogram: 'MCA 2024' })).toEqual({ colid: 30, regno: 'S1', student: 'Asha Rao', exact: '1', semester: '2', academicyear: '2024-25', examcode: 'EX1', classconfigurationprogram: 'MCA 2024' });
  const used = new Set();
  expect(pdfName(students[0], used)).toBe('S1_Asha Rao.pdf');
  expect(pdfName(students[0], used)).toBe('S1_Asha Rao (2).pdf');
});

test('several selected students download as one ZIP with a PDF each, and students without data are listed', async () => {
  render(<Page />);
  fireEvent.click(screen.getByRole('button', { name: 'Load students' }));
  expect(await screen.findByText('Asha Rao')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Tick all' }));
  await semesterReady();
  expect(ep1.post).toHaveBeenCalledWith('/api/v2/mca-marksheet/student-semesters', { colid: 30, regnos: ['S1', 'S2', 'S3'] }, expect.anything());
  fireEvent.click(await screen.findByRole('button', { name: 'Download ZIP (3 PDFs)' }));
  await waitFor(() => expect(makeZip).toHaveBeenCalled());
  expect(makeZip.mock.calls[0][0].map(f => f.name)).toEqual(['S1_Asha Rao.pdf', 'S2_Ravi Kumar.pdf', 'not-generated.txt']);
  expect(makeZip.mock.calls[0][0][2].data).toMatch(/S3 No Data: no marksheet rows for semester 2/);
  expect(clicked[0]).toMatch(/^MCA marksheets .*\.zip$/);
  expect(html2canvas).toHaveBeenCalledTimes(4);
  expect(await screen.findByText('2 marksheet PDFs downloaded')).toBeInTheDocument();
  const prints = ep1.get.mock.calls.filter(c => c[0].endsWith('/mca-marksheet/print')).map(c => c[1].params);
  expect(prints.map(p => p.regno)).toEqual(['S1', 'S2', 'S3']);
  expect(prints.every(p => p.semester === '2' && p.exact === '1' && !p.program && !p.academicyear)).toBe(true);
  expect(ep1.post.mock.calls.some(c => c[0].endsWith('/blockchain-store'))).toBe(false);
});

test('blockchain option stores each marksheet first and prints its statement number', async () => {
  ep1.post.mockImplementation(async url => (url.endsWith('/student-dynamic-filter/search') ? { data: { data: [students[0]] } } : url.endsWith('/student-semesters') ? { data: semesterData } : url.endsWith('/blockchain-store') ? { data: { data: { statementno: 'ST-77', hash: 'a'.repeat(64) } } } : { data: {} }));
  render(<Page />);
  fireEvent.click(screen.getByRole('button', { name: 'Load students' }));
  await screen.findByText('Asha Rao');
  fireEvent.click(screen.getByRole('button', { name: 'Tick all' }));
  await screen.findByText(/Semester 2 · 2 of 1 student have marks/);
  fireEvent.click(screen.getByLabelText(/Store in blockchain/));
  fireEvent.click(screen.getByRole('button', { name: 'Preview first selected' }));
  expect(await screen.findByText('ST-77')).toBeInTheDocument();
  const store = ep1.post.mock.calls.find(c => c[0].endsWith('/blockchain-store'))[1];
  expect(store).toMatchObject({ regno: 'S1', semester: '2', exact: '1', presentation: { settings: expect.objectContaining({ title: 'Semester Performance Report' }), scheme: expect.any(Object) } });
  const qrLink = screen.getByTitle('Open the verified copy');
  expect(qrLink.getAttribute('href')).toBe(`${window.location.origin}/verify-mca-marksheet?colid=30&regno=S1&hash=${'a'.repeat(64)}`);
  expect(screen.getByAltText('Blockchain verification QR code').getAttribute('src')).toContain('QR:');
  fireEvent.click(screen.getByRole('button', { name: 'Download PDF' }));
  await waitFor(() => expect(clicked).toEqual(['S1_Asha Rao.pdf']));
  expect(mockPdfLinks[0][4]).toEqual({ url: expect.stringContaining('/verify-mca-marksheet?') });
  expect(makeZip).not.toHaveBeenCalled();
});

test('typing in options or design fields does not re-render the shell or the student grid', async () => {
  render(<Page />);
  fireEvent.click(screen.getByRole('button', { name: 'Load students' }));
  await screen.findByText('Asha Rao');
  const shell = mockShell, grid = mockGrid;
  const classProgram = screen.getByRole('combobox', { name: 'Class configuration program' });
  act(() => classProgram.focus());
  fireEvent.change(classProgram, { target: { value: 'MC' } });
  expect(classProgram).toHaveValue('MC');
  fireEvent.click(screen.getByText(/Marksheet design/));
  const tagline = await screen.findByLabelText('Tagline under the name (red)');
  fireEvent.change(tagline, { target: { value: 'A tagline' } });
  expect(tagline).toHaveValue('A tagline');
  expect(mockShell).toBe(shell); expect(mockGrid).toBe(grid);
  fireEvent.click(screen.getByRole('button', { name: 'Save design' }));
  expect(JSON.parse(window.localStorage.getItem('mcaMarksheet2:30')).tagline).toBe('A tagline');
});

test('layout shows the report details, one-decimal credits, notes and the evaluation scheme', () => {
  render(<><MarksheetPage data={{ ...sheet('S1'), statementno: '123' }} settings={{ ...DEFAULT_SETTINGS, tagline: 'Our tagline', issuedate: '2026-11-04' }} />
    <EvaluationPage grades={[{ frommarks: 50, tomarks: 100, gradepoint: 6, grade: 'B' }, { frommarks: 0, tomarks: 44, gradepoint: 0, grade: 'F' }]} classes={[{ fromsgpa: 6.5, tosgpa: 7.49, classassigned: 'First class' }]} settings={DEFAULT_SETTINGS} /></>);
  expect(screen.getByText('Sample Institute')).toBeInTheDocument();
  expect(screen.getByText('Our tagline')).toBeInTheDocument();
  expect(screen.getByText('4.0')).toBeInTheDocument();
  expect(screen.getByText('123')).toBeInTheDocument();
  expect(screen.getByText('Date of issue : 04-11-2026')).toBeInTheDocument();
  expect(screen.getByText('* AB - Absent')).toBeInTheDocument();
  expect(screen.getByText('less than 45')).toBeInTheDocument();
  expect(screen.getByText('First class')).toBeInTheDocument();
  expect(nameSize('Short')).toBe(34); expect(nameSize('A very long institution name that keeps going')).toBe(20);
});

test('the semester dropdown lists only marksheet semesters and switching it changes what is fetched', async () => {
  render(<Page />);
  fireEvent.click(screen.getByRole('button', { name: 'Load students' }));
  await screen.findByText('Asha Rao');
  fireEvent.click(screen.getByRole('button', { name: 'Tick all' }));
  await semesterReady();
  fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Marksheet semester' }));
  fireEvent.click(await screen.findByRole('option', { name: /Semester 1 · 1 of 3/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Preview first selected' }));
  expect(await screen.findByText(/No MCA marksheet rows for Asha Rao \(S1\) in semester 1/)).toBeInTheDocument();
  expect(ep1.get.mock.calls.filter(c => c[0].endsWith('/mca-marksheet/print')).pop()[1].params.semester).toBe('1');
});

test('a clear warning shows when none of the ticked students have marksheet rows', async () => {
  ep1.post.mockImplementation(async url => (url.endsWith('/student-dynamic-filter/search') ? { data: { data: students } } : { data: { semesters: [] } }));
  render(<Page />);
  fireEvent.click(screen.getByRole('button', { name: 'Load students' }));
  await screen.findByText('Asha Rao');
  fireEvent.click(screen.getByRole('button', { name: 'Tick all' }));
  expect(await screen.findByText(/None of the 3 selected students have MCA marksheet rows yet/)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Download ZIP (3 PDFs)' })).toBeDisabled();
});

test('marksheets stored earlier show their verification QR without storing again', async () => {
  ep1.get.mockImplementation(async (url, { params } = {}) => {
    if (url.endsWith('/mca-marksheet/print')) { const d = sheet(params.regno); d.rows[0].blockchainhash = 'b'.repeat(64); return { data: d }; }
    if (url.endsWith('/mca-marksheet/options')) return { data: { gradingTemplates: [], classConfigurations: [] } };
    return { data: { fields: [], options: {} } };
  });
  render(<Page />);
  fireEvent.click(screen.getByRole('button', { name: 'Load students' }));
  await screen.findByText('Asha Rao');
  fireEvent.click(screen.getByRole('button', { name: 'Tick all' }));
  await semesterReady();
  fireEvent.click(screen.getByRole('button', { name: 'Preview first selected' }));
  expect((await screen.findByTitle('Open the verified copy')).getAttribute('href')).toContain(`hash=${'b'.repeat(64)}`);
  expect(ep1.post.mock.calls.some(c => c[0].endsWith('/blockchain-store'))).toBe(false);
});

test('logo watermark can be switched off, replaced by a link and sized', () => {
  const data = { ...sheet('S1'), institution: { institutionname: 'Sample Institute', logolink: 'https://cdn.test/logo.png' } };
  const { container, rerender } = render(<MarksheetPage data={data} settings={DEFAULT_SETTINGS} />);
  let wm = container.querySelector('[data-ms2-watermark]');
  expect(wm.getAttribute('src')).toBe('https://cdn.test/logo.png');
  expect(wm.style.width).toBe('300px'); expect(wm.style.opacity).toBe('0.08');
  rerender(<MarksheetPage data={data} settings={{ ...DEFAULT_SETTINGS, watermarkurl: 'https://cdn.test/seal.png', watermarksize: 400, watermarkopacity: 0.9 }} />);
  wm = container.querySelector('[data-ms2-watermark]');
  expect(wm.getAttribute('src')).toBe('https://cdn.test/seal.png'); expect(wm.style.width).toBe('400px'); expect(wm.style.opacity).toBe('0.4');
  rerender(<MarksheetPage data={data} settings={{ ...DEFAULT_SETTINGS, logowatermark: false, textwatermark: false }} />);
  expect(container.querySelector('[data-ms2-watermark]')).toBeNull();
  expect(screen.queryAllByText('SAMPLE INSTITUTE')).toHaveLength(0);
});

test('watermark controls are in Marksheet design and are saved', async () => {
  render(<Page />);
  fireEvent.click(screen.getByText(/Marksheet design/));
  fireEvent.change(await screen.findByLabelText('Watermark image link'), { target: { value: 'https://cdn.test/seal.png' } });
  fireEvent.click(screen.getByLabelText('Repeated institution name'));
  fireEvent.click(screen.getByRole('button', { name: 'Save design' }));
  const saved = JSON.parse(window.localStorage.getItem('mcaMarksheet2:30'));
  expect(saved).toMatchObject({ watermarkurl: 'https://cdn.test/seal.png', textwatermark: false, logowatermark: true, watermarkopacity: 0.08, watermarksize: 300 });
});

test('pass rule flags F, Fail, AB, Absent and missing overall grades only', () => {
  expect(notPassed([{ coursecode: 'A', overallgrade: 'B++' }, { coursecode: 'B', overallgrade: 'f' }, { coursecode: 'C', overallgrade: 'AB' }, { coursecode: 'D', overallgrade: '' }, { coursecode: 'E', overallgrade: 'Fail' }, { coursecode: 'G', overallgrade: 'O+' }]))
    .toEqual(['B (f)', 'C (AB)', 'D (no grade)', 'E (Fail)']);
});

test('only students who passed every subject get a marksheet, and failed students are never stored in blockchain', async () => {
  ep1.get.mockImplementation(async (url, { params } = {}) => {
    if (url.endsWith('/mca-marksheet/print')) {
      if (params.regno === 'S3') return { data: { rows: [] } };
      const d = sheet(params.regno);
      if (params.regno === 'S2') d.rows.push({ _id: 'x', regno: 'S2', coursecode: 'MCA202', course: 'DBMS', credit: 4, overallgrade: 'F', semester: '2' });
      return { data: d };
    }
    if (url.endsWith('/mca-marksheet/options')) return { data: { gradingTemplates: [], classConfigurations: [] } };
    return { data: { fields: [], options: {} } };
  });
  ep1.post.mockImplementation(async url => (url.endsWith('/student-dynamic-filter/search') ? { data: { data: students } } : url.endsWith('/student-semesters') ? { data: semesterData } : url.endsWith('/blockchain-store') ? { data: { data: { statementno: 'ST', hash: 'd'.repeat(64) } } } : { data: {} }));
  render(<Page />);
  fireEvent.click(screen.getByRole('button', { name: 'Load students' }));
  await screen.findByText('Asha Rao');
  fireEvent.click(screen.getByRole('button', { name: 'Tick all' }));
  await semesterReady();
  fireEvent.click(screen.getByLabelText('Only students who passed every subject'));
  fireEvent.click(screen.getByLabelText(/Store in blockchain/));
  fireEvent.click(screen.getByRole('button', { name: 'Download ZIP (3 PDFs)' }));
  expect(await screen.findByText('1 marksheet PDF downloaded; 1 skipped for not passing every subject')).toBeInTheDocument();
  const files = makeZip.mock.calls[0][0];
  expect(files.map(f => f.name)).toEqual(['S1_Asha Rao.pdf', 'not-generated.txt']);
  expect(files[1].data).toMatch(/S2 Ravi Kumar: not all subjects passed - MCA202 \(F\)/);
  expect(ep1.post.mock.calls.filter(c => c[0].endsWith('/blockchain-store')).map(c => c[1].regno)).toEqual(['S1']);
});
