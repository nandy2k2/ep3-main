import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import Page from './SupervisorSheet2Page';
import ep1 from '../api/ep1';
jest.mock('../api/ep1', () => ({ get: jest.fn() }));
jest.mock('./MenuPageShell', () => ({ children }) => <div>{children}</div>);
jest.mock('react-router-dom', () => ({ useNavigate: () => jest.fn() }));
jest.mock('./global1', () => ({ colid: 42 }));
const exam = { _id: 'e', academicyear: '2026-27', examname: 'Term End', examcode: 'E1' };
const course = { _id: 'c', program: 'Pharmacy', programcode: 'P1', course: 'Chemistry', coursecode: 'C1' };
beforeEach(() => {
  ep1.get.mockImplementation(url => Promise.resolve({ data: url.endsWith('/exams') ? { data: [exam] } : url.endsWith('/examcourses') ? { data: [course] } : url.endsWith('/examrolls') ? { data: [{ _id: 'roll1', seatno: '1' }] } : [{ institutionname: 'Master Institution' }] }));
});
async function select(label, text) {
  fireEvent.mouseDown(screen.getByRole('combobox', { name: label }));
  fireEvent.click(await screen.findByRole('option', { name: text }));
  await waitFor(() => expect(screen.getByRole('combobox', { name: label })).not.toBeDisabled());
}
test('cascades source masters, automatically fills codes and only loads rolls on request', async () => {
  render(<Page />);
  await waitFor(() => expect(screen.getByRole('combobox', { name: 'Academic year' })).not.toBeDisabled());
  expect(ep1.get.mock.calls.some(([url]) => url.endsWith('/examrolls'))).toBe(false);
  await select('Academic year', '2026-27');
  await select('Exam', 'Term End (E1)');
  expect(screen.getByLabelText('Exam code').value).toBe('E1');
  await select('Program', 'Pharmacy (P1)');
  expect(screen.getByLabelText('Program code').value).toBe('P1');
  await select('Course', 'Chemistry (C1)');
  expect(screen.getByLabelText('Course code').value).toBe('C1');
  fireEvent.click(screen.getByRole('button', { name: 'Load sheet' }));
  await screen.findByTitle('Supervisor sheet print preview');
  expect(ep1.get).toHaveBeenCalledWith('/api/v2/conductexam/examrolls', expect.objectContaining({ params: { colid: 42, academicyear: '2026-27', examcode: 'E1', program: 'Pharmacy', programcode: 'P1', course: 'Chemistry', coursecode: 'C1' } }));
  expect(ep1.get).toHaveBeenCalledWith('/api/institution', { params: { colid: 42 } });
});
test('2a uses only its examroll-backed endpoints for filters and unrestricted sheet data', async () => {
  ep1.get.mockImplementation(url => Promise.resolve({ data: url.endsWith('/options') ? { exams: [exam], courses: [course] } : { exam, course, institution: { institutionname: 'Master Institution' }, rows: [{ _id: 'r1', regno: 'REG1', fees: 'No', attendance: 'No', admitcardeligible: 'No' }] } }));
  render(<Page variant="2a"/>);
  await waitFor(() => expect(screen.getByRole('combobox', { name: 'Academic year' })).not.toBeDisabled());
  await select('Academic year', '2026-27'); await select('Exam', 'Term End (E1)');
  await select('Program', 'Pharmacy (P1)'); await select('Course', 'Chemistry (C1)');
  fireEvent.click(screen.getByRole('button', { name: 'Load sheet' }));
  await screen.findByTitle('Supervisor sheet print preview');
  expect(ep1.get).toHaveBeenCalledWith('/api/v2/conductexam/supervisor-sheet-2a/sheet', expect.objectContaining({ params: { colid: 42, academicyear: '2026-27', examcode: 'E1', program: 'Pharmacy', programcode: 'P1', course: 'Chemistry', coursecode: 'C1' } }));
  expect(ep1.get.mock.calls.every(([url]) => url.startsWith('/api/v2/conductexam/supervisor-sheet-2a/'))).toBe(true);
  expect(screen.getByRole('button', { name: 'Print' })).toBeEnabled();
});
test('2a Add opens examroll in an embedded popup', async () => {
  ep1.get.mockResolvedValue({ data: { exams: [exam], courses: [course] } });
  render(<Page variant="2a"/>);
  await waitFor(() => expect(screen.getByRole('combobox', { name: 'Academic year' })).not.toBeDisabled());
  fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Academic year' }));
  fireEvent.click(await screen.findByRole('option', { name: '+ Add Academic year' }));
  expect(await screen.findByTitle('Examroll source')).toHaveAttribute('src', '/examroll?embedded=1');
});
test('2b loads all matching rows by default and sends the selected payment filter only to its own endpoint',async()=>{
  ep1.get.mockImplementation(url=>Promise.resolve({data:url.endsWith('/options')?{exams:[exam],courses:[course]}:{exam,course,institution:{},rows:[{_id:'r1',regno:'R1',paymentstatus:'Paid',fees:'No',attendance:'No'}]}}));
  render(<Page variant="2b"/>);
  await waitFor(()=>expect(screen.getByRole('combobox',{name:'Academic year'})).not.toBeDisabled());
  await select('Academic year','2026-27');await select('Exam','Term End (E1)');await select('Program','Pharmacy (P1)');await select('Course','Chemistry (C1)');
  fireEvent.click(screen.getByRole('button',{name:'Load sheet'}));await screen.findByTitle('Supervisor sheet print preview');
  expect(ep1.get).toHaveBeenCalledWith('/api/v2/conductexam/supervisor-sheet-2b/sheet',expect.objectContaining({params:expect.objectContaining({payment:'All',programcode:'P1',coursecode:'C1'})}));
  await select('Payment status','Unpaid');expect(screen.queryByTitle('Supervisor sheet print preview')).toBeNull();
  fireEvent.click(screen.getByRole('button',{name:'Load sheet'}));await screen.findByTitle('Supervisor sheet print preview');
  expect(ep1.get).toHaveBeenCalledWith('/api/v2/conductexam/supervisor-sheet-2b/sheet',expect.objectContaining({params:expect.objectContaining({payment:'Unpaid'})}));
  expect(ep1.get.mock.calls.every(([url])=>url.startsWith('/api/v2/conductexam/supervisor-sheet-2b/'))).toBe(true);
});
test('practical requires a cascaded batch, sends it to the isolated endpoint and shows it in the same print format',async()=>{
 const course2={...course,_id:'c2',course:'Physics',coursecode:'C2'};
 ep1.get.mockImplementation((url,options)=>Promise.resolve({data:url.endsWith('/options')?{exams:[exam],courses:[course,course2]}:url.endsWith('/batches')?{batches:options.params.coursecode==='C1'?['Batch A','Batch B']:['Batch C']}:{exam,course,batch:options.params.batch,institution:{institutionname:'College'},rows:[{_id:'r1',regno:'REG1',fees:'No',attendance:'No',admitcardeligible:'No'}]}}));
 render(<Page variant="practical"/>);await waitFor(()=>expect(screen.getByRole('combobox',{name:'Academic year'})).not.toBeDisabled());
 await select('Academic year','2026-27');await select('Exam','Term End (E1)');await select('Program','Pharmacy (P1)');await select('Course','Chemistry (C1)');
 await waitFor(()=>expect(ep1.get).toHaveBeenCalledWith('/api/v2/conductexam/supervisor-sheet-practical/batches',expect.objectContaining({params:{colid:42,academicyear:'2026-27',examcode:'E1',program:'Pharmacy',programcode:'P1',course:'Chemistry',coursecode:'C1'}})));
 expect(screen.getByRole('button',{name:'Load sheet'})).toBeDisabled();await select('Batch','Batch A');fireEvent.click(screen.getByRole('button',{name:'Load sheet'}));
 const preview=await screen.findByTitle('Supervisor sheet print preview');expect(preview.getAttribute('srcdoc')).toContain('Batch: Batch A');expect(preview.getAttribute('srcdoc')).toContain('Supplementary Details');expect(screen.getByRole('button',{name:'Print'})).toBeEnabled();
 expect(ep1.get).toHaveBeenCalledWith('/api/v2/conductexam/supervisor-sheet-practical/sheet',expect.objectContaining({params:expect.objectContaining({batch:'Batch A'})}));
 await select('Course','Physics (C2)');expect(screen.queryByTitle('Supervisor sheet print preview')).toBeNull();expect(screen.getByRole('button',{name:'Load sheet'})).toBeDisabled();expect(screen.getByRole('combobox',{name:'Batch'})).toHaveValue('');await select('Batch','Batch C');
 expect(ep1.get.mock.calls.every(([url])=>url.startsWith('/api/v2/conductexam/supervisor-sheet-practical/'))).toBe(true);
});
test('practical Batch Add action opens examroll in the source popup without a menu',async()=>{
 ep1.get.mockResolvedValue({data:{exams:[exam],courses:[]}});render(<Page variant="practical"/>);await waitFor(()=>expect(screen.getByRole('combobox',{name:'Batch'})).not.toBeDisabled());
 fireEvent.mouseDown(screen.getByRole('combobox',{name:'Batch'}));fireEvent.click(await screen.findByRole('option',{name:'+ Add Batch'}));expect(await screen.findByTitle('Examroll source')).toHaveAttribute('src','/examroll?embedded=1');
});
