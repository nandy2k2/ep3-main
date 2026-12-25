// The TV board of the campus queue: tokens being served (large, with their counter) and tokens waiting at each step.
// Used by the public display screen and, smaller, by the preview on Campus visit form > Campus queue display.
import React, { memo } from 'react';
import { Box, Stack, Typography } from '@mui/material';

const Text = ({ size, weight = 800, color = '#fff', children, sx }) => <Typography component="div" sx={{ fontSize: `${size}px !important`, fontWeight: weight, color, lineHeight: 1.15, overflowWrap: 'anywhere', ...sx }}>{children}</Typography>;
export const QueueBoard = memo(function QueueBoard({ rows, compact = false }) {
  const serving = rows.filter(r => r.status === 'Serving'), waiting = rows.filter(r => r.status !== 'Serving'), k = compact ? 0.5 : 1;
  const steps = [...new Map(waiting.map(r => [`${r.level}·${r.title}`, r])).values()].sort((a, b) => a.level - b.level);
  return <Box role="table" aria-label="Campus queue" sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: compact ? '1fr' : '1.6fr 1fr' }, gap: 3 * k, alignItems: 'start' }}>
    <Box role="rowgroup">
      <Text size={24 * k + (compact ? 3 : 0)} color="#a5f3fc" sx={{ mb: 2 * k }}>Now serving</Text>
      {!serving.length && <Text size={22 * k + 2} weight={500} color="rgba(255,255,255,.65)">{rows.length ? 'The next token will be called soon.' : 'No tokens in the queue.'}</Text>}
      <Box sx={{ display: 'grid', gridTemplateColumns: `repeat(auto-fill, minmax(${compact ? 150 : 300}px, 1fr))`, gap: 2 * k }}>{serving.map(r => <Stack role="row" key={r.number} direction="row" alignItems="center" gap={2 * k} sx={{ p: 2.5 * k, borderRadius: `${24 * k}px`, background: 'linear-gradient(135deg, #0891b2, #4338ca)', boxShadow: '0 12px 32px rgba(8,145,178,.35)' }}>
        <Box role="cell" sx={{ flex: 1, minWidth: 0 }}><Text size={14 * k + 3} weight={600} color="#cffafe">Token</Text><Text size={76 * k}>{r.number}</Text><Text size={15 * k + 3} weight={500} color="#e0e7ff">{r.title}</Text></Box>
        <Box role="cell" sx={{ px: 2.5 * k, py: 2 * k, borderRadius: `${18 * k}px`, bgcolor: 'rgba(255,255,255,.16)', textAlign: 'center', maxWidth: '50%' }}><Text size={14 * k + 3} weight={600} color="#cffafe">Counter</Text><Text size={40 * k}>{r.counter || '-'}</Text></Box>
      </Stack>)}</Box>
    </Box>
    <Box role="rowgroup">
      <Text size={24 * k + (compact ? 3 : 0)} color="#fde68a" sx={{ mb: 2 * k }}>Waiting ({waiting.length})</Text>
      <Stack spacing={2 * k}>{steps.map(s => <Box role="row" key={`${s.level}·${s.title}`} sx={{ p: 2 * k, borderRadius: `${20 * k}px`, bgcolor: 'rgba(255,255,255,.08)', border: '1px solid rgba(255,255,255,.14)' }}>
        <Text size={16 * k + 3} weight={600} color="#e2e8f0" sx={{ mb: 1.25 * k }}>{s.level}. {s.title}</Text>
        <Stack role="cell" direction="row" flexWrap="wrap" gap={1.25 * k}>{waiting.filter(r => r.level === s.level && r.title === s.title).map(r => <Box key={r.number} sx={{ minWidth: 60 * k, px: 1.5 * k, py: 0.75 * k, textAlign: 'center', borderRadius: `${12 * k}px`, bgcolor: 'rgba(253,230,138,.16)' }}><Text size={28 * k} color="#fef3c7">{r.number}</Text></Box>)}</Stack>
      </Box>)}</Stack>
    </Box>
  </Box>;
});
export const BOARD_BACKGROUND = 'radial-gradient(circle at 85% 0%, #312e81 0%, transparent 45%), linear-gradient(160deg, #0f172a, #0c4a6e)';
