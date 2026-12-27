import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import * as XLSX from 'xlsx';
import AccessTransfer, { checkAccess, roleSource, sendAccess, studentSource } from './AccessTransfer';
import { sheetColumns, sheetRows } from './accessSheet';
import { managementRequest } from './ManageAllUsersPages';
import global1 from './global1';

jest.mock('./ManageAllUsersPages', () => ({ managementRequest: jest.fn() }));
jest.mock('../api/ep1', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
jest.mock('./MenuAccessControlPage', () => ({ getActiveMenuPages: () => [
  { group: 'LMS', pages: [{ path: '/lms-a', title: 'LMS classes' }, { path: '/lms-b', title: 'LMS reports' }] },
  { group: 'User management', pages: [{ path: '/user-management-dashboard', title: 'User management dashboard' }] }
] }));
jest.mock('../utils/effectiveMenuAccess', () => ({ invalidateEffectiveMenu: jest.fn() }));

const rule = (role, path, title, menugroup) => ({ role, path, title, menugroup, access: 'Allow' }), head = ['Menu Group', 'Page', 'Page Address'];
beforeEach(() => {
  global1.role = 'HOD';
  managementRequest.mockReset().mockImplementation(async path => {
    if (path === '/menu2?role=Faculty') return [rule('Faculty', '/lms-a', 'LMS classes', 'LMS')];
    if (path === '/menu2?role=HOD') return [rule('HOD', '/user-management-dashboard', 'User management dashboard', 'User management')];
    if (path.startsWith('/umd/student-menu?')) return path.includes('BCOM') ? [{ path: '/s-a' }] : [];
    return { message: 'Saved' };
  });
});

test('the export has one row for each page and one column for each role', () => {
  const pages = access => [{ path: '/b', title: 'B', menugroup: 'Z', access }, { path: '/a', title: 'A', menugroup: 'M', access: 'Deny' }];
  expect(sheetRows([{ label: 'Faculty', pages: pages('Allow') }, { label: 'HOD', pages: pages('Deny') }])).toEqual([
    { 'Menu Group': 'M', Page: 'A', 'Page Address': '/a', Faculty: 'Deny', HOD: 'Deny' }, { 'Menu Group': 'Z', Page: 'B', 'Page Address': '/b', Faculty: 'Allow', HOD: 'Deny' }]);
});

test('only changed cells are listed, and wrong rows say why', async () => {
  const { rows, warnings } = await checkAccess(roleSource(['Faculty', 'HOD']), [[...head, 'faculty', 'HOD'],
    ['LMS', 'LMS classes', '/lms-a', 'Deny', ''], ['LMS', 'LMS reports', '', 'yes', 'Deny'], ['', '', '/user-management-dashboard', 'Maybe', 'Deny'], ['', '', '/lms-a', 'Allow', ''], ['', '', '/nope', 'Allow', '']]);
  expect(rows.map(r => [r.rowNumber, r.target, r.now, r.next, r.error])).toEqual([
    [2, 'Faculty', 'Allow', 'Deny', undefined], [3, 'Faculty', 'Deny', 'Allow', undefined], [4, 'Faculty', 'Deny', 'Maybe', 'Maybe is not valid. Write Allow or Deny'],
    [4, 'HOD', 'Allow', 'Deny', 'You would lose this dashboard yourself'], [5, '', undefined, undefined, 'This page is in the file twice'], [6, '', undefined, undefined, 'This page address is not in the menu']]);
  expect(warnings[0]).toMatch(/1 cell is the same/);
});

test('built-in, student and unknown columns are refused, and so is a file without changes', async () => {
  const source = roleSource(['Faculty', 'HOD']), grid = (label, value = 'Allow') => [[...head, label], ['LMS', 'LMS classes', '/lms-a', value]];
  await expect(checkAccess(source, grid('Sysadmin'))).rejects.toThrow('sees every page');
  await expect(checkAccess(source, grid('Student'))).rejects.toThrow('set by program');
  await expect(checkAccess(source, grid('Clerk'))).rejects.toThrow('Clerk is not a role');
  await expect(checkAccess(source, grid('Faculty'))).rejects.toThrow('Nothing to change');
  await expect(checkAccess(roleSource(['Faculty']), grid('HOD'))).rejects.toThrow('is not the role Faculty');
  expect(() => sheetColumns([[...head, 'HOD', 'hod'], ['', '', '/a', '', '']])).toThrow('twice');
  expect(() => sheetColumns([['Role'], ['x']])).toThrow('Page Address column is missing');
});

test('each role is saved on its own, so one failure does not stop the others', async () => {
  const source = roleSource(['Faculty', 'HOD']), { rows } = await checkAccess(source, [[...head, 'Faculty', 'HOD'], ['', '', '/lms-a', 'Deny', 'Allow'], ['', '', '/lms-b', 'Allow', '']]);
  managementRequest.mockImplementation(async (path, body) => { if (body.role === 'HOD') throw Error('No access'); return {}; });
  const result = await sendAccess(source, rows);
  expect(result.map(r => [r.target, r.status, r.error])).toEqual([['Faculty', 'Saved', ''], ['HOD', 'Failed', 'No access'], ['Faculty', 'Saved', '']]);
  expect(managementRequest.mock.calls.find(c => c[1]?.role === 'Faculty')[1].pages.map(p => [p.path, p.access])).toEqual([['/lms-a', 'Deny'], ['/lms-b', 'Allow']]);
});

test('student menus are changed by year and program, with a warning for a first menu', async () => {
  const programs = [{ academicyear: '2026-27', program: 'B Com', programcode: 'BCOM' }, { academicyear: '2026-27', program: 'B Sc', programcode: 'BSC' }];
  const pagesOf = rules => ['/s-a', '/s-b'].map((path, order) => ({ path, title: path, menugroup: 'Home', order, access: rules.some(r => r.path === path) ? 'Allow' : 'Deny' }));
  const source = studentSource(programs, null, pagesOf), { rows, warnings } = await checkAccess(source, [[...head, '2026-27 | BCOM', '2026-27 | BSC'], ['', '', '/s-a', 'Deny', 'Allow'], ['', '', '/s-b', 'Allow', '']]);
  expect(warnings.join(' ')).toMatch(/BSC has no menu of its own yet/);
  await sendAccess(source, rows);
  const saved = managementRequest.mock.calls.filter(c => c[0] === '/umd/student-menu').map(c => c[1]);
  expect(saved[0]).toMatchObject({ programcode: 'BCOM', program: 'B Com', remove: ['/s-a'], add: [{ path: '/s-b' }] });
  expect(saved[1]).toMatchObject({ programcode: 'BSC', remove: [], add: [{ path: '/s-a' }] });
});

test('a file is checked and uploaded from the popup; unsaved ticks block the upload', async () => {
  const done = jest.fn(), source = roleSource(['Faculty']), view = render(<AccessTransfer source={source} dirty title="Upload access of Faculty" onDone={done} />);
  expect(screen.getByRole('button', { name: 'Bulk upload' })).toBeDisabled();
  view.rerender(<AccessTransfer source={source} title="Upload access of Faculty" onDone={done} />);
  fireEvent.click(screen.getByRole('button', { name: 'Bulk upload' }));
  const book = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([[...head, 'Faculty'], ['LMS', 'LMS reports', '/lms-b', 'Allow']]), 'Access');
  const data = XLSX.write(book, { type: 'array', bookType: 'xlsx' }), file = new File([data], 'a.xlsx'); file.arrayBuffer = async () => data;
  fireEvent.change(screen.getByLabelText('Excel file'), { target: { files: [file] } });
  fireEvent.click(await screen.findByRole('button', { name: 'Upload 1 row' }));
  expect(await screen.findByText(/1 saved, 0 not saved/)).toBeInTheDocument();
  await waitFor(() => expect(done).toHaveBeenCalled());
});
