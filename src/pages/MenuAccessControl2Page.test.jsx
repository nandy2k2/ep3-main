import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import Page from './MenuAccessControl2Page';
import { managementRequest } from './ManageAllUsersPages';
import Shell from './MenuPageShell';
jest.mock('./ManageAllUsersPages', () => ({ managementRequest: jest.fn() }));
jest.mock('./MenuPageShell', () => jest.fn());
jest.mock('../utils/effectiveMenuAccess', () => ({ invalidateEffectiveMenu: jest.fn() }));
jest.mock('./MenuAccessControlPage', () => ({ getActiveMenuPages: () => [{ group: 'Academic configuration', pages: [{ path: '/one', title: 'One' }, { path: '/two', title: 'Two' }] },{group:'Finance',pages:[{path:'/three',title:'Three'}]}] }));
beforeEach(() => {
  Shell.mockImplementation(({ children }) => <div>{children}</div>);
  managementRequest.mockImplementation((url, body) => Promise.resolve(url === '/menu2/roles' ? ['Faculty'] : body ? { message: 'Saved' } : [{ role: 'Faculty', title: 'One', path: '/one', menugroup: 'Academic configuration', groupname: 'Academic configuration', access: 'Allow' }]));
});
async function start() { render(<Page />); fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Role' })); fireEvent.click(await screen.findByRole('option', { name: 'Faculty' })); await screen.findByRole('button', { name: 'Edit page One' }); }
test('assigned checks preload and title editing stays local, saving original route and names', async () => {
  await start();
  const tree = screen.getByRole('tree');
  expect(within(tree).getByRole('checkbox', { name: /One/ })).toBeChecked();
  expect(within(tree).getByRole('checkbox', { name: /Two/ })).not.toBeChecked();
  fireEvent.click(screen.getByRole('button', { name: 'Edit page One' }));
  const html = tree.innerHTML, calls = managementRequest.mock.calls.length, shells = Shell.mock.calls.length;
  for (const value of ['M', 'My', 'My page']) fireEvent.change(screen.getByLabelText('Page display title'), { target: { value } });
  expect(tree.innerHTML).toBe(html); expect(managementRequest.mock.calls.length).toBe(calls); expect(Shell.mock.calls.length).toBe(shells);
  fireEvent.click(screen.getByRole('button', { name: 'Save title' }));
  await waitFor(() => expect(managementRequest).toHaveBeenCalledWith('/menu2', { role: 'Faculty', pages: expect.arrayContaining([expect.objectContaining({ path: '/one', title: 'One', displaytitle: 'My page', access: 'Allow' })]) }));
  await screen.findByText('My page');
  fireEvent.click(await screen.findByRole('button', { name: 'Edit group Academic configuration' }));
  fireEvent.change(screen.getByLabelText('Group display title'), { target: { value: 'My academics' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save title' }));
  await screen.findByText('My academics');
});
test('new group takes checkbox-selected pages and is saved only for selected role', async () => {
  await start(); fireEvent.click(screen.getByRole('tab', { name: 'Add group' }));
  fireEvent.mouseDown(screen.getByRole('combobox',{name:'Menu group'}));
  fireEvent.click(await screen.findByRole('option',{name:'Academic configuration'}));
  fireEvent.change(screen.getByLabelText('Group display name'), { target: { value: 'My tools' } });
  fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Pages' }));
  fireEvent.click(await screen.findByRole('option', { name: 'Two | Academic configuration' }));
  fireEvent.keyDown(screen.getByRole('combobox', { name: 'Pages' }), { key: 'Escape' });
  fireEvent.click(screen.getByRole('button', { name: 'Save group access' }));
  await waitFor(() => expect(managementRequest).toHaveBeenCalledWith('/menu2', { role: 'Faculty', pages: expect.arrayContaining([expect.objectContaining({ path: '/two', title: 'Two', menugroup: 'Academic configuration', groupname: 'Academic configuration', groupdisplaytitle: 'My tools', access: 'Allow' })]) }));
});
test('Add group cascades pages and clears previous choices when menu group changes',async()=>{
  await start();fireEvent.click(screen.getByRole('tab',{name:'Add group'}));
  expect(screen.getByRole('combobox',{name:'Pages'})).toBeDisabled();
  fireEvent.mouseDown(screen.getByRole('combobox',{name:'Menu group'}));fireEvent.click(await screen.findByRole('option',{name:'Academic configuration'}));
  fireEvent.mouseDown(screen.getByRole('combobox',{name:'Pages'}));
  expect(screen.queryByRole('option',{name:'Three | Finance'})).toBeNull();
  fireEvent.click(screen.getByRole('option',{name:'Two | Academic configuration'}));
  fireEvent.keyDown(screen.getByRole('combobox',{name:'Pages'}),{key:'Escape'});
  fireEvent.mouseDown(screen.getByRole('combobox',{name:'Menu group'}));fireEvent.click(await screen.findByRole('option',{name:'Finance'}));
  expect(screen.getByRole('button',{name:'Save group access'})).not.toBeDisabled();
  fireEvent.mouseDown(screen.getByRole('combobox',{name:'Pages'}));
  expect(await screen.findByRole('option',{name:'Three | Finance'})).toBeTruthy();
  expect(screen.queryByRole('option',{name:'Two | Academic configuration'})).toBeNull();
});
test('display title editors exist only for selected pages and disappear when deselected', async () => {
  await start();
  expect(screen.queryByRole('button',{name:'Edit page Two'})).toBeNull();
  fireEvent.click(screen.getByRole('checkbox',{name:/Two/}));
  expect(screen.getByRole('button',{name:'Edit page Two'})).toBeTruthy();
  fireEvent.click(screen.getByRole('checkbox',{name:/Two/}));
  expect(screen.queryByRole('button',{name:'Edit page Two'})).toBeNull();
  fireEvent.click(screen.getByRole('button',{name:'Deselect all'}));
  expect(screen.queryByRole('button',{name:'Edit page One'})).toBeNull();
  expect(screen.queryByRole('button',{name:'Edit group Academic configuration'})).toBeNull();
  fireEvent.click(screen.getByRole('button',{name:'Save role access'}));
  await waitFor(()=>expect(managementRequest).toHaveBeenCalledWith('/menu2',{role:'Faculty',pages:expect.arrayContaining([expect.objectContaining({path:'/one',access:'Deny',displaytitle:'',groupdisplaytitle:''})])}));
});
test('tree can collapse and expand without changing selected access', async () => {
  await start();
  expect(screen.getByRole('button',{name:'Edit page One'})).toBeVisible();
  fireEvent.click(screen.getByRole('button',{name:'Collapse all'}));
  expect(screen.queryByRole('button',{name:'Edit page One'})).toBeNull();
  fireEvent.change(screen.getByLabelText('Search menu or page'),{target:{value:'One'}});
  expect(screen.queryByRole('button',{name:'Edit page One'})).toBeNull();
  fireEvent.click(screen.getByRole('button',{name:'Expand all'}));
  expect(await screen.findByRole('button',{name:'Edit page One'})).toBeVisible();
  expect(screen.getByRole('checkbox',{name:/One/})).toBeChecked();
  expect(managementRequest.mock.calls.filter(([url])=>url==='/menu2')).toHaveLength(0);
});
test('Add group preselects current access and saves selection and deselection for this role only',async()=>{
  await start();fireEvent.click(screen.getByRole('tab',{name:'Add group'}));
  fireEvent.mouseDown(screen.getByRole('combobox',{name:'Menu group'}));fireEvent.click(await screen.findByRole('option',{name:'Academic configuration'}));
  fireEvent.mouseDown(screen.getByRole('combobox',{name:'Pages'}));
  const one=await screen.findByRole('option',{name:'One | Academic configuration'}),two=screen.getByRole('option',{name:'Two | Academic configuration'});
  expect(within(one).getByRole('checkbox')).toBeChecked();expect(within(two).getByRole('checkbox')).not.toBeChecked();
  fireEvent.click(one);fireEvent.click(two);
  fireEvent.keyDown(screen.getByRole('combobox',{name:'Pages'}),{key:'Escape'});
  fireEvent.click(screen.getByRole('button',{name:'Save group access'}));
  await waitFor(()=>expect(managementRequest).toHaveBeenCalledWith('/menu2',{role:'Faculty',pages:expect.arrayContaining([expect.objectContaining({path:'/one',access:'Deny'}),expect.objectContaining({path:'/two',access:'Allow'})])}));
  const body=managementRequest.mock.calls.find(([url])=>url==='/menu2')[1];expect(body.pages).toHaveLength(2);
});
test('explicit tree search expands and highlights a matching node without changing access',async()=>{
  await start();fireEvent.click(screen.getByRole('button',{name:'Collapse all'}));
  const html=screen.getByRole('tree').innerHTML,requests=managementRequest.mock.calls.length;
  fireEvent.change(screen.getByLabelText('Search menu or page'),{target:{value:'Three'}});
  expect(screen.getByRole('tree').innerHTML).toBe(html);
  fireEvent.click(screen.getByRole('button',{name:'Search'}));
  const matched=await screen.findByRole('treeitem',{selected:true});
  expect(within(matched).getByRole('checkbox',{name:/Three/})).not.toBeChecked();
  expect(managementRequest.mock.calls.length).toBe(requests);
});
test('Assigned pages table is grouped and display-title save writes just one changed record',async()=>{
  await start();fireEvent.click(screen.getByRole('tab',{name:'Assigned pages'}));
  await screen.findByRole('grid');
  expect(screen.getByText('1 assigned page')).toBeTruthy();
  fireEvent.click(screen.getByRole('button',{name:'Edit assigned page One'}));
  const requests=managementRequest.mock.calls.length;
  fireEvent.change(screen.getByRole('textbox',{name:'Page display title',exact:true}),{target:{value:'Faculty title'}});
  expect(managementRequest.mock.calls.length).toBe(requests);
  fireEvent.click(screen.getByRole('button',{name:'Save title'}));
  await waitFor(()=>expect(managementRequest).toHaveBeenCalledWith('/menu2',{role:'Faculty',pages:[expect.objectContaining({path:'/one',title:'One',displaytitle:'Faculty title'})]}));
  await screen.findByText('Faculty title');
});
const assignedRules=[
  {role:'Faculty',title:'One',path:'/one',menugroup:'Academic configuration',groupname:'Academic configuration',access:'Allow'},
  {role:'Faculty',title:'Two',path:'/two',menugroup:'Academic configuration',groupname:'Academic configuration',access:'Allow'},
  {role:'Faculty',title:'Three',path:'/three',menugroup:'Finance',groupname:'Finance',access:'Allow'}
];
function loadAssignedRules(){managementRequest.mockImplementation((url,body)=>Promise.resolve(url==='/menu2/roles'?['Faculty']:body?{message:'Saved'}:assignedRules));}
test('Assigned pages can rename the complete group for the selected role only',async()=>{
  loadAssignedRules();await start();fireEvent.click(screen.getByRole('tab',{name:'Assigned pages'}));
  fireEvent.click(await screen.findByRole('button',{name:'Edit assigned group Academic configuration'}));
  fireEvent.change(screen.getByRole('textbox',{name:'Group display title'}),{target:{value:'Faculty academics'}});
  fireEvent.click(screen.getByRole('button',{name:'Save title'}));
  await waitFor(()=>expect(managementRequest).toHaveBeenCalledWith('/menu2',{role:'Faculty',pages:[expect.objectContaining({path:'/one',groupdisplaytitle:'Faculty academics'}),expect.objectContaining({path:'/two',groupdisplaytitle:'Faculty academics'})]}));
  await screen.findByText('Faculty academics');
});
test('removing a searched group revokes all its pages, not only visible matches',async()=>{
  loadAssignedRules();jest.spyOn(window,'confirm').mockReturnValue(true);
  await start();fireEvent.click(screen.getByRole('tab',{name:'Assigned pages'}));
  fireEvent.change(screen.getByLabelText('Search assigned pages'),{target:{value:'One'}});fireEvent.click(screen.getByRole('button',{name:'Search'}));
  fireEvent.click(await screen.findByRole('button',{name:'Remove assigned group Academic configuration'}));
  await waitFor(()=>expect(managementRequest).toHaveBeenCalledWith('/menu2',{role:'Faculty',pages:[expect.objectContaining({path:'/one',access:'Deny',displaytitle:'',groupdisplaytitle:''}),expect.objectContaining({path:'/two',access:'Deny',displaytitle:'',groupdisplaytitle:''})]}));
  fireEvent.click(screen.getByRole('button',{name:'Clear search'}));
  expect(await screen.findByRole('button',{name:'Remove assigned page Three'})).toBeTruthy();
  expect(screen.queryByRole('button',{name:'Remove assigned group Academic configuration'})).toBeNull();
});
test('removing a page leaves other pages and groups assigned; cancellation writes nothing',async()=>{
  loadAssignedRules();const confirm=jest.spyOn(window,'confirm').mockReturnValue(false);
  await start();fireEvent.click(screen.getByRole('tab',{name:'Assigned pages'}));
  fireEvent.click(await screen.findByRole('button',{name:'Remove assigned page One'}));
  expect(managementRequest.mock.calls.filter(([url])=>url==='/menu2')).toHaveLength(0);
  confirm.mockReturnValue(true);fireEvent.click(screen.getByRole('button',{name:'Remove assigned page One'}));
  await waitFor(()=>expect(managementRequest).toHaveBeenCalledWith('/menu2',{role:'Faculty',pages:[expect.objectContaining({path:'/one',access:'Deny'})]}));
  await waitFor(()=>expect(screen.queryByRole('button',{name:'Remove assigned page One'})).toBeNull());
  expect(await screen.findByRole('button',{name:'Remove assigned page Two'})).toBeTruthy();
  fireEvent.change(screen.getByLabelText('Search assigned pages'),{target:{value:'Three'}});fireEvent.click(screen.getByRole('button',{name:'Search'}));
  expect(await screen.findByRole('button',{name:'Remove assigned page Three'})).toBeTruthy();
});
test('group removal also revokes saved members with pending unchecked tree edits',async()=>{
  loadAssignedRules();jest.spyOn(window,'confirm').mockReturnValue(true);
  await start();fireEvent.click(screen.getByRole('checkbox',{name:/One/}));
  fireEvent.click(screen.getByRole('tab',{name:'Assigned pages'}));
  fireEvent.click(await screen.findByRole('button',{name:'Remove assigned group Academic configuration'}));
  await waitFor(()=>expect(managementRequest).toHaveBeenCalledWith('/menu2',{role:'Faculty',pages:[expect.objectContaining({path:'/one',access:'Deny'}),expect.objectContaining({path:'/two',access:'Deny'})]}));
});
test('Assigned pages excludes rules belonging to All or another role',async()=>{
  managementRequest.mockImplementation((url,body)=>Promise.resolve(url==='/menu2/roles'?['Faculty']:body?{message:'Saved'}:[assignedRules[0],{role:'All',title:'Evaluator',path:'/evaluator',menugroup:'Evaluator Management',access:'Allow'},{role:'Accounts',title:'LMS',path:'/lms',menugroup:'Integrated LMS',access:'Allow'}]));
  await start();fireEvent.click(screen.getByRole('tab',{name:'Assigned pages'}));
  await screen.findByText('1 assigned page');
  expect(screen.queryByText('Evaluator Management')).toBeNull();expect(screen.queryByText('Integrated LMS')).toBeNull();
});
test('Add group saves two different headings from one source group and reloads them independently',async()=>{
  let rules=[assignedRules[0]];
  managementRequest.mockImplementation((url,body)=>{
    if(url==='/menu2/roles')return Promise.resolve(['Faculty','Accounts']);
    if(body){for(const page of body.pages){rules=rules.filter(row=>row.path!==page.path);rules.push({...page,role:body.role});}return Promise.resolve({message:'Saved'});}
    return Promise.resolve(url.includes('Accounts')?[]:rules);
  });
  await start();fireEvent.click(screen.getByRole('tab',{name:'Add group'}));
  fireEvent.mouseDown(screen.getByRole('combobox',{name:'Menu group'}));fireEvent.click(await screen.findByRole('option',{name:'Academic configuration'}));
  fireEvent.change(screen.getByRole('combobox',{name:'Display heading'}),{target:{value:'Teaching'}});
  fireEvent.mouseDown(screen.getByRole('combobox',{name:'Pages'}));fireEvent.click(await screen.findByRole('option',{name:'One | Academic configuration'}));fireEvent.keyDown(screen.getByRole('combobox',{name:'Pages'}),{key:'Escape'});
  fireEvent.click(screen.getByRole('button',{name:'Save group access'}));
  await waitFor(()=>expect(managementRequest).toHaveBeenCalledWith('/menu2',{role:'Faculty',pages:[expect.objectContaining({path:'/one',menugroup:'Academic configuration',groupname:'Teaching',access:'Allow'})]}));
  await waitFor(()=>expect(screen.getByRole('button',{name:'Save group access'})).not.toBeDisabled());
  fireEvent.change(screen.getByRole('combobox',{name:'Display heading'}),{target:{value:'Administration'}});
  fireEvent.mouseDown(screen.getByRole('combobox',{name:'Pages'}));fireEvent.click(await screen.findByRole('option',{name:'Two | Academic configuration'}));fireEvent.keyDown(screen.getByRole('combobox',{name:'Pages'}),{key:'Escape'});
  fireEvent.click(screen.getByRole('button',{name:'Save group access'}));
  await waitFor(()=>expect(managementRequest).toHaveBeenCalledWith('/menu2',{role:'Faculty',pages:[expect.objectContaining({path:'/two',groupname:'Administration',access:'Allow'})]}));
  expect(rules.find(row=>row.path==='/one').groupname).toBe('Teaching');
  await waitFor(()=>expect(screen.getByRole('button',{name:'Save group access'})).not.toBeDisabled());
  fireEvent.mouseDown(screen.getByRole('combobox',{name:'Role'}));fireEvent.click(await screen.findByRole('option',{name:'Accounts'}));
  fireEvent.mouseDown(screen.getByRole('combobox',{name:'Role'}));fireEvent.click(await screen.findByRole('option',{name:'Faculty'}));
  await screen.findByRole('button',{name:'Edit group Teaching'});expect(screen.getByRole('button',{name:'Edit group Administration'})).toBeTruthy();
});
