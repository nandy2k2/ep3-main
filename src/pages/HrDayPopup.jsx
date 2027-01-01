// Details of one day in the attendance calendar.
import React from 'react';
import { Box, Button, Stack, Typography } from '@mui/material';
import { TodayOutlined } from '@mui/icons-material';
import { Popup } from './Crm2CampusVisitScreens';
import { C, day } from './payrollKit';
import { TONE, Tag } from './hrDeskKit';

export function CalendarPopup({ d, onClose, action }) {
  const rows = [['In time', d.in], ['Out time', d.out || (d.in && !['In office', 'Coming'].includes(d.status) ? 'Missing' : '')], ['Hours', d.hours || ''], ['Late', d.late ? `${d.late} minutes` : ''], ['Left early', d.early ? `${d.early} minutes` : ''], ['Leave', d.leave], ['Day off', d.off], ['Comp off earned', d.comp ? `${d.comp} day` : ''], ['Rule', d.sandwich ? 'Counted as absent, because the working days before and after are absent' : ''], ['Remark', d.remark], ['Recorded from', d.source]].filter(r => r[1]);
  return <Popup title={day(d.date)} note={new Date(`${d.date}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'long' })} icon={TodayOutlined} color={TONE[d.status] || C.slate} onClose={onClose} actions={<><Button onClick={onClose}>Close</Button>{action}</>}><Stack spacing={1.25}><Box><Tag value={d.status} /></Box>{rows.map(([l, v]) => <Stack key={l} direction="row" gap={2} sx={{ py: 0.75, borderBottom: '1px solid #f1f5f9' }}><Typography color="text.secondary" sx={{ width: 140 }}>{l}</Typography><Typography sx={{ fontWeight: 700, flex: 1 }}>{v}</Typography></Stack>)}{!rows.length && <Typography color="text.secondary">Nothing is recorded for this day.</Typography>}</Stack></Popup>;
}
