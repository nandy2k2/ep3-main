export const total = rows => rows.reduce((sum, row) => ({ approved: sum.approved + (row.status === 'Approved' ? Number(row.amount || 0) : 0), utilized: sum.utilized + Number(row.utilized || 0), count: sum.count + 1 }), { approved: 0, utilized: 0, count: 0 });
export function groups(rows, field) {
  const map = new Map();
  rows.forEach(row => { const name = String(row[field] || 'Not specified'); if (!map.has(name)) map.set(name, []); map.get(name).push(row); });
  return [...map].map(([name, items]) => { const value = total(items); return { name, ...value, remaining: value.approved - value.utilized }; }).sort((a, b) => a.name.localeCompare(b.name));
}
