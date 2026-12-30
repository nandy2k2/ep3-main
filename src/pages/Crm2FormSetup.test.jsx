import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import ep1 from '../api/ep1';
import { AssignDialog, FormBuilder, FormSetupCard, FormSetupFlow, problems, toFields, toPages } from './Crm2FormSetup';

jest.mock('../api/ep1', () => { const fn = jest.fn(); fn.get = jest.fn(); fn.post = jest.fn(); return fn; });
jest.mock('./global1', () => ({ colid: 30, token: 't', user: 'admin@x' }));

const forms = { rows: [
  { formid: 'ug_form', title: 'UG admission form', level: 'UG', isactive: 'Yes', fields: 14, pages: 2, required: 6, mandatory: 2, additional: 1, programs: 3, years: ['2026-27'], assignments: 3 },
  { formid: 'pg_form', title: 'PG admission form', isactive: 'Yes', fields: 9, pages: 1, required: 4, mandatory: 0, additional: 0, programs: 0, years: [], assignments: 0 }
], summary: { forms: 2, inactive: 0, fields: 23, withcriteria: 1, programs: 3, unassigned: 1 } };
const detail = { form: { formid: 'ug_form', title: 'UG admission form', isactive: 'Yes' }, criteria: { mandatorycriteria: 'Class 12 at least 50%', validationcriteria: '' }, mappings: [{ _id: 'm1', academicyear: '2026-27', programcode: 'BBA', program: 'BBA' }],
  fields: [{ _id: 'a1', fieldname: 'full_name', label: 'Full name', type: 'text', page: 'Personal', section: 'Basic', isrequired: 'Yes', isactive: 'Yes' }, { _id: 'a2', fieldname: 'category', label: 'Category', type: 'dropdown', options: ['General', 'SC'], page: 'Personal', section: 'Basic', isrequired: 'No', isactive: 'Yes' }] };

beforeEach(() => {
  jest.clearAllMocks();
  ep1.get.mockImplementation(async url => {
    if (url.endsWith('/crm2-campus-queue/dashboard')) return { data: { day: '2026-12-22', today: '2026-12-22', access: {}, mine: {}, queue: null } };
    if (url.endsWith('/forms')) return { data: forms };
    if (url.endsWith('/forms/ug_form')) return { data: detail };
    if (url.endsWith('/programs')) return { data: { years: ['2026-27', '2025-26'], programs: [{ programcode: 'BBA', program: 'BBA', years: ['2026-27'] }, { programcode: 'BCA', program: 'BCA', years: ['2026-27'] }] } };
    return { data: {} };
  });
});

test('builder state round-trips pages, sections and order, and flags problems', () => {
  const pages = toPages(detail.fields);
  expect(pages).toHaveLength(1); expect(pages[0].sections[0].fields.map(f => f.label)).toEqual(['Full name', 'Category']);
  expect(toFields(pages).map(f => [f.fieldname, f.page, f.section, f.isrequired])).toEqual([['full_name', 'Personal', 'Basic', 'Yes'], ['category', 'Personal', 'Basic', 'No']]);
  pages[0].sections[0].fields.push({ uid: 'x', label: 'Full name', type: 'dropdown', options: [], fieldname: '', isactive: true });
  const p = problems(pages);
  expect(p.get('x')).toEqual(['Add at least one option', 'Field name "full_name" is used twice']);
});

