// A room seen from above: the board in front, seats, walkways and the door. Used by the room master and the seating screens.
import React, { memo } from 'react';
import { Box, Stack, Typography } from '@mui/material';
import { MeetingRoomOutlined } from '@mui/icons-material';
import { GAP, SEAT, letter, placesOf } from './examConductRoomsModel';

const Front = ({ door }) => { const d = <Stack key="d" alignItems="center" sx={{ color: '#b45309', width: 46 }}><MeetingRoomOutlined /><Typography sx={{ fontSize: 11, fontWeight: 700 }}>Door</Typography></Stack>, b = <Box key="b" sx={{ flex: 1, maxWidth: 420, mx: 'auto', py: 0.6, borderRadius: '10px', textAlign: 'center', color: '#e0e7ff', fontWeight: 700, fontSize: 12.5, background: 'linear-gradient(180deg, #1e293b, #334155)', borderBottom: '5px solid #a16207' }}>Front of the room</Box>, s = <Box key="s" sx={{ width: 46 }} />; return <Stack direction="row" alignItems="center" gap={1} sx={{ mb: 2 }}>{door === 'left' ? [d, b, s] : [s, b, d]}</Stack>; };
// place(p) draws one place; head adds row letters.
export const RoomMap = memo(function RoomMap({ layout, size = 46, place, label, corner, columnHead, rowHead, ...rest }) {
  const places = placesOf(layout);
  return <Box sx={{ overflowX: 'auto', pb: 1 }}><Box {...rest} role="group" aria-label={label} sx={{ width: 'max-content', minWidth: '100%', p: 2, borderRadius: '20px', bgcolor: '#f8fafc', backgroundImage: 'radial-gradient(#dbe3f0 1px, transparent 1px)', backgroundSize: '18px 18px', border: '1px solid #e2e8f0' }}><Front door={layout.door} />
    <Box sx={{ display: 'grid', gridTemplateColumns: `28px repeat(${layout.columns}, ${size}px)`, gap: '6px', width: 'max-content', mx: 'auto', alignItems: 'center' }}>{columnHead && <>{corner || <span />}{Array.from({ length: layout.columns }, (_, c) => <React.Fragment key={c}>{columnHead(c)}</React.Fragment>)}</>}
      {places.map((line, r) => <React.Fragment key={r}>{rowHead ? rowHead(r) : <Typography sx={{ fontWeight: 800, fontSize: 13, color: '#64748b', textAlign: 'center' }}>{letter(r)}</Typography>}{line.map(p => <React.Fragment key={p.c}>{place(p)}</React.Fragment>)}</React.Fragment>)}</Box></Box></Box>;
});
// A small picture of the room for its card.
export const MiniRoom = memo(function MiniRoom({ layout, color }) { const w = layout.columns, h = layout.rows; return <Box component="svg" viewBox={`-1 -2.2 ${w + 2} ${h + 3}`} aria-hidden="true" sx={{ width: '100%', height: 96, display: 'block' }}><rect x={w * 0.2} y="-1.6" width={w * 0.6} height="0.55" rx="0.2" fill="#475569" />{layout.cells.map((l, r) => [...l].map((t, c) => (t === GAP ? null : <rect key={`${r},${c}`} x={c + 0.1} y={r + 0.1} width="0.8" height="0.8" rx="0.22" fill={t === SEAT ? color : '#cbd5e1'} opacity={t === SEAT ? 0.8 : 1} />)))}</Box>; });
