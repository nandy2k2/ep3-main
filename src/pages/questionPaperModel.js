// Shapes and checks of the questions screen. The server checks the same again.
export const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'], NAMES = { exam: 'Online exam', quiz: 'Quiz', descriptive: 'Written test', live: 'Live quiz' };
export const SYMBOLS = ['α', 'β', 'γ', 'δ', 'θ', 'λ', 'μ', 'π', 'σ', 'ω', 'Δ', 'Σ', 'Ω', 'φ', '±', '×', '÷', '≤', '≥', '≠', '≈', '∞', '√', '∛', '∑', '∏', '∫', '∂', '∇', '°', '→', '←', '⇌', '↑', '↓', '½', '¼', '¾', '⁻¹', '⁰', '¹', '²', '³', '⁴', 'ⁿ', '₀', '₁', '₂', '₃', '₄', '∈', '∉', '⊂', '∪', '∩', '∴', '∵', '∠', '⊥', '∥', '℃', '₹', '•', '✓'];
export const tx = v => String(v ?? '').trim();
export const typeName = t => (t === 'MCQ' ? 'MCQ' : 'Written answer');
const link = v => { try { return /^https?:$/.test(new URL(v).protocol); } catch { return false; } };
export function newPaperQuestion(paper, sectionid, given) {
  const type = given || paper.sections.find(s => s._id === sectionid)?.type || paper.rules.types[0], mcq = type === 'MCQ';
  return { type, text: '', marks: mcq ? 1 : 5, options: mcq ? [0, 1, 2, 3].map(i => ({ text: '', iscorrect: !i })) : [], modules: [], topics: [], cos: [], bloom: [], image: '', file: '', link: '', math: '', table: [], drawing: '' };
}
export function paperErrors(q, rules) {
  const e = {}, m = Number(q.marks); if (!tx(q.text) && !q.rich) e.text = 'Enter the question'; else if (tx(q.text).length > 10000) e.text = 'Use at most 10,000 characters'; if (!(m >= 0.25 && m <= 100)) e.marks = '0.25 to 100'; for (const f of ['image', 'file', 'link']) if (tx(q[f]) && !link(tx(q[f]))) e[f] = 'Enter a full link that starts with https://';
  if (q.type === 'MCQ') { const o = q.options.filter(x => tx(x.text)), right = o.filter(x => x.iscorrect).length; if (o.length < 2) e.options = 'Enter at least two options'; else if (new Set(o.map(x => tx(x.text).toLowerCase())).size < o.length) e.options = 'Two options are the same'; else if (q.options.some(x => x.iscorrect && !tx(x.text))) e.options = 'The correct option is empty'; else if (!right || (right > 1 && !rules.several)) e.options = 'Mark the correct option'; }
  return e;
}
export const summary = questions => { const m = Math.round(questions.reduce((n, q) => n + Number(q.marks || 0), 0) * 100) / 100; return `${questions.length} ${questions.length === 1 ? 'question' : 'questions'} · ${m} ${m === 1 ? 'mark' : 'marks'}`; };
// paper=quiz:ID in the address
export const paperAt = v => { const m = /^(exam|quiz|descriptive|live):([a-f\d]{24}|[\w-]+)$/i.exec(v || ''); return m ? { kind: m[1], id: m[2] } : null; };
