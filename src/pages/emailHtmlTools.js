// Helpers of the email editor: cleaning pasted HTML, tables, pictures. The server cleans everything again before saving.
const TAGS = 'p div span br b strong i em u s strike sub sup small h1 h2 h3 h4 ul ol li a img table thead tbody tfoot tr td th colgroup col caption blockquote hr font'.split(' ');
const DROP = 'script style head title meta link iframe object embed svg math form input button select textarea noscript template audio video canvas'.split(' ');
const STYLES = /^(color|background-color|background|font-size|font-family|font-weight|font-style|text-decoration|text-decoration-line|text-align|line-height|letter-spacing|vertical-align|width|max-width|height|display|list-style-type|table-layout|border|border-(top|right|bottom|left)|border-(collapse|spacing|radius|color|style|width)|(margin|padding)(-(top|right|bottom|left))?)$/;
const ATTRS = ['href', 'src', 'alt', 'width', 'height', 'align', 'valign', 'bgcolor', 'colspan', 'rowspan', 'border', 'cellpadding', 'cellspacing', 'color', 'face', 'size', 'start', 'type', 'span', 'style'];
export const IMAGE_PATH = '/api/v2/public/application-email/image/';
export const LINK = /^(https?:\/\/[^\s]+|mailto:[^\s]+|tel:[+\d\s()-]+)$/i, OWNLINK = /^\{\{\s*(loginlink|applicationlink)\s*\}\}$/i;
const okStyle = v => String(v || '').replace(/\s*!important/gi, '').split(';').map(x => [x.slice(0, x.indexOf(':')).trim().toLowerCase(), x.slice(x.indexOf(':') + 1).trim()]).filter(([k, x]) => STYLES.test(k) && x && !/^(inherit|initial)$/.test(x) && !/url\s*\(|expression|var\s*\(/i.test(x)).map(([k, x]) => `${k}:${x}`).join(';');
const esc = v => String(v ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const fromText = body => String(body || '').split(/\n{2,}/).map(p => `<p>${esc(p).replace(/\{\{\s*(loginlink|applicationlink)\s*\}\}/gi, '<a href="{{$1}}">{{$1}}</a>').replace(/\n/g, '<br>')}</p>`).join('');
// `base` = address of the server: images are saved as image:<token> and shown from there.
export const toScreen = (html, base) => String(html || '').replace(/src="image:([a-f\d]{32})"/g, (_, t) => `src="${base}${IMAGE_PATH}${t}"`);
export function cleanHtml(html, base = '') {
  const doc = new DOMParser().parseFromString(`<body>${String(html || '')}</body>`, 'text/html'); // an inert document: nothing in it runs or loads
  const walk = node => { for (const n of [...node.childNodes]) {
    if (n.nodeType === 3) continue; const tag = n.nodeType === 1 ? n.tagName.toLowerCase() : ''; if (!tag || DROP.includes(tag)) { n.remove(); continue; }
    walk(n); if (!TAGS.includes(tag)) { n.replaceWith(...n.childNodes); continue; }
    for (const a of [...n.attributes]) if (!ATTRS.includes(a.name)) n.removeAttribute(a.name);
    const style = okStyle(n.getAttribute('style')); if (style) n.setAttribute('style', style); else n.removeAttribute('style');
    if (tag === 'a') { const h = (n.getAttribute('href') || '').trim(); if (!LINK.test(h) && !OWNLINK.test(h)) n.removeAttribute('href'); }
    if (tag === 'img') { const s = n.getAttribute('src') || '', own = s.match(/(?:^image:|\/public\/application-email\/image\/)([a-f\d]{32})$/); if (own && (s.startsWith('image:') || s.startsWith(base + IMAGE_PATH))) n.setAttribute('src', `image:${own[1]}`); else if (!/^https?:\/\//i.test(s)) n.remove(); }
  } };
  walk(doc.body); const out = doc.body.innerHTML; return /<img|<hr/.test(out) || doc.body.textContent.replace(/[\s\u200b]/g, '') ? out : '';
}
export const textOf = html => { const b = new DOMParser().parseFromString(String(html || ''), 'text/html').body; return b.textContent.replace(/[\u00a0\s]+/g, ' ').trim() || (b.querySelector('img') ? '[Image]' : ''); };

// The virtual lab styles colour, centre and enlarge every td of the app with !important. Inside the editor each cell keeps
// its own look, by marking its own values as important. cleanHtml removes the marks and the empty defaults before saving.
export function guardCells(box) {
  box?.querySelectorAll('td').forEach(td => {
    const s = td.style; for (const k of ['color', 'font-weight', 'font-size', 'text-align']) if (s.getPropertyPriority(k) !== 'important') s.setProperty(k, s.getPropertyValue(k) || 'inherit', 'important');
    if (s.border) { if (s.getPropertyPriority('border-top-style') !== 'important') s.setProperty('border', s.border, 'important'); } else if (s.getPropertyPriority('border-top-style') !== 'important') s.setProperty('border-top', s.borderTop || 'initial', 'important');
  });
}

/* ---------- moving pictures ---------- */
const BLOCK = /^(P|DIV|TABLE|UL|OL|H[1-6]|BLOCKQUOTE|HR|CENTER)$/;
// Where a picture dropped at this point goes: between two blocks of the message, or into the table cell under the pointer.
export function dropSpot(box, x, y) {
  const under = document.elementFromPoint?.(x, y), cell = under && box.contains(under) ? under.closest('td,th') : null, host = cell && box.contains(cell) ? cell : box, blocks = [...host.children].filter(c => BLOCK.test(c.nodeName));
  if (!blocks.length) { const r = host.getBoundingClientRect(), before = host.textContent.trim() ? y < r.top + r.height / 2 : true; return { host, ref: before ? host.firstChild : null, line: { left: r.left, width: r.width, y: before ? r.top + 3 : r.bottom - 3 } }; }
  const next = blocks.find(b => { const r = b.getBoundingClientRect(); return y < r.top + r.height / 2; }), near = (next || blocks[blocks.length - 1]).getBoundingClientRect();
  return { host, ref: next || blocks[blocks.length - 1].nextSibling, line: { left: near.left, width: near.width, y: next ? near.top - 4 : near.bottom + 4 } };
}
const onlyPicture = b => b && !b.textContent.trim() && b.querySelectorAll('img').length === 1;
// The part that moves with a picture: its paragraph when it stands alone there, else the picture with its link.
export function pictureBlock(box, img) { const p = img.closest('p,div'), a = img.closest('a'); return p && p !== box && box.contains(p) && onlyPicture(p) ? p : a && box.contains(a) && onlyPicture(a) ? a : img; }
export function movePicture(box, img, { host, ref }) {
  const part = pictureBlock(box, img); if (part === ref || part.contains(host)) return false; if (part === ref?.previousSibling && part.parentNode === host) return false;
  const from = part.parentNode, block = /^(P|DIV)$/.test(part.nodeName) ? part : document.createElement('p'); if (block !== part) block.append(part);
  host.insertBefore(block, ref && ref.parentNode === host ? ref : null); const empty = host !== box && host.querySelector(':scope > br'); if (empty && !host.textContent.trim()) empty.remove();
  if (!from.childNodes.length && from !== box) from.innerHTML = '<br>'; return true;
}
export function stepPicture(box, img, by) { const part = pictureBlock(box, img), other = by < 0 ? part.previousElementSibling : part.nextElementSibling; if (!other) return false; return movePicture(box, img, { host: part.parentNode, ref: by < 0 ? other : other.nextSibling }); }

/* ---------- tables ---------- */
const CELL = 'border:1px solid #cbd5e1;padding:8px 10px;text-align:left;vertical-align:top';
export function tableHtml(rows, cols, { header = true, color = '#4f46e5', cells } = {}) {
  const w = `${Math.floor(100 / cols)}%`, one = (tag, r, c) => `<${tag} style="${CELL};width:${w}${tag === 'th' ? `;background-color:${color};color:#ffffff` : ''}">${cells?.[r]?.[c] || '<br>'}</${tag}>`;
  return `<table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;width:100%;margin:0 0 12px"><tbody>${Array.from({ length: rows }, (_, r) => `<tr>${Array.from({ length: cols }, (_x, c) => one(header && r === 0 ? 'th' : 'td', r, c)).join('')}</tr>`).join('')}</tbody></table><p><br></p>`;
}
const like = cell => { const n = document.createElement('td'); n.setAttribute('style', (cell.getAttribute('style') || CELL).replace(/(^|;)\s*(background-color|color):[^;]*/g, '')); n.innerHTML = '<br>'; return n; };
// Changes the table around `cell`. Returns the cell to put the cursor in, or null when the table is gone.
export function tableOp(cell, op, value) {
  const row = cell.parentElement, table = cell.closest('table'), rows = [...table.rows], at = cell.cellIndex;
  if (op === 'rowAbove' || op === 'rowBelow') { const r = document.createElement('tr'); [...row.cells].forEach(c => r.append(like(c))); row[op === 'rowAbove' ? 'before' : 'after'](r); return r.cells[at]; }
  if (op === 'colLeft' || op === 'colRight') {
    let next = null; rows.forEach(r => { const c = r.cells[Math.min(at, r.cells.length - 1)], n = like(c); if (c.tagName === 'TH') { const h = document.createElement('th'); h.setAttribute('style', c.getAttribute('style') || ''); h.innerHTML = '<br>'; c[op === 'colLeft' ? 'before' : 'after'](h); if (r === row) next = h; } else { c[op === 'colLeft' ? 'before' : 'after'](n); if (r === row) next = n; } });
    const w = `${Math.floor(100 / table.rows[0].cells.length)}%`; [...table.rows].forEach(r => [...r.cells].forEach(c => { c.style.width = w; })); return next;
  }
  if (op === 'delRow') { if (rows.length === 1) { table.remove(); return null; } const i = rows.indexOf(row); row.remove(); return table.rows[Math.min(i, table.rows.length - 1)].cells[at] || null; }
  if (op === 'delCol') { if (row.cells.length === 1) { table.remove(); return null; } rows.forEach(r => r.cells[at]?.remove()); return row.cells[Math.min(at, row.cells.length - 1)]; }
  if (op === 'delTable') { table.remove(); return null; }
  if (op === 'cellColor') cell.style.backgroundColor = value; if (op === 'rowColor') [...row.cells].forEach(c => { c.style.backgroundColor = value; });
  if (op === 'borders') { const on = [...table.querySelectorAll('td,th')].some(c => /solid/.test(c.style.border || c.getAttribute('style') || '')); table.querySelectorAll('td,th').forEach(c => { c.style.border = on ? '0' : '1px solid #cbd5e1'; }); }
  if (op === 'width') { const full = table.style.width === '100%'; table.style.width = full ? 'auto' : '100%'; if (full) table.removeAttribute('width'); else table.setAttribute('width', '100%'); }
  return cell;
}
/* ---------- ready designs ---------- */
const btn = (href, label, color = '#4f46e5') => `<a href="${esc(href)}" style="display:inline-block;padding:12px 24px;background-color:${color};color:#ffffff;text-decoration:none;border-radius:10px;font-weight:bold">${esc(label)}</a>`;
export const buttonHtml = btn;
export function designs(event) {
  if (event.designs) return event.designs;
  const money = 'amount' in event.fields, about = money ? 'We have received your {{x}} of <b>{{amount}}</b>.'.replace('{{x}}', { provisional: 'provisional admission fee', entrance: 'entrance test fee' }[event.id] || 'application fee') : event.id === 'submitted' ? 'We have received your application for {{program}}.' : 'Thank you for registering for {{program}}.';
  const rows = [['Detail', 'Value'], ['Application number', '{{applicationno}}'], ['Program', '{{program}}'], ['Academic year', '{{academicyear}}'], ...(money ? [['Amount paid', '{{amount}}'], ['Payment reference', '{{paymentref}}'], ['Payment date', '{{paymentdate}}']] : [])], end = '<p>Regards,<br>Admissions, {{institution}}</p>';
  return [
    ['Table of details', 'A short message and a table', `<p>Dear {{name}},</p><p>${about}</p>${tableHtml(rows.length, 2, { cells: rows }).replace('<p><br></p>', '')}${end}`],
    ['Banner and button', 'Coloured heading, message and a Log in button', `<h2 style="background-color:#ede9fe;color:#4c1d95;padding:18px 20px;border-radius:12px;text-align:center">${money ? 'Payment received' : event.id === 'submitted' ? 'Application received' : 'Welcome to {{institution}}'}</h2><p>Dear {{name}},</p><p>${about}</p><p>Your application number is <b>{{applicationno}}</b>.</p><p style="text-align:center">${btn('{{loginlink}}', 'Open my application')}</p>${end}`],
    ['Simple letter', 'The standard message', event.starthtml || fromText(event.body)]
  ];
}
// A photo from a phone is far bigger than an email needs: wide pictures are made at most 1200 px wide.
export async function shrink(file) {
  if (!/^image\/(jpeg|png)$/.test(file.type) || typeof createImageBitmap !== 'function') return file;
  try {
    const p = await createImageBitmap(file); if (p.width <= 1200 && file.size <= 400 * 1024) return file; const k = Math.min(1, 1200 / p.width), c = document.createElement('canvas'); c.width = Math.round(p.width * k); c.height = Math.round(p.height * k); c.getContext('2d').drawImage(p, 0, 0, c.width, c.height);
    const b = await new Promise(r => { c.toBlob(r, file.type, 0.85); }); return b && b.size < file.size ? new File([b], file.name, { type: file.type }) : file;
  } catch { return file; }
}
