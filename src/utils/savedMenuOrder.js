// The order arranged in User management dashboard > a role > Menu order: [{ name, pages: [path] }]. It only sorts.
// Anything that was added to the menu afterwards stays visible, at the end of the menu or of its group.
import React from 'react';
const norm = v => String(v || '').trim().toLowerCase();
const kids = c => React.Children.toArray(c).filter(Boolean);
export const nodePath = n => (React.isValidElement(n) ? (typeof n.props.to === 'string' ? n.props.to : n.props.to?.pathname) || '' : '');
export const nodeText = n => (typeof n === 'string' || typeof n === 'number' ? String(n) : !React.isValidElement(n) ? '' : typeof n.props.primary === 'string' ? n.props.primary : kids(n.props.children).map(nodeText).filter(Boolean).join(' '));
export const nodeLinks = (n, out = []) => { if (React.isValidElement(n)) { if (nodePath(n)) out.push({ path: nodePath(n), title: nodeText(n) }); else kids(n.props.children).forEach(c => nodeLinks(c, out)); } return out; };

function ranks(saved) {
  const groupAt = new Map(), inGroup = new Map(), home = new Map();
  saved.forEach((g, i) => { const own = new Map(); g.pages.forEach((p, j) => { own.set(norm(p), j); if (!home.has(norm(p))) home.set(norm(p), [i, j]); }); groupAt.set(norm(g.name), i); inGroup.set(norm(g.name), own); });
  return {
    // A heading that was renamed later is found again through its pages.
    group: (name, paths) => groupAt.get(norm(name)) ?? Math.min(Infinity, ...paths.map(p => home.get(norm(p))?.[0] ?? Infinity)),
    page: (name, path) => inGroup.get(norm(name))?.get(norm(path)) ?? (inGroup.has(norm(name)) ? Infinity : home.get(norm(path))?.[1] ?? Infinity)
  };
}
const sorted = (list, rank) => list.map((x, i) => [x, rank(x), i]).sort((a, b) => (a[1] === b[1] ? a[2] - b[2] : a[1] - b[1])).map(x => x[0]);
export function sortMenuGroups(groups, saved) {
  if (!saved?.length) return groups;
  const r = ranks(saved);
  return sorted(groups, g => r.group(g.name, g.pages.map(p => p.path))).map(g => ({ ...g, pages: sorted(g.pages, p => r.page(g.name, p.path)) }));
}
// The same for the drawn menu. Icons, summaries and styles keep their places.
export function applyMenuOrder(tree, saved) {
  if (!saved?.length || !React.isValidElement(tree)) return tree;
  const r = ranks(saved), place = (all, picked, rank) => { const next = sorted(picked, rank), slots = new Set(picked); let i = 0; return all.map(c => (slots.has(c) ? next[i++] : c)); };
  const pages = (node, name) => {
    if (!React.isValidElement(node) || nodePath(node) || !nodeLinks(node).length) return node;
    const all = kids(node.props.children).map(c => pages(c, name));
    return React.cloneElement(node, node.props, place(all, all.filter(nodePath), c => r.page(name, nodePath(c))));
  };
  const title = group => group.props.group || nodeText(kids(group.props.children)[0]);
  const all = kids(tree.props.children).map(g => (nodeLinks(g).length ? pages(g, title(g)) : g));
  return React.cloneElement(tree, tree.props, place(all, all.filter(g => nodeLinks(g).length), g => r.group(title(g), nodeLinks(g).map(p => p.path))));
}
