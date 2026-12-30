import React, { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { ComponentPass, OverallPass } from './PassRuleFields';
import { partBody, passCounts, passErrors, passText } from './passRules';
import { allMarks } from './marksEntryExport';
import { flatten, resultColumns } from './PharmacyMarksProcessingPage';
import { draftErrors, newDraft, toDraft } from './AcademicStructures';

jest.mock('../api/ep1', () => jest.fn());
jest.mock('./MenuPageShell', () => ({ children }) => <div>{children}</div>);
const c = x => ({ key: 'a', name: 'Internal', fullmarks: 30, ...x });
test('pass marks are asked only when Yes is chosen', () => {
  const Demo = () => { const [t, setT] = useState(false), [m, setM] = useState(''); return <ComponentPass label="Internal" full={30} track={t} passmarks={m} onTrack={setT} onMarks={setM} />; };
  render(<Demo />); expect(screen.queryByLabelText('Pass marks of Internal')).toBeNull(); fireEvent.click(screen.getByRole('button', { name: 'Yes' })); fireEvent.change(screen.getByLabelText('Pass marks of Internal'), { target: { value: '12' } }); expect(screen.getByLabelText('Pass marks of Internal')).toHaveValue(12); fireEvent.click(screen.getByRole('button', { name: 'No' })); expect(screen.queryByLabelText('Pass marks of Internal')).toBeNull();
});
test('fail in any component needs a component with pass marks', () => {
  const set = jest.fn(), base = { scaledfullmarks: 100, components: [c()] }, { rerender } = render(<OverallPass d={base} set={set} />); expect(screen.getByRole('checkbox')).toBeDisabled();
  rerender(<OverallPass d={{ ...base, components: [c({ trackpass: true, passmarks: 12 })] }} set={set} />); fireEvent.click(screen.getByRole('checkbox')); expect(set).toHaveBeenCalledWith({ failany: true });
});
test('checks, saved body and the sentence', () => {
  const d = (p, x) => ({ scaledfullmarks: 100, components: [c(p)], ...x }), e = (p, x) => passErrors(d(p, x));
  expect(e({ trackpass: true, passmarks: '' })['a.passmarks']).toMatch(/Enter/); expect(e({ trackpass: true, passmarks: 31 })['a.passmarks']).toBe('At most 30'); expect(e({ trackpass: true, passmarks: 12, remedial: { maxmarks: 10 } })['a.passmarks']).toMatch(/Remedial/); expect(e({}, { failany: true }).failany).toBeTruthy(); expect(e({}, { trackpass: true, passmarks: 120 }).passmarks).toBe('At most 100'); expect(e({ trackpass: true, passmarks: 12 })).toEqual({});
  expect(partBody(c({ trackpass: true, passmarks: '12' }))).toEqual({ trackpass: true, passmarks: 12 }); expect(partBody(c({ trackpass: false, passmarks: '12' })).passmarks).toBeNull();
  expect(passText(d({ trackpass: true, passmarks: 12 }, { trackpass: true, passmarks: 40, failany: true }))).toBe('Overall 40 of 100, Internal 12. Fail if failed overall or in any component');
});
test('editing on the coordinator dashboard keeps the pass rule', () => { const s = { ...newDraft('general'), trackpass: true, passmarks: 40, failany: true }; s.components[0] = { ...s.components[0], trackpass: true, passmarks: 12 }; const d = toDraft(s); expect([d.trackpass, d.passmarks, d.failany, d.components[0].passmarks]).toEqual([true, 40, true, 12]); d.components[0].passmarks = 99; expect(Object.values(draftErrors(d).fields)).toContain('At most 30'); });
const RESULT = { regno: 'R1', student: 'Asha', examcode: 'EX', programcode: 'B', coursecode: 'C1', subcomponents: [], components: [{ code: 'C1', name: 'Internal', obtained: 10, fullmarks: 30, passmarks: 12, result: 'Fail' }], obtained: 60, fullmarks: 100, final: 60, scaledfullmarks: 100, passmarks: 40, overallresult: 'Pass', result: 'Fail', failedin: ['Internal'], status: 'Complete' };
const COURSE = { examcode: 'EX', programcode: 'B', coursecode: 'C1', rule: {}, subs: [{ id: 's', component: 'Internal', name: 'Test', fullmarks: 30, list: [{ no: 1, name: 'Ana' }] }], students: [{ regno: 'R1', student: 'Asha', parts: [{ value: 10, final: { questions: [10], total: 10 }, own: [] }] }] };
test('every sheet shows pass or fail, and none does without pass marks', () => {
  const all = ['question', 'part', 'component', 'total', 'examiner'], sheets = allMarks([COURSE], [RESULT], all); for (const [, rows] of sheets) expect(rows[0]['Pass or fail']).toBe('Fail');
  expect(sheets[0][1][0]['Component result']).toBe('Fail'); expect(sheets[2][1][0]['Internal result']).toBe('Fail'); expect(sheets[3][1][0]['Failed in']).toBe('Internal');
  const row = flatten([RESULT], resultColumns([RESULT]), false)[0]; expect([row['Internal pass marks'], row['Internal result'], row['Overall result'], row['Pass or fail']]).toEqual([12, 'Fail', 'Pass', 'Fail']); expect(passCounts([RESULT])).toEqual([{ name: 'Internal', Pass: 0, Fail: 1, Pending: 0 }]);
  const plain = { ...RESULT, result: '', overallresult: '', components: [{ ...RESULT.components[0], result: '' }] }; for (const [, rows] of allMarks([COURSE], [plain], all)) expect('Pass or fail' in rows[0]).toBe(false); expect('Pass or fail' in flatten([plain], resultColumns([plain]))[0]).toBe(false);
});
