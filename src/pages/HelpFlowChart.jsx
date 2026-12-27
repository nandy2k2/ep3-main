import React, { memo } from 'react';

// A flowchart drawn as SVG, so it stays sharp when printed. Steps go down; the other answer of a question goes to the right.
const W = 470, CX = 158, BOX = 276, SIDE_X = 324, SIDE_W = 142, GAP = 30;
const LOOK = { start: ['#dcfce7', '#16a34a'], step: ['#ffffff', '#6366f1'], decision: ['#fef3c7', '#d97706'], end: ['#ede9fe', '#7c3aed'] };
export function wrapText(text, max) {
  const lines = []; let line = '';
  for (const word of String(text).split(' ')) { if (line && `${line} ${word}`.length > max) { lines.push(line); line = word; } else line = line ? `${line} ${word}` : word; }
  return line ? [...lines, line] : lines;
}
const Lines = ({ lines, x, y, size = 13, step = 17, color = '#0f172a', weight = 600 }) => <text x={x} textAnchor="middle" fontSize={size} fontWeight={weight} fill={color} style={{ fontFamily: 'inherit' }}>{lines.map((l, i) => <tspan key={i} x={x} y={y + i * step}>{l}</tspan>)}</text>;

export function describeFlow(flow) { return flow.map((n, i) => n.type === 'decision' ? `${n.text} ${n.other}: ${n.then}.` : `${i + 1}. ${n.role ? `${n.role}: ` : ''}${n.text}.`).join(' '); }

export default memo(function HelpFlowChart({ flow, title }) {
  let y = 8;
  const nodes = flow.map(n => {
    const question = n.type === 'decision', lines = wrapText(n.text, question ? 22 : 36), side = question ? wrapText(n.then, 20) : [];
    const h = question ? Math.max(66 + lines.length * 18, side.length * 15 + 22) : lines.length * 17 + (n.role ? 34 : 24), node = { ...n, lines, side, h, y };
    y += h + GAP; return node;
  });
  const height = y - GAP + 10;
  return <svg role="img" aria-label={`Flowchart: ${title}. ${describeFlow(flow)}`} viewBox={`0 0 ${W} ${height}`} style={{ display: 'block', width: '100%', maxWidth: W, height: 'auto', margin: '0 auto' }}>
    {nodes.map((n, i) => {
      const [fill, line] = LOOK[n.type], mid = n.y + n.h / 2, next = nodes[i + 1], left = CX - BOX / 2, bottom = n.y + n.h;
      return <g key={i}>
        {n.type === 'decision' ? <>
          <polygon points={`${CX},${n.y} ${CX + BOX / 2},${mid} ${CX},${bottom} ${left},${mid}`} fill={fill} stroke={line} strokeWidth="1.6" />
          <Lines lines={n.lines} x={CX} y={mid - (n.lines.length - 1) * 8 + 4} step={16} weight={700} />
          <line x1={CX + BOX / 2} y1={mid} x2={SIDE_X - 7} y2={mid} stroke={line} strokeWidth="1.6" /><polygon points={`${SIDE_X},${mid} ${SIDE_X - 8},${mid - 4.5} ${SIDE_X - 8},${mid + 4.5}`} fill={line} />
          <rect x={SIDE_X} y={mid - (n.side.length * 15 + 18) / 2} width={SIDE_W} height={n.side.length * 15 + 18} rx="9" fill="#fff7ed" stroke="#fb923c" strokeDasharray="4 3" />
          <Lines lines={n.side} x={SIDE_X + SIDE_W / 2} y={mid - (n.side.length - 1) * 7.5 + 4} size={12} step={15} weight={500} />
          <text x={SIDE_X + 4} y={mid - (n.side.length * 15 + 18) / 2 - 6} fontSize="12" fontWeight="800" fill="#9a3412">{n.other}</text>
        </> : <>
          <rect x={left} y={n.y} width={BOX} height={n.h} rx={n.type === 'step' ? 10 : n.h / 2} fill={fill} stroke={line} strokeWidth="1.6" />
          {n.role && <text x={CX} y={n.y + 16} textAnchor="middle" fontSize="11" fontWeight="800" fill="#4338ca">{n.role}</text>}
          <Lines lines={n.lines} x={CX} y={n.y + (n.role ? 32 : 0) + (n.role ? 0 : (n.h - (n.lines.length - 1) * 17) / 2 + 4.5)} />
        </>}
        {next && <><line x1={CX} y1={bottom} x2={CX} y2={next.y - 7} stroke="#94a3b8" strokeWidth="1.8" /><polygon points={`${CX},${next.y} ${CX - 4.5},${next.y - 8} ${CX + 4.5},${next.y - 8}`} fill="#94a3b8" />
          {n.type === 'decision' && <text x={CX + 9} y={bottom + 16} fontSize="12" fontWeight="800" fill="#166534">{n.other === 'No' ? 'Yes' : n.other === 'Yes' ? 'No' : 'Otherwise'}</text>}</>}
      </g>;
    })}
  </svg>;
});
