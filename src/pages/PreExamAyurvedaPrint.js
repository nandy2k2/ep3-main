// Pre Exam Ayurveda print layouts: question papers (BAMS format) with equations.
import { esc, wrap } from './AyurvedaExamPrint';
import { fmtDate, sectionTotal } from './AyurvedaExamUi';
import { time12 } from './PreExamAyurvedaUi';

// ---------- Equations: a small, safe subset of LaTeX written between $ signs ----------
const words = { alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', theta: 'θ', lambda: 'λ', mu: 'μ', pi: 'π', rho: 'ρ', sigma: 'σ', tau: 'τ', phi: 'φ', omega: 'ω', Delta: 'Δ', Sigma: 'Σ', Omega: 'Ω', times: '×', div: '÷', pm: '±', cdot: '·', le: '≤', ge: '≥', ne: '≠', approx: '≈', infty: '∞', sum: '∑', prod: '∏', int: '∫', partial: '∂', rightarrow: '→', leftarrow: '←', rightleftharpoons: '⇌', uparrow: '↑', downarrow: '↓', degree: '°', therefore: '∴', because: '∵', in: '∈', log: 'log', ln: 'ln', lim: 'lim', sin: 'sin', cos: 'cos', tan: 'tan' };
export function mathHtml(source) {
  const s = String(source || ''); let i = 0;
  const group = depth => {
    while (s[i] === ' ') i++;
    if (s[i] === '{') { i++; const out = run('}', depth + 1); i++; return out; }
    return one(depth + 1);
  };
  const one = depth => {
    if (i >= s.length) return '';
    const c = s[i++];
    if (c === '^' || c === '_') { const tag = c === '^' ? 'sup' : 'sub'; return `<${tag} style="font-size:.72em;line-height:0">${group(depth)}</${tag}>`; }
    if (c !== '\\') return c === '{' ? (() => { const out = run('}', depth + 1); i++; return out; })() : c === '-' ? '−' : esc(c);
    const name = (/^[A-Za-z]+/.exec(s.slice(i)) || [s[i] || ''])[0]; i += name.length;
    if (name === 'frac') { const a = group(depth), b = group(depth); return `<span style="display:inline-block;vertical-align:middle;text-align:center;line-height:1.25;margin:0 3px"><span style="display:block;border-bottom:1px solid currentColor;padding:0 4px">${a}</span><span style="display:block;padding:0 4px">${b}</span></span>`; }
    if (name === 'sqrt') { let root = ''; if (s[i] === '[') { i++; root = `<sup style="font-size:.65em;line-height:0">${run(']', depth + 1)}</sup>`; i++; } return `${root}√<span style="border-top:1px solid currentColor;padding:0 3px">${group(depth)}</span>`; }
    if (name === 'bar') return `<span style="border-top:1px solid currentColor">${group(depth)}</span>`;
    return Object.prototype.hasOwnProperty.call(words, name) ? words[name] : esc(name);
  };
  function run(end, depth) { let out = ''; if (depth > 30) { i = s.length; return ''; } while (i < s.length && s[i] !== end) out += one(depth); return out; }
  return `<span style="font-family:'Times New Roman',serif;white-space:nowrap">${run(null, 0)}</span>`;
}
// Question text is always escaped; only our own equation markup becomes HTML.
export const richHtml = text => String(text || '').split(/(\$[^$\n]+\$)/).map(part => (/^\$[^$\n]+\$$/.test(part) ? mathHtml(part.slice(1, -1)) : esc(part).replace(/\n/g, '<br>'))).join('');

// ---------- Question paper in the BAMS format ----------
const paperCss = '.qp td,.qp th{border:1px solid #333;padding:6px 8px;vertical-align:top}.qp th{background:#efefef}.qp tr{break-inside:avoid}.qp img{display:block;max-width:100%;max-height:230px;margin:6px 0}.opt{display:grid;grid-template-columns:1fr 1fr;gap:3px 16px;margin-top:4px}.ins2{margin:8px 0 10px;padding-left:18px}.ins2 li{margin:2px 0}';
export function questionPaperHtml(input) {
  const { paper, exam, institution, examdate, examtime, images = {} } = input;
  if (paper.format && paper.format !== 'bams') return universityPaperHtml(input);
  const mcq = 'Select the suitable answer and make a circle over it with a black or blue ball pen in the given OMR sheet.\nDo not overwrite the answer.\nMore than one answer will be considered as incorrect.\nUse separate blank paper for rough work.\nDo not make any identification marks on the sheet.\nEach question carries ONE mark.';
  const isMcq = s => /multiple choice/i.test(s.title), parts = [paper.pattern.filter(isMcq), paper.pattern.filter(s => !isMcq(s))].filter(p => p.length);
  const pages = parts.map(sections => `<div class="page"><div class="uni"><h1>${esc(institution?.university || institution?.name || 'Examination Section')}</h1><div class="sub">${esc(exam.examname)}</div></div>
<table class="meta"><tr><td>Subject name: <b>${esc(paper.course)}</b></td><td>Subject code: <b>${esc(paper.coursecode)}</b></td><td>${esc(paper.type)}</td></tr><tr><td>Date: <b>${esc(examdate ? fmtDate(examdate) : '')}</b></td><td>Time: <b>${esc(examtime ? time12(examtime) : '')}</b></td><td>Total marks: <b>${sections.reduce((t, s) => t + s.count * s.marks, 0)}</b></td></tr></table>
<b>Instructions:</b><ol class="ins2">${(isMcq(sections[0]) ? mcq : paper.instructions || '').split('\n').filter(l => l.trim()).map(l => `<li>${esc(l)}</li>`).join('')}</ol>
<table class="qp"><tbody>${sections.map(s => `<tr><th style="width:52px">Q. No</th><th>${esc(s.title)} – ${s.count} questions, ${s.marks} mark${s.marks === 1 ? '' : 's'} each</th><th style="width:56px">Marks</th></tr>${paper.questions.filter(q => q.section === s.no).map(q => `<tr><td style="text-align:center">${esc(q.no)}</td><td>${richHtml(q.text)}${q.images.map(id => (images[id] ? `<img src="${esc(images[id])}" alt="">` : '')).join('')}${q.options.some(Boolean) ? `<div class="opt">${q.options.map((o, i) => `<div>${'ABCD'[i]}. ${richHtml(o)}</div>`).join('')}</div>` : ''}</td><td style="text-align:center">${q.marks}</td></tr>`).join('')}`).join('')}</tbody></table></div>`).join('');
  return wrap(`${paper.coursecode} ${paper.type}`, `<style>${paperCss}</style>${pages}`);
}

// ---------- Question paper in the university format (Nursing and BCA): Section I and II, "any N" and OR questions ----------
const uniCss = '.up{font-size:14px;line-height:1.32}.up .hd{display:grid;grid-template-columns:96px 1fr 96px;align-items:center;text-align:center;font-weight:700;font-family:Calibri,Arial,sans-serif}.up .hd img{max-width:92px;max-height:96px}.up .hd div div{margin:3px 0;font-size:16px}.up .mt{display:grid;grid-template-columns:2fr 1fr;gap:5px 16px;font-family:Calibri,Arial,sans-serif;font-weight:700;padding:6px 0 7px;border-bottom:3px solid #111;margin-bottom:6px}.up ol{margin:3px 0 12px;padding-left:34px;font-family:Calibri,Arial,sans-serif;font-size:12.5px}.up h2{font-size:15.5px;text-align:center;margin:14px 0 8px}.up table.q td{padding:3px 4px;vertical-align:top}.up tr{break-inside:avoid}.up .n{width:46px;text-align:right;white-space:nowrap}.up .m{width:58px;text-align:center;font-weight:700}.up .or{text-align:center;margin:3px 0}.up .opt{display:grid;grid-template-columns:1fr 1fr;gap:1px 16px}.up .opt.one{grid-template-columns:1fr}.up img.fig{display:block;max-width:100%;max-height:230px;margin:6px 0}';
const numberWord = n => ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] || String(n);
function universityPaperHtml({ paper, exam, institution, examdate, examtime, examendtime, images = {} }) {
  const figs = q => q.images.map(id => (images[id] ? `<img class="fig" src="${esc(images[id])}" alt="">` : '')).join('');
  const options = q => (q.options.some(Boolean) ? `<div class="opt${q.options.some(o => o.length > 46) ? ' one' : ''}">${q.options.map((o, i) => `<div>${'ABCD'[i]}. ${richHtml(o)}</div>`).join('')}</div>` : '');
  const row = (n, body, marks, bold) => `<tr><td class="n">${bold ? `<b>${n}</b>` : n}</td><td>${body}</td><td class="m">${marks}</td></tr>`;
  const parts = [...new Set(paper.pattern.map(s => s.part))];
  const sections = parts.map(part => {
    const list = paper.pattern.filter(s => s.part === part);
    return `<h2>Section – ${esc(part)} [${list.reduce((t, s) => t + sectionTotal(s), 0)} Marks]</h2><table class="q"><tbody>${list.map((s, i) => {
      const qs = paper.questions.filter(q => q.section === s.no), mcq = /multiple choice/i.test(s.title);
      if (s.choice) return row(`Q.${s.no}`, qs.map(q => `${richHtml(q.text)}${figs(q)}`).join('<div class="or">OR</div>'), s.marks, true);
      const title = `<b>${esc(s.title)}.${s.attempt ? ` [Any ${numberWord(s.attempt)}]` : ''}</b>`;
      // As on the printed papers: the Nursing format shows the mark of each MCQ, the BCA format shows the section total once.
      const each = mcq && paper.format === 'nursing', once = mcq && !each;
      return row(`Q.${s.no}`, title, i === 0 || mcq ? 'Marks' : sectionTotal(s), true) + qs.map((q, j) => row(esc(q.no), `${richHtml(q.text)}${figs(q)}${options(q)}`, each ? q.marks : once && j === 0 ? sectionTotal(s) : '')).join('');
    }).join('')}</tbody></table>`;
  }).join('');
  const time = examtime ? `${time12(examtime)}${examendtime ? ` TO ${time12(examendtime)}` : ''}` : '', logo = institution?.logo ? `<img src="${esc(institution.logo)}" alt="">` : '';
  return wrap(`${paper.coursecode} ${paper.type}`, `<style>${uniCss}</style><div class="up"><div class="hd"><span>${logo}</span><div><div>${esc(institution?.heading || institution?.university || institution?.name || 'Examination Section')}</div>${institution?.faculty ? `<div>${esc(institution.faculty)}</div>` : ''}<div>${esc(exam.examname)}</div></div><span></span></div>
<div class="mt"><span>Subject: ${esc(paper.course)}</span><span>Subject Code: ${esc(paper.coursecode)}</span><span>Date: ${esc(examdate ? fmtDate(examdate) : '')}</span><span>Time: ${esc(time)}</span></div>
<b>Instructions:</b><ol>${(paper.instructions || '').split('\n').filter(l => l.trim()).map(l => `<li>${esc(l)}</li>`).join('')}</ol>${sections}</div>`);
}

// Right answers of the MCQs on a sheet of their own. They are never printed on the question paper.
export function answerKeyHtml({ paper, exam }) {
  const list = paper.questions.filter(q => q.options.length);
  return wrap(`${paper.coursecode} answer key`, `<style>${paperCss}</style><div class="uni"><h1>Answer key</h1><div class="sub">${esc(exam.examname)} – ${esc(paper.course)} (${esc(paper.coursecode)}), ${esc(paper.type)}</div><div class="doc">Confidential</div></div>
<table class="qp"><thead><tr><th style="width:52px">Q. No</th><th>Question</th><th style="width:70px">Answer</th><th style="width:36%">Option</th></tr></thead><tbody>${list.map(q => { const i = 'ABCD'.indexOf(q.answer || '-'); return `<tr><td style="text-align:center">${esc(q.no)}</td><td>${richHtml(q.text)}</td><td style="text-align:center"><b>${i >= 0 ? q.answer : 'Not marked'}</b></td><td>${i >= 0 ? richHtml(q.options[i]) : ''}</td></tr>`; }).join('')}</tbody></table>`);
}
