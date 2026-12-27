import guides from './guideFlows';
import { buildGuide, splitProblem, splitStep, stepCount } from './guideModel';

const json = Object.fromEntries(['academicCoordinator', 'booking', 'crm2', 'electives', 'facultyDashboard', 'feeAccounting', 'onboarding', 'pharmacyMarks', 'purchaseNew', 'transport'].map(k => [k, require(`./${k}.json`).sections]));
const mockSeen = {};
jest.mock('../pages/HelpGuide', () => props => { mockSeen[props.guide] = props.sections; return null; });
const { render } = require('@testing-library/react'), React = require('react');
const pages = require('../pages/HelpDocumentationPages'), hr = require('../pages/HrHelpPage').default;
Object.entries(pages).filter(([k]) => /HelpPage$/.test(k)).forEach(([, Page]) => render(React.createElement(Page)));
render(React.createElement(hr));
const all = { ...json, ...mockSeen };

test('every guide has a main flowchart and every topic with steps has its own', () => {
  expect(Object.keys(all)).toHaveLength(28); expect(Object.keys(guides).sort()).toEqual(Object.keys(all).sort());
  const missing = [];
  for (const [key, sections] of Object.entries(all)) { const g = buildGuide(key, sections); if (!g.flow) missing.push(key); g.topics.forEach(t => { if (stepCount(t) && !t.flow) missing.push(`${key}: ${t.title}`); if (!t.blocks.length && !t.problems.length && !t.checks.length) missing.push(`${key}: ${t.title} is empty`); }); }
  expect(missing).toEqual([]);
});
test('every flowchart entry belongs to one topic, and no step is lost when a topic is split', () => {
  const wrong = [];
  for (const [key, g] of Object.entries(guides)) for (const t of g.topics) {
    const hits = all[key].filter(s => s.title.startsWith(t.match)); if (hits.length !== 1) wrong.push(`${key}: ${t.match} (${hits.length})`);
    if (t.parts.length && hits[0]) { const steps = t.parts.flatMap(p => p.steps).sort((a, b) => a - b); if (steps.join() !== hits[0].workflow.map((_, i) => i + 1).join()) wrong.push(`${key}: ${t.match} steps ${steps}`); }
  }
  expect(wrong).toEqual([]);
});
test('flowcharts have a start, an end and complete questions; sample rows fit their headings', () => {
  const wrong = [];
  for (const [key, g] of Object.entries(guides)) for (const x of [g, ...g.topics, ...g.topics.flatMap(t => t.parts)]) {
    if (x.flow) { if (x.flow[0].type !== 'start' || x.flow[x.flow.length - 1].type !== 'end') wrong.push(`${key}: ${x.match || x.title}`); x.flow.forEach(n => { if (!n.text || (n.type === 'decision' && (!n.then || n.text.length > 45))) wrong.push(`${key}: ${n.text}`); }); }
    (x.samples || []).forEach(s => s.rows.forEach(r => { if (r.length !== s.rows[0].length) wrong.push(`${key}: ${s.title}: ${r}`); }));
  }
  expect(wrong).toEqual([]);
});
test('steps become a heading with points, addresses become links and problems become questions', () => {
  expect(splitStep('Ayurveda Marks > Enter marks (/ayurveda-marks/enter-marks): examiners see their books. Click View.')).toEqual({ title: 'Ayurveda Marks > Enter marks', points: ['Examiners see their books.', 'Click View.'], links: ['/ayurveda-marks/enter-marks'] });
  expect(splitStep('Refund (?view=refund). Add a workflow.', '/fees-dashboard-admin')).toMatchObject({ title: 'Refund', links: ['/fees-dashboard-admin?view=refund'] });
  expect(splitStep('Credit (Fees > Credit ledger, ?view=credit): keeps money.', '/f').title).toBe('Credit (Fees > Credit ledger)');
  expect(splitProblem('Problem: No fine: there is no rule.')).toEqual(['No fine', 'There is no rule.']);
  expect(splitProblem('If store is not visible, check Store users.')).toEqual(['Store is not visible', 'Check Store users.']);
});
