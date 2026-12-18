import React from 'react';
import { applyPageDisplayTitles } from './menuPresentation';
import { assignedHeadingPages, changedMenuPages, groupAccessPages, roleMenuPages, menu2Groups } from './menuAccess2State';
const Text = () => null;
test('page display title is role-specific, preserves links and falls back when cleared', () => {
  const tree = <div><a href="/one" to="/one"><Text primary="Original" /></a></div>;
  const rules = [{ role: 'Faculty', access: 'Allow', path: '/one', displaytitle: 'My page' }];
  const output = applyPageDisplayTitles(tree, rules, 'Faculty');
  const link = React.Children.toArray(output.props.children)[0];
  expect(link.props.to).toBe('/one'); expect(link.props.children[0].props.primary).toBe('My page');
  expect(applyPageDisplayTitles(tree, rules, 'Accounts')).toBe(tree);
  expect(applyPageDisplayTitles(tree, [{ ...rules[0], displaytitle: '' }], 'Faculty')).toBe(tree);
  expect(applyPageDisplayTitles(tree, [{ ...rules[0], access: 'Deny' }], 'Faculty')).toBe(tree);
  expect(applyPageDisplayTitles(tree, [{ ...rules[0], role: 'All', configured2: true }], 'Faculty')).toBe(tree);
});
test('custom role groups retain metadata but do not treat All rules as selected-role assignments', () => {
  const catalog = [{ group: 'Original menu', pages: [{ path: '/one', title: 'Original' }, { path: '/two', title: 'Two' }] }];
  const rules = [{ role: 'All', path: '/two', title: 'Two', menugroup: 'Original menu', access: 'Allow' }, { role: 'Faculty', path: '/one', title: 'Original', menugroup: 'Original menu', groupname: 'Tools', groupdisplaytitle: 'My tools', displaytitle: 'My page', access: 'Allow' }];
  const pages = roleMenuPages(catalog, rules, 'Faculty');
  expect(pages[0]).toEqual(expect.objectContaining({ title: 'Original', menugroup: 'Original menu', groupname: 'Tools', displaytitle: 'My page' }));
  expect(pages[1].access).toBe('Deny');
  expect(menu2Groups(pages)[0]).toEqual(expect.objectContaining({ name: 'Tools', display: 'My tools' }));
});
test('All-role rules do not populate another role access, group or page names', () => {
  const catalog=[{group:'Academic configuration',pages:[{path:'/one',title:'Original'}]}];
  const rules=[{role:'All',access:'Allow',path:'/one',title:'Changed legacy title',menugroup:'Academic configuration',groupname:'All tools',displaytitle:'All page',groupdisplaytitle:'All display'}];
  const page=roleMenuPages(catalog,rules,'Faculty')[0];
  expect(page).toEqual(expect.objectContaining({access:'Deny',title:'Original',groupname:'Academic configuration',displaytitle:'',groupdisplaytitle:''}));
  expect(roleMenuPages(catalog,rules,'All')[0].displaytitle).toBe('All page');
});
test.each(['Faculty','Accounts','Admin','All'])('unassigned Evaluator Management and Integrated LMS are not assigned for %s',role=>{
  const catalog=[{group:'Evaluator Management',pages:[{path:'/evaluator',title:'Evaluator'}]},{group:'Integrated LMS',pages:[{path:'/lms',title:'LMS'}]}];
  expect(roleMenuPages(catalog,[],role).every(page=>page.access==='Deny')).toBe(true);
  const rows=roleMenuPages(catalog,[{role,path:'/lms',menugroup:'Integrated LMS',title:'LMS',access:'Allow'}],role);
  expect(rows.filter(page=>page.access==='Allow').map(page=>page.path)).toEqual(['/lms']);
});
test('unchecked stored rules cannot populate display names or custom groups', () => {
  const catalog=[{group:'Academic configuration',pages:[{path:'/one',title:'Original'}]}];
  const pages=roleMenuPages(catalog,[{role:'Faculty',path:'/one',title:'Original',menugroup:'Academic configuration',groupname:'Custom',access:'Deny',displaytitle:'Stale page',groupdisplaytitle:'Stale group'}],'Faculty');
  expect(pages[0]).toEqual(expect.objectContaining({groupname:'Academic configuration',displaytitle:'',groupdisplaytitle:''}));
  expect(menu2Groups(pages)[0].display).toBe('');
});
test('group save grants checked pages, denies unchecked pages and sends only differences',()=>{
  const catalog=[{group:'Academic configuration',pages:[{path:'/one',title:'One'},{path:'/two',title:'Two'}]},{group:'Finance',pages:[{path:'/three',title:'Three'}]}];
  const before=roleMenuPages(catalog,[{role:'Faculty',path:'/one',menugroup:'Academic configuration',title:'One',access:'Allow'}],'Faculty');
  const after=groupAccessPages(before,catalog,'Academic configuration',['/two'],'My academics');
  expect(after.find(page=>page.path==='/one').access).toBe('Deny');
  expect(after.find(page=>page.path==='/two').access).toBe('Allow');
  expect(after.find(page=>page.path==='/three')).toBe(before.find(page=>page.path==='/three'));
  expect(changedMenuPages(before,after).map(page=>page.path)).toEqual(['/one','/two']);
  expect(changedMenuPages(after,after)).toEqual([]);
});
test('one source group can be split across headings without revoking sibling headings',()=>{
  const catalog=[{group:'Integrated LMS',pages:[{path:'/one',title:'One'},{path:'/two',title:'Two'},{path:'/three',title:'Three'}]}];
  const initial=roleMenuPages(catalog,[],'Faculty');
  const teaching=groupAccessPages(initial,catalog,'Integrated LMS',['/one'],'','Teaching');
  const administration=groupAccessPages(teaching,catalog,'Integrated LMS',['/two'],'','Administration');
  expect(administration.find(page=>page.path==='/one')).toBe(teaching.find(page=>page.path==='/one'));
  expect(administration.filter(page=>page.access==='Allow').map(page=>page.groupname)).toEqual(['Teaching','Administration']);
  expect(changedMenuPages(teaching,administration).map(page=>page.path)).toEqual(['/two']);
  expect(assignedHeadingPages(administration,catalog,'Integrated LMS','Teaching').map(page=>page.path)).toEqual(['/one']);
  const removed=groupAccessPages(administration,catalog,'Integrated LMS',[],'','Teaching');
  expect(removed.find(page=>page.path==='/one').access).toBe('Deny');
  expect(removed.find(page=>page.path==='/two').access).toBe('Allow');
});
