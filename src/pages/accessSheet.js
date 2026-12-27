// The Excel sheet of role access control: one row for each menu page, one column for each role (or student program), Allow or Deny in the cells.
// The export, the upload template and the upload use the same sheet, so an exported file can be changed and uploaded again.
export const FIXED = ['Menu Group', 'Page', 'Page Address'], MAX_ROWS = 6000, MAX_BYTES = 8 * 1024 * 1024;
const text = v => String(v ?? '').trim(), low = v => text(v).toLowerCase().replace(/\s+/g, ' ');

// targets: [{ label, pages: [{ path, title, menugroup, access }] }]. Every page of any target gets a row.
export function sheetRows(targets) {
  const rows = new Map();
  for (const t of targets) for (const p of t.pages) if (!rows.has(p.path)) rows.set(p.path, { 'Menu Group': p.menugroup, Page: p.title, 'Page Address': p.path });
  const list = [...rows.values()].sort((a, b) => a['Menu Group'].localeCompare(b['Menu Group']) || a.Page.localeCompare(b.Page));
  for (const t of targets) { const access = new Map(t.pages.map(p => [p.path, p.access])); for (const r of list) r[t.label] = access.get(r['Page Address']) === 'Allow' ? 'Allow' : 'Deny'; }
  return list;
}
export async function saveSheet(file, targets, word) {
  const XLSX = await import('xlsx'), book = XLSX.utils.book_new(), rows = sheetRows(targets), head = [...FIXED, ...targets.map(t => t.label)], sheet = XLSX.utils.json_to_sheet(rows, { header: head });
  sheet['!cols'] = [30, 38, 40, ...targets.map(t => Math.max(12, Math.min(28, t.label.length + 3)))].map(wch => ({ wch }));
  if (rows.length) sheet['!autofilter'] = { ref: sheet['!ref'] };
  XLSX.utils.book_append_sheet(book, sheet, 'Access');
  const sum = XLSX.utils.json_to_sheet(targets.map(t => { const on = t.pages.filter(p => p.access === 'Allow'); return { [word]: t.label, 'Pages Allowed': on.length, 'Menu Groups': new Set(on.map(p => p.menugroup)).size }; }));
  sum['!cols'] = [{ wch: 32 }, { wch: 15 }, { wch: 13 }]; XLSX.utils.book_append_sheet(book, sum, 'Summary');
  const help = XLSX.utils.aoa_to_sheet([['How to fill the Access sheet'], [`Each column after Page Address is one ${word.toLowerCase()}. Keep its heading as it is.`], ['Write Allow to give the page, or Deny to take it away. Yes and No also work.'], ['A blank cell changes nothing. Pages that are not in the file also stay as they are.'], ['Page Address finds the page. Do not change it. You can delete rows and columns that you do not need.']]);
  help['!cols'] = [{ wch: 95 }]; XLSX.utils.book_append_sheet(book, help, 'How to fill');
  XLSX.writeFile(book, `${file.replace(/[^\w-]+/g, '_')}.xlsx`);
}
export async function readSheet(file) {
  if (file.size > MAX_BYTES) throw Error('The file is larger than 8 MB');
  const XLSX = await import('xlsx'), book = XLSX.read(await file.arrayBuffer(), { type: 'array' }), sheet = book.Sheets[book.SheetNames.find(n => low(n) === 'access') || book.SheetNames[0]];
  return XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '', raw: false, blankrows: true });
}
// Splits the sheet into the columns to use and its rows.
export function sheetColumns(grid) {
  const head = (grid[0] || []).map(text), at = name => head.findIndex(h => low(h) === low(name)), cols = { group: at(FIXED[0]), page: at(FIXED[1]), path: at(FIXED[2]) };
  if (cols.path < 0 && cols.page < 0) throw Error('The Page Address column is missing. Use the template.');
  const targets = head.map((label, i) => ({ label, i })).filter(c => c.label && !Object.values(cols).includes(c.i));
  if (!targets.length) throw Error('There is no column to upload after Page Address. Use the template.');
  const seen = new Set(); for (const t of targets) { if (seen.has(low(t.label))) throw Error(`The column ${t.label} is in the file twice`); seen.add(low(t.label)); }
  const rows = grid.slice(1).map((cells, i) => ({ rowNumber: i + 2, cells: cells.map(text) })).filter(r => r.cells.some(Boolean));
  if (!rows.length) throw Error('The file has no rows'); if (rows.length > MAX_ROWS) throw Error(`Upload at most ${MAX_ROWS} rows`);
  return { cols, targets, rows };
}
const WORDS = { allow: 'Allow', yes: 'Allow', deny: 'Deny', no: 'Deny' };
// targets: the file columns joined with { pages }. guard(target, page, next) returns a reason when a change is not allowed.
export function sheetChanges({ cols, rows }, targets, guard = () => '') {
  const out = [], seen = new Set(), info = targets.map(t => { const byPath = new Map(t.pages.map(p => [low(p.path), p])), byName = new Map(); for (const p of t.pages) { const k = `${low(p.menugroup)}|${low(p.title)}`; byName.set(k, byName.has(k) ? null : p); } return { ...t, byPath, byName }; });
  let same = 0;
  for (const r of rows) {
    const path = cols.path < 0 ? '' : r.cells[cols.path] || '', title = cols.page < 0 ? '' : r.cells[cols.page] || '', group = cols.group < 0 ? '' : r.cells[cols.group] || '', base = { rowNumber: r.rowNumber, group, title, path };
    const find = t => (path ? t.byPath.get(low(path)) : t.byName.get(`${low(group)}|${low(title)}`));
    if (!info.some(find)) { if (info.some(t => r.cells[t.i])) out.push({ ...base, target: '', error: path ? 'This page address is not in the menu' : 'Page not found. Enter the page address' }); continue; }
    const key = info.map(find).find(Boolean).path; if (seen.has(key)) { out.push({ ...base, target: '', error: 'This page is in the file twice' }); continue; } seen.add(key);
    for (const t of info) {
      const value = r.cells[t.i] || ''; if (!value) continue;
      const page = find(t), next = WORDS[low(value)], row = { ...base, target: t.label, title: page?.title || title, group: page?.menugroup || group, path: page?.path || path, now: page?.access === 'Allow' ? 'Allow' : 'Deny', next: next || value };
      if (!next) out.push({ ...row, error: `${value} is not valid. Write Allow or Deny` });
      else if (!page) { if (next === 'Allow') out.push({ ...row, error: `This page is not in the menu of ${t.label}` }); else same++; }
      else if (row.now === next) same++;
      else { const error = guard(t, page, next); out.push(error ? { ...row, error } : { ...row, page }); }
    }
  }
  return { rows: out, same };
}
