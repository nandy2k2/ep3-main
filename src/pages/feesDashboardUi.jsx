// Shared look for Fees dashboard admin screens: colours, cards, stat chips, empty states, table fix.
import React from 'react';
import { Avatar, Box, Card, CardActionArea, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { ArrowForward } from '@mui/icons-material';

export const C = { setup: '#0f766e', structure: '#4f46e5', program: '#c2410c', assign: '#0369a1' };
export const cardSx = color => ({ borderRadius: '20px', border: '1px solid', borderColor: alpha(color, 0.18), boxShadow: `0 12px 32px ${alpha(color, 0.07)}`, height: '100%', transition: 'transform .15s, box-shadow .15s', '&:hover': { transform: 'translateY(-2px)', boxShadow: `0 16px 40px ${alpha(color, 0.14)}` } });
// The app's global stylesheet forces every <td> to blue, bold, centred text with a grey top border (!important);
// this undoes it for tables on this page and in its popups (popups render outside the page, so they get it too).
export const tableFix = { '& td.MuiTableCell-root': { borderTop: 'none !important', color: 'inherit !important', textAlign: 'left !important', fontSize: '14px !important', fontWeight: '400 !important' }, '& td.MuiTableCell-alignRight': { textAlign: 'right !important' } };
export const paper = { sx: { borderRadius: '22px', ...tableFix } };

/* ---------- small pieces ---------- */
export const Grid = ({ children, min = 280 }) => <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: `repeat(auto-fill, minmax(${min}px, 1fr))` }, gap: 2.5 }}>{children}</Box>;
export const Badge = ({ icon: Icon, color, size = 48 }) => <Avatar variant="rounded" sx={{ width: size, height: size, borderRadius: '14px', bgcolor: alpha(color, 0.12), color }}><Icon /></Avatar>;
export const Stat = ({ n, label, color }) => (
  <Box sx={{ px: 1.5, py: 0.9, borderRadius: '12px', bgcolor: alpha(color, 0.07), minWidth: 76 }}>
    <Typography component="div" sx={{ fontSize: '20px !important', fontWeight: 800, color, lineHeight: 1.2 }}>{n === undefined || n === null ? '–' : n}</Typography>
    <Typography component="div" variant="caption" color="text.secondary">{label}</Typography>
  </Box>
);
export const Go = ({ color, children = 'Open' }) => <Stack direction="row" alignItems="center" gap={0.5} sx={{ color, fontWeight: 700, fontSize: 14, mt: 'auto', pt: 1.5 }}>{children}<ArrowForward sx={{ fontSize: 18 }} /></Stack>;
export function BigBox({ icon, color, title, text, stats, action, onClick, label }) {
  return (
    <Card elevation={0} sx={cardSx(color)}>
      <CardActionArea onClick={onClick} aria-label={label || title} sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}>
        <Stack direction="row" gap={1.75} alignItems="center"><Badge icon={icon} color={color} />
          <Box><Typography component="div" sx={{ fontWeight: 800, fontSize: '19px !important' }}>{title}</Typography><Typography component="div" variant="body2" color="text.secondary">{text}</Typography></Box></Stack>
        <Stack direction="row" gap={1} flexWrap="wrap" sx={{ mt: 2.25 }}>{stats.map(([n, l, c]) => <Stat key={l} n={n} label={l} color={c || color} />)}</Stack>
        <Go color={color}>{action}</Go>
      </CardActionArea>
    </Card>
  );
}
export const Empty = ({ title, text, action }) => (
  <Box sx={{ textAlign: 'center', py: 6, px: 2, borderRadius: '20px', border: '1px dashed #cbd5e1', bgcolor: '#f8fafc' }}>
    <Typography component="div" sx={{ fontWeight: 800, fontSize: '17px !important' }}>{title}</Typography>
    <Typography component="div" variant="body2" color="text.secondary" sx={{ mt: 0.5, maxWidth: 560, mx: 'auto' }}>{text}</Typography>
    {action && <Box sx={{ mt: 2 }}>{action}</Box>}
  </Box>
);

