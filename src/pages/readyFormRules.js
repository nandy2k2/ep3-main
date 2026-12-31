// Rules of predesigned lead forms, the same as on the server (services/crm2ReadyForms.js).
export const text = v => String(v ?? '').trim(), low = v => text(v).toLowerCase();
export const isOther = v => /^others?$/i.test(text(v));
export const uniq = a => [...new Set(a.filter(Boolean))];
export const blankPerson = { name: '', email: '', phone: '', level: '', type: '', programcode: '', country: '', state: '', district: '', city: '' };
// Sections of the form in the usual order. A form keeps its own order; a missing section goes to the end.
export const SECTIONS = [['details', 'Your details', 'Name, email and mobile number'], ['program', 'Program', 'Level, type, program and code'], ['place', 'Where you live', 'Country, state, district and city']];
export const sectionsOf = v => { const all = SECTIONS.map(s => s[0]), own = uniq(Array.isArray(v) ? v : []).filter(k => all.includes(k)); return [...own, ...all.filter(k => !own.includes(k))]; };
// Level, then the types of that level, then the programs of both.
export const levelsOf = programs => uniq(programs.map(p => p.level));
export const typesOf = (programs, level) => uniq(programs.filter(p => p.level === level).map(p => p.type));
export const programsFor = (programs, level, type) => programs.filter(p => p.level === level && p.type === type);
// When only one choice is left, it is chosen for the person.
export function settle(v, programs) {
  const levels = levelsOf(programs), level = levels.includes(v.level) ? v.level : levels.length === 1 ? levels[0] : '', types = level ? typesOf(programs, level) : [], type = types.includes(v.type) ? v.type : types.length === 1 ? types[0] : '';
  const list = level && type ? programsFor(programs, level, type) : [], programcode = list.some(p => p.programcode === v.programcode) ? v.programcode : list.length === 1 ? list[0].programcode : '';
  return { ...v, level, type, programcode };
}
export function personErrors(v) {
  const e = {}, digits = text(v.phone).replace(/\D/g, ''), letters = /\p{L}/u;
  if (!text(v.name)) e.name = 'Enter your name'; else if (!letters.test(v.name) || text(v.name).length > 100) e.name = 'Enter a valid name';
  if (!text(v.email)) e.email = 'Enter your email'; else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text(v.email)) || text(v.email).length > 150) e.email = 'Enter a valid email';
  if (!text(v.phone)) e.phone = 'Enter your mobile number'; else if (!/^[+\d\s().-]+$/.test(text(v.phone)) || digits.length < 7 || digits.length > 15) e.phone = 'Enter a valid mobile number';
  if (!v.level) e.level = 'Choose the level'; else if (!v.type) e.type = 'Choose the type'; else if (!v.programcode) e.program = 'Choose the program';
  for (const k of ['country', 'state', 'district']) if (!text(v[k])) e[k] = `Choose or type the ${k}`; else if (isOther(v[k]) || !letters.test(v[k])) e[k] = `Type the ${k} name`;
  if (!text(v.city)) e.city = 'Enter the city'; else if (!letters.test(v.city)) e.city = 'Type the city name';
  return e;
}
export function formErrors(f, others, years) {
  const e = {}, title = text(f.title).replace(/\s+/g, ' ');
  if (!title) e.title = 'Enter the form title'; else if (title.length > 100) e.title = 'Use at most 100 letters'; else if (others.some(o => o._id !== f._id && low(o.title).replace(/\s+/g, ' ') === low(title))) e.title = 'Another predesigned form has this title';
  if (text(f.heading).length > 300) e.heading = 'Use at most 300 letters'; if (text(f.thanks).length > 300) e.thanks = 'Use at most 300 letters';
  if (!f.source) e.source = 'Choose the source'; if (!f.utmsource) e.utmsource = 'Choose the UTM source';
  if (!f.academicyear) e.academicyear = 'Choose the academic year'; else if (!years.some(y => y.year === f.academicyear)) e.academicyear = `Program master has no programs for ${f.academicyear}`;
  return e;
}
export const readyLink = f => new URL(`/crm2-enquiry/${f.key}`, window.location.origin).href;
// Excel template. The sample rows use the institution's own masters, so they can be uploaded after changing the titles.
export const SHEET = [['title', 'Form title'], ['academicyear', 'Academic year'], ['source', 'Source'], ['utmsource', 'UTM source'], ['heading', 'Text under the title'], ['thanks', 'Thank you message'], ['active', 'Active']];
export function sampleRows(options) {
  const year = options.years[0]?.year || '2027-28', source = options.sources[0] || 'Website', utm = options.utmsources[0] || 'Google';
  return [['Admission enquiry (sample)', 'Yes'], ['Education fair enquiry (sample)', 'No']].map(([title, active]) => ({ 'Form title': title, 'Academic year': year, Source: source, 'UTM source': utm, 'Text under the title': 'Tell us what you want to study. We will call you.', 'Thank you message': 'Thank you. Our counselor will contact you soon.', Active: active }));
}
export const readRows = rows => rows.map(r => { const by = Object.fromEntries(Object.entries(r).map(([k, v]) => [low(k), text(v)])); return Object.fromEntries(SHEET.map(([k, label]) => [k, by[low(label)] ?? by[k] ?? ''])); }).filter(r => Object.values(r).some(Boolean));
const btn = '<p style="text-align:center"><a href="{{loginlink}}" style="display:inline-block;padding:12px 24px;background-color:#4f46e5;color:#ffffff;text-decoration:none;border-radius:10px;font-weight:bold">Log in and apply</a></p>', end = '<p>Regards,<br>Admissions, {{institution}}</p>', cell = (t, v) => `<${t} style="border:1px solid #cbd5e1;padding:8px;text-align:left">${v}</${t}>`;
export const DESIGNS = start => [
  ['Standard message', 'A short letter with the program', start],
  ['Table of details', 'The program and place in a table', `<p>Dear {{name}},</p><p>Thank you for your interest. This is what you told us:</p><table style="width:100%;border-collapse:collapse" width="100%"><tbody>${[['Program', '{{program}}'], ['Academic year', '{{academicyear}}'], ['Mobile', '{{phone}}'], ['City', '{{city}}, {{state}}']].map(([a, b]) => `<tr>${cell('th', a)}${cell('td', b)}</tr>`).join('')}</tbody></table><p></p>${end}`],
  ['Banner and button', 'Coloured heading and a Log in button', `<h2 style="background-color:#ede9fe;color:#4c1d95;padding:18px 20px;border-radius:12px;text-align:center">Welcome to {{institution}}</h2><p>Dear {{name}},</p><p>Thank you for your interest in <b>{{program}}</b> ({{academicyear}}).</p>${btn}${end}`]
];