test('dashboard card shows form totals and the flow lists form cards', async () => {
  const onOpen = jest.fn();
  render(<FormSetupCard onOpen={onOpen} />);
  const card = await screen.findByRole('button', { name: 'Form setup' });
  await waitFor(() => expect(within(card).getByText('program-years').previousSibling).toHaveTextContent('3'));
  expect(within(card).getByText('unassigned').previousSibling).toHaveTextContent('1');
  fireEvent.click(card); expect(onOpen).toHaveBeenCalled();
  render(<MemoryRouter initialEntries={['/crm2-admin-dashboard-2?view=forms']}><FormSetupFlow rootCrumb={['Lead funnel', () => {}]} /></MemoryRouter>);
  const applications = await screen.findByRole('button', { name: 'Application forms' }); expect(screen.getByRole('button', { name: 'Campus visit form' })).toBeInTheDocument();
  expect(within(applications).getByText('UG admission form')).toBeInTheDocument(); expect(screen.queryByRole('button', { name: 'New form' })).not.toBeInTheDocument();
  fireEvent.click(applications);
  expect(await screen.findByRole('button', { name: 'Open form UG admission form' })).toBeInTheDocument();
  expect(screen.getByText('2 mandatory rules · 1 additional rule')).toBeInTheDocument();
  expect(screen.getByText('Not assigned to any program')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Open form UG admission form' }));
  expect(await screen.findByRole('button', { name: 'Form & validation' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Assigned programs' })).toBeInTheDocument();
});

test('builder: add a field by clicking a type, edit it, add a rule and save everything', async () => {
  ep1.post.mockResolvedValue({ data: { message: 'UG admission form saved · 3 active fields', formid: 'ug_form' } });
  const onSaved = jest.fn();
  render(<FormBuilder formid="ug_form" onClose={jest.fn()} onSaved={onSaved} />);
  expect(await screen.findByTestId('field-Full name')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Add Number' }));
  fireEvent.change(screen.getByLabelText('Label *'), { target: { value: 'Class 12 marks' } });
  expect(screen.getByLabelText('Field name')).toHaveValue('class_12_marks');
  fireEvent.click(screen.getByRole('checkbox', { name: /Required/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Add Address block' }));
  expect(screen.getByRole('button', { name: 'Add Address block' })).toHaveAttribute('aria-disabled', 'true');
  fireEvent.click(screen.getByRole('button', { name: 'Add Address block 2' })); fireEvent.click(screen.getByRole('checkbox', { name: /Required/ }));
  fireEvent.click(screen.getByRole('tab', { name: /Validation criteria/ }));
  expect(screen.getByLabelText('Mandatory criteria rule 1')).toHaveValue('Class 12 at least 50%');
  fireEvent.click(within(screen.getByRole('group', { name: 'Additional criteria' })).getByRole('button', { name: 'Add rule' }));
  fireEvent.change(screen.getByLabelText('Additional criteria rule 2'), { target: { value: 'Name matches the ID proof' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save form' }));
  await waitFor(() => expect(onSaved).toHaveBeenCalledWith('UG admission form saved · 3 active fields', 'ug_form'));
  const [, body] = ep1.post.mock.calls[0];
  expect(body.form.formid).toBe('ug_form');
  expect(body.fields.map(f => [f.fieldname || f.label, f.type, f.isrequired])).toEqual([['full_name', 'text', 'Yes'], ['category', 'dropdown', 'No'], ['class_12_marks', 'number', 'Yes'], ['Address', 'addresspanel', 'No'], ['Address 2', 'addresspanel2', 'Yes']]);
  expect(body.criteria).toEqual({ mandatorycriteria: 'Class 12 at least 50%', validationcriteria: 'Name matches the ID proof', ai: null });
});

test('the AI that validates the form can be chosen with key and model, and is saved with the form', async () => {
  const K = 'k1', old = ep1.get.getMockImplementation();
  ep1.get.mockImplementation(async url => (url.endsWith('/crm2-ai-agents/options') ? { data: { keys: [{ _id: K, name: 'Office', provider: 'Claude', last4: '9999' }], models: { Claude: ['claude-a', 'claude-b'], OpenAI: ['gpt-a'], Gemini: ['gemini-a'] } } } : old(url)));
  ep1.post.mockResolvedValue({ data: { message: 'saved', formid: 'ug_form' } }); const onSaved = jest.fn();
  render(<FormBuilder formid="ug_form" onClose={jest.fn()} onSaved={onSaved} />);
  fireEvent.click(await screen.findByRole('tab', { name: /Validation criteria/ }));
  expect(await screen.findByRole('radio', { name: 'Default AI' })).toBeChecked();
  fireEvent.click(screen.getByRole('radio', { name: 'Choose the AI for this form' }));
  const save = screen.getByRole('button', { name: 'Save form' }); expect(save).toBeDisabled();
  fireEvent.click(await screen.findByRole('radio', { name: 'OpenAI' })); expect(screen.getByText('Choose the API key')).toBeInTheDocument(); expect(save).toBeDisabled();
  fireEvent.click(screen.getByRole('radio', { name: 'Claude' })); expect(screen.getByLabelText('API key *')).toHaveValue('Office (…9999)');
  fireEvent.change(screen.getByLabelText('Model *'), { target: { value: 'claude-b' } }); expect(save).toBeEnabled();
  fireEvent.click(save); await waitFor(() => expect(onSaved).toHaveBeenCalled());
  expect(ep1.post.mock.calls[0][1].criteria.ai).toEqual({ provider: 'Claude', keyid: K, model: 'claude-b' });
});

test('Address block 3 replaces Address block 2: a form shows only one of them', async () => {
  render(<FormBuilder formid="ug_form" onClose={jest.fn()} onSaved={jest.fn()} />); await screen.findByTestId('field-Full name'); const add = n => screen.getByRole('button', { name: `Add Address block ${n}` });
  fireEvent.click(add(2)); expect(add(3)).toHaveAttribute('aria-disabled', 'true'); expect(screen.getByText('Remove Address block 2 first')).toBeInTheDocument(); fireEvent.click(add(3)); expect(screen.queryByTestId('field-Address 3')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Remove Address 2' })); fireEvent.click(add(3)); expect(screen.getByTestId('field-Address 3')).toBeInTheDocument(); expect(screen.getByRole('button', { name: 'Save form' })).toBeEnabled();
  const f = (type, isactive) => ({ uid: type, type, label: type, fieldname: type, options: [], isactive }), of = on => problems([{ sections: [{ fields: [f('addresspanel2', on), f('addresspanel3', true)] }] }]);
  expect(of(false).size).toBe(0); expect(of(true).get('addresspanel3')[0]).toMatch(/not both/);
});

test('Diploma block is added once and can be required', async () => {
  render(<FormBuilder formid="ug_form" onClose={jest.fn()} onSaved={jest.fn()} />); await screen.findByTestId('field-Full name');
  fireEvent.click(screen.getByRole('button', { name: 'Add Diploma block' })); fireEvent.click(screen.getByTestId('field-Diploma')); expect(screen.getByText('Applicants must fill it in')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Add Diploma block' })).toHaveAttribute('aria-disabled', 'true'); expect(screen.getByRole('button', { name: 'Save form' })).toBeEnabled();
});

test('saved field names are locked and an untitled field blocks saving', async () => {
  render(<FormBuilder formid="ug_form" onClose={jest.fn()} onSaved={jest.fn()} />);
  fireEvent.click(await screen.findByTestId('field-Full name'));
  expect(screen.getByLabelText('Field name')).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'Add Short text' }));
  expect(screen.getByRole('button', { name: 'Save form' })).toBeDisabled();
});

test('assign previews new program-years, then assigns', async () => {
  ep1.post.mockImplementation(async (url, body) => (body.preview ? { data: { create: [{ academicyear: '2026-27', programcode: 'BCA' }], already: [{ academicyear: '2026-27', programcode: 'BBA' }], notoffered: [], shared: [] } } : { data: { message: 'UG admission form assigned to 1 program-year', created: 1 } }));
  const onChanged = jest.fn();
  render(<AssignDialog form={forms.rows[0]} onClose={jest.fn()} onChanged={onChanged} />);
  expect(await screen.findByText('Currently assigned (1)')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Select all 2' }));
  expect(await screen.findByText('1 new program-year will be assigned', {}, { timeout: 2000 })).toBeInTheDocument();
  expect(screen.getByText('1 program-year already use this form')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Assign form' }));
  await waitFor(() => expect(onChanged).toHaveBeenCalledWith('UG admission form assigned to 1 program-year'));
  expect(ep1.post).toHaveBeenLastCalledWith('/api/v2/crm2-form-setup/forms/ug_form/assign', { academicyears: ['2026-27'], programcodes: ['BBA', 'BCA'] }, expect.anything());
});

test('Documents tab edits the Form documents list, blocks problems and saves it with the form', async () => {
  const rows = [{ _id: 'x1', documentname: 'Marksheet', required: 'Yes', allowedfiletypes: 'pdf', maxfilesize: '5 MB', status: 'Active' }, { _id: 'x2', documentname: 'ID Card', required: 'No', allowedfiletypes: 'pdf,jpg,jpeg', status: 'Active' }];
  ep1.get.mockImplementation(async () => ({ data: { ...detail, documents: rows } })); ep1.post.mockResolvedValue({ data: { message: 'saved', formid: 'ug_form' } });
  const onSaved = jest.fn();
  render(<FormBuilder formid="ug_form" onClose={jest.fn()} onSaved={onSaved} />);
  fireEvent.click(await screen.findByRole('tab', { name: 'Documents (3)' }));
  const saveButton = screen.getByRole('button', { name: 'Save form' });
  fireEvent.click(screen.getByRole('button', { name: 'Add document' }));
  expect(screen.getByText('Enter the document name')).toBeInTheDocument(); expect(saveButton).toBeDisabled();
  expect(screen.getByLabelText('Document 1 name')).toHaveValue('Photo'); expect(screen.getByLabelText('Document 1 name')).toBeDisabled(); expect(screen.queryByRole('button', { name: 'Remove Photo' })).toBeNull(); expect(screen.queryByLabelText('Photo shown')).toBeNull();
  fireEvent.change(screen.getByLabelText('Document 4 name'), { target: { value: 'marksheet' } });
  expect(screen.getAllByText('This document is listed twice')).toHaveLength(2);
  fireEvent.change(screen.getByLabelText('Document 4 name'), { target: { value: 'Migration' } }); expect(saveButton).toBeEnabled();
  fireEvent.change(screen.getByLabelText('Migration max size'), { target: { value: '20' } }); expect(saveButton).toBeDisabled();
  fireEvent.change(screen.getByLabelText('Migration max size'), { target: { value: '2' } });
  fireEvent.click(screen.getByLabelText('Photo required')); fireEvent.click(screen.getByRole('button', { name: 'Move Migration up' })); fireEvent.click(screen.getByRole('button', { name: 'Remove ID Card' }));
  fireEvent.click(saveButton); await waitFor(() => expect(onSaved).toHaveBeenCalled());
  const body = ep1.post.mock.calls[0][1];
  expect(body.documents.map(d => [d._id, d.documentname, d.required, d.allowedfiletypes, d.maxfilesize])).toEqual([['', 'Photo', 'Yes', 'jpg,jpeg,png', ''], ['x1', 'Marksheet', 'Yes', 'pdf', '5'], ['', 'Migration', 'No', 'pdf,jpg,jpeg,png', '2']]);
  expect(body.removeddocuments).toEqual(['x2']);
});
