// Marks entry dashboard > Results > All marks in Excel: choose the sheets and download.
import React, { useState } from 'react';
import { Alert, Box, ButtonBase, Checkbox, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { DownloadOutlined } from '@mui/icons-material';
import { Popup, SaveActions, plural } from './Crm2CampusVisitScreens';
import { save as saveBook, useAction } from './payrollKit';
import { Oops } from './ExamConductSteps';
import { SLATE } from './examConductModel';
import { PINK, api } from './marksEntryModel';
import { SHEETS, allMarks } from './marksEntryExport';

export default function AllMarks({ scope, results, ids, title, onClose }) {
  const [on, setOn] = useState(SHEETS.map(s => s[0])), { busy, error, run } = useAction(onClose), many = ids.length > 50, flip = k => setOn(l => (l.includes(k) ? l.filter(x => x !== k) : [...l, k]));
  const get = () => run(async () => { const r = await api('/results/marks', { ...scope, ids }); await saveBook(allMarks(r.courses, results, on), `All marks ${title.replace(/[\\/:*?"<>|]/g, ' ')}.xlsx`); return {}; });
  return <Popup title="All marks in Excel" note={`${title}. One file with a sheet for each choice`} icon={DownloadOutlined} color={PINK} busy={busy} onClose={onClose} actions={<SaveActions busy={busy} onClose={onClose} color={PINK} label="Download Excel" disabled={!on.length || many} onSave={get} />}><Stack spacing={1.25}><Oops error={error} />{many && <Alert severity="info" sx={{ borderRadius: '14px' }}>{plural(ids.length, 'course')} chosen. Select at most 50 courses at a time.</Alert>}
    {SHEETS.map(([k, name, text]) => { const yes = on.includes(k); return <ButtonBase key={k} role="checkbox" aria-checked={yes} aria-label={name} onClick={() => flip(k)} sx={{ justifyContent: 'flex-start', textAlign: 'left', gap: 1, p: 1.25, borderRadius: '14px', fontFamily: 'inherit', border: `1px solid ${yes ? PINK : '#dfe4ee'}`, bgcolor: yes ? alpha(PINK, 0.05) : '#fff' }}><Checkbox checked={yes} tabIndex={-1} disableRipple inputProps={{ 'aria-hidden': true }} sx={{ pointerEvents: 'none', '&.Mui-checked': { color: PINK } }} /><Box><Typography sx={{ fontWeight: 800 }}>{name}</Typography><Typography sx={{ fontSize: 13, color: SLATE }}>{text}</Typography></Box></ButtonBase>; })}</Stack></Popup>;
}
