import React from 'react';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { mainListItems } from './menucas1';
import global1 from './global1';
import { loadEffectiveMenu } from '../utils/effectiveMenuAccess';
jest.mock('./global1', () => ({ colid: 42, role: 'Faculty' }));
jest.mock('../utils/effectiveMenuAccess', () => ({ loadEffectiveMenu: jest.fn() }));
jest.mock('./menuall', () => {
  const React = require('react'), { Typography, ListItemText } = require('@mui/material');
  return { menuitemsall: () => <div><section aria-label="Menu section"><header><Typography>Academic configuration</Typography></header><div><a href="/one" to="/one"><ListItemText primary="One" /></a><a href="/two" to="/two"><ListItemText primary="Two" /></a></div></section><section aria-label="Menu section"><header><Typography>Integrated LMS</Typography></header><div><a href="/lms" to="/lms"><ListItemText primary="LMS page"/></a></div></section></div> };
});
test.each(['Faculty','Accounts','Admin'])('Integrated LMS needs explicit assignment for %s',async role=>{
  global1.role=role;localStorage.clear();
  const otherRules=[{role:role==='All'?'Faculty':'All',path:'/lms',title:'LMS page',menugroup:'Integrated LMS',access:'Allow'}];
  loadEffectiveMenu.mockResolvedValue(otherRules);
  render(<MemoryRouter>{mainListItems({open:true})}</MemoryRouter>);
  await waitFor(()=>expect(screen.queryByRole('status')).toBeNull());
  expect(screen.queryByText('Integrated LMS')).toBeNull();expect(screen.queryByText('LMS page')).toBeNull();
  loadEffectiveMenu.mockResolvedValue([...otherRules,{role,path:'/lms',title:'LMS page',menugroup:'Integrated LMS',access:'Allow'}]);
  await act(async()=>{window.dispatchEvent(new Event('campus-menu-access-updated'));});
  expect(await screen.findByText('Integrated LMS')).toBeTruthy();expect(screen.getByText('LMS page')).toBeTruthy();
});
test('All sees Integrated LMS and its pages without any explicit assignment',async()=>{
 global1.role='All';localStorage.clear();loadEffectiveMenu.mockResolvedValue([]);
 render(<MemoryRouter>{mainListItems({open:true})}</MemoryRouter>);
 expect(await screen.findByText('Integrated LMS')).toBeTruthy();expect(screen.getByRole('link',{name:'LMS page'})).toHaveAttribute('href','/lms');
});
test('Sysadmin shows every menu and does not request or apply access rules',()=>{
 global1.role='Sysadmin';localStorage.setItem('campus_all_role_active_menu_group','Missing group');loadEffectiveMenu.mockClear();loadEffectiveMenu.mockRejectedValue(Error('Rules unavailable'));
 render(<MemoryRouter>{mainListItems({open:true})}</MemoryRouter>);
 expect(screen.getByText('Integrated LMS')).toBeTruthy();expect(screen.getByRole('link',{name:'One'})).toBeTruthy();expect(screen.getByRole('link',{name:'Two'})).toBeTruthy();expect(screen.getByRole('link',{name:'LMS page'})).toBeTruthy();expect(loadEffectiveMenu).not.toHaveBeenCalled();
});
test.each(['Faculty', 'All'])('renders custom role group/page titles and preserves link for %s', async role => {
  global1.role = role; localStorage.clear();
  loadEffectiveMenu.mockResolvedValue([{ role, path: '/one', title: 'One', menugroup: 'Academic configuration', groupname: 'Tools', groupdisplaytitle: 'My tools', displaytitle: 'My page', access: 'Allow' }]);
  render(<MemoryRouter>{mainListItems({ open: true })}</MemoryRouter>);
  expect(await screen.findByText('My tools')).toBeTruthy();
  expect(await screen.findByText('My page')).toBeTruthy();
  expect(screen.getByRole('link', { name: 'My page' })).toHaveAttribute('href', '/one');
  expect(!!screen.queryByText('Two')).toBe(role === 'All');
});
test('pages from the same source group render under separate role headings',async()=>{
  global1.role='Faculty';localStorage.clear();
  loadEffectiveMenu.mockResolvedValue([
    {role:'Faculty',path:'/one',title:'One',menugroup:'Academic configuration',groupname:'Teaching',access:'Allow'},
    {role:'Faculty',path:'/two',title:'Two',menugroup:'Academic configuration',groupname:'Administration',access:'Allow'}
  ]);
  render(<MemoryRouter>{mainListItems({open:true})}</MemoryRouter>);
  const teaching=await screen.findByText('Teaching'),administration=screen.getByText('Administration');
  expect(teaching).toBeTruthy();expect(administration).toBeTruthy();
  expect(screen.getAllByRole('link',{name:'One'})).toHaveLength(1);expect(screen.getAllByRole('link',{name:'Two'})).toHaveLength(1);
  const teachingSection=screen.getAllByRole('region').find(section=>within(section).queryByText('Teaching'));
  expect(within(teachingSection).getByRole('link',{name:'One'})).toBeTruthy();
  expect(within(teachingSection).queryByRole('link',{name:'Two'})).toBeNull();
});
