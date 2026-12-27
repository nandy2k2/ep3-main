import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import * as XLSX from 'xlsx';
import ep1 from '../api/ep1';
import templates from './onboardingTemplates.json';
import EmployeesPage, { EmployeeUpload, employeeErrors, makePassword } from './OnboardingEmployeesPage';
import StudentsPage, { StudentEditor, StudentUpload, newQuotas, contextErrors, dateField, studentErrors } from './OnboardingStudentsPage';
import TeacherPage, { byTeacher } from './OnboardingTeacherSubjectsPage';
import CoursePage, { CourseEditor, componentErrors, courseErrors } from './OnboardingCourseAssessmentPage';
import { readUpload } from './OnboardingKit';

let mockShell = 0;
jest.mock('./MenuPageShell', () => ({ __esModule: true, default: ({ children }) => { mockShell++; return <div>{children}</div>; } }));
jest.mock('../api/ep1', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
jest.setTimeout(60000);
if (!window.crypto) Object.defineProperty(window, 'crypto', { value: require('crypto').webcrypto });
const LISTS = { institutions: ['City College'], roles: ['Faculty', 'HOD'], departments: ['Physics', 'Office'], departmentmap: [{ department: 'Physics', institution: 'City College' }], designations: ['Professor'] };
const people = Array.from({ length: 24 }, (_, i) => ({ _id: `e${i}`, name: `Person ${i}`, role: 'Faculty', department: 'Physics', designation: 'Professor', institution: 'City College', mobile: '9876543210', email: `p${i}@x.in`, active: true }));
const course = (id, name) => ({ _id: id, academicyear: '2026-27', regulation: 'R1', program: 'BSc', programcode: 'BSC', type: 'Major', subject: 'Phy', semester: '1', course: name, coursecode: id.toUpperCase(), coursetype: 'Theory', modules: ['M1', 'M2'] });
const given = { ...course('c1', 'Optics'), _id: 'w1', facultyname: 'Asha Rao', facultyemail: 'asha@x.in', facultydepartment: 'Physics', hoursperweek: 6, modules: [], status: 'Active' };
const API = {
  '/employees/options': LISTS, '/employees': { rows: people, count: 24, summary: { total: 24, recent: 2, departments: [{ name: 'Physics', n: 24 }], roles: [{ name: 'Faculty', n: 24 }] } },
  '/students/setup': { programs: [{ year: '2026-27', program: 'BSc', programcode: 'BSC' }], regulations: ['R1'], semesters: ['1'], sections: ['A'], institutionname: 'City College', groups: [{ academicyear: '2026-27', programcode: 'BSC', program: 'BSc', n: 1, nophoto: 1 }] }, '/students': { rows: [{ _id: 's1', name: 'Ravi', regno: 'R1', program: 'BSc', academicyear: '2026-27', semester: '1', section: 'A', contact: '9876543210' }], total: 1 },
  '/teacher-subjects/options': { years: ['2026-27'], teachers: [{ name: 'Asha Rao', email: 'asha@x.in', department: 'Physics', designation: 'Professor', max: 8 }] }, '/teacher-subjects': { rows: [given], courses: [course('c1', 'Optics'), { ...course('c2', 'Heat'), coursetype: 'Practical' }] },
  '/courses/options': { years: ['2026-27'], mappedyears: ['2026-27'], programs: [{ year: '2026-27', program: 'BSc', programcode: 'BSC', institution: 'City College' }], regulations: ['R1'], semesters: ['1'], subjects: [], groups: ['Internal', 'External'], names: ['Mid test'] },
  '/courses': { rows: [{ ...course('c1', 'Optics'), credit: 4, status: 'Active', teachers: [], components: [{ _id: 'k1', assessmentgroup: 'Internal', assessmentcomponent: 'Mid test', componenttype: 'Theory', scoretype: 'Internal', grouptype: 'Best', marks: 30, passmarks: 12, weightage: 1, credits: 4, used: true }] }, { ...course('c2', 'Heat'), coursetype: 'Practical', teachers: [], components: [] }] }
};
beforeEach(() => { mockShell = 0; ep1.post.mockReset(); ep1.get.mockReset(); ep1.get.mockImplementation(async url => { const d = API[url.replace('/api/v2/onboarding', '')]; if (!d) throw Error(url); return { data: d }; }); });
const show = ui => render(<MemoryRouter>{ui}</MemoryRouter>);
const pick = async (label, option) => { const box = screen.getByLabelText(label); fireEvent.mouseDown(box); fireEvent.change(box, { target: { value: option.slice(0, 4) } }); fireEvent.click(await screen.findByRole('option', { name: new RegExp(option) })); };
const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const sheet = rows => { const b = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(b, XLSX.utils.json_to_sheet(rows), 'Upload'); const data = XLSX.write(b, { type: 'array', bookType: 'xlsx' }), f = new File([data], 'a.xlsx'); f.arrayBuffer = async () => data; return f; };

test('an email that is already registered opens a popup and the form stays open', async () => {
  show(<EmployeesPage />); await screen.findByText('Person 0'); fireEvent.click(screen.getByRole('button', { name: 'Add employee' }));
  fireEvent.click(screen.getByRole('button', { name: 'Save employee' })); expect(await screen.findByText('Choose the institution')).toBeTruthy(); expect(screen.getByText('Enter the email')).toBeTruthy(); expect(ep1.post).not.toHaveBeenCalled();
  await pick('Institution *', 'City College'); await pick('Role *', 'Faculty'); await pick('Department *', 'Physics'); await pick('Designation *', 'Professor');
  const gets = ep1.get.mock.calls.length, shell = mockShell;
  type('Name *', 'Asha'); type('Name *', 'Asha Rao'); type('Email *', 'asha@x.in'); type('Mobile *', '9876543210'); fireEvent.click(screen.getByRole('button', { name: 'Generate password' }));
  expect(mockShell).toBe(shell); expect(ep1.get.mock.calls.length).toBe(gets);
  ep1.post.mockRejectedValueOnce({ response: { status: 409, data: { code: 'DUPLICATE_EMAIL', email: 'asha@x.in', owner: { name: 'Old Asha', role: 'HOD' }, message: 'This email is already registered' } } });
  fireEvent.click(screen.getByRole('button', { name: 'Save employee' }));
  expect(await screen.findByText('Nothing was saved')).toBeTruthy(); expect(screen.getByText('Registered to Old Asha (HOD)')).toBeTruthy();
  expect(ep1.post.mock.calls[0][1]).toMatchObject({ name: 'Asha Rao', institution: 'City College', department: 'Physics', designation: 'Professor' }); expect(ep1.post.mock.calls[0][1].password.length).toBeGreaterThanOrEqual(8);
  fireEvent.click(screen.getByRole('button', { name: 'Change the email' })); await waitFor(() => expect(screen.queryByText('Nothing was saved')).toBeNull()); expect(screen.getByLabelText('Name *').value).toBe('Asha Rao');
  type('Email *', 'new@x.in'); ep1.post.mockResolvedValueOnce({ data: { message: 'Employee added' } }); fireEvent.click(screen.getByRole('button', { name: 'Save employee' })); await waitFor(() => expect(ep1.post.mock.calls[1][1].email).toBe('new@x.in')); await waitFor(() => expect(screen.queryByLabelText('Name *')).toBeNull());
});
test('bulk upload checks every row, shows duplicates in a popup and sends only the good rows', async () => {
  render(<EmployeeUpload lists={LISTS} onClose={() => {}} onDone={() => {}} />);
  ep1.post.mockImplementation(async (url, body) => ({ data: url.endsWith('/check') ? { rows: body.rows.map((r, i) => (i ? { ...r, error: 'This email is already registered', duplicate: true } : r)) } : { results: body.rows.map(r => ({ rowNumber: r.rowNumber, name: r.name, email: r.email, status: 'Saved', password: 'Abc12345x' })) } }));
  fireEvent.change(screen.getByLabelText('Excel file'), { target: { files: [sheet(templates.employees.samples)] } });
  expect(await screen.findByText('These rows will not be saved')).toBeTruthy(); fireEvent.click(screen.getByRole('button', { name: 'OK' }));
  expect(ep1.post.mock.calls[0][1].rows[0]).toMatchObject({ rowNumber: 2, pin: '411001', mobile: '9876543210', institution: 'City College' });
  await waitFor(() => expect(screen.queryByText('These rows will not be saved')).toBeNull()); fireEvent.click(screen.getByRole('button', { name: 'Upload 1 row' }));
  expect(await screen.findByText(/1 saved, 0 not saved, 2 left out/)).toBeTruthy(); expect(ep1.post.mock.calls[1][1].rows).toHaveLength(1); expect(screen.getByText('Abc12345x')).toBeTruthy();
});
test('templates match the importers and carry sample rows', async () => {
  for (const kind of ['employees', 'teachers', 'courses']) { const t = templates[kind], rows = await readUpload(kind, sheet(t.samples)); expect(t.samples.length).toBeGreaterThan(1); expect(Object.keys(rows[0]).sort()).toEqual(['rowNumber', ...Object.values(t.headers)].sort()); }
  await expect(readUpload('employees', sheet([{ Name: 'A' }]))).rejects.toThrow(/columns are missing: Institution/); await expect(readUpload('employees', new File(['x'], 'a.pdf'))).rejects.toThrow(/Excel/);
  const fs = require('fs'), path = require('path'), src = fs.readFileSync(path.resolve(__dirname, '../../../backend-main/services/studentUploadFormat1.js'), 'utf8'); for (const h of Object.keys(templates.students.headers)) expect(src).toContain(h);
});
test('student quota: chosen from the list, added from the form, and unknown quotas in a file are named', async () => {
  const setup = { ...API['/students/setup'], quotas: ['Merit'] }, saved = jest.fn(), lists = jest.fn();
  render(<StudentEditor record={{ _id: 's1', name: 'Ravi', regno: 'R1', quota: 'Old quota' }} setup={setup} onMaster={() => {}} onQuotas={lists} onClose={() => {}} onSaved={saved} />);
  expect(screen.getByLabelText('Quota').value).toBe('Old quota'); screen.getByLabelText('Quota').focus(); await pick('Quota', 'Merit'); expect(screen.getByText('Fees already in the ledger do not change')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Add quota' })); ep1.post.mockResolvedValueOnce({ data: { name: 'NRI', quotas: ['Merit', 'NRI'] } }); type('Quota name', 'NRI'); fireEvent.click(screen.getAllByRole('button', { name: 'Add quota' }).pop());
  await waitFor(() => expect(screen.getByLabelText('Quota').value).toBe('NRI')); expect(ep1.post.mock.calls[0][0]).toMatch(/onboarding\/students\/quotas$/); expect(lists).toHaveBeenCalled();
  ep1.post.mockResolvedValueOnce({ data: {} }); fireEvent.click(await screen.findByRole('button', { name: 'Save student' })); await waitFor(() => expect(saved).toHaveBeenCalled()); expect(ep1.post.mock.calls[1][1]).toMatchObject({ id: 's1', quota: 'NRI' });
  expect(newQuotas([{ quota: 'merit' }, { quota: 'Sports' }, { quota: 'sports ' }, { quota: '' }], ['Merit'])).toEqual(['Sports']);
});
test('student upload: a row with an unknown quota is refused and the quota can be added', async () => {
  const lists = jest.fn(); render(<StudentUpload setup={{ ...API['/students/setup'], quotas: ['Merit'] }} onMaster={() => {}} onQuotas={lists} onClose={() => {}} onDone={() => {}} />);
  ep1.post.mockImplementation(async url => ({ data: url.endsWith('/preview') ? { warnings: [], rows: [{ rowNumber: 2, name: 'Mia', regno: 'R9', contact: '9876543210', quota: 'Sports', error: '' }] } : url.endsWith('/quotas') ? { name: 'Sports', quotas: ['Merit', 'Sports'] } : { regnos: [], quotas: ['Merit'] } }));
  fireEvent.change(screen.getByLabelText('Excel file'), { target: { files: [sheet([{ Regno: 'R9' }])] } });
  expect(await screen.findByText('Quota Sports is not in the list')).toBeTruthy(); fireEvent.click(screen.getByRole('button', { name: 'Add Sports' })); fireEvent.click(screen.getAllByRole('button', { name: 'Add quota' }).pop());
  expect(await screen.findByText(/Sports added. Choose the file again/)).toBeTruthy(); expect(lists).toHaveBeenCalled();
});
test('field rules', () => {
  expect(['31/12/2005', '2005-12-31T00:00:00.000Z', '5-1-2005', ''].map(dateField)).toEqual(['2005-12-31', '2005-12-31', '2005-01-05', '']); expect(studentErrors({ name: 'A', regno: '1', dob: '31/12/2005' })).toEqual({});
  expect(Object.keys(employeeErrors({ mobile: '1', pin: '1', email: 'x', phone: 'x', country: 'India', password: '' })).sort()).toEqual(['department', 'designation', 'email', 'institution', 'mobile', 'name', 'password', 'phone', 'pin', 'role']);
  expect(studentErrors({ name: 'A', regno: '1', contact: '9876543210', aadhar: '123456789012' }, true)).toEqual({}); expect(Object.keys(studentErrors({ aadhar: '1', dob: '2999-01-01' }, true)).sort()).toEqual(['aadhar', 'contact', 'dob', 'name', 'regno']);
  expect(Object.keys(contextErrors({})).sort()).toEqual(['academicyear', 'password', 'program', 'section', 'semester']); expect(makePassword()).not.toBe(makePassword());
  expect(byTeacher([given, { ...given, _id: 'w2', hoursperweek: 4 }], API['/teacher-subjects/options'].teachers)[0]).toMatchObject({ hours: 10, max: 8, over: true });
});
test('students: cards load, and adding needs the class before anything is sent', async () => {
  show(<StudentsPage />); expect(await screen.findByText('Ravi')).toBeTruthy(); expect(screen.getByText('1 student without a photo.')).toBeTruthy();
  const saved = jest.fn(); render(<StudentEditor record={{}} setup={API['/students/setup']} onMaster={() => {}} onClose={() => {}} onSaved={saved} />);
  type(/Name as per qualifying/, 'Mia'); type(/^Regno/, 'R9'); type(/^Contact number/, '9876543210'); fireEvent.click(screen.getByRole('button', { name: 'Save student' })); expect(await screen.findByText('Choose the academic year')).toBeTruthy(); expect(ep1.post).not.toHaveBeenCalled();
  await pick('Academic year *', '2026-27'); await pick('Program *', 'BSc'); expect(screen.getByLabelText('Program code').value).toBe('BSC'); await pick('Semester *', '1'); type('Initial password *', 'Password1');
  ep1.post.mockResolvedValue({ data: { email: 'R9@citycollege' } }); fireEvent.click(screen.getByRole('button', { name: 'Save student' })); await waitFor(() => expect(saved).toHaveBeenCalledWith('Mia added. Login: R9@citycollege'));
  expect(ep1.post.mock.calls[0][1]).toMatchObject({ name: 'Mia', createOnly: true, defaultPassword: 'Password1', context: { academicyear: '2026-27', programcode: 'BSC', semester: '1', section: 'A' } });
});
test('teacher subject: an open course gets a teacher, and going over the limit needs a second click', async () => {
  show(<TeacherPage />); expect(await screen.findByText('Asha Rao')).toBeTruthy(); fireEvent.click(screen.getByRole('button', { name: /Courses without a teacher/ })); expect(screen.queryByText('Optics')).toBeNull();
  fireEvent.click(await screen.findByRole('button', { name: 'Give a teacher to Heat' })); const box = within(screen.getByRole('dialog')); fireEvent.click(box.getByRole('button', { name: 'Save' })); expect(await screen.findByText('Choose a teacher')).toBeTruthy();
  await pick('Teacher *', 'Asha'); expect(box.getByLabelText('Course type').value).toBe('Practical'); expect(box.getByLabelText('Course type').readOnly).toBe(true); const shell = mockShell; type('Hours per week *', '3'); type('Hours per week *', '4'); expect(mockShell).toBe(shell); expect(screen.getByText('10 h a week')).toBeTruthy();
  ep1.post.mockRejectedValueOnce({ response: { status: 409, data: { code: 'CAPACITY', message: 'Asha Rao would have 10 hours.' } } }); fireEvent.click(box.getByRole('button', { name: 'Save' })); fireEvent.click(await screen.findByRole('button', { name: 'Save anyway' }, { timeout: 4000 }));
  await waitFor(() => expect(ep1.post).toHaveBeenCalledTimes(2)); expect(ep1.post.mock.calls[0][1]).toMatchObject({ courseids: ['c2'], facultyemail: 'asha@x.in', hoursperweek: 4, confirm: false }); expect(ep1.post.mock.calls[1][1].confirm).toBe(true);
});

test('combined assessment: course and components are checked and saved together, and typing stays in the popup', async () => {
  show(<CoursePage />); expect(await screen.findByText('Optics')).toBeTruthy(); fireEvent.click(screen.getByRole('button', { name: /Without assessment/ })); expect(screen.queryByText('Optics')).toBeNull(); expect(screen.getByText('Heat')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Add course' })); const box = within(screen.getByRole('dialog')); fireEvent.click(box.getByRole('button', { name: 'Save all' })); expect(await screen.findByText('Choose Theory or Practical')).toBeTruthy(); expect(ep1.post).not.toHaveBeenCalled();
  await pick('Regulation *', 'R1'); await pick('Program *', 'BSc'); expect(box.getByLabelText('Program code').value).toBe('BSC'); await pick('Semester *', '1');
  fireEvent.mouseDown(box.getByLabelText('Course type *')); fireEvent.click(await screen.findByRole('option', { name: 'Practical' }));
  const shell = mockShell, gets = ep1.get.mock.calls.length; type('Subject / Group *', 'Phy'); type('Course *', 'Waves'); type('Course code *', 'C3'); type('Credit', '2');
  const one = within(screen.getByRole('group', { name: 'Component 1' })); fireEvent.change(one.getByLabelText('Assessment component *'), { target: { value: 'Record' } }); fireEvent.change(one.getByLabelText('Marks *'), { target: { value: '2' } }); fireEvent.change(one.getByLabelText('Marks *'), { target: { value: '20' } }); fireEvent.change(one.getByLabelText('Pass marks'), { target: { value: '25' } });
  expect(one.getByText('Not above 20')).toBeTruthy(); fireEvent.change(one.getByLabelText('Pass marks'), { target: { value: '8' } }); expect(mockShell).toBe(shell); expect(ep1.get.mock.calls.length).toBe(gets);
  ep1.post.mockRejectedValueOnce({ response: { status: 409, data: { message: 'Already mapped', errors: { coursecode: 'This course is already mapped' } } } }).mockResolvedValue({ data: { message: 'Waves saved' } });
  fireEvent.click(box.getByRole('button', { name: 'Save all' })); expect(await screen.findByText('This course is already mapped')).toBeTruthy(); type('Course code *', 'C4'); fireEvent.click(box.getByRole('button', { name: 'Save all' }));
  await waitFor(() => expect(ep1.post).toHaveBeenCalledTimes(2)); expect(ep1.post.mock.calls[1][1]).toMatchObject({ course: { academicyear: '2026-27', programcode: 'BSC', institution: 'City College', coursecode: 'C4', coursetype: 'Practical' }, removed: [], components: [{ assessmentcomponent: 'Record', marks: '20', passmarks: '8', credits: 2 }] });
});
test('combined assessment: a component with marks is locked, a removed one is sent by id', async () => {
  const saved = jest.fn(), row = API['/courses'].rows[0], extra = { ...row.components[0], _id: 'k2', assessmentcomponent: 'Assignment', used: false }; ep1.post.mockResolvedValue({ data: { message: 'ok' } });
  render(<CourseEditor record={{ ...row, components: [row.components[0], extra] }} options={API['/courses/options']} year="2026-27" onMaster={() => {}} onClose={() => {}} onSaved={saved} />);
  expect(screen.getByLabelText('Course code *').disabled).toBe(true); expect(screen.getByRole('button', { name: 'Remove component 1' }).disabled).toBe(true); fireEvent.click(screen.getByRole('button', { name: 'Remove component 2' })); fireEvent.click(screen.getByRole('button', { name: 'Save all' }));
  await waitFor(() => expect(saved).toHaveBeenCalled()); expect(ep1.post.mock.calls[0][1]).toMatchObject({ id: 'c1', removed: ['k2'], components: [{ id: 'k1' }] }); expect(ep1.post.mock.calls[0][1].components).toHaveLength(1);
});
test('course and component rules', () => {
  expect(Object.keys(courseErrors({ credit: '', amount: '' })).length).toBe(9); const c = { assessmentgroup: 'Internal', assessmentcomponent: 'Test', componenttype: 'Theory', scoretype: 'Internal', grouptype: 'Best', marks: 30, passmarks: 10, weightage: 1, credits: '' };
  expect(componentErrors([c, { ...c, assessmentcomponent: ' test ' }])[1].assessmentcomponent).toBe('Same as component 1'); expect(componentErrors([{ ...c, weightage: 2, used: true, least: 40 }])[0]).toEqual({ weightage: '0 to 1', marks: 'At least 40' });
});
