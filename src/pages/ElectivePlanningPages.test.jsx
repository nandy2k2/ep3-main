import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import Page, { ELECTIVE_TEMPLATES, flattenRows, isWholeCount, printElectives, safeExportValue, savedOutcome } from './ElectivePlanningPages';
import ep1 from '../api/ep1';
import MenuPageShell from './MenuPageShell';
import { DataGrid } from '@mui/x-data-grid';
import * as XLSX from 'xlsx';

jest.mock('../api/ep1', () => ({ get: jest.fn(), post: jest.fn() }));
jest.mock('./global1', () => ({ colid: 42, token: 'test-token', user: 'admin' }));
jest.mock('./MenuPageShell', () => jest.fn(({ children }) => <div>{children}</div>));
jest.mock('@mui/x-data-grid', () => ({ DataGrid: jest.fn(({ rows, columns, onRowSelectionModelChange }) => <div data-testid="grid">{rows.map(row => <div key={row._id}>{row._id}{columns[0].renderCell({ row })}</div>)}<button onClick={() => onRowSelectionModelChange(rows.map(row => row._id))}>Select rows</button></div>) }));
jest.mock('xlsx', () => ({ ...jest.requireActual('xlsx'), writeFile: jest.fn() }));
jest.mock('recharts', () => ({ ...jest.requireActual('recharts'), ResponsiveContainer: ({ children }) => require('react').cloneElement(children, { width: 700, height: 260 }) }));
const options = { academicyears: ['2026-27'], regulations: ['R2026'], programs: [{ program: 'Science', programcode: 'P1' }, { program: 'Arts', programcode: 'P2' }], semesters: ['1', '2'] };
const requirement = { _id: 'req1', academicyear: '2026-27', regulation: 'R2026', program: 'Science', programcode: 'P1', semester: '1', noofelectives: 2 };
const gridMock = ({ rows, columns, onRowSelectionModelChange }) => <div data-testid="grid">{rows.slice(0, 10).map(row => <div key={row._id}>{row._id}{columns[0].renderCell({ row })}</div>)}<button onClick={() => onRowSelectionModelChange(rows.map(row => row._id))}>Select rows</button></div>;
beforeEach(() => {
  global.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
  jest.clearAllMocks();
  MenuPageShell.mockImplementation(({ children }) => <div>{children}</div>);
  DataGrid.mockImplementation(gridMock);
  ep1.get.mockResolvedValue({ data: options });
  ep1.post.mockImplementation(url => Promise.resolve({ data: url.endsWith('/list') ? { rows: [requirement], values: {} } : { saved: 1, errors: [] } }));
});
async function pick(label, value) {
  fireEvent.mouseDown(screen.getByRole('combobox', { name: label }));
  fireEvent.click(await screen.findByRole('option', { name: value }));
  fireEvent.keyDown(screen.getByRole('combobox', { name: label }), { key: 'Escape' });
}
async function load() {
  const years = screen.getAllByRole('combobox', { name: 'Academic year' });
  fireEvent.mouseDown(years[0]); fireEvent.click(await screen.findByRole('option', { name: '2026-27' }));
  fireEvent.click(screen.getByRole('button', { name: 'Load' }));
  await screen.findByRole('button', { name: 'Edit req1' });
}
test('options are authenticated and never autoload student or report rows', async () => {
  render(<Page />);
  await waitFor(() => expect(ep1.get).toHaveBeenCalled());
  expect(ep1.get.mock.calls.every(([url, config]) => url.endsWith('/electives/options') && config.headers.Authorization === 'Bearer test-token')).toBe(true);
  expect(ep1.post).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Load' })).toBeDisabled();
});
test('grids bind MongoDB _id values rather than requiring a synthetic id', async () => {
  render(<Page />); await load();
  const props = DataGrid.mock.calls.at(-1)[0];
  expect(typeof props.getRowId).toBe('function');
  expect(props.getRowId({ _id: 'mongo-record' })).toBe('mongo-record');
});
test('populated result grid and navigation do not re-render on draft typing; latest edit and reset work', async () => {
  ep1.post.mockImplementation(url => Promise.resolve({ data: url.endsWith('/list') ? { rows: Array.from({ length: 500 }, (_, i) => ({ ...requirement, _id: i ? `req${i + 1}` : 'req1' })) } : { saved: 1 } }));
  render(<Page />); await load();
  fireEvent.click(screen.getByRole('button', { name: 'Edit req1' }));
  await waitFor(() => expect(screen.getByLabelText('Number of electives')).toHaveValue(2));
  const shells = MenuPageShell.mock.calls.length, grids = DataGrid.mock.calls.length, requests = ep1.get.mock.calls.length;
  fireEvent.change(screen.getByLabelText('Number of electives'), { target: { value: '7' } });
  expect(MenuPageShell).toHaveBeenCalledTimes(shells); expect(DataGrid).toHaveBeenCalledTimes(grids); expect(ep1.get).toHaveBeenCalledTimes(requests);
  fireEvent.click(screen.getByRole('button', { name: 'Update' }));
  await waitFor(() => expect(ep1.post).toHaveBeenCalledWith('/api/v2/electives/requirements/save', expect.objectContaining({ _id: 'req1', noofelectives: 7, programs: [{ program: 'Science', programcode: 'P1' }], semesters: ['1'] }), expect.objectContaining({ headers: { Authorization: 'Bearer test-token' } })));
  await waitFor(() => expect(screen.getByLabelText('Number of electives')).toHaveValue(null));
  fireEvent.change(screen.getByLabelText('Number of electives'), { target: { value: '3' } }); fireEvent.click(screen.getByRole('button', { name: 'Reset' })); expect(screen.getByLabelText('Number of electives')).toHaveValue(null);
});
test.each(['requirements', 'offerings'])('%s template matches importer headers and sample', async mode => {
  render(<Page mode={mode} />); fireEvent.click(screen.getByRole('button', { name: 'Template' }));
  const book = XLSX.writeFile.mock.calls[0][0]; expect(XLSX.utils.sheet_to_json(book.Sheets.Electives)[0]).toEqual(ELECTIVE_TEMPLATES[mode]);
});
test('counts accept only finite non-negative safe whole numbers', () => {
  ['', ' ', -1, 1.5, Infinity, NaN, 'abc', Number.MAX_SAFE_INTEGER + 1].forEach(value => expect(isWholeCount(value)).toBe(false));
  [0, '2', 30].forEach(value => expect(isWholeCount(value)).toBe(true));
});
test('exports preserve program arrays and numbers and neutralize spreadsheet formulas', () => {
  const [row] = flattenRows([{ programs: options.programs, semesters: ['1', '2'], capacity: 60 }]);
  expect(row).toEqual({ programs: 'Science (P1); Arts (P2)', semesters: '1; 2', capacity: 60 });
  ['=1+1', '+SUM(A1)', '-cmd', '@SUM(A1)', '  =SUM(A1)'].forEach(value => expect(safeExportValue(value)).toBe(`'${value}`));
  expect(safeExportValue(60)).toBe(60); expect(safeExportValue(-2)).toBe(-2);
  expect(savedOutcome({ saved: 2, savedCountKnown: false })).toBe('At least 2 saved; some outcomes unknown');
});
test('StrictMode replays options effects without stranding the latest load', async () => {
  render(<React.StrictMode><Page mode="availability" /></React.StrictMode>);
  await pick('Academic year', '2026-27');
  expect(screen.getByRole('button', { name: 'Load' })).toBeEnabled();
  expect(ep1.get.mock.calls.some(([, config]) => config.signal.aborted)).toBe(true);
  expect(ep1.post).not.toHaveBeenCalled();
});
test('bulk delete requires confirmation and passes ids', async () => {
  render(<Page />); await load(); fireEvent.click(screen.getByRole('button', { name: 'Select rows' })); fireEvent.click(screen.getByRole('button', { name: 'Delete selected (1)' }));
  expect(ep1.post.mock.calls.some(([url]) => url.endsWith('/delete'))).toBe(false);
  fireEvent.click(screen.getByRole('button', { name: 'Delete', exact: true }));
  await waitFor(() => expect(ep1.post).toHaveBeenCalledWith('/api/v2/electives/requirements/delete', expect.objectContaining({ ids: ['req1'] }), expect.anything()));
});
test('reports POST explicit academic year; status drilldown and unique capacity summary', async () => {
  ep1.post.mockResolvedValue({ data: { rows: [{ ...requirement, status: 'OK' }, { ...requirement, _id: 'deficient', status: 'Deficient' }], summary: { availableSeats: 60 }, values: { status: ['OK', 'Deficient'] }, institution: { institutionname: 'Test Institute' } } });
  render(<Page mode="capacity" />); await pick('Academic year', '2026-27'); fireEvent.click(screen.getByRole('button', { name: 'Load' }));
  await waitFor(() => expect(ep1.post).toHaveBeenCalledWith('/api/v2/electives/reports/capacity', expect.objectContaining({ academicyear: '2026-27', filters: [] }), expect.anything()));
  await screen.findByText('60'); fireEvent.click(screen.getByRole('button', { name: 'Deficient 1' }));
  expect(screen.getByTestId('grid')).toHaveTextContent('deficient'); expect(screen.getByTestId('grid')).not.toHaveTextContent('req1');
});
test('upload retains and corrects only invalid rows using Excel row indices', async () => {
  const source = [{ ...ELECTIVE_TEMPLATES.requirements }, { ...ELECTIVE_TEMPLATES.requirements, programcode: 'BAD' }];
  const book = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(source), 'Electives');
  const bytes = XLSX.write(book, { type: 'array', bookType: 'xlsx' });
  ep1.post.mockResolvedValueOnce({ data: { saved: 1, errors: [{ row: 3, message: 'Unknown program' }] } }).mockResolvedValueOnce({ data: { saved: 1, errors: [] } });
  render(<Page />);
  fireEvent.change(screen.getByLabelText('Excel upload'), { target: { files: [{ arrayBuffer: async () => bytes }] } });
  fireEvent.click(await screen.findByRole('button', { name: 'Import 2' }));
  await screen.findByText('Row 3: Unknown program');
  expect(screen.getByLabelText('Upload row 2 programcode')).toHaveValue('BAD');
  expect(screen.queryByLabelText('Upload row 3 programcode')).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Upload row 2 programcode'), { target: { value: 'P2' } });
  fireEvent.click(screen.getByRole('button', { name: 'Import 1' }));
  await waitFor(() => expect(ep1.post).toHaveBeenLastCalledWith('/api/v2/electives/requirements/bulk', expect.objectContaining({ rows: [expect.objectContaining({ programcode: 'P2' })] }), expect.anything()));
  await waitFor(() => expect(screen.queryByLabelText('Upload row 2 programcode')).not.toBeInTheDocument());
});
test('requirement edit permits identity corrections and retains id across year cascades', async () => {
  ep1.get.mockResolvedValue({ data: { ...options, academicyears: ['2026-27', '2027-28'], regulations: ['R2026', 'R2027'] } });
  render(<Page />); await load(); fireEvent.click(screen.getByRole('button', { name: 'Edit req1' }));
  const editor = within(screen.getByRole('region', { name: 'Record editor' }));
  async function choose(label, value) {
    fireEvent.mouseDown(editor.getByRole('combobox', { name: label })); fireEvent.click(await screen.findByRole('option', { name: value })); fireEvent.keyDown(editor.getByRole('combobox', { name: label }), { key: 'Escape' });
  }
  await choose('Academic year', '2027-28');
  expect(editor.getByLabelText('Program codes')).toHaveValue('');
  await choose('Regulation', 'R2027'); await choose('Programs', 'Science (P1)'); await choose('Programs', 'Arts (P2)');
  expect(editor.getByLabelText('Program codes')).toHaveValue('P2');
  await choose('Semesters', '1'); await choose('Semesters', '2');
  fireEvent.click(screen.getByRole('button', { name: 'Update' }));
  await waitFor(() => expect(ep1.post).toHaveBeenCalledWith('/api/v2/electives/requirements/save', expect.objectContaining({ _id: 'req1', academicyear: '2027-28', regulation: 'R2027', programs: [{ program: 'Arts', programcode: 'P2' }], semesters: ['2'] }), expect.anything()));
  await screen.findByText('Changes saved');
});
test('report program name selection carries only backend program codes', async () => {
  ep1.post.mockResolvedValue({ data: { rows: [], summary: {}, values: {} } });
  render(<Page mode="availability" />); await pick('Academic year', '2026-27'); await pick('Programs', 'Science (P1)');
  expect(screen.getByLabelText('Program codes')).toHaveValue('P1');
  fireEvent.click(screen.getByRole('button', { name: 'Load' }));
  await waitFor(() => expect(ep1.post).toHaveBeenCalledWith('/api/v2/electives/reports/availability', expect.objectContaining({ filters: [{ field: 'programcode', value: ['P1'] }] }), expect.anything()));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Load' })).toBeEnabled());
});
test('official print uses logo, escaped institution header and flattened offerings', async () => {
  printElectives({ rows: [{ ...ELECTIVE_TEMPLATES.offerings, programs: options.programs, semesters: ['1', '2'] }], institution: { institutionname: '<Test Institute>', logolink: 'https://example.test/logo.png' }, title: 'Elective Master', year: '2026-27' });
  const frame = screen.getByTitle('Official electives print');
  const print = jest.fn(); frame.contentWindow.print = print; frame.contentWindow.focus = jest.fn();
  expect(frame.contentDocument.body.textContent).toContain('<Test Institute>');
  expect(frame.contentDocument.body.textContent).toContain('Science (P1); Arts (P2)');
  expect(frame.contentDocument.body.textContent).toContain('1; 2');
  const logo = frame.contentDocument.images[0]; expect(logo.src).toBe('https://example.test/logo.png'); fireEvent.load(logo);
  await waitFor(() => expect(print).toHaveBeenCalled()); frame.remove();
});
test('real chart sectors filter rows and grouped bars open offering tables', async () => {
  const cohort = { ...requirement, status: 'OK', requiredSeats: 50, availableSeats: 60, allocatedSeats: 50, offerings: [{ ...ELECTIVE_TEMPLATES.offerings, programs: options.programs, semesters: ['1'] }] };
  ep1.post.mockResolvedValue({ data: { rows: [cohort], summary: { availableSeats: 60 } } });
  const { container } = render(<Page mode="capacity" />);
  await pick('Academic year', '2026-27'); fireEvent.click(screen.getByRole('button', { name: 'Load' }));
  await screen.findByRole('button', { name: 'Available seats 60' });
  // Recharts exposes its generated chart marks as SVG paths rather than named controls.
  const sector = await waitFor(() => {
    // eslint-disable-next-line testing-library/no-node-access, testing-library/no-container
    const mark = container.querySelector('.recharts-pie-sector path'); expect(mark).not.toBeNull(); return mark;
  }, { timeout: 4000 });
  fireEvent.click(sector);
  expect(screen.getByRole('button', { name: 'All statuses' })).toBeInTheDocument();
  const bar = await waitFor(() => {
    // eslint-disable-next-line testing-library/no-node-access, testing-library/no-container
    const mark = container.querySelector('.recharts-bar-rectangle path'); expect(mark).not.toBeNull(); return mark;
  }, { timeout: 4000 });
  fireEvent.click(bar);
  const dialog = within(await screen.findByRole('dialog'));
  expect(dialog.getByText('Data Science')).toBeInTheDocument();
  expect(dialog.getByText('Science (P1); Arts (P2)')).toBeInTheDocument();
});
test('availability charts and summaries use elective counts rather than seats', async () => {
  ep1.post.mockResolvedValue({ data: { rows: [{ ...requirement, status: 'OK', requiredCount: 2, availableCount: 3, requiredSeats: 80, availableSeats: 90 }], summary: { requiredCount: 2, availableCount: 3, shortfall: 0 } } });
  render(<Page mode="availability" />); await pick('Academic year', '2026-27'); fireEvent.click(screen.getByRole('button', { name: 'Load' }));
  await screen.findByText('Elective requirements and availability');
  expect(screen.getByRole('button', { name: 'Required electives 2' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Available electives 3' })).toBeInTheDocument();
  expect(screen.queryByText('Seat demand and capacity')).not.toBeInTheDocument();
  expect(screen.queryByText('Allocated seats')).not.toBeInTheDocument();
});
