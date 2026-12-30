import React from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import Page, { moveItem, studentMenuGroups } from './RoleMenuOrderPage';
import { mainListItems, roleMenuGroups } from './menucas1';
import { mainListItems as studentItems } from './menustud1';
import { menuitemsall } from './menuall';
import { applyMenuOrder, nodeLinks, nodeText, sortMenuGroups } from '../utils/savedMenuOrder';
import { managementRequest } from './ManageAllUsersPages';
import { loadEffectiveMenu } from '../utils/effectiveMenuAccess';
import ep1 from '../api/ep1';
import global1 from './global1';
jest.mock('./ManageAllUsersPages', () => ({ managementRequest: jest.fn() }));
jest.mock('./MenuPageShell', () => ({ children }) => <main>{children}</main>);
jest.mock('./global1', () => ({ colid: 7, role: 'Faculty', token: 't' }));
jest.mock('../utils/effectiveMenuAccess', () => ({ loadEffectiveMenu: jest.fn(), invalidateEffectiveMenu: jest.fn() }));
jest.mock('../api/ep1', () => ({ get: jest.fn() }));
const asSaved = g => g.map(x => ({ name: x.name, pages: x.pages.map(p => p.path) })), names = l => l.map(g => g.name);
const plain = tree => React.Children.toArray(tree.props.children).map(n => ({ name: nodeText(React.Children.toArray(n.props.children)[0]).trim(), pages: nodeLinks(n) })).filter(g => g.pages.length);
const rule = (path, title, menugroup, more) => ({ role: 'Faculty', path, title, menugroup, access: 'Allow', ...more });
const rules = [rule('/student-daily-1', 'x', 'Nowhere'), ...plain(menuitemsall()).filter(g => ['Settings', 'Menu Master', 'Menu Teacher'].includes(g.name)).flatMap(g => g.pages.slice(0, 4).map(p => rule(p.path, p.title, g.name)))];
beforeEach(() => { jest.clearAllMocks(); localStorage.clear(); global1.role = 'Faculty'; ep1.get.mockResolvedValue({ data: {} }); });

