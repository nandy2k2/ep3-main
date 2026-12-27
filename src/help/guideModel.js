import guides from './guideFlows';

// Turns the two older guide formats (sections with a workflow, and JSON sections with blocks) into topics for HelpGuide.
const PROBLEMS = /trouble|not shown|problem|common issue|resolve/i;
const slug = text => String(text).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
const cap = text => text.charAt(0).toUpperCase() + text.slice(1);

// "Label: what to do. More." becomes a short heading with points under it; page addresses become links.
export function splitStep(source, base = '') {
  const links = [];
  const text = String(source).replace(/,?\s*\(?(?:route )?(\/[a-z][\w/-]*)\)/gi, (all, to) => { if (!all.includes('(') && !all.includes('route')) return all; links.push(to); return ''; })
    .replace(/\s*\(\?view=([\w-]+)\)|,\s*\?view=([\w-]+)/g, (all, a, b) => { if (base) links.push(`${base}?view=${a || b}`); return ''; }).replace(/\s+([,.:;])/g, '$1').trim();
  const parts = text.split(/(?<=[a-z0-9)'"”%][.?!])\s+(?=[A-Z0-9])/).filter(Boolean);
  let title = parts.shift() || ''; const label = title.match(/^([^:]{3,70}):\s+(.+)$/);
  if (label) { title = label[1]; parts.unshift(cap(label[2])); }
  return { title: title.replace(/\.$/, ''), points: parts, links: [...new Set(links)] };
}
export function splitProblem(source) {
  const text = String(source).replace(/^(Problem:|Troubleshooting\s*[-:])\s*/i, ''), cond = text.match(/^If (.+?), (.+)$/);
  if (cond) return [cap(cond[1]), cap(cond[2])];
  const m = text.match(/^(.+?)(?::\s+| - )(.+)$/s);
  return m ? [cap(m[1]), cap(m[2])] : [text, ''];
}
const numbered = /^\d+\.\s+/;
function readBlocks(blocks, isProblem) {
  const out = [], links = [], problems = [];
  for (const b of blocks) {
    if (b.type === 'link') links.push([b.path, b.text.replace(/^Open\s+/i, '').replace(/\s+[-–]\s+\/\S+$/, '')]);
    else if (isProblem && b.type === 'table') b.rows.slice(1).forEach(r => problems.push([r[0], r.slice(1).join('. ')]));
    else if (isProblem && b.type === 'steps') b.items.forEach(t => problems.push(splitProblem(t)));
    else if (b.type === 'steps') out.push({ type: 'steps', items: b.items });
    else if (['table', 'image', 'heading', 'code'].includes(b.type)) out.push(b);
    else if (numbered.test(b.text)) { const last = out[out.length - 1], t = b.text.replace(numbered, ''); if (last?.joined) last.items.push(t); else out.push({ type: 'steps', joined: true, items: [t] }); }
    else out.push({ type: 'text', text: b.text });
  }
  return { blocks: out, links, problems };
}
export function buildGuide(key, sections) {
  const extra = guides[key] || { topics: [] }, topics = [], used = new Set();
  const add = t => { let id = t.id || slug(t.title), n = 2; while (used.has(id)) id = `${t.id || slug(t.title)}-${n++}`; used.add(id); topics.push({ links: [], blocks: [], problems: [], when: [], checks: [], screens: [], samples: [], summary: '', group: '', ...t, id }); };
  for (const s of sections) {
    const more = extra.topics.find(t => s.title.startsWith(t.match)) || { parts: [] }, isProblem = PROBLEMS.test(s.title);
    if (s.blocks) { add({ id: s.id, title: s.title, summary: s.summary, ...readBlocks(s.blocks, isProblem), flow: more.flow, samples: more.samples }); continue; }
    const steps = s.workflow || [], base = more.parts.length ? (s.links || [])[0]?.[0] : '', links = s.links || [];
    const bad = t => isProblem || /^(Problem:|Troubleshooting\s*-)/i.test(t);
    const rest = { when: s.useCases || s.businessCases, checks: s.controls, screens: s.screens, problems: (s.troubleshooting || []).map(splitProblem) };
    if (!more.parts.length) { add({ title: s.title, summary: s.summary, links, blocks: steps.some(t => !bad(t)) ? [{ type: 'steps', items: steps.filter(t => !bad(t)) }] : [], ...rest, problems: [...steps.filter(bad).map(splitProblem), ...rest.problems], flow: more.flow, samples: more.samples }); continue; }
    const last = more.parts.find(p => PROBLEMS.test(p.title));
    for (const p of more.parts) {
      const mine = p.steps.map(n => steps[n - 1]).filter(Boolean), good = mine.filter(t => !bad(t)), end = p === last;
      add({ title: p.title, group: s.title, summary: p === more.parts[0] ? s.summary : '', links: end || p === more.parts[0] ? links : [], blocks: good.length ? [{ type: 'steps', items: good, base }] : [], ...(end ? rest : {}), problems: [...mine.filter(bad).map(splitProblem), ...(end ? rest.problems : [])], flow: p.flow, samples: p.samples });
    }
    if (!last && Object.values(rest).some(x => x?.length)) add({ title: 'Problems, screen details and checks', group: s.title, ...rest });
  }
  for (const t of topics) for (const k of ['links', 'samples', 'when', 'checks', 'screens', 'summary']) if (t[k] == null) t[k] = k === 'summary' ? '' : [];
  return { flow: extra.flow, topics };
}
export const stepCount = topic => topic.blocks.reduce((n, b) => n + (b.type === 'steps' ? b.items.length : 0), 0);
