import fs from 'fs';
import path from 'path';
import { parse } from '@babel/parser';
import { studentMenuFlatItems, studentDefaultMenuGroups,studentMenuTitle } from './studentMenuData';

test('management catalog includes all named links in the student menu', () => {
  const ast = parse(fs.readFileSync(path.join(__dirname, 'menustud1.js'), 'utf8'), { sourceType: 'module', plugins: ['jsx'] });
  const paths = new Set(studentMenuFlatItems.map(item => item.path));
  const missing = [];
  const walk = (node, visit) => {
    if (!node || typeof node !== 'object') return;
    visit(node);
    Object.entries(node).forEach(([key,value]) => {
      if (key === 'loc') return;
      if (Array.isArray(value)) value.forEach(child => walk(child, visit));
      else if (value && typeof value === 'object') walk(value, visit);
    });
  };
  walk(ast, node => {
    if (node.openingElement?.name?.name !== 'ListItem') return;
    const to = node.openingElement.attributes.find(attr => attr.name?.name === 'to')?.value;
    let named = false;
    walk(node, child => {
      if (child.openingElement?.name?.name === 'ListItemText') named = true;
    });
    if (named && to?.type === 'StringLiteral' && !paths.has(to.value)) missing.push(to.value);
  });
  expect(missing).toEqual([]);
});
test('management catalog IDs and group names are unique', () => {
  expect(new Set(studentMenuFlatItems.map(item => item.id)).size).toBe(studentMenuFlatItems.length);
  expect(new Set(studentDefaultMenuGroups.map(group => group.group)).size).toBe(studentDefaultMenuGroups.length);
});
test('recent student pages are selectable under their correct groups',()=>{
  for(const [page,group] of [
    ['/student-programwise-exam-form-2a','Examination'],
    ['/student-admit-card-4b','Examination'],
    ['/faculty-feedback-student','Faculty feedback']
  ]) expect(studentMenuFlatItems.find(item=>item.path===page)?.menugroup).toBe(group);
});
test('form display names change without changing routes or custom titles',()=>{
  const oldPath='/student-programwise-exam-form-2',newPath='/student-programwise-exam-form-2a';
  expect(studentMenuFlatItems.find(item=>item.path===oldPath).title).toBe('Programwise form 1a');
  expect(studentMenuFlatItems.find(item=>item.path===newPath).title).toBe('Programwise form 2');
  expect(studentMenuTitle(oldPath,'Programwise form 2')).toBe('Programwise form 1a');
  expect(studentMenuTitle(newPath,'Programwise form 2a')).toBe('Programwise form 2');
  expect(studentMenuTitle(oldPath,'My custom form')).toBe('My custom form');
});
