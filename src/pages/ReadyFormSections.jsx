// The order of the sections of a predesigned lead form: drag a section, or use the arrows. The questions do not change.
import React, { memo, useCallback } from 'react';
import { Avatar, Box, Button, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { LocationOnOutlined, PersonOutline, RestartAlt, SchoolOutlined, ShieldOutlined } from '@mui/icons-material';
import { DndContext, closestCenter } from '@dnd-kit/core';
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Handle, MoveButtons, styleOf, useOrderSensors } from './Crm2FormTools';
import { SECTIONS, sectionsOf } from './readyFormRules';

const LOOK = { details: [PersonOutline, '#0f766e'], program: [SchoolOutlined, '#4f46e5'], place: [LocationOnOutlined, '#b45309'] };
export const moved = (list, from, to) => (from < 0 || to < 0 || to >= list.length || from === to ? list : arrayMove(list, from, to));
const Place = ({ n, color }) => <Box sx={{ width: 28, height: 28, borderRadius: '9px', display: 'grid', placeItems: 'center', flexShrink: 0, fontWeight: 800, fontSize: 14, color, bgcolor: alpha(color, 0.12) }}>{n}</Box>;
const Row = memo(function Row({ id, index, count, onMove }) {
  const sortable = useSortable({ id }), [Icon, color] = LOOK[id], [, name, note] = SECTIONS.find(s => s[0] === id);
  return <Stack ref={sortable.setNodeRef} style={styleOf(sortable)} data-testid={`section-${id}`} direction="row" alignItems="center" gap={1} sx={{ p: 1, borderRadius: '16px', bgcolor: '#fff', border: '1.5px solid', borderColor: alpha(color, sortable.isDragging ? 0.7 : 0.25), boxShadow: sortable.isDragging ? '0 16px 36px rgba(15,23,42,.18)' : '0 2px 8px rgba(15,23,42,.04)' }}>
    <Handle sortable={sortable} label={`section ${name}`} /><Place n={index + 1} color={color} />
    <Avatar variant="rounded" sx={{ display: { xs: 'none', sm: 'flex' }, width: 36, height: 36, borderRadius: '11px', bgcolor: alpha(color, 0.1), color }}><Icon fontSize="small" /></Avatar>
    <Box sx={{ flex: 1, minWidth: 0 }}><Typography component="div" sx={{ fontWeight: 800, fontSize: '14.5px !important' }}>{name}</Typography><Typography variant="caption" color="text.secondary" component="div">{note}</Typography></Box>
    <MoveButtons label={`section ${name}`} index={index} count={count} onMove={to => onMove(index, to)} />
  </Stack>;
});
export default memo(function ReadyFormSections({ value, error, onChange }) {
  const list = sectionsOf(value), key = list.join(), sensors = useOrderSensors(), usual = key === sectionsOf().join();
  const move = useCallback((from, to) => { const now = key.split(','), next = moved(now, from, to); if (next !== now) onChange(next); }, [key, onChange]);
  return <Box sx={{ p: 2, borderRadius: '20px', bgcolor: alpha('#0f766e', 0.05), border: '1px solid', borderColor: error ? '#dc2626' : alpha('#0f766e', 0.14) }}>
    <Stack direction="row" alignItems="center" gap={1} sx={{ mb: 1.25 }}><Box sx={{ flex: 1 }}><Typography component="div" sx={{ fontWeight: 800, fontSize: '15px !important' }}>Order of the sections</Typography><Typography variant="caption" color="text.secondary">Drag a section by its handle, or use the arrows. People see the form in this order.</Typography></Box><Button size="small" startIcon={<RestartAlt />} disabled={usual} onClick={() => onChange(sectionsOf())} sx={{ textTransform: 'none', flexShrink: 0 }}>Usual order</Button></Stack>
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={({ active, over }) => { if (over) move(list.indexOf(active.id), list.indexOf(over.id)); }}>
      <SortableContext items={list} strategy={verticalListSortingStrategy}><Stack gap={1}>{list.map((id, i) => <Row key={id} id={id} index={i} count={list.length} onMove={move} />)}</Stack></SortableContext>
    </DndContext>
    <Stack direction="row" alignItems="center" gap={1} sx={{ mt: 1.25, color: '#64748b' }}><ShieldOutlined fontSize="small" /><Typography variant="caption">The small sum and the Submit button always stay at the end.</Typography></Stack>
    {error && <Typography variant="caption" color="error" role="alert">{error}</Typography>}
  </Box>;
});
