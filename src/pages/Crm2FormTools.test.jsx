import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import ep1 from '../api/ep1';
import { FormBuilder, FormSetupFlow } from './Crm2FormSetup';
import { freeName, movePage, moveSection, sectionProblem, sectionToPage } from './Crm2FormTools';

jest.mock('../api/ep1', () => { const fn = jest.fn(); fn.get = jest.fn(); fn.post = jest.fn(); return fn; });
jest.mock('./global1', () => ({ colid: 30, token: 't', user: 'admin@x' }));
const field = (label, page, section) => ({ _id: label, fieldname: label.toLowerCase(), label, type: 'text', page, section, isrequired: 'No', isactive: 'Yes' });
const detail = { form: { formid: 'ug', title: 'UG form', isactive: 'Yes' }, criteria: {}, mappings: [], fields: [field('Name', 'Personal', 'Basic'), field('Caste', 'Personal', 'Category'), field('Marks', 'Education', 'School'), field('Fee', 'Payment', 'Basic')] };
const card = (formid, title) => ({ formid, title, level: 'UG', isactive: 'Yes', fields: 4, pages: 3, required: 0, mandatory: 0, additional: 0, programs: 0, years: [], assignments: 0 });
let rows;
beforeEach(() => { jest.clearAllMocks(); rows = [card('ug', 'UG form')]; ep1.get.mockImplementation(async url => ({ data: url.endsWith('/forms') ? { rows, summary: { forms: 1, fields: 4 } } : url.endsWith('/forms/ug') ? detail : {} })); });

test('order rules', () => {
  const s = (id, name, ...fields) => ({ id, name, fields }), pages = [{ id: 'a', name: 'A', sections: [s('1', 'X', 'f1'), s('2', 'Y', 'f2')] }, { id: 'b', name: 'B', sections: [s('3', 'X ', 'f3')] }], ids = ps => ps.map(p => `${p.id}:${p.sections.map(x => x.id + x.fields.join('')).join(',')}`);
  expect(ids(movePage(pages, 'b', 0))).toEqual(['b:3f3', 'a:1f1,2f2']); expect(movePage(pages, 'a', -1)).toBe(pages); expect(movePage(pages, 'b', 2)).toBe(pages);
  expect(ids(moveSection(pages, 'a', '2', 0))).toEqual(['a:2f2,1f1', 'b:3f3']);
  expect(ids(sectionToPage(pages, 'a', '2', 'b'))).toEqual(['a:1f1', 'b:3f3,2f2']); expect(ids(sectionToPage(pages, 'a', '1', 'b'))).toEqual(['a:2f2', 'b:3f3f1']);
  expect(ids(sectionToPage(pages, 'b', '3', 'a'))[1]).toBe('b:3-empty'); expect(sectionToPage(pages, 'a', '1', 'zz')).toBe(pages);
  expect(sectionProblem(pages)).toBe(''); expect(sectionProblem([{ name: 'A', sections: [s('1', 'X'), s('2', ' X')] }])).toMatch(/Two sections on A/); expect(freeName('New', ['New', 'New 2'])).toBe('New 3');
});

test('pages and sections are reordered in the builder and in Arrange, then saved in that order', async () => {
  ep1.post.mockResolvedValue({ data: { message: 'saved', formid: 'ug' } }); const onSaved = jest.fn();
  render(<FormBuilder formid="ug" onClose={jest.fn()} onSaved={onSaved} />); await screen.findByTestId('field-Name');
  fireEvent.click(screen.getByRole('button', { name: 'Move section Category up' })); expect(screen.getAllByRole('group', { name: /^Section/ }).map(g => g.getAttribute('aria-label'))).toEqual(['Section Category', 'Section Basic']);
  expect(screen.getByRole('button', { name: 'Move page earlier' })).toBeDisabled(); fireEvent.click(screen.getByRole('button', { name: 'Move page later' }));
  expect(screen.getByRole('tab', { name: '2. Personal (2)' })).toHaveAttribute('aria-selected', 'true'); expect(screen.getByLabelText('Page name')).toHaveValue('Personal');
  fireEvent.click(screen.getByRole('button', { name: 'Arrange' })); const popup = within((await screen.findByText('Arrange pages and sections')).closest('[role=dialog]'));
  fireEvent.click(popup.getByRole('button', { name: 'Move page Payment up' })); fireEvent.mouseDown(popup.getByRole('combobox', { name: 'Move section Category to page' }));
  fireEvent.click(await screen.findByRole('option', { name: /Education/ })); fireEvent.click(popup.getByRole('button', { name: 'Done' }));
  await waitFor(() => expect(screen.queryByText('Arrange pages and sections')).toBeNull()); fireEvent.click(screen.getByRole('button', { name: 'Save form' })); await waitFor(() => expect(onSaved).toHaveBeenCalled());
  expect(ep1.post.mock.calls[0][1].fields.map(f => `${f.page}/${f.section}/${f.label}`)).toEqual(['Education/School/Marks', 'Education/Category/Caste', 'Payment/Basic/Fee', 'Personal/Basic/Name']);
});

test('two sections with one name on a page block saving; new ones get a free name', async () => {
  render(<FormBuilder formid="ug" onClose={jest.fn()} onSaved={jest.fn()} />); await screen.findByTestId('field-Name'); const add = screen.getByRole('button', { name: 'Add section' }); fireEvent.click(add); fireEvent.click(add);
  expect(screen.getByRole('group', { name: 'Section New section 2' })).toBeInTheDocument(); expect(screen.getByRole('button', { name: 'Save form' })).toBeEnabled();
  fireEvent.change(screen.getAllByLabelText('Section name')[1], { target: { value: 'Basic' } }); expect(screen.getByRole('button', { name: 'Save form' })).toBeDisabled();
});

test('a form is duplicated from its card, with checks, and the copy opens', async () => {
  ep1.post.mockRejectedValueOnce({ response: { data: { message: 'The form ID "x" is already used.' } } }).mockImplementation(async (u, b) => { rows = [...rows, card('pg', b.title)]; return { data: { message: `${b.title} created from UG form`, formid: 'pg' } }; });
  render(<MemoryRouter initialEntries={['/x?view=forms&section=applications']}><FormSetupFlow rootCrumb={['Lead funnel', () => {}]} /></MemoryRouter>);
  fireEvent.click(await screen.findByRole('button', { name: 'Duplicate UG form' })); const title = screen.getByLabelText('New form title *'), create = screen.getByRole('button', { name: 'Create copy' }); expect(title).toHaveValue('UG form copy');
  fireEvent.change(title, { target: { value: ' ug form' } }); expect(screen.getByText('Another form already has this title')).toBeInTheDocument(); expect(create).toBeDisabled();
  fireEvent.change(title, { target: { value: 'PG form' } }); fireEvent.change(screen.getByLabelText('Form ID (optional)'), { target: { value: 'ug' } }); expect(create).toBeDisabled(); fireEvent.change(screen.getByLabelText('Form ID (optional)'), { target: { value: 'x' } });
  fireEvent.click(create); expect(await screen.findByText('The form ID "x" is already used.')).toBeInTheDocument(); fireEvent.click(create);
  expect(await screen.findByText('PG form created from UG form')).toBeInTheDocument(); expect(await screen.findByRole('button', { name: 'Form & validation' })).toBeInTheDocument();
  expect(ep1.post).toHaveBeenLastCalledWith('/api/v2/crm2-form-setup/forms/ug/duplicate', { title: 'PG form', newformid: 'x', level: 'UG', active: false }, expect.anything());
});
