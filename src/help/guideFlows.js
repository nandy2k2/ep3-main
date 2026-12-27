// Flowcharts and sample data of every help guide. HelpGuide.jsx draws them beside the steps of the same topic.
// @@ guide key
// >  a flowchart. Before the first ## it is the flowchart of the whole guide.
//    Steps are split by " > ". The first is the start and the last is the end.
//    "[Role] text" shows who does the step. "?Question | No: what happens" is a decision; Yes goes down.
// ## start of a topic title. A guide test checks that it matches exactly one topic.
// %% part title :: 1-11, 14   splits a long topic into parts by step number
// +  title of the sample data; the next lines are rows, cells split by " | "; the first row has the headings
// !  what the reader should see after using the sample
import finance from './flows/finance';
import exams from './flows/exams';
import people from './flows/people';
import campus from './flows/campus';

export const parseFlow = line => line.split(' > ').map(s => s.trim()).filter(Boolean).map((raw, i, all) => {
  if (raw.startsWith('?')) { const [text, other = ''] = raw.slice(1).split(' | '), at = other.indexOf(':'); return { type: 'decision', text: text.trim(), other: at < 0 ? 'No' : other.slice(0, at).trim(), then: (at < 0 ? other : other.slice(at + 1)).trim() }; }
  const m = raw.match(/^\[([^\]]+)\]\s*(.+)$/);
  return { type: i === 0 ? 'start' : i === all.length - 1 ? 'end' : 'step', role: m ? m[1] : '', text: m ? m[2] : raw };
});
const range = text => text.split(',').flatMap(p => { const [a, b = a] = p.trim().split('-').map(Number); return Array.from({ length: b - a + 1 }, (_, i) => a + i); });
export function parseGuides(source) {
  const guides = {}; let guide, topic, target;
  for (const raw of source.split('\n')) {
    const line = raw.trim(); if (!line) continue;
    const mark = line.slice(0, 2), rest = line.slice(2).trim();
    if (mark === '@@') { guide = guides[rest] = { flow: null, topics: [] }; topic = null; target = guide; }
    else if (mark === '##') { topic = { match: rest, parts: [] }; guide.topics.push(topic); target = topic; }
    else if (mark === '%%') { const [title, steps] = rest.split('::'); target = { title: title.trim(), steps: range(steps) }; topic.parts.push(target); }
    else if (line[0] === '>') target.flow = parseFlow(line.slice(1));
    else if (line[0] === '+') (target.samples = target.samples || []).push({ title: line.slice(1).trim(), rows: [] });
    else if (line[0] === '!') target.samples[target.samples.length - 1].result = line.slice(1).trim();
    else target.samples[target.samples.length - 1].rows.push(line.split('|').map(c => c.trim()));
  }
  return guides;
}
const guides = parseGuides([finance, exams, people, campus].join('\n'));
export default guides;
