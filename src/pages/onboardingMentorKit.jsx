// Shared by the query, mentorship, social detail, health, meeting and counselling pages and their reports.
import React from 'react';
import { Autocomplete, Box, TextField, Typography } from '@mui/material';
import { FieldGrid, ScopeFields, StudentPicker, inScope, ready, scopeOf, semKey, useRead } from './onboardingDeskKit';
import { plural } from './Crm2CampusVisitScreens';
import { has } from './payrollKit';

export const LEVEL = ['Need to improve', 'Average', 'Good'], PERSONALITY = ['Introvert', 'Extrovert'], TEMPER = ['Peaceful', 'Aggressive'], STRESSORS = ['Academic', 'Personal Health', 'Social Media', 'Friends', 'Finances', 'Expectations', 'Family', 'Competitions', 'Relationships'], TEST = ['Not tested', 'Negative', 'Carrier', 'Positive'], YESNO = ['No', 'Yes'], STATE = ['Active', 'Not active'];
export const LEVELTONE = { Good: '#047857', Average: '#b45309', 'Need to improve': '#dc2626' };
export const todayIndia = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
// Classes come from the student records and from entries saved earlier. "1" and "Semester 1" are one semester.
export const ClassFields = ({ options, value, onChange, errors, section, disabled, semesterLabel }) => <ScopeFields semesterLabel={semesterLabel} rows={options.groups} termKey={semKey} section={section} value={value} onChange={onChange} errors={errors} disabled={disabled} />;
export const rowScope = r => ({ academicyear: r.academicyear, program: { program: r.program, programcode: r.programcode }, semester: r.semester, section: r.section || null });
export const passes = (r, f) => inScope(r, { ...f, semester: null }) && (!f.semester || semKey(r.semester) === semKey(f.semester));
export const ClassFilters = ({ f, setF, rows }) => <FieldGrid sx={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 140px), 1fr))' }}><ScopeFields section termKey={semKey} required={false} rows={rows} value={f} onChange={setF} /></FieldGrid>;
export const usePupils = (scope, rev, off) => useRead(!off && ready(scope) ? '/pupils' : '', { ...scopeOf(scope), section: scope.section || '' }, rev);
export const pupilHint = (scope, people) => (!ready(scope) ? 'Choose the academic year, program and semester first' : people.data ? (people.data.rows.length ? plural(people.data.rows.length, 'student') : 'No active students in this class. Check the class in the student records.') : undefined);
// The class and one student of it. A saved record keeps its student.
export function OneStudent({ row, options, scope, setScope, student, setStudent, people, errors }) {
  return <><FieldGrid><ClassFields options={options} value={scope} disabled={!!row} errors={errors} onChange={x => { setScope(x); setStudent(null); }} /></FieldGrid><StudentPicker list={row ? [student] : people.data?.rows || []} value={student} onChange={setStudent} disabled={!!row || !ready(scope)} loading={people.loading} error={errors.student || people.error} helper={row ? '' : pupilHint(scope, people)} /></>;
}
export function StaffPicker({ label, list, value, onChange, error, helper, loading, disabled, empty = 'No matching user', placeholder = 'Type a name or email' }) {
  return <Autocomplete size="small" options={list} value={value} onChange={(_, x) => onChange(x)} loading={loading} disabled={disabled} getOptionLabel={u => u.name} isOptionEqualToValue={(a, b) => a.email === b.email} noOptionsText={empty} filterOptions={(o, s) => { const q = s.inputValue.trim().toLowerCase(), hit = value && q === value.name.toLowerCase() ? o : o.filter(u => has(q, u.name, u.email, u.role, u.department)); return hit.slice(0, 100); }}
    renderOption={(p, u) => <li {...p} key={u.email}><Box><Typography sx={{ fontWeight: 600 }}>{u.name}</Typography><Typography variant="caption" color="text.secondary">{[u.role, u.department, u.email].filter(Boolean).join(', ')}</Typography></Box></li>} renderInput={p => <TextField {...p} label={label} placeholder={placeholder} InputLabelProps={{ ...p.InputLabelProps, shrink: true }} error={!!error} helperText={error || helper || (value ? value.email : undefined)} />} />;
}
export const staffSheet = rows => ({ Users: rows.map(u => ({ Name: u.name, Email: u.email, Role: u.role })) });