test('any order of the whole real menu is drawn exactly as it was saved', () => {
  const mixed = plain(menuitemsall()).reverse().map((g, i) => ({ ...g, pages: i % 2 ? [...g.pages].reverse() : [...g.pages.slice(1), g.pages[0]] })), saved = asSaved(mixed), drawn = plain(applyMenuOrder(menuitemsall(), saved));
  expect(saved.length).toBeGreaterThan(150); expect(asSaved(drawn)).toEqual(saved); expect(asSaved(sortMenuGroups(plain(menuitemsall()), saved))).toEqual(saved);
  for (const role of ['All', 'Admin', 'Faculty']) { const own = asSaved(roleMenuGroups(role, rules)).reverse(), list = Object.assign([...rules], { menuOrder: own }); expect(asSaved(roleMenuGroups(role, list))).toEqual(own); }
});
test('new pages and groups stay visible at the end, a renamed heading keeps its place, and no order changes nothing', () => {
  const g = (name, ...p) => ({ name, pages: p.map(path => ({ path })) }), saved = [{ name: 'B', pages: ['/b2', '/gone', '/b1'] }, { name: 'A', pages: ['/a1'] }], groups = [g('New', '/n'), g('A', '/a0', '/a1'), g('Bee', '/b1', '/b2')];
  expect(asSaved(sortMenuGroups(groups, saved))).toEqual([{ name: 'Bee', pages: ['/b2', '/b1'] }, { name: 'A', pages: ['/a1', '/a0'] }, { name: 'New', pages: ['/n'] }]); expect(sortMenuGroups(groups, undefined)).toBe(groups); const tree = menuitemsall(); expect(applyMenuOrder(tree, [])).toBe(tree);
  expect(moveItem([1, 2, 3], 0, 9)).toEqual([2, 3, 1]); expect(moveItem([1, 2, 3], 2, -4)).toEqual([3, 1, 2]);
});
const headings = () => [...document.querySelectorAll('.MuiAccordionSummary-content')].map(x => x.textContent.trim());
test('the side menus of staff and students follow the saved order', async () => {
  const own = asSaved(roleMenuGroups('Faculty', rules)).reverse(); own[0].pages.reverse(); loadEffectiveMenu.mockResolvedValue(Object.assign([...rules], { menuOrder: own }));
  const { container, unmount } = render(<MemoryRouter>{mainListItems({ open: true })}</MemoryRouter>); await waitFor(() => expect(headings()).toEqual(names(own))); expect([...container.querySelectorAll('a')].slice(0, own[0].pages.length).map(a => a.getAttribute('href'))).toEqual(own[0].pages); unmount();
  global1.role = 'Student'; const all = asSaved(studentMenuGroups()), put = ['Examination', 'Anti Ragging'], order = [...all.filter(g => put.includes(g.name)), ...all.filter(g => !put.includes(g.name))]; loadEffectiveMenu.mockResolvedValue(Object.assign([], { menuOrder: order }));
  const first = render(<MemoryRouter>{studentItems({ open: true })}</MemoryRouter>); await waitFor(() => expect(headings().slice(0, 2)).toEqual(names(order).slice(0, 2))); first.unmount();
  ep1.get.mockResolvedValue({ data: { custom: true, data: [{ group: 'One', items: [{ path: '/1', title: 'P1' }, { path: '/2', title: 'P2' }] }, { group: 'Two', items: [{ path: '/3', title: 'P3' }] }] } }); loadEffectiveMenu.mockResolvedValue(Object.assign([], { menuOrder: [{ name: 'Two', pages: ['/3'] }, { name: 'One', pages: ['/2', '/1'] }] }));
  render(<MemoryRouter>{studentItems({ open: true })}</MemoryRouter>); await waitFor(() => expect(headings()).toEqual(['Two', 'One'])); expect(screen.getAllByRole('link', { hidden: true }).map(a => a.getAttribute('href'))).toEqual(['/3', '/2', '/1']);
});
function Where() { return <output data-testid="at">{useLocation().pathname}</output>; }
const mount = async (role = 'Faculty', saved = { groups: [], revision: 0 }) => {
  managementRequest.mockImplementation(async (path, body) => (path.startsWith('/menu2') ? rules : path.startsWith('/umd/menu-order?') ? saved : path === '/umd/menu-order/reset' ? { message: 'Standard again', groups: [], revision: 0 } : { message: 'Order saved', groups: body.groups, revision: 1, savedby: 'me@x.in', savedat: '2026-12-29T10:00:00Z' }));
  render(<MemoryRouter initialEntries={[`/user-management-dashboard/${role}/menu-order`]}><Where /><Routes><Route path="/user-management-dashboard/:role/menu-order" element={<Page />} /><Route path="*" element={null} /></Routes></MemoryRouter>); await screen.findByRole('list', { name: 'Menu groups' });
};
const order = name => within(screen.getByRole('list', { name })).getAllByRole('button', { name: /^Position / }).map(b => b.getAttribute('aria-label').replace(/^Position \d+ of /, ''));
test('groups and pages are moved, undone and saved with the page addresses', async () => {
  await mount(); const before = order('Menu groups'), last = before[before.length - 1]; expect(before.length).toBeGreaterThan(2); expect(screen.getByRole('button', { name: 'Save order' })).toBeDisabled(); expect(screen.getByRole('button', { name: 'Use standard order' })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: `Move ${before[0]} down` })); expect(order('Menu groups').slice(0, 2)).toEqual([before[1], before[0]]); fireEvent.click(screen.getByRole('button', { name: 'Undo changes' })); expect(order('Menu groups')).toEqual(before);
  fireEvent.click(screen.getByRole('button', { name: `Position ${before.length} of ${last}` })); fireEvent.change(screen.getByLabelText('Position'), { target: { value: '99' } }); expect(screen.getByRole('button', { name: 'Move' })).toBeDisabled(); fireEvent.change(screen.getByLabelText('Position'), { target: { value: '1' } }); fireEvent.click(screen.getByRole('button', { name: 'Move' })); expect(order('Menu groups')[0]).toBe(last);
  fireEvent.click(screen.getByRole('button', { name: 'Open Menu Master' })); const pages = order('Pages in Menu Master'); fireEvent.click(screen.getByRole('button', { name: `Move ${pages[1]} up` })); expect(order('Pages in Menu Master').slice(0, 2)).toEqual([pages[1], pages[0]]);
  fireEvent.click(screen.getByRole('button', { name: 'Save order' })); await screen.findByText('Order saved'); const [, body] = managementRequest.mock.calls.find(c => c[0] === '/umd/menu-order'); expect(body.role).toBe('Faculty'); expect(body.revision).toBe(0); expect(body.groups[0].name).toBe(last); const master = roleMenuGroups('Faculty', rules).find(g => g.name === 'Menu Master').pages.map(p => p.path); expect(body.groups.find(g => g.name === 'Menu Master').pages.slice(0, 2)).toEqual([master[1], master[0]]);
  expect(await screen.findByText(/Saved by me@x.in/)).toBeInTheDocument(); expect(screen.getByRole('button', { name: 'Save order' })).toBeDisabled(); fireEvent.click(screen.getByRole('button', { name: 'Use standard order' })); fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Use standard order' })); await waitFor(() => expect(order('Menu groups')).toEqual(before));
});
test('searching finds a group by its page, locks dragging, and leaving asks first', async () => {
  await mount(); const title = roleMenuGroups('Faculty', rules).find(g => g.name === 'Menu Master').pages[0].title;
  fireEvent.change(screen.getByLabelText('Search groups or pages'), { target: { value: title } }); await waitFor(() => expect(order('Menu groups')).toContain('Menu Master')); await waitFor(() => expect(screen.getByRole('button', { name: 'Drag Menu Master' })).toBeDisabled()); fireEvent.click(screen.getByRole('button', { name: 'Clear Search groups or pages' })); await waitFor(() => expect(screen.getByRole('button', { name: 'Drag Menu Master' })).toBeEnabled());
  fireEvent.click(screen.getByRole('button', { name: `Move ${order('Menu groups')[0]} down` })); fireEvent.click(screen.getByRole('button', { name: 'Back to Faculty' })); const ask = await screen.findByRole('dialog'); expect(ask).toHaveTextContent('will be lost'); fireEvent.click(within(ask).getByRole('button', { name: 'Leave' })); await waitFor(() => expect(screen.getByTestId('at')).toHaveTextContent(/^\/user-management-dashboard\/Faculty$/));
});
test('a conflict is shown and the arranged order is kept on screen', async () => {
  await mount(); const first = order('Menu groups')[0]; fireEvent.click(screen.getByRole('button', { name: `Move ${first} down` })); managementRequest.mockRejectedValueOnce({ response: { data: { message: 'Somebody else changed this menu order meanwhile.' } } }); await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Save order' })); }); expect(screen.getByText(/Somebody else changed/)).toBeInTheDocument(); expect(order('Menu groups')[1]).toBe(first);
});
test('students are arranged once for all programs, with the headings their programs use', async () => {
  await mount('Student', { groups: [{ name: 'My desk', pages: ['/h'] }], revision: 3, extra: [{ group: 'My desk', path: '/h', title: 'Home' }] }); expect(order('Menu groups')[0]).toBe('My desk'); expect(managementRequest.mock.calls.some(c => c[0].startsWith('/menu2'))).toBe(false); expect(screen.getByText(/used for all of them/)).toBeInTheDocument();
});
