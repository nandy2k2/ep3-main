// Yes/No and pass marks of a component, and the overall pass rule. Used by both marks structure editors.
import React, { memo } from 'react';
import { Box, FormControlLabel, Stack, Switch, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { HowToRegOutlined } from '@mui/icons-material';
import { passText } from './passRules';

const GREEN = '#059669', RED = '#dc2626';
const YesNo = ({ label, value, onChange, disabled }) => <ToggleButtonGroup exclusive size="small" value={value ? 'yes' : 'no'} disabled={disabled} aria-label={label} onChange={(_, v) => v && onChange(v === 'yes')}>{[['yes', 'Yes', GREEN], ['no', 'No', '#475569']].map(([k, l, c]) => <ToggleButton key={k} value={k} sx={{ px: 2, height: 36, fontWeight: 700, textTransform: 'none', '&.Mui-selected, &.Mui-selected:hover': { bgcolor: c, color: '#fff' } }}>{l}</ToggleButton>)}</ToggleButtonGroup>;
const PassField = ({ label, name, value, onChange, error, hint }) => <TextField size="small" type="number" label={label} value={value ?? ''} onChange={e => onChange(e.target.value)} error={!!error} helperText={error || hint} inputProps={{ min: 0, step: 'any', 'aria-label': name }} sx={{ width: 230 }} />;

export const ComponentPass = memo(function ComponentPass({ label, full, track, passmarks, error, onTrack, onMarks }) {
  const none = !(Number(full) > 0);
  return <Stack direction="row" gap={1.5} alignItems="center" flexWrap="wrap" sx={{ mt: 1.5, p: 1.25, borderRadius: '12px', bgcolor: alpha(GREEN, 0.05) }}><Typography sx={{ fontWeight: 700, fontSize: 14 }}>Check pass or fail in this component?</Typography><YesNo label={`Check pass or fail in ${label}`} value={!!track && !none} disabled={none} onChange={onTrack} />{none ? <Typography sx={{ fontSize: 13 }} color="text.secondary">Enter its full marks first</Typography> : track && <PassField label="Pass marks *" name={`Pass marks of ${label}`} value={passmarks} onChange={onMarks} error={error} hint={`Out of ${Number(full)}`} />}</Stack>;
});

// d: the draft. set: receives the changed fields.
export function OverallPass({ d, set, errors = {} }) {
  const text = passText(d), any = d.components.some(c => c.trackpass && Number(c.fullmarks) > 0);
  return <Box sx={{ p: 2, borderRadius: '16px', border: '1px solid', borderColor: alpha(GREEN, 0.3), borderLeft: `5px solid ${GREEN}`, bgcolor: '#fff' }}><Stack direction="row" gap={1.25} alignItems="center"><HowToRegOutlined sx={{ color: GREEN }} /><Box><Typography sx={{ fontWeight: 800 }}>Pass or fail</Typography><Typography sx={{ fontSize: 13 }} color="text.secondary">Pass marks of a component are set inside that component</Typography></Box></Stack>
    <Stack direction="row" gap={1.5} alignItems="center" flexWrap="wrap" sx={{ mt: 1.5 }}><Typography sx={{ fontWeight: 700, fontSize: 14 }}>Check overall pass or fail?</Typography><YesNo label="Check overall pass or fail" value={!!d.trackpass} onChange={v => set({ trackpass: v })} />{d.trackpass && <PassField label="Overall pass marks *" name="Overall pass marks" value={d.passmarks} onChange={v => set({ passmarks: v })} error={errors.passmarks} hint={`Final marks out of ${Number(d.scaledfullmarks) || 0}`} />}</Stack>
    <FormControlLabel sx={{ mt: 1 }} control={<Switch checked={!!d.failany} disabled={!any && !d.failany} onChange={e => set({ failany: e.target.checked })} />} label="Consider fail if failed overall or in any component" />
    <Typography role={errors.failany ? 'alert' : undefined} sx={{ fontSize: 13, color: errors.failany ? RED : 'text.secondary' }}>{errors.failany || (!any ? 'Choose Yes in at least one component to use this' : d.failany ? 'A fail in any component with pass marks fails the student' : d.trackpass ? 'Off: only the overall marks decide. Component results are still shown' : 'Off: component results are shown, without an overall result')}</Typography>
    {text && <Typography sx={{ mt: 1, fontSize: 13.5, fontWeight: 700, color: GREEN }}>Pass marks: {text}</Typography>}</Box>;
}
