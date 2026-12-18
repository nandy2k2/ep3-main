import React from 'react';
const norm = value => String(value || '').trim().toLowerCase();
export function roleMenuRules(rules, role) {
  return rules.filter(row => norm(row.role) === norm(role));
}
export function explicitRolePaths(rules,role) {
  const own=roleMenuRules(rules,role),denied=new Set(own.filter(row=>norm(row.access)==='deny'||row.userDenied).map(row=>norm(row.path)));
  return new Set(own.filter(row=>norm(row.access)==='allow'&&!denied.has(norm(row.path))).map(row=>norm(row.path)));
}
export function applyPageDisplayTitles(tree, rules, role) {
  const titles = new Map();
  for (const rule of roleMenuRules(rules, role)) titles.set(norm(rule.path), rule.access === 'Allow' ? rule.displaytitle || '' : '');
  if (![...titles.values()].some(Boolean)) return tree;
  const replace = (node, title) => {
    if (!React.isValidElement(node)) return node;
    if (typeof node.props.primary === 'string') return React.cloneElement(node, { primary: title });
    return React.cloneElement(node, node.props, React.Children.toArray(node.props.children).map(child => replace(child, title)));
  };
  const walk = node => {
    if (!React.isValidElement(node)) return node;
    const path = typeof node.props.to === 'string' ? node.props.to : node.props.to?.pathname;
    if (path && titles.get(norm(path))) return replace(node, titles.get(norm(path)));
    return React.cloneElement(node, node.props, React.Children.toArray(node.props.children).map(walk));
  };
  return walk(tree);
}
