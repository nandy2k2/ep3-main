import { documentList, fileProblem, validateDocuments } from './admissionSmartRules';

test('the applicant list is only what the form asks for, plus Photo', () => {
  const list = documentList([{ documentname: 'ID', displayorder: 20, allowedfiletypes: 'pdf', maxfilesize: '1 MB' }, { documentname: 'Photo', displayorder: 10, required: 'Yes' }, { documentname: 'Old', status: 'Inactive' }]);
  expect(list.map(d => [d.name, d.required, d.types, d.mb])).toEqual([['Photo', true, ['jpg', 'jpeg', 'png'], 10], ['ID', false, ['pdf'], 1]]);
  expect(validateDocuments(list, { documents: [] })).toEqual({ 'doc:Photo': 'Upload this document to continue' });
  expect(validateDocuments(list, { documents: [{ documenttype: 'photo' }] })).toEqual({});
  expect(fileProblem(list[1], { name: 'a.jpg', size: 1 })).toMatch(/PDF/); expect(fileProblem(list[1], { name: 'a.pdf', size: 2e6 })).toMatch(/1 MB/); expect(fileProblem(list[1], { name: 'a.pdf', size: 5 })).toBe('');
  for (const rows of [[], undefined, [{ documentname: 'Old', status: 'Inactive' }], [{ documentname: 'Photo', status: 'Inactive', required: 'Yes' }]]) expect(documentList(rows).map(d => [d.name, d.required, d.types])).toEqual([['Photo', false, ['jpg', 'jpeg', 'png']]]);
  expect(documentList([{ documentname: 'ID' }]).map(d => d.name)).toEqual(['Photo', 'ID']); expect(documentList([{ documentname: 'Passport size photo' }, { documentname: 'ID' }]).map(d => d.name)).toEqual(['Passport size photo', 'ID']);
});
